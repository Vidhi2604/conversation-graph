import 'server-only'
// TODO: Update based on real Nurix API response shape
// This client is a placeholder. The endpoint paths and response structure
// will be updated once the actual Nurix API specification is confirmed.
import type { NurixCallData } from './types'

export async function fetchCallData(callId: string): Promise<NurixCallData> {
  const response = await fetch(`${process.env.NURIX_API_BASE_URL}/calls/${callId}`, {
    headers: {
      Authorization: `Bearer ${process.env.NURIX_API_KEY}`,
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Nurix API error: ${response.status} ${response.statusText}`)
  }

  return response.json() as Promise<NurixCallData>
}
