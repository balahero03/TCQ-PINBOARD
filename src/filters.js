// Filtering for the board by day. Only upcoming events are ever on the board
// (the database hides past ones), so "When" narrows within the days ahead.
import { addDays, lastDay, monthKey, weekday } from './lib/dates.js'

export const WHEN = [
  { id: 'any', label: 'Any day' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'week', label: 'This week' },
  { id: 'weekend', label: 'This weekend' },
  { id: 'month', label: 'This month' },
]

// Inclusive [from, to] date strings for a "when" choice. Weeks end on Sunday.
function rangeFor(when, today) {
  const sunday = addDays(today, 6 - weekday(today))
  switch (when) {
    case 'today': return [today, today]
    case 'tomorrow': { const t = addDays(today, 1); return [t, t] }
    case 'week': return [today, sunday]
    case 'weekend': return [weekday(today) >= 5 ? today : addDays(sunday, -1), sunday]
    case 'month': return [today, monthKey(today) + '-31']
    default: return [today, '9999-12-31']
  }
}

// A multi-day event matches if any of its days does.
export function matches(ev, when, today) {
  const [from, to] = rangeFor(when, today)
  return ev.date <= to && lastDay(ev) >= from
}
