import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { fetchCallData } from '@/lib/nurix-api'
import { transformAndEnrich } from '@/lib/enrichment'

const paramsSchema = z.object({
  id: z.string().min(1, 'Call ID must not be empty'),
})

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const parsed = paramsSchema.safeParse(params)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid call ID', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { id } = parsed.data

  try {
    // Use mock fallback when Nurix API is not configured
    const rawData = process.env.NURIX_API_KEY
      ? await fetchCallData(id)
      : { id }
    const journey = await transformAndEnrich(rawData)
    return NextResponse.json(journey)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error(`[journey/${id}] upstream error:`, message)
    return NextResponse.json(
      { error: 'Failed to fetch or enrich journey data', details: message },
      { status: 500 }
    )
  }
}
