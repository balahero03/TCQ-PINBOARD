import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { BOARDS, PINS } from './pins.js'
import { CAT_PATH } from './cats.js'
import logoLockup from './assets/brand/logo-lockup-white.webp'
import './App.css'

const boardLabel = Object.fromEntries(BOARDS.map((b) => [b.id, b.label]))

const formatDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// Stable pseudo-random number per pin, so each pin keeps its tilt and
// attachment between visits without storing them.
const seedOf = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)

const ATTACHMENTS = ['pin', 'tape', 'pin', 'pins', 'tapes', 'clip']
const PIN_COLOURS = ['orange', 'cream', 'maroon', 'white']

function lookOf(pin) {
  const seed = seedOf(pin.id)
  return {
    tilt: ((seed % 9) - 4) * 0.55, // -2.2deg .. 2.2deg
    attach: pin.attach ?? ATTACHMENTS[seed % ATTACHMENTS.length],
    colour: PIN_COLOURS[(seed >> 4) % PIN_COLOURS.length],
  }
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
  if (pin.image) return pin.image.h / pin.image.w + 0.4
  return pin.type === 'note' ? 0.9 : 0.55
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
    <div className="frame">
      <div className="pb">
        <header className="pb-header">
          <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
            <img src={logoLockup} alt="The Curiosity Quotient" />
          </a>
          <a className="pb-back outline-btn" href="https://tcqindia.com">Visit tcqindia.com</a>
        </header>

        <Hero />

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
      </div>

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

// ── Hero: cut-out title, the welcome note, and the cats watching the board ──
// Each letter is a scrap of paper; the look cycles so neighbours never match.
const LETTER_LOOKS = ['cream', 'orange', 'white', 'brown', 'cream-serif', 'orange-serif']
const LETTER_TILTS = [-4, 3, -2, 5, -3, 2, -5, 3]

function Hero() {
  return (
    <section className="hero">
      <div className="hero-title">
        <span className="hero-the">The</span>
        <h1 className="hero-word" aria-label="Pinboard">
          {'PINBOARD'.split('').map((ch, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`cut cut--${LETTER_LOOKS[(i * 5) % LETTER_LOOKS.length]}`}
              style={{ '--tilt': `${LETTER_TILTS[i]}deg`, '--i': i }}
            >
              {ch}
              {i === 0 && <span className="att-pin att-pin--cream cut-pin" />}
              {i === 4 && <span className="att-tape cut-tape" />}
            </span>
          ))}
        </h1>
        <p className="hero-sub"><span className="dot-line" />Chennai&rsquo;s wall of curiosity</p>
      </div>

      <article className="welcome" aria-label="Welcome">
        <span className="att-pin att-pin--orange welcome-pin" />
        <h2>Welcome to the Pinboard</h2>
        <p>
          A wall of things we found, made and loved: moments from our events, questions we
          couldn&rsquo;t stop thinking about, and links worth your time.
        </p>
        <span className="welcome-sign">TCQ</span>
      </article>

      <Cats />
    </section>
  )
}

function Cats() {
  return (
    <div className="cats" aria-hidden="true">
      <svg viewBox="25 798 995 372" fill="none" overflow="visible">
        <mask id="cats-draw" maskUnits="userSpaceOnUse" x="0" y="780" width="1040" height="400">
          <path className="cats-reveal" d={CAT_PATH} pathLength="1" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        </mask>
        <path d={CAT_PATH} fill="var(--cream-light)" fillRule="evenodd" mask="url(#cats-draw)" />
        <path className="cats-ground" d="M -3000 1078 L 36 1078" pathLength="1" />
        <path className="cats-ground" d="M 1009 1054 L 4000 1054" pathLength="1" />
      </svg>
    </div>
  )
}

// ── Things that hold a pin to the board ─────────────────────────────────────
function Attachment({ kind, colour }) {
  switch (kind) {
    case 'tape':
      return <span className="att-tape att-tape--top" />
    case 'tapes':
      return (
        <>
          <span className="att-tape att-tape--tl" />
          <span className="att-tape att-tape--tr" />
        </>
      )
    case 'clip':
      return (
        <svg className="att-clip" viewBox="0 0 22 64" aria-hidden="true">
          <path d="M15 20 V48 a4 4 0 0 1 -8 0 V12 a7 7 0 0 1 14 0 V50 a10 10 0 0 1 -20 0 V22" />
        </svg>
      )
    case 'pins':
      return (
        <>
          <span className={`att-pin att-pin--${colour} att-pin--tl`} />
          <span className={`att-pin att-pin--${colour} att-pin--tr`} />
        </>
      )
    default:
      return <span className={`att-pin att-pin--${colour} att-pin--top`} />
  }
}

const STICKERS = { new: 'New', star: '★', question: '?', tcq: 'TCQ' }

function PinCard({ pin }) {
  const look = lookOf(pin)
  return (
    <div className={`pin-wrap pin-wrap--${look.attach}`} style={{ '--tilt': `${look.tilt}deg` }}>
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
      <Attachment kind={look.attach} colour={look.colour} />
      {pin.sticker && STICKERS[pin.sticker] && (
        <span className={`stk stk--${pin.sticker}`} aria-hidden="true">{STICKERS[pin.sticker]}</span>
      )}
    </div>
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
