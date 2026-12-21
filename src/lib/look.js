// Stable pseudo-random look per card, so each keeps its tilt and attachment.
const seedOf = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
const ATTACHMENTS = ['pin', 'tape', 'pin', 'pins', 'tapes', 'clip']
const PIN_COLOURS = ['orange', 'cream', 'maroon', 'white']

export function lookOf(id) {
  const seed = seedOf(id)
  return {
    tilt: ((seed % 9) - 4) * 0.55,
    attach: ATTACHMENTS[seed % ATTACHMENTS.length],
    colour: PIN_COLOURS[(seed >> 4) % PIN_COLOURS.length],
  }
}
