// Everything outside the window. `P` is the position on the route: whole numbers are stations.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const band = (v, a, b, c, d) => ramp(v, a, b) * (1 - ramp(v, c, d)); // fades in from a to b, out from c to d
const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, s) * (1 - k) + hash(i + 1, s) * k; };
const fbm = (x, s) => noise(x, s) * 0.6 + noise(x * 2.3, s + 1) * 0.28 + noise(x * 5.1, s + 2) * 0.12;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
const table = (...rows) => rows.map(rgb);
const at = (t, P) => { const i = Math.min(Math.floor(P), t.length - 2); return mix(t[i], t[i + 1], P - i); };

//                 Sealdah    Bolpur     Farakka    NJP        Kurseong   Ghum       Darjeeling
const COLOUR = {
  high: table('#0b1026', '#070b1f', '#080d24', '#34407a', '#4f93d0', '#b4c3cc', '#2f7ac8'),
  mid: table('#1c1d45', '#101a3c', '#15224a', '#9a688f', '#9fcbe2', '#d0d9da', '#7fb9e4'),
  low: table('#6b4152', '#223a5c', '#2c4568', '#ffb27d', '#ffe6b8', '#ebe7de', '#dcecef'),
  far: table('#2a2746', '#16244a', '#1c2c55', '#75608c', '#7ba9b8', '#b9c5c7', '#6796b8'),
  hill: table('#1a1a33', '#0e1a35', '#12203f', '#453f62', '#4c8a60', '#8fa29e', '#3d7a62'),
  near: table('#0c0d1e', '#070e20', '#0a1428', '#1d2236', '#2a6238', '#62756d', '#23513a'),
  land: table('#14152c', '#0d1c33', '#11223c', '#6a5a6c', '#86b35c', '#a9b7a9', '#6d9f5a'),
};
const WHITE = [255, 255, 255], LIT = [255, 205, 120], FLAGS = ['#2f6fd0', '#fff7e6', '#d93a32', '#2e9a57', '#f5c52c'];
const HOUSES = table('#e2574c', '#f0c04a', '#4aa3a0', '#e9e2d2', '#d98a5a', '#7fa8d8');
const PEAKS = [[0, 0.25], [0.08, 0.38], [0.14, 0.33], [0.22, 0.56], [0.27, 0.5], [0.34, 0.75], [0.38, 0.69], [0.46, 1], [0.5, 0.87], [0.54, 0.94], [0.6, 0.7], [0.66, 0.77], [0.73, 0.5], [0.8, 0.59], [0.88, 0.36], [0.95, 0.43], [1, 0.28]];

export function createScenery(canvas) {
  const x = canvas.getContext('2d');
  const seen = [new Map(), new Map()]; // what stands in each slot, decided when it comes into view
  let w = 0, h = 0;

  function resize() {
    const k = Math.min(devicePixelRatio || 1, 1.75);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    x.setTransform(k, 0, 0, k, 0, 0);
  }

  function ridge(base, top, color) {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i <= w + 8; i += 8) x.lineTo(i, base - top(i));
    x.lineTo(w + 8, h);
    x.fill();
  }
  function glow(cx, cy, r, c, a) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0));
    x.fillStyle = g;
    x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  /** Visits every slot on screen for a layer. */
  function slots(n, gap, shift, P, choose, paint) {
    const map = seen[n], pad = 2, a = Math.floor(shift / gap) - pad, b = Math.ceil((shift + w) / gap) + pad;
    for (const i of map.keys()) if (i < a || i > b) map.delete(i);
    for (let i = a; i <= b; i++) {
      if (!map.has(i)) map.set(i, choose(i, P));
      const kind = map.get(i);
      if (kind) paint(kind, i * gap - shift + hash(i, 5) * gap * 0.5, i);
    }
  }

  const draw = {
    building(px, y, s, i, c) {
      const bw = s * (0.7 + hash(i, 1) * 0.7), bh = s * (0.9 + hash(i, 2) * 1.5);
      x.fillStyle = css(c.near);
      x.fillRect(px, y - bh, bw, bh + 4);
      if (hash(i, 3) > 0.5) x.fillRect(px + bw * 0.2, y - bh - s * 0.18, bw * 0.24, s * 0.2);
      const u = s * 0.17;
      for (let r = 0; r * u * 1.5 < bh - u * 2; r++) for (let q = 0; q * u * 1.35 < bw - u * 1.4; q++) {
        const l = hash(i * 31 + r * 7 + q, 4);
        if (l < 0.55) continue;
        x.fillStyle = css(l > 0.9 ? [190, 225, 255] : LIT, 0.35 + l * 0.5);
        x.fillRect(px + u * 0.6 + q * u * 1.35, y - bh + u * 0.8 + r * u * 1.5, u * 0.7, u * 0.8);
      }
    },
    tree(px, y, s, i, c) {
      x.fillStyle = css(c.near);
      x.fillRect(px - s * 0.04, y - s * 0.5, s * 0.08, s * 0.5);
      for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(px + (hash(i, k) - 0.5) * s * 0.6, y - s * (0.5 + hash(i, k + 9) * 0.35), s * 0.3, s * 0.24, 0, 0, 7); x.fill(); }
    },
    palm(px, y, s, i, c) {
      const top = y - s * (1.05 + hash(i, 1) * 0.4), bend = (hash(i, 2) - 0.5) * s * 0.3;
      x.strokeStyle = css(c.near); x.lineCap = 'round';
      x.lineWidth = s * 0.055;
      x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px, y - s * 0.6, px + bend, top); x.stroke();
      x.lineWidth = s * 0.04;
      for (let k = 0; k < 9; k++) { const a = -Math.PI * (k / 8), r = s * 0.36; x.beginPath(); x.moveTo(px + bend, top); x.quadraticCurveTo(px + bend + Math.cos(a) * r * 0.7, top + Math.sin(a) * r * 0.8 - s * 0.05, px + bend + Math.cos(a) * r, top + Math.sin(a) * r * 0.45 + s * 0.13); x.stroke(); }
    },
    hut(px, y, s, i, c, night) {
      x.fillStyle = css(mix(c.near, c.land, 0.25)); x.fillRect(px, y - s * 0.34, s * 0.8, s * 0.36);
      x.fillStyle = css(c.near); x.beginPath(); x.moveTo(px - s * 0.12, y - s * 0.3); x.quadraticCurveTo(px + s * 0.4, y - s * 0.86, px + s * 0.92, y - s * 0.3); x.fill();
      if (hash(i, 6) > 0.35 && night > 0.05) { glow(px + s * 0.4, y - s * 0.15, s * 0.7, LIT, 0.4 * night); x.fillStyle = css(LIT, night); x.fillRect(px + s * 0.33, y - s * 0.22, s * 0.13, s * 0.16); }
    },
    pine(px, y, s, i, c) {
      const t = s * (1.2 + hash(i, 1) * 0.8);
      x.fillStyle = css(mix(c.near, c.hill, hash(i, 2) * 0.4));
      x.fillRect(px - s * 0.03, y - s * 0.3, s * 0.06, s * 0.3);
      for (let k = 0; k < 4; k++) { const b = y - s * 0.16 - (t * k) / 5, r = s * (0.34 - k * 0.065); x.beginPath(); x.moveTo(px - r, b); x.lineTo(px, b - t * 0.4); x.lineTo(px + r, b); x.quadraticCurveTo(px, b + s * 0.06, px - r, b); x.fill(); }
    },
    house(px, y, s, i, c) {
      for (let k = 0; k < 3; k++) {
        const bx = px + (k - 1) * s * 0.55, by = y + (k % 2 ? -s * 0.34 : 0), bw = s * 0.5, bh = s * (0.42 + hash(i, k) * 0.3), wall = mix(HOUSES[Math.floor(hash(i * 3 + k, 7) * 6)], c.low, 0.22);
        x.fillStyle = css(wall); x.fillRect(bx, by - bh, bw, bh + y - by + s * 0.1);
        x.fillStyle = css(mix(wall, c.near, 0.65)); x.beginPath(); x.moveTo(bx - s * 0.05, by - bh); x.lineTo(bx + bw / 2, by - bh - s * 0.22); x.lineTo(bx + bw + s * 0.05, by - bh); x.fill();
        for (let q = 0; q < 3; q++) x.fillRect(bx + bw * (0.14 + q * 0.28), by - bh * 0.72, bw * 0.15, bh * 0.3);
      }
    },
  };

  /** One frame. shift = distance travelled in px, signX = where the platform is, night = 0 to 1. */
  function render({ P, shift, time, signX, night }) {
    if (!w) return;
    const c = Object.fromEntries(Object.entries(COLOUR).map(([k, t]) => [k, at(t, P)]));
    const hz = h * 0.6, S = Math.min(h * 0.2, 130) * (w < 600 ? 0.8 : 1);
    const hills = ramp(P, 3.1, 4.2), river = band(P, 2.22, 2.34, 2.62, 2.76);

    let g = x.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, css(c.high)); g.addColorStop(0.58, css(c.mid)); g.addColorStop(1, css(c.low));
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    const stars = 1 - ramp(P, 2.3, 3);
    if (stars > 0) for (let i = 0; i < 150; i++) {
      x.fillStyle = css(WHITE, stars * (0.25 + 0.6 * hash(i, 3)) * (0.7 + 0.3 * Math.sin(time * (1 + hash(i, 4) * 2) + i)) * (P < 0.5 ? 0.45 + P : 1));
      const r = 0.8 + hash(i, 5) * 1.2;
      x.fillRect(hash(i, 1) * w, hash(i, 2) ** 1.4 * hz * 0.95, r, r);
    }
    const moonX = w * (0.8 - P * 0.09), moonY = h * ((w < 600 ? 0.27 : 0.2) + P * 0.05), moon = 1 - ramp(P, 2.6, 3.1);
    if (moon > 0) {
      const r = Math.min(w, h) * 0.05;
      glow(moonX, moonY, r * 6, [170, 195, 255], 0.28 * moon);
      x.fillStyle = css([245, 240, 220], moon); x.beginPath(); x.arc(moonX, moonY, r, 0, 7); x.fill();
      x.fillStyle = css([205, 205, 195], moon * 0.6);
      for (const [a, b, q] of [[-0.3, -0.2, 0.24], [0.25, 0.1, 0.17], [-0.05, 0.42, 0.14]]) { x.beginPath(); x.arc(moonX + a * r, moonY + b * r, q * r, 0, 7); x.fill(); }
    }
    const sun = ramp(P, 2.6, 2.95) * (1 - ramp(P, 4.5, 4.95) * 0.9);
    if (sun > 0 && P < 5) {
      const sx = w * 0.3, sy = hz + h * 0.06 - ramp(P, 2.65, 4.6) * h * 0.52, r = Math.min(w, h) * 0.055;
      glow(sx, sy, Math.max(w, h) * 0.55, [255, 190, 120], 0.6 * sun);
      x.fillStyle = css(mix([255, 150, 90], [255, 244, 210], ramp(P, 2.9, 4)), sun); x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
    }
    const cloud = Math.max(band(P, 2.6, 3, 4, 4.6), ramp(P, 5.4, 6) * 0.7);
    if (cloud > 0) for (let i = 0; i < 9; i++) {
      const cw = w * (0.16 + hash(i, 1) * 0.26), px = (((hash(i, 2) * w * 1.6 - time * 4 - shift * 0.01) % (w * 1.6)) + w * 1.6) % (w * 1.6) - w * 0.3, py = hz * (0.14 + hash(i, 3) * 0.62);
      x.fillStyle = css(mix(c.low, WHITE, 0.4), cloud * 0.32);
      for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(px + (k - 1) * cw * 0.3, py + k * 4, cw * (0.5 - k * 0.1), h * 0.011, 0, 0, 7); x.fill(); }
    }

    /* Kangchenjunga: far off at dawn, filling the window at the end */
    const snow = ramp(P, 2.7, 3.2);
    if (snow > 0) {
      const big = h * (0.1 + 0.34 * ramp(P, 3.2, 6)), mw = Math.max(w * 1.1, big * 3), ox = (w - mw) / 2 - (P - 6) * w * 0.05, base = hz + h * 0.02;
      const sunlit = mix([255, 190, 165], WHITE, ramp(P, 3.1, 4.2)), pts = [];
      PEAKS.forEach(([a, b], i) => {
        pts.push([ox + a * mw, base - b * big]);
        const n = PEAKS[i + 1];
        if (n) for (const f of [0.3, 0.66]) pts.push([ox + (a + (n[0] - a) * f) * mw, base - (b + (n[1] - b) * f + (hash(i, f * 10) - 0.5) * 0.09) * big]);
      });
      x.save();
      x.globalAlpha = snow * (P < 4 ? 0.85 : 1);
      g = x.createLinearGradient(0, base - big, 0, base);
      g.addColorStop(0, css(sunlit)); g.addColorStop(0.4, css(mix(sunlit, c.far, 0.12))); g.addColorStop(0.78, css(mix(sunlit, c.far, 0.8)));
      x.fillStyle = g; x.beginPath(); x.moveTo(ox, base + 4); for (const p of pts) x.lineTo(...p); x.lineTo(ox + mw, base + 4); x.fill();
      x.fillStyle = css(mix(c.far, c.high, 0.35), 0.62); // the side of each peak facing away from the sun
      for (let i = 0; i < PEAKS.length - 1; i++) {
        if (PEAKS[i][1] < PEAKS[i + 1][1]) continue;
        const [ax, ay] = pts[i * 3], t = base - ay;
        x.beginPath(); x.moveTo(ax, ay);
        for (let k = 1; k <= 3; k++) x.lineTo(...pts[i * 3 + k]);
        x.lineTo(ax + mw * 0.055, ay + t * 0.72); x.lineTo(ax + mw * 0.026, ay + t * 0.55); x.lineTo(ax + mw * 0.02, ay + t * 0.8); x.lineTo(ax - mw * 0.004, ay + t * 0.44); x.lineTo(ax + mw * 0.008, ay + t * 0.24);
        x.fill();
      }
      x.restore();
    }

    for (let j = 0; j < 3; j++) {
      const par = 0.02 + j * 0.035, amp = h * (0.018 + hills * (0.17 - j * 0.02)), f = 0.0022 + j * 0.0012;
      ridge(hz + j * h * 0.025 * hills, (i) => fbm((i + shift * par) * f + j * 40, j * 7) * amp + (hills < 1 ? noise((i + shift * par) * 0.06, j) * h * 0.012 * (1 - hills) : 0), css(mix(mix(c.far, c.hill, j / 2), c.low, 0.12 * (2 - j) * hills)));
    }

    /* the ground */
    const gy = hz + h * 0.05 * hills;
    g = x.createLinearGradient(0, gy, 0, h);
    g.addColorStop(0, css(mix(c.land, c.low, 0.18))); g.addColorStop(1, css(mix(c.land, c.near, 0.55)));
    x.fillStyle = g; x.fillRect(0, gy, w, h - gy);
    const paddy = band(P, 0.5, 0.95, 3.15, 3.7);
    if (paddy > 0) for (let r = 1; r < 8; r++) { // flooded fields that hold the sky
      const d = (r / 8) ** 1.7, y = gy + (h - gy) * d, par = 0.1 + d * 0.55, cell = w * (0.2 + d * 0.5), off = shift * par, th = (h - gy) * 0.05 * (0.4 + d * 2);
      for (let i = Math.floor(off / cell) - 1; i * cell - off < w; i++) {
        if (hash(i, r) < 0.4) continue;
        const a = i * cell - off, b = cell * (0.55 + hash(i, r + 20) * 0.4);
        x.fillStyle = css(mix(c.mid, c.low, 0.6), paddy * 0.42);
        x.beginPath(); x.moveTo(a, y); x.lineTo(a + b, y); x.lineTo(a + b - th * 1.5, y + th); x.lineTo(a - th * 2, y + th); x.fill();
      }
    }
    if (river > 0) {
      x.save(); x.globalAlpha = river;
      g = x.createLinearGradient(0, hz, 0, h); g.addColorStop(0, css(mix(c.low, c.mid, 0.3))); g.addColorStop(1, css(c.high));
      x.fillStyle = g; x.fillRect(0, hz, w, h - hz);
      for (let i = 0; i < 60; i++) {
        const d = hash(i, 1), y = hz + 4 + d * (h - hz), s = (0.25 + d) * w * 0.045, px = moonX + (hash(i, 2) - 0.5) * w * (0.05 + d * 0.22);
        x.fillStyle = css([225, 230, 255], 0.5 * (0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.7)));
        x.fillRect(px - s / 2, y, s, 1 + d * 2);
      }
      for (let i = 0; i < 4; i++) { // fishing boats, each with a lamp
        const y = hz + (h - hz) * (0.12 + i * 0.1), s = w * (0.03 + i * 0.012), span = w * 1.5, px = (((i * w * 0.43 - shift * 0.08) % span) + span) % span - w * 0.2;
        x.fillStyle = css(c.near); x.beginPath(); x.moveTo(px - s, y - s * 0.2); x.quadraticCurveTo(px, y + s * 0.35, px + s, y - s * 0.25); x.quadraticCurveTo(px, y + s * 0.05, px - s, y - s * 0.2); x.fill();
        x.beginPath(); x.ellipse(px - s * 0.1, y - s * 0.05, s * 0.38, s * 0.26, 0, Math.PI, 0); x.fill();
        glow(px + s * 0.5, y - s * 0.2, s * 1.1, LIT, 0.7);
        x.fillStyle = css(LIT, 0.35); x.fillRect(px + s * 0.46, y + 3, 2, s * 0.9);
      }
      x.restore();
    }

    /* things standing in the middle distance */
    x.globalAlpha = 1 - river;
    slots(0, S * 1.15, shift * 0.32, P, (i, p) => {
      const r = hash(i, 8);
      if (p < 0.55) return 'building';
      if (p > 2.18 && p < 2.78) return null;
      if (p < 2.9) return r < 0.3 ? 'palm' : r < 0.55 ? 'tree' : r < 0.72 ? 'hut' : null;
      if (p < 4.4) return r < 0.4 ? 'tree' : r < 0.6 ? 'pine' : null;
      if (p < 5.45) return r < 0.75 ? 'pine' : null;
      return r < 0.7 ? 'house' : 'pine';
    }, (kind, px, i) => {
      const d = kind === 'building' ? 0.05 : 0.04 + hash(i, 12) * 0.16;
      draw[kind](px, gy + (h - gy) * d, S * (0.75 + d * 1.6), i, c, night);
    });
    x.globalAlpha = 1;
    const flies = band(P, 0.7, 1, 1.9, 2.15);
    if (flies > 0) for (let i = 0; i < 34; i++) {
      const px = (((hash(i, 1) * w * 1.2 - shift * 0.4 + Math.sin(time * 0.8 + i) * 20) % (w * 1.2)) + w * 1.2) % (w * 1.2), on = Math.max(0, Math.sin(time * (1 + hash(i, 3)) + i * 2));
      if (on > 0.1) glow(px, gy + (h - gy) * (0.1 + hash(i, 2) * 0.6) + Math.cos(time + i) * 9, 9, [215, 255, 120], on * flies * 0.95);
    }

    /* tea bushes, in clipped rows up the slope */
    const tea = band(P, 3.35, 3.95, 5.1, 5.7);
    if (tea > 0) for (let r = 0; r < 9; r++) {
      const d = r / 8, s = h * (0.02 + d * 0.036), par = 0.4 + d * 0.5, y = h * (0.7 + d ** 1.25 * 0.33) + (1 - tea) * h * 0.45, off = shift * par;
      const top = (i) => y - fbm((i * s * 1.7) * 0.0016 / par, 60) * h * 0.13;
      g = x.createLinearGradient(0, y - h * 0.13, 0, y + s * 2);
      g.addColorStop(0, css(mix(c.land, [190, 225, 90], 0.4))); g.addColorStop(1, css(c.near));
      x.fillStyle = g; x.beginPath(); x.moveTo(-s, h);
      for (let i = Math.floor(off / (s * 1.7)) - 1; i * s * 1.7 - off < w + s * 2; i++) { const a = i * s * 1.7 - off, b = top(i); x.lineTo(a, b); x.bezierCurveTo(a + s * 0.1, b - s * 0.95, a + s * 1.6, b - s * 0.95, a + s * 1.7, top(i + 1)); }
      x.lineTo(w + s, h); x.fill();
    }

    const mist = band(P, 4.45, 4.95, 5.1, 5.75);
    if (mist > 0) {
      x.fillStyle = css(mix(c.low, WHITE, 0.35), mist * 0.55); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const span = w * 2, px = (((hash(i, 1) * span - time * 14 - shift * 0.12) % span) + span) % span - w * 0.5;
        x.save(); x.translate(px, h * (0.2 + hash(i, 2) * 0.7)); x.scale(1, 0.28); glow(0, 0, w * 0.55, WHITE, 0.6 * mist); x.restore();
      }
    }

    /* right beside the track */
    const gap = Math.max(420, w * 0.5), prev = {};
    slots(1, gap, shift, P, (i, p) => (p < 3.2 ? 'pole' : p < 4.5 ? null : p > 5.3 ? 'flags' : 'pine'), (kind, _, i) => {
      const px = i * gap - shift;
      x.globalAlpha = kind === 'pole' ? 1 - river : 1;
      if (kind === 'pine') { draw.pine(px + hash(i, 1) * gap * 0.6, h * 1.05, h * 0.42, i, c); return; }
      const top = h * (kind === 'pole' ? 0.1 : 0.3);
      x.strokeStyle = x.fillStyle = css(c.near);
      x.fillRect(px - 4, top, 8, h);
      if (kind === 'pole') { x.fillRect(px - 4, top + h * 0.05, 58, 5); x.lineWidth = 3; x.beginPath(); x.moveTo(px, top + h * 0.16); x.lineTo(px + 52, top + h * 0.06); x.stroke(); }
      if (prev.kind === kind && prev.i === i - 1) {
        const a = prev.px, sag = h * (kind === 'pole' ? 0.05 : 0.13);
        x.lineWidth = 1.5;
        for (const o of kind === 'pole' ? [0.06, 0.12] : [0.02]) { x.beginPath(); x.moveTo(a, top + h * o); x.quadraticCurveTo((a + px) / 2, top + h * o + sag * 2, px, top + h * o); x.stroke(); }
        if (kind === 'flags') for (let k = 1; k < 15; k++) { // prayer flags
          const f = k / 15, fx = a + (px - a) * f, fy = top + h * 0.02 + 4 * sag * f * (1 - f), fw = gap / 21, wave = Math.sin(time * 5 + k + i) * 5;
          x.fillStyle = FLAGS[k % 5]; x.beginPath(); x.moveTo(fx - fw / 2, fy); x.lineTo(fx + fw / 2, fy); x.quadraticCurveTo(fx + fw / 2 + wave, fy + fw * 0.5, fx + fw / 2 - wave * 0.4, fy + fw); x.lineTo(fx - fw / 2 - wave * 0.4, fy + fw); x.fill();
        }
      }
      Object.assign(prev, { kind, i, px });
    });
    x.globalAlpha = 1;
    if (river > 0) { // bridge girders
      const span = Math.max(300, w * 0.32), off = ((shift % span) + span) % span;
      x.save(); x.globalAlpha = river; x.strokeStyle = css(mix(c.near, [0, 0, 0], 0.3)); x.lineWidth = Math.max(12, w * 0.014);
      for (let px = -off - span; px < w + span; px += span) { x.beginPath(); x.moveTo(px, -20); x.lineTo(px, h); x.moveTo(px, h); x.lineTo(px + span, -20); x.stroke(); }
      x.fillStyle = x.strokeStyle; x.fillRect(0, h * 0.93, w, h); x.restore();
    }

    /* the platform slides in with the station board */
    if (signX > -w * 1.9 && signX < w * 2.9) {
      const a = signX - w * 1.05, b = w * 2.1, y = h * 0.88;
      x.fillStyle = css(mix(c.near, [120, 116, 120], 0.32)); x.fillRect(a, y, b, h);
      x.fillStyle = css(mix(c.near, [255, 210, 31], 0.6)); x.fillRect(a, y + h * 0.035, b, 5);
      for (const k of [-0.95, -0.42, 0.42, 0.95]) {
        const px = signX + k * w, top = h * 0.4;
        x.fillStyle = css(mix(c.near, [0, 0, 0], 0.25)); x.fillRect(px - 3, top, 6, y - top); x.fillRect(px - 20, top - 5, 40, 6);
        if (night > 0.03) { glow(px, top + 4, h * 0.34, LIT, 0.55 * night); x.save(); x.translate(px, y + h * 0.04); x.scale(1, 0.12); glow(0, 0, w * 0.17, LIT, 0.5 * night); x.restore(); }
      }
    }
  }
  return { resize, render };
}
