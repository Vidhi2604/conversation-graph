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
  converted: 'text-emerald-400',
  dropped: 'text-red-400',
  follow_up_needed: 'text-amber-400',
  in_progress: 'text-blue-400',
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
      {sub && <p className="text-xs text-slate-600 mt-0.5 capitalize">{sub.replace('_', ' ')}</p>}
    </div>
  )
}

export default function JourneyInsights({ insights }: JourneyInsightsProps) {
  const dropOffLabel = insights.drop_off_point
    ? `${insights.drop_off_point.type} via ${insights.drop_off_point.channel}`
    : null

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <MetricCard
        label="Touchpoints"
        value={String(insights.total_touchpoints)}
        sub={`Entry: ${insights.entry_point.channel}`}
      />
      <MetricCard
        label="Outcome"
        value={insights.journey_outcome?.replace('_', ' ') ?? 'Unknown'}
        valueClass={OUTCOME_COLOR[insights.journey_outcome ?? ''] ?? 'text-slate-400'}
      />
      <MetricCard
        label="Overall Sentiment"
        value={insights.overall_sentiment}
        valueClass={SENTIMENT_COLOR[insights.overall_sentiment] ?? 'text-slate-400'}
      />
      <MetricCard
        label="Drop-off"
        value={dropOffLabel ?? 'None'}
        valueClass={dropOffLabel ? 'text-red-400 text-base font-semibold mt-1' : 'text-emerald-400'}
      />
    </div>
  )
}
