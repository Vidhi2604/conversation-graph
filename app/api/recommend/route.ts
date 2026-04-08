import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { recommendAction } from '@/lib/claude'
import { buildJourneyFromPhone } from '@/lib/enrichment'

const bodySchema = z.object({
  phone: z.string().min(1, 'Phone number must not be empty'),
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
    const journey = await buildJourneyFromPhone(parsed.data.phone)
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
