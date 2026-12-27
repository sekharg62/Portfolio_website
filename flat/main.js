import { ROOMS, sqft, sunAt } from './plan.js';
import { createHouse } from './house.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const total = ROOMS.reduce((a, r) => a + sqft(r), 0);
let season = 'winter', hour = 9.5, room = null, playing = 0, house = null;

/* ---------- the floor plan is the menu ---------- */
$('#plan').innerHTML = ROOMS.map((r) => `<g role="button" tabindex="0" aria-pressed="false" aria-label="${r.name}, ${sqft(r)} square feet" data-id="${r.id}"><rect x="${r.x}" y="${r.z}" width="${r.w}" height="${r.d}"/><text x="${r.x + r.w / 2}" y="${r.z + r.d / 2 - (r.d < 2 ? 0.04 : 0.02)}">${r.short}</text><text class="sq" x="${r.x + r.w / 2}" y="${r.z + r.d / 2 + (r.d < 2 ? 0.48 : 0.56)}">${sqft(r)} sq ft</text></g>`).join('');
const marks = [...document.querySelectorAll('#plan g')];
marks.forEach((g, i) => {
  const go = () => pick(ROOMS[i] === room ? null : ROOMS[i]);
  g.addEventListener('click', go);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
});
function pick(r) {
  room = r; house?.focus(r);
  marks.forEach((g, i) => g.setAttribute('aria-pressed', ROOMS[i] === r)); $('#whole').hidden = !r;
  $('#about').textContent = r ? `${r.name}, ${sqft(r)} sq ft. ${r.text}`
    : `Two bedrooms, ${total} sq ft with the verandah. Turn it round, tap a room, and move the time to see where the sun falls.`;
}
$('#whole').addEventListener('click', () => pick(null));

/* ---------- the day ---------- */
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// sun height, sky, horizon
const SKY = [[-0.3, '#101b3a', '#233159'], [-0.1, '#2b3a6b', '#8a5b78'], [0.02, '#f0a071', '#ffd9a0'], [0.25, '#a9d6e4', '#fbe8c6'], [0.7, '#9fd4e3', '#e4f1ea']];
function sky(alt) {
  let i = SKY.findIndex((s) => s[0] > alt); if (i < 0) return SKY.at(-1).slice(1); if (i === 0) return SKY[0].slice(1);
  const [a, b] = [SKY[i - 1], SKY[i]], k = (alt - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k)];
}
function show() {
  const s = sunAt(hour, season), [high, low] = sky(s.alt), css = document.documentElement.style, night = s.alt < -0.03;
  css.setProperty('--sky', high); css.setProperty('--low', low); css.setProperty('--ink', night ? '#fff0cf' : '#0f2f2a');
  house?.light(s);
  const m = Math.round(hour * 60), h = Math.floor(m / 60), text = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  $('#clock').textContent = text; $('#hour').value = hour; $('#hour').setAttribute('aria-valuetext', text);
}
function track() {
  const stops = Array.from({ length: 18 }, (_, i) => sky(sunAt(5 + i, season).alt)[0]);
  document.documentElement.style.setProperty('--track', `linear-gradient(90deg, ${stops.join(', ')})`);
}
const stop = () => { playing = 0; $('#play').textContent = 'Play the day'; };
$('#hour').addEventListener('input', (e) => { stop(); hour = +e.target.value; show(); });
document.querySelectorAll('[name=season]').forEach((i) => i.addEventListener('change', () => { season = i.value; track(); show(); }));
$('#play').addEventListener('click', () => {
  if (playing) return stop();
  if (hour > 21.5) hour = 5;
  $('#play').textContent = 'Pause'; let last = performance.now(); const id = (playing = Math.random());
  requestAnimationFrame(function run(now) { if (playing !== id) return; hour += Math.max(0, now - last) / 1000; last = now; if (hour >= 22) { hour = 22; stop(); } show(); requestAnimationFrame(run); });
});
$('#breeze').addEventListener('click', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Still the air' : 'Let the breeze in'; house?.breeze(on); });
$('#visit').addEventListener('click', () => { $('#note').textContent = 'This is a design demo, so there is no flat to visit. Want a viewer like this? Message Sekhar from the portfolio.'; });

try { house = createHouse($('#view'), { calm, onRoom: (r) => pick(r === room ? null : r) }); } catch { $('#note').textContent = 'This device cannot show the 3D flat, but the plan still has every room and size.'; }
track(); pick(null); show();
