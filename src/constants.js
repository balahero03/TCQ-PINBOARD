// Lists shared by the board, the event form and the admin pages.

export const CONTACT_EMAIL = 'thecuriosityquotient@gmail.com'

export const AREAS = [
  'Adyar', 'Alwarpet', 'Anna Nagar', 'Anna Salai', 'Ashok Nagar', 'Besant Nagar', 'Chromepet',
  'ECR', 'Egmore', 'George Town', 'Guindy', 'Kilpauk', 'KK Nagar', 'Kodambakkam', 'Mylapore',
  'Nungambakkam', 'OMR', 'Pallavaram', 'Perambur', 'Porur', 'Royapettah', 'Saidapet',
  'T. Nagar', 'Tambaram', 'Teynampet', 'Thiruvanmiyur', 'Triplicane', 'Vadapalani', 'Velachery',
  'Online', 'Elsewhere in Chennai',
]

// "Who are you?" on the event form. The ids match the CHECK on events.posted_as
// in supabase/schema.sql.
export const POSTED_AS = [
  { id: 'organiser', label: 'I’m organising the event' },
  { id: 'company', label: 'My company is organising the event' },
  { id: 'friend', label: 'I’m posting for my friend' },
  { id: 'shoutout', label: 'I just want to shout this out' },
]

export const TAKEDOWN_REASONS = [
  'Out of scope for the board',
  'Wrong or misleading details',
  'Duplicate post',
  'Poster not suitable',
]

// The small line above a title: whose event it is.
export const tagOf = (ev) => (ev.isTcq ? 'TCQ event' : ev.orgName)
