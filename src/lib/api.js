// The one door to data. With Supabase keys set it talks to Supabase; in local
// development without keys it uses an in-browser stand-in (src/lib/api-mock.js)
// so every screen can be tried. Production builds never include the stand-in.
import { CONTACT_EMAIL } from '../constants.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const mode = url && key ? 'supabase' : import.meta.env.DEV ? 'mock' : 'none'

const ready = (
  mode === 'supabase' ? import('./api-supabase.js')
    : mode === 'mock' ? import('./api-mock.js')
      : Promise.resolve(null)
).then((m) => m?.default ?? null)

export const api = new Proxy({}, {
  get: (_, name) => async (...args) => {
    const impl = await ready
    if (!impl) throw new Error('The pinboard is not connected to its database yet.')
    return impl[name](...args)
  },
})

// Thrown when someone with the right password isn't allowed in (yet).
export class AccountStatusError extends Error {
  constructor(status) {
    super({
      pending: 'Your account is waiting for approval from TCQ. You can log in once it is approved.',
      rejected: `This account was not approved. If you think that is a mistake, write to ${CONTACT_EMAIL}.`,
      suspended: `This account is suspended. Write to ${CONTACT_EMAIL} to sort it out.`,
    }[status] ?? 'This account cannot log in right now.')
    this.status = status
  }
}

// Turns database and auth errors into sentences a contributor can act on.
export function friendly(error) {
  const msg = error?.message ?? String(error)
  if (/invalid login credentials/i.test(msg)) return 'That email and password do not match.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first: open the link we sent to your inbox.'
  if (/row-level security|violates row/i.test(msg)) return 'That was not allowed. Check that your account is approved and the event date is today or later.'
  if (/only an admin/i.test(msg)) return 'Only an admin can change that.'
  if (/password should be|weak password/i.test(msg)) return 'Please choose a stronger password (at least 8 characters).'
  if (/organisers_phone|'phone' column/i.test(msg)) return 'That phone number could not be saved. Check it and try again.'
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your connection and try again.'
  return msg
}
