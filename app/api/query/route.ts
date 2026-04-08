import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { queryJourney } from '@/lib/claude'
import { buildJourneyFromPhone } from '@/lib/enrichment'

const bodySchema = z.object({
  phone: z.string().min(1, 'Phone number must not be empty'),
  question: z
    .string()
    .min(1, 'Question must not be empty')
    .max(500, 'Question must be under 500 characters'),
})

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { phone, question } = parsed.data

  try {
    const journey = await buildJourneyFromPhone(phone)
    const answer = await queryJourney(journey, question)
    return NextResponse.json({ answer })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[query] error:', message)
    return NextResponse.json(
      { error: 'Failed to process query', details: message },
      { status: 500 }
    )
  }
}
