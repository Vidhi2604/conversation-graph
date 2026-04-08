'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import type { Journey, ConversationEvent } from '@/lib/types'
import { formatMediumDateUtc } from '@/lib/format-date'
import NodeDetail from './NodeDetail'

const ConversationGraph = dynamic(() => import('./ConversationGraph'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[min(400px,50vh)] min-h-[200px] items-center justify-center text-sm text-slate-500">
      Loading timeline…
    </div>
  ),
})
import JourneyInsights from './JourneyInsights'
import QueryInterface from './QueryInterface'
import RecommendedAction from './RecommendedAction'

interface JourneyViewProps {
  journey: Journey
  phone: string
}

export default function JourneyView({ journey, phone }: JourneyViewProps) {
  const [selectedEvent, setSelectedEvent] = useState<ConversationEvent | null>(null)

  const displayName = journey.customer_name
    ? `${journey.customer_name} (${journey.phone_number})`
    : journey.phone_number

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            {displayName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {journey.events.length === 0 ? (
              <>
                Recognized customer — no voice interactions recorded yet for this number.
              </>
            ) : (
              <>
                {journey.insights.total_touchpoints} interaction
                {journey.insights.total_touchpoints !== 1 ? 's' : ''} across{' '}
                {journey.insights.agents_involved.length} agent
                {journey.insights.agents_involved.length !== 1 ? 's' : ''}
                {' · '}
                {journey.insights.date_range.start &&
                  formatMediumDateUtc(journey.insights.date_range.start)}
                {' – '}
                {journey.insights.date_range.end &&
                  formatMediumDateUtc(journey.insights.date_range.end)}
              </>
            )}
          </p>
        </div>
        <a href="/" className="text-xs text-slate-500 hover:text-slate-300 transition">
          Search another
        </a>
      </div>

      {/* Insights row */}
      <JourneyInsights insights={journey.insights} />

      {/* Main layout: left (timeline + node detail) | right (query) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Left column: vertical timeline + node detail */}
        <div className="lg:col-span-2 space-y-4">
          {/* Vertical timeline graph */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-800 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Conversation Timeline — {journey.events.length} events
              </p>
            </div>
            <div
              style={{
                height:
                  journey.events.length === 0
                    ? 'min(400px, 50vh)'
                    : `${journey.events.length * 120 + 80}px`,
                minHeight: '200px',
                maxHeight: journey.events.length === 0 ? '400px' : '700px',
              }}
            >
              <ConversationGraph
                events={journey.events}
                selectedEventId={selectedEvent?.id ?? null}
                onNodeClick={setSelectedEvent}
              />
            </div>
          </div>

          {/* Node detail — shown below graph when a node is selected */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-800 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {selectedEvent ? 'Event Detail' : 'Select a node'}
              </p>
            </div>
            <div className="p-4">
              {selectedEvent ? (
                <NodeDetail event={selectedEvent} />
              ) : (
                <p className="text-sm text-slate-600 text-center py-8">
                  Click any node in the timeline to inspect it
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: sticky query interface */}
        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-6 space-y-4">
            <RecommendedAction phone={phone} />
            <QueryInterface phone={phone} />
          </div>
        </div>

      </div>
    </div>
  )
}
