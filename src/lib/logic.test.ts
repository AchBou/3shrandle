import { describe, expect, it } from 'vitest'
import { compareValue } from './compare'
import { dayIndex, dateInTimezone, pickFriend } from './daily'
import type { Attribute, Friend } from './types'

const single: Attribute = { id: 'city', label: 'City', type: 'single' }
const multi: Attribute = { id: 'met', label: 'Met', type: 'multi' }
const num: Attribute = { id: 'age', label: 'Age', type: 'number' }
const numTol: Attribute = { id: 'h', label: 'Height', type: 'number', tolerance: 5 }

describe('compareValue', () => {
  it('single: case-insensitive exact match', () => {
    expect(compareValue(single, 'Rabat ', 'rabat').status).toBe('correct')
    expect(compareValue(single, 'Rabat', 'Fes').status).toBe('wrong')
  })
  it('multi: all / some / none', () => {
    expect(compareValue(multi, ['School', 'Foot'], ['foot', 'school']).status).toBe('correct')
    expect(compareValue(multi, ['School'], ['School', 'Foot']).status).toBe('partial')
    expect(compareValue(multi, ['Work'], ['School']).status).toBe('wrong')
  })
  it('number: arrows point to the answer', () => {
    expect(compareValue(num, 25, 25)).toEqual({ status: 'correct' })
    expect(compareValue(num, 20, 25)).toEqual({ status: 'wrong', arrow: 'up' })
    expect(compareValue(num, 30, 25)).toEqual({ status: 'wrong', arrow: 'down' })
  })
  it('number: tolerance gives orange', () => {
    expect(compareValue(numTol, 175, 180)).toEqual({ status: 'partial', arrow: 'up' })
    expect(compareValue(numTol, 170, 180)).toEqual({ status: 'wrong', arrow: 'up' })
  })
  it('missing values are unknown', () => {
    expect(compareValue(single, undefined, 'x').status).toBe('unknown')
    expect(compareValue(multi, [], ['x']).status).toBe('unknown')
  })
})

const friends: Friend[] = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id, nicknames: [], values: {} }))

describe('daily', () => {
  it('computes the date in a timezone', () => {
    const d = new Date('2026-01-01T23:30:00Z')
    expect(dateInTimezone('UTC', d)).toBe('2026-01-01')
    expect(dateInTimezone('Africa/Casablanca', d)).toBe('2026-01-02')
  })
  it('counts days from start', () => {
    const s = { startDate: '2026-01-01', timezone: 'UTC' }
    expect(dayIndex(s, new Date('2026-01-01T10:00:00Z'))).toBe(0)
    expect(dayIndex(s, new Date('2026-01-11T10:00:00Z'))).toBe(10)
  })
  it('is deterministic and ignores friend order', () => {
    const reversed = [...friends].reverse()
    for (let i = 0; i < 20; i++) expect(pickFriend(friends, i)?.id).toBe(pickFriend(reversed, i)?.id)
  })
  it('shows everyone once per cycle and never twice in a row', () => {
    for (let cycle = 0; cycle < 10; cycle++) {
      const ids = new Set(friends.map((_, i) => pickFriend(friends, cycle * 5 + i)!.id))
      expect(ids.size).toBe(5)
    }
    for (let i = 1; i < 200; i++) expect(pickFriend(friends, i)!.id).not.toBe(pickFriend(friends, i - 1)!.id)
  })
})
