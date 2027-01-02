// The admin's dashboard: every poster, and every pinner account.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { POSTED_AS, TAKEDOWN_REASONS } from '../constants.js'
import { api, friendly } from '../lib/api.js'
import { formatSpan, formatStamp, isOn, todayIst } from '../lib/dates.js'
import { Link } from '../lib/router.jsx'
import { Dialog, Notice, Paper, RequireOrganiser, Shell } from '../components/Shell.jsx'
import { statusOf } from '../lib/status.js'

export default function Admin({ tab }) {
  return <RequireOrganiser admin>{(profile) => <AdminPage tab={tab} profile={profile} />}</RequireOrganiser>
}

const postedAs = Object.fromEntries(POSTED_AS.map((o) => [o.id, o.label]))

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// Spreadsheet-safe CSV (quotes, and a leading ' on cells Excel would run as formulas).
function downloadCsv(name, header, rows) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}-${todayIst()}.csv` })
  a.click()
  URL.revokeObjectURL(url)
}

function AdminPage({ tab, profile }) {
  const [events, setEvents] = useState(null)
  const [organisers, setOrganisers] = useState(null)
  const [top, setTop] = useState(null)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(() => {
    const msg = sessionStorage.getItem('flash')
    sessionStorage.removeItem('flash')
    return msg ?? ''
  })

  const load = useCallback(() => Promise.all([api.listAllEvents(), api.listOrganisers()]).then(
    ([ev, org]) => { setEvents(ev); setOrganisers(org) },
    (e) => setError(friendly(e)),
  ), [])
  useEffect(() => { load() }, [load])
  useEffect(() => { api.topContributor().then(setTop, () => {}) }, [events])

  // Run an admin action, then reload so the lists show the database's truth.
  const act = useCallback(async (fn, message) => {
    setError('')
    try {
      await fn()
      setFlash(message)
      await load()
      return true
    } catch (e) {
      setError(friendly(e))
      return false
    }
  }, [load])

  const pending = organisers?.filter((o) => o.status === 'pending').length ?? 0

  return (
    <Shell title={tab === 'organisers' ? 'Admin · Pinners' : 'Admin · Posters'} wide>
      <Paper className="admin" heading="Admin">
        <nav className="tabs" aria-label="Admin sections">
          <Link to="/admin" className={`tab${tab === 'posters' ? ' is-active' : ''}`}>
            Posters <span className="tab-count">{events?.length ?? '…'}</span>
          </Link>
          <Link to="/admin/organisers" className={`tab${tab === 'organisers' ? ' is-active' : ''}`}>
            Pinners {pending > 0 ? <span className="tab-count tab-count--alert">{pending} pending</span> : <span className="tab-count">{organisers?.length ?? '…'}</span>}
          </Link>
          <Link to="/organiser/new" className="mini-btn tabs-add">+ Add an event</Link>
        </nav>
        <Notice kind="ok">{flash}</Notice>
        <Notice kind="error">{error}</Notice>
        {events === null || organisers === null ? (
          !error && <p className="shell-wait">Loading…</p>
        ) : tab === 'organisers' ? (
          <OrganisersTab organisers={organisers} events={events} me={profile} topId={top?.id} act={act} />
        ) : (
          <PostersTab events={events} organisers={organisers} act={act} />
        )}
      </Paper>
    </Shell>
  )
}

// ── Posters ──────────────────────────────────────────────────────────────────
const POSTER_FILTERS = [
  { id: 'all', label: 'All posters' },
  { id: 'live', label: 'Live' },
  { id: 'today', label: 'Happening today' },
  { id: 'down', label: 'Taken down' },
  { id: 'past', label: 'Past' },
]

function PostersTab({ events, organisers, act }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('soonest')
  const [takingDown, setTakingDown] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const today = todayIst()
  const emailOf = useMemo(() => Object.fromEntries(organisers.map((o) => [o.id, o.email])), [organisers])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = events.filter((ev) => {
      const st = statusOf(ev, today).id
      if (status === 'today' ? !(st === 'live' && isOn(ev, today)) : status !== 'all' && st !== status) return false
      return !q || `${ev.title} ${ev.orgName} ${ev.area} ${emailOf[ev.organiserId] ?? ''}`.toLowerCase().includes(q)
    })
    const key = { soonest: (a, b) => a.date.localeCompare(b.date), latest: (a, b) => b.date.localeCompare(a.date), posted: (a, b) => b.createdAt.localeCompare(a.createdAt), views: (a, b) => b.views - a.views }[sort]
    return list.sort(key)
  }, [events, query, status, sort, today, emailOf])

  const exportCsv = () => downloadCsv('pinboard-posters',
    ['Title', 'Event date', 'Last date', 'Area', 'Pinner', 'Pinner email', 'Who they are', 'Status', 'Takedown reason', 'Booking link', 'RSVP in person', 'RSVP phone', 'Views', 'Booking clicks', 'Posted'],
    shown.map((ev) => [ev.title, ev.date, ev.endDate, ev.area, ev.orgName, emailOf[ev.organiserId] ?? '', postedAs[ev.postedAs] ?? '', statusOf(ev, today).label, ev.takedownReason, ev.bookingUrl, ev.rsvpInPerson ? 'Yes' : '', ev.rsvpPhone, ev.views, ev.clicks, formatStamp(ev.createdAt)]))

  return (
    <>
      <div className="admin-tools">
        <label className="field admin-search">
          <span className="field-label">Search</span>
          <input className="field-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title, pinner, area, email" />
        </label>
        <label className="field">
          <span className="field-label">Show</span>
          <select className="field-input" value={status} onChange={(e) => setStatus(e.target.value)}>
            {POSTER_FILTERS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Sort</span>
          <select className="field-input" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="soonest">Event date, soonest</option>
            <option value="latest">Event date, latest</option>
            <option value="posted">Newest posted</option>
            <option value="views">Most viewed</option>
          </select>
        </label>
        <button className="mini-btn admin-export" onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
      </div>
      <p className="admin-count">{shown.length} of {events.length} posters</p>

      {shown.length === 0 ? <p className="dash-empty">No posters match.</p> : (
        <ul className="ev-list">
          {shown.map((ev) => {
            const st = statusOf(ev, today)
            return (
              <li key={ev.id} className="ev-row">
                <a href={ev.poster.src} target="_blank" rel="noopener noreferrer" title="Open the full poster">
                  <img className="ev-thumb" src={ev.poster.thumb} alt="" width={ev.poster.w} height={ev.poster.h} loading="lazy" />
                </a>
                <div className="ev-info">
                  <div className="ev-title-line">
                    <span className="ev-title">{ev.title}</span>
                    <span className={`chip chip--${st.id}`}>{st.label}</span>
                    {ev.isTcq && <span className="chip chip--tcq">TCQ</span>}
                  </div>
                  <span className="ev-meta">{formatSpan(ev)} · {ev.area}{ev.postedAs && ` · “${postedAs[ev.postedAs]}”`}</span>
                  <span className="ev-meta">{ev.orgName} · {emailOf[ev.organiserId] ?? 'unknown email'} · posted {formatStamp(ev.createdAt)}</span>
                  {st.id === 'down' && ev.takedownReason && <span className="ev-reason">Reason: {ev.takedownReason}</span>}
                  <span className="ev-stats">
                    {ev.views} views · {ev.clicks} booking clicks
                    {ev.bookingUrl && <> · <a href={ev.bookingUrl} target="_blank" rel="noopener noreferrer nofollow">{hostOf(ev.bookingUrl)}</a></>}
                  </span>
                  <div className="ev-actions">
                    {ev.status === 'live' ? (
                      <button className="mini-btn mini-btn--warn" onClick={() => setTakingDown(ev)}>Take down</button>
                    ) : (
                      <button className="mini-btn mini-btn--solid" onClick={() => act(() => api.setEventStatus(ev.id, 'live'), `Restored “${ev.title}”.`)}>Restore</button>
                    )}
                    {st.id !== 'past' && <Link className="mini-btn" to={`/organiser/edit/${ev.id}`}>Edit</Link>}
                    {st.id === 'live' && <a className="mini-btn" href={`/#${ev.id}`}>View on board</a>}
                    <button className="mini-btn mini-btn--danger" onClick={() => setDeleting(ev)}>Delete</button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {takingDown && <TakeDownDialog ev={takingDown} act={act} onClose={() => setTakingDown(null)} />}
      {deleting && (
        <ConfirmAction
          title="Delete this poster?"
          label="Delete"
          onClose={() => setDeleting(null)}
          run={() => act(() => api.deleteEvent(deleting), `Deleted “${deleting.title}”.`)}
        >
          <p>“{deleting.title}” by {deleting.orgName} is deleted for good, poster and all. To hide it but keep it, take it down instead.</p>
        </ConfirmAction>
      )}
    </>
  )
}

function TakeDownDialog({ ev, act, onClose }) {
  const [reason, setReason] = useState(TAKEDOWN_REASONS[0])
  const [other, setOther] = useState('')
  const [busy, setBusy] = useState(false)
  const final = reason === 'other' ? other.trim() : reason
  const run = async () => {
    if (!final) return
    setBusy(true)
    if (await act(() => api.setEventStatus(ev.id, 'taken_down', final.slice(0, 200)), `Took down “${ev.title}”.`)) onClose()
    else setBusy(false)
  }
  return (
    <Dialog title="Take this poster down?" confirmLabel="Take down" danger busy={busy} onConfirm={run} onCancel={onClose}>
      <p>“{ev.title}” leaves the board. The pinner sees it as taken down, with your reason. You can restore it later.</p>
      <fieldset className="radio-list">
        <legend className="field-label">Reason</legend>
        {[...TAKEDOWN_REASONS, 'other'].map((r) => (
          <label key={r} className="check">
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
            <span>{r === 'other' ? 'Something else' : r}</span>
          </label>
        ))}
      </fieldset>
      {reason === 'other' && (
        <input className="field-input" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Tell the pinner why" maxLength={200} autoFocus />
      )}
    </Dialog>
  )
}

function ConfirmAction({ title, label, run, onClose, children }) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog title={title} confirmLabel={label} danger busy={busy} onCancel={onClose}
      onConfirm={async () => { setBusy(true); await run(); onClose() }}>
      {children}
    </Dialog>
  )
}

// ── Pinners ──────────────────────────────────────────────────────────────────
const ORG_FILTERS = ['all', 'pending', 'approved', 'suspended', 'rejected']
const ORG_LABEL = { pending: 'Pending', approved: 'Approved', suspended: 'Suspended', rejected: 'Rejected' }

function OrganisersTab({ organisers, events, me, topId, act }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(() => (organisers.some((o) => o.status === 'pending') ? 'pending' : 'all'))
  const [confirming, setConfirming] = useState(null)   // { org, next }
  const [sent, setSent] = useState({})

  const counts = useMemo(() => {
    const c = {}
    for (const ev of events) c[ev.organiserId] = (c[ev.organiserId] ?? 0) + 1
    return c
  }, [events])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return organisers.filter((o) => (status === 'all' || o.status === status) && (!q || `${o.orgName} ${o.email} ${o.phone}`.toLowerCase().includes(q)))
  }, [organisers, query, status])

  const exportCsv = () => downloadCsv('pinboard-pinners',
    ['Name', 'Email', 'Phone', 'Status', 'Role', 'TCQ account', 'Events', 'Signed up', 'Reviewed', 'Accepted rules'],
    shown.map((o) => [o.orgName, o.email, o.phone, ORG_LABEL[o.status], o.role, o.isTcq ? 'yes' : 'no', counts[o.id] ?? 0, formatStamp(o.createdAt), formatStamp(o.reviewedAt), formatStamp(o.acceptedRulesAt)]))

  const sendReset = async (o) => {
    if (await act(() => api.sendReset(o.email), `Sent a password reset link to ${o.email}.`)) setSent((s) => ({ ...s, [o.id]: true }))
  }

  const VERB = { approved: 'Approve', rejected: 'Reject', suspended: 'Suspend' }
  const change = (o, next) => act(() => api.setOrganiserStatus(o.id, next), `${o.orgName} is now ${ORG_LABEL[next].toLowerCase()}.`)

  return (
    <>
      <div className="admin-tools">
        <label className="field admin-search">
          <span className="field-label">Search</span>
          <input className="field-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or phone" />
        </label>
        <label className="field">
          <span className="field-label">Status</span>
          <select className="field-input" value={status} onChange={(e) => setStatus(e.target.value)}>
            {ORG_FILTERS.map((s) => <option key={s} value={s}>{s === 'all' ? 'All pinners' : ORG_LABEL[s]}</option>)}
          </select>
        </label>
        <button className="mini-btn admin-export" onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
      </div>
      <p className="admin-count">{shown.length} of {organisers.length} pinners</p>

      {shown.length === 0 ? <p className="dash-empty">No pinners match.</p> : (
        <ul className="org-list">
          {shown.map((o) => {
            const self = o.id === me.id
            return (
              <li key={o.id} className="org-row">
                <div className="org-info">
                  <div className="ev-title-line">
                    <span className="ev-title">{o.orgName}</span>
                    <span className={`chip chip--org-${o.status}`}>{ORG_LABEL[o.status]}</span>
                    {o.role === 'admin' && <span className="chip chip--tcq">Admin</span>}
                    {o.id === topId && <span className="chip chip--top">★ Top pinner</span>}
                    {o.isTcq && <span className="chip chip--tcq">TCQ</span>}
                  </div>
                  <span className="ev-meta">{o.email} · {o.phone ? <a href={`tel:${o.phone}`}>{o.phone}</a> : 'no phone'} · {counts[o.id] ?? 0} {(counts[o.id] ?? 0) === 1 ? 'event' : 'events'}</span>
                  <span className="ev-meta">
                    Signed up {formatStamp(o.createdAt)}{o.reviewedAt && ` · reviewed ${formatStamp(o.reviewedAt)}`}
                    {o.acceptedRulesAt ? ' · accepted the rules' : ' · rules not accepted'}
                  </span>
                </div>
                <div className="org-actions">
                  {!self && o.status === 'pending' && (
                    <>
                      <button className="mini-btn mini-btn--solid" onClick={() => change(o, 'approved')}>Approve</button>
                      <button className="mini-btn mini-btn--danger" onClick={() => setConfirming({ org: o, next: 'rejected' })}>Reject</button>
                    </>
                  )}
                  {!self && o.status === 'approved' && (
                    <button className="mini-btn mini-btn--danger" onClick={() => setConfirming({ org: o, next: 'suspended' })}>Suspend</button>
                  )}
                  {!self && (o.status === 'suspended' || o.status === 'rejected') && (
                    <button className="mini-btn mini-btn--solid" onClick={() => change(o, 'approved')}>{o.status === 'suspended' ? 'Reactivate' : 'Approve'}</button>
                  )}
                  {!self && (
                    <label className="check check--inline" title="Events from TCQ's own accounts count as TCQ events">
                      <input type="checkbox" checked={o.isTcq} onChange={(e) => act(() => api.setOrganiserTcq(o.id, e.target.checked), `${o.orgName} is ${e.target.checked ? 'now' : 'no longer'} a TCQ account.`)} />
                      <span>TCQ account</span>
                    </label>
                  )}
                  <button className="mini-btn" onClick={() => sendReset(o)} disabled={sent[o.id]}>{sent[o.id] ? 'Reset link sent' : 'Send password reset'}</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {confirming && (
        <ConfirmAction
          title={`${VERB[confirming.next]} ${confirming.org.orgName}?`}
          label={VERB[confirming.next]}
          onClose={() => setConfirming(null)}
          run={() => change(confirming.org, confirming.next)}
        >
          <p>
            {confirming.next === 'suspended'
              ? 'They will not be able to log in, post or edit, and their events come off the board until you reactivate them.'
              : 'They will not be able to log in or post. You can approve them later.'}
          </p>
        </ConfirmAction>
      )}
    </>
  )
}
