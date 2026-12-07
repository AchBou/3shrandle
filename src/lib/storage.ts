const PREFIX = '3shrandle:'

export interface Stats {
  played: number
  wins: number
  streak: number
  bestStreak: number
  lastWonPuzzle: number | null
}

const EMPTY_STATS: Stats = { played: 0, wins: 0, streak: 0, bestStreak: 0, lastWonPuzzle: null }

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

export const loadGuesses = (puzzle: number): string[] => read(`guesses:${puzzle}`, [])
export const saveGuesses = (puzzle: number, ids: string[]) => write(`guesses:${puzzle}`, ids)

export const loadStats = (): Stats => {
  const s = read<Stats>('stats', EMPTY_STATS)
  return { ...EMPTY_STATS, ...s }
}

/** Call once when the daily puzzle is solved. */
export function recordWin(puzzle: number): Stats {
  const s = loadStats()
  if (s.lastWonPuzzle === puzzle) return s
  const streak = s.lastWonPuzzle === puzzle - 1 ? s.streak + 1 : 1
  const next: Stats = {
    played: s.played + 1,
    wins: s.wins + 1,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    lastWonPuzzle: puzzle,
  }
  write('stats', next)
  return next
}

/** Current streak, reset if the player skipped a day. */
export function currentStreak(s: Stats, puzzle: number): number {
  return s.lastWonPuzzle !== null && s.lastWonPuzzle >= puzzle - 1 ? s.streak : 0
}
