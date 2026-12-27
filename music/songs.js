/** Four short tunes, written as code and rendered once to sound. Nothing is sampled or copied. */
const SR = 44100, LEAD = 0.5, TAIL = 2.2;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function band(ac, seed) {
  const out = ac.createGain(), comp = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.006;
  out.connect(comp).connect(ac.destination); room.connect(wet).connect(out); wet.gain.value = 0.5;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hiss = ac.createBuffer(1, SR * 2, SR), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = rnd() * 2 - 1;
  const ir = ac.createBuffer(1, SR * 1.6, SR), r = ir.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = (rnd() * 2 - 1) * (1 - i / r.length) ** 3;
  room.buffer = ir;

  const env = (t, a, d, g, send = 0) => {
    const e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setTargetAtTime(0, t + a, d); e.connect(out);
    if (send) { const w = ac.createGain(); w.gain.value = send; e.connect(w).connect(room); }
    return e;
  };
  const osc = (type, f, t, end) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); o.stop(end); return o; };
  const filter = (type, f, q = 0.7) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };

  const api = {
    rnd,
    noise(t, len, type, f, g, q = 0.8, send = 0) { const n = ac.createBufferSource(); n.buffer = hiss; n.start(t, rnd()); n.stop(t + len * 6 + 0.02); n.connect(filter(type, f, q)).connect(env(t, 0.001, len, g, send)); },
    drum(t, from, to, len, g) { const o = osc('sine', from, t, t + len * 7); o.frequency.exponentialRampToValueAtTime(to, t + 0.07); o.connect(env(t, 0.002, len, g)); },
    kick(t, g = 0.9) { api.drum(t, 150, 48, 0.11, g); api.noise(t, 0.004, 'lowpass', 3000, g * 0.3); },
    snare(t, g = 0.4) { api.noise(t, 0.055, 'bandpass', 1900, g, 0.6, 0.25); api.drum(t, 240, 180, 0.04, g * 0.7); },
    hat(t, g = 0.12, len = 0.018) { api.noise(t, len, 'highpass', 7500, g); },
    bass(t, m, d, g = 0.5, cut = 600) { const f = filter('lowpass', cut, 2), o = osc('sawtooth', hz(m), t, t + d + 0.5), b = osc('sine', hz(m), t, t + d + 0.5); f.frequency.setTargetAtTime(cut * 0.45, t, 0.12); o.connect(f); f.connect(env(t, 0.008, d * 0.55, g * 0.45)); b.connect(env(t, 0.008, d * 0.6, g)); },
    // electric piano: one sine bending another
    keys(t, m, d, g = 0.14, bright = 1.6) { const f = hz(m), c = osc('sine', f, t, t + d * 4), o = osc('sine', f * 2, t, t + d * 4), i = ac.createGain(); i.gain.setValueAtTime(f * bright, t); i.gain.setTargetAtTime(f * 0.15, t, 0.25); o.connect(i).connect(c.frequency); c.connect(env(t, 0.005, d * 0.6, g, 0.35)); },
    pluck(t, m, g = 0.2, len = 0.22, send = 0.4) { const f = filter('lowpass', hz(m) * 6), o = osc('triangle', hz(m), t, t + len * 7), p = osc('sawtooth', hz(m) * 1.003, t, t + len * 7), k = ac.createGain(); k.gain.value = 0.25; f.frequency.setTargetAtTime(hz(m) * 1.3, t, 0.07); o.connect(f); p.connect(k).connect(f); f.connect(env(t, 0.003, len, g, send)); },
    pad(t, notes, d, g = 0.05, cut = 1100) { for (const m of notes) for (const k of [0.996, 1.004]) { const f = filter('lowpass', cut), o = osc('sawtooth', hz(m) * k, t, t + d + 2.5), e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.5); e.gain.setValueAtTime(g, t + d - 0.2); e.gain.linearRampToValueAtTime(0, t + d + 0.5); o.connect(f).connect(e).connect(out); } },
    // reed pipe with a slow wobble, for the festival tune
    reed(t, m, d, g = 0.1) { const o = osc('sawtooth', hz(m), t, t + d + 0.3), v = osc('sine', 5.6, t, t + d + 0.3), a = ac.createGain(), e = ac.createGain(), f = filter('bandpass', 1500, 0.9); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(hz(m) * 0.012, t + 0.25); v.connect(a).connect(o.frequency); o.frequency.setValueAtTime(hz(m) * 0.95, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.05); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * 2, t + 0.03); e.gain.setValueAtTime(g * 2, t + d * 0.8); e.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(e).connect(out); const w = ac.createGain(); w.gain.value = 0.4; e.connect(w).connect(room); },
    bell(t, f, g = 0.12, len = 0.35) { [1, 1.51, 2.07, 2.63, 3.9].forEach((k, i) => osc('sine', f * k, t, t + len * 7).connect(env(t, 0.001, len / (1 + i * 0.5), g / (1 + i * 0.7), 0.4))); },
    rain(t0, t1, g) { const n = ac.createBufferSource(), e = ac.createGain(); n.buffer = hiss; n.loop = true; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(g, t0 + 2.5); e.gain.setValueAtTime(g, t1 - 2); e.gain.linearRampToValueAtTime(0, t1); n.connect(filter('bandpass', 5200, 0.4)).connect(e).connect(out); n.start(t0); n.stop(t1); },
  };
  return api;
}

const part = (bar, ...ranges) => ranges.some(([a, b]) => bar >= a && bar < b);

export const SONGS = [
  {
    id: 'Tram 36', bpm: 108, bars: 24, price: 1499, seed: 36, pal: { ground: '#f2542d', vinyl: '#ffd23f', ink: '#2a0a12' },
    play(b, t, bar, s) { // s = one sixteenth
      const root = [45, 41, 48, 43][bar % 4], full = part(bar, [4, 12], [16, 23]);
      if (full || bar < 4) for (const i of [0, 4, 8, 12]) b.kick(t + i * s, 0.8);
      if (full) for (const i of [4, 12]) b.snare(t + i * s);
      for (const [i, g] of [[0, 1], [1, 0.5], [4, 0.8], [5, 0.4], [8, 1], [9, 0.5], [12, 0.8], [13, 0.4]]) b.noise(t + i * s, 0.014, 'bandpass', 3200, 0.3 * g, 3); // wheels on rail joints
      if (full) for (let i = 2; i < 16; i += 4) b.hat(t + i * s, 0.14, 0.03);
      if (bar < 23) for (const [i, m, d] of [[0, 0, 2], [3, 0, 1], [6, 12, 1], [8, 0, 2], [11, 7, 1], [14, 10, 1]]) b.bass(t + i * s, root + m - 12 + (root < 43 ? 12 : 0), d * s, 0.42);
      if (bar > 1) for (const i of [3, 6, 11]) for (const m of [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]][bar % 4]) b.keys(t + i * s, m, 0.18, 0.09, 2.2);
      if (bar % 8 === 0) { b.bell(t, 1180, 0.2); b.bell(t + 2 * s, 1180, 0.2); }
      if (part(bar, [8, 12], [16, 23])) [[0, 76], [3, 74], [6, 72], [8, 69], [10, 72], [14, 74]].forEach(([i, m], n) => (bar % 2 && n > 3 ? b.pluck(t + i * s, m - 5 + (n === 5 ? 2 : 0), 0.2) : b.pluck(t + i * s, m, 0.2)));
    },
  },
  {
    id: 'Tin Roof', bpm: 84, bars: 18, price: 1299, seed: 84, pal: { ground: '#67b3dc', vinyl: '#d9f26b', ink: '#0a2036' },
    under(b, end) { b.rain(0.2, end - 0.2, 0.11); },
    play(b, t, bar, s) {
      const ch = [[50, 57, 61, 66, 69], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 55, 61, 64]][bar % 4], full = part(bar, [4, 10], [12, 17]);
      [0, 2, 4, 3, 1, 3, 4, 2].forEach((n, i) => b.pluck(t + i * 2 * s, ch[n] + 12 * (i === 4 ? 1 : 0), 0.2 - (i % 2) * 0.05, 0.4));
      if (part(bar, [2, 18])) b.pad(t, ch.slice(1, 4), 16 * s, 0.022, 900);
      if (full) { b.kick(t, 0.65); b.kick(t + 7 * s, 0.4); b.kick(t + 10 * s, 0.5); b.snare(t + 4 * s, 0.2); b.snare(t + 12 * s, 0.24); for (let i = 0; i < 16; i += 2) b.hat(t + i * s, i % 4 ? 0.08 : 0.05); }
      if (full) { b.bass(t, ch[0] - 12, 6 * s, 0.4, 300); b.bass(t + 10 * s, ch[0] - 12, 4 * s, 0.32, 300); }
      for (let i = 0; i < 5; i++) b.bell(t + b.rnd() * 16 * s, 1500 + b.rnd() * 1800, 0.018, 0.05); // drops on tin
      if (part(bar, [6, 10], [12, 17])) [[[0, 78], [6, 76], [8, 74]], [[2, 73], [6, 74], [12, 69]], [[0, 71], [6, 74], [8, 78]], [[0, 76], [8, 73]]][bar % 4].forEach(([i, m]) => b.keys(t + i * s, m, 0.7, 0.15, 1.1));
    },
  },
  {
    id: 'Dhaki', bpm: 122, bars: 28, price: 1499, seed: 122, pal: { ground: '#ff9fc6', vinyl: '#ff4b33', ink: '#2e0522' },
    play(b, t, bar, s) {
      const loud = part(bar, [4, 14], [18, 27]);
      const dhak = bar % 4 === 3 ? 'D.dDd.ddDdddDddd' : 'D..dD.d.D.dDd.dd';
      if (!part(bar, [14, 16])) [...dhak].forEach((c, i) => {
        if (c === 'D') { b.drum(t + i * s, 130, 72, 0.12, loud ? 0.75 : 0.5); b.noise(t + i * s, 0.012, 'bandpass', 900, 0.25); }
        if (c === 'd') { b.drum(t + i * s, 300, 210, 0.035, 0.28); b.noise(t + i * s, 0.014, 'bandpass', 2400, 0.32); }
      });
      if (part(bar, [2, 28])) for (const i of [0, 3, 6, 8, 11, 14]) b.bell(t + i * s, 930, loud ? 0.07 : 0.045, 0.07);
      if (loud) { for (const i of [0, 4, 8, 12]) b.kick(t + i * s, 0.6); for (let i = 2; i < 16; i += 4) b.hat(t + i * s, 0.13, 0.03); }
      const root = [48, 48, 45, 43][bar % 4];
      if (loud) for (const i of [0, 3, 6, 10, 12]) b.bass(t + i * s, root - 12, s * 1.6, 0.34, 700);
      const tune = [[[0, 72, 3], [3, 74, 3], [6, 76, 2], [8, 79, 5], [14, 76, 2]], [[0, 74, 3], [3, 76, 3], [6, 74, 2], [8, 72, 7]], [[0, 69, 3], [3, 72, 3], [6, 74, 2], [8, 76, 5], [14, 74, 2]], [[0, 74, 3], [3, 72, 3], [6, 69, 2], [8, 67, 7]]][bar % 4];
      if (part(bar, [6, 16], [18, 27])) for (const [i, m, d] of tune) b.reed(t + i * s, m, d * s * 0.95, 0.12);
      if (part(bar, [20, 27])) for (const [i, m] of tune) b.pluck(t + i * s, m - 12, 0.16, 0.15);
    },
  },
  {
    id: '3 AM', bpm: 76, bars: 16, price: 1299, seed: 3, pal: { ground: '#9c8af0', vinyl: '#ffba80', ink: '#150a38' },
    play(b, t, bar, s) {
      const sw = (i) => t + i * s + (i % 4 === 2 ? s * 0.55 : 0); // lazy swing
      const ch = [[53, 57, 60, 64], [53, 57, 59, 64], [52, 55, 59, 62], [55, 58, 61, 64]][bar % 4], root = [38, 43, 36, 45][bar % 4], next = [43, 36, 45, 38][bar % 4];
      ch.forEach((m, n) => { b.keys(sw(0) + n * 0.018, m, 1.1, 0.11, 1.2); b.keys(sw(6) + n * 0.012, m, 0.4, 0.07, 1.2); });
      if (part(bar, [2, 16])) [root, root + 7, root + 12, next + (next < root ? 1 : -1)].forEach((m, n) => b.bass(sw(n * 4), m, 3 * s, 0.42, 320));
      if (part(bar, [2, 8], [10, 15])) { b.kick(sw(0), 0.55); b.kick(sw(10), 0.4); b.snare(sw(4), 0.2); b.snare(sw(12), 0.22); for (const i of [0, 4, 6, 8, 12, 14]) b.hat(sw(i), 0.08, 0.035); }
      const solo = [[[2, 69], [4, 72], [6, 76], [10, 74]], [[0, 71], [6, 69], [8, 67]], [[2, 67], [4, 71], [6, 74], [8, 76], [14, 72]], [[0, 73], [6, 76], [10, 69]]][bar % 4];
      if (part(bar, [4, 8], [10, 15])) for (const [i, m] of solo) b.pluck(sw(i), m, 0.21, 0.32, 0.6);
    },
  },
];

/** Renders a song and returns { data, secs }. Rendered once, then kept. */
export function press(song) {
  return (song.pressed ??= (async () => {
    const s = 60 / song.bpm / 4, secs = LEAD + song.bars * 16 * s + TAIL;
    const data = new Float32Array(Math.ceil(secs * SR));
    // a few bars at a time, side by side, each with room for its last notes to ring out
    const record = async (from, len, fill, seed) => {
      const ac = new OfflineAudioContext(1, Math.ceil(len * SR), SR); fill(band(ac, seed));
      const part = (await ac.startRendering()).getChannelData(0), at = Math.round(from * SR);
      for (let i = 0; i < part.length && at + i < data.length; i++) data[at + i] += part[i];
    };
    const jobs = song.under ? [record(0, secs, (b) => song.under(b, secs), song.seed)] : [];
    for (let bar = 0; bar < song.bars; bar += 2) {
      jobs.push(record(LEAD + bar * 16 * s, 32 * s + 3, (b) => { for (let n = bar; n < Math.min(bar + 2, song.bars); n++) song.play(b, (n - bar) * 16 * s, n, s); }, song.seed + bar * 97));
    }
    await Promise.all(jobs);
    let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
    const k = 0.86 / peak;
    let seed = song.seed + 1, pop = 0;
    for (let i = 0; i < data.length; i++) { // dust in the groove
      seed = (seed * 16807) % 2147483647; const r = seed / 2147483647;
      if (r < 0.00016) pop = (r / 0.00016 - 0.5) * 0.22;
      data[i] = data[i] * k + pop + (r - 0.5) * 0.004; pop *= -0.72;
    }
    return { data, secs };
  })());
}
