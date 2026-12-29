// Tidies a typed phone number to +<country><number>, or returns null if it
// can't be one. Ten digits are taken as an Indian mobile number. The result
// always passes the CHECK on organisers.phone in supabase/schema.sql.
export function cleanPhone(input) {
  const s = input.trim().replace(/[\s().-]/g, '')
  if (/^0?[6-9]\d{9}$/.test(s)) return `+91${s.slice(-10)}`
  if (/^91[6-9]\d{9}$/.test(s)) return `+${s}`
  if (/^\+91/.test(s)) return /^\+91[6-9]\d{9}$/.test(s) ? s : null
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null
}

export const PHONE_ERROR = 'Enter a 10-digit mobile number, or one with its country code, like +44…'
