import type { ConversationEvent } from '@/lib/types'
import { formatDateTimeUtc } from '@/lib/format-date'
import QAScoreCard from './QAScoreCard'

interface NodeDetailProps {
  event: ConversationEvent
}

const SENTIMENT_STYLES: Record<string, string> = {
  positive: 'bg-emerald-900/50 text-emerald-400 border border-emerald-800',
  neutral: 'bg-yellow-900/50 text-yellow-400 border border-yellow-800',
  negative: 'bg-red-900/50 text-red-400 border border-red-800',
}

const OUTCOME_STYLES: Record<string, string> = {
  completed: 'bg-emerald-900/50 text-emerald-400 border border-emerald-800',
  dropped: 'bg-red-900/50 text-red-400 border border-red-800',
  transferred: 'bg-amber-900/50 text-amber-400 border border-amber-800',
  follow_up_needed: 'bg-amber-900/50 text-amber-400 border border-amber-800',
  in_progress: 'bg-blue-900/50 text-blue-400 border border-blue-800',
  failed: 'bg-red-900/50 text-red-400 border border-red-800',
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${className}`}>
      {label.replace(/_/g, ' ')}
    </span>
  )
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
      {children}
    </p>
  )
}

function InfoRow({ label, value }: { label: string; value: string | number | undefined | null }) {
  if (value === undefined || value === null) return null
  return (
    <div className="flex gap-2 text-xs">
      <span className="shrink-0 text-slate-500 w-28">{label}</span>
      <span className="text-slate-300">{String(value)}</span>
    </div>
  )
}

export default function NodeDetail({ event }: NodeDetailProps) {
  const meta = event.metadata as Record<string, unknown> | undefined

  return (
    <div className="space-y-5 text-sm overflow-y-auto max-h-[70vh] pr-1">

      {/* Event header */}
      <div>
        <p className="font-semibold text-slate-100 capitalize text-base">
          {event.type}
          <span className="text-slate-500 font-normal text-sm"> via {event.channel}</span>
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {formatDateTimeUtc(event.timestamp)}
        </p>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        <Badge
          label={event.intent}
          className="bg-purple-900/50 text-purple-400 border border-purple-800"
        />
        <Badge
          label={event.sentiment}
          className={SENTIMENT_STYLES[event.sentiment] ?? ''}
        />
        {event.outcome && (
          <Badge label={event.outcome} className={OUTCOME_STYLES[event.outcome] ?? ''} />
        )}
        {event.direction && (
          <Badge
            label={event.direction}
            className="bg-slate-800 text-slate-400 border border-slate-700"
          />
        )}
      </div>

      {/* Agent + call info */}
      <div>
        <SectionHeader>Call Details</SectionHeader>
        <div className="space-y-1">
          <InfoRow label="Agent" value={event.agent_name} />
          <InfoRow label="Duration" value={event.duration ? `${event.duration}s` : undefined} />
          <InfoRow label="Direction" value={event.direction} />
          <InfoRow label="End Reason" value={event.call_end_reason?.replace(/_/g, ' ')} />
          <InfoRow label="Transfer" value={event.human_transfer_status?.replace(/_/g, ' ')} />
          <InfoRow label="Job ID" value={meta?.job_id as number | undefined} />
          <InfoRow label="Customer" value={meta?.customer_name as string | undefined} />
          <InfoRow label="Campaign ID" value={meta?.campaign_id as number | undefined} />
        </div>
      </div>

      {/* Conversation summary */}
      {event.transcript_snippet && (
        <div>
          <SectionHeader>Conversation Summary</SectionHeader>
          <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-slate-700 pl-3">
            {event.transcript_snippet}
          </p>
        </div>
      )}

      {/* QA score */}
      {event.qa && (
        <div>
          <SectionHeader>Call QA</SectionHeader>
          <QAScoreCard qa={event.qa} compact />
        </div>
      )}

    </div>
  )
}
