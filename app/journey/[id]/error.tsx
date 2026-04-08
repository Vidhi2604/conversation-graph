'use client'

export default function JourneyError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <p className="text-lg font-semibold text-slate-200">Couldn&apos;t load this journey</p>
      <p className="text-sm text-slate-500">
        The AgentX / Nurix request failed (network, workspace ID, or optional API key). Check server
        logs for the full error.
      </p>
      <pre className="max-h-40 w-full overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 text-left text-xs text-red-300/90">
        {error.message}
      </pre>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400"
        >
          Try again
        </button>
        <a
          href="/"
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
        >
          Home
        </a>
      </div>
    </div>
  )
}
