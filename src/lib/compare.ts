import type { Attribute, AttributeValue, Friend, TileResult } from './types'

const norm = (s: string) => s.trim().toLowerCase()

const isEmpty = (v: AttributeValue | undefined) =>
  v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (typeof v === 'number' && Number.isNaN(v))

const toList = (v: AttributeValue): string[] =>
  (Array.isArray(v) ? v : [String(v)]).map(norm).filter(Boolean)

export function compareValue(attr: Attribute, guess: AttributeValue | undefined, answer: AttributeValue | undefined): TileResult {
  if (isEmpty(guess) || isEmpty(answer)) return { status: 'unknown' }

  switch (attr.type) {
    case 'number': {
      const g = Number(guess)
      const a = Number(answer)
      if (g === a) return { status: 'correct' }
      const arrow = a > g ? 'up' : 'down'
      const close = attr.tolerance !== undefined && Math.abs(a - g) <= attr.tolerance
      return { status: close ? 'partial' : 'wrong', arrow }
    }
    case 'multi': {
      const g = new Set(toList(guess!))
      const a = new Set(toList(answer!))
      const shared = [...g].filter((x) => a.has(x)).length
      if (shared === g.size && shared === a.size) return { status: 'correct' }
      return { status: shared > 0 ? 'partial' : 'wrong' }
    }
    default: {
      return { status: norm(String(guess)) === norm(String(answer)) ? 'correct' : 'wrong' }
    }
  }
}

export function compareFriends(attributes: Attribute[], guess: Friend, answer: Friend): TileResult[] {
  return attributes.map((attr) => compareValue(attr, guess.values[attr.id], answer.values[attr.id]))
}

export function formatValue(attr: Attribute, v: AttributeValue | undefined): string {
  if (isEmpty(v)) return '?'
  if (Array.isArray(v)) return v.join(', ')
  if (attr.type === 'number' && attr.unit) return `${v} ${attr.unit}`
  return String(v)
}

export const STATUS_EMOJI: Record<TileResult['status'], string> = {
  correct: '🟩',
  partial: '🟧',
  wrong: '🟥',
  unknown: '⬛',
}
