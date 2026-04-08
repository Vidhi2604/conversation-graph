import 'server-only'
import type {
  NurixUser,
  NurixAgent,
  NurixVoiceCall,
  NurixRecentCallResponse,
} from './types'

const DEFAULT_BASE = 'https://agentx-in.nurixlabs.tech'
const DEFAULT_WORKSPACE = '0dd0cfe3-1f3a-418a-9f40-d98059385b9d'

/** Read env on each call so Docker / process env is always current (not build-time stale). */
function getNurixConfig(): { baseUrl: string; workspaceId: string } {
  const raw = process.env.NURIX_API_BASE_URL?.trim() || DEFAULT_BASE
  const baseUrl = raw.replace(/\/+$/, '')
  const workspaceId = process.env.NURIX_WORKSPACE_ID?.trim() || DEFAULT_WORKSPACE
  return { baseUrl, workspaceId }
}

function buildHeaders(): Record<string, string> {
  const { workspaceId } = getNurixConfig()
  const headers: Record<string, string> = {
    'workspace-id': workspaceId,
    'Content-Type': 'application/json',
  }
  const token = process.env.NURIX_API_KEY?.trim()
  if (token) {
    headers.Authorization = /^Bearer\s/i.test(token) ? token : `Bearer ${token}`
  }
  return headers
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: buildHeaders(),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`AgentX ${res.status}: ${text}`)
  }
  return res.json() as Promise<T>
}

// ── User lookup ──────────────────────────────────────────────

export async function lookupUserByPhone(phone: string): Promise<NurixUser> {
  const compact = phone.trim().replace(/[\s-]+/g, '')
  const normalized = compact.startsWith('+')
    ? compact
    : `+91${compact.replace(/^0+/, '')}`

  const { baseUrl } = getNurixConfig()
  return fetchJson<NurixUser>(
    `${baseUrl}/voice/users/phone/${encodeURIComponent(normalized)}`
  )
}

// ── Agent list ───────────────────────────────────────────────

export async function listAgents(): Promise<NurixAgent[]> {
  const { baseUrl } = getNurixConfig()
  const data = await fetchJson<NurixAgent[] | { agents: NurixAgent[] }>(
    `${baseUrl}/agent/list`
  )
  if (Array.isArray(data)) return data
  if ('agents' in data && Array.isArray(data.agents)) return data.agents
  return []
}

// ── Voice calls ──────────────────────────────────────────────

export async function getRecentCallIds(
  userId: string,
  agentId: string
): Promise<NurixRecentCallResponse> {
  const { baseUrl } = getNurixConfig()
  return fetchJson<NurixRecentCallResponse>(
    `${baseUrl}/voice/call/${userId}/recent-call`,
    {
      method: 'POST',
      body: JSON.stringify({ agent_id: agentId }),
    }
  )
}

export async function getCallDetail(callId: string): Promise<NurixVoiceCall> {
  const { baseUrl } = getNurixConfig()
  return fetchJson<NurixVoiceCall>(`${baseUrl}/voice/call/${callId}`)
}

// ── Fetch all calls for a user across all agents ─────────────

export async function fetchAllCallsForUser(userId: string): Promise<NurixVoiceCall[]> {
  const agents = await listAgents()

  const recentCallResults = await Promise.allSettled(
    agents.map((agent) => getRecentCallIds(userId, agent.agent_id))
  )

  const callIdSet = new Set<string>()
  for (const result of recentCallResults) {
    if (result.status === 'fulfilled' && result.value.previous_call_ids) {
      for (const id of result.value.previous_call_ids) {
        callIdSet.add(id)
      }
    }
  }

  if (callIdSet.size === 0) return []

  const callIds = Array.from(callIdSet)
  const calls: NurixVoiceCall[] = []

  for (let i = 0; i < callIds.length; i += 10) {
    const batch = callIds.slice(i, i + 10)
    const results = await Promise.allSettled(batch.map(getCallDetail))
    for (const result of results) {
      if (result.status === 'fulfilled') {
        calls.push(result.value)
      }
    }
  }

  calls.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())

  return calls
}
