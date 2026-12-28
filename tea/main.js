import { LONGEST, SPEED, TEAS } from './teas.js';
import { createLiquid } from './liquid.js';

const $ = (s) => document.querySelector(s), canvas = $('#view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FULL = 0.84;
let liquid = null; try { liquid = createLiquid(canvas); } catch (e) { console.warn(e); $('#how').textContent = 'This device cannot show the moving tea, but you can still read about each one.'; }

let tea = TEAS[0], stage = 'dry', t = 0, last = 0, secs = 0, still = 0; // stage: dry, pouring, steeping, done
const seen3 = [0, 0, 0]; // what has mixed in so far, for the light on the table
const cup = { level: 0, tea: 0, milk: 0, lemon: 0, steam: 0, wet: 0, fade: 1, lift: 0 };
const jet = { kind: null, left: 0, power: 0, fall: 2.6, x: 0.5 }, hand = { x: 0, y: 0, vx: 0, vy: 0, on: false }, speeds = [];

/* ---------- leaves ---------- */
function pile() { if (!liquid) return; const { leaves, N, how } = liquid; for (let i = 0; i < N; i++) { const r = (how[i * 3 + 2] + how[((i + 7) % N) * 3 + 2]) / 2; leaves[i * 4] = 0.12 + r * 0.76; leaves[i * 4 + 1] = 0.012 + how[i * 3 + 1] * 0.07 * (1 - (r * 2 - 1) ** 2); leaves[i * 4 + 2] = (how[i * 3] - 0.5) * 1.4; leaves[i * 4 + 3] = how[i * 3 + 1] * 6; speeds[i] = [0, 0]; } }
function drift(dt) {
  const { leaves, N, how } = liquid; if (cup.level < 0.01) return;
  for (let i = 0; i < N; i++) {
    const k = i * 4, v = speeds[i], x = leaves[k], y = leaves[k + 1], a = how[i * 3], b = how[i * 3 + 1], under = cup.level - 0.015;
    // each leaf floats until it is soaked, then sinks, some sooner than others
    const buoy = stage === 'pouring' ? 0.5 : cup.wet > 0.25 + a * 0.6 ? -0.03 - b * 0.035 : 0.11; const roll = 0.045 * (0.4 + cup.steam);
    const c = how[i * 3 + 2]; let wx = Math.sin(x * Math.PI) * Math.cos(y * 7 + t * 0.35 + b * 3) * roll + Math.sin(t * (0.5 + a) + i * 2.4) * 0.03, wy = Math.cos(x * 6.3 + a * 5) * Math.sin(y * 5 + t * 0.2) * roll + Math.cos(t * (0.4 + b) + i) * 0.02 + buoy;
    if (jet.power > 0.05) { const d = x - jet.x; const h = y / Math.max(0.1, cup.level); wx += (Math.sign(d || 1) * Math.cos(h * Math.PI) * 0.45 + Math.sin(t * (3 + c * 5) + i * 1.3) * 0.6) * jet.power; wy += (Math.exp(-d * d * 60) * -1.3 + 0.3 * Math.min(1, Math.abs(d) * 4) * (1 - h) + 0.45 * Math.sin(t * (3 + a * 4) + i * 1.7) - 0.35) * jet.power; }
    if (hand.on) { const dx = x - hand.x, dy = (y - hand.y) * liquid.TALL, f = Math.exp(-(dx * dx + dy * dy) / 0.025); wx += hand.vx * f * 0.8; wy += hand.vy * f * 0.8; }
    const g = 1 - Math.exp(-dt * 4); v[0] += (wx - v[0]) * g; v[1] += (wy - v[1]) * g; leaves[k] = clamp(x + v[0] * dt, 0.04 + c * 0.05, 0.96 - c * 0.05); leaves[k + 1] = clamp(y + v[1] * dt + cup.lift * dt * 0.9, 0.012 + b * 0.035, cup.lift ? 1.2 : Math.max(0.012 + b * 0.035, under)); leaves[k + 2] += (v[0] * 5 + (a - 0.5) * 0.25 * roll * 10) * dt; leaves[k + 3] += (Math.abs(v[0]) + Math.abs(v[1])) * 6 * dt;
  }
}

/* ---------- pouring ---------- */
function pour(kind, seconds, x) { Object.assign(jet, { kind, left: seconds, x, fall: 2.6 }); wake(); }
function start() { stage = 'pouring'; pour('water', 3.4, 0.6); talk('Water just off the boil.'); buttons(); }
function finish() { stage = 'done'; const m = secs / 60, [a, b] = tea.ready; talk(m < a ? `${stamp()}. Light. ${tea.name} likes ${a} to ${b} minutes.` : m <= b ? `${stamp()}. Just right. ${tea.name} at its best.` : `${stamp()}. ${tea.over}`); buttons(); }
function reset() { Object.assign(cup, { level: 0, tea: 0, milk: 0, lemon: 0, steam: 0, wet: 0, fade: 1, lift: 0 }); Object.assign(jet, { kind: null, left: 0, power: 0 }); seen3.fill(0); secs = 0; stage = 'dry'; liquid?.clear(); pile(); talk('The leaves are dry.'); clock(); buttons(); wake(); }

const talk = (s) => { if ($('#say').textContent !== s) $('#say').textContent = s; };
const stamp = () => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
function clock() { $('#clock').textContent = stamp(); $('#scale').style.setProperty('--at', Math.min(1, secs / 60 / LONGEST)); }
function buttons() {
  const wet = stage === 'steeping' || stage === 'done'; $('#main').textContent = { dry: 'Pour the water', pouring: 'Pouring', steeping: 'Take the leaves out', done: 'Make another' }[stage]; $('#main').disabled = !liquid || stage === 'pouring';
  $('#milk').disabled = !wet || cup.milk > 0.9 || cup.lemon > 0 || jet.left > 0; $('#lemon').disabled = !wet || cup.lemon > 0 || cup.milk > 0 || jet.left > 0;
}
$('#main').addEventListener('click', () => ({ dry: start, steeping: finish, done: reset })[stage]?.());
$('#milk').addEventListener('click', () => { pour('milk', 1.5, 0.42); cup.milk += 0.32; talk('Milk goes in. Drag through it to stir.'); buttons(); });
$('#lemon').addEventListener('click', () => { pour('lemon', 1.1, 0.4); cup.lemon = 0.5; talk(tea.sour ? 'Lemon turns the blue flowers pink.' : 'Lemon goes in. No milk now, it would curdle.'); buttons(); });

TEAS.forEach((o, i) => { const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="tea" ${i ? '' : 'checked'}><i style="--c:${o.c}"></i><b>${o.name}</b><small>${o.note}</small>`; l.firstChild.addEventListener('change', () => choose(o)); $('#teas').append(l); });
function choose(o) { tea = o; const [a, b] = o.ready; $('#scale').style.setProperty('--from', `${(a / LONGEST) * 100}%`); $('#scale').style.setProperty('--wide', `${((b - a) / LONGEST) * 100}%`); $('#buy button').textContent = `Buy ${o.name}, 100 g for ₹${o.price}`; reset(); }
$('#buy').addEventListener('submit', (e) => { e.preventDefault(); $('#note').textContent = 'This is a design demo, so nothing was ordered. Want a shop like this? Message Sekhar from the portfolio.'; });

/* ---------- where the glass stands ---------- */
let size = 500, foot = [0, 0];
function fit() { const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w) return; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); const wide = innerWidth > 860; size = Math.min(h * (wide ? 0.7 : 0.66), w * (wide ? 0.46 : 0.86)) * d; foot = [canvas.width * (wide ? 0.515 : 0.5), canvas.height * (wide ? 0.11 : 0.17)]; wake(); }
const inGlass = (e) => { const r = canvas.getBoundingClientRect(), d = canvas.width / r.width, x = ((e.clientX - r.left) * d - foot[0]) / size, y = ((r.bottom - e.clientY) * d - foot[1]) / size; return [x / (0.63 + 0.12 * y) + 0.5, (y - 0.05) / 0.93]; };
let from = null;
canvas.addEventListener('pointermove', (e) => { const [x, y] = inGlass(e), now = performance.now(); if (from && x > -0.1 && x < 1.1 && y > -0.1 && y < 1.1) { const s = Math.max(8, now - from[2]) / 1000; hand.vx = clamp((x - from[0]) / s, -5, 5); hand.vy = clamp((y - from[1]) / s, -5, 5); hand.x = clamp(x, 0, 1); hand.y = clamp(y, 0, 1); hand.on = true; still = 0; wake(); } from = [x, y, now]; });
canvas.addEventListener('pointerleave', () => { from = null; }); canvas.addEventListener('pointerdown', (e) => { from = [...inGlass(e), performance.now()]; });

/* ---------- every frame ---------- */
let raf = 0, seen = true;
function frame(now) {
  raf = 0; const dt = Math.min(1 / 30, (now - last) / 1000 || 0.016); last = now; t += dt; still += dt;
  if (jet.left > 0) { jet.fall -= dt * 5.5; const landed = jet.fall < cup.level + 0.07; if (landed) { jet.left -= dt; jet.power = Math.min(1, jet.power + dt * 5); if (jet.kind === 'water') cup.level = Math.min(FULL, cup.level + (dt * FULL) / 3.3); } if (jet.left <= 0) { if (jet.kind === 'water') { cup.level = FULL; stage = 'steeping'; talk('Watch the colour. One second here is twelve in the cup.'); } buttons(); } }
  else jet.power *= Math.exp(-dt * 9);
  const wet = stage === 'steeping' || stage === 'pouring';
  if (stage === 'steeping') { secs += dt * SPEED; clock(); const m = secs / 60, [a, b] = tea.ready; if (!jet.kind || jet.kind === 'water') { if (m > b) talk(tea.over); else if (m > a) talk('Ready. Take the leaves out now.'); } if (m >= 12) finish(); }
  if (wet) { cup.wet = Math.min(1, cup.wet + dt / 9); const goal = 1.15 * (1 - Math.exp(-secs / 60 / tea.pace)); cup.tea = Math.max(cup.tea, goal * (cup.level / FULL)); }
  cup.steam += ((cup.level > 0.2 ? 1 : 0) - cup.steam) * (1 - Math.exp(-dt * 0.9));
  if (stage === 'done') { cup.lift = Math.min(1, cup.lift + dt * 1.6); cup.fade = Math.max(0, cup.fade - dt * 0.75); }
  drift(dt); [cup.tea, cup.milk, cup.lemon].forEach((v, i) => { seen3[i] += (v - seen3[i]) * (1 - Math.exp(-dt * (i ? 0.45 : 3))); });
  const jy = cup.level * liquid.TALL, add = jet.power > 0.05 && jet.left > 0 ? { milk: [0, 26, 0], lemon: [0, 0, 16] }[jet.kind] ?? [0, 0, 0] : [0, 0, 0], str = { water: 13, milk: 5, lemon: 4 }[jet.kind] ?? 0;
  const s = { t, level: cup.level, heat: calm ? 0.012 : 0.05, hand: [hand.x, hand.y * liquid.TALL, hand.on ? hand.vx * dt * 7 : 0, hand.on ? hand.vy * dt * 7 : 0], jet: [jet.x, jy, jet.left > 0 ? str * jet.power : 0, jet.kind === 'water' ? 0.05 : 0.034], add, mean: [...seen3, 0], mix: jet.left > 0 ? 0 : 0.055, emit: wet && cup.level > 0.1 ? 0.62 * Math.exp(-secs / 60 / tea.pace) + (stage === 'pouring' ? 0.25 : 0) : 0 };
  if (cup.level > 0.005) liquid.step(dt, s); else { s.level = 0; liquid.step(0.0001, { ...s, emit: 0 }); }
  liquid.show({ ...s, foot, size, steam: cup.steam * (calm ? 0.5 : 1), pour: jet.left > 0 ? Math.max(0.3, jet.power) : jet.power, pourX: (jet.x - 0.5) * 0.7, fall: jet.fall, pourC: jet.kind === 'milk' ? [1, 0.97, 0.9] : jet.kind === 'lemon' ? [0.96, 0.9, 0.5] : [0, 0, 0], soak: tea.soak, sour: tea.sour ?? tea.soak.map((k) => k * 0.72), leaf: tea.leaf, wet: cup.wet, fade: cup.fade });
  hand.vx *= Math.exp(-dt * 14); hand.vy *= Math.exp(-dt * 14); if (Math.abs(hand.vx) + Math.abs(hand.vy) < 0.02) hand.on = false;
  if (seen && !document.hidden && (stage !== 'dry' || still < 1) && !(calm && stage === 'done' && still > 12)) wake();
}
function wake() { if (liquid) raf ||= requestAnimationFrame(frame); }
if (liquid) { new ResizeObserver(fit).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas); document.addEventListener('visibilitychange', wake); }
choose(TEAS[0]); if (liquid) fit();
