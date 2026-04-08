import 'server-only'
import Groq from 'groq-sdk'
import type { ConversationEvent, QAResult, Journey, Intent, Sentiment, Outcome } from './types'

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
})

const MODEL = 'llama-3.3-70b-versatile'

async function chat(system: string, user: string, max_tokens: number): Promise<string> {
  const response = await groq.chat.completions.create({
    model: MODEL,
    max_tokens,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  })
  return response.choices[0]?.message?.content ?? ''
}

export async function enrichEvent(
  event: Partial<ConversationEvent>
): Promise<Pick<ConversationEvent, 'intent' | 'sentiment' | 'outcome'>> {
  const defaults: Pick<ConversationEvent, 'intent' | 'sentiment' | 'outcome'> = {
    intent: 'unknown',
    sentiment: 'neutral',
    outcome: null,
  }

  try {
    const contextParts: string[] = []
    if (event.type) contextParts.push(`Event type: ${event.type}`)
    if (event.channel) contextParts.push(`Channel: ${event.channel}`)
    if (event.transcript_snippet) contextParts.push(`Transcript snippet: ${event.transcript_snippet}`)
    if (event.transcript) contextParts.push(`Transcript: ${event.transcript.substring(0, 1000)}`)
    if (contextParts.length === 0) return defaults

    const text = await chat(
      `You are a conversation analytics AI. Given details about a customer interaction, extract:
1. Intent: one of inquiry | pricing | complaint | demo | objection | follow_up | unknown
2. Sentiment: one of positive | neutral | negative
3. Outcome: one of converted | dropped | follow_up_needed | in_progress | null

Respond with ONLY valid JSON matching this exact schema:
{"intent": "...", "sentiment": "...", "outcome": "..."}
Do not include any other text.`,
      contextParts.join('\n'),
      256
    )

    const parsed = JSON.parse(text) as { intent: Intent; sentiment: Sentiment; outcome: Outcome }
    return {
      intent: parsed.intent ?? defaults.intent,
      sentiment: parsed.sentiment ?? defaults.sentiment,
      outcome: parsed.outcome ?? defaults.outcome,
    }
  } catch {
    return defaults
  }
}

export async function scoreCall(transcript: string): Promise<QAResult> {
  const defaultResult: QAResult = {
    score: 50,
    feedback: ['Unable to evaluate call at this time.'],
    breakdown: { greeting: 50, empathy: 50, clarity: 50, objection_handling: 50, closing: 50 },
  }

  if (!transcript || transcript.trim().length === 0) {
    return { ...defaultResult, feedback: ['No transcript provided for evaluation.'] }
  }

  try {
    const text = await chat(
      `You are a call quality analyst. Evaluate the call transcript on these 5 criteria, each scored 0-100:
- greeting: Was the opening professional and welcoming?
- empathy: Did the agent show understanding and patience?
- clarity: Were explanations clear and jargon-free?
- objection_handling: Were concerns addressed effectively?
- closing: Was a clear next step offered?

Calculate the overall score as the average of all 5 breakdown scores.
Provide 2-3 brief, specific feedback points (each under 20 words).

Respond ONLY with valid JSON:
{"score": <number>,"feedback": ["..."],"breakdown": {"greeting": <n>,"empathy": <n>,"clarity": <n>,"objection_handling": <n>,"closing": <n>}}`,
      `Evaluate this call transcript:\n\n${transcript.substring(0, 3000)}`,
      512
    )

    const parsed = JSON.parse(text) as QAResult
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
    return {
      score: clamp(parsed.score),
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : defaultResult.feedback,
      breakdown: {
        greeting: clamp(parsed.breakdown?.greeting ?? 50),
        empathy: clamp(parsed.breakdown?.empathy ?? 50),
        clarity: clamp(parsed.breakdown?.clarity ?? 50),
        objection_handling: clamp(parsed.breakdown?.objection_handling ?? 50),
        closing: clamp(parsed.breakdown?.closing ?? 50),
      },
    }
  } catch {
    return defaultResult
  }
}

export async function recommendAction(journey: Journey): Promise<string> {
  try {
    const summary = {
      insights: journey.insights,
      events: journey.events.map((e) => ({
        type: e.type,
        channel: e.channel,
        intent: e.intent,
        sentiment: e.sentiment,
        outcome: e.outcome,
        qa_score: e.qa?.score,
      })),
    }

    return await chat(
      `You are a CX strategy advisor. Given a customer journey, provide ONE specific, actionable next step for the sales or CX team. Be concrete — mention timing, channel, and what to say or do. Max 2 sentences. No bullet points. No preamble.`,
      `Customer journey:\n${JSON.stringify(summary, null, 2)}\n\nWhat is the single most important action the team should take right now?`,
      150
    )
  } catch (err) {
    console.error('[recommendAction] error:', err)
    return 'Review this journey manually and follow up with the customer directly.'
  }
}

export async function queryJourney(journey: Journey, question: string): Promise<string> {
  try {
    const journeySummary = {
      user_id: journey.user_id,
      phone_number: journey.phone_number,
      customer_name: journey.customer_name,
      insights: journey.insights,
      events: journey.events.map((e) => ({
        id: e.id,
        type: e.type,
        channel: e.channel,
        timestamp: e.timestamp,
        intent: e.intent,
        sentiment: e.sentiment,
        outcome: e.outcome,
        transcript_snippet: e.transcript_snippet,
        qa_score: e.qa?.score,
      })),
    }

    return await chat(
      `You are a customer journey analyst. You have access to a user's full conversation journey including all touchpoints, intents, sentiments, and outcomes. Answer questions concisely and insightfully. Be specific and reference actual events. Keep answers under 150 words.`,
      `Journey data:\n${JSON.stringify(journeySummary, null, 2)}\n\nQuestion: ${question}`,
      512
    )
  } catch (err) {
    console.error('[queryJourney] error:', err)
    return 'Unable to process your query at this time. Please try again.'
  }
}
