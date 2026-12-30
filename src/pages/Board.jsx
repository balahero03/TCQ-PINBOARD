// The public board: upcoming events pinned on cork, newest-soonest first.
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AREAS, tagOf } from '../constants.js'
import { DEFAULT_FILTERS, SOURCES, WHEN, activeCount, matches } from '../filters.js'
import { api, friendly, mode } from '../lib/api.js'
import { canPost, useAuth } from '../lib/auth-context.js'
import { formatShort, leafParts, monthKey, monthLabel, todayIst } from '../lib/dates.js'
import { Link } from '../lib/router.jsx'
import { useOverlay } from '../lib/use-overlay.js'
import { Attachment, Brand, Cats, CornerLinks, Pin, Title } from '../components/Decor.jsx'
import { lookOf, pinOf } from '../lib/look.js'

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// ── Column count follows the viewport ───────────────────────────────────────
const subscribeResize = (cb) => {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}
const columnsFor = (w) => (w >= 1860 ? 5 : w >= 1360 ? 4 : w >= 600 ? 3 : 2)
const useColumns = () => useSyncExternalStore(subscribeResize, () => columnsFor(window.innerWidth), () => 3)
// Room for the welcome note in the last column; otherwise it goes above them all.
const useRoomy = () => useSyncExternalStore(subscribeResize, () => window.innerWidth >= 960, () => true)

// ── The open event lives in the URL hash so it can be shared ────────────────
const subscribeHash = (cb) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
// A mangled link (like "/#%") should just show the board.
const readHash = () => {
  const raw = window.location.hash.slice(1)
  try { return decodeURIComponent(raw) } catch { return raw }
}
const useHash = () => useSyncExternalStore(subscribeHash, readHash, () => '')
const openEvent = (id) => { window.location.hash = id }
const closeEvent = () => {
  history.replaceState(null, '', window.location.pathname + window.location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

// Place each card in the currently shortest column so the board reads
// soonest-first left to right. The last column starts with the welcome note.
const WELCOME_HEIGHT = 1.25
// Cards show posters between 9:16 and 2:1; anything longer or wider is cropped
// on the board (the pop-up shows it whole).
const cardRatio = ({ w, h }) => Math.min(2, Math.max(9 / 16, w / h))
const estimate = (ev, width) => width / cardRatio(ev.poster)
function distribute(events, count, withWelcome) {
  const cols = Array.from({ length: count }, () => ({ h: 0, items: [] }))
  if (withWelcome) cols[count - 1].h = WELCOME_HEIGHT
  events.forEach((ev) => {
    const look = lookOf(ev.id)
    const col = cols.reduce((a, b) => (b.h < a.h ? b : a))
    // Each card goes just above or just below the previous one in the pile.
    const above = col.items.at(-1)
    col.items.push({ ev, look, z: above ? above.z + (look.over ? 1 : -1) : 1000, first: !above })
    col.h += estimate(ev, look.width)
  })
  return cols.map((c) => c.items)
}

// Cards go up in batches as you scroll, so a long board opens quickly. Adding
// to the end never moves a card that is already up.
const BATCH = 36

export default function Board() {
  const [events, setEvents] = useState(null)
  const [top, setTop] = useState(null)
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
    api.listBoard().then((evs) => setEvents(evs.map((ev, i) => ({ ...ev, pin: pinOf(i) }))), (e) => setError(friendly(e)))
    api.topContributor().then(setTop, () => {})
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
  const [limit, setLimit] = useState(BATCH)
  // Today's events get a space of their own above everything else.
  const todays = useMemo(() => visible.filter((ev) => ev.date === today), [visible, today])
  const later = useMemo(() => visible.filter((ev) => ev.date !== today), [visible, today])
  const upNext = useMemo(() => later.slice(0, limit), [later, limit])
  const more = later.length > limit
  const sentinel = useRef(null)
  useEffect(() => {
    if (!more) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setLimit((n) => n + BATCH) }, { rootMargin: '1500px' })
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [more, limit])

  const roomy = useRoomy()
  const welcome = useMemo(() => <Welcome postTo={postTo} top={top} />, [postTo, top])
  const loading = events === null && !error && mode !== 'none'

  return (
    <div className="frame">
      <div className="pb">
        <header className="pb-header">
          <Brand />
          <Title />
          <div className="pb-actions">
            <Link to={postTo} className="post-btn">Post an event</Link>
            <FilterButton ref={headerBtn} active={active} open={panelOpen} onClick={() => setPanelOpen(true)} />
          </div>
        </header>
        <h1 className="sr-only">The Pinboard: upcoming events in Chennai</h1>

        <main className="pb-board" aria-busy={loading}>
          {!roomy && welcome}
          {todays.length > 0 && (
            <section className="pb-today" aria-labelledby="today-heading">
              <h2 className="pb-label" id="today-heading">Happening today</h2>
              <Columns events={todays} count={columns} welcome={roomy ? welcome : null} topId={top?.id} />
            </section>
          )}
          {todays.length > 0 && later.length > 0 && <h2 className="pb-label pb-label--plain">Coming up</h2>}
          <Columns messy events={upNext} count={columns} welcome={roomy && todays.length === 0 ? welcome : null} topId={top?.id} />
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
          {more && <div ref={sentinel} className="pb-more" aria-hidden="true" />}
        </main>

        <CornerLinks />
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
          isTop={open.organiserId === top?.id}
          onClose={closeEvent}
          onPrev={index > 0 ? () => openEvent(list[index - 1].id) : null}
          onNext={index < list.length - 1 ? () => openEvent(list[index + 1].id) : null}
        />
      )}
    </div>
  )
}

// Cards in columns. `messy` lets them overlap like a real pinboard, each new
// card stuck over the one before; today's are laid out clear of each other.
function Columns({ events, count, welcome, messy = false, topId }) {
  const cols = useMemo(() => distribute(events, count, Boolean(welcome)), [events, count, welcome])
  return (
    <div className={`pb-cols${messy ? ' pb-cols--messy' : ''}`} style={{ '--cols': count }}>
      {cols.map((col, i) => (
        <div className="pb-col" key={i}>
          {i === count - 1 && welcome}
          {col.map(({ ev, look, z, first }) => (
            <EventCard key={ev.id} ev={ev} look={look} z={z} first={first} isTop={ev.organiserId === topId} />
          ))}
        </div>
      ))}
    </div>
  )
}

function Welcome({ postTo, top }) {
  return (
    <article className="welcome" aria-label="Welcome">
      <span className="att-pin att-pin--orange welcome-pin" />
      <h2>One city. One board. Plenty to do.</h2>
      <p>
        Chennai&rsquo;s one-stop notice board for all experiences pertaining to knowledge, culture, and beyond.
        Every week. Every month. Gather your friends and enjoy. The show never stops.
      </p>
      <p>
        <Link to={postTo}>Know something worth showing up for? Pin it up.</Link> The board is absolutely free to
        use. Read the posting rules and become a pinner.
      </p>
      {top && <p className="top-line"><span aria-hidden="true">★</span> Top pinner: <b>{top.name}</b></p>}
    </article>
  )
}

const EventCard = memo(function EventCard({ ev, look, z, first, isTop }) {
  const style = {
    // Tall posters swing further for the same tilt, so they get a little less.
    '--tilt': `${look.tilt * Math.min(1, cardRatio(ev.poster) * 1.1)}deg`,
    '--w': look.width,
    '--x': look.shift,
    '--lap': `${-look.lap}px`,
    '--drop': look.drop,
    '--z': z,
  }
  const tucked = !first && !look.over
  return (
    <div className={`pin-wrap${tucked ? ' is-tucked' : ''}`} style={style}>
      <button className="pin" onClick={() => openEvent(ev.id)} aria-label={`${ev.title}, ${formatShort(ev.date)}, ${ev.area}${isTop ? ', by the top pinner' : ''}`}>
        <img className="pin-img" src={ev.poster.thumb} width={ev.poster.w} height={ev.poster.h} style={{ aspectRatio: cardRatio(ev.poster) }} alt="" loading="lazy" decoding="async" />
      </button>
      <Attachment look={look} pin={ev.pin} tucked={tucked} />
      {isTop && <span className="stk" aria-hidden="true">★</span>}
    </div>
  )
})

// Count a view once per event per browser session.
function useCountView(id) {
  useEffect(() => {
    const key = `viewed:${id}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    api.recordView(id)
  }, [id])
}

function EventModal({ ev, isTop, onClose, onPrev, onNext }) {
  const leaf = leafParts(ev.date)
  const [copied, setCopied] = useState(false)
  const layer = useRef(null)
  const card = useRef(null)
  useCountView(ev.id)
  useOverlay(layer, onClose)

  // Each event starts from the top of the card.
  useEffect(() => { card.current.scrollTop = 0 }, [ev.id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' && onPrev) onPrev()
      else if (e.key === 'ArrowRight' && onNext) onNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onPrev, onNext])

  const share = async () => {
    const url = `${window.location.origin}/#${ev.id}`
    if (navigator.share) {
      try { await navigator.share({ title: ev.title, url }) } catch { /* dismissed */ }
      return
    }
    try { await navigator.clipboard.writeText(url) } catch { return window.prompt('Copy this link', url) }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="pm" role="dialog" aria-modal="true" aria-label={ev.title} onClick={onClose} ref={layer} tabIndex={-1}>
      <div className="pm-card" ref={card} onClick={(e) => e.stopPropagation()}>
        <div className="pm-media">
          <img src={ev.poster.src} width={ev.poster.w} height={ev.poster.h} style={{ '--ratio': ev.poster.w / ev.poster.h }} alt={`Poster: ${ev.title}`} />
          <Pin kind={ev.pin.kind} colour={ev.pin.colour} className="pm-pin" />
        </div>
        <div className="pm-info">
          <span className="att-tape pm-tape" />
          <time className="leaf" dateTime={ev.date}>
            <span className="leaf-weekday">{leaf.weekday}</span>
            <span className="leaf-day">{leaf.day}</span>
            <span className="leaf-month">{leaf.month}</span>
          </time>
          <span className="pin-board">{tagOf(ev)}</span>
          <h2 className={ev.title.length > 40 ? 'is-long' : undefined}>{ev.title}</h2>
          <dl className="pm-facts">
            <dt>Where</dt><dd>{ev.area}</dd>
            <dt>Pinned by</dt><dd>{ev.orgName}{isTop && <span className="chip chip--top">★ Top pinner</span>}</dd>
          </dl>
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
  const box = useRef(null)
  const searchRef = useRef(null)

  // Only offer months and areas that have events, plus counts for the switch.
  const months = useMemo(() => [...new Set(events.map((ev) => monthKey(ev.date)))].sort(), [events])
  const areas = useMemo(() => AREAS.filter((a) => events.some((ev) => ev.area === a)), [events])
  const counts = useMemo(() => ({
    all: events.length,
    tcq: events.filter((ev) => ev.isTcq).length,
    other: events.filter((ev) => !ev.isTcq).length,
  }), [events])

  useOverlay(box, onClose)
  // On touch screens this would pop the keyboard up over the sheet.
  useEffect(() => {
    if (window.matchMedia('(hover: hover) and (min-width: 761px)').matches) searchRef.current.focus()
  }, [])

  return (
    <div className="fp-layer" onClick={onClose}>
      <div ref={box} tabIndex={-1} className="fp" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
        <div className="fp-head">
          <span className="fp-heading">Filters</span>
          <button className="fp-x" onClick={onClose} aria-label="Close filters">×</button>
        </div>

        <input
          ref={searchRef}
          className="pb-search"
          type="search"
          placeholder="Search events, areas, pinners"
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
                onClick={() => set({ source: s.id })}
              >
                {s.label}<span className="seg-count">{counts[s.id]}</span>
              </button>
            ))}
          </div>
        </div>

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
