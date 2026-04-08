import type { JourneyInsights as JourneyInsightsType } from '@/lib/types'

interface JourneyInsightsProps {
  insights: JourneyInsightsType
}

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'text-emerald-400',
  neutral: 'text-yellow-400',
  negative: 'text-red-400',
}

const OUTCOME_COLOR: Record<string, string> = {
  completed: 'text-emerald-400',
  dropped: 'text-red-400',
  transferred: 'text-amber-400',
  follow_up_needed: 'text-amber-400',
  in_progress: 'text-blue-400',
  failed: 'text-red-400',
}

interface MetricCardProps {
  label: string
  value: string
  valueClass?: string
  sub?: string
}

function MetricCard({ label, value, valueClass = 'text-slate-100', sub }: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
        {label}
      </p>
      <p className={`text-2xl font-bold ${valueClass}`}>{value}</p>
      {sub && <p className="text-xs text-slate-600 mt-0.5 capitalize">{sub.replace(/_/g, ' ')}</p>}
    </div>
  )
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`
}

export default function JourneyInsights({ insights }: JourneyInsightsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <MetricCard
        label="Touchpoints"
        value={String(insights.total_touchpoints)}
        sub={`${insights.agents_involved.length} agent${insights.agents_involved.length > 1 ? 's' : ''}`}
      />
      <MetricCard
        label="Outcome"
        value={insights.journey_outcome?.replace(/_/g, ' ') ?? 'Unknown'}
        valueClass={OUTCOME_COLOR[insights.journey_outcome ?? ''] ?? 'text-slate-400'}
      />
      <MetricCard
        label="Sentiment"
        value={insights.overall_sentiment}
        valueClass={SENTIMENT_COLOR[insights.overall_sentiment] ?? 'text-slate-400'}
      />
      <MetricCard
        label="Total Talk Time"
        value={formatDuration(insights.total_duration_seconds)}
      />
      <MetricCard
        label="Agents"
        value={
          insights.agents_involved.length > 0 ? insights.agents_involved.join(', ') : '—'
        }
        valueClass="text-sm text-slate-300 font-medium mt-1"
      />
    </div>
  )
}
