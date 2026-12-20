// Filtering and date logic for the board. Kept apart from the UI so the rules
// (what "this week" means, how sorting works) live in one place.
import { CATEGORIES, WINGS } from './pins.js'

export const SOURCES = [
  { id: 'all', label: 'All' },
  { id: 'tcq', label: 'TCQ events' },
  { id: 'other', label: 'Other events' },
]

export const WHEN = [
  { id: 'any', label: 'Any time' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'weekend', label: 'This weekend' },
  { id: 'month', label: 'This month' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
]

export const SORTS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'soonest', label: 'Soonest upcoming' },
]

export const DEFAULT_FILTERS = { source: 'all', wing: 'all', category: 'all', when: 'any', month: '', sort: 'newest' }

const wingLabel = Object.fromEntries(WINGS.map((w) => [w.id, w.label]))
const categoryLabel = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]))

export const dayOf = (iso) => new Date(iso + 'T00:00:00')
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const startOfToday = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}

// The [start, end) range a "when" choice covers. Weeks run Monday to Sunday.
function rangeFor(when, today) {
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  switch (when) {
    case 'today': return [today, addDays(today, 1)]
    case 'week': return [monday, addDays(monday, 7)]
    case 'weekend': return [addDays(monday, 5), addDays(monday, 7)]
    case 'month': return [new Date(today.getFullYear(), today.getMonth(), 1), new Date(today.getFullYear(), today.getMonth() + 1, 1)]
    case 'upcoming': return [today, null]
    case 'past': return [null, today]
    default: return [null, null]
  }
}

export const monthKey = (iso) => iso.slice(0, 7)
export const monthLabel = (key) =>
  dayOf(key + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

// "TCQ · Quizzes" or "Talks · Some Org"
export function tagOf(pin) {
  if (pin.source === 'tcq') return `TCQ · ${wingLabel[pin.wing] ?? 'Event'}`
  const kind = categoryLabel[pin.category] ?? 'Event'
  return pin.org ? `${kind} · ${pin.org}` : kind
}

export function matches(pin, f, query, today) {
  if (f.source !== 'all' && pin.source !== f.source) return false
  if (f.source === 'tcq' && f.wing !== 'all' && pin.wing !== f.wing) return false
  if (f.source === 'other' && f.category !== 'all' && pin.category !== f.category) return false
  if (f.month && monthKey(pin.date) !== f.month) return false
  const [from, to] = rangeFor(f.when, today)
  const d = dayOf(pin.date)
  if (from && d < from) return false
  if (to && d >= to) return false
  if (query) {
    const hay = `${pin.title} ${pin.text ?? ''} ${pin.venue ?? ''} ${pin.org ?? ''} ${tagOf(pin)}`.toLowerCase()
    if (!hay.includes(query)) return false
  }
  return true
}

export function sortPins(pins, sort, today) {
  const t = (p) => dayOf(p.date).getTime()
  const list = [...pins]
  if (sort === 'oldest') return list.sort((a, b) => t(a) - t(b))
  if (sort === 'soonest') {
    // Upcoming events nearest-first, then past events most-recent-first.
    const now = today.getTime()
    return list.sort((a, b) => {
      const af = t(a) >= now, bf = t(b) >= now
      if (af !== bf) return af ? -1 : 1
      return af ? t(a) - t(b) : t(b) - t(a)
    })
  }
  return list.sort((a, b) => t(b) - t(a))
}

// How many filters differ from the defaults, for the badge on the Filters button.
export const activeCount = (f) =>
  (f.source === 'tcq' && f.wing !== 'all') + (f.source === 'other' && f.category !== 'all') +
  (f.when !== 'any') + (f.month !== '') + (f.sort !== 'newest')
