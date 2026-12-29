// Stable pseudo-random look per card, so each keeps its tilt, size, place and
// attachment. The ranges are kept small enough that overlapping cards never
// hide each other's title or date.
const seedOf = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
const ATTACHMENTS = ['pin', 'tape', 'pin', 'pins', 'tapes', 'clip']
const PIN_COLOURS = ['orange', 'cream', 'maroon', 'white']

export function lookOf(id) {
  const seed = seedOf(id)
  return {
    tilt: ((seed % 9) - 4) * 0.6,
    width: 0.94 + ((seed >> 7) % 5) * 0.025,    // of the column
    shift: (((seed >> 11) % 7) - 3) * 0.005,    // sideways, of the column
    lap: 6 + ((seed >> 15) % 4) * 6,            // px tucked over the card above
    attach: ATTACHMENTS[seed % ATTACHMENTS.length],
    colour: PIN_COLOURS[(seed >> 4) % PIN_COLOURS.length],
  }
}
