// ─────────────────────────────────────────────────────────────────────────────
// The pinboard's content. Add a pin by adding an object to PINS (newest first).
//
// Every pin has:
//   id     unique, URL-safe slug (used for share links: pinboard.tcqindia.com/#<id>)
//   type   'photo' | 'note' | 'link'
//   board  one of BOARDS[].id below
//   title  short heading
//   date   'YYYY-MM-DD'
// Optional:
//   text   a line or two of description (the whole body, for a note)
//   image  img(src, width, height): import the file from src/assets/pins/
//   url    where the pin leads (required for 'link', optional otherwise)
//   attach how it's stuck to the board: 'pin' | 'pins' | 'tape' | 'tapes' | 'clip'
//          (left out, each pin gets one picked from its id, so the board varies)
//   sticker a small badge on the corner: 'new' | 'star' | 'question' | 'tcq'
// ─────────────────────────────────────────────────────────────────────────────

import sixTo60 from './assets/pins/six-to-60.webp'
import circles from './assets/pins/circles.webp'
import madras from './assets/pins/madras-d-coded.webp'
import walls from './assets/pins/walls-on-wheels.webp'
import goethe from './assets/pins/goethe.webp'
import abuzz from './assets/pins/abuzz.webp'

// Width/height let the board reserve each photo's space before it loads.
const img = (src, w, h) => ({ src, w, h })

export const BOARDS = [
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'circles', label: 'Circles' },
  { id: 'collabs', label: 'Collabs' },
  { id: 'writes', label: 'Writes' },
  { id: 'teaches', label: 'Teaches' },
  { id: 'notes', label: 'Notes' },
]

export const PINS = [
  {
    id: 'goethe-workshop',
    type: 'photo',
    board: 'teaches',
    title: 'What? Why? Wow',
    text: 'A beginner\u2019s workshop on the art of quizzing, Goethe-Institut Chennai.',
    image: img(goethe, 960, 1280),
    sticker: 'new',
    date: '2026-03-01',
  },
  {
    id: 'six-to-60',
    type: 'photo',
    board: 'quizzes',
    title: '6 to 60 Quizzes',
    text: '15 weeks of endless curiosity at KIS Cafe.',
    image: img(sixTo60, 1600, 1200),
    sticker: 'star',
    date: '2026-02-01',
  },
  {
    id: 'substack',
    type: 'link',
    board: 'writes',
    title: 'From our Substack',
    text: 'Long reads on the stories behind the questions.',
    url: 'https://thecuriosityquotient.substack.com',
    attach: 'clip',
    date: '2026-01-20',
  },
  {
    id: 'madras-d-coded',
    type: 'photo',
    board: 'collabs',
    title: 'Madras D-Coded',
    text: 'A 40-day campaign of puzzles on Madras and its journey to Chennai.',
    image: img(madras, 1178, 1519),
    date: '2025-09-01',
  },
  {
    id: 'question-of-the-week',
    type: 'note',
    board: 'notes',
    title: 'Question of the week',
    text: 'Why is Chennai\u2019s Marina one of the longest natural urban beaches in the world, and what made it that way?',
    sticker: 'question',
    date: '2025-08-22',
  },
  {
    id: 'circles-season-one',
    type: 'photo',
    board: 'circles',
    title: 'Circles, Season One',
    text: 'Indie music, stargazing, Madras history and an umpire\u2019s view of cricket.',
    image: img(circles, 900, 1600),
    date: '2025-07-01',
  },
  {
    id: 'abuzz-2025',
    type: 'photo',
    board: 'quizzes',
    title: 'Abuzz 2025',
    text: 'Inter-school quiz finals, PSBB Group of Schools.',
    image: img(abuzz, 1080, 720),
    date: '2025-06-01',
  },
  {
    id: 'walls-on-wheels',
    type: 'photo',
    board: 'collabs',
    title: 'Walls on Wheels',
    text: 'A mural workshop for Five Feet Collective.',
    image: img(walls, 1200, 1600),
    date: '2025-04-01',
  },
  {
    id: 'tcq-home',
    type: 'link',
    board: 'notes',
    title: 'The Curiosity Quotient',
    text: 'Everything we do, in one place.',
    url: 'https://tcqindia.com',
    sticker: 'tcq',
    date: '2025-01-01',
  },
]
