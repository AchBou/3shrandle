import { useMemo, useRef, useState } from 'react'
import type { Friend } from '../lib/types'
import { Avatar } from './Avatar'

const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

interface Props {
  friends: Friend[]
  onGuess: (f: Friend) => void
  disabled?: boolean
}

export function SearchBox({ friends, onGuess, disabled }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const matches = useMemo(() => {
    const q = fold(query)
    if (!q) return []
    return friends
      .filter((f) => [f.name, ...f.nicknames].some((n) => fold(n).includes(q)))
      .sort((a, b) => Number(!fold(a.name).startsWith(q)) - Number(!fold(b.name).startsWith(q)))
      .slice(0, 8)
  }, [friends, query])

  const submit = (f: Friend | undefined) => {
    if (!f) return
    onGuess(f)
    setQuery('')
    setActive(0)
    inputRef.current?.focus()
  }

  return (
    <div className="search">
      <div className="search-row">
        <input
          ref={inputRef}
          value={query}
          disabled={disabled}
          placeholder="Type a friend's name or nickname…"
          autoFocus
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
            if (e.key === 'Enter') submit(matches[active])
            if (e.key === 'Escape') setQuery('')
          }}
        />
        <button className="btn-guess" disabled={disabled || !matches.length} onClick={() => submit(matches[active])}>
          ➤
        </button>
      </div>
      {matches.length > 0 && (
        <ul className="search-list">
          {matches.map((f, i) => (
            <li
              key={f.id}
              className={i === active ? 'active' : ''}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => { e.preventDefault(); submit(f) }}
            >
              <Avatar friend={f} size={36} />
              <span>
                {f.name}
                {f.nicknames.length > 0 && <small> · {f.nicknames.join(', ')}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {query && matches.length === 0 && <div className="search-empty">No one by that name (or already guessed)</div>}
    </div>
  )
}
