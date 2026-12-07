import { useEffect, useMemo, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { formatValue } from '../lib/compare'
import { dayIndex, pickFriend } from '../lib/daily'
import type { Attribute, AttributeType, AttributeValue, Friend, GameData } from '../lib/types'

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'

const uniqueId = (base: string, taken: string[]) => {
  let id = slugify(base)
  for (let i = 2; taken.includes(id); i++) id = `${slugify(base)}-${i}`
  return id
}

const isMissing = (v: AttributeValue | undefined) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0)

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...init })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error ?? res.statusText)
  return body
}

/** Center-crop + resize to a small square webp so the repo stays light. */
async function resizePhoto(file: File, size = 256): Promise<string> {
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
  return canvas.toDataURL('image/webp', 0.85)
}

type Tab = 'friends' | 'attributes' | 'settings'

export default function Admin() {
  const [game, setGame] = useState<GameData | null>(null)
  const [tab, setTab] = useState<Tab>('friends')
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<Friend | null>(null)

  useEffect(() => {
    api<GameData>('/api/game').then(setGame).catch((e) => setStatus(`Could not load: ${e.message}`))
  }, [])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const warnings = useMemo(() => (game ? validate(game) : []), [game])

  if (!game) return <div className="card">{status || 'Loading…'}</div>

  const update = (next: GameData) => {
    setGame(next)
    setDirty(true)
    setStatus('')
  }

  const save = async (next = game) => {
    // Drop values of attributes that no longer exist.
    const ids = new Set(next.attributes.map((a) => a.id))
    const clean: GameData = {
      ...next,
      friends: next.friends.map((f) => ({
        ...f,
        values: Object.fromEntries(Object.entries(f.values).filter(([k, v]) => ids.has(k) && !isMissing(v))),
      })),
    }
    try {
      await api('/api/game', { method: 'PUT', body: JSON.stringify(clean) })
      setGame(clean)
      setDirty(false)
      setStatus('Saved ✓')
    } catch (e) {
      setStatus(`Save failed: ${(e as Error).message}`)
    }
  }

  const today = pickFriend(game.friends, dayIndex(game.settings))

  return (
    <div className="card admin">
      <div className="admin-bar">
        <div className="tabs">
          {(['friends', 'attributes', 'settings'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'friends' ? `Friends (${game.friends.length})` : t[0]!.toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="spacer" />
        {dirty ? <span className="dirty">● Unsaved changes</span> : status && <span className={status.startsWith('Saved') ? 'saved' : 'dirty'}>{status}</span>}
        <button className="btn-primary" disabled={!dirty} onClick={() => save()}>Save</button>
      </div>

      {warnings.length > 0 && (
        <div className="warnings">
          ⚠️ {warnings.length} thing{warnings.length > 1 ? 's' : ''} to check:
          <ul>{warnings.slice(0, 8).map((w) => <li key={w}>{w}</li>)}</ul>
          {warnings.length > 8 && <span className="muted">…and {warnings.length - 8} more</span>}
        </div>
      )}

      {tab === 'friends' && (
        <>
          {editing ? (
            <FriendEditor
              key={editing.id}
              friend={editing}
              game={game}
              onCancel={() => setEditing(null)}
              onSave={async (f) => {
                const exists = game.friends.some((x) => x.id === f.id)
                const next = { ...game, friends: exists ? game.friends.map((x) => (x.id === f.id ? f : x)) : [...game.friends, f] }
                setEditing(null)
                await save(next)
              }}
            />
          ) : (
            <p style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn-primary" onClick={() => setEditing({ id: '', name: '', nicknames: [], values: {} })}>+ Add a friend</button>
              {today && <span className="muted">Today's friend: <strong>{today.name}</strong> (don't tell anyone 🤫)</span>}
            </p>
          )}
          <FriendsTable
            game={game}
            onEdit={(f) => { setEditing(f); scrollTo({ top: 0, behavior: 'smooth' }) }}
            onDelete={(f) => {
              if (confirm(`Delete ${f.name}?`)) update({ ...game, friends: game.friends.filter((x) => x.id !== f.id) })
            }}
          />
        </>
      )}

      {tab === 'attributes' && <AttributesEditor game={game} onChange={update} />}
      {tab === 'settings' && <SettingsEditor game={game} onChange={update} />}

      <p className="muted" style={{ marginTop: 20 }}>
        Changes are saved to <code>src/data/game.json</code> and photos to <code>public/friends/</code>.
        Commit and push to publish them on GitHub Pages.
      </p>
    </div>
  )
}

function validate(game: GameData): string[] {
  const out: string[] = []
  if (game.friends.length < 2) out.push('Add at least 2 friends to make the game playable.')
  const names = new Map<string, number>()
  for (const f of game.friends) {
    for (const n of [f.name, ...f.nicknames]) {
      const k = n.trim().toLowerCase()
      names.set(k, (names.get(k) ?? 0) + 1)
    }
  }
  for (const [n, c] of names) if (c > 1) out.push(`"${n}" is used by ${c} friends (names/nicknames should be unique).`)
  for (const f of game.friends) {
    const missing = game.attributes.filter((a) => isMissing(f.values[a.id])).map((a) => a.label)
    if (missing.length) out.push(`${f.name} is missing: ${missing.join(', ')}`)
  }
  return out
}

function FriendsTable({ game, onEdit, onDelete }: { game: GameData; onEdit: (f: Friend) => void; onDelete: (f: Friend) => void }) {
  if (game.friends.length === 0) return <p className="muted">No friends yet. Add the first one!</p>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th />
            <th>Name</th>
            {game.attributes.map((a) => <th key={a.id}>{a.label}</th>)}
            <th />
          </tr>
        </thead>
        <tbody>
          {game.friends.map((f) => (
            <tr key={f.id}>
              <td><Avatar friend={f} size={36} /></td>
              <td>
                <strong>{f.name}</strong>
                {f.nicknames.length > 0 && <div className="muted">{f.nicknames.join(', ')}</div>}
              </td>
              {game.attributes.map((a) => (
                <td key={a.id} className={isMissing(f.values[a.id]) ? 'missing' : ''}>{formatValue(a, f.values[a.id])}</td>
              ))}
              <td>
                <div className="actions">
                  <button className="btn btn-sm" onClick={() => onEdit(f)}>Edit</button>
                  <a className="btn btn-sm" href={`#/?test=${f.id}`} title="Play a test game where this friend is the answer">Test</a>
                  <button className="btn btn-sm btn-danger" onClick={() => onDelete(f)}>✕</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function FriendEditor({ friend, game, onSave, onCancel }: { friend: Friend; game: GameData; onSave: (f: Friend) => Promise<void>; onCancel: () => void }) {
  const isNew = !friend.id
  const [draft, setDraft] = useState<Friend>(friend)
  const [newPhoto, setNewPhoto] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Existing values of each attribute, offered as suggestions so spelling stays consistent.
  const suggestions = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const a of game.attributes) {
      const set = new Set<string>()
      for (const f of game.friends) {
        const v = f.values[a.id]
        if (Array.isArray(v)) v.forEach((x) => set.add(x))
        else if (typeof v === 'string' && v) set.add(v)
      }
      map[a.id] = [...set].sort()
    }
    return map
  }, [game])

  const setValue = (id: string, v: AttributeValue | undefined) => setDraft((d) => ({ ...d, values: { ...d.values, [id]: v } }))

  const submit = async () => {
    if (!draft.name.trim()) return setError('Name is required')
    setBusy(true)
    try {
      const id = draft.id || uniqueId(draft.name, game.friends.map((f) => f.id))
      let photo = draft.photo
      if (newPhoto) photo = (await api<{ photo: string }>('/api/photo', { method: 'POST', body: JSON.stringify({ id, dataUrl: newPhoto }) })).photo
      await onSave({ ...draft, id, photo, name: draft.name.trim() })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="editor">
      <h3>{isNew ? 'New friend' : `Edit ${friend.name}`}</h3>
      <div className="form-grid">
        <label className="field">
          Name *
          <input value={draft.name} autoFocus onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <div className="field">
          Nicknames
          <Chips values={draft.nicknames} onChange={(nicknames) => setDraft({ ...draft, nicknames })} placeholder="Type + Enter" />
        </div>
        <div className="field">
          Photo
          <div className="photo-field">
            <Avatar friend={{ name: draft.name || '?', photo: newPhoto ?? draft.photo }} size={56} />
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (file) setNewPhoto(await resizePhoto(file))
              }}
            />
          </div>
        </div>
        {game.attributes.map((a) => (
          <div className="field" key={a.id}>
            {a.label}{a.unit ? ` (${a.unit})` : ''}
            <ValueInput attr={a} value={draft.values[a.id]} suggestions={suggestions[a.id] ?? []} onChange={(v) => setValue(a.id, v)} />
          </div>
        ))}
      </div>
      {error && <p className="dirty">{error}</p>}
      <div className="editor-actions">
        <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? 'Saving…' : 'Save friend'}</button>
        <button className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}

function ValueInput({ attr, value, suggestions, onChange }: { attr: Attribute; value: AttributeValue | undefined; suggestions: string[]; onChange: (v: AttributeValue | undefined) => void }) {
  const listId = `sugg-${attr.id}`
  if (attr.type === 'number') {
    return (
      <input
        type="number"
        value={typeof value === 'number' ? value : ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
    )
  }
  if (attr.type === 'multi') {
    return <Chips values={Array.isArray(value) ? value : value ? [String(value)] : []} onChange={onChange} suggestions={suggestions} listId={listId} placeholder="Type + Enter" />
  }
  return (
    <>
      <input list={listId} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} />
      <datalist id={listId}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
    </>
  )
}

function Chips({ values, onChange, suggestions = [], listId, placeholder }: { values: string[]; onChange: (v: string[]) => void; suggestions?: string[]; listId?: string; placeholder?: string }) {
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim().replace(/,$/, '')
    if (t && !values.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...values, t])
    setText('')
  }
  return (
    <div className="chips">
      {values.map((v) => (
        <span className="chip" key={v}>
          {v}
          <button onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}>×</button>
        </span>
      ))}
      <input
        list={listId}
        value={text}
        placeholder={values.length ? '' : placeholder}
        onChange={(e) => {
          const v = e.target.value
          // Picking a suggestion from the datalist adds it right away.
          if (suggestions.includes(v)) { onChange(values.includes(v) ? values : [...values, v]); setText('') }
          else setText(v)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
          if (e.key === 'Backspace' && !text && values.length) onChange(values.slice(0, -1))
        }}
        onBlur={add}
      />
      {listId && <datalist id={listId}>{suggestions.filter((s) => !values.includes(s)).map((s) => <option key={s} value={s} />)}</datalist>}
    </div>
  )
}

function AttributesEditor({ game, onChange }: { game: GameData; onChange: (g: GameData) => void }) {
  const attrs = game.attributes
  const set = (list: Attribute[]) => onChange({ ...game, attributes: list })
  const patch = (i: number, p: Partial<Attribute>) => set(attrs.map((a, j) => (j === i ? { ...a, ...p } : a)))
  const move = (i: number, d: number) => {
    const list = [...attrs]
    const [a] = list.splice(i, 1)
    list.splice(i + d, 0, a!)
    set(list)
  }

  return (
    <>
      <p className="muted">
        These are the columns of the game. <b>Single</b> = one value (green/red). <b>Multi</b> = several values (orange when some match).
        <b> Number</b> = arrows ↑↓; "close within" turns it orange when the guess is that close.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Order</th><th>Label</th><th>Type</th><th>Unit</th><th>Close within</th><th /></tr>
          </thead>
          <tbody>
            {attrs.map((a, i) => (
              <tr key={a.id} className="attr-row">
                <td className="actions">
                  <button className="btn btn-sm" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="btn btn-sm" disabled={i === attrs.length - 1} onClick={() => move(i, 1)}>↓</button>
                </td>
                <td><input value={a.label} onChange={(e) => patch(i, { label: e.target.value })} /></td>
                <td>
                  <select value={a.type} onChange={(e) => patch(i, { type: e.target.value as AttributeType })}>
                    <option value="single">Single</option>
                    <option value="multi">Multi</option>
                    <option value="number">Number</option>
                  </select>
                </td>
                <td>{a.type === 'number' && <input value={a.unit ?? ''} placeholder="cm, kg…" onChange={(e) => patch(i, { unit: e.target.value || undefined })} />}</td>
                <td>
                  {a.type === 'number' && (
                    <input type="number" min={0} value={a.tolerance ?? ''} placeholder="exact"
                      onChange={(e) => patch(i, { tolerance: e.target.value === '' ? undefined : Number(e.target.value) })} />
                  )}
                </td>
                <td>
                  <button className="btn btn-sm btn-danger" onClick={() => {
                    if (confirm(`Delete the "${a.label}" column? Friends' values for it will be removed when you save.`)) set(attrs.filter((_, j) => j !== i))
                  }}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <button className="btn" onClick={() => {
          const label = prompt('Column name (e.g. "Favorite food")')
          if (label) set([...attrs, { id: uniqueId(label, attrs.map((a) => a.id)), label, type: 'single' }])
        }}>+ Add column</button>
      </p>
    </>
  )
}

function SettingsEditor({ game, onChange }: { game: GameData; onChange: (g: GameData) => void }) {
  const s = game.settings
  const set = (p: Partial<GameData['settings']>) => onChange({ ...game, settings: { ...s, ...p } })
  return (
    <div className="form-grid">
      <label className="field">
        Start date (puzzle #1)
        <input type="date" value={s.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        <span className="hint">Changing it changes which friend falls on which day.</span>
      </label>
      <label className="field">
        Timezone (when the day changes)
        <input value={s.timezone} onChange={(e) => set({ timezone: e.target.value })} placeholder="Africa/Casablanca" />
        <span className="hint">IANA name, e.g. Africa/Casablanca, Europe/Paris, Africa/Algiers.</span>
      </label>
    </div>
  )
}
