// Supabase implementation of the api (see api.js). Row-level security in
// supabase/schema.sql decides what each person may read and change; this file
// only shapes the data.
import { createClient } from '@supabase/supabase-js'
import { AccountStatusError, friendly } from './api.js'
import { addDays, lastDay, todayIst } from './dates.js'

const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
const BUCKET = 'posters'

const must = ({ data, error }) => {
  if (error) throw new Error(friendly(error))
  return data
}

const posterSrc = (path) => sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

const fromRow = (r) => ({
  id: r.id,
  organiserId: r.organiser_id,
  orgName: r.org_name,
  isTcq: r.is_tcq,
  title: r.title,
  date: r.event_date,
  endDate: r.end_date ?? '',
  area: r.area,
  bookingUrl: r.booking_url ?? '',
  rsvpInPerson: r.rsvp_in_person ?? false,
  rsvpPhone: r.rsvp_phone ?? '',
  postedAs: r.posted_as ?? '',
  posterPath: r.poster_path,
  thumbPath: r.thumb_path ?? null,
  poster: { src: posterSrc(r.poster_path), thumb: posterSrc(r.thumb_path ?? r.poster_path), w: r.poster_w, h: r.poster_h },
  status: r.status,
  takedownReason: r.takedown_reason ?? '',
  views: r.views,
  clicks: r.clicks,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

const toRow = (e) => ({
  title: e.title.trim(),
  event_date: e.date,
  end_date: e.endDate || null,
  area: e.area,
  booking_url: e.bookingUrl.trim() || null,
  rsvp_in_person: e.rsvpInPerson,
  rsvp_phone: e.rsvpPhone || null,
  posted_as: e.postedAs || null,
})

const fromOrganiser = (r) => ({
  id: r.id,
  orgName: r.org_name,
  email: r.email,
  phone: r.phone ?? '',
  status: r.status,
  role: r.role,
  isTcq: r.is_tcq,
  acceptedRulesAt: r.accepted_rules_at,
  createdAt: r.created_at,
  reviewedAt: r.reviewed_at,
})

async function uid() {
  const { data } = await sb.auth.getSession()
  if (!data.session) throw new Error('Please log in again.')
  return data.session.user.id
}

async function put(blob) {
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${await uid()}/${crypto.randomUUID()}.${ext}`
  must(await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
  return path
}

// Uploads the poster and its small copy; returns the matching columns.
async function upload(image) {
  const poster_path = await put(image.blob)
  try {
    const thumb_path = image.thumb ? await put(image.thumb) : null
    return { poster_path, thumb_path, poster_w: image.w, poster_h: image.h }
  } catch (e) {
    await removeFiles(poster_path)
    throw e
  }
}

const removeFiles = (...paths) => sb.storage.from(BUCKET).remove(paths.filter(Boolean)).catch(() => {})

const redirect = (path) => `${window.location.origin}${path}`

export default {
  // ── Auth ──────────────────────────────────────────────────────────────────
  async getSession() {
    return (await sb.auth.getSession()).data.session
  },

  onAuthChange(cb) {
    // Supabase warns against awaiting its own calls inside this callback, so hand off.
    const { data } = sb.auth.onAuthStateChange((event, session) => setTimeout(() => cb(event, session), 0))
    return () => data.subscription.unsubscribe()
  },

  async signUp({ orgName, email, phone, password }) {
    const data = must(await sb.auth.signUp({
      email,
      password,
      options: { data: { org_name: orgName, phone, accepted_rules: 'true' }, emailRedirectTo: redirect('/login?confirmed=1') },
    }))
    // Accounts start pending, so don't keep a session even if email confirmation is off.
    if (data.session) await sb.auth.signOut()
    return { needsConfirmation: !data.session }
  },

  async signIn({ email, password }) {
    must(await sb.auth.signInWithPassword({ email, password }))
    const profile = await this.getProfile()
    if (!profile || profile.status !== 'approved') {
      await sb.auth.signOut()
      throw new AccountStatusError(profile?.status)
    }
    return profile
  },

  async signOut() {
    await sb.auth.signOut()
  },

  async sendReset(email) {
    must(await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect('/reset') }))
  },

  async updatePassword(password) {
    must(await sb.auth.updateUser({ password }))
  },

  async getProfile() {
    const id = await uid()
    const row = must(await sb.from('organisers').select('*').eq('id', id).maybeSingle())
    return row && fromOrganiser(row)
  },

  async updateAccount({ orgName, phone }) {
    must(await sb.from('organisers').update({ org_name: orgName, phone }).eq('id', await uid()))
  },

  // ── Board ─────────────────────────────────────────────────────────────────
  async listBoard() {
    // Events last a year at most, so this reaches every one still running.
    const today = todayIst()
    const rows = must(await sb.from('events').select('*')
      .eq('status', 'live').gte('event_date', addDays(today, -365))
      .order('event_date').order('created_at'))
    return rows.map(fromRow).filter((ev) => lastDay(ev) >= today)
  },

  // { id, name, pins }, or null. The board works without it.
  async topContributor() {
    const { data } = await sb.rpc('top_contributor').maybeSingle()
    return data ?? null
  },

  recordView(id) {
    return sb.rpc('record_view', { event_id: id }).then(() => {}, () => {})
  },

  recordClick(id) {
    return sb.rpc('record_click', { event_id: id }).then(() => {}, () => {})
  },

  // ── Pinners ───────────────────────────────────────────────────────────────
  async listMine() {
    const rows = must(await sb.from('events').select('*').eq('organiser_id', await uid())
      .order('event_date', { ascending: false }))
    return rows.map(fromRow)
  },

  async getEvent(id) {
    const row = must(await sb.from('events').select('*').eq('id', id).maybeSingle())
    return row && fromRow(row)
  },

  async createEvent(fields, image) {
    const files = await upload(image)
    const { data, error } = await sb.from('events').insert({ ...toRow(fields), ...files }).select().single()
    if (error) {
      await removeFiles(files.poster_path, files.thumb_path)
      throw new Error(friendly(error))
    }
    return fromRow(data)
  },

  async updateEvent(event, fields, image) {
    const files = image ? await upload(image) : null
    const { data, error } = await sb.from('events').update({ ...toRow(fields), ...files }).eq('id', event.id).select().maybeSingle()
    if (error || !data) {
      if (files) await removeFiles(files.poster_path, files.thumb_path)
      throw new Error(error ? friendly(error) : 'That event could not be saved. It may be in the past, or your account may no longer be approved.')
    }
    if (files) await removeFiles(event.posterPath, event.thumbPath)
    return fromRow(data)
  },

  async deleteEvent(event) {
    const rows = must(await sb.from('events').delete().eq('id', event.id).select('id'))
    if (!rows.length) throw new Error('That event could not be deleted.')
    await removeFiles(event.posterPath, event.thumbPath)
  },

  // ── Admin ─────────────────────────────────────────────────────────────────
  async listAllEvents() {
    const rows = must(await sb.from('events').select('*').order('event_date', { ascending: false }))
    return rows.map(fromRow)
  },

  async setEventStatus(id, status, reason = null) {
    must(await sb.from('events').update({ status, takedown_reason: status === 'live' ? null : reason }).eq('id', id))
  },

  async listOrganisers() {
    const rows = must(await sb.from('organisers').select('*').order('created_at', { ascending: false }))
    return rows.map(fromOrganiser)
  },

  async setOrganiserStatus(id, status) {
    must(await sb.from('organisers').update({ status }).eq('id', id))
  },

  async setOrganiserTcq(id, isTcq) {
    must(await sb.from('organisers').update({ is_tcq: isTcq }).eq('id', id))
  },
}
