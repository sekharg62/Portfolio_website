/** Sleeve art for each record. The same drawing fills the page and moves with the sound.
 *  s = { low, mid, high: 0-1, wave: samples, t: seconds } */
const TAU = Math.PI * 2;
export const ART = {
  // overhead tram wires, plucked by the music
  'Tram 36'(g, w, h, p, s) {
    g.strokeStyle = p.vinyl; g.lineCap = 'round';
    for (let n = 0; n < 9; n++) {
      g.lineWidth = Math.max(1.5, h * 0.012) * (n % 3 ? 0.45 : 1);
      g.beginPath();
      for (let i = 0; i <= 90; i++) {
        const u = i / 90, sag = Math.sin(u * Math.PI) * h * 0.05;
        const v = s.wave ? (s.wave[(i * 9 + n * 60) % s.wave.length] - 128) / 128 : 0;
        g.lineTo(u * w, h * (0.02 + n * 0.115) + u * h * (n - 4) * 0.035 + sag + v * Math.sin(u * Math.PI) * h * 0.09);
      }
      g.stroke();
    }
  },
  // slanting rain, longer and faster when the plucks ring
  'Tin Roof'(g, w, h, p, s) {
    g.strokeStyle = p.ink; g.globalAlpha *= 0.55; g.lineCap = 'round'; g.lineWidth = Math.max(1.5, h * 0.005);
    const len = h * (0.05 + s.mid * 0.12);
    g.beginPath();
    for (let i = 0; i < 90; i++) {
      const a = (i * 0.61803) % 1, k = 0.5 + ((i * 7) % 10) / 14, y = ((((i * 0.377) % 1) + s.t * 0.5 * k) % 1.2) * h * 1.1 - h * 0.1, x = a * w * 1.15 - y * 0.18;
      g.moveTo(x, y); g.lineTo(x - len * k * 0.18, y + len * k);
    }
    g.stroke();
  },
  // drum sunburst
  Dhaki(g, w, h, p, s) {
    const cx = w * 0.62, cy = h * 0.46, r = Math.hypot(w, h), n = 18, open = 0.3 + s.low * 0.5;
    g.fillStyle = p.vinyl; g.globalAlpha *= 0.42;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + s.t * 0.06, d = (TAU / n) * open; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - d / 2) * r, cy + Math.sin(a - d / 2) * r); g.lineTo(cx + Math.cos(a + d / 2) * r, cy + Math.sin(a + d / 2) * r); g.fill(); }
  },
  // windows across the street, lighting up with the notes
  '3 AM'(g, w, h, p, s) {
    const size = h / 7, cols = Math.ceil(w / size) + 1, base = g.globalAlpha;
    for (let y = 0; y < 7; y++) for (let x = 0; x < cols; x++) {
      const id = (x * 7 + y * 13) % 11, on = s.bins ? s.bins[(id * 3 + 2) % s.bins.length] / 255 : 0;
      g.fillStyle = id % 4 === 0 || on > 0.62 ? p.vinyl : p.ink; g.globalAlpha = base * (id % 4 === 0 ? 0.35 + on * 0.65 : on > 0.62 ? on * 0.8 : 0.2);
      g.fillRect(x * size + size * 0.2, y * size + size * 0.16, size * 0.6, size * 0.68);
    }
    g.globalAlpha = base;
  },
};
