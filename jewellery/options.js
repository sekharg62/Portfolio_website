/** Stones, cuts, metals and example rates. All prices are made up: change them here. */
export const STONES = [
  { name: 'Diamond', c: '#ffffff', ior: 2.417, fire: 0.022, soak: [0.02, 0.02, 0.03], rate: 82000 },
  { name: 'Ruby', c: '#d3123c', ior: 1.77, fire: 0.01, soak: [0.04, 1.5, 0.75], rate: 46000 },
  { name: 'Emerald', c: '#0d9a5b', ior: 1.58, fire: 0.008, soak: [1.5, 0.08, 0.75], rate: 38000 },
  { name: 'Blue sapphire', c: '#2450d8', ior: 1.77, fire: 0.01, soak: [1.6, 0.8, 0.04], rate: 42000 },
  { name: 'Yellow sapphire', c: '#ffcf2e', ior: 1.77, fire: 0.01, soak: [0.02, 0.2, 1.5], rate: 30000 },
];
export const CUTS = [{ name: 'Round', id: 'round' }, { name: 'Oval', id: 'oval' }, { name: 'Step', id: 'step' }];
export const METALS = [
  { name: 'Yellow gold', c: '#f0b745', rough: 0.17, rate: 7000 },
  { name: 'Rose gold', c: '#e8957a', rough: 0.17, rate: 7000 },
  { name: 'Platinum', c: '#d9dee2', rough: 0.13, rate: 4200 },
];
export const BANDS = [{ name: 'Plain', id: 'plain', grams: 3.6, extra: 0 }, { name: 'Twist', id: 'twist', grams: 4.4, extra: 0 }, { name: 'Small stones', id: 'set', grams: 3.8, extra: 24000 }];
export const MAKING = 0.12, GST = 0.03;
export function bill({ stone, metal, band, carat }) {
  const lines = [[`${METALS[metal].name}, ${BANDS[band].grams} g`, BANDS[band].grams * METALS[metal].rate], [`${STONES[stone].name}, ${carat.toFixed(1)} ct`, STONES[stone].rate * carat ** 1.5]];
  if (BANDS[band].extra) lines.push(['19 small diamonds', BANDS[band].extra]);
  lines.push(['Making, 12% of metal', lines[0][1] * MAKING]); lines.forEach((l) => { l[1] = Math.round(l[1]); });
  const sum = lines.reduce((s, l) => s + l[1], 0), tax = Math.round(sum * GST); lines.push(['GST, 3%', tax]); return { lines, total: sum + tax };
}
