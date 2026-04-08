import { validateTranscript, getScoreLabel, getScoreColor } from '@/lib/qa-scorer'

// Mock the claude module so tests don't hit the real API
jest.mock('@/lib/claude', () => ({
  scoreCall: jest.fn().mockResolvedValue({
    score: 72,
    feedback: ['Good greeting', 'Clear explanation'],
    breakdown: {
      greeting: 80,
      empathy: 70,
      clarity: 75,
      objection_handling: 65,
      closing: 70,
    },
  }),
}))

describe('validateTranscript', () => {
  it('returns true for a non-empty string', () => {
    expect(validateTranscript('Hello, how can I help?')).toBe(true)
  })

  it('returns false for an empty string', () => {
    expect(validateTranscript('')).toBe(false)
  })

  it('returns false for a whitespace-only string', () => {
    expect(validateTranscript('   ')).toBe(false)
  })

  it('returns false for non-string values', () => {
    expect(validateTranscript(null)).toBe(false)
    expect(validateTranscript(42)).toBe(false)
    expect(validateTranscript(undefined)).toBe(false)
  })
})

describe('getScoreLabel', () => {
  it('returns "poor" for scores below 50', () => {
    expect(getScoreLabel(0)).toBe('poor')
    expect(getScoreLabel(49)).toBe('poor')
  })

  it('returns "average" for scores 50-64', () => {
    expect(getScoreLabel(50)).toBe('average')
    expect(getScoreLabel(64)).toBe('average')
  })

  it('returns "good" for scores 65-79', () => {
    expect(getScoreLabel(65)).toBe('good')
    expect(getScoreLabel(79)).toBe('good')
  })

  it('returns "excellent" for scores 80+', () => {
    expect(getScoreLabel(80)).toBe('excellent')
    expect(getScoreLabel(100)).toBe('excellent')
  })
})

describe('getScoreColor', () => {
  it('returns red class for scores below 50', () => {
    expect(getScoreColor(30)).toContain('red')
  })

  it('returns yellow class for scores 50-74', () => {
    expect(getScoreColor(60)).toContain('yellow')
  })

  it('returns green class for scores 75+', () => {
    expect(getScoreColor(85)).toContain('green')
  })
})
