/**
 * Seed the ContextMesh graph from existing Nurix voice call data.
 *
 * Fetches calls for a phone number via Nurix API, transforms them into
 * graph nodes (Customer, Agent, Interaction) and relationships, then
 * writes everything to Neo4j.
 *
 * Usage:
 *   npx tsx scripts/seed-graph.ts <phone_number>
 *   npx tsx scripts/seed-graph.ts +919876543210
 */

import 'dotenv/config'
import {
  initSchema,
  verifyConnectivity,
  closeDriver,
  upsertCustomer,
  upsertAgent,
  upsertInteraction,
  linkCustomerToInteraction,
  linkAgentToInteraction,
  linkInteractionSequence,
} from '../lib/graph'
import type { CustomerNode, AgentNode, InteractionNode } from '../lib/types'
import type { NurixVoiceCall, NurixAgent, NurixUser } from '../lib/types'

// ── Nurix API helpers (duplicated to avoid server-only import) ──

const DEFAULT_BASE = 'https://agentx-in.nurixlabs.tech'
const DEFAULT_WORKSPACE = '0dd0cfe3-1f3a-418a-9f40-d98059385b9d'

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
  const res = await fetch(url, { ...init, headers: buildHeaders() })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`AgentX ${res.status}: ${text}`)
  }
  return res.json() as Promise<T>
}

async function lookupUserByPhone(phone: string): Promise<NurixUser> {
  const compact = phone.trim().replace(/[\s-]+/g, '')
  const normalized = compact.startsWith('+') ? compact : `+91${compact.replace(/^0+/, '')}`
  const { baseUrl } = getNurixConfig()
  return fetchJson<NurixUser>(`${baseUrl}/voice/users/phone/${encodeURIComponent(normalized)}`)
}

async function listAgents(): Promise<NurixAgent[]> {
  const { baseUrl } = getNurixConfig()
  const data = await fetchJson<NurixAgent[] | { agents: NurixAgent[] }>(`${baseUrl}/agent/list`)
  if (Array.isArray(data)) return data
  if ('agents' in data && Array.isArray(data.agents)) return data.agents
  return []
}

async function getRecentCallIds(userId: string, agentId: string): Promise<string[]> {
  const { baseUrl } = getNurixConfig()
  const data = await fetchJson<{ previous_call_ids: string[] | null }>(
    `${baseUrl}/voice/call/${userId}/recent-call`,
    { method: 'POST', body: JSON.stringify({ agent_id: agentId }) }
  )
  return data.previous_call_ids ?? []
}

async function getCallDetail(callId: string): Promise<NurixVoiceCall> {
  const { baseUrl } = getNurixConfig()
  return fetchJson<NurixVoiceCall>(`${baseUrl}/voice/call/${callId}`)
}

// ── Sentiment / intent / outcome derivation (matches enrichment.ts) ──

type Sentiment = 'positive' | 'neutral' | 'negative'
type Intent = 'inquiry' | 'pricing' | 'complaint' | 'demo' | 'objection' | 'follow_up' | 'checkin' | 'checkout' | 'escalation' | 'unknown'
type Outcome = 'completed' | 'dropped' | 'transferred' | 'follow_up_needed' | 'in_progress' | 'failed' | null

function deriveIntent(call: NurixVoiceCall, summary: string | null): Intent {
  const text = (call.agent_id + ' ' + (summary ?? '')).toLowerCase()
  if (text.includes('checkin') || text.includes('check-in') || text.includes('check in')) return 'checkin'
  if (text.includes('checkout') || text.includes('check-out') || text.includes('check out')) return 'checkout'
  if (text.includes('address')) return 'complaint'
  if (text.includes('gate') || text.includes('approval')) return 'inquiry'
  if (summary?.toLowerCase().includes('supervisor') || summary?.toLowerCase().includes('transfer')) return 'escalation'
  return 'unknown'
}

function deriveSentiment(summary: string | null): Sentiment {
  if (!summary) return 'neutral'
  const lower = summary.toLowerCase()
  const neg = ['issue', 'problem', 'declined', 'not available', 'not completed', 'frustrated', 'cancel', 'reschedule']
  const pos = ['completed', 'confirmed', 'agreed', 'accepted', 'done']
  const negCount = neg.filter((s) => lower.includes(s)).length
  const posCount = pos.filter((s) => lower.includes(s)).length
  if (negCount > posCount) return 'negative'
  if (posCount > negCount) return 'positive'
  return 'neutral'
}

function deriveOutcome(call: NurixVoiceCall): Outcome {
  const summary = (call.call_context?.conversation_summary ?? '').toLowerCase()
  const status = (call.status ?? '').toUpperCase()
  if (status === 'FAILED' || status === 'NO_ANSWER' || status === 'BUSY') return 'failed'
  if (call.human_transfer_status === 'COMPLETED' || summary.includes('transferred')) return 'transferred'
  if (summary.includes('declined') || summary.includes('not available') || summary.includes('cancel')) return 'dropped'
  if (summary.includes('completed') || summary.includes('confirmed') || summary.includes('agreed')) return 'completed'
  if (summary.includes('issue') || summary.includes('problem')) return 'follow_up_needed'
  if (status === 'CONNECTED') return 'completed'
  return 'in_progress'
}

// ── Main seed logic ─────────────────────────────────────────

async function seed(phone: string) {
  const { workspaceId } = getNurixConfig()

  console.log('Connecting to Neo4j...')
  await verifyConnectivity()
  console.log('Connected.\n')

  console.log('Ensuring schema...')
  await initSchema()
  console.log('Schema ready.\n')

  // 1. Look up user
  console.log(`Looking up user: ${phone}`)
  const user = await lookupUserByPhone(phone)
  console.log(`Found user: ${user.user_id}\n`)

  // 2. Fetch all agents
  console.log('Fetching agents...')
  const agents = await listAgents()
  console.log(`Found ${agents.length} agents.\n`)

  // Build agent name map and upsert agents into graph
  const agentMap: Record<string, string> = {}
  for (const agent of agents) {
    agentMap[agent.agent_id] = agent.agent_name
    const agentNode: AgentNode = {
      id: agent.agent_id,
      name: agent.agent_name,
      type: (agent.type as 'human' | 'ai') ?? null,
      workspace_id: workspaceId,
    }
    await upsertAgent(agentNode)
  }
  console.log(`Upserted ${agents.length} agents into graph.\n`)

  // 3. Fetch all calls
  console.log('Fetching call IDs across all agents...')
  const callIdSet = new Set<string>()
  const recentResults = await Promise.allSettled(
    agents.map((a) => getRecentCallIds(user.user_id, a.agent_id))
  )
  for (const result of recentResults) {
    if (result.status === 'fulfilled') {
      for (const id of result.value) callIdSet.add(id)
    }
  }
  console.log(`Found ${callIdSet.size} unique call IDs.\n`)

  if (callIdSet.size === 0) {
    console.log('No calls found. Creating customer node only.')
    await upsertCustomer({
      id: user.user_id,
      phone_number: user.decrypted_identifier ?? user.masked_identifier,
      name: null,
      workspace_id: workspaceId,
      health_score: null,
      first_seen: user.created_at,
      last_seen: user.last_interaction_at ?? user.created_at,
      total_interactions: 0,
    })
    console.log('Done.')
    return
  }

  // Fetch call details
  console.log('Fetching call details...')
  const calls: NurixVoiceCall[] = []
  const callIds = Array.from(callIdSet)
  for (let i = 0; i < callIds.length; i += 10) {
    const batch = callIds.slice(i, i + 10)
    const results = await Promise.allSettled(batch.map(getCallDetail))
    for (const result of results) {
      if (result.status === 'fulfilled') calls.push(result.value)
    }
  }
  calls.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  console.log(`Fetched ${calls.length} call details.\n`)

  // 4. Extract customer name
  const customerName =
    calls.find((c) => c.additional_info?.custom_dynamic_variables_config?.customer_name)
      ?.additional_info?.custom_dynamic_variables_config?.customer_name ?? null

  // 5. Upsert customer
  const customerNode: CustomerNode = {
    id: user.user_id,
    phone_number: user.decrypted_identifier ?? user.masked_identifier,
    name: customerName,
    workspace_id: workspaceId,
    health_score: null,
    first_seen: calls[0]?.start_time ?? user.created_at,
    last_seen: calls[calls.length - 1]?.start_time ?? user.created_at,
    total_interactions: calls.length,
  }
  await upsertCustomer(customerNode)
  console.log(`Upserted customer: ${customerName ?? user.user_id}`)

  // 6. Upsert interactions and create relationships
  console.log('Writing interactions to graph...')
  const interactionIds: string[] = []

  for (const call of calls) {
    const summary = call.call_context?.conversation_summary ?? null

    const interactionNode: InteractionNode = {
      id: call.call_id,
      type: 'call',
      channel: 'phone',
      timestamp: call.start_time,
      duration: call.duration ?? null,
      direction: call.direction ?? null,
      intent: deriveIntent(call, summary),
      sentiment: deriveSentiment(summary),
      outcome: deriveOutcome(call),
      transcript_snippet: summary,
      call_end_reason: call.call_end_reason ?? null,
      human_transfer_status: call.human_transfer_status ?? null,
      qa_score: null,
      workspace_id: workspaceId,
    }

    await upsertInteraction(interactionNode)
    await linkCustomerToInteraction(user.user_id, call.call_id)
    await linkAgentToInteraction(call.agent_id, call.call_id)

    interactionIds.push(call.call_id)
  }

  // 7. Link interaction sequence (NEXT relationships)
  console.log('Linking interaction sequence...')
  for (let i = 0; i < interactionIds.length - 1; i++) {
    await linkInteractionSequence(interactionIds[i], interactionIds[i + 1])
  }

  console.log(`\nSeed complete:`)
  console.log(`  Customer: ${customerName ?? user.user_id}`)
  console.log(`  Agents:   ${agents.length}`)
  console.log(`  Calls:    ${calls.length}`)
  console.log(`  NEXT links: ${Math.max(0, interactionIds.length - 1)}`)
}

// ── CLI entry ───────────────────────────────────────────────

const phone = process.argv[2]
if (!phone) {
  console.error('Usage: npx tsx scripts/seed-graph.ts <phone_number>')
  console.error('Example: npx tsx scripts/seed-graph.ts +919876543210')
  process.exit(1)
}

seed(phone)
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
  .finally(() => closeDriver())
