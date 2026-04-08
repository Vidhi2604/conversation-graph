export type EventType = 'click' | 'chat' | 'call' | 'email' | 'whatsapp' | 'follow_up'
export type Channel = 'web' | 'whatsapp' | 'phone' | 'email' | 'ad'
export type Intent = 'inquiry' | 'pricing' | 'complaint' | 'demo' | 'objection' | 'follow_up' | 'unknown'
export type Sentiment = 'positive' | 'neutral' | 'negative'
export type Outcome = 'converted' | 'dropped' | 'follow_up_needed' | 'in_progress' | null

export interface ConversationEvent {
  id: string
  type: EventType
  channel: Channel
  timestamp: string
  intent: Intent
  sentiment: Sentiment
  outcome: Outcome
  transcript?: string
  transcript_snippet?: string
  qa?: QAResult
  metadata?: Record<string, unknown>
}

export interface QAResult {
  score: number // 0-100
  feedback: string[]
  breakdown: {
    greeting: number
    empathy: number
    clarity: number
    objection_handling: number
    closing: number
  }
}

export interface JourneyInsights {
  total_touchpoints: number
  entry_point: ConversationEvent
  drop_off_point: ConversationEvent | null
  conversion_point: ConversationEvent | null
  re_entry_point: ConversationEvent | null
  overall_sentiment: Sentiment
  journey_outcome: Outcome
}

export interface Journey {
  user_id: string
  call_id?: string
  events: ConversationEvent[]
  insights: JourneyInsights
  enriched_at: string
}

export interface NurixCallData {
  // TODO: Update based on real Nurix API response shape
  // Placeholder — will be filled in when API structure is known
  id: string
  [key: string]: unknown
}
