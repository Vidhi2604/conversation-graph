'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()
  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const id = inputValue.trim()
    if (!id) {
      setError('Please enter a Call ID or User ID.')
      return
    }
    setError('')
    router.push(`/journey/${encodeURIComponent(id)}`)
  }

  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col items-center justify-center px-4">
      <div className="w-full max-w-2xl text-center">

        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-sky-400">
          Conversation Intelligence
        </p>

        <h1 className="mb-5 text-4xl font-bold tracking-tight text-slate-100 sm:text-5xl leading-tight">
          Find out why your customers drop —{' '}
          <span className="text-sky-400">before you lose them.</span>
        </h1>

        <p className="mb-3 text-base text-slate-400 leading-relaxed max-w-xl mx-auto">
          Paste a Call ID or User ID. We reconstruct the full customer journey,
          score every interaction, and tell you exactly what went wrong — and what to do next.
        </p>

        <div className="flex items-center justify-center gap-6 mb-10 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            Journey reconstruction
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
            QA scoring
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Recommended actions
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Natural language query
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter Call ID or User ID..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-400 active:bg-sky-600"
            >
              Analyse
            </button>
          </div>
          {error && <p className="text-left text-xs text-red-400">{error}</p>}
        </form>

        <p className="mt-6 text-xs text-slate-600">
          Try the demo:{' '}
          <button
            onClick={() => setInputValue('call_demo_001')}
            className="text-sky-600 hover:text-sky-400 underline underline-offset-2"
          >
            call_demo_001
          </button>
        </p>

      </div>
    </div>
  )
}
