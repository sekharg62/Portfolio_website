import { SONGS, press } from './songs.js';
import { ART } from './art.js';
import workletCode from './turntable.worklet.js?raw';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SR = 44100, TURN = 0.5556, TAU = Math.PI * 2; // 33⅓ turns a minute
const canvas = $('#view'), g = canvas.getContext('2d');
const mod = (a, n) => ((a % n) + n) % n;

let song = SONGS[0], rec = null, groove = null;
let pos = 0, rate = 0, stamp = 0;       // where the needle is in the song, in samples
let rot = 0, down = false, power = true; // the platter
let audio = null, node = null, ears = null;
let geo = null, held = null, armR = 1.13, armTo = 1.13, slide = 0, lastT = 0, artT = 0;

/* ---------- sound ---------- */
async function wake() {
  if (!audio) {
    const ac = new AudioContext({ sampleRate: SR });
    audio = (async () => {
      const url = URL.createObjectURL(new Blob([workletCode], { type: 'text/javascript' }));
      await ac.audioWorklet.addModule(url);
      node = new AudioWorkletNode(ac, 'turntable', { numberOfInputs: 0, outputChannelCount: [1] });
      ears = ac.createAnalyser(); ears.fftSize = 2048; ears.smoothingTimeConstant = 0.72;
      node.connect(ears).connect(ac.destination);
      node.port.onmessage = (e) => { if (!down) { rate = e.data[1]; return; } [pos, rate] = e.data; stamp = performance.now(); };
      return ac;
    })();
  }
  const ac = await audio; ac.resume(); return ac;
}
const tell = (m) => node?.port.postMessage(m);
const motor = () => tell({ goal: power && down ? 1 : 0, slew: power ? (down ? 0.00016 : 0.00005) : 0.000032 });

const R0 = 0.955, R1 = 0.4;
const radiusAt = (p) => R0 + (R1 - R0) * (p / rec.data.length);
const posAt = (r) => ((r - R0) / (R1 - R0)) * rec.data.length;
const grooveAngle = (p) => -TAU * TURN * (p / SR);

async function drop(at) {
  const want = song;
  try { await wake(); } catch { $('#note').textContent = 'This browser cannot play the record. Try a newer one.'; return; }
  await press(want); if (want !== song || !rec) return;
  // the groove under the needle depends on how the record is turned, so take the nearest one
  const oneTurn = SR / TURN, phi = contact(radiusAt(at));
  let p = at + (mod((rot - phi) / TAU, 1) - mod(at / oneTurn, 1)) * oneTurn;
  while (p < 0) p += oneTurn;
  pos = Math.min(p, rec.data.length - SR); stamp = performance.now(); down = true; armTo = armR = radiusAt(pos);
  tell({ data: rec.data, pos, down: 1, held: false }); motor(); label();
}
function lift(rest = true) { down = false; tell({ down: 0, held: false }); motor(); if (rest) armTo = 1.13; label(); }
function label() { $('#needle').textContent = down ? 'Lift the needle' : 'Drop the needle'; }

/* ---------- choosing a record ---------- */
async function choose(next, first) {
  const wasDown = down; if (wasDown) lift();
  song = next; rec = null;
  const s = document.documentElement.style;
  for (const k of ['ground', 'vinyl', 'ink']) s.setProperty(`--${k}`, song.pal[k]);
  dim();
  $('#title').setAttribute('aria-label', song.id);
  $('#title').innerHTML = [...song.id.toUpperCase()].map((c) => `<span aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  letters = [...$('#title').children]; fit();
  $('#buy').textContent = `Buy ${song.id} on vinyl, ₹${song.price.toLocaleString('en-IN')}`;
  $('#needle').disabled = true; slide = calm ? 0 : 1; groove = null;
  const r = await press(next); if (song !== next) return;
  rec = r; cutGroove(); $('#needle').disabled = false;
  if (wasDown) drop(0);
  if (first) for (const o of SONGS) await press(o); // get the others ready quietly
}
let letters = [];
function fit() { // long names get smaller letters
  const t = $('#title'); t.style.fontSize = '';
  const wide = letters.reduce((a, l) => a + l.offsetWidth, 0), room = t.parentElement.clientWidth;
  if (wide > room) t.style.fontSize = `${(parseFloat(getComputedStyle(t).fontSize) * room) / wide * 0.985}px`;
}

$('#crate div').append(...SONGS.map((o, i) => {
  const l = document.createElement('label');
  l.innerHTML = `<input type="radio" name="record" ${i ? '' : 'checked'}><canvas width="160" height="160"></canvas><span>${o.id}</span>`;
  const c = l.children[1].getContext('2d'); c.fillStyle = o.pal.ground; c.fillRect(0, 0, 160, 160);
  ART[o.id](c, 160, 160, o.pal, { low: 0.4, mid: 0.5, high: 0.3, t: 3 });
  l.firstChild.addEventListener('change', () => choose(o));
  return l;
}));

/* ---------- the record: its groove is the song's own wave, one turn after another ---------- */
function cutGroove() {
  if (!rec || !geo) return;
  const R = Math.round(geo.R * geo.dpr), c = document.createElement('canvas'), k = c.getContext('2d'), d = rec.data;
  c.width = c.height = R * 2; k.translate(R, R);
  k.fillStyle = song.pal.vinyl; k.beginPath(); k.arc(0, 0, R, 0, TAU); k.fill();
  k.strokeStyle = song.pal.ink; k.globalAlpha = 0.62; k.lineWidth = Math.max(0.8, R / 420); k.lineJoin = 'round';
  const per = 1300, turns = (d.length / SR) * TURN, gap = ((R0 - R1) * R) / turns, N = Math.floor(turns * per), win = Math.floor(d.length / N);
  k.beginPath();
  for (let i = 0; i < N; i++) {
    const at = i * win; let m = 0; for (let j = 0; j < win; j += 6) m = Math.max(m, Math.abs(d[at + j]));
    const r = radiusAt(at) * R + (i % 2 ? 1 : -1) * m * gap * 0.62, a = grooveAngle(at);
    k.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  k.stroke(); k.globalAlpha = 1;
  // paper label
  const L = R * 0.33;
  k.fillStyle = song.pal.ground; k.beginPath(); k.arc(0, 0, L, 0, TAU); k.fill();
  k.fillStyle = song.pal.ink; k.textAlign = 'center';
  k.font = `400 ${L * 0.27}px 'Dela Gothic One'`; k.fillText(song.id, 0, -L * 0.34);
  k.font = `600 ${L * 0.125}px 'Schibsted Grotesk'`; k.fillText('Loadshedding Records', 0, L * 0.36); k.fillText('Side A, 33⅓', 0, L * 0.54);
  k.beginPath(); k.arc(0, 0, R * 0.018, 0, TAU); k.fill();
  groove = c;
}

/* ---------- arm geometry ---------- */
function measure() {
  fit();
  const w = canvas.clientWidth, h = canvas.clientHeight, box = canvas.getBoundingClientRect(), d = $('#deck').getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio, 2), W = Math.min(d.width, d.height * 1.12), R = W * 0.435;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const x = d.left - box.left + (d.width - W) / 2 + R, y = d.top - box.top + d.height / 2;
  const P = { x: x + R * 1.13, y: y - R * 0.73 }, D = Math.hypot(P.x - x, P.y - y);
  geo = { w, h, dpr, R, x, y, P, D, L: D * 1.02, base: Math.atan2(y - P.y, x - P.x) };
  cutGroove();
}
const armAngle = (r) => geo.base - Math.acos(Math.min(1, (geo.D ** 2 + geo.L ** 2 - (r * geo.R) ** 2) / (2 * geo.D * geo.L)));
const tip = (r) => { const a = armAngle(r); return { x: geo.P.x + Math.cos(a) * geo.L, y: geo.P.y + Math.sin(a) * geo.L, a }; };
const contact = (r) => { const t = tip(r); return Math.atan2(t.y - geo.y, t.x - geo.x); };

/* ---------- hands ---------- */
const local = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
function over(q) {
  const t = tip(armR), P = geo.P, k = Math.max(0, Math.min(1, ((q.x - P.x) * (t.x - P.x) + (q.y - P.y) * (t.y - P.y)) / geo.L ** 2));
  if (k > 0.35 && Math.hypot(q.x - P.x - (t.x - P.x) * k, q.y - P.y - (t.y - P.y) * k) < 26) return 'arm';
  return Math.hypot(q.x - geo.x, q.y - geo.y) < geo.R ? 'record' : null;
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !rec) return;
  const q = local(e), what = over(q); if (!what) return;
  wake().catch(() => {});
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('held');
  if (what === 'arm') { const a = Math.atan2(q.y - geo.P.y, q.x - geo.P.x); held = { what, off: a - armAngle(armR) }; if (down) lift(false); armTo = armR; }
  else { held = { what, a: Math.atan2(q.y - geo.y, q.x - geo.x), target: pos }; if (down) tell({ held: true, target: pos }); }
});
canvas.addEventListener('pointermove', (e) => {
  const q = local(e);
  if (!held) { canvas.classList.toggle('can', !!over(q)); return; }
  if (held.what === 'arm') {
    const A = geo.base - (Math.atan2(q.y - geo.P.y, q.x - geo.P.x) - held.off);
    const r = Math.sqrt(geo.D ** 2 + geo.L ** 2 - 2 * geo.D * geo.L * Math.cos(Math.max(0, A))) / geo.R;
    armR = armTo = Math.max(R1, Math.min(1.2, r));
  } else {
    const a = Math.atan2(q.y - geo.y, q.x - geo.x), da = mod(a - held.a + Math.PI, TAU) - Math.PI; held.a = a;
    if (down) { held.target = Math.max(0, Math.min(rec.data.length - 2, held.target + (da / TAU / TURN) * SR)); tell({ target: held.target }); }
    else rot += da;
  }
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => {
  if (!held) return;
  const h = held; held = null; canvas.classList.remove('held');
  if (h.what === 'arm') { if (armR < 0.985) drop(Math.max(0, posAt(Math.min(armR, R0)))); else armTo = 1.13; }
  else if (down) { tell({ held: false }); motor(); }
});
// fingers scratch instead of scrolling when they start on the record or arm
canvas.addEventListener('touchstart', (e) => { const b = canvas.getBoundingClientRect(), t = e.touches[0]; if (rec && over({ x: t.clientX - b.left, y: t.clientY - b.top })) e.preventDefault(); }, { passive: false });

$('#needle').addEventListener('click', () => (down ? lift() : drop(0)));
function dim() {
  const s = document.body.style;
  s.setProperty('--ground', power ? song.pal.ground : '#0f0c14'); s.setProperty('--ink', power ? song.pal.ink : song.pal.ground);
}
$('#power').addEventListener('click', (e) => {
  power = !power; e.currentTarget.setAttribute('aria-pressed', !power);
  e.currentTarget.textContent = power ? 'Cut the power' : 'Bring power back';
  dim(); motor();
});
$('#buy').addEventListener('click', () => { $('#note').textContent = 'This is a design demo, so there is nothing to buy. Want a site like this? Message Sekhar from the portfolio.'; });
addEventListener('keydown', (e) => {
  if (!down || e.target.matches('input') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  drop(Math.max(0, pos + (e.key === 'ArrowRight' ? 5 : -5) * SR));
});

/* ---------- drawing ---------- */
const bins = new Uint8Array(1024), wave = new Uint8Array(2048), size = [];
const level = (from, to) => { const a = Math.floor(from / 21.5), b = Math.max(a + 1, Math.floor(to / 21.5)); let s = 0; for (let i = a; i < b; i++) s += bins[i]; return s / (b - a) / 255; };
let lamp = 1;
function frame(now) {
  const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
  const { w, h, dpr, R, x, y, P } = geo;
  if (ears) { ears.getByteFrequencyData(bins); ears.getByteTimeDomainData(wave); }
  const s = { low: level(40, 160), mid: level(300, 2000), high: level(4000, 10000), wave: ears ? wave : null, bins: ears ? bins.subarray(4, 90) : null, t: 0 };
  if (calm) Object.assign(s, { low: 0.4, mid: 0.4, high: 0.3, wave: null, bins: null });
  else artT += dt * rate; // the picture runs at the speed of the platter
  s.t = 3 + artT;

  let p = pos;
  if (down && rec) {
    p = Math.max(0, pos + rate * SR * Math.min((now - stamp) / 1000, 0.06));
    armR = armTo = radiusAt(p); rot = contact(armR) - grooveAngle(p);
    if (p > rec.data.length - SR * 0.3 && !held) lift();
  } else { rot += rate * TAU * TURN * dt; if (held?.what !== 'arm') armR += (armTo - armR) * (1 - Math.exp(-dt * 9)); }
  if (rec) slide += (0 - slide) * (1 - Math.exp(-dt * 8));
  lamp += ((power ? 1 : 0.16) - lamp) * (1 - Math.exp(-dt * 5));

  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.save(); g.globalAlpha = lamp; ART[song.id](g, w, h, song.pal, s); g.restore();

  // record
  const cx = x + slide * (w - x + R);
  g.globalAlpha = 0.25; g.fillStyle = song.pal.ink; g.beginPath(); g.arc(cx + R * 0.02, y + R * 0.035, R, 0, TAU); g.fill();
  g.globalAlpha = 1;
  if (groove) {
    g.save(); g.translate(cx, y); g.rotate(rot); g.drawImage(groove, -R, -R, R * 2, R * 2); g.restore();
    // light catching the grooves stays still while the record turns
    const shine = g.createConicGradient(-0.9, cx, y);
    for (const o of [0, 0.5]) { shine.addColorStop(o, 'rgba(255,255,255,0)'); shine.addColorStop(o + 0.06, 'rgba(255,255,255,.4)'); shine.addColorStop(o + 0.12, 'rgba(255,255,255,0)'); }
    g.fillStyle = shine; g.beginPath(); g.arc(cx, y, R * 0.97, 0, TAU); g.arc(cx, y, R * 0.34, 0, TAU, true); g.fill();
    if (lamp < 0.99) { g.globalAlpha = (1 - lamp) * 0.72; g.fillStyle = '#0f0c14'; g.beginPath(); g.arc(cx, y, R + 1, 0, TAU); g.fill(); g.globalAlpha = 1; }
  }

  // arm
  const up = down ? 0 : R * 0.035, a = armAngle(armR), L = geo.L, metal = power ? '#fffaf0' : '#8d8798', ink = power ? song.pal.ink : '#000';
  const arm = (ox, oy, fill, edge) => {
    g.save(); g.translate(P.x + ox, P.y + oy); g.rotate(a); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [c, e] of edge ? [[edge, 4], [fill, 0]] : [[fill, 4]]) {
      g.strokeStyle = g.fillStyle = c;
      g.lineWidth = R * 0.03 + e; g.beginPath(); g.moveTo(-R * 0.2, 0); g.lineTo(L * 0.9, 0); g.stroke();
      g.lineWidth = R * 0.085 + e; g.beginPath(); g.moveTo(-R * 0.23, 0); g.lineTo(-R * 0.14, 0); g.stroke();
      g.lineWidth = R * 0.06 + e; g.beginPath(); g.moveTo(L * 0.91, 0); g.lineTo(L * 0.985, 0); g.stroke();
    }
    g.restore();
  };
  g.fillStyle = ink; g.beginPath(); g.arc(P.x, P.y, R * 0.12, 0, TAU); g.fill();
  g.globalAlpha = 0.28; arm(up * 0.7 + 3, up + 5, song.pal.ink); g.globalAlpha = 1;
  arm(0, -up * 0.4, metal, ink);
  g.fillStyle = ink; g.beginPath(); g.arc(P.x, P.y, R * 0.045, 0, TAU); g.fill();

  // the title is the equaliser: low notes on the left, high on the right
  if (!calm) letters.forEach((el, i) => {
    const f = 55 * 2 ** ((i / letters.length) * 6.4), v = ears ? level(f, f * 1.9) : 0;
    size[i] = (size[i] ?? 0) + (v - (size[i] ?? 0)) * (v > (size[i] ?? 0) ? 0.55 : 0.16);
    el.style.transform = `scaleY(${(1 + size[i] ** 2 * 1.25).toFixed(3)})`;
  });
  requestAnimationFrame(frame);
}

measure();
new ResizeObserver(measure).observe(document.body);
choose(song, true);
document.fonts.ready.then(measure);
requestAnimationFrame(frame);
