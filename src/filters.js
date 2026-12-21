// Filtering for the board. Only upcoming events are ever on the board (the
// database hides past ones), so "When" narrows within the days ahead.
import { tagOf } from './constants.js'
import { addDays, monthKey, weekday } from './lib/dates.js'

export const SOURCES = [
  { id: 'all', label: 'All' },
  { id: 'tcq', label: 'TCQ events' },
  { id: 'other', label: 'Other events' },
]

export const WHEN = [
  { id: 'any', label: 'Any day' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'week', label: 'This week' },
  { id: 'weekend', label: 'This weekend' },
  { id: 'month', label: 'This month' },
]

export const DEFAULT_FILTERS = { source: 'all', wing: 'all', category: 'all', when: 'any', month: '', area: '' }

// Inclusive [from, to] date strings for a "when" choice. Weeks end on Sunday.
function rangeFor(when, today) {
  const sunday = addDays(today, 6 - weekday(today))
  switch (when) {
    case 'today': return [today, today]
    case 'tomorrow': { const t = addDays(today, 1); return [t, t] }
    case 'week': return [today, sunday]
    case 'weekend': return [weekday(today) === 6 ? today : addDays(sunday, -1), sunday]
    case 'month': return [today, monthKey(today) + '-31']
    default: return [today, '9999-12-31']
  }
}

export function matches(ev, f, query, today) {
  if (f.source === 'tcq' && !ev.isTcq) return false
  if (f.source === 'other' && ev.isTcq) return false
  if (f.source === 'tcq' && f.wing !== 'all' && ev.wing !== f.wing) return false
  if (f.source === 'other' && f.category !== 'all' && ev.category !== f.category) return false
  if (f.month && monthKey(ev.date) !== f.month) return false
  if (f.area && ev.area !== f.area) return false
  const [from, to] = rangeFor(f.when, today)
  if (ev.date < from || ev.date > to) return false
  if (query) {
    const hay = `${ev.title} ${ev.description} ${ev.venue} ${ev.area} ${ev.orgName} ${tagOf(ev)}`.toLowerCase()
    if (!hay.includes(query)) return false
  }
  return true
}

// How many choices differ from the defaults, for the badge on the Filters button.
export const activeCount = (f) =>
  (f.source !== 'all') + (f.source === 'tcq' && f.wing !== 'all') + (f.source === 'other' && f.category !== 'all') +
  (f.when !== 'any') + (f.month !== '') + (f.area !== '')
