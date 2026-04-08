import { notFound } from 'next/navigation'
import JourneyView from '@/components/JourneyView'
import { buildJourneyFromPhone } from '@/lib/enrichment'

interface PageProps {
  params: { id: string }
}

function isNotFoundError(message: string): boolean {
  return (
    message.includes('No user found') ||
    message.includes('AgentX 404') ||
    /\b404\b/.test(message)
  )
}

export default async function JourneyPage({ params }: PageProps) {
  const phone = decodeURIComponent(params.id)

  try {
    const journey = await buildJourneyFromPhone(phone)
    return <JourneyView journey={journey} phone={phone} />
  } catch (err) {
    const message = err instanceof Error ? err.message : ''
    console.error('[journey page]', phone, message)
    if (isNotFoundError(message)) {
      notFound()
    }
    throw err
  }
}
