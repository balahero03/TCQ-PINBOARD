// Lists shared by the board, the event form and the admin pages.

export const CONTACT_EMAIL = 'thecuriosityquotient@gmail.com'

// The form also has an "Other" choice for typing an area that isn't here.
export const AREAS = [
  'Adambakkam', 'Adyar', 'Alandur', 'Alwarpet', 'Alwarthirunagar', 'Ambattur', 'Aminjikarai',
  'Anna Nagar', 'Anna Nagar West', 'Anna Salai', 'Arumbakkam', 'Ashok Nagar', 'Avadi', 'Ayanavaram',
  'Basin Bridge', 'Besant Nagar', 'Chepauk', 'Chetpet', 'Chintadripet', 'Choolai', 'Choolaimedu',
  'Chromepet', 'CIT Nagar', 'ECR', 'Egmore', 'Ekkatuthangal', 'Ennore', 'George Town',
  'Gopalapuram', 'Greams Road', 'Guindy', 'Injambakkam', 'Iyyappanthangal', 'Jafferkhanpet',
  'Karapakkam', 'Kattupakkam', 'Kelambakkam', 'Kilpauk', 'KK Nagar', 'Kodambakkam', 'Kolathur',
  'Korattur', 'Kotturpuram', 'Kovalam', 'Kovilambakkam', 'Koyambedu', 'Madhavaram', 'Madipakkam',
  'Maduravoyal', 'Mahabalipuram', 'Manali', 'Manapakkam', 'Mandaveli', 'Medavakkam', 'Meenambakkam',
  'MGR Nagar', 'Mogappair', 'MRC Nagar', 'Mudichur', 'Muttukadu', 'Mylapore', 'Nandanam',
  'Nanganallur', 'Navalur', 'Neelankarai', 'Nolambur', 'Nungambakkam', 'OMR', 'Padappai',
  'Palavakkam', 'Pallavaram', 'Pallikaranai', 'Pammal', 'Park Town', 'Parrys', 'Perambur',
  'Perumbakkam', 'Perungalathur', 'Perungudi', 'Poonamallee', 'Porur', 'Pudupet', 'Purasawalkam',
  'Puzhal', 'RA Puram', 'Ramapuram', 'Red Hills', 'Royapettah', 'Royapuram', 'Saidapet',
  'Saligramam', 'Santhome', 'Selaiyur', 'Semmancheri', 'Sholinganallur', 'Siruseri', 'Sowcarpet',
  'St. Thomas Mount', 'T. Nagar', 'Tambaram', 'Taramani', 'Teynampet', 'Thiruvanmiyur',
  'Thoraipakkam', 'Thousand Lights', 'Tiruvottiyur', 'Tondiarpet', 'Triplicane', 'Ullagaram',
  'Vadapalani', 'Valasaravakkam', 'Vanagaram', 'Vandalur', 'Velachery', 'Vepery', 'Villivakkam',
  'Virugambakkam', 'Vyasarpadi', 'Washermanpet', 'West Mambalam',
  'Online',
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
