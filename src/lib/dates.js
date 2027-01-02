// Dates are handled as 'YYYY-MM-DD' strings in India time, matching the
// database's today_ist(): an event stays up until midnight at the end of its day.

const IST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })

export const todayIst = () => IST.format(new Date())

const toUtc = (iso) => new Date(iso + 'T00:00:00Z')
const fromUtc = (d) => d.toISOString().slice(0, 10)

export const addDays = (iso, n) => {
  const d = toUtc(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return fromUtc(d)
}

// Monday = 0 … Sunday = 6
export const weekday = (iso) => (toUtc(iso).getUTCDay() + 6) % 7

export const formatDay = (iso, opts = {}) =>
  toUtc(iso).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', ...opts })

export const formatShort = (iso) => formatDay(iso, { year: undefined })

// Multi-day events also have an endDate. They stay on the board through it.
export const lastDay = (ev) => ev.endDate || ev.date
export const isOn = (ev, day) => ev.date <= day && lastDay(ev) >= day
export const formatSpan = (ev, format = formatDay) =>
  ev.endDate ? `${format(ev.date)} – ${format(ev.endDate)}` : format(ev.date)

// The pieces printed on a tear-off calendar leaf.
export const leafParts = (iso) => {
  const part = (opts) => toUtc(iso).toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts })
  return { weekday: part({ weekday: 'long' }), day: part({ day: 'numeric' }), month: part({ month: 'short', year: 'numeric' }) }
}

export const monthKey = (iso) => iso.slice(0, 7)

export const formatStamp = (ts) =>
  ts ? new Date(ts).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) : ''
