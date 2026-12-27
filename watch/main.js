import { prohorAt } from './movement.js';
import { createWatch } from './watch.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DIALS = [{ id: 'Chalk', c: '#f7f4ec', ink: '#14202b' }, { id: 'Hooghly', c: '#1c3f6e', ink: '#ffffff' }, { id: 'Sindoor', c: '#c92a1e', ink: '#fff3dc' }, { id: 'Taxi', c: '#ffc61a', ink: '#1a1a1a' }];
const STRAPS = [{ id: 'Tan', c: '#8f4a22' }, { id: 'Black', c: '#1b1b1e' }, { id: 'Oxblood', c: '#6d1a22' }, { id: 'Sand', c: '#d2b98c' }];

let watch = null;
try { watch = createWatch($('.bench canvas'), $('#tags'), { calm }); } catch { $('#note').textContent = 'This device cannot show the 3D watch. Prohor is a made-up brand, design demo by Sekhar Ghosh.'; }
const parts = { dial: [DIALS, (d) => watch?.dial(d)], strap: [STRAPS, (d) => watch?.strap(d.c)] };
for (const [part, [list, use]] of Object.entries(parts)) {
  list.forEach((o, i) => {
    const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="${part}" ${i ? '' : 'checked'}><i style="--c:${o.c}"></i><span>${o.id}</span>`;
    l.firstChild.addEventListener('change', () => { parts[part][2] = o; use(o); }); $(`[data-part=${part}] div`).append(l);
  });
  parts[part][2] = list[0]; use(list[0]);
}
document.fonts.load("700 80px 'Baloo Da 2'", 'প্রহর ১২').then(() => watch?.dial(parts.dial[2]));

/* ---------- scrolling opens and closes the watch ---------- */
const sections = [...document.querySelectorAll('main section')];
function scrolled() {
  // each section holds still for a while, then hands over to the next
  const y = scrollY; let at = 0;
  sections.forEach((s, i) => { const next = sections[i + 1]; if (!next || y < s.offsetTop) return; const hold = next.offsetTop - innerHeight; at = i + Math.max(0, Math.min(1, (y - hold) / innerHeight)); if (y >= next.offsetTop) at = i + 1; });
  watch?.to(at);
}
addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', scrolled); scrolled();

const tellTime = () => { $('#now').textContent = prohorAt(new Date().getHours()); }; tellTime(); setInterval(tellTime, 30000);
$('#fast').addEventListener('click', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Back to real time' : 'Run it 60 times faster'; watch?.speed(on ? 60 : 1); });
$('#order').addEventListener('submit', (e) => { e.preventDefault(); $('#note').textContent = 'This is a design demo, so nothing was ordered. Want a product page like this? Message Sekhar from the portfolio.'; });

/* ---------- the tick, five a second, in step with the balance ---------- */
let ac = null, timer = 0, next = 0;
function click(t, high) {
  const o = ac.createBufferSource(), b = ac.createBuffer(1, 1200, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90);
  const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = high ? 4300 : 3300; f.Q.value = 5; g.gain.value = high ? 1.5 : 1.2; o.buffer = b; o.connect(f).connect(g).connect(ac.destination); o.start(t);
}
$('#tick').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Stop the tick' : 'Hear it tick';
  clearInterval(timer); if (!on) { ac.close(); ac = null; return; }
  ac = new AudioContext(); next = Math.ceil((Date.now() / 1000) * 5);
  timer = setInterval(() => { if (!ac) return; const now = Date.now() / 1000; while (next / 5 < now + 0.6) { if (next / 5 >= now) click(ac.currentTime + next / 5 - now, next % 2); next++; } }, 150);
});
