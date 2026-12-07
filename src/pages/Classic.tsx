import { useEffect, useMemo, useState, type ReactNode } from 'react'
import gameData from '../data/game.json'
import { GuessHeader, GuessRow } from '../components/GuessRow'
import { ResultCard } from '../components/ResultCard'
import { SearchBox } from '../components/SearchBox'
import { Avatar } from '../components/Avatar'
import { dayIndex, pickFriend } from '../lib/daily'
import { currentStreak, loadGuesses, loadStats, recordWin, saveGuesses } from '../lib/storage'
import type { GameData } from '../lib/types'

const game = gameData as GameData

export default function Classic({ testAnswerId }: { testAnswerId?: string }) {
  const { attributes, friends, settings } = game
  const index = dayIndex(settings)
  const puzzle = index + 1
  const testMode = !!testAnswerId

  const answer = testMode ? friends.find((f) => f.id === testAnswerId) : pickFriend(friends, index)
  const yesterday = testMode ? undefined : pickFriend(friends, index - 1)

  const [guessIds, setGuessIds] = useState<string[]>(() => (testMode ? [] : loadGuesses(puzzle)))
  const [animateId, setAnimateId] = useState<string | null>(null)
  const [stats, setStats] = useState(loadStats)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => setGuessIds(testMode ? [] : loadGuesses(puzzle)), [testAnswerId, puzzle, testMode])

  const guesses = useMemo(
    () => guessIds.map((id) => friends.find((f) => f.id === id)).filter((f) => f !== undefined),
    [guessIds, friends],
  )
  const won = !!answer && guessIds.includes(answer.id)
  const remaining = friends.filter((f) => !guessIds.includes(f.id))

  if (index < 0) return <div className="card"><h2>3shrandle starts on {settings.startDate} ⏳</h2></div>
  if (!answer) return <div className="card"><h2>No friends yet!</h2><p>Add some in the back-office (<code>npm run dev</code> → <code>#/admin</code>).</p></div>

  const guess = (id: string) => {
    const next = [...guessIds, id]
    setGuessIds(next)
    setAnimateId(id)
    if (testMode) return
    saveGuesses(puzzle, next)
    if (id === answer.id) setStats(recordWin(puzzle))
  }

  const revealDelay = animateId ? (attributes.length + 1) * 300 + 400 : 0

  return (
    <>
      <div className="card intro">
        <h2>Guess today's friend!</h2>
        <p className="muted">
          Type any friend to begin. {testMode ? <strong>🧪 Test mode</strong> : <>Puzzle #{puzzle}</>}
          <button className="link" onClick={() => setShowHelp(true)}>How to play?</button>
        </p>
        {!won && <SearchBox friends={remaining} onGuess={(f) => guess(f.id)} />}
      </div>

      {won && <DelayedResult delay={revealDelay}>
        <ResultCard
          answer={answer}
          guesses={guesses}
          attributes={attributes}
          puzzle={puzzle}
          timezone={settings.timezone}
          streak={currentStreak(stats, puzzle)}
          testMode={testMode}
        />
      </DelayedResult>}

      {guesses.length > 0 && (
        <div className="board">
          <div className="board-inner">
            <GuessHeader attributes={attributes} />
            {[...guesses].reverse().map((g) => (
              <GuessRow key={g.id} attributes={attributes} guess={g} answer={answer} animate={g.id === animateId} />
            ))}
          </div>
        </div>
      )}

      {guesses.length > 0 && <Legend />}

      {yesterday && (
        <p className="yesterday muted">
          Yesterday's friend was <Avatar friend={yesterday} size={24} /> <strong>{yesterday.name}</strong>
        </p>
      )}

      {showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}
    </>
  )
}

function DelayedResult({ delay, children }: { delay: number; children: ReactNode }) {
  const [show, setShow] = useState(delay === 0)
  useEffect(() => {
    if (delay === 0) return
    const t = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  return show ? <>{children}</> : null
}

function Legend() {
  return (
    <div className="legend">
      <span><i className="sq correct" /> Correct</span>
      <span><i className="sq partial" /> Partial / close</span>
      <span><i className="sq wrong" /> Wrong</span>
      <span>↑↓ Higher / lower</span>
    </div>
  )
}

function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <h2>How to play</h2>
        <p>Every day there's a new mystery friend. Guess any friend and each of their traits will be compared to the mystery one:</p>
        <ul>
          <li><i className="sq correct" /> <b>Green</b> — exactly the same</li>
          <li><i className="sq partial" /> <b>Orange</b> — some overlap (e.g. one shared "met through"), or a number that's very close</li>
          <li><i className="sq wrong" /> <b>Red</b> — nothing in common</li>
          <li><b>↑ / ↓</b> — the mystery friend's number is higher / lower</li>
          <li><b>?</b> — unknown info</li>
        </ul>
        <p>Everyone gets the same friend. Share your result in the group chat! The friend changes at midnight.</p>
        <button className="btn-primary" onClick={onClose}>Got it</button>
      </div>
    </div>
  )
}
