import { notFound } from 'next/navigation'
import type { Journey } from '@/lib/types'
import JourneyView from '@/components/JourneyView'

interface PageProps {
  params: { id: string }
}

async function fetchJourney(id: string): Promise<Journey | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
    const res = await fetch(`${baseUrl}/api/journey/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json() as Promise<Journey>
  } catch {
    return null
  }
}

export default async function JourneyPage({ params }: PageProps) {
  const { id } = params
  const journey = await fetchJourney(id)

  if (!journey) {
    notFound()
  }

  return <JourneyView journey={journey} journeyId={id} />
}
