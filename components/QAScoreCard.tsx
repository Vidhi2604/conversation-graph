import type { QAResult } from '@/lib/types'
import { getScoreColor, getScoreLabel } from '@/lib/qa-scorer'

interface QAScoreCardProps {
  qa: QAResult
  compact?: boolean
}

const BREAKDOWN_LABELS: Record<keyof QAResult['breakdown'], string> = {
  greeting: 'Greeting',
  empathy: 'Empathy',
  clarity: 'Clarity',
  objection_handling: 'Objection Handling',
  closing: 'Closing',
}

function ScoreBar({ value }: { value: number }) {
  const color =
    value >= 75 ? 'bg-emerald-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
    </div>
  )
}

export default function QAScoreCard({ qa, compact = false }: QAScoreCardProps) {
  const scoreColor = getScoreColor(qa.score)
  const label = getScoreLabel(qa.score)

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className={`text-3xl font-bold ${scoreColor}`}>{qa.score}</span>
          <span className="text-xs text-slate-500 capitalize">{label}</span>
        </div>
        <ul className="space-y-1">
          {qa.feedback.map((f, i) => (
            <li key={i} className="text-xs text-slate-400 flex gap-1.5">
              <span className="text-slate-600 mt-0.5">•</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          QA Score
        </p>
        <div className="flex items-baseline gap-2">
          <span className={`text-4xl font-bold ${scoreColor}`}>{qa.score}</span>
          <span className="text-xs text-slate-500 capitalize">{label}</span>
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-2">
        {(Object.entries(qa.breakdown) as [keyof QAResult['breakdown'], number][]).map(
          ([key, value]) => (
            <div key={key} className="flex items-center gap-3">
              <span className="w-32 text-xs text-slate-500 shrink-0">
                {BREAKDOWN_LABELS[key]}
              </span>
              <ScoreBar value={value} />
              <span className="w-8 text-right text-xs text-slate-400">{value}</span>
            </div>
          )
        )}
      </div>

      {/* Feedback */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Feedback
        </p>
        <ul className="space-y-1.5">
          {qa.feedback.map((f, i) => (
            <li key={i} className="text-xs text-slate-400 flex gap-2">
              <span className="text-slate-600 mt-0.5 shrink-0">•</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
