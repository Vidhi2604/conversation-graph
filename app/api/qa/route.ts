import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { scoreCall } from '@/lib/claude'
import { validateTranscript } from '@/lib/qa-scorer'

const bodySchema = z.object({
  transcript: z.string().min(1, 'Transcript must not be empty'),
  call_id: z.string().min(1, 'call_id must not be empty'),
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

  const { transcript } = parsed.data

  if (!validateTranscript(transcript)) {
    return NextResponse.json({ error: 'Transcript must be a non-empty string' }, { status: 400 })
  }

  try {
    const result = await scoreCall(transcript)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[qa] scoring error:', message)
    return NextResponse.json(
      { error: 'Failed to score call transcript', details: message },
      { status: 500 }
    )
  }
}
