import type { Friend } from '../lib/types'

export function photoUrl(photo: string) {
  if (/^(data:|https?:)/.test(photo)) return photo
  return import.meta.env.BASE_URL + photo
}

export function Avatar({ friend, size = 48 }: { friend: Pick<Friend, 'name' | 'photo'>; size?: number }) {
  const initials = friend.name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
  return friend.photo ? (
    <img className="avatar" src={photoUrl(friend.photo)} alt={friend.name} style={{ width: size, height: size }} />
  ) : (
    <div className="avatar avatar-initials" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials || '?'}
    </div>
  )
}
