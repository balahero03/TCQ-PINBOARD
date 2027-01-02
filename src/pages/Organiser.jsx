// A pinner's own page: account details, password, and their events.
import { useCallback, useEffect, useState } from 'react'
import { CONTACT_EMAIL } from '../constants.js'
import { api, friendly } from '../lib/api.js'
import { useAuth } from '../lib/auth-context.js'
import { formatSpan, lastDay, todayIst } from '../lib/dates.js'
import { PHONE_ERROR, cleanPhone } from '../lib/phone.js'
import { statusOf } from '../lib/status.js'
import { Link } from '../lib/router.jsx'
import { Dialog, Notice, Paper, RequireOrganiser, Shell } from '../components/Shell.jsx'
import { Field } from './Auth.jsx'

export default function Organiser() {
  return <RequireOrganiser>{(profile) => <OrganiserPage profile={profile} />}</RequireOrganiser>
}

function OrganiserPage({ profile }) {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(() => {
    const msg = sessionStorage.getItem('flash')
    sessionStorage.removeItem('flash')
    return msg ?? ''
  })
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const [isTop, setIsTop] = useState(false)
  useEffect(() => { api.topContributor().then((t) => setIsTop(t?.id === profile.id), () => {}) }, [profile.id])

  const load = useCallback(() => api.listMine().then(setEvents, (e) => setError(friendly(e))), [])
  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await api.deleteEvent(deleting)
      setFlash(`Deleted “${deleting.title}”.`)
      setDeleting(null)
      await load()
    } catch (e) {
      setError(friendly(e))
      setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  const today = todayIst()
  const upcoming = events?.filter((e) => lastDay(e) >= today) ?? []
  const past = events?.filter((e) => lastDay(e) < today) ?? []

  return (
    <Shell title="My events" wide>
      <div className="dash">
        <Paper className="dash-main" heading="Your events" intro={`Posting as ${profile.orgName}${profile.isTcq ? ' (TCQ account)' : ''}.`}>
          <div className="dash-toolbar">
            <Link to="/organiser/new" className="solid-btn">+ Add an event</Link>
          </div>
          {isTop && <p className="top-line"><span aria-hidden="true">★</span> You&rsquo;re the top pinner. Your posters wear a star on the board.</p>}
          <Notice kind="ok">{flash}</Notice>
          <Notice kind="error">{error}</Notice>
          {events === null && !error && <p className="shell-wait">Loading your events…</p>}
          {events && events.length === 0 && (
            <div className="dash-empty">
              <p>You haven&rsquo;t pinned anything yet.</p>
              <Link to="/organiser/new" className="outline-btn">Pin your first event</Link>
            </div>
          )}
          {upcoming.length > 0 && <EventList title="Upcoming" events={upcoming} onDelete={setDeleting} />}
          {past.length > 0 && <EventList title="Past" events={past} onDelete={setDeleting} />}
        </Paper>

        <aside className="dash-side">
          <AccountCard profile={profile} />
          <PasswordCard />
        </aside>
      </div>

      {deleting && (
        <Dialog title="Delete this event?" confirmLabel="Delete" danger busy={busy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
          <p>“{deleting.title}” comes off the board and its poster is deleted. This can&rsquo;t be undone.</p>
        </Dialog>
      )}
    </Shell>
  )
}

function EventList({ title, events, onDelete }) {
  return (
    <div className="ev-group">
      <h2 className="ev-group-title">{title}</h2>
      <ul className="ev-list">
        {events.map((ev) => {
          const st = statusOf(ev)
          return (
            <li key={ev.id} className="ev-row">
              <img className="ev-thumb" src={ev.poster.thumb} alt="" width={ev.poster.w} height={ev.poster.h} loading="lazy" />
              <div className="ev-info">
                <div className="ev-title-line">
                  <span className="ev-title">{ev.title}</span>
                  <span className={`chip chip--${st.id}`}>{st.label}</span>
                </div>
                <span className="ev-meta">{formatSpan(ev)} · {ev.area}</span>
                {st.id === 'down' && (
                  <span className="ev-reason">
                    Taken down by TCQ{ev.takedownReason && `: ${ev.takedownReason}`}. Questions? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                  </span>
                )}
                <span className="ev-stats">{ev.views} {ev.views === 1 ? 'view' : 'views'} · {ev.clicks} booking {ev.clicks === 1 ? 'click' : 'clicks'}</span>
                <div className="ev-actions">
                  {st.id === 'live' && <a className="mini-btn" href={`/#${ev.id}`}>View on board</a>}
                  {st.id !== 'past' && <Link className="mini-btn" to={`/organiser/edit/${ev.id}`}>Edit</Link>}
                  <button className="mini-btn mini-btn--danger" onClick={() => onDelete(ev)}>Delete</button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function AccountCard({ profile }) {
  const { refresh } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.orgName)
  const [phone, setPhone] = useState(profile.phone)
  const [msg, setMsg] = useState({})

  const save = async (e) => {
    e.preventDefault()
    const n = name.trim()
    if (n.length < 2 || n.length > 80) return setMsg({ error: 'Your name or organisation must be 2 to 80 characters.' })
    const tel = cleanPhone(phone)
    if (!tel) return setMsg({ error: PHONE_ERROR })
    try {
      await api.updateAccount({ orgName: n, phone: tel })
      await refresh()
      setPhone(tel)
      setEditing(false)
      setMsg({ ok: n === profile.orgName ? 'Saved.' : 'Saved. New events will show this name.' })
    } catch (err) {
      setMsg({ error: friendly(err) })
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">Account</h2>
      {editing ? (
        <form className="form" onSubmit={save} noValidate>
          <Field label="Name or organisation" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          <Field label="Phone number" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} hint="Only TCQ sees this." maxLength={24} />
          <div className="form-actions">
            <button type="button" className="mini-btn" onClick={() => { setEditing(false); setName(profile.orgName); setPhone(profile.phone); setMsg({}) }}>Cancel</button>
            <button className="mini-btn mini-btn--solid">Save</button>
          </div>
        </form>
      ) : (
        <dl className="facts">
          <dt>Name</dt><dd>{profile.orgName}</dd>
          <dt>Email</dt><dd>{profile.email}</dd>
          <dt>Phone</dt><dd>{profile.phone || 'Not added yet'}</dd>
          <dt>Status</dt><dd><span className="chip chip--live">Approved</span>{profile.role === 'admin' && <span className="chip chip--tcq">Admin</span>}</dd>
        </dl>
      )}
      {!editing && <button className="mini-btn card-edit" onClick={() => { setEditing(true); setMsg({}) }}>Edit details</button>}
      <Notice kind="ok">{msg.ok}</Notice>
      <Notice kind="error">{msg.error}</Notice>
    </section>
  )
}

function PasswordCard() {
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (pw.length < 8) return setMsg({ error: 'Use at least 8 characters.' })
    if (pw !== confirm) return setMsg({ error: 'The passwords do not match.' })
    setBusy(true)
    try {
      await api.updatePassword(pw)
      setMsg({ ok: 'Password changed.' })
      setOpen(false)
      setPw('')
      setConfirm('')
    } catch (err) {
      setMsg({ error: friendly(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">Password</h2>
      {open ? (
        <form className="form" onSubmit={save} noValidate>
          <Field label="New password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} hint="At least 8 characters." />
          <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div className="form-actions">
            <button type="button" className="mini-btn" onClick={() => { setOpen(false); setMsg({}) }}>Cancel</button>
            <button className="mini-btn mini-btn--solid" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
          </div>
        </form>
      ) : (
        <button className="mini-btn" onClick={() => { setOpen(true); setMsg({}) }}>Change password</button>
      )}
      <Notice kind="ok">{msg.ok}</Notice>
      <Notice kind="error">{msg.error}</Notice>
    </section>
  )
}
