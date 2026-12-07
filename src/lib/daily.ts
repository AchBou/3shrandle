import type { Friend, Settings } from './types'

const DAY_MS = 86_400_000

/** Falls back to UTC if the timezone in settings is mistyped. */
const safeTz = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz })
    return tz
  } catch {
    return "UTC"
  }
}

/** Today's date (YYYY-MM-DD) in the given timezone. */
export function dateInTimezone(timezone: string, now = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: safeTz(timezone), year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Days between startDate and today (0 on the start day). */
export function dayIndex(settings: Settings, now = new Date()): number {
  const today = Date.parse(dateInTimezone(settings.timezone, now) + 'T00:00:00Z')
  const start = Date.parse(settings.startDate + 'T00:00:00Z')
  return Math.floor((today - start) / DAY_MS)
}

/** Seconds until midnight in the given timezone. */
export function secondsUntilNextDay(timezone: string, now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz(timezone), hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  return 86_400 - (get('hour') * 3600 + get('minute') * 60 + get('second'))
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffledCycle(ids: string[], cycle: number): string[] {
  const rand = mulberry32(cycle * 7919 + 12345)
  const arr = [...ids]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Friend of the day. Friends are shuffled once per "cycle" (one cycle = one day per friend),
 * so nobody comes back before everyone has had their turn.
 */
export function pickFriend(friends: Friend[], index: number): Friend | undefined {
  if (friends.length === 0 || index < 0) return undefined
  const ids = friends.map((f) => f.id).sort()
  const n = ids.length
  const cycle = Math.floor(index / n)
  const pos = index % n
  const order = shuffledCycle(ids, cycle)
  // Avoid the same friend two days in a row across a cycle boundary.
  if (cycle > 0 && n > 1 && order[0] === shuffledCycle(ids, cycle - 1)[n - 1]) {
    ;[order[0], order[1]] = [order[1], order[0]]
  }
  return friends.find((f) => f.id === order[pos])
}
