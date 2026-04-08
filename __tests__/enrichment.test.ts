import { transformAndEnrich } from '@/lib/enrichment'
import type { NurixCallData } from '@/lib/types'

// Mock Claude so tests don't hit the real API
jest.mock('@/lib/claude', () => ({
  enrichEvent: jest.fn().mockResolvedValue({
    intent: 'pricing',
    sentiment: 'positive',
    outcome: 'converted',
  }),
  scoreCall: jest.fn(),
  queryJourney: jest.fn(),
}))

describe('transformAndEnrich', () => {
  const mockRawData: NurixCallData = { id: 'call_test_123' }

  it('returns a journey with the correct call_id', async () => {
    const journey = await transformAndEnrich(mockRawData)
    expect(journey.call_id).toBe('call_test_123')
  })

  it('returns a journey with enriched events', async () => {
    const journey = await transformAndEnrich(mockRawData)
    expect(journey.events.length).toBeGreaterThan(0)
    for (const event of journey.events) {
      expect(event.intent).toBe('pricing')
      expect(event.sentiment).toBe('positive')
      expect(event.outcome).toBe('converted')
    }
  })

  it('returns a journey with computed insights', async () => {
    const journey = await transformAndEnrich(mockRawData)
    expect(journey.insights).toBeDefined()
    expect(journey.insights.total_touchpoints).toBe(journey.events.length)
    expect(journey.insights.entry_point).toBeDefined()
  })

  it('sets enriched_at to an ISO timestamp', async () => {
    const journey = await transformAndEnrich(mockRawData)
    expect(() => new Date(journey.enriched_at)).not.toThrow()
    expect(new Date(journey.enriched_at).toISOString()).toBe(journey.enriched_at)
  })
})
