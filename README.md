# TCQ Pinboard

The pinboard for The Curiosity Quotient, live at **https://pinboard.tcqindia.com**.
It's a separate site from the main one at tcqindia.com (repo `balahero03/TCQ`).

Vite + React, no backend. Each push to `main` deploys to Vercel automatically.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run lint
```

## Adding a pin

All content lives in [`src/pins.js`](src/pins.js).

1. For a photo pin, put the image (ideally `.webp`, under ~1600px on the long side) in `src/assets/pins/`.
2. Import it at the top of `pins.js`.
3. Add an object to `PINS` (order doesn't matter: the board sorts by date):

```js
{
  id: 'hungry-quiz',              // unique; share link: pinboard.tcqindia.com/#hungry-quiz
  type: 'photo',                  // 'photo' | 'note' | 'link'
  source: 'tcq',                  // 'tcq' (our events) | 'other' (anyone else's)
  wing: 'quizzes',                // for 'tcq': quizzes | circles | collabs | writes | teaches
  // category: 'talk',            // for 'other': quiz | talk | workshop | music | screening | meetup | other
  // org: 'Some Collective',      // for 'other': who runs it
  title: 'The Hungry Quiz',
  date: '2026-12-20',             // the event day: drives Today / This week / Upcoming
  time: '8 PM',                   // optional
  venue: 'Kraft Collective',      // optional
  text: 'Part of the Unavu Project.',
  image: img(hungryQuiz, 1600, 1200), // photo file, width, height
  url: 'https://…',               // optional (required for 'link')
  attach: 'tape',                 // optional: 'pin' | 'pins' | 'tape' | 'tapes' | 'clip'
  sticker: 'new',                 // optional: 'new' | 'star' | 'question' | 'tcq'
},
```

Commit and push. The new pin goes live in about a minute.

## Filters

The Filters button (top right, and floating once you scroll) opens a pop-up with search, the
All / TCQ events / Other events switch, and then
wings (TCQ) or categories (other), When (today, this week, this weekend, this month, upcoming,
past), a month picker and the timeline order. The rules live in `src/filters.js`.

## Look

The page is a cork board in a wooden frame (`src/assets/cork-*.svg` are the texture tiles).
Each pin gets a slight tilt and an attachment picked from its `id`, so the board looks hand-pinned
without any per-pin setup. Set `attach` to choose one yourself. The cats in the hero are the
line drawing from the main site's intro (`src/cats.js`).

## Brand

The colours, the Outfit and Newsreader fonts, `.dot-line` and `.outline-btn` match the main site's `src/index.css`.
The logo files in `src/assets/brand/` are copied from the main repo. Don't recolour them.
