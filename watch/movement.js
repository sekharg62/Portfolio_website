/** The working parts of an 18,000-beat watch: tooth counts, places and speeds. Units are roughly centimetres. */
const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
// [wheel teeth, pinion leaves on the same axle, wheel radius, x, y]. Each wheel drives the next one's pinion.
export const TRAIN = {
  barrel: { teeth: 72, r: 0.594, x: 0.179, y: 0.669, turn: 21600 },
  centre: { teeth: 80, leaves: 12, r: 0.62, pr: 0.099, x: 0, y: 0, turn: -3600 },
  third: { teeth: 75, leaves: 10, r: 0.506, pr: 0.0775, x: 0.5163, y: -0.469, turn: 450 },
  fourth: { teeth: 80, leaves: 10, r: 0.44, pr: 0.0675, x: 0, y: -0.72, turn: -60 },
  escape: { teeth: 15, leaves: 8, r: 0.3, pr: 0.044, x: -0.455, y: -0.886, turn: 6 },
};
export const BALANCE = { x: -1.04, y: -0.55, r: 0.36 }, BEATS = 5;
const ORDER = ['barrel', 'centre', 'third', 'fourth', 'escape'];

/** Angles of every wheel and pinion after `s` seconds, with the teeth lined up where they meet. */
export function anglesAt(s) {
  const out = {};
  for (const id of ORDER) out[id] = { wheel: mod((s / TRAIN[id].turn) * TAU, TAU) };
  for (let i = 1; i < ORDER.length; i++) {
    const a = TRAIN[ORDER[i - 1]], b = TRAIN[ORDER[i]], dir = Math.atan2(b.y - a.y, b.x - a.x);
    const u = ((dir - out[ORDER[i - 1]].wheel) * a.teeth) / TAU; // which tooth points at the next axle
    out[ORDER[i]].pinion = dir + Math.PI - (TAU / b.leaves) * (0.5 - u);
  }
  return out;
}
/** A real watch moves in beats: still, then a quick step. */
export const beat = (s) => { const b = s * BEATS, n = Math.floor(b), f = Math.min(1, (b - n) * 4); return (n + f * f * (3 - 2 * f)) / BEATS; };

/** The eight prohors, starting at sunrise around six. */
export const prohorAt = (h) => { const n = Math.floor(mod(h - 6, 24) / 3); return `the ${['first', 'second', 'third', 'fourth'][n % 4]} prohor of the ${n < 4 ? 'day' : 'night'}`; };
