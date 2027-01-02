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
        <path className="cats-ground" d="M 36 1078 L -10000 1078" pathLength="1" />
        <path className="cats-ground" d="M 1009 1054 L 10000 1054" pathLength="1" />
      </svg>
    </div>
  )
}

// Icons from simpleicons.org, drawn in a 24 x 24 box.
const SOCIALS = [
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/tcq_india/',
    icon: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  },
  {
    name: 'Substack',
    url: 'https://substack.com/@thecuriosityquotient',
    icon: 'M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z',
  },
  {
    name: 'Review us on Google',
    url: 'https://www.google.com/search?q=the+curiosity+quotient#lrd=0x3a52696885f115d1:0x573f306ca1a08322,3',
    icon: 'M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z',
  },
  {
    name: 'WhatsApp community',
    url: 'https://chat.whatsapp.com/CYWCZH59eyDLC6zVaHRTy0?mode=gi_t',
    icon: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
  },
]

// Handwritten-looking links in the bottom-left corner, across from the cats,
// with TCQ's other homes as icons under the line.
export function CornerLinks() {
  return (
    <nav aria-label="About the Pinboard">
      <div className="corner">
        <a href="https://tcqindia.com" target="_blank" rel="noopener">Who are we?</a>
        <Link to="/rules">What can be posted</Link>
        <Link to="/faq">FAQs</Link>
      </div>
      <div className="socials">
        {SOCIALS.map(({ name, url, icon }) => (
          <a key={name} href={url} target="_blank" rel="noopener" aria-label={name} title={name}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
          </a>
        ))}
      </div>
    </nav>
  )
}

// Pin heads, drawn in a 32 x 32 box. Colours come from the --pin-* variables of
// the att-pin--<colour> class; the shadow is a dark copy of the shape, not a filter.
const HEADS = {
  star: 'M16 4 L19.5 11.6 L27.8 12.5 L21.6 18.1 L23.3 26.3 L16 22.1 L8.7 26.3 L10.4 18.1 L4.2 12.5 L12.5 11.6 Z',
  heart: 'M16 27 C6 20 4 15 4.5 11 C5.2 5.5 12.5 4.5 16 10 C19.5 4.5 26.8 5.5 27.5 11 C28 15 26 20 16 27 Z',
  flower: 'M16 10 a5 5 0 1 1 5.7 4.1 a5 5 0 1 1 -2.2 6.8 a5 5 0 1 1 -7 0 a5 5 0 1 1 -2.2 -6.8 A5 5 0 1 1 16 10 Z',
  cat: 'M6 4.5 L12 8.6 Q16 7.4 20 8.6 L26 4.5 Q27.6 11 27 16.5 Q25.6 26 16 26 Q6.4 26 5 16.5 Q4.4 11 6 4.5 Z',
  button: 'M16 5 a11 11 0 1 0 0.01 0 Z',
}
const DETAILS = {
  star: <path className="pic-shine" d="M15 8.5 L12.8 13.4 L8.5 14" />,
  heart: <path className="pic-shine" d="M8 13 Q8 9.4 11 9" />,
  flower: <circle className="pic-middle" cx="16" cy="16.6" r="3.6" />,
  cat: (
    <>
      <path className="pic-ink" d="M11.5 15 v1.6 M20.5 15 v1.6 M14.4 19.8 q0.8 1.3 1.6 0 q0.8 1.3 1.6 0 M8.4 19 l-5 -0.6 M8.6 21.2 l-4.6 1 M23.6 19 l5 -0.6 M23.4 21.2 l4.6 1" />
      <path className="pic-shine" d="M9 9.8 L8.2 8.4" />
    </>
  ),
  button: (
    <>
      <circle className="pic-rim" cx="16" cy="16" r="7.6" />
      <path className="pic-holes" d="M13.6 13.6 h0.01 M18.4 13.6 h0.01 M13.6 18.4 h0.01 M18.4 18.4 h0.01" />
    </>
  ),
}

export function Pin({ kind, colour = 'orange', className = 'att-pin--top', style }) {
  const tint = `att-pin--${colour} ${className}`
  if (kind === 'push') {
    return (
      <svg className={`att-pic ${tint}`} style={style} viewBox="0 0 32 32" aria-hidden="true">
        <path className="pic-shadow" d="M16 30 L23 20 a7 3.4 40 0 1 7 6 Z" />
        <path className="pic-needle" d="M16 21 V30" />
        <ellipse className="pic-dark" cx="16" cy="20.4" rx="8.4" ry="3.5" />
        <ellipse className="pic-main" cx="16" cy="19.2" rx="8.4" ry="3.3" />
        <path className="pic-dark" d="M11 6 Q13.6 12 12 18.8 Q16 21 20 18.8 Q18.4 12 21 6 Z" />
        <path className="pic-main" d="M11 6 Q13.6 12 12 18.8 Q14.6 20.2 17 19.9 Q16 12 17.4 6 Z" />
        <ellipse className="pic-dark" cx="16" cy="6.6" rx="7.6" ry="3.5" />
        <ellipse className="pic-main" cx="16" cy="5.4" rx="7.6" ry="3.3" />
        <ellipse className="pic-light" cx="13.8" cy="4.7" rx="3.4" ry="1.2" />
      </svg>
    )
  }
  if (kind === 'flag') {
    return (
      <svg className={`att-pic ${tint}`} style={style} viewBox="0 0 32 32" aria-hidden="true">
        <path className="pic-shadow" d="M16 30 L21 12 Q26 10 32 14 L30 23 Q25 19 19.5 21 Z" />
        <path className="pic-needle" d="M16 4 V30" />
        <path className="pic-main" d="M16 5 Q21 2.4 24.4 5 T31.4 5.4 L28.6 10.2 L31 15.4 Q27 17 23.6 15 T16 15.6 Z" />
        <path className="pic-shine" d="M18.4 7.2 Q20.6 6 22.6 6.8" />
        <circle className="pic-dark" cx="16" cy="3.6" r="2.6" />
      </svg>
    )
  }
  if (HEADS[kind]) {
    return (
      <svg className={`att-pic ${tint}`} style={style} viewBox="0 0 32 32" aria-hidden="true">
        <path className="pic-shadow" d={HEADS[kind]} transform="translate(2 4)" />
        <path className="pic-dark" d={HEADS[kind]} transform="translate(0.4 1.5)" />
        <path className="pic-main" d={HEADS[kind]} />
        {DETAILS[kind]}
      </svg>
    )
  }
  return <span className={`att-pin ${tint}`} style={style} />
}

// Things that hold a card to the board. `look` and `pin`
// come from lib/look.js. A card
// tucked under another always gets a pin, set just below the one covering it.
export function Attachment({ look, pin, tucked }) {
  const { kind, colour, colour2 } = pin
  switch (tucked ? 'pin' : look.attach) {
    case 'tape':
      return <span className={`att-tape att-tape--top att-tape--washi att-pin--${colour}`} />
    case 'tapes':
      return (
        <>
          <span className={`att-tape att-tape--tl att-tape--washi att-pin--${colour}`} />
          <span className={`att-tape att-tape--tr att-tape--washi att-pin--${colour2}`} />
        </>
      )
    case 'clip':
      return (
        <svg className={`att-clip att-pin--${colour}`} viewBox="0 0 22 64" aria-hidden="true">
          <path d="M15 20 V48 a4 4 0 0 1 -8 0 V12 a7 7 0 0 1 14 0 V50 a10 10 0 0 1 -20 0 V22" />
        </svg>
      )
    case 'pins':
      return (
        <>
          <Pin kind="ball" colour={colour} className="att-pin--tl" />
          <Pin kind="ball" colour={colour2} className="att-pin--tr" />
        </>
      )
    default:
      return <Pin kind={kind} colour={colour} style={{ '--turn': `${look.turn}deg`, '--at': `${look.at}%` }} />
  }
}
