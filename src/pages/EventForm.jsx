// Add or edit an event. Kept short on purpose: the poster carries the rest.
import { useEffect, useRef, useState } from 'react'
import { AREAS, POSTED_AS } from '../constants.js'
import { api, friendly } from '../lib/api.js'
import { isAdmin } from '../lib/auth-context.js'
import { formatShort, todayIst } from '../lib/dates.js'
import { preparePoster } from '../lib/image.js'
import { Link } from '../lib/router.jsx'
import { navigate } from '../lib/nav.js'
import { Notice, Paper, RequireOrganiser, Shell } from '../components/Shell.jsx'

export default function EventForm({ id }) {
  return <RequireOrganiser>{(profile) => <EventFormPage id={id} profile={profile} />}</RequireOrganiser>
}

const EMPTY = { title: '', date: '', area: '', bookingUrl: '', postedAs: '' }

function validate(f, hasPoster, today, isNew) {
  const e = {}
  const title = f.title.trim()
  if (!hasPoster) e.poster = 'Add a poster for your event.'
  if (title.length < 2 || title.length > 100) e.title = 'Title must be 2 to 100 characters.'
  if (!f.date) e.date = 'Pick the date of the event.'
  else if (f.date < today) e.date = 'The date must be today or later.'
  if (!f.area) e.area = 'Choose an area.'
  if (f.bookingUrl.trim() && !/^https:\/\/\S+\.\S+$/.test(f.bookingUrl.trim())) e.bookingUrl = 'Use a full link starting with https://'
  if (isNew && !f.postedAs) e.postedAs = 'Tell us who you are.'
  if (isNew && !f.rules) e.rules = 'Please confirm the event follows what can be posted.'
  return e
}

function EventFormPage({ id, profile }) {
  const isNew = !id
  const today = todayIst()
  const [event, setEvent] = useState(null)
  const [form, setForm] = useState({ ...EMPTY, rules: false })
  const [poster, setPoster] = useState(null)     // newly chosen { blob, w, h, url }
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const cameraRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (isNew) return
    api.getEvent(id).then((ev) => {
      if (!ev || (ev.organiserId !== profile.id && !isAdmin(profile))) return setLoadError('That event was not found, or it is not yours to edit.')
      setEvent(ev)
      setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, ev[k] ?? ''])), rules: true })
    }, (e) => setLoadError(friendly(e)))
  }, [id, isNew, profile])

  // Free the preview's memory when it's replaced or the page closes.
  useEffect(() => () => { if (poster) URL.revokeObjectURL(poster.url) }, [poster])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const choose = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPreparing(true)
    setErrors((x) => ({ ...x, poster: undefined }))
    try {
      setPoster(await preparePoster(file))
    } catch (err) {
      setErrors((x) => ({ ...x, poster: err.message }))
    } finally {
      setPreparing(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(form, Boolean(poster || event), today, isNew)
    setErrors(errs)
    setError('')
    if (Object.keys(errs).length) {
      document.querySelector('[aria-invalid="true"], .field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setBusy(true)
    try {
      const saved = isNew ? await api.createEvent(form, poster) : await api.updateEvent(event, form, poster)
      sessionStorage.setItem('flash', isNew ? `“${saved.title}” is pinned to the board.` : `Saved “${saved.title}”.`)
      navigate(!isNew && event.organiserId !== profile.id ? '/admin' : '/organiser')
    } catch (err) {
      setError(friendly(err))
      setBusy(false)
    }
  }

  if (loadError) {
    return (
      <Shell title="Edit event">
        <Paper heading="Can’t edit this event" intro={loadError}>
          <div className="form-actions"><Link to="/organiser" className="outline-btn">Back to my events</Link></div>
        </Paper>
      </Shell>
    )
  }
  if (!isNew && !event) return <Shell title="Edit event"><p className="shell-wait">Loading…</p></Shell>

  const preview = poster ?? event?.poster
  const previewSrc = poster?.url ?? event?.poster.src

  return (
    <Shell title={isNew ? 'Add an event' : 'Edit event'} wide>
      <form className="ef" onSubmit={submit} noValidate>
        <Paper className="ef-poster" heading={isNew ? 'Pin an event' : 'Edit event'}
          intro={isNew ? 'Add the poster and details. It goes live on the board straight away and comes down after the event day.' : `Posted by ${event.orgName}.`}>
          <span className="field-label">Poster</span>
          <div className="ef-board">
            {preview ? (
              <div className="ef-pinned" style={{ '--ratio': `${preview.w} / ${preview.h}` }}>
                <span className="att-pin att-pin--orange att-pin--top" />
                <img src={previewSrc} alt="Poster preview" />
              </div>
            ) : (
              <p className="ef-board-empty">{preparing ? 'Preparing your poster…' : 'Your poster will appear here, pinned as it will look on the board.'}</p>
            )}
          </div>
          <div className="ef-pick">
            <button type="button" className="mini-btn" onClick={() => cameraRef.current.click()} disabled={preparing}>Take a photo</button>
            <button type="button" className="mini-btn mini-btn--solid" onClick={() => fileRef.current.click()} disabled={preparing}>
              {preview ? 'Choose another image' : 'Choose an image'}
            </button>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={choose} />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
          </div>
          {errors.poster ? <span className="field-error">{errors.poster}</span> : <span className="field-hint">JPG, PNG or WebP. Make sure the time and venue are on it. Upright 4:5 (1080 × 1350) looks best.</span>}
        </Paper>

        <Paper className="ef-details">
          <div className="form">
            <label className="field">
              <span className="field-label">Event title *</span>
              <input className="field-input" value={form.title} onChange={set('title')} maxLength={100} aria-invalid={errors.title ? true : undefined} />
              {errors.title && <span className="field-error">{errors.title}</span>}
            </label>

            <div className="field-row">
              <label className="field">
                <span className="field-label">Date *</span>
                <input className="field-input" type="date" min={today} value={form.date} onChange={set('date')} aria-invalid={errors.date ? true : undefined} />
                {errors.date ? <span className="field-error">{errors.date}</span>
                  : <span className="field-hint">{form.date ? `Stays up until the end of ${formatShort(form.date)}.` : 'It stays up until the end of this day.'}</span>}
              </label>
              <label className="field">
                <span className="field-label">Area *</span>
                <select className="field-input" value={form.area} onChange={set('area')} aria-invalid={errors.area ? true : undefined}>
                  <option value="">Choose an area</option>
                  {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                {errors.area && <span className="field-error">{errors.area}</span>}
              </label>
            </div>

            <label className="field">
              <span className="field-label">Booking link</span>
              <input className="field-input" type="url" inputMode="url" value={form.bookingUrl} onChange={set('bookingUrl')} placeholder="https://" aria-invalid={errors.bookingUrl ? true : undefined} />
              {errors.bookingUrl ? <span className="field-error">{errors.bookingUrl}</span> : <span className="field-hint">Leave empty if it&rsquo;s walk-in.</span>}
            </label>

            <fieldset className="radio-list">
              <legend className="field-label">Who are you?{isNew && ' *'}</legend>
              {POSTED_AS.map((o) => (
                <label key={o.id} className="check">
                  <input type="radio" name="postedAs" value={o.id} checked={form.postedAs === o.id} onChange={set('postedAs')} />
                  <span>{o.label}</span>
                </label>
              ))}
              {errors.postedAs && <span className="field-error">{errors.postedAs}</span>}
            </fieldset>

            {isNew && (
              <>
                <label className="check">
                  <input type="checkbox" checked={form.rules} onChange={set('rules')} />
                  <span>This event is in or around Chennai and follows <a href="/rules" target="_blank" rel="noopener">what can be posted</a>.</span>
                </label>
                {errors.rules && <span className="field-error">{errors.rules}</span>}
              </>
            )}

            <Notice kind="error">{error}</Notice>
            <div className="form-actions">
              <Link to={!isNew && event.organiserId !== profile.id ? '/admin' : '/organiser'} className="outline-btn">Cancel</Link>
              <button className="solid-btn" disabled={busy || preparing}>{busy ? 'Saving…' : isNew ? 'Pin it to the board' : 'Save changes'}</button>
            </div>
          </div>
        </Paper>
      </form>
    </Shell>
  )
}
