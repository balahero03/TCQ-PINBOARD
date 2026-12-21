// Lists shared by the board, the event form and the admin pages. The ids must
// match the CHECK constraints in supabase/schema.sql.

export const CONTACT_EMAIL = 'thecuriosityquotient@gmail.com'

// TCQ's five wings, as on tcqindia.com (only TCQ's own events have a wing)
export const WINGS = [
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'circles', label: 'Circles' },
  { id: 'collabs', label: 'Collabs' },
  { id: 'writes', label: 'Writes' },
  { id: 'teaches', label: 'Teaches' },
]

export const CATEGORIES = [
  { id: 'quiz', label: 'Quizzes' },
  { id: 'talk', label: 'Talks & discussions' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'music', label: 'Music' },
  { id: 'arts', label: 'Arts' },
  { id: 'screening', label: 'Screenings' },
  { id: 'social', label: 'Social & meetups' },
  { id: 'other', label: 'Other' },
]

export const AREAS = [
  'Adyar', 'Alwarpet', 'Anna Nagar', 'Anna Salai', 'Ashok Nagar', 'Besant Nagar', 'Chromepet',
  'ECR', 'Egmore', 'George Town', 'Guindy', 'Kilpauk', 'KK Nagar', 'Kodambakkam', 'Mylapore',
  'Nungambakkam', 'OMR', 'Pallavaram', 'Perambur', 'Porur', 'Royapettah', 'Saidapet',
  'T. Nagar', 'Tambaram', 'Teynampet', 'Thiruvanmiyur', 'Triplicane', 'Vadapalani', 'Velachery',
  'Online', 'Elsewhere in Chennai',
]

export const TAKEDOWN_REASONS = [
  'Out of scope for the board',
  'Wrong or misleading details',
  'Duplicate post',
  'Poster not suitable',
]

export const wingLabel = Object.fromEntries(WINGS.map((w) => [w.id, w.label]))
export const categoryLabel = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]))

// "TCQ · Quizzes" or "Talks & discussions · Some Org"
export function tagOf(ev) {
  if (ev.isTcq) return `TCQ · ${wingLabel[ev.wing] ?? categoryLabel[ev.category] ?? 'Event'}`
  return `${categoryLabel[ev.category] ?? 'Event'} · ${ev.orgName}`
}
