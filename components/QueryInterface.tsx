'use client'

import { useState, type FormEvent } from 'react'

interface QueryInterfaceProps {
  journeyId: string
}

const SUGGESTED_QUESTIONS = [
  'Why did this user drop off?',
  'How many touchpoints before conversion?',
  'What was the turning point in this journey?',
  'Which agent performed best?',
]

export default function QueryInterface({ journeyId }: QueryInterfaceProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent | null, overrideQuestion?: string) {
    e?.preventDefault()
    const q = (overrideQuestion ?? question).trim()
    if (!q) return

    setLoading(true)
    setAnswer('')
    setError('')

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journey_id: journeyId, question: q }),
      })

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error ?? 'Request failed')
      }

      const data = (await res.json()) as { answer: string }
      setAnswer(data.answer)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  function handleSuggestion(q: string) {
    setQuestion(q)
    handleSubmit(null, q)
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Ask the Journey
      </p>

      {/* Suggestions */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => handleSuggestion(q)}
            disabled={loading}
            className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:border-sky-600 hover:text-sky-400 transition disabled:opacity-40"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about this user's journey..."
          maxLength={500}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Asking
            </span>
          ) : (
            'Ask'
          )}
        </button>
      </form>

      {/* Answer */}
      {answer && (
        <div className="rounded-lg border border-slate-700 bg-slate-950 p-4">
          <p className="text-xs text-slate-500 mb-2">Answer</p>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{answer}</p>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  )
}
