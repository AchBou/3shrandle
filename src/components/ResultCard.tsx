import { useEffect, useState } from 'react'
import { compareFriends, STATUS_EMOJI } from '../lib/compare'
import { secondsUntilNextDay } from '../lib/daily'
import type { Attribute, Friend } from '../lib/types'
import { Avatar } from './Avatar'

interface Props {
  answer: Friend
  guesses: Friend[]
  attributes: Attribute[]
  puzzle: number
  timezone: string
  streak: number
  testMode: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

function Countdown({ timezone }: { timezone: string }) {
  const [left, setLeft] = useState(() => secondsUntilNextDay(timezone))
  useEffect(() => {
    const t = setInterval(() => {
      const s = secondsUntilNextDay(timezone)
      setLeft(s)
      if (s >= 86_399) location.reload() // new day: load the new friend
    }, 1000)
    return () => clearInterval(t)
  }, [timezone])
  return <span className="countdown">{pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)}</span>
}

export function ResultCard({ answer, guesses, attributes, puzzle, timezone, streak, testMode }: Props) {
  const [copied, setCopied] = useState(false)
  const tries = guesses.length

  const shareText = () => {
    // Oldest guess first; long games are trimmed so the message stays readable.
    const lines = guesses.map((g) => compareFriends(attributes, g, answer).map((r) => STATUS_EMOJI[r.status]).join(''))
    const shown = lines.length > 8 ? [...lines.slice(0, 7), `…+${lines.length - 8}`, lines[lines.length - 1]!] : lines
    const url = location.origin + import.meta.env.BASE_URL
    return `I found today's friend in #3shrandle #${puzzle} in ${tries} ${tries === 1 ? 'try' : 'tries'}! 🫂\n${shown.join('\n')}\n${url}`
  }

  const copy = async () => {
    const text = shareText()
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      window.prompt('Copy your result:', text)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="card result">
      <h2>GG! 🎉</h2>
      <Avatar friend={answer} size={110} />
      <p className="result-name">
        It was <strong>{answer.name}</strong>
      </p>
      <p>
        Found in <strong>{tries}</strong> {tries === 1 ? 'try' : 'tries'}
        {!testMode && streak > 1 && <> · 🔥 {streak}-day streak</>}
      </p>
      {testMode ? (
        <p className="muted">Test mode — nothing saved.</p>
      ) : (
        <>
          <button className="btn-primary" onClick={copy}>{copied ? 'Copied ✓' : 'Copy result 📋'}</button>
          <p className="muted">
            Next friend in <Countdown timezone={timezone} />
          </p>
        </>
      )}
    </div>
  )
}
