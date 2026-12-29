// Pieces of the cork-board look shared by every page.
import { CAT_PATH } from '../cats.js'
import { Link } from '../lib/router.jsx'
import logoIcon from '../assets/brand/logo-icon-white.webp'
import logoLockup from '../assets/brand/logo-lockup-white.webp'

// Phones get the icon alone, so the header's buttons have room.
export function Brand() {
  return (
    <a className="pb-brand" href="https://tcqindia.com" aria-label="The Curiosity Quotient home">
      <picture>
        <source media="(max-width: 560px)" srcSet={logoIcon} />
        <img src={logoLockup} alt="The Curiosity Quotient" />
      </picture>
    </a>
  )
}

// Each letter is a scrap of paper; the look cycles so neighbours never match.
const LETTER_LOOKS = ['cream', 'orange', 'white', 'brown', 'cream-serif', 'orange-serif']
const LETTER_TILTS = [-4, 3, -2, 5, -3, 2, -5, 3]

export function Title({ small = false }) {
  return (
    <Link to="/" className={`hero-title${small ? ' hero-title--small' : ''}`} aria-label="The Pinboard: back to the board">
      <span className="hero-the">The</span>
      <span className="hero-word">
        {'PINBOARD'.split('').map((ch, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`cut cut--${LETTER_LOOKS[(i * 5) % LETTER_LOOKS.length]}`}
            style={{ '--tilt': `${LETTER_TILTS[i]}deg`, '--i': i }}
          >
            {ch}
            {i === 0 && <span className="att-pin att-pin--cream cut-pin" />}
            {i === 4 && <span className="att-tape cut-tape" />}
          </span>
        ))}
      </span>
      {!small && <span className="hero-sub">Chennai&rsquo;s wall of curiosity</span>}
    </Link>
  )
}

// The one-line cats from tcqindia.com's intro, fixed to the bottom of the
// screen with their backs to us, watching the board.
export function Cats() {
  return (
    <div className="cats" aria-hidden="true">
      <svg viewBox="25 798 995 372" fill="none" overflow="visible">
        <mask id="cats-draw" maskUnits="userSpaceOnUse" x="0" y="780" width="1040" height="400">
          <path className="cats-reveal" d={CAT_PATH} pathLength="1" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        </mask>
        <path d={CAT_PATH} fill="var(--cream-light)" fillRule="evenodd" mask="url(#cats-draw)" />
        <path className="cats-ground" d="M -3000 1078 L 36 1078" pathLength="1" />
        <path className="cats-ground" d="M 1009 1054 L 4000 1054" pathLength="1" />
      </svg>
    </div>
  )
}

// Things that hold a card to the board.
export function Attachment({ kind, colour = 'orange' }) {
  switch (kind) {
    case 'tape':
      return <span className="att-tape att-tape--top" />
    case 'tapes':
      return (
        <>
          <span className="att-tape att-tape--tl" />
          <span className="att-tape att-tape--tr" />
        </>
      )
    case 'clip':
      return (
        <svg className="att-clip" viewBox="0 0 22 64" aria-hidden="true">
          <path d="M15 20 V48 a4 4 0 0 1 -8 0 V12 a7 7 0 0 1 14 0 V50 a10 10 0 0 1 -20 0 V22" />
        </svg>
      )
    case 'pins':
      return (
        <>
          <span className={`att-pin att-pin--${colour} att-pin--tl`} />
          <span className={`att-pin att-pin--${colour} att-pin--tr`} />
        </>
      )
    default:
      return <span className={`att-pin att-pin--${colour} att-pin--top`} />
  }
}

export function Footer() {
  return (
    <footer className="pb-footer">
      <span>The Curiosity Quotient · Chennai</span>
      <nav className="pb-footer-links" aria-label="Footer">
        <Link to="/login">Organiser login</Link>
        <Link to="/rules">Posting rules</Link>
        <a href="https://tcqindia.com">tcqindia.com</a>
      </nav>
    </footer>
  )
}
