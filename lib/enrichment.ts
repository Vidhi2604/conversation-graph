import 'server-only'
import type {
  NurixUser,
  NurixVoiceCall,
  NurixAgent,
  Journey,
  ConversationEvent,
  JourneyInsights,
  Sentiment,
  Outcome,
  Intent,
} from './types'
import { lookupUserByPhone, fetchAllCallsForUser, listAgents } from './nurix-api'

// ── Agent name cache ────────────────────────────────────────

let agentNameCache: Record<string, string> = {}
let agentCacheReady = false

async function getAgentNameMap(): Promise<Record<string, string>> {
  if (agentCacheReady) return agentNameCache
  const agents: NurixAgent[] = await listAgents()
  agentNameCache = {}
  for (const a of agents) {
    agentNameCache[a.agent_id] = a.agent_name
  }
  agentCacheReady = true
  return agentNameCache
}

// ── Transform a NurixVoiceCall into a ConversationEvent ─────

function callToEvent(
  call: NurixVoiceCall,
  agentNames: Record<string, string>
): ConversationEvent {
  const summary = call.call_context?.conversation_summary ?? null

  return {
    id: call.call_id,
    type: 'call',
    channel: 'phone',
    timestamp: call.start_time,
    intent: deriveIntent(call, summary),
    sentiment: deriveSentiment(call, summary),
    outcome: deriveOutcome(call),
    agent_id: call.agent_id,
    agent_name: agentNames[call.agent_id] ?? call.agent_id,
    duration: call.duration ?? undefined,
    direction: call.direction,
    transcript_snippet: summary ?? undefined,
    call_end_reason: call.call_end_reason ?? undefined,
    human_transfer_status: call.human_transfer_status ?? undefined,
    metadata: {
      campaign_id: call.campaign_id,
      lead_id: call.lead_id,
      user_turn_count: call.call_context?.user_turn_count,
      agent_turn_count: call.call_context?.agent_turn_count,
      customer_name: call.additional_info?.custom_dynamic_variables_config?.customer_name,
      job_id: call.additional_info?.custom_dynamic_variables_config?.job_id,
      partner_contact: call.additional_info?.custom_dynamic_variables_config?.partner_contact,
    },
  }
}

// ── Intent derivation from agent name + summary ─────────────

function deriveIntent(call: NurixVoiceCall, summary: string | null): Intent {
  const agentLower = (call.agent_id + ' ' + (summary ?? '')).toLowerCase()
  if (agentLower.includes('checkin') || agentLower.includes('check-in') || agentLower.includes('check in')) return 'checkin'
  if (agentLower.includes('checkout') || agentLower.includes('check-out') || agentLower.includes('check out')) return 'checkout'
  if (agentLower.includes('address')) return 'complaint'
  if (agentLower.includes('gate') || agentLower.includes('approval')) return 'inquiry'
  if (summary?.toLowerCase().includes('supervisor') || summary?.toLowerCase().includes('transfer')) return 'escalation'
  return 'unknown'
}

// ── Sentiment derivation from summary content ────────────────

function deriveSentiment(_call: NurixVoiceCall, summary: string | null): Sentiment {
  if (!summary) return 'neutral'
  const lower = summary.toLowerCase()
  const negSignals = ['issue', 'problem', 'declined', 'not available', 'not completed', 'not arrived', 'frustrated', 'cancel', 'reschedule']
  const posSignals = ['completed', 'confirmed', 'agreed', 'accepted', 'done']
  const negCount = negSignals.filter((s) => lower.includes(s)).length
  const posCount = posSignals.filter((s) => lower.includes(s)).length
  if (negCount > posCount) return 'negative'
  if (posCount > negCount) return 'positive'
  return 'neutral'
}

// ── Outcome derivation from call status + context ────────────

function deriveOutcome(call: NurixVoiceCall): Outcome {
  const summary = (call.call_context?.conversation_summary ?? '').toLowerCase()
  const status = (call.status ?? '').toUpperCase()

  if (status === 'FAILED' || status === 'NO_ANSWER' || status === 'BUSY') return 'failed'
  if (call.human_transfer_status === 'COMPLETED' || summary.includes('transferred') || summary.includes('connect the user with')) return 'transferred'
  if (summary.includes('declined') || summary.includes('not available') || summary.includes('cancel')) return 'dropped'
  if (summary.includes('completed') || summary.includes('confirmed') || summary.includes('agreed')) return 'completed'
  if (summary.includes('issue') || summary.includes('problem') || summary.includes('encountered')) return 'follow_up_needed'
  if (status === 'CONNECTED') return 'completed'
  return 'in_progress'
}

// ── Derive journey insights ──────────────────────────────────

function deriveInsights(events: ConversationEvent[]): JourneyInsights {
  const sorted = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  if (sorted.length === 0) {
    return {
      total_touchpoints: 0,
      entry_point: null,
      drop_off_point: null,
      conversion_point: null,
      re_entry_point: null,
      overall_sentiment: 'neutral',
      journey_outcome: null,
      total_duration_seconds: 0,
      agents_involved: [],
      date_range: { start: '', end: '' },
    }
  }

  const entryPoint = sorted[0]
  const dropOffPoint = sorted.find((e) => e.outcome === 'dropped') ?? null
  const conversionPoint = sorted.find((e) => e.outcome === 'completed') ?? null

  let reEntryPoint: ConversationEvent | null = null
  if (dropOffPoint) {
    const dropIndex = sorted.indexOf(dropOffPoint)
    reEntryPoint = sorted[dropIndex + 1] ?? null
  }

  const sentimentCounts: Record<Sentiment, number> = { positive: 0, neutral: 0, negative: 0 }
  let totalDuration = 0
  const agentSet = new Set<string>()

  for (const e of events) {
    sentimentCounts[e.sentiment]++
    totalDuration += e.duration ?? 0
    agentSet.add(e.agent_name)
  }

  const overallSentiment = (Object.entries(sentimentCounts) as [Sentiment, number][]).reduce(
    (best, curr) => (curr[1] > best[1] ? curr : best),
    ['neutral' as Sentiment, 0]
  )[0]

  const outcomeRank: Record<string, number> = {
    completed: 5,
    in_progress: 4,
    follow_up_needed: 3,
    transferred: 2,
    dropped: 1,
    failed: 0,
  }
  let journeyOutcome: Outcome = null
  for (const e of events) {
    if (e.outcome !== null) {
      const current = outcomeRank[journeyOutcome ?? ''] ?? -1
      const next = outcomeRank[e.outcome ?? ''] ?? -1
      if (next > current) journeyOutcome = e.outcome
    }
  }

  return {
    total_touchpoints: events.length,
    entry_point: entryPoint,
    drop_off_point: dropOffPoint,
    conversion_point: conversionPoint,
    re_entry_point: reEntryPoint,
    overall_sentiment: overallSentiment,
    journey_outcome: journeyOutcome,
    total_duration_seconds: totalDuration,
    agents_involved: Array.from(agentSet),
    date_range: {
      start: sorted[0]?.timestamp ?? '',
      end: sorted[sorted.length - 1]?.timestamp ?? '',
    },
  }
}

// ── Main: build journey from phone number ────────────────────

export async function buildJourneyFromPhone(phone: string): Promise<Journey> {
  // Step 1: Look up user
  const user: NurixUser = await lookupUserByPhone(phone)

  // Step 2: Fetch all calls across all agents
  const calls = await fetchAllCallsForUser(user.user_id)

  // Step 3: Get agent names (skip listAgents when there are no calls)
  const agentNames = calls.length > 0 ? await getAgentNameMap() : {}

  // Step 4: Convert to events
  const events = calls.map((call) => callToEvent(call, agentNames))

  // Step 5: Derive insights
  const insights = deriveInsights(events)

  // Step 6: Extract customer name from call metadata
  const customerName =
    calls.find((c) => c.additional_info?.custom_dynamic_variables_config?.customer_name)
      ?.additional_info?.custom_dynamic_variables_config?.customer_name ?? null

  return {
    user_id: user.user_id,
    phone_number: user.decrypted_identifier ?? user.masked_identifier,
    customer_name: customerName,
    workspace_id: user.workspace_id,
    events,
    insights,
    enriched_at: new Date().toISOString(),
  }
}
