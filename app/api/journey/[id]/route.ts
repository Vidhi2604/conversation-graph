import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { buildJourneyFromPhone } from '@/lib/enrichment'

const paramsSchema = z.object({
  id: z.string().min(1, 'Phone number must not be empty'),
})

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const parsed = paramsSchema.safeParse(params)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid phone number', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const phone = decodeURIComponent(parsed.data.id)

  try {
    const journey = await buildJourneyFromPhone(phone)
    return NextResponse.json(journey)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error(`[journey/${phone}] error:`, message)

    const status =
      message.includes('No user found') ||
      message.includes('No interactions') ||
      message.includes('AgentX 404')
        ? 404
        : 500
    return NextResponse.json(
      { error: 'Failed to build journey', details: message },
      { status }
    )
  }
}
