import * as THREE from 'three';
import { ROOMS, WALLS } from './plan.js';

const HIGH = 2.6, T = 0.14;
const CX = 5, CZ = 4;

export function createHouse(canvas, { calm, onRoom }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.5, 120), home = new THREE.Group();
  home.position.set(-CX, 0, -CZ); scene.add(home);
  const mats = new Map();
  const paint = (c, rough = 0.85) => { const k = c + rough; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough })); return mats.get(k); };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const box = (to, c, x, y, z, w, h, d, cast = true) => { // x, z are the centre, y is the underside
    const m = new THREE.Mesh(cube, typeof c === 'string' ? paint(c) : c); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m;
  };
  const rod = (to, c, x, y, z, r, h, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 20), paint(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const ball = (to, c, x, y, z, r, sy = 1) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), paint(c)); m.position.set(x, y, z); m.scale.y = sy; m.castShadow = m.receiveShadow = true; to.add(m); return m; };

  /* ---------- floors ---------- */
  const mosaic = (r) => { // chips of stone in cement, as in old Kolkata houses
    const c = document.createElement('canvas'); c.width = r.w * 90; c.height = r.d * 90; const g = c.getContext('2d');
    g.fillStyle = r.floor; g.fillRect(0, 0, c.width, c.height);
    let s = r.w * 1000 + r.d; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const wood = r.id.startsWith('bed');
    if (wood) for (let y = 0; y < c.height; y += 16) { g.fillStyle = `rgba(70,30,5,${0.05 + rnd() * 0.12})`; g.fillRect(0, y, c.width, 15); g.fillStyle = 'rgba(50,20,0,.35)'; g.fillRect(0, y + 15, c.width, 1); g.fillRect(rnd() * c.width, y, 1, 15); }
    else if (r.id !== 'verandah') for (let i = 0; i < c.width * c.height / 130; i++) { g.fillStyle = ['#fff', '#6d5a48', '#b5583b', '#3f5a55'][i % 4]; g.globalAlpha = 0.4; g.beginPath(); g.ellipse(rnd() * c.width, rnd() * c.height, 1 + rnd() * 3, 1 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (!wood) { g.strokeStyle = r.id === 'verandah' ? '#f0d9a8' : '#8b3a26'; g.lineWidth = 7; g.strokeRect(18, 18, c.width - 36, c.height - 36); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const floors = ROOMS.map((r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), new THREE.MeshStandardMaterial({ map: mosaic(r), roughness: 0.6 }));
    m.rotation.x = -Math.PI / 2; m.position.set(r.x + r.w / 2, 0.012, r.z + r.d / 2); m.receiveShadow = true; m.userData.room = r; home.add(m); return m;
  });
  box(home, '#e9e2cf', 5, -0.3, 3.5, 10.3, 0.3, 7.3); box(home, '#e9e2cf', 3, -0.3, 7.7, 6.2, 0.3, 1.5);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.31; ground.receiveShadow = true; scene.add(ground);

  /* ---------- walls. What you see can sink out of the way; an unseen full-height copy with a roof keeps the sunlight honest ---------- */
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const shell = new THREE.Group(); home.add(shell);
  const unseen = (x, y, z, w, h, d) => { const m = box(shell, ghost, x, y, z, w, h, d); m.receiveShadow = false; };
  unseen(5, HIGH, 3.5, 10.2, 0.1, 7.2); unseen(3, HIGH, 7.7, 6.1, 0.1, 1.5);
  const inner = '#f1ead8', outer = '#e7b94e', cap = '#fffaf0', shutter = '#176048';
  const walls = WALLS.map(([x1, z1, x2, z2, open, outside]) => {
    const alongX = z1 === z2, len = Math.hypot(x2 - x1, z2 - z1), g = new THREE.Group(); home.add(g);
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const mid = (a + b) / 2, x = alongX ? x1 + mid : x1, z = alongX ? z1 : z1 + mid, l = b - a + (a === 0 ? T / 2 : 0) + (b === len ? T / 2 : 0), off = (b === len ? T / 4 : 0) - (a === 0 ? T / 4 : 0);
      const X = x + (alongX ? off : 0), Z = z + (alongX ? 0 : off), w = alongX ? l : T, d = alongX ? T : l;
      const m = box(g, inner, X, y0, Z, w, y1 - y0, d, false);
      if (outside) { // painted yellow on the street side
        const face = [1, 1, 1, 1, 1, 1].map(() => paint(inner)); face[2] = paint(cap);
        face[alongX ? (z1 === 0 ? 5 : 4) : x1 === 0 ? 1 : 0] = paint(outer); m.material = face;
      }
      unseen(X, y0, Z, w, y1 - y0, d);
    };
    let at = 0;
    for (const o of open) {
      const a = o.at - o.w / 2, b = o.at + o.w / 2;
      piece(at, a, 0, HIGH); piece(a, b, 0, o.sill); piece(a, b, o.head, HIGH); at = b;
      if (outside) for (const s of [-1, 1]) { // green louvred shutters, folded back
        const c = o.at + s * (o.w / 2 + o.w / 4), out = alongX ? (z1 === 0 ? -1 : 1) : x1 === 0 ? -1 : 1, h = o.head - o.sill, e = out * (T / 2 + 0.03);
        const lw = o.w / 2 - 0.05;
        box(g, shutter, alongX ? x1 + c : x1 + e, o.sill, alongX ? z1 + e : z1 + c, alongX ? lw : 0.05, h, alongX ? 0.05 : lw, false);
        for (let k = 1; k < 9; k++) box(g, '#2c7d61', alongX ? x1 + c : x1 + e + out * 0.03, o.sill + (h * k) / 9, alongX ? z1 + e + out * 0.03 : z1 + c, alongX ? lw - 0.12 : 0.02, 0.04, alongX ? 0.02 : lw - 0.12, false);
      }
      if (o.sill > 0) for (let k = 0; k <= 4; k++) { const c = a + (o.w * k) / 4; box(g, '#2b2b2b', alongX ? x1 + c : x1, o.sill, alongX ? z1 : z1 + c, 0.025, o.head - o.sill, 0.025, false); }
    }
    piece(at, len, 0, HIGH);
    return { g, m: new THREE.Vector2((x1 + x2) / 2 - CX, (z1 + z2) / 2 - CZ), alongX, y: 1 };
  });

  /* ---------- things people live with ---------- */
  const f = home, wood = '#7a4526', dark = '#4b2a18', cloth = '#d8472b', cream = '#f6eeda';
  const bed = (x, z, quilt) => { box(f, wood, x, 0.12, z, 1.75, 0.25, 2.05); box(f, wood, x, 0, z - 1.02, 1.8, 1.05, 0.08); box(f, cream, x, 0.37, z, 1.65, 0.2, 1.95); box(f, quilt, x, 0.55, z + 0.4, 1.7, 0.06, 1.2); for (const s of [-0.42, 0.42]) box(f, '#fff', x + s, 0.57, z - 0.72, 0.62, 0.13, 0.38); for (const a of [-0.8, 0.8]) for (const b of [-0.95, 0.95]) box(f, dark, x + a, 0, z + b, 0.08, 0.14, 0.08); };
  const chair = (x, z, r) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; f.add(g); box(g, wood, 0, 0.42, 0, 0.42, 0.05, 0.42); box(g, wood, 0, 0.45, -0.19, 0.42, 0.45, 0.04); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) box(g, wood, a, 0, b, 0.04, 0.42, 0.04); };
  const plant = (x, z, s = 1, pot = '#b5562e') => { rod(f, pot, x, 0, z, 0.13 * s, 0.26 * s, 0.17 * s); for (let i = 0; i < 6; i++) ball(f, i % 2 ? '#2f7a45' : '#4b9a50', x + Math.cos(i * 1.9) * 0.13 * s, (0.4 + (i % 3) * 0.13) * s, z + Math.sin(i * 1.9) * 0.13 * s, 0.15 * s, 1.2); };
  // living
  box(f, '#b23a2a', 2.7, 0.013, 5.0, 2.5, 0.02, 1.7, false); box(f, '#e8c36a', 2.7, 0.016, 5.0, 2.2, 0.02, 1.4, false);
  box(f, '#1f6f70', 0.62, 0.14, 5.0, 0.85, 0.3, 2.1); box(f, '#1f6f70', 0.27, 0.4, 5.0, 0.24, 0.45, 2.1); for (const s of [-1, 1]) box(f, '#1f6f70', 0.62, 0.4, 5.0 + s * 0.98, 0.85, 0.2, 0.16); box(f, '#ffc94d', 0.52, 0.45, 4.45, 0.16, 0.36, 0.38); box(f, cloth, 0.52, 0.45, 5.5, 0.16, 0.36, 0.38);
  box(f, wood, 2.1, 0.32, 5.0, 0.6, 0.05, 1.1); for (const a of [-0.25, 0.25]) for (const b of [-0.48, 0.48]) box(f, wood, 2.1 + a, 0, 5 + b, 0.05, 0.32, 0.05); box(f, '#fff', 2.05, 0.37, 4.85, 0.22, 0.03, 0.3); rod(f, cream, 2.15, 0.37, 5.25, 0.05, 0.09);
  box(f, dark, 5.3, 0, 5.9, 0.38, 0.5, 1.4); box(f, '#15191a', 5.4, 0.6, 5.9, 0.05, 0.65, 1.1);
  box(f, wood, 4.2, 0.7, 3.75, 1.4, 0.05, 0.8); for (const a of [-0.62, 0.62]) for (const b of [-0.32, 0.32]) box(f, wood, 4.2 + a, 0, 3.75 + b, 0.06, 0.7, 0.06); chair(3.85, 3.2, 0); chair(4.55, 3.2, 0); chair(3.85, 4.32, Math.PI); chair(4.55, 4.32, Math.PI); rod(f, '#d9a441', 4.2, 0.75, 3.75, 0.16, 0.06, 0.2);
  box(f, wood, 0.24, 0, 3.4, 0.32, 1.9, 0.9); for (let y = 0; y < 4; y++) for (let i = 0; i < 7; i++) box(f, ['#c23b2a', '#1f6f70', '#e5b03c', '#efe5cc', '#30435f'][(i * 3 + y) % 5], 0.36, 0.14 + y * 0.45, 3.07 + i * 0.11, 0.12, 0.26 + ((i * 7 + y) % 4) * 0.03, 0.08);
  plant(5.1, 6.65, 1.3);
  // bedrooms
  bed(8.55, 5.0, '#d98a2b'); box(f, wood, 7.35, 0, 4.0, 0.45, 0.5, 0.4); rod(f, cream, 7.35, 0.5, 4.0, 0.06, 0.2); rod(f, '#ffe2a0', 7.35, 0.68, 4.0, 0.15, 0.18, 0.09);
  box(f, dark, 5.95, 0, 5.95, 0.55, 1.95, 1.5); box(f, '#b7d5d8', 6.235, 0.2, 6.3, 0.012, 1.55, 0.55); box(f, '#7f9c8f', 7.6, 0.013, 6.3, 1.7, 0.02, 0.8, false);
  bed(9.0, 1.35, '#3b6ea5'); box(f, wood, 6.5, 0.72, 0.5, 1.3, 0.05, 0.6); for (const a of [-0.6, 0.6]) box(f, wood, 6.5 + a, 0, 0.5, 0.05, 0.72, 0.55); chair(6.5, 1.05, Math.PI); box(f, '#25292b', 6.5, 0.77, 0.4, 0.42, 0.27, 0.03); box(f, dark, 7.4, 0, 3.27, 1.3, 1.9, 0.5);
  // kitchen
  const top = '#3b3f42'; box(f, cream, 0.38, 0, 1.4, 0.6, 0.82, 2.65); box(f, top, 0.38, 0.82, 1.4, 0.64, 0.05, 2.65); box(f, cream, 1.55, 0, 0.38, 1.8, 0.82, 0.6); box(f, top, 1.55, 0.82, 0.38, 1.8, 0.05, 0.64); box(f, '#c9ced0', 0.38, 0.87, 1.6, 0.42, 0.06, 0.62); for (const s of [-0.15, 0.15]) rod(f, '#1c1c1c', 0.38, 0.93, 1.6 + s, 0.09, 0.02); rod(f, '#b9bfc2', 0.38, 0.95, 1.45, 0.11, 0.13, 0.13); box(f, '#aab2b5', 1.6, 0.86, 0.38, 0.5, 0.02, 0.36); box(f, '#cf3f2a', 2.65, 0, 0.42, 0.6, 1.65, 0.62);
  // bath
  box(f, '#fff', 3.45, 0, 0.45, 0.42, 0.4, 0.55); box(f, '#fff', 3.45, 0.4, 0.22, 0.42, 0.35, 0.18); box(f, '#fff', 4.4, 0.72, 0.32, 0.55, 0.12, 0.42); rod(f, '#fff', 4.4, 0, 0.3, 0.07, 0.72); box(f, '#b7d5d8', 4.4, 1.1, 0.09, 0.5, 0.7, 0.02); rod(f, '#2f78b7', 5.2, 0, 2.3, 0.16, 0.3, 0.19); rod(f, '#cf3f2a', 5.2, 0.3, 2.3, 0.07, 0.1);
  // verandah
  for (let i = 0; i <= 40; i++) box(f, shutter, 0.03 + i * 0.1485, 0.02, 8.36, 0.022, 0.86, 0.022); box(f, shutter, 3, 0.88, 8.36, 6, 0.05, 0.06); for (const x of [0.03, 5.97]) { for (let i = 1; i < 9; i++) box(f, shutter, x, 0.02, 7.1 + i * 0.14, 0.022, 0.86, 0.022); box(f, shutter, x, 0.88, 7.73, 0.05, 0.05, 1.26); }
  chair(3.6, 7.75, 0.4); chair(4.5, 7.75, -0.4); plant(0.35, 8.05, 1.1); plant(0.8, 8.1, 0.8, '#3b6ea5'); plant(5.6, 8.05, 1.2); box(f, '#a53a28', 5.1, 0, 8.05, 0.3, 0.3, 0.3); plant(5.1, 8.05, 0.01);
  // ceiling fans
  const fans = [[2.8, 4.9], [7.8, 5.3], [7.8, 1.8]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 2.25, z); f.add(g); rod(g, '#e9e2cf', 0, -0.05, 0, 0.09, 0.1); for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.y = (i * Math.PI * 2) / 3; g.add(a); box(a, '#7a4526', 0.42, 0, 0, 0.62, 0.015, 0.12, false); } return g; });

  /* ---------- curtains ---------- */
  const curtains = [[0.62, 6.86, 2.2, 0.05], [2.38, 6.86, 2.2, 0.05], [6.6, 6.86, 2.25, 0.4], [9.0, 6.86, 2.25, 0.4], [3.6, 6.86, 2.2, 0.6]].map(([x, z, y1, y0], n) => {
    const h = y1 - y0, geo = new THREE.PlaneGeometry(0.62, h, 14, 14); geo.translate(0, -h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#fff6df', side: THREE.DoubleSide, roughness: 1 })); m.position.set(x, y1, z); m.castShadow = false; m.receiveShadow = true; home.add(m);
    return { geo, base: geo.attributes.position.array.slice(), h, n };
  });

  /* ---------- light ---------- */
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.02; sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  const air = new THREE.HemisphereLight('#dff1ff', '#d8b48c', 1.6);
  const fill = new THREE.DirectionalLight('#ffffff', 0.5); fill.position.set(4, 9, 3);
  scene.add(sun, sun.target, air, fill);
  const lamps = ROOMS.map((r) => {
    const l = new THREE.PointLight('#ffb866', 0, 5.2, 1.6); l.position.set(r.x + r.w / 2, 1.95, r.z + r.d / 2); home.add(l);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe6b0' })); bulb.position.copy(l.position); home.add(bulb);
    return { l, bulb };
  });
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  function light({ alt, dir }) {
    const up = Math.max(0, Math.min(1, alt / 0.35)), dark = Math.max(0, Math.min(1, (0.1 - alt) / 0.22));
    sun.position.set(dir[0] * 25, Math.max(dir[1], 0.02) * 25, dir[2] * 25);
    sun.intensity = Math.max(0, Math.min(1, alt / 0.12)) * 4.2; sun.color.copy(c1.set('#ff9a4a')).lerp(c2.set('#fff2dc'), up);
    air.intensity = 2.45 - dark * 1.85; air.color.set('#dff1ff').lerp(c1.set('#6f86d8'), dark); air.groundColor.set('#eadccb').lerp(c1.set('#38406b'), dark); fill.intensity = 0.55 * (1 - dark) + 0.06;
    ground.material.opacity = 0.18 * (1 - dark);
    for (const { l, bulb } of lamps) { l.intensity = dark * 7; bulb.visible = dark > 0.05; }
  }

  /* ---------- looking round ---------- */
  let az = 0.55, el = 0.82, zoom = 1, room = null, breeze = 0, blow = 0, held = null, before = performance.now(), t = 0;
  const now = { x: 0, z: 0.1, d: 24 }, goal = new THREE.Vector3();
  let shift = 0;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY; held.far += Math.abs(dx) + Math.abs(dy); az -= dx * 0.006; el = Math.max(0.35, Math.min(1.45, el + dy * 0.005)); });
  const ray = new THREE.Raycaster(), p = new THREE.Vector2();
  canvas.addEventListener('pointerup', (e) => {
    canvas.classList.remove('held'); const click = held && held.far < 6; held = null; if (!click) return;
    const b = canvas.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(p, camera);
    const hit = ray.intersectObjects(floors)[0]; if (hit) onRoom(hit.object.userData.room);
  });
  canvas.addEventListener('pointercancel', () => { held = null; canvas.classList.remove('held'); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.6, Math.min(1.5, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h;
    shift = innerWidth > 900 ? 1 : 0; camera.setViewOffset(w, h, shift * w * 0.055, shift * -h * 0.012, w, h);
  }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();

  function frame(time) {
    const dt = Math.min((time - before) / 1000, 0.05); before = time; t += dt;
    const ease = calm ? 1 : 1 - Math.exp(-dt * 4.5);
    const tx = room ? room.x + room.w / 2 - CX : 0, tz = room ? room.z + room.d / 2 - CZ : 0.15;
    const narrow = Math.max(1, 1.18 / camera.aspect), td = (room ? 9 + Math.max(room.w, room.d) * 0.9 : 25) * narrow * zoom;
    now.x += (tx - now.x) * ease; now.z += (tz - now.z) * ease; now.d += (td - now.d) * ease;
    goal.set(now.x, room ? 0.6 : 0.4, now.z);
    camera.position.set(goal.x + Math.sin(az) * Math.cos(el) * now.d, goal.y + Math.sin(el) * now.d, goal.z + Math.cos(az) * Math.cos(el) * now.d); camera.lookAt(goal);
    for (const w of walls) { // sink any wall standing between you and what you are looking at
      const k = w.alongX ? 'y' : 'x', c = w.alongX ? tz : tx, eye = w.alongX ? camera.position.z : camera.position.x;
      const front = (eye - w.m[k]) * (c - w.m[k]) < 0; w.y += ((front ? 0.05 : 1) - w.y) * ease; w.g.scale.y = w.y;
    }
    blow += (breeze - blow) * (1 - Math.exp(-dt * 1.6));
    for (const f_ of fans) f_.rotation.y -= dt * (calm ? 0 : 2.2 + blow * 2);
    for (const c of curtains) {
      const a = c.geo.attributes.position, s = calm ? 0 : t;
      for (let i = 0; i < a.count; i++) { const x = c.base[i * 3], y = c.base[i * 3 + 1], d = Math.max(0, -y / c.h); a.array[i * 3 + 1] = y + blow * d * d * 0.3; a.array[i * 3 + 2] = Math.sin(x * 34) * 0.035 - blow * d ** 1.4 * (0.62 + 0.2 * Math.sin(s * 2.3 + c.n + y)) + Math.sin(s * 3.1 + y * 4 + c.n * 2) * 0.03 * d * (1 + blow * 3); }
      a.needsUpdate = true; c.geo.computeVertexNormals();
    }
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { light, focus(r) { room = r; zoom = 1; }, breeze(on) { breeze = on ? 1 : 0; } };
}
