// A random-looking but stable look per card, so each keeps its place, tilt and
// attachment between visits. The mess is deliberate; the limits on it keep
// posters from hiding much of each other.
const seedOf = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
// Mostly a single pin; now and then something else.
const ATTACHMENTS = ['pin', 'pin', 'pin', 'pin', 'pin', 'pin', 'pins', 'tape', 'tapes', 'clip']

// Pins are dealt out in turn rather than at random, so every kind and colour
// turns up and neighbours differ. 10 kinds against 9 colours: 90 different pins
// before one repeats.
const PINS = ['push', 'flower', 'cat', 'ball', 'star', 'push', 'flag', 'heart', 'ball', 'button']
const PIN_COLOURS = ['yellow', 'red', 'teal', 'pink', 'green', 'tangerine', 'blue', 'cream', 'purple']
export const pinOf = (i) => ({
  kind: PINS[i % PINS.length],
  colour: PIN_COLOURS[i % PIN_COLOURS.length],
  colour2: PIN_COLOURS[(i + 4) % PIN_COLOURS.length],   // for the second of two
})

export function lookOf(id) {
  let seed = seedOf(id)
  // The next number from 0 up to 1 (mulberry32).
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const between = (a, b) => a + next() * (b - a)
  const pick = (list) => list[Math.floor(next() * list.length)]
  const width = between(0.84, 1.08)                // of the column
  const slack = Math.max(0, 1 - width) / 2 + 0.015 // smaller cards can wander further
  const over = next() < 0.5                        // in front of the card above, or tucked under it
  return {
    tilt: between(1, 5.5) * (next() < 0.5 ? -1 : 1),
    width,
    shift: between(-slack, slack),
    over,
    lap: over ? between(-14, 24) : between(10, 48),   // px of overlap with the card above (below 0: a gap)
    drop: between(0, 1),                              // how far down the first card of a column starts
    attach: pick(ATTACHMENTS),
    turn: between(-22, 22),                           // how crooked the pin went in
    at: between(36, 64),                              // where along the top edge, in %
  }
}
