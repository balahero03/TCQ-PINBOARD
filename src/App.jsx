import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { BOARDS, PINS } from './pins.js'
import logoIcon from './assets/brand/logo-icon-brown.webp'
import logoWordmark from './assets/brand/logo-wordmark-brown.webp'
import './App.css'

const boardLabel = Object.fromEntries(BOARDS.map((b) => [b.id, b.label]))

const formatDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// ── Column count follows the viewport ───────────────────────────────────────
const subscribeResize = (cb) => {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}
const columnsFor = (w) => (w >= 1280 ? 4 : w >= 900 ? 3 : w >= 560 ? 2 : 1)
function useColumns() {
  return useSyncExternalStore(subscribeResize, () => columnsFor(window.innerWidth), () => 3)
}

// ── The open pin lives in the URL hash so pins can be shared ────────────────
const subscribeHash = (cb) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
function useHash() {
  return useSyncExternalStore(subscribeHash, () => decodeURIComponent(window.location.hash.slice(1)), () => '')
}
const openPin = (id) => { window.location.hash = id }
const closePin = () => {
  history.replaceState(null, '', window.location.pathname + window.location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

// Rough height of a card relative to its width, used to keep columns level.
const estimate = (pin) => {
  if (pin.image) return pin.image.h / pin.image.w + 0.35
  return pin.type === 'note' ? 0.75 : 0.45
}

// Place each pin in the currently shortest column, so the board reads
// newest-first left to right instead of column by column.
function distribute(pins, count) {
  const cols = Array.from({ length: count }, () => ({ h: 0, pins: [] }))
  for (const pin of pins) {
    const col = cols.reduce((a, b) => (b.h < a.h ? b : a))
    col.pins.push(pin)
    col.h += estimate(pin)
  }
  return cols.map((c) => c.pins)
}

export default function App() {
  const [board, setBoard] = useState('all')
  const [query, setQuery] = useState('')
  const columns = useColumns()
  const hash = useHash()

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PINS.filter((p) => board === 'all' || p.board === board).filter(
      (p) => !q || `${p.title} ${p.text ?? ''} ${boardLabel[p.board]}`.toLowerCase().includes(q),
    )
  }, [board, query])

  const counts = useMemo(() => {
    const c = { all: PINS.length }
    for (const p of PINS) c[p.board] = (c[p.board] ?? 0) + 1
    return c
  }, [])

  const openIndex = visible.findIndex((p) => p.id === hash)
  // A shared link can point at a pin hidden by the current filter: still open it.
  const open = openIndex >= 0 ? visible[openIndex] : PINS.find((p) => p.id === hash)
  const list = openIndex >= 0 ? visible : PINS
  const index = open ? list.indexOf(open) : -1

  return (
    <div className="pb">
      <header className="pb-header">
        <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
          <img src={logoIcon} alt="" className="pb-brand-icon" />
          <img src={logoWordmark} alt="The Curiosity Quotient" className="pb-brand-word" />
        </a>
        <a className="pb-back outline-btn" href="https://tcqindia.com">Visit tcqindia.com</a>
      </header>

      <section className="pb-intro">
        <p className="pb-eyebrow"><span className="dot-line" />The Pinboard</p>
        <h1>Things we found, made <em>and loved.</em></h1>
        <p className="pb-lede">
          Moments from our quizzes, circles, collabs and workshops, plus notes and links
          worth your curiosity.
        </p>
      </section>

      <nav className="pb-filters" aria-label="Filter pins">
        <div className="pb-chips" role="tablist">
          {[{ id: 'all', label: 'All' }, ...BOARDS].filter((b) => counts[b.id]).map((b) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={board === b.id}
              className={`pb-chip${board === b.id ? ' is-active' : ''}`}
              onClick={() => setBoard(b.id)}
            >
              {b.label}<span className="pb-chip-count">{counts[b.id]}</span>
            </button>
          ))}
        </div>
        <input
          className="pb-search"
          type="search"
          placeholder="Search pins"
          aria-label="Search pins"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </nav>

      <main className="pb-board" style={{ '--cols': columns }}>
        {visible.length === 0 ? (
          <p className="pb-empty">Nothing pinned here yet.</p>
        ) : (
          distribute(visible, columns).map((col, i) => (
            <div className="pb-col" key={i}>
              {col.map((pin) => <PinCard key={pin.id} pin={pin} />)}
            </div>
          ))
        )}
      </main>

      <footer className="pb-footer">
        <span>The Curiosity Quotient · Chennai</span>
        <a href="https://tcqindia.com">tcqindia.com</a>
      </footer>

      {open && (
        <PinModal
          pin={open}
          onClose={closePin}
          onPrev={index > 0 ? () => openPin(list[index - 1].id) : null}
          onNext={index < list.length - 1 ? () => openPin(list[index + 1].id) : null}
        />
      )}
    </div>
  )
}

function PinCard({ pin }) {
  return (
    <button
      className={`pin pin--${pin.type}`}
      onClick={() => openPin(pin.id)}
      aria-label={`Open pin: ${pin.title}`}
    >
      {pin.image && (
        <img
          className="pin-img"
          src={pin.image.src}
          width={pin.image.w}
          height={pin.image.h}
          alt=""
          loading="lazy"
          decoding="async"
        />
      )}
      <span className="pin-body">
        <span className="pin-board">{boardLabel[pin.board]}</span>
        <span className="pin-title">{pin.title}</span>
        {pin.text && <span className="pin-text">{pin.text}</span>}
        {pin.type === 'link' && pin.url && (
          <span className="pin-host"><span className="dot-line" />{hostOf(pin.url)}</span>
        )}
      </span>
    </button>
  )
}

function PinModal({ pin, onClose, onPrev, onNext }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && onPrev) onPrev()
      else if (e.key === 'ArrowRight' && onNext) onNext()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose, onPrev, onNext])

  const share = async () => {
    const url = `${window.location.origin}/#${pin.id}`
    if (navigator.share) {
      try { await navigator.share({ title: pin.title, url }) } catch { /* dismissed */ }
      return
    }
    await navigator.clipboard?.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="pm" role="dialog" aria-modal="true" aria-label={pin.title} onClick={onClose}>
      <div className={`pm-card pm-card--${pin.type}`} onClick={(e) => e.stopPropagation()}>
        {pin.image && (
          <div className="pm-media">
            <img src={pin.image.src} width={pin.image.w} height={pin.image.h} alt={pin.title} />
          </div>
        )}
        <div className="pm-info">
          <span className="pin-board">{boardLabel[pin.board]} · {formatDate(pin.date)}</span>
          <h2>{pin.title}</h2>
          {pin.text && <p>{pin.text}</p>}
          <div className="pm-actions">
            {pin.url && (
              <a className="outline-btn" href={pin.url} target="_blank" rel="noopener noreferrer">
                Open {hostOf(pin.url)}
              </a>
            )}
            <button className="outline-btn" onClick={share}>{copied ? 'Link copied' : 'Share'}</button>
          </div>
        </div>
        <button className="pm-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      {onPrev && (
        <button className="pm-nav pm-nav--prev" onClick={(e) => { e.stopPropagation(); onPrev() }} aria-label="Previous pin">
          <span className="dot-line dot-line--reverse" />
        </button>
      )}
      {onNext && (
        <button className="pm-nav pm-nav--next" onClick={(e) => { e.stopPropagation(); onNext() }} aria-label="Next pin">
          <span className="dot-line" />
        </button>
      )}
    </div>
  )
}
