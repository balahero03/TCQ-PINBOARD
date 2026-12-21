// The public board: upcoming events pinned on cork, newest-soonest first.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AREAS, CATEGORIES, WINGS, tagOf } from '../constants.js'
import { DEFAULT_FILTERS, SOURCES, WHEN, activeCount, matches } from '../filters.js'
import { api, friendly, mode } from '../lib/api.js'
import { canPost, useAuth } from '../lib/auth-context.js'
import { formatDay, formatShort, monthKey, monthLabel, todayIst } from '../lib/dates.js'
import { Link } from '../lib/router.jsx'
import { Attachment, Cats, Footer, Title } from '../components/Decor.jsx'
import { lookOf } from '../lib/look.js'
import logoLockup from '../assets/brand/logo-lockup-white.webp'

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// ── Column count follows the viewport ───────────────────────────────────────
const subscribeResize = (cb) => {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}
const columnsFor = (w) => (w >= 1280 ? 4 : w >= 900 ? 3 : w >= 560 ? 2 : 1)
const useColumns = () => useSyncExternalStore(subscribeResize, () => columnsFor(window.innerWidth), () => 3)

// ── The open event lives in the URL hash so it can be shared ────────────────
const subscribeHash = (cb) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const useHash = () => useSyncExternalStore(subscribeHash, () => decodeURIComponent(window.location.hash.slice(1)), () => '')
const openEvent = (id) => { window.location.hash = id }
const closeEvent = () => {
  history.replaceState(null, '', window.location.pathname + window.location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

// Place each card in the currently shortest column so the board reads
// soonest-first left to right. The last column starts with the welcome note.
const WELCOME_HEIGHT = 0.85
const estimate = (ev) => ev.poster.h / ev.poster.w + 0.45
function distribute(events, count) {
  const cols = Array.from({ length: count }, () => ({ h: 0, items: [] }))
  cols[count - 1].h = WELCOME_HEIGHT
  for (const ev of events) {
    const col = cols.reduce((a, b) => (b.h < a.h ? b : a))
    col.items.push(ev)
    col.h += estimate(ev)
  }
  return cols.map((c) => c.items)
}

export default function Board() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [query, setQuery] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)
  const [today] = useState(todayIst)
  const columns = useColumns()
  const hash = useHash()
  const { profile } = useAuth()

  useEffect(() => {
    document.title = 'The Pinboard · The Curiosity Quotient'
    if (mode === 'none') return
    api.listBoard().then(setEvents, (e) => setError(friendly(e)))
  }, [])

  const all = useMemo(() => events ?? [], [events])
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter((ev) => matches(ev, filters, q, today))
  }, [all, filters, query, today])

  const openIndex = visible.findIndex((ev) => ev.id === hash)
  // A shared link can point at an event hidden by the current filters: still open it.
  const open = openIndex >= 0 ? visible[openIndex] : all.find((ev) => ev.id === hash)
  const list = openIndex >= 0 ? visible : all
  const index = open ? list.indexOf(open) : -1

  const active = activeCount(filters) + (query.trim() !== '')

  // Once the header's Filters button scrolls away, a floating copy takes over.
  const headerBtn = useRef(null)
  const [headerBtnVisible, setHeaderBtnVisible] = useState(true)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setHeaderBtnVisible(e.isIntersecting))
    io.observe(headerBtn.current)
    return () => io.disconnect()
  }, [])

  const postTo = canPost(profile) ? '/organiser/new' : '/login?next=/organiser/new'
  const cols = distribute(visible, columns)
  const loading = events === null && !error && mode !== 'none'

  return (
    <div className="frame">
      <div className="pb">
        <header className="pb-header">
          <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
            <img src={logoLockup} alt="The Curiosity Quotient" />
          </a>
          <Title />
          <div className="pb-actions">
            <Link to={postTo} className="post-btn">Post an event</Link>
            <FilterButton ref={headerBtn} active={active} open={panelOpen} onClick={() => setPanelOpen(true)} />
          </div>
        </header>
        <h1 className="sr-only">The Pinboard: upcoming events in Chennai</h1>

        <main className="pb-board" style={{ '--cols': columns }} aria-busy={loading}>
          {cols.map((col, i) => (
            <div className="pb-col" key={i}>
              {i === columns - 1 && <Welcome />}
              {col.map((ev) => <EventCard key={ev.id} ev={ev} today={today} />)}
            </div>
          ))}
          {loading && <p className="pb-empty pb-empty--quiet">Pinning up the board…</p>}
          {(error || mode === 'none') && (
            <div className="pb-empty">
              <p>{error || 'The board is being set up. Check back soon.'}</p>
            </div>
          )}
          {events && !error && visible.length === 0 && (
            all.length === 0 ? (
              <div className="pb-empty">
                <p>No upcoming events pinned yet.</p>
                <Link to={postTo} className="outline-btn">Post the first one</Link>
              </div>
            ) : (
              <div className="pb-empty">
                <p>Nothing matches those filters.</p>
                <button className="outline-btn" onClick={() => { setFilters(DEFAULT_FILTERS); setQuery('') }}>Clear filters</button>
              </div>
            )
          )}
        </main>

        <Footer />
        <Cats />
      </div>

      <FilterButton floating hidden={headerBtnVisible} active={active} open={panelOpen} onClick={() => setPanelOpen(true)} />
      {panelOpen && (
        <FilterPopup
          events={all}
          filters={filters}
          setFilters={setFilters}
          query={query}
          setQuery={setQuery}
          shown={visible.length}
          onClose={() => setPanelOpen(false)}
        />
      )}
      {open && (
        <EventModal
          ev={open}
          onClose={closeEvent}
          onPrev={index > 0 ? () => openEvent(list[index - 1].id) : null}
          onNext={index < list.length - 1 ? () => openEvent(list[index + 1].id) : null}
        />
      )}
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

const STICKERS = { today: 'Today', tcq: 'TCQ' }

function EventCard({ ev, today }) {
  const look = lookOf(ev.id)
  const sticker = ev.date === today ? 'today' : ev.isTcq ? 'tcq' : null
  return (
    <div className={`pin-wrap pin-wrap--${look.attach}`} style={{ '--tilt': `${look.tilt}deg` }}>
      <button className="pin pin--photo" onClick={() => openEvent(ev.id)} aria-label={`Open event: ${ev.title}`}>
        <img className="pin-img" src={ev.poster.src} width={ev.poster.w} height={ev.poster.h} alt="" loading="lazy" decoding="async" />
        <span className="pin-body">
          <span className="pin-board">{tagOf(ev)}</span>
          <span className="pin-title">{ev.title}</span>
          <span className="pin-when">{formatShort(ev.date)}{ev.time && ` · ${ev.time}`} · {ev.area}</span>
        </span>
      </button>
      <Attachment kind={look.attach} colour={look.colour} />
      {sticker && <span className={`stk stk--${sticker}`} aria-hidden="true">{STICKERS[sticker]}</span>}
    </div>
  )
}

// Count a view once per event per browser session.
function useCountView(id) {
  useEffect(() => {
    const key = `viewed:${id}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    api.recordView(id)
  }, [id])
}

function EventModal({ ev, onClose, onPrev, onNext }) {
  const [copied, setCopied] = useState(false)
  useCountView(ev.id)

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
    const url = `${window.location.origin}/#${ev.id}`
    if (navigator.share) {
      try { await navigator.share({ title: ev.title, url }) } catch { /* dismissed */ }
      return
    }
    await navigator.clipboard?.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="pm" role="dialog" aria-modal="true" aria-label={ev.title} onClick={onClose}>
      <div className="pm-card" onClick={(e) => e.stopPropagation()}>
        <div className="pm-media">
          <img src={ev.poster.src} width={ev.poster.w} height={ev.poster.h} alt={`Poster: ${ev.title}`} />
        </div>
        <div className="pm-info">
          <span className="pin-board">{tagOf(ev)}</span>
          <h2>{ev.title}</h2>
          <dl className="pm-facts">
            <dt>When</dt><dd>{formatDay(ev.date)}{ev.time && `, ${ev.time}`}</dd>
            <dt>Where</dt><dd>{ev.venue ? `${ev.venue}, ${ev.area}` : ev.area}</dd>
            <dt>By</dt><dd>{ev.orgName}</dd>
          </dl>
          {ev.description && <p>{ev.description}</p>}
          <div className="pm-actions">
            {ev.bookingUrl && (
              <a className="fp-show" href={ev.bookingUrl} target="_blank" rel="noopener noreferrer nofollow" onClick={() => api.recordClick(ev.id)}>
                Book / register
              </a>
            )}
            <button className="outline-btn" onClick={share}>{copied ? 'Link copied' : 'Share'}</button>
          </div>
          {ev.bookingUrl && <span className="pm-host">Opens {hostOf(ev.bookingUrl)}</span>}
        </div>
        <button className="pm-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      {onPrev && (
        <button className="pm-nav pm-nav--prev" onClick={(e) => { e.stopPropagation(); onPrev() }} aria-label="Previous event">
          <span className="dot-line dot-line--reverse" />
        </button>
      )}
      {onNext && (
        <button className="pm-nav pm-nav--next" onClick={(e) => { e.stopPropagation(); onNext() }} aria-label="Next event">
          <span className="dot-line" />
        </button>
      )}
    </div>
  )
}

// ── Filters: a button in the header that opens a pop-up ─────────────────────
function FilterButton({ ref, active, open, onClick, floating = false, hidden = false }) {
  return (
    <button
      ref={ref}
      className={`filter-btn${floating ? ' filter-btn--float' : ''}${hidden ? ' is-hidden' : ''}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      onClick={onClick}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M9 15h2" /></svg>
      Filters
      {active > 0 && <span className="filter-badge">{active}</span>}
    </button>
  )
}

function FilterPopup({ events, filters, setFilters, query, setQuery, shown, onClose }) {
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }))
  const searchRef = useRef(null)

  // Only offer months and areas that have events, plus counts for the switch.
  const months = useMemo(() => [...new Set(events.map((ev) => monthKey(ev.date)))].sort(), [events])
  const areas = useMemo(() => AREAS.filter((a) => events.some((ev) => ev.area === a)), [events])
  const counts = useMemo(() => ({
    all: events.length,
    tcq: events.filter((ev) => ev.isTcq).length,
    other: events.filter((ev) => !ev.isTcq).length,
  }), [events])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    // Phones would pop the keyboard up over the sheet, so only focus search on wide screens.
    if (window.innerWidth > 760) searchRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fp-layer" onClick={onClose}>
      <div className="fp" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
        <div className="fp-head">
          <span className="fp-heading">Filters</span>
          <button className="fp-x" onClick={onClose} aria-label="Close filters">×</button>
        </div>

        <input
          ref={searchRef}
          className="pb-search"
          type="search"
          placeholder="Search events, organisers, venues"
          aria-label="Search events"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="fp-group">
          <span className="fp-title">Show</span>
          <div className="seg" role="radiogroup" aria-label="Whose events">
            {SOURCES.map((s) => (
              <button
                key={s.id}
                role="radio"
                aria-checked={filters.source === s.id}
                className={`seg-btn${filters.source === s.id ? ' is-active' : ''}`}
                onClick={() => set({ source: s.id, wing: 'all', category: 'all' })}
              >
                {s.label}<span className="seg-count">{counts[s.id]}</span>
              </button>
            ))}
          </div>
        </div>

        {filters.source === 'tcq' && (
          <ChipGroup title="Wing" options={[{ id: 'all', label: 'All wings' }, ...WINGS]} value={filters.wing} onChange={(wing) => set({ wing })} />
        )}
        {filters.source === 'other' && (
          <ChipGroup title="Category" options={[{ id: 'all', label: 'All kinds' }, ...CATEGORIES]} value={filters.category} onChange={(category) => set({ category })} />
        )}

        <ChipGroup title="When" options={WHEN} value={filters.when} onChange={(when) => set({ when, month: '' })} />

        <div className="fp-row">
          <label className="fp-field">
            <span className="fp-title">Month</span>
            <select value={filters.month} onChange={(e) => set({ month: e.target.value, when: 'any' })}>
              <option value="">Any month</option>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
          </label>
          <label className="fp-field">
            <span className="fp-title">Area</span>
            <select value={filters.area} onChange={(e) => set({ area: e.target.value })}>
              <option value="">All of Chennai</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        </div>

        <div className="fp-foot">
          <button className="fp-clear" onClick={() => { setFilters(DEFAULT_FILTERS); setQuery('') }}>Clear all</button>
          <button className="fp-show" onClick={onClose}>Show {shown} {shown === 1 ? 'event' : 'events'}</button>
        </div>
      </div>
    </div>
  )
}

function ChipGroup({ title, options, value, onChange }) {
  return (
    <div className="fp-group">
      <span className="fp-title">{title}</span>
      <div className="fp-chips">
        {options.map((o) => (
          <button key={o.id} aria-pressed={value === o.id} className={`pb-chip${value === o.id ? ' is-active' : ''}`} onClick={() => onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
