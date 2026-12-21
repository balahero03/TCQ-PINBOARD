// The frame around every page except the board: same cork, header and cats,
// with the page's content on cream paper.
import { useEffect, useRef } from 'react'
import { api } from '../lib/api.js'
import { canPost, isAdmin, useAuth } from '../lib/auth-context.js'
import { Link } from '../lib/router.jsx'
import { navigate, usePath } from '../lib/nav.js'
import { Cats, Footer, Title } from './Decor.jsx'
import logoLockup from '../assets/brand/logo-lockup-white.webp'

export function Shell({ title, wide = false, children }) {
  const { profile } = useAuth()
  const path = usePath()
  useEffect(() => { document.title = `${title} · The Pinboard` }, [title])

  const signOut = async () => {
    await api.signOut()
    navigate('/')
  }
  const navLink = (to, label) => (
    <Link to={to} className={`shell-link${path === to ? ' is-current' : ''}`}>{label}</Link>
  )

  return (
    <div className="frame">
      <div className="pb">
        <header className="pb-header shell-header">
          <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
            <img src={logoLockup} alt="The Curiosity Quotient" />
          </a>
          <Title small />
          <nav className="shell-nav" aria-label="Account">
            {canPost(profile) ? (
              <>
                {navLink('/organiser', 'My events')}
                {isAdmin(profile) && navLink('/admin', 'Admin')}
                <button className="shell-link" onClick={signOut}>Log out</button>
              </>
            ) : (
              navLink('/', 'Back to the board')
            )}
          </nav>
        </header>
        <main className={`shell-main${wide ? ' shell-main--wide' : ''}`}>{children}</main>
        <Footer />
        <Cats />
      </div>
    </div>
  )
}

// A sheet of paper for a page's content, pinned at the top.
export function Paper({ heading, intro, children, className = '' }) {
  return (
    <section className={`paper ${className}`}>
      <span className="att-pin att-pin--orange paper-pin" />
      {heading && <h1 className="paper-heading">{heading}</h1>}
      {intro && <p className="paper-intro">{intro}</p>}
      {children}
    </section>
  )
}

// Pages for approved organisers (or admins only, with `admin`).
export function RequireOrganiser({ admin = false, children }) {
  const { loading, session, profile } = useAuth()
  const path = usePath()
  const allowed = admin ? isAdmin(profile) : canPost(profile)

  useEffect(() => {
    if (!loading && !session) navigate(`/login?next=${encodeURIComponent(path + window.location.search)}`, { replace: true })
  }, [loading, session, path])

  if (loading || !session) return <Shell title="Loading"><p className="shell-wait">Loading…</p></Shell>
  if (!allowed) {
    return (
      <Shell title="Not allowed">
        <Paper heading={admin ? 'Admins only' : 'Not approved yet'}
          intro={admin ? 'This page is for the pinboard admin.' : 'Your organiser account is not approved, so you cannot post yet.'}>
          <div className="form-actions">
            <Link to="/" className="outline-btn">Back to the board</Link>
            <button className="outline-btn" onClick={async () => { await api.signOut(); navigate('/login') }}>Log in as someone else</button>
          </div>
        </Paper>
      </Shell>
    )
  }
  return children(profile)
}

// A small modal for confirming actions (delete, take down).
export function Dialog({ title, children, confirmLabel, danger = false, busy = false, onConfirm, onCancel }) {
  const ref = useRef(null)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  return (
    <div className="fp-layer dialog-layer" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog-title">{title}</h2>
        <div className="dialog-body">{children}</div>
        <div className="form-actions">
          <button className="outline-btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button ref={ref} className={`solid-btn${danger ? ' solid-btn--danger' : ''}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function Notice({ kind = 'info', children }) {
  if (!children) return null
  return <p className={`notice notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}
