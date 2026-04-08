import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { recommendAction } from '@/lib/claude'
import { getMockJourney } from '@/lib/enrichment'

const bodySchema = z.object({
  journey_id: z.string().min(1, 'journey_id must not be empty'),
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

  try {
    const journey = getMockJourney(parsed.data.journey_id)
    const recommendation = await recommendAction(journey)
    return NextResponse.json({ recommendation })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[recommend] error:', message)
    return NextResponse.json(
      { error: 'Failed to generate recommendation', details: message },
      { status: 500 }
    )
  }
}
