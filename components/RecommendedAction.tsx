'use client'

import { useState, useEffect } from 'react'

interface RecommendedActionProps {
  journeyId: string
}

export default function RecommendedAction({ journeyId }: RecommendedActionProps) {
  const [recommendation, setRecommendation] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    async function fetch_() {
      setLoading(true)
      setError(false)
      try {
        const res = await fetch('/api/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ journey_id: journeyId }),
        })
        if (!res.ok) throw new Error()
        const data = (await res.json()) as { recommendation: string }
        setRecommendation(data.recommendation)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    fetch_()
  }, [journeyId])

  return (
    <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 overflow-hidden">
      <div className="border-b border-amber-800/50 px-4 py-3 flex items-center gap-2">
        <span className="text-amber-400">⚡</span>
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          Recommended Action
        </p>
      </div>
      <div className="p-4">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <svg className="h-3 w-3 animate-spin text-amber-400" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Analysing journey...
          </div>
        ) : error ? (
          <p className="text-xs text-slate-500">Unable to generate recommendation.</p>
        ) : (
          <p className="text-sm text-amber-100 leading-relaxed">{recommendation}</p>
        )}
      </div>
    </div>
  )
}
