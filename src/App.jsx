import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { CATEGORIES, PINS, WINGS } from './pins.js'
import {
  DEFAULT_FILTERS, SORTS, SOURCES, WHEN,
  activeCount, dayOf, matches, monthKey, monthLabel, sortPins, startOfToday, tagOf,
} from './filters.js'
import { CAT_PATH } from './cats.js'
import logoLockup from './assets/brand/logo-lockup-white.webp'
import './App.css'

const formatDay = (iso) =>
  dayOf(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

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
  if (pin.image) return pin.image.h / pin.image.w + 0.45
  return pin.type === 'note' ? 0.9 : 0.6
}
const WELCOME_HEIGHT = 0.85

// Place each pin in the currently shortest column, so the board reads
// newest-first left to right. The last column starts with the welcome note,
// which sits under the "Visit tcqindia.com" button.
function distribute(pins, count) {
  const cols = Array.from({ length: count }, () => ({ h: 0, pins: [] }))
  cols[count - 1].h = WELCOME_HEIGHT
  for (const pin of pins) {
    const col = cols.reduce((a, b) => (b.h < a.h ? b : a))
    col.pins.push(pin)
    col.h += estimate(pin)
  }
  return cols.map((c) => c.pins)
}

const countBy = (key) => PINS.reduce((c, p) => ({ ...c, [p[key]]: (c[p[key]] ?? 0) + 1 }), {})
const SOURCE_COUNTS = { all: PINS.length, ...countBy('source') }
const MONTHS = [...new Set(PINS.map((p) => monthKey(p.date)))].sort().reverse()

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [query, setQuery] = useState('')
  const columns = useColumns()
  const hash = useHash()
  const [today] = useState(startOfToday)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sortPins(PINS.filter((p) => matches(p, filters, q, today)), filters.sort, today)
  }, [filters, query, today])

  const openIndex = visible.findIndex((p) => p.id === hash)
  // A shared link can point at a pin hidden by the current filters: still open it.
  const open = openIndex >= 0 ? visible[openIndex] : PINS.find((p) => p.id === hash)
  const list = openIndex >= 0 ? visible : PINS
  const index = open ? list.indexOf(open) : -1

  const cols = distribute(visible, columns)

  return (
    <div className="frame">
      <div className="pb">
        <header className="pb-header">
          <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
            <img src={logoLockup} alt="The Curiosity Quotient" />
          </a>
          <Title />
          <a className="pb-back outline-btn" href="https://tcqindia.com">Visit tcqindia.com</a>
        </header>

        <Toolbar filters={filters} setFilters={setFilters} query={query} setQuery={setQuery} shown={visible.length} />

        <main className="pb-board" style={{ '--cols': columns }}>
          {cols.map((col, i) => (
            <div className="pb-col" key={i}>
              {i === columns - 1 && <Welcome />}
              {col.map((pin) => <PinCard key={pin.id} pin={pin} today={today} />)}
            </div>
          ))}
          {visible.length === 0 && (
            <div className="pb-empty">
              <p>Nothing pinned here yet.</p>
              <button className="outline-btn" onClick={() => { setFilters(DEFAULT_FILTERS); setQuery('') }}>
                Clear filters
              </button>
            </div>
          )}
        </main>

        <footer className="pb-footer">
          <span>The Curiosity Quotient · Chennai</span>
          <a href="https://tcqindia.com">tcqindia.com</a>
        </footer>

        <Cats />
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

// ── Toolbar: TCQ / other switch, Filters panel, search ───────────────────────
function Toolbar({ filters, setFilters, query, setQuery, shown }) {
  const [panelOpen, setPanelOpen] = useState(false)
  const ref = useRef(null)
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }))
  const active = activeCount(filters)

  // Close the panel on Escape or a click outside the toolbar.
  useEffect(() => {
    if (!panelOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setPanelOpen(false) }
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setPanelOpen(false) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [panelOpen])

  return (
    <nav className="pb-filters" aria-label="Filter pins" ref={ref}>
      <div className="seg" role="tablist" aria-label="Whose events">
        {SOURCES.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={filters.source === s.id}
            className={`seg-btn${filters.source === s.id ? ' is-active' : ''}`}
            onClick={() => set({ source: s.id, wing: 'all', category: 'all' })}
          >
            {s.label}<span className="seg-count">{SOURCE_COUNTS[s.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="pb-tools">
        <button
          className={`filter-btn${panelOpen ? ' is-open' : ''}`}
          aria-expanded={panelOpen}
          aria-controls="filter-panel"
          onClick={() => setPanelOpen((o) => !o)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M9 15h2" /></svg>
          Filters
          {active > 0 && <span className="filter-badge">{active}</span>}
        </button>
        <input
          className="pb-search"
          type="search"
          placeholder="Search pins"
          aria-label="Search pins"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {panelOpen && (
        <div className="fp" id="filter-panel" role="region" aria-label="Filters">
          {filters.source === 'tcq' && (
            <ChipGroup
              title="Wing"
              options={[{ id: 'all', label: 'All wings' }, ...WINGS]}
              value={filters.wing}
              onChange={(wing) => set({ wing })}
            />
          )}
          {filters.source === 'other' && (
            <ChipGroup
              title="Category"
              options={[{ id: 'all', label: 'All kinds' }, ...CATEGORIES]}
              value={filters.category}
              onChange={(category) => set({ category })}
            />
          )}
          {filters.source === 'all' && (
            <p className="fp-hint">Pick <b>TCQ events</b> to filter by wing, or <b>Other events</b> to filter by kind.</p>
          )}

          <ChipGroup title="When" options={WHEN} value={filters.when} onChange={(when) => set({ when, month: '' })} />

          <div className="fp-row">
            <label className="fp-field">
              <span className="fp-title">Month</span>
              <select value={filters.month} onChange={(e) => set({ month: e.target.value, when: 'any' })}>
                <option value="">Any month</option>
                {MONTHS.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </select>
            </label>
            <label className="fp-field">
              <span className="fp-title">Timeline</span>
              <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>

          <div className="fp-foot">
            <span>{shown} {shown === 1 ? 'pin' : 'pins'}</span>
            <button className="fp-clear" onClick={() => setFilters((f) => ({ ...DEFAULT_FILTERS, source: f.source }))}>
              Clear
            </button>
            <button className="outline-btn fp-done" onClick={() => setPanelOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </nav>
  )
}

function ChipGroup({ title, options, value, onChange }) {
  return (
    <div className="fp-group">
      <span className="fp-title">{title}</span>
      <div className="fp-chips">
        {options.map((o) => (
          <button
            key={o.id}
            aria-pressed={value === o.id}
            className={`pb-chip${value === o.id ? ' is-active' : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Title (in the header) ───────────────────────────────────────────────────
// Each letter is a scrap of paper; the look cycles so neighbours never match.
const LETTER_LOOKS = ['cream', 'orange', 'white', 'brown', 'cream-serif', 'orange-serif']
const LETTER_TILTS = [-4, 3, -2, 5, -3, 2, -5, 3]

function Title() {
  return (
    <div className="hero-title">
      <span className="hero-the">The</span>
      <h1 className="hero-word" aria-label="The Pinboard">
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
      <p className="hero-sub">Chennai&rsquo;s wall of curiosity</p>
    </div>
  )
}

function Welcome() {
  return (
    <article className="welcome" aria-label="Welcome">
      <span className="att-pin att-pin--orange welcome-pin" />
      <h2>Welcome to the Pinboard</h2>
      <p>
        A wall of things we found, made and loved: moments from our events, questions we
        couldn&rsquo;t stop thinking about, and links worth your time.
      </p>
      <span className="welcome-sign">TCQ</span>
    </article>
  )
}

// The cats from the main site's intro, fixed to the bottom of the screen with
// their backs to us, watching the pins scroll past.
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

const STICKERS = { new: 'New', star: '★', question: '?', tcq: 'TCQ', today: 'Today' }

function PinCard({ pin, today }) {
  const look = lookOf(pin)
  const isToday = dayOf(pin.date).getTime() === today.getTime()
  const sticker = isToday ? 'today' : pin.sticker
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
          <span className="pin-board">{tagOf(pin)}</span>
          <span className="pin-title">{pin.title}</span>
          <span className="pin-when">{formatDay(pin.date)}{pin.time && ` · ${pin.time}`}{pin.venue && ` · ${pin.venue}`}</span>
          {pin.text && <span className="pin-text">{pin.text}</span>}
          {pin.type === 'link' && pin.url && (
            <span className="pin-host"><span className="dot-line" />{hostOf(pin.url)}</span>
          )}
        </span>
      </button>
      <Attachment kind={look.attach} colour={look.colour} />
      {sticker && STICKERS[sticker] && (
        <span className={`stk stk--${sticker}`} aria-hidden="true">{STICKERS[sticker]}</span>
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
          <span className="pin-board">{tagOf(pin)}</span>
          <h2>{pin.title}</h2>
          <span className="pm-when">{formatDay(pin.date)}{pin.time && ` · ${pin.time}`}{pin.venue && ` · ${pin.venue}`}</span>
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
