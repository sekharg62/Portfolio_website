/** The flat, in metres. x runs west to east, z runs north to south, so the south side is the one with the big openings. */
export const ROOMS = [
  { id: 'living', name: 'Living room', short: 'Living', x: 0, z: 2.8, w: 5.6, d: 4.2, floor: '#d9cfb4', text: 'Doors open straight onto the verandah, so air can cross from south to north.' },
  { id: 'bed1', name: 'Main bedroom', short: 'Bed 1', x: 5.6, z: 3.6, w: 4.4, d: 3.4, floor: '#c98f63', text: 'A wide south window. In winter the sun reaches the bed. In summer it stays outside.' },
  { id: 'bed2', name: 'Second bedroom', short: 'Bed 2', x: 5.6, z: 0, w: 4.4, d: 3.6, floor: '#c98f63', text: 'Morning sun from the east, then cool shade for the rest of the day. Good for a study.' },
  { id: 'kitchen', name: 'Kitchen', short: 'Kitchen', x: 0, z: 0, w: 3, d: 2.8, floor: '#a9c4bb', text: 'Windows on two sides, so the smell of frying hilsa has somewhere to go.' },
  { id: 'bath', name: 'Bathroom', short: 'Bath', x: 3, z: 0, w: 2.6, d: 2.8, floor: '#8fb3bd', text: 'A high window for light without neighbours.' },
  { id: 'verandah', name: 'Verandah', short: 'Verandah', x: 0, z: 7, w: 6, d: 1.4, floor: '#a53a28', text: 'Red floor, room for two chairs and a tulsi. Its roof keeps the summer sun off the living room.' },
];
export const sqft = (r) => Math.round(r.w * r.d * 10.764);

const win = (at, w = 1.4, sill = 0.9, head = 2.1) => ({ at, w, sill, head });
const door = (at, w = 0.9, head = 2.1) => ({ at, w, sill: 0, head });
/** [x1, z1, x2, z2, openings measured from the first end, outside wall?] */
export const WALLS = [
  [0, 7, 5.6, 7, [door(1.5, 2, 2.25), win(4.3, 1.5, 0.7, 2.25)], 1],
  [5.6, 7, 10, 7, [win(2.2, 2.7, 0.45, 2.3)], 1],
  [0, 0, 0, 2.8, [win(1.4, 1.2)], 1],
  [0, 2.8, 0, 7, [win(2.1, 1.4)], 1],
  [10, 0, 10, 3.6, [win(1.8, 1.6, 0.7)], 1],
  [10, 3.6, 10, 7, [win(1.7, 1.2)], 1],
  [0, 0, 3, 0, [win(1.6, 1.3, 1.1)], 1],
  [3, 0, 5.6, 0, [win(1.3, 0.7, 1.6, 2.2)], 1],
  [5.6, 0, 10, 0, [win(2.2, 1.3)], 1],
  [0, 2.8, 3, 2.8, [door(1.7, 1.5)]],
  [3, 2.8, 5.6, 2.8, [door(1.9, 0.8)]],
  [3, 0, 3, 2.8, []],
  [5.6, 0, 5.6, 2.8, []],
  [5.6, 2.8, 5.6, 7, [door(0.42, 0.72), door(1.7, 0.9)]],
  [5.6, 3.6, 10, 3.6, []],
];

/** Where the sun really is over Kolkata (22.57° N) on the longest or shortest day. Angles in radians. */
export function sunAt(hour, season) {
  const lat = 0.3939, dec = season === 'winter' ? -0.409 : 0.409, H = ((hour - 11.68) * Math.PI) / 12;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const east = -Math.cos(dec) * Math.sin(H), south = Math.sin(lat) * Math.cos(dec) * Math.cos(H) - Math.cos(lat) * Math.sin(dec);
  return { alt, dir: [east, Math.sin(alt), south] };
}
