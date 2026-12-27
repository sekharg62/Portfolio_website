import { BOOKS as DATA, MOODS, coverSvg } from './books.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const body = document.body;

const TILT = [-16, 12, -8, 15, -13, 9, -18, 11, -6, 17, -12, 7];
const BOOKS = DATA.map((b, i) => ({ ...b, i, seed: Math.sin(i * 91.7) * 0.5 + 0.5, tilt: TILT[i], svg: coverSvg(b) }));
const N = BOOKS.length;
let order = [...BOOKS]; // position around the ring; shuffling changes this only

/* ---------- build the books: six faces, a hinged cover and a first page ---------- */
const stage = $('#stage');
for (const b of BOOKS) {
  b.sh = document.createElement('div');
  b.sh.className = 'shadow';
  b.el = document.createElement('div');
  b.el.className = 'book';
  b.el.tabIndex = 0;
  b.el.setAttribute('role', 'button');
  b.el.setAttribute('aria-label', `${b.title} by ${b.author}`);
  b.el.innerHTML = `<div class="b3d" style="--bg:${b.bg}${b.end ? `;--end:${b.end}` : ''}">
    <div class="face back"></div><div class="face spine"></div><div class="face edge"></div><div class="face top"></div><div class="face bot"></div>
    <div class="face page1"><small>${b.first ? 'It begins' : 'About this book'}</small><p>${b.first ?? b.blurb}</p><i>${b.author}, ${b.year}</i></div>
    <div class="face front"><div class="cv">${b.svg}</div><div class="inside"></div></div></div>`;
  stage.append(b.sh, b.el);
  b.b3d = b.el.firstElementChild;
  b.front = b.el.querySelector('.front');
  b.p = { x: innerWidth / 2, y: innerHeight / 2, z: 0, rx: 0, ry: 0, rz: 0, s: 0.2, o: 0, open: 0 };
  b.v = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0, o: 0, open: 0 };
  b.tg = { ...b.p };
  b.hov = false;
  b.active = true;
  b.openT = 0;
}

/* ---------- state ---------- */
let W, H, MOB, BW, BH, ringPath;
let mode = 'orbit', focused = null, mood = null, query = '';
let phase = -0.35, phaseV = 0, mx = 0.5, my = 0.5, px = -9999, py = -9999;
let drag = null, spin = null;

function resize() {
  W = innerWidth; H = innerHeight; MOB = W < 760;
  BW = MOB ? Math.min(W * 0.26, 120) : Math.max(96, Math.min(W * 0.112, H * 0.19, 200));
  BH = BW * 1.5;
  ringPath = buildRing(W * (MOB ? 0.5 : 0.42), H * (MOB ? 0.42 : 0.43));
  for (const b of BOOKS) {
    b.b3d.style.setProperty('--w', `${BW}px`);
    b.b3d.style.setProperty('--h', `${BH}px`);
    b.b3d.style.setProperty('--d', `${BW * 0.11}px`);
    b.sh.style.width = `${BW}px`;
    b.sh.style.height = `${BH}px`;
  }
}

/* The orbit is a rounded rectangle (superellipse), measured by length so books sit evenly. */
function buildRing(rx, ry) {
  const pts = [], M = 720;
  let L = 0;
  for (let i = 0; i <= M; i++) {
    const a = (i / M) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.sqrt(Math.abs(c)) * rx, y = Math.sign(s) * Math.sqrt(Math.abs(s)) * ry;
    if (i) L += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
    pts.push({ x, y, L });
  }
  return { pts, L, ry };
}
function onRing(u) {
  const want = (((u % 1) + 1) % 1) * ringPath.L, p = ringPath.pts;
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].L < want) lo = m; else hi = m; }
  const k = (want - p[lo].L) / Math.max(1e-6, p[hi].L - p[lo].L);
  return { x: p[lo].x + (p[hi].x - p[lo].x) * k, y: p[lo].y + (p[hi].y - p[lo].y) * k };
}
resize();
addEventListener('resize', resize);

/* ---------- where each book wants to be ---------- */
function setTargets(t) {
  const act = order.filter((b) => b.active), n = Math.max(1, act.length);
  const cx = W / 2, cy = H * (MOB ? 0.5 : 0.53);
  for (const b of BOOKS) {
    const tg = b.tg, k = act.indexOf(b), depth = 0.6 + b.seed * 0.8;
    const bob = calm ? 0 : Math.sin(t * 0.7 + b.i * 1.7) * 5, sway = calm ? 0 : Math.sin(t * 0.45 + b.i) * 2.2;
    if (focused === b) {
      const s = MOB ? Math.min(1.6, (H * 0.36) / BH) : Math.min(2, (H * 0.58) / BH);
      // leave room on the left for the opened cover
      const x = MOB ? W / 2 + BW * s * 0.42 : Math.max(BW * s * 1.5 + 30, W * 0.53 - (BW * s) / 2 - 24);
      Object.assign(tg, { x, y: MOB ? H * 0.32 : H * 0.5, z: 120, rz: 0, rx: (my - 0.5) * -6, ry: -12 + (mx - 0.5) * 10, s, o: 1, open: b.openT });
    } else if (focused) {
      const a = Math.atan2(b.p.y - cy, b.p.x - cx);
      Object.assign(tg, { x: cx + Math.cos(a) * W * 0.62, y: cy + Math.sin(a) * H * 0.62, z: -200, rz: b.tilt * 1.4, rx: 0, ry: 0, s: 0.8, o: 0, open: 0 });
    } else if (!b.active) {
      Object.assign(tg, { y: H + BH * 1.2, z: 0, rz: b.tilt + 60 * (b.seed - 0.5), s: 0.9, o: 0, open: 0, rx: 30, ry: 0 });
    } else if (mode === 'orbit') {
      const q = onRing(phase / (Math.PI * 2) + k / n);
      // books crossing the top middle rise and shrink, to keep the logo and search clear
      const top = q.y < 0 ? Math.max(0, 1 - Math.abs(q.x) / (W * 0.2)) * Math.min(1, (-q.y / ringPath.ry) * 1.4) : 0;
      let x = cx + q.x + (mx - 0.5) * -38 * depth;
      let y = cy + q.y - top ** 0.8 * (H * 0.17 + BH * 0.35) + (my - 0.5) * -26 * depth + bob;
      const dx = x - px, dy = y - py, dist = Math.hypot(dx, dy) || 1, R = BW * 1.25;
      if (!b.hov && dist < R && !drag) { const f = (1 - dist / R) * BW * 0.35; x += (dx / dist) * f; y += (dy / dist) * f; }
      Object.assign(tg, { x, y, z: b.hov ? 70 : 0, rz: b.tilt + sway - (b.hov ? b.tilt * 0.55 : 0), rx: (my - 0.5) * -16 - (b.hov ? 6 : 0), ry: (mx - 0.5) * 22 + (b.hov ? 8 : 0), s: (1 - top * 0.25) * (b.hov ? 1.07 : 1), o: 1, open: b.hov ? 0.06 : 0 });
    } else {
      const cols = MOB ? 4 : Math.min(6, n), rows = Math.ceil(n / cols);
      const sc = MOB ? Math.min(0.8, (W * 0.2) / BW, (H * 0.15) / BH) : Math.min(0.9, (H * 0.24) / BH);
      const row = Math.floor(k / cols), inRow = row === rows - 1 ? n - row * cols : cols;
      const x = cx + ((k % cols) - (inRow - 1) / 2) * (BW * sc + (MOB ? 12 : 30)) + (mx - 0.5) * -12;
      const y = H * (MOB ? 0.63 : 0.68) + (row - (rows - 1) / 2) * (BH * sc + (MOB ? 18 : 26)) + (my - 0.5) * -8;
      Object.assign(tg, { x, y, z: b.hov ? 60 : 0, rz: (b.hov ? 0 : b.tilt * 0.12) + sway * 0.3, rx: (my - 0.5) * -12 - (b.hov ? 8 : 0), ry: (mx - 0.5) * 16, s: sc * (b.hov ? 1.08 : 1), o: 1, open: b.hov ? 0.08 : 0 });
    }
    if (drag?.b === b && drag.moved) {
      Object.assign(tg, { z: 110, s: 1.1, rz: b.tilt + drag.vx * 2.2, ry: drag.vx * 3, rx: -drag.vy * 3 });
    }
  }
}

/* ---------- springs ---------- */
const STIFF = { x: 120, y: 120, z: 140, rx: 160, ry: 160, rz: 120, s: 170, o: 90, open: 110 };
const DAMP = { x: 17, y: 17, z: 20, rx: 18, ry: 18, rz: 15, s: 21, o: 19, open: 20 };
function step(b, dt) {
  for (const k in STIFF) {
    if (b === drag?.b && (k === 'x' || k === 'y')) continue;
    b.v[k] += ((b.tg[k] - b.p[k]) * STIFF[k] - b.v[k] * DAMP[k]) * dt;
    b.p[k] += b.v[k] * dt;
  }
}
function render(b, zi) {
  const p = b.p, o = Math.max(0, Math.min(1, p.o)), lift = Math.max(0, p.z) / 120;
  b.el.style.transform = `translate3d(${p.x - BW / 2}px,${p.y - BH / 2}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale(${p.s})`;
  b.el.style.opacity = o;
  b.el.style.zIndex = zi;
  b.front.style.setProperty('--open', Math.max(0, p.open).toFixed(4));
  b.front.style.setProperty('--gx', `${(p.ry - p.rz * 0.4) * 1.6}%`);
  b.sh.style.transform = `translate(${p.x - BW / 2 + 10 + lift * 26}px,${p.y - BH / 2 + 22 + lift * 46}px) rotate(${p.rz}deg) scale(${p.s * (0.94 - lift * 0.06)})`;
  b.sh.style.opacity = o * Math.max(0, 0.8 - lift * 0.35);
  b.sh.style.zIndex = zi - 1;
}

let last, start;
function loop(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000)), t = (now - start) / 1000;
  last = now;
  if (mode === 'orbit' && !focused && !spin && !calm) phase += dt * 0.035;
  phase += phaseV;
  phaseV *= 0.93 ** (dt * 60);
  setTargets(t);
  [...BOOKS].sort((a, b) => a.p.z + a.p.s * 40 - (b.p.z + b.p.s * 40)).forEach((b, i) => {
    if (calm && !b.placed) { Object.assign(b.p, b.tg); b.placed = true; }
    // on load the books burst out of the headline, one after another
    if (!calm && t < 0.25 + b.i * 0.07) Object.assign(b.p, { x: W / 2, y: H * 0.52, s: 0.15, o: 0, rz: b.tilt * 3 });
    for (let s = 0; s < 4; s++) step(b, dt / 4);
    render(b, b === focused ? 65 : b === drag?.b || b.hov ? 28 : 2 + i * 2);
  });
  requestAnimationFrame(loop);
}
document.fonts.ready.then(() => requestAnimationFrame((t) => { last = start = t; loop(t); }));

/* ---------- pointer: hover, throw, open, spin ---------- */
const tip = $('#tip');
function setTip(b, text) {
  tip.classList.toggle('on', !!b);
  if (b) tip.innerHTML = `${text ?? b.title}<span>${b.author}</span>`;
}
for (const b of BOOKS) {
  b.el.addEventListener('pointerenter', (e) => { if (focused || drag || e.pointerType === 'touch') return; b.hov = true; setTip(b); });
  b.el.addEventListener('pointerleave', () => { b.hov = false; if (!drag) setTip(null); });
  b.el.addEventListener('focus', () => { if (b.el.matches(':focus-visible') && !focused) b.hov = true; });
  b.el.addEventListener('blur', () => { b.hov = false; });
  b.el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (focused === b) flipCover(); else openBook(b);
  });
  b.el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.stopPropagation();
    closeDrops(e);
    if (focused === b) return flipCover();
    if (focused) return;
    drag = { b, sx: e.clientX, sy: e.clientY, ox: b.p.x - e.clientX, oy: b.p.y - e.clientY, lx: e.clientX, ly: e.clientY, vx: 0, vy: 0, moved: false, t: performance.now() };
    b.el.setPointerCapture(e.pointerId);
    b.el.classList.add('drag');
  });
}
addEventListener('pointermove', (e) => {
  px = e.clientX; py = e.clientY; mx = px / W; my = py / H;
  tip.style.transform = `translate(${Math.min(px + 18, W - tip.offsetWidth - 8)}px,${py + 22}px)`;
  if (drag) {
    const { b } = drag, now = performance.now(), ms = Math.max(1, now - drag.t);
    drag.vx = drag.vx * 0.6 + ((px - drag.lx) / ms) * 6.4;
    drag.vy = drag.vy * 0.6 + ((py - drag.ly) / ms) * 6.4;
    Object.assign(drag, { lx: px, ly: py, t: now });
    if (!drag.moved && Math.hypot(px - drag.sx, py - drag.sy) > 6) { drag.moved = true; setTip(b, 'Throw it'); }
    if (drag.moved) { b.p.x = px + drag.ox; b.p.y = py + drag.oy; b.v.x = b.v.y = 0; }
  }
  if (spin) {
    const dx = px - spin.lx;
    spin.lx = px;
    phaseV = dx * -0.0007 + phaseV * 0.4;
    phase += dx * -0.0028;
  }
});
function release(e) {
  spin = null;
  if (e.pointerType === 'touch') { px = py = -9999; mx = my = 0.5; }
  if (!drag) return;
  const d = drag;
  drag = null;
  d.b.el.classList.remove('drag');
  if (d.moved) {
    // holding still before letting go means a drop, not a throw
    const still = performance.now() - d.t > 80 ? 0 : 1;
    d.b.v.x = d.vx * 60 * still; d.b.v.y = d.vy * 60 * still; d.b.v.rz = d.vx * 40 * still;
  } else if (e.type === 'pointerup') openBook(d.b);
  setTip(d.b.hov && !focused ? d.b : null);
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
stage.addEventListener('pointerdown', (e) => { if (focused) closeBook(); else if (mode === 'orbit') spin = { lx: e.clientX }; });
addEventListener('wheel', (e) => {
  if (focused || e.ctrlKey) return;
  e.preventDefault();
  phaseV += (e.deltaY + e.deltaX) * 0.00009;
}, { passive: false });

/* ---------- one book, up close ---------- */
function setFocused(b) {
  focused = b;
  body.classList.toggle('focus', !!b);
  for (const s of ['#panel', '#close', '#nav']) $(s).inert = !b;
  for (const s of ['#hero', '#top', '#meta', '#layoutBtns']) $(s).inert = !!b;
  for (const x of BOOKS) x.el.tabIndex = (b ? x === b : x.active) ? 0 : -1;
}
function setCover(b, open) {
  b.openT = open ? 0.92 : 0;
  if (b === focused) $('#pRead').textContent = open ? 'Close the cover' : 'Read the first page';
}
const flipCover = () => { clearTimeout(focused.timer); setCover(focused, !focused.openT); };
function openBook(b) {
  if (focused === b) return;
  if (focused) { clearTimeout(focused.timer); focused.openT = 0; }
  b.hov = false;
  setTip(null);
  setFocused(b);
  setCover(b, false);
  $('#pCat').textContent = b.moods.map((m) => MOODS[m]).join(', ');
  $('#pT').textContent = b.title;
  $('#pA').textContent = b.author;
  $('#pYr').textContent = b.year;
  $('#pPr').textContent = rupees(b.price);
  $('#pN').textContent = b.blurb;
  syncAdd();
  b.timer = setTimeout(() => { if (focused === b) setCover(b, true); }, 650);
}
function closeBook() {
  if (!focused) return;
  const b = focused;
  clearTimeout(b.timer);
  b.openT = 0;
  b.v.rz += 40;
  setFocused(null);
  if ($('#panel').contains(document.activeElement) || document.activeElement === body) b.el.focus({ preventScroll: true });
}
function cycle(dir) {
  const act = order.filter((b) => b.active || b === focused);
  openBook(act[(act.indexOf(focused) + dir + act.length) % act.length]);
}
$('#close').onclick = closeBook;
$('#prev').onclick = () => cycle(-1);
$('#next').onclick = () => cycle(1);
$('#pRead').onclick = flipCover;

/* ---------- bag ---------- */
const bag = new Set();
function syncAdd() {
  const on = focused && bag.has(focused);
  $('#pAdd').textContent = on ? 'Remove from bag' : 'Add to bag';
  $('#pAdd').classList.toggle('saved', !!on);
}
function renderBag() {
  $('#bagN').textContent = bag.size;
  $('#bagList').replaceChildren(...[...bag].map((b) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.innerHTML = b.svg;
    el.setAttribute('aria-label', `Open ${b.title}`);
    el.onclick = () => { toggleBag(false); openBook(b); };
    return el;
  }));
  const sum = [...bag].reduce((t, b) => t + b.price, 0);
  $('#bagTotal').textContent = bag.size ? `Total ${rupees(sum)}. This is a design demo, so there is no checkout.` : 'Nothing in here yet. Open a book and add it.';
}
function toggleBag(on) {
  $('#bagDrop').classList.toggle('on', on);
  $('#bagDrop').inert = !on;
  $('#bagBtn').setAttribute('aria-expanded', String(on));
}
renderBag();
$('#bagBtn').onclick = () => toggleBag(!$('#bagDrop').classList.contains('on'));
$('#pAdd').onclick = () => {
  const b = focused;
  if (bag.delete(b)) { renderBag(); syncAdd(); toast(`${b.title} is out of your bag`); return; }
  bag.add(b);
  syncAdd();
  const arrive = () => {
    renderBag();
    $('#bagBtn').classList.add('bump');
    setTimeout(() => $('#bagBtn').classList.remove('bump'), 380);
    toast(`${b.title} is in your bag`);
  };
  if (calm) return arrive();
  // a copy of the cover flies to the bag counter
  const r = b.el.querySelector('.page1').getBoundingClientRect(), to = $('#bagN').getBoundingClientRect();
  const fly = document.createElement('div');
  fly.className = 'fly';
  fly.innerHTML = b.svg;
  fly.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  body.append(fly);
  const dx = to.left + to.width / 2 - (r.left + r.width / 2), dy = to.top + to.height / 2 - (r.top + r.height / 2);
  fly.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.55}px,${dy * 0.7 - 40}px) scale(.45) rotate(-14deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px,${dy}px) scale(.06) rotate(20deg)`, opacity: 0.4 },
  ], { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => { fly.remove(); arrive(); };
};

/* ---------- moods and search ---------- */
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const matches = (b) => (!mood || b.moods.includes(mood)) && (!query || norm(`${b.title} ${b.author}`).includes(norm(query)));
function refilter() {
  for (const b of BOOKS) {
    b.active = matches(b);
    b.el.tabIndex = b.active ? 0 : -1;
  }
}
$('#chips').innerHTML = Object.entries(MOODS).map(([k, label]) => `<button type="button" class="chip" aria-pressed="false" data-m="${k}">${label}<em>${BOOKS.filter((b) => b.moods.includes(k)).length}</em></button>`).join('');
$$('.chip').forEach((c) => {
  c.onclick = () => {
    mood = mood === c.dataset.m ? null : c.dataset.m;
    $$('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.m === mood)));
    refilter();
    if (!calm) phaseV += 0.03;
  };
});

const q = $('#q'), res = $('#res');
let sel = 0;
const found = () => BOOKS.filter(matches).slice(0, 6);
function renderResults() {
  const list = found();
  sel = Math.min(sel, Math.max(0, list.length - 1));
  res.replaceChildren(...list.map((b, k) => {
    const r = document.createElement('button');
    r.type = 'button';
    r.tabIndex = -1;
    r.className = `r${k === sel ? ' sel' : ''}`;
    r.innerHTML = `<i>${b.svg}</i><span><b>${b.title}</b>${b.author}</span>`;
    r.onclick = () => pick(b);
    return r;
  }));
  if (!list.length) res.innerHTML = '<p class="none">No match on this shelf. Try “Tagore”, “Eyre” or “time”.</p>';
}
function showResults(on) { res.classList.toggle('on', on); }
function pick(b) { showResults(false); q.blur(); openBook(b); }
q.addEventListener('input', () => { query = q.value.trim(); sel = 0; refilter(); renderResults(); showResults(true); });
q.addEventListener('focus', () => { renderResults(); showResults(true); });
q.addEventListener('blur', () => setTimeout(() => showResults(false), 150));
q.addEventListener('keydown', (e) => {
  const list = found(), n = Math.max(1, list.length);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; renderResults(); }
  if (e.key === 'Enter' && list[sel]) pick(list[sel]);
  if (e.key === 'Escape') { q.value = query = ''; refilter(); q.blur(); }
  e.stopPropagation();
});
addEventListener('keydown', (e) => {
  if (e.key === '/' && !focused) { e.preventDefault(); q.focus(); }
  if (e.key === 'Escape') { if ($('#bagDrop').classList.contains('on')) toggleBag(false); else closeBook(); }
  if (focused && e.key === 'ArrowRight') cycle(1);
  if (focused && e.key === 'ArrowLeft') cycle(-1);
});
function closeDrops(e) { if (!e.target.closest('#bagDrop,#bagBtn')) toggleBag(false); }
addEventListener('pointerdown', closeDrops);

/* ---------- layout, shuffle, toast ---------- */
function setMode(m) {
  mode = m;
  body.classList.toggle('grid', m === 'grid');
  $$('#layoutBtns button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === m)));
  if (!calm) for (const b of BOOKS) { b.v.rz += (b.seed - 0.5) * 80; b.v.z += 300; }
}
$('#cta').onclick = () => { setMode('grid'); $('#layoutBtns [data-l=orbit]').focus({ preventScroll: true }); };
$$('#layoutBtns button').forEach((b) => { b.onclick = () => setMode(b.dataset.l); });

let mi = 5, flips = 0;
const sides = [$('#mini .a'), $('#mini .b')];
sides[0].innerHTML = BOOKS[mi].svg;
if (!calm) setInterval(() => {
  if (focused || document.hidden) return;
  mi = (mi + 1) % N;
  flips++;
  sides[flips % 2].innerHTML = BOOKS[mi].svg;
  $('#miniIn').style.transform = `rotate(-9deg) rotateY(${flips * 180}deg)`;
}, 2600);
$('#mini').onclick = () => {
  order = order.map((b) => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const b of BOOKS) {
    b.tilt = Math.round((Math.random() - 0.5) * 36);
    if (!calm) { b.v.x += (Math.random() - 0.5) * 900; b.v.y += (Math.random() - 0.5) * 900; b.v.rz += (Math.random() - 0.5) * 400; }
  }
  toast('Shuffled');
};

let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 1900);
}
