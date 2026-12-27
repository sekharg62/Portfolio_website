/** Dyes, borders and the four weaves. Each weave is drawn thread by thread onto a small grid:
 *  red = motif thread, green = border colour, blue = gold zari. */
export const DYES = [
  { id: 'Indigo', c: '#20407f' }, { id: 'Madder', c: '#b4471d' }, { id: 'Haldi', say: 'haldi yellow', c: '#eab019' }, { id: 'Lac', say: 'lac pink', c: '#a31d5a' },
  { id: 'Leaf', say: 'leaf green', c: '#2d6a43' }, { id: 'Teal', c: '#0b6f7c' }, { id: 'Iron', say: 'iron black', c: '#413e48' }, { id: 'Undyed', c: '#efe2c4' },
];
export const BORDERS = [{ id: 'Red', c: '#b0201c' }, { id: 'Mustard', c: '#b8720c' }, { id: 'Black', c: '#1f1b1f' }, { id: 'Green', c: '#143f2a' }];
export const GW = 384, GH = 576;

const CREAM = '#fbeed3', ZARI = '#e0b255';
const lum = (hex) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) / 255;
export const motifOf = (dye, border) => (lum(dye) > 0.55 ? border : CREAM);

const M = '#f00', B = '#0f0', Z = '#00f';
const bodyEnd = 390; // the pallu, the decorated loose end, starts here

function pen(g) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  // paint every grid cell around (cx, cy) for which inside(x, y) is true
  const shape = (c, cx, cy, r, inside) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (inside(x, y)) rect(c, cx + x, cy + y, 1, 1);
  };
  const diamond = (c, cx, cy, r) => shape(c, cx, cy, r, (x, y) => { const d = Math.abs(x) + Math.abs(y); return d <= r && d % 4 !== 3; });
  const flower = (c, cx, cy, r) => shape(c, cx, cy, r, (x, y) => {
    const d = Math.hypot(x, y) / r, a = Math.atan2(y, x);
    return d < 0.2 || (d > 0.32 && d < 0.55 + 0.45 * Math.cos(a * 8));
  });
  const kalka = (c, cx, cy, r, flip = 1) => {
    const blob = (x, y, k) => {
      for (let t = 0; t <= 1; t += 0.05) {
        const w = 0.56 * (1 - t) ** 0.75 * k, dx = x - 0.42 * Math.sin(t * t * 3), dy = y - (0.4 - 1.25 * t * k);
        if (dx * dx + dy * dy < w * w) return true;
      }
      return false;
    };
    shape(c, cx, cy, r, (x, y) => { const u = (flip * x) / r, v = y / r; return (blob(u, v, 1) && !blob(u, v, 0.74)) || blob(u, v, 0.45); });
  };
  const both = (f) => { f(0, 1); f(GW, -1); }; // same thing on the left and right edges
  const band = (c, from, w, h = GH) => both((x0, s) => rect(c, s > 0 ? from : x0 - from - w, 0, w, h));
  const across = (c, y, h) => rect(c, 0, y, GW, h);
  return { rect, diamond, flower, kalka, both, band, across, shape };
}

export const WEAVES = [
  {
    id: 'Jamdani', price: 6400, about: 'Fine cotton, with every flower added by hand on the loom',
    draw(p) {
      for (let r = 0; r < 11; r++) for (let c = 0; c < 7; c++) p.diamond(M, 66 + c * 42 + (r % 2) * 21 - 10, 24 + r * 34, 8);
      p.band(B, 0, 30); p.band(M, 32, 2);
      p.both((x, s) => { for (let y = 10; y < GH; y += 20) p.diamond(M, x + s * 15, y, 8); });
      p.across(B, bodyEnd, 12); p.across(M, bodyEnd + 15, 2);
      for (let row = 0; row < 3; row++) for (let c = 0; c < 6; c++) {
        const x = 62 + c * 52, y = 436 + row * 44;
        p.diamond(M, x, y, 19); if (c < 5) p.diamond(M, x + 26, y + 22, 6);
      }
      p.across(M, 550, 2); p.across(B, 555, 21);
    },
  },
  {
    id: 'Garad', price: 7200, about: 'Plain silk with one wide border, worn for pujo',
    draw(p) {
      p.band(B, 0, 58); p.band(B, 62, 3); p.band(B, 69, 2);
      p.both((x, s) => { for (let y = 12; y < GH; y += 24) p.flower(Z, x + s * 29, y, 9); });
      p.across(B, bodyEnd + 20, 4); p.across(B, bodyEnd + 32, 8); p.across(B, bodyEnd + 48, 60); p.across(B, 506, 8); p.across(B, 522, 54);
      for (let c = 0; c < 9; c++) p.flower(Z, 40 + c * 38, bodyEnd + 78, 13);
    },
  },
  {
    id: 'Banarasi', price: 14800, about: 'Heavy silk, brocaded all over with gold zari',
    draw(p) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) p.kalka(Z, 88 + c * 42 + (r % 2 ? 14 : -8), 32 + r * 46, 13, r % 2 ? 1 : -1);
      p.band(B, 0, 54); p.band(Z, 3, 3); p.band(Z, 46, 3); p.band(Z, 56, 1);
      p.both((x, s) => { for (let y = 17; y < GH; y += 34) { p.flower(Z, x + s * 26, y, 14); p.diamond(Z, x + s * 26, y + 17, 4); } });
      p.across(B, bodyEnd, 186); p.across(Z, bodyEnd + 3, 4); p.across(Z, bodyEnd + 36, 2);
      for (let c = 0; c < 15; c++) p.flower(Z, 17 + c * 25, bodyEnd + 21, 10);
      for (let c = 0; c < 6; c++) { p.kalka(Z, 34 + c * 63, 480, 38, c < 3 ? 1 : -1); p.diamond(Z, 65 + c * 63, 520, 9); }
      p.across(Z, 536, 2); for (let c = 0; c < 25; c++) p.diamond(Z, 8 + c * 15.4, 550, 7); p.across(Z, 562, 5);
    },
  },
  {
    id: 'Dhonekhali', price: 2600, about: 'Crisp everyday cotton in checks and stripes',
    draw(p) {
      for (let x = 58; x < GW - 50; x += 24) { p.rect(M, x, 0, 2, bodyEnd); p.rect(M, x + 4, 0, 1, bodyEnd); }
      for (let y = 10; y < bodyEnd; y += 24) { p.across(M, y, 2); p.across(M, y + 4, 1); }
      p.band(B, 0, 40); p.band(M, 8, 2); p.band(M, 14, 6); p.band(M, 24, 2); p.band(B, 43, 3);
      for (let y = bodyEnd, i = 0; y < GH - 8; y += 20, i++) { p.across(B, y, i % 3 === 1 ? 16 : 7); p.across(M, y + 17, 2); }
    },
  },
];

for (const w of WEAVES) {
  const c = document.createElement('canvas');
  c.width = GW; c.height = GH;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, GW, GH);
  w.draw(pen(g));
  w.grid = c;
  w.data = g.getImageData(0, 0, GW, GH).data;
}

/** Flat picture of a saree, or a corner of one, for the weave buttons and for browsers without 3D. */
export function paintFlat(canvas, weave, dye, border, sx = 0, sy = 0, w = GW, h = GH) {
  canvas.width = w; canvas.height = h;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ground = rgb(dye), edge = rgb(border), motif = rgb(motifOf(dye, border)), zari = rgb(ZARI);
  const g = canvas.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((y + sy) * GW + x + sx) * 4, d = (y * w + x) * 4;
    const c = weave.data[s + 2] > 99 ? zari : weave.data[s] > 99 ? motif : weave.data[s + 1] > 99 ? edge : ground;
    img.data.set([c[0], c[1], c[2], 255], d);
  }
  g.putImageData(img, 0, 0);
}
