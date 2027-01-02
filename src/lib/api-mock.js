// In-browser stand-in for Supabase, used only by `npm run dev` when no
// Supabase keys are set (production builds never include it). It keeps data
// in localStorage and applies the same rules as supabase/schema.sql, so every
// screen can be tried locally.
//
// Seeded logins (password for all: test1234):
//   admin@tcq.test         admin, TCQ account
//   organiser@test.com     approved pinner
//   pending@test.com       waiting for approval
//   suspended@test.com     suspended
// Reset with: localStorage.removeItem('pinboard-mock')
import { AccountStatusError } from './api.js'
import { addDays, lastDay, todayIst } from './dates.js'
import sixTo60 from '../dev/fixtures/six-to-60.webp'
import circles from '../dev/fixtures/circles.webp'
import madras from '../dev/fixtures/madras-d-coded.webp'
import walls from '../dev/fixtures/walls-on-wheels.webp'
import goethe from '../dev/fixtures/goethe.webp'
import abuzz from '../dev/fixtures/abuzz.webp'

const KEY = 'pinboard-mock'
const SESSION = 'pinboard-mock-session'
const RECOVERY = 'pinboard-mock-recovery'
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms))
const id = () => crypto.randomUUID()
const now = () => new Date().toISOString()

function seed() {
  const t = todayIst()
  const user = (email, orgName, status, extra = {}) => ({
    id: id(), email, phone: '+919876543210', password: 'test1234', orgName, status, role: 'organiser', isTcq: false,
    acceptedRulesAt: now(), createdAt: now(), reviewedAt: status === 'pending' ? null : now(), ...extra,
  })
  const admin = user('admin@tcq.test', 'The Curiosity Quotient', 'approved', { role: 'admin', isTcq: true })
  const org = user('organiser@test.com', 'Speak Up Chennai', 'approved')
  const users = [admin, org, user('pending@test.com', 'New Collective', 'pending'), user('suspended@test.com', 'Old Club', 'suspended')]
  const ev = (o, date, title, f) => ({
    id: id(), organiserId: o.id, orgName: o.orgName, isTcq: o.isTcq, title, date,
    endDate: '', bookingUrl: '', rsvpInPerson: false, rsvpPhone: '', postedAs: 'organiser', status: 'live', takedownReason: '', views: 0, clicks: 0,
    createdAt: now(), updatedAt: now(), ...f,
  })
  const events = [
    ev(admin, t, 'ABCQ: Anybody Can Quiz', { area: 'Royapettah', posterPath: sixTo60, poster: { w: 1600, h: 1200 }, bookingUrl: 'https://tcqindia.com', views: 12, clicks: 4 }),
    ev(org, addDays(t, 2), 'Speak Up Chennai', { area: 'T. Nagar', posterPath: madras, poster: { w: 1178, h: 1519 }, views: 7 }),
    ev(admin, addDays(t, 5), 'Circles: Stargazing', { area: 'ECR', posterPath: circles, poster: { w: 900, h: 1600 } }),
    ev(org, addDays(t, 12), 'Mural workshop', { area: 'Besant Nagar', posterPath: walls, poster: { w: 1200, h: 1600 }, bookingUrl: 'https://example.com/book' }),
    ev(admin, addDays(t, 35), 'What? Why? Wow', { area: 'Nungambakkam', posterPath: goethe, poster: { w: 960, h: 1280 } }),
    ev(org, addDays(t, -1), 'Kolam exhibition', { endDate: addDays(t, 2), area: 'Kottivakkam', posterPath: abuzz, poster: { w: 1080, h: 720 }, rsvpInPerson: true, rsvpPhone: '+919876543210' }),
    ev(org, addDays(t, -3), 'Last week\u2019s quiz', { area: 'Adyar', posterPath: abuzz, poster: { w: 1080, h: 720 }, views: 30, clicks: 9 }),
    ev(org, addDays(t, 8), 'Taken-down example', { area: 'Adyar', posterPath: abuzz, poster: { w: 1080, h: 720 }, status: 'taken_down', takedownReason: 'Duplicate post' }),
  ]
  return { users, events }
}

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? seed() } catch { return seed() }
}
let db = load()
const save = () => localStorage.setItem(KEY, JSON.stringify(db))
save()

const listeners = new Set()
const emit = (event) => {
  const session = currentSession()
  listeners.forEach((cb) => setTimeout(() => cb(event, session), 0))
}

const me = () => db.users.find((u) => u.id === localStorage.getItem(SESSION)) ?? null
const currentSession = () => {
  const u = me()
  return u ? { user: { id: u.id, email: u.email } } : null
}
const isAdmin = (u = me()) => u?.role === 'admin' && u.status === 'approved'
const isApproved = (u = me()) => u?.status === 'approved'
const profileOf = (u) => u && ({
  id: u.id, orgName: u.orgName, email: u.email, phone: u.phone ?? '', status: u.status, role: u.role, isTcq: u.isTcq,
  acceptedRulesAt: u.acceptedRulesAt, createdAt: u.createdAt, reviewedAt: u.reviewedAt,
})
const out = (e) => structuredClone({ ...e, poster: { ...e.poster, src: e.posterPath, thumb: e.thumbPath ?? e.posterPath } })
const requireUser = () => {
  const u = me()
  if (!u) throw new Error('Please log in again.')
  return u
}

function validate(f) {
  if (!f.title?.trim() || f.title.trim().length < 2 || f.title.trim().length > 100) throw new Error('Title must be 2 to 100 characters.')
  if (f.bookingUrl && !/^https:\/\/\S+$/.test(f.bookingUrl.trim())) throw new Error('Booking link must start with https://')
}

const blobToDataUrl = (blob) => new Promise((res) => {
  const r = new FileReader()
  r.onload = () => res(r.result)
  r.readAsDataURL(blob)
})

const posterOf = async (image) => ({
  posterPath: await blobToDataUrl(image.blob),
  thumbPath: image.thumb ? await blobToDataUrl(image.thumb) : null,
  poster: { w: image.w, h: image.h },
})

const fields = (f) => ({
  title: f.title.trim(), date: f.date, endDate: f.endDate, area: f.area,
  bookingUrl: f.bookingUrl.trim(), rsvpInPerson: f.rsvpInPerson, rsvpPhone: f.rsvpPhone, postedAs: f.postedAs,
})

export default {
  async getSession() {
    if (new URLSearchParams(window.location.search).has('mock-recovery') && localStorage.getItem(RECOVERY)) {
      localStorage.setItem(SESSION, localStorage.getItem(RECOVERY))
      localStorage.removeItem(RECOVERY)
      emit('PASSWORD_RECOVERY')
    }
    return currentSession()
  },
  onAuthChange(cb) {
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  async signUp({ orgName, email, phone, password }) {
    await wait()
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { needsConfirmation: true }
    db.users.push({
      id: id(), email, phone, password, orgName: orgName.trim() || email.split('@')[0], status: 'pending', role: 'organiser',
      isTcq: false, acceptedRulesAt: now(), createdAt: now(), reviewedAt: null,
    })
    save()
    return { needsConfirmation: true }
  },
  async signIn({ email, password }) {
    await wait()
    const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password)
    if (!u) throw new Error('That email and password do not match.')
    if (u.status !== 'approved') throw new AccountStatusError(u.status)
    localStorage.setItem(SESSION, u.id)
    emit('SIGNED_IN')
    return profileOf(u)
  },
  async signOut() {
    localStorage.removeItem(SESSION)
    emit('SIGNED_OUT')
  },
  async sendReset(email) {
    await wait()
    const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase())
    if (u) localStorage.setItem(RECOVERY, u.id)
    console.info('[mock] password reset link:', `${window.location.origin}/reset?mock-recovery=1`)
  },
  async updatePassword(password) {
    await wait()
    if (password.length < 8) throw new Error('Please choose a stronger password (at least 8 characters).')
    requireUser().password = password
    save()
  },
  async getProfile() {
    return profileOf(me())
  },
  async updateAccount({ orgName, phone }) {
    Object.assign(requireUser(), { orgName, phone })
    save()
  },

  async listBoard() {
    await wait()
    const t = todayIst()
    const ok = new Set(db.users.filter((u) => u.status === 'approved').map((u) => u.id))
    return db.events.filter((e) => e.status === 'live' && lastDay(e) >= t && ok.has(e.organiserId))
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).map(out)
  },
  async topContributor() {
    const tally = db.users.filter((u) => u.status === 'approved' && u.role !== 'admin' && !u.isTcq)
      .map((u) => ({ id: u.id, name: u.orgName, pins: db.events.filter((e) => e.organiserId === u.id && e.status === 'live').length }))
      .filter((t) => t.pins >= 2).sort((a, b) => b.pins - a.pins)
    return tally[0] ?? null
  },
  async recordView(eventId) {
    const e = db.events.find((x) => x.id === eventId && x.status === 'live' && lastDay(x) >= todayIst())
    if (e) { e.views++; save() }
  },
  async recordClick(eventId) {
    const e = db.events.find((x) => x.id === eventId && x.status === 'live' && lastDay(x) >= todayIst())
    if (e) { e.clicks++; save() }
  },

  async listMine() {
    await wait()
    const u = requireUser()
    return db.events.filter((e) => e.organiserId === u.id).sort((a, b) => b.date.localeCompare(a.date)).map(out)
  },
  async getEvent(eventId) {
    const u = me()
    const e = db.events.find((x) => x.id === eventId)
    if (!e) return null
    const visible = (e.status === 'live' && lastDay(e) >= todayIst()) || e.organiserId === u?.id || isAdmin(u)
    return visible ? out(e) : null
  },
  async createEvent(f, image) {
    await wait(300)
    const u = requireUser()
    if (!isApproved(u) || lastDay(f) < todayIst()) throw new Error('That was not allowed. Check that your account is approved and the event date is today or later.')
    validate(f)
    const e = {
      id: id(), organiserId: u.id, orgName: u.orgName, isTcq: u.isTcq, ...fields(f),
      ...await posterOf(image),
      status: 'live', takedownReason: '', views: 0, clicks: 0, createdAt: now(), updatedAt: now(),
    }
    db.events.push(e)
    save()
    return out(e)
  },
  async updateEvent(event, f, image) {
    await wait(300)
    const u = requireUser()
    const e = db.events.find((x) => x.id === event.id)
    const owner = e && e.organiserId === u.id && isApproved(u) && lastDay(f) >= todayIst()
    if (!e || !(owner || isAdmin(u))) throw new Error('That event could not be saved. It may be in the past, or your account may no longer be approved.')
    validate(f)
    Object.assign(e, fields(f), { updatedAt: now() })
    if (image) Object.assign(e, await posterOf(image))
    save()
    return out(e)
  },
  async deleteEvent(event) {
    await wait()
    const u = requireUser()
    const i = db.events.findIndex((x) => x.id === event.id && (x.organiserId === u.id || isAdmin(u)))
    if (i < 0) throw new Error('That event could not be deleted.')
    db.events.splice(i, 1)
    save()
  },

  async listAllEvents() {
    await wait()
    if (!isAdmin()) return []
    return [...db.events].sort((a, b) => b.date.localeCompare(a.date)).map(out)
  },
  async setEventStatus(eventId, status, reason = null) {
    await wait()
    if (!isAdmin()) throw new Error('Only an admin can change that.')
    const e = db.events.find((x) => x.id === eventId)
    Object.assign(e, { status, takedownReason: status === 'live' ? '' : reason ?? '' })
    save()
  },
  async listOrganisers() {
    await wait()
    if (!isAdmin()) return [profileOf(me())]
    return [...db.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(profileOf)
  },
  async setOrganiserStatus(userId, status) {
    await wait()
    if (!isAdmin()) throw new Error('Only an admin can change that.')
    Object.assign(db.users.find((u) => u.id === userId), { status, reviewedAt: now() })
    save()
  },
  async setOrganiserTcq(userId, isTcq) {
    await wait()
    if (!isAdmin()) throw new Error('Only an admin can change that.')
    db.users.find((u) => u.id === userId).isTcq = isTcq
    save()
  },
}
