// Pure utility functions only — no server-side imports.
// scoreCallTranscript lives in the API route to avoid bundling claude.ts on the client.

export function validateTranscript(transcript: unknown): transcript is string {
  return typeof transcript === 'string' && transcript.trim().length > 0
}

export function getScoreLabel(score: number): 'poor' | 'average' | 'good' | 'excellent' {
  if (score < 50) return 'poor'
  if (score < 65) return 'average'
  if (score < 80) return 'good'
  return 'excellent'
}

export function getScoreColor(score: number): string {
  if (score < 50) return 'text-red-500'
  if (score < 75) return 'text-yellow-500'
  return 'text-green-500'
}
