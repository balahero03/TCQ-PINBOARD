// Contributor accounts: sign up, log in, forgot and reset password.
import { useState } from 'react'
import { CONTACT_EMAIL } from '../constants.js'
import { api, friendly, mode } from '../lib/api.js'
import { PHONE_ERROR, cleanPhone } from '../lib/phone.js'
import { isAdmin, useAuth } from '../lib/auth-context.js'
import { Link } from '../lib/router.jsx'
import { navigate } from '../lib/nav.js'
import { Notice, Paper, Shell } from '../components/Shell.jsx'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const param = (name) => new URLSearchParams(window.location.search).get(name)

// Only follow ?next= to pages on this site.
const safeNext = () => {
  const next = param('next')
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}

function Field({ label, hint, error, ...input }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input className="field-input" aria-invalid={error ? true : undefined} {...input} />
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function Login() {
  const { refresh } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!EMAIL_RE.test(email.trim())) return setError('Enter the email you signed up with.')
    if (!password) return setError('Enter your password.')
    setBusy(true)
    try {
      const profile = await api.signIn({ email: email.trim(), password })
      await refresh()
      navigate(safeNext() ?? (isAdmin(profile) ? '/admin' : '/organiser'), { replace: true })
    } catch (err) {
      setError(friendly(err))
      setBusy(false)
    }
  }

  return (
    <Shell title="Contributor login">
      <Paper heading="Contributor login" intro="Approved contributors can pin events to the board.">
        {param('confirmed') && <Notice kind="ok">Email confirmed. You can log in once TCQ approves your account.</Notice>}
        <form className="form" onSubmit={submit} noValidate>
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Notice kind="error">{error}</Notice>
          <button className="solid-btn solid-btn--wide" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="paper-links">
          <Link to="/forgot">Forgot your password?</Link>
          <span>New here? <Link to="/signup">Create a contributor account</Link></span>
        </p>
      </Paper>
    </Shell>
  )
}

export function Signup() {
  const [form, setForm] = useState({ orgName: '', email: '', phone: '', password: '', confirm: '', rules: false })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    const name = form.orgName.trim()
    if (name.length < 2 || name.length > 80) errs.orgName = 'Your name or organisation must be 2 to 80 characters.'
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.'
    const phone = cleanPhone(form.phone)
    if (!phone) errs.phone = PHONE_ERROR
    if (form.password.length < 8) errs.password = 'Use at least 8 characters.'
    if (form.confirm !== form.password) errs.confirm = 'The passwords do not match.'
    if (!form.rules) errs.rules = 'Please agree to what can be posted.'
    setErrors(errs)
    setError('')
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      setDone(await api.signUp({ orgName: name, email: form.email.trim(), phone, password: form.password }))
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Shell title="Request sent">
        <Paper heading="Request sent" intro="Thanks for signing up. Here's what happens next:">
          <ol className="steps">
            {done.needsConfirmation && <li>Open the confirmation link we just emailed to <b>{form.email.trim()}</b>.</li>}
            <li>TCQ reviews your request. This usually takes a day or two.</li>
            <li>Once approved, log in and pin your first event.</li>
          </ol>
          <p className="field-hint">Questions? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          <div className="form-actions"><Link to="/" className="outline-btn">Back to the board</Link></div>
        </Paper>
      </Shell>
    )
  }

  return (
    <Shell title="Create a contributor account">
      <Paper heading="Become a contributor" intro="Know something worth showing up for? Create an account, and once TCQ approves it you can pin events to the board, yours or someone else's. It's free.">
        <form className="form" onSubmit={submit} noValidate>
          <Field label="Name or organisation" autoComplete="organization" value={form.orgName} onChange={set('orgName')} error={errors.orgName} hint="Shown on your events." maxLength={80} />
          <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} hint="For logging in. Never shown publicly." />
          <Field label="Phone number" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint="So TCQ can reach you. Never shown publicly." maxLength={24} />
          <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters." />
          <Field label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          <label className="check">
            <input type="checkbox" checked={form.rules} onChange={set('rules')} />
            <span>I have read <Link to="/rules" target="_blank">what can be posted</Link> and will only post real events in or around Chennai.</span>
          </label>
          {errors.rules && <span className="field-error">{errors.rules}</span>}
          <Notice kind="error">{error}</Notice>
          <button className="solid-btn solid-btn--wide" disabled={busy}>{busy ? 'Sending…' : 'Request an account'}</button>
        </form>
        <p className="paper-links"><span>Already approved? <Link to="/login">Log in</Link></span></p>
      </Paper>
    </Shell>
  )
}

export function Forgot() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!EMAIL_RE.test(email.trim())) return setError('Enter the email you signed up with.')
    setBusy(true)
    try {
      await api.sendReset(email.trim())
      setSent(true)
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Reset your password">
      <Paper heading="Forgot your password?" intro="We'll email you a link to set a new one.">
        {sent ? (
          <>
            <Notice kind="ok">If there's an account for {email.trim()}, a reset link is on its way. Check your inbox (and spam).</Notice>
            {mode === 'mock' && <p className="field-hint">Dev mode: open <a href="/reset?mock-recovery=1">the reset link</a>.</p>}
          </>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Notice kind="error">{error}</Notice>
            <button className="solid-btn solid-btn--wide" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
        )}
        <p className="paper-links"><Link to="/login">Back to login</Link></p>
      </Paper>
    </Shell>
  )
}

// Opened from the reset email (Supabase signs the visitor in for this) or by a
// logged-in contributor changing their password.
export function ResetPassword() {
  const { loading, session } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Use at least 8 characters.')
    if (password !== confirm) return setError('The passwords do not match.')
    setBusy(true)
    try {
      await api.updatePassword(password)
      await api.signOut()
      setDone(true)
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Set a new password">
      <Paper heading="Set a new password">
        {done ? (
          <>
            <Notice kind="ok">Password changed. Log in with your new password.</Notice>
            <div className="form-actions"><Link to="/login" className="solid-btn">Log in</Link></div>
          </>
        ) : loading ? (
          <p className="shell-wait">Checking your link…</p>
        ) : !session ? (
          <>
            <Notice kind="error">This reset link has expired or was already used.</Notice>
            <div className="form-actions"><Link to="/forgot" className="solid-btn">Send a new link</Link></div>
          </>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <Field label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters." />
            <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <Notice kind="error">{error}</Notice>
            <button className="solid-btn solid-btn--wide" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          </form>
        )}
      </Paper>
    </Shell>
  )
}

export { Field }
