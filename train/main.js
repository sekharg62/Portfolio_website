import { STOPS } from './stops.js';
import { createScenery } from './scenery.js';
import { createSound } from './sound.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement.style;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAST = STOPS.length - 1;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const scenery = createScenery($('#view'));

/* ---------- station boards and the route line ---------- */
const signs = STOPS.map((s) => {
  const el = document.createElement('div');
  el.className = 'sign';
  el.innerHTML = `<b>${s.bn}</b><b>${s.hi}</b><b>${s.en}</b>`;
  $('#signs').append(el);
  return el;
});
const range = () => $('#track').offsetHeight - innerHeight;
const links = STOPS.map((s, i) => {
  const a = document.createElement('a');
  a.href = `#${s.en.toLowerCase().replace(' ', '-')}`;
  a.setAttribute('aria-label', `${s.en}, ${s.at}`);
  a.innerHTML = `<span>${s.en}</span>`;
  a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: (i / LAST) * range(), behavior: calm ? 'auto' : 'smooth' }); });
  $('#route').append(a);
  return a;
});

// where each dot sits on the line, so the little train can glide between them
let dots = [];
function measure() {
  dots = links.map((a, i) => (i === 0 ? a.offsetLeft + 6 : i === LAST ? a.offsetLeft + a.offsetWidth - 6 : a.offsetLeft + a.offsetWidth / 2));
}
function along(P) { const i = Math.min(Math.floor(P), LAST - 1); return dots[i] + (dots[i + 1] - dots[i]) * (P - i); }
function under(x) { const i = clamp(dots.findIndex((d) => d > x) - 1, 0, LAST - 1), k = x >= dots[LAST] ? LAST - 1 : i; return clamp(k + (x - dots[k]) / (dots[k + 1] - dots[k]), 0, LAST); }
const here = $('#here');
let grip = null;
here.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  grip = e.clientX - along(P);
  here.setPointerCapture(e.pointerId);
  here.classList.add('held');
});
here.addEventListener('pointermove', (e) => { if (grip !== null) scrollTo({ top: (under(e.clientX - grip) / LAST) * range(), behavior: 'instant' }); });
for (const type of ['pointerup', 'pointercancel']) here.addEventListener(type, () => { grip = null; here.classList.remove('held'); });

/* ---------- the clock ---------- */
const minutes = STOPS.map((s) => { const [h, m] = s.at.split(':').map(Number); return (h < 20 ? h + 24 : h) * 60 + m; });
function clockAt(P) {
  const i = Math.min(Math.floor(P), LAST - 1), m = Math.round(minutes[i] + (minutes[i + 1] - minutes[i]) * (P - i));
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/* ---------- switches on the wall, and the table ---------- */
let lamp = 1, lampNow = 1, sound = null, soundOn = false, tea = 0;
$('#lamp').addEventListener('click', (e) => { lamp = lamp ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', String(!!lamp)); });
$('#sound').addEventListener('click', (e) => {
  soundOn = !soundOn;
  sound ??= createSound();
  sound.set(soundOn);
  e.currentTarget.classList.toggle('on', soundOn);
  e.currentTarget.lastElementChild.textContent = soundOn ? 'Turn sound off' : 'Turn sound on';
  if (soundOn) sound.horn(); // so you hear at once that it works
});
document.addEventListener('visibilitychange', () => sound?.set(soundOn && !document.hidden));
$('#order').addEventListener('click', () => { tea = 1; $('#glass').classList.add('on'); $('#order').textContent = 'Another chai'; });
$('#book').addEventListener('click', () => { $('#note').textContent = 'This is a design demo, so no berth was booked. The mountains are real, though.'; });

/* ---------- the ride ---------- */
const WALLS = [[22, 28, 43], [92, 68, 50], [196, 210, 202]]; // dark, lamplit, daylight
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
let P = null, shift = 0, time = 0, last = performance.now(), shown = -1, joint = 0, W = 0;

function resize() { W = $('#window').clientWidth; scenery.resize(); measure(); }
new ResizeObserver(resize).observe($('#window'));
resize();
document.fonts.ready.then(measure);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const goal = clamp(scrollY / range()) * LAST;
  const before = P ?? goal;
  P = P === null || calm ? goal : P + (goal - P) * (1 - Math.exp(-dt * 6));
  if (Math.abs(goal - P) < 0.0004) P = goal;

  // between stations the train rolls on by itself; at a station it stands still
  const stop = Math.round(P), away = P - stop;
  const roll = calm ? 0 : ramp(Math.abs(away), 0.05, 0.3) * 430;
  const moved = roll * dt + (P - before) * W * 4;
  shift += moved;
  if (!calm) time += dt;
  const speed = dt ? Math.min(3, Math.abs(moved) / dt / 430) : 0, bridge = P > 2.28 && P < 2.7;

  const slide = (d) => W / 2 - Math.sign(d) * (Math.abs(d) / 0.3) ** 1.5 * W * 0.85;
  const day = ramp(P, 2.5, 3.9), night = 1 - ramp(P, 2.5, 3.1);
  scenery.render({ P, shift, time, signX: slide(away), night });
  signs.forEach((el, i) => {
    const d = P - i, on = Math.abs(d) < 0.42;
    el.style.visibility = on ? 'visible' : 'hidden';
    if (on) el.style.transform = `translateX(${slide(d) - el.offsetWidth / 2}px)`;
    if (on) el.style.filter = `brightness(${1 - night * 0.14})`;
  });
  $('#title').style.opacity = 1 - ramp(P, 0.12, 0.4);
  $('#title').style.visibility = P < 0.4 ? 'visible' : 'hidden';

  lampNow += (lamp - lampNow) * (1 - Math.exp(-dt * 9));
  const wall = WALLS[0].map((v, k) => { const n = v + (WALLS[1][k] - v) * lampNow; return n + (WALLS[2][k] - n) * day; });
  const bright = 0.2126 * lin(wall[0]) + 0.7152 * lin(wall[1]) + 0.0722 * lin(wall[2]);
  root.setProperty('--wall', `rgb(${wall.map(Math.round).join()})`);
  root.setProperty('--ink', bright > 0.18 ? '#141a26' : '#fff1d6');
  $('#reflection').style.opacity = lampNow * night;

  const spot = along(P);
  here.style.transform = `translateX(${spot}px)`;
  $('#done').style.width = `${spot - 6}px`;
  links.forEach((a, i) => a.classList.toggle('passed', P >= i - 0.01));

  $('#clock').textContent = clockAt(P);
  if (stop !== shown) {
    shown = stop;
    $('#line').textContent = STOPS[stop].line;
    links.forEach((a, i) => (i === stop ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  const place = (away < -0.2 ? 'Next stop: ' : away > 0.2 ? 'Just left: ' : '') + STOPS[stop].en;
  if ($('#place').textContent !== place) $('#place').textContent = place;
  if (tea > 0) { tea = Math.max(0.12, tea - dt / 45); $('#tea').style.transform = `scaleY(${tea})`; }
  $('#glass').classList.toggle('shake', speed > 0.5);

  if (sound && soundOn) {
    sound.ride(speed, bridge, night);
    if (Math.abs(before - stop) < 0.08 && Math.abs(away) >= 0.08) sound.horn(); // leaving a station
    const j = Math.floor(shift / 330);
    if (j !== joint && speed > 0.15) sound.joint(Math.min(speed, 1.6), bridge);
    joint = j;
  }
}
requestAnimationFrame(frame);
