import { isOn, lastDay, todayIst } from './dates.js'

// Live, taken down by an admin, or past (no longer on the board).
export function statusOf(ev, today = todayIst()) {
  if (ev.status === 'taken_down') return { id: 'down', label: 'Taken down' }
  if (lastDay(ev) < today) return { id: 'past', label: 'Past' }
  return { id: 'live', label: isOn(ev, today) ? 'Live · today' : 'Live' }
}
