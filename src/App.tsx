import { lazy, Suspense, useEffect, useState } from 'react'
import Classic from './pages/Classic'

// The back-office only exists in dev (`npm run dev`); it is stripped from the GitHub Pages build.
const Admin = import.meta.env.DEV ? lazy(() => import('./pages/Admin')) : null

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const isAdmin = Admin && path === '/admin'
  const testAnswer = import.meta.env.DEV ? new URLSearchParams(query).get('test') ?? undefined : undefined

  return (
    <div className={`app ${isAdmin ? 'app-wide' : ''}`}>
      <header className="header">
        <a href="#/" className="logo">
          <span className="logo-3">3</span>shran<span className="logo-dle">dle</span>
        </a>
        <p className="tagline">Guess the friend of the day</p>
        {Admin && (
          <nav className="dev-nav">
            <a href="#/">Game</a> · <a href="#/admin">Back-office</a> <span className="badge">dev</span>
          </nav>
        )}
      </header>
      <main>
        {isAdmin ? (
          <Suspense fallback={<div className="card">Loading…</div>}>
            <Admin />
          </Suspense>
        ) : (
          <Classic key={testAnswer ?? 'daily'} testAnswerId={testAnswer} />
        )}
      </main>
    </div>
  )
}
