import 'server-only'
// TODO: Update based on real Nurix API response shape
// The transformAndEnrich function maps raw Nurix call data to our Journey model.
// The transformation logic will need updating once the real API shape is known.
import { enrichEvent } from './claude'
import type { NurixCallData, Journey, ConversationEvent, JourneyInsights, Sentiment, Outcome } from './types'
import sampleJourneyRaw from '../mock-data/sample-journey.json'

const sampleJourney = sampleJourneyRaw as unknown as Journey

/**
 * Returns the mock journey as-is without calling Claude for enrichment.
 * Use this when you only need the journey data for querying, not for display enrichment.
 */
export function getMockJourney(callId: string): Journey {
  return {
    ...sampleJourney,
    call_id: callId,
    enriched_at: new Date().toISOString(),
  }
}

function deriveInsights(events: ConversationEvent[]): JourneyInsights {
  const sorted = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const entryPoint = sorted[0]
  const dropOffPoint = sorted.find((e) => e.outcome === 'dropped') ?? null
  const conversionPoint = sorted.find((e) => e.outcome === 'converted') ?? null

  // Re-entry: an event that comes after a dropped event
  let reEntryPoint: ConversationEvent | null = null
  if (dropOffPoint) {
    const dropIndex = sorted.indexOf(dropOffPoint)
    reEntryPoint = sorted[dropIndex + 1] ?? null
  }

  // Sentiment majority vote
  const sentimentCounts: Record<Sentiment, number> = { positive: 0, neutral: 0, negative: 0 }
  for (const e of events) {
    sentimentCounts[e.sentiment]++
  }
  const overallSentiment = (Object.entries(sentimentCounts) as [Sentiment, number][]).reduce(
    (best, curr) => (curr[1] > best[1] ? curr : best),
    ['neutral' as Sentiment, 0]
  )[0]

  // Journey outcome: converted > in_progress > follow_up_needed > dropped > null
  const outcomeRank: Record<string, number> = {
    converted: 4,
    in_progress: 3,
    follow_up_needed: 2,
    dropped: 1,
  }
  let journeyOutcome: Outcome = null
  for (const e of events) {
    if (e.outcome !== null) {
      const current = outcomeRank[journeyOutcome ?? ''] ?? 0
      const next = outcomeRank[e.outcome ?? ''] ?? 0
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
  }
}

export async function transformAndEnrich(rawData: NurixCallData): Promise<Journey> {
  // TODO: Replace this mock transformation once the real Nurix API response shape is known.
  // For now, we return sample journey data enriched with AI, keyed to the provided call ID.

  // Enrich each event with AI (intent, sentiment, outcome)
  const enrichedEvents: ConversationEvent[] = await Promise.all(
    sampleJourney.events.map(async (event) => {
      const enrichment = await enrichEvent(event)
      return {
        ...event,
        intent: enrichment.intent,
        sentiment: enrichment.sentiment,
        outcome: enrichment.outcome,
      }
    })
  )

  const insights = deriveInsights(enrichedEvents)

  return {
    user_id: sampleJourney.user_id,
    call_id: rawData.id,
    events: enrichedEvents,
    insights,
    enriched_at: new Date().toISOString(),
  }
}
