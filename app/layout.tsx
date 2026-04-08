import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Conversation Graph',
  description: 'Every click, message, intent and decision in a single queryable timeline.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <header className="border-b border-slate-800 px-6 py-4">
          <div className="mx-auto max-w-7xl flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded bg-sky-500 flex items-center justify-center">
                <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="font-semibold tracking-tight text-slate-100">Conversation Graph</span>
            </div>
            <span className="text-slate-600 text-sm hidden sm:block">
              — every interaction, one timeline
            </span>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}
