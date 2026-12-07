import { compareFriends, formatValue } from '../lib/compare'
import type { Attribute, Friend } from '../lib/types'
import { Avatar } from './Avatar'

interface Props {
  attributes: Attribute[]
  guess: Friend
  answer: Friend
  animate: boolean
}

export function GuessRow({ attributes, guess, answer, animate }: Props) {
  const results = compareFriends(attributes, guess, answer)
  return (
    <div className="row">
      <div className={`tile tile-friend ${animate ? 'flip' : ''}`}>
        <Avatar friend={guess} size={56} />
        <span className="tile-name">{guess.name}</span>
      </div>
      {attributes.map((attr, i) => {
        const r = results[i]!
        return (
          <div
            key={attr.id}
            className={`tile ${r.status} ${animate ? 'flip' : ''}`}
            style={animate ? { animationDelay: `${(i + 1) * 0.3}s` } : undefined}
          >
            {r.arrow && <span className={`arrow arrow-${r.arrow}`} aria-label={r.arrow === 'up' ? 'higher' : 'lower'} />}
            <span className="tile-value">{formatValue(attr, guess.values[attr.id])}</span>
          </div>
        )
      })}
    </div>
  )
}

export function GuessHeader({ attributes }: { attributes: Attribute[] }) {
  return (
    <div className="row row-header">
      <div className="tile-label">Friend</div>
      {attributes.map((a) => (
        <div key={a.id} className="tile-label">{a.label}</div>
      ))}
    </div>
  )
}
