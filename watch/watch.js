import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TRAIN, BALANCE, BEATS, anglesAt, beat } from './movement.js';

const TAU = Math.PI * 2, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

export function createWatch(canvas, tagBox, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 80), whole = new THREE.Group();
  scene.add(whole); camera.position.z = 17;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight('#fff', 2.4); key.position.set(-4, 7, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(key);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 })); mat.position.z = -4.2; mat.receiveShadow = true; scene.add(mat);

  const metal = (color, roughness = 0.28) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness });
  const steel = metal('#d5d9dc', 0.22), brushed = metal('#b9bfc4', 0.42), brass = metal('#e2b04a', 0.3), gilt = metal('#c98f35', 0.36), rhodium = metal('#c3cbd0', 0.38), blued = metal('#2746b8', 0.25), ruby = new THREE.MeshPhysicalMaterial({ color: '#a5082e', roughness: 0.1, clearcoat: 1 });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const disc = (r, h, seg = 64) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2);
  const ring = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 128).rotateX(Math.PI / 2); // [radius, height]
  const solid = (shape, depth, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });

  /* ---------- layers: where each sits when whole, and how far it floats out ---------- */
  const layers = {};
  const layer = (name, z, out, label) => { const g = new THREE.Group(); whole.add(g); layers[name] = { g, z, out, label }; return g; };

  const glass = layer('glass', 0.34, 4.7, 'Domed glass');
  const dome = add(glass, new THREE.SphereGeometry(4.2, 64, 16, 0, TAU, 0, 0.405).rotateX(Math.PI / 2).translate(0, 0, -3.93), new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.13, roughness: 0.02, clearcoat: 1, depthWrite: false })); dome.castShadow = false; dome.renderOrder = 5;
  const bezel = layer('bezel', 0.2, 3.8, 'Bezel');
  add(bezel, ring([[1.62, 0], [1.9, 0], [1.9, 0.07], [1.72, 0.2], [1.64, 0.2], [1.62, 0]]), steel);

  const hands = layer('hands', 0.2, 2.9, 'Hands');
  const handShape = (len, w, tail) => { const s = new THREE.Shape(); s.moveTo(-w * 0.5, -tail); s.lineTo(w * 0.5, -tail); s.lineTo(w, len * 0.55); s.lineTo(0, len); s.lineTo(-w, len * 0.55); return s; };
  const hourHand = add(hands, solid(handShape(0.88, 0.075, 0.2), 0.025, 0.006), blued, 0, 0, 0), minHand = add(hands, solid(handShape(1.34, 0.055, 0.25), 0.025, 0.006), blued, 0, 0, 0.05);
  add(hands, disc(0.075, 0.1), steel, 0, 0, 0.05);
  const secHand = add(hands, solid(handShape(0.33, 0.016, 0.1), 0.012), new THREE.MeshStandardMaterial({ color: '#e8452c', roughness: 0.4 }), 0, -0.72, -0.02);

  const face = layer('dial', 0.12, 2.0, 'Dial, in Bengali numbers');
  const paper = document.createElement('canvas'); paper.width = paper.height = 1024;
  const print = new THREE.CanvasTexture(paper); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = 8;
  add(face, new THREE.CircleGeometry(1.64, 96), new THREE.MeshStandardMaterial({ map: print, color: '#c4c4c4', envMapIntensity: 0.35, roughness: 0.6 }), 0, 0, 0.022); add(face, disc(1.64, 0.04, 96), brushed);
  function dial({ c, ink }) {
    const g = paper.getContext('2d'), at = (a, r) => [512 + Math.sin(a) * r, 512 - Math.cos(a) * r];
    g.fillStyle = c; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) { g.lineWidth = i % 5 ? 3 : 9; g.beginPath(); g.moveTo(...at((i / 60) * TAU, i % 5 ? 476 : 462)); g.lineTo(...at((i / 60) * TAU, 492)); g.stroke(); }
    g.font = "700 118px 'Baloo Da 2'"; const num = '১২ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ ১০ ১১'.split(' ');
    num.forEach((n, i) => { if (i === 6) return; const [x, y] = at((i / 12) * TAU, 384); g.fillText(n, x, y + 12); });
    g.font = "700 74px 'Baloo Da 2'"; g.fillText('প্রহর', 512, 330);
    const cy = 512 + (0.72 / 1.64) * 512; g.lineWidth = 3; g.beginPath(); g.arc(512, cy, 124, 0, TAU); g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(512 + Math.sin(a) * 104, cy - Math.cos(a) * 104); g.lineTo(512 + Math.sin(a) * 122, cy - Math.cos(a) * 122); g.stroke(); }
    print.needsUpdate = true;
  }

  /* ---------- wheels ---------- */
  const gear = (teeth, r, { spokes = 5, hub = 0.09, depth = 0.035, hook = 0 } = {}) => {
    const s = new THREE.Shape(), h = hook ? r * 0.2 : (r * 2.1) / teeth, n = teeth;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = TAU / n; const pts = hook ? [[-0.3, -h], [-0.02, 0.0], [0.05, 0], [0.12, -h]] : [[-0.27, -h], [-0.12, h * 0.9], [0.12, h * 0.9], [0.27, -h]]; for (const [k, d] of pts) { const x = Math.cos(a + k * w) * (r + d), y = Math.sin(a + k * w) * (r + d); if (i === 0 && k === pts[0][0]) s.moveTo(x, y); else s.lineTo(x, y); } }
    if (spokes) for (let i = 0; i < spokes; i++) { // openings between the spokes
      const o = new THREE.Path(), a0 = (i / spokes) * TAU + 0.12, a1 = ((i + 1) / spokes) * TAU - 0.12, R = r - h * 1.6 - r * 0.13, q = Math.max(hub * 1.5, r * 0.24), t = 0.12 * (R / q - 1) * 0.55;
      o.absarc(0, 0, R, a0, a1, false); o.absarc(0, 0, q, a1 - t, a0 + t, true); o.closePath(); s.holes.push(o);
    }
    return solid(s, depth, 0.004);
  };
  const train = layer('train', -0.08, 0.75, null), wheels = {}, Z = { barrel: 0, centre: 0.1, third: 0.2, fourth: 0.1, escape: 0 };
  for (const [id, w] of Object.entries(TRAIN)) {
    const g = new THREE.Group(); g.position.set(w.x, w.y, 0); train.add(g);
    const wheel = add(g, gear(w.teeth, w.r, id === 'barrel' ? { spokes: 0, depth: 0.05 } : id === 'escape' ? { hook: 1, spokes: 4, hub: 0.05 } : {}), id === 'barrel' ? gilt : id === 'escape' ? steel : brass, 0, 0, Z[id]);
    if (id === 'barrel') { add(wheel, disc(w.r * 0.86, 0.12), gilt, 0, 0, 0.06); add(wheel, disc(0.13, 0.2, 6), steel, 0, 0, 0.1); }
    let pinion = null;
    if (w.leaves) { const from = Z[{ centre: 'barrel', third: 'centre', fourth: 'third', escape: 'fourth' }[id]]; pinion = add(g, gear(w.leaves, w.pr, { spokes: 0, depth: 0.07 }), steel, 0, 0, from - 0.015); add(g, disc(0.022, 0.55, 16), steel, 0, 0, 0.08); add(g, disc(0.045, 0.02, 20), ruby, 0, 0, 0.35); }
    wheels[id] = { g, wheel, pinion };
  }
  // pallet fork and balance
  const fork = new THREE.Group(); { const mx = lerp(TRAIN.escape.x, BALANCE.x, 0.56), my = lerp(TRAIN.escape.y, BALANCE.y, 0.56); fork.position.set(mx, my, 0.02); fork.rotation.z = Math.atan2(BALANCE.y - TRAIN.escape.y, BALANCE.x - TRAIN.escape.x); train.add(fork); }
  const lever = new THREE.Group(); fork.add(lever); { const s = new THREE.Shape(); [[-0.12, -0.26], [-0.05, -0.27], [0.04, -0.05], [0.24, -0.025], [0.3, -0.05], [0.3, 0.05], [0.24, 0.025], [0.04, 0.05], [-0.05, 0.27], [-0.12, 0.26], [-0.05, 0]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); add(lever, solid(s, 0.03, 0.003), steel); for (const y of [-0.25, 0.25]) add(lever, new THREE.BoxGeometry(0.1, 0.045, 0.045), ruby, -0.12, y, 0.02); add(lever, disc(0.03, 0.2), steel, 0, 0, 0.02); }
  const balance = new THREE.Group(); balance.position.set(BALANCE.x, BALANCE.y, 0.22); train.add(balance);
  { const s = new THREE.Shape(); s.absarc(0, 0, BALANCE.r, 0, TAU); for (const a of [0, Math.PI]) { const o = new THREE.Path(); o.absarc(0, 0, BALANCE.r - 0.05, a + 0.13, a + Math.PI - 0.13, false); o.closePath(); s.holes.push(o); } add(balance, solid(s, 0.05, 0.006), gilt); for (let i = 0; i < 12; i++) add(balance, disc(0.018, 0.05, 12).rotateX(Math.PI / 2).rotateZ((i / 12) * TAU - Math.PI / 2), brass, Math.cos((i / 12) * TAU) * (BALANCE.r + 0.02), Math.sin((i / 12) * TAU) * (BALANCE.r + 0.02), 0.025); add(balance, disc(0.05, 0.03, 20), ruby, 0, 0, 0.1); }
  class Coil extends THREE.Curve { constructor() { super(); this.k = 1; } getPoint(t, p = new THREE.Vector3()) { const a = t * TAU * 6 * this.k, r = 0.05 + t * 0.2; return p.set(Math.cos(a) * r, Math.sin(a) * r, 0); } }
  const coils = Array.from({ length: 13 }, (_, i) => { const c = new Coil(); c.k = 1 + (i - 6) * 0.018; const m = add(train, new THREE.TubeGeometry(c, 260, 0.006, 4), blued, BALANCE.x, BALANCE.y, 0.33); m.castShadow = false; m.rotation.z = -TAU * 6 * c.k; return m; }); // the spring at each point of its breath

  const plate = layer('plate', -0.2, -0.35, 'Main plate');
  add(plate, disc(1.58, 0.08, 96), brushed); { const g = solid(new THREE.Shape().absarc(0, 0, 1.585, 0, TAU), 0.01); add(plate, g, rhodium, 0, 0, 0.035); for (const w of [...Object.values(TRAIN), BALANCE]) { add(plate, disc(0.075, 0.03, 24), steel, w.x, w.y, 0.045); add(plate, disc(0.05, 0.04, 24), ruby, w.x, w.y, 0.045); } for (const a of [0.35, 2.3, 4.3, 5.6]) { add(plate, disc(0.08, 0.06, 24), steel, Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0.05); const slot = add(plate, new THREE.BoxGeometry(0.13, 0.022, 0.01), blued, Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0.081); slot.rotation.z = a * 3; } }

  const body = layer('case', 0, -1.5, 'Case and strap');
  add(body, ring([[1.62, 0.2], [1.62, -0.3], [1.72, -0.36], [1.9, -0.24], [1.98, 0], [1.94, 0.2], [1.62, 0.2]]), steel);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const lug = add(body, new THREE.CapsuleGeometry(0.13, 0.5, 6, 16), steel, sx * 1.02, sy * 1.84, -0.1); lug.rotation.x = sy * 0.35; }
  const crown = add(body, gear(28, 0.2, { spokes: 0, depth: 0.2 }), steel, 1.97, 0, -0.02); crown.rotation.y = Math.PI / 2;
  const leather = new THREE.MeshStandardMaterial({ roughness: 0.75 }), thread = new THREE.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.9 });
  for (const dir of [1, -1]) { // the strap curls back, as if round a wrist
    const bend = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), a = y * 0.36, R = 1 / 0.36; p.setXYZ(i, p.getX(i) * (1 - y * 0.045), Math.sin(a) * (R + z), Math.cos(a) * (R + z) - R); } geo.computeVertexNormals(); return geo; };
    const g = new THREE.Group(); g.position.set(0, dir * 1.86, -0.16); if (dir < 0) g.rotation.z = Math.PI; body.add(g);
    add(g, bend(new THREE.BoxGeometry(1.72, 3.1, 0.15, 8, 30, 1).translate(0, 1.55, 0)), leather);
    for (const x of [-0.76, 0.76]) for (let i = 0; i < 20; i++) add(g, bend(new THREE.BoxGeometry(0.025, 0.09, 0.02, 1, 2, 1).translate(x, 0.12 + i * 0.15, 0.08)), thread).castShadow = false;
  }
  const back = layer('back', -0.34, -2.6, 'Case back');
  add(back, ring([[0, -0.07], [1.5, -0.07], [1.66, 0], [1.66, 0.05], [0, 0.05]]), steel); add(back, ring([[1.18, -0.075], [1.2, -0.09], [1.24, -0.09], [1.26, -0.075]]), blued);

  /* ---------- labels ---------- */
  const spots = [
    ...Object.values(layers).filter((l) => l.label).map((l) => ({ text: l.label, on: l.g, p: [0, l === layers.case ? -1.95 : -1.62, 0], step: 1 })),
    { text: 'Wheels and balance', on: train, p: [0, -1.4, 0], step: 1 },
    { text: 'Barrel', on: wheels.barrel.g, p: [0.2, 0.55, 0], step: 2, up: 1 }, { text: 'Centre', on: wheels.centre.g, p: [-0.45, 0.4, 0.1], step: 2, up: 1 }, { text: 'Third', on: wheels.third.g, p: [0.42, 0.1, 0.2], step: 2, up: 1 }, { text: 'Fourth', on: wheels.fourth.g, p: [0.1, -0.4, 0.1], step: 2 }, { text: 'Escape', on: wheels.escape.g, p: [-0.1, -0.27, 0], step: 2 },
    { text: 'Balance', on: balance, p: [0, 0.36, 0], step: 3, up: 1 }, { text: 'Hairspring', on: balance, p: [-0.2, -0.05, 0.1], step: 3 }, { text: 'Pallet fork', on: fork, p: [0, 0, 0], step: 3, up: 1 }, { text: 'Escape wheel', on: wheels.escape.g, p: [0, -0.28, 0], step: 3 },
  ];
  for (const s of spots) { s.el = document.createElement('span'); s.el.textContent = s.text; s.el.className = s.up ? 'above' : 'below'; tagBox.append(s.el); }

  /* ---------- poses for each step: how open, where to look, how close, tilt ---------- */
  const wide = [
    { open: 0, look: [0, 0, 0], dist: 17, rx: -0.12, ry: -0.42 }, { open: 1, look: [0, 0, 0.9], dist: 21, rx: 0.3, ry: -1.02 },
    { open: 1, look: [0, -0.1, 0.75], dist: 8.6, rx: -0.3, ry: -0.3, clear: 1 }, { open: 1, look: [-0.72, -0.68, 0.9], dist: 4.6, rx: -0.45, ry: -0.2, clear: 1 }, { open: 0, look: [0, 0, 0], dist: 16, rx: -0.2, ry: -0.3 },
  ];
  const tall = [
    { open: 0, look: [0, 0, 0], dist: 25, rx: 0.12, ry: -0.35 }, { open: 1, look: [0, 0, 0.9], dist: 36, rx: -1.12, ry: 0, rz: 0 },
    { open: 1, look: [0, -0.1, 0.75], dist: 15, rx: 0.3, ry: -0.2, clear: 1 }, { open: 1, look: [-0.72, -0.68, 0.9], dist: 8, rx: 0.4, ry: -0.15, clear: 1 }, { open: 0, look: [0, 0, 0], dist: 30, rx: 0.2, ry: -0.3 },
  ];
  let narrow = false, w = 1, h = 1, step = 0, seen = 0, speed = 1, extra = 0, last = performance.now(), before = last, held = null, spin = 0, tip = 0;
  function resize() { w = canvas.clientWidth; h = canvas.clientHeight; narrow = innerWidth <= 860; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; if (narrow) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.setViewOffset(w, h, -w * 0.17, 0, w, h); }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  addEventListener('pointerdown', (e) => { if (e.button || e.pointerType === 'touch' || e.target.closest('button, a, label')) return; held = e.clientX; document.body.style.cursor = 'grabbing'; });
  addEventListener('pointermove', (e) => { if (held === null) return; spin += (e.clientX - held) * 0.007; tip = clamp(tip + e.movementY * 0.004, -0.8, 0.8); held = e.clientX; });
  addEventListener('pointerup', () => { held = null; document.body.style.cursor = ''; });
  let tx = 0; // one finger sideways turns it, up and down still scrolls
  addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true }); addEventListener('touchmove', (e) => { const x = e.touches[0].clientX; spin += (x - tx) * 0.008; tx = x; }, { passive: true });

  const v = new THREE.Vector3(), smooth = (k) => k * k * (3 - 2 * k), pose = {};
  function frame(now) {
    const dt = Math.min((now - before) / 1000, 0.05); before = now; extra += (speed - 1) * dt;
    // time, from this device's clock
    const d = new Date(), s = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000 + extra, b = speed > 1 || calm ? (calm && speed === 1 ? Math.floor(s) : s) : beat(s);
    const a = anglesAt(b); for (const id in wheels) { wheels[id].wheel.rotation.z = a[id].wheel; if (wheels[id].pinion) wheels[id].pinion.rotation.z = a[id].pinion; }
    hourHand.rotation.z = (-b / 43200) * TAU; minHand.rotation.z = (-b / 3600) * TAU; secHand.rotation.z = (-b / 60) * TAU;
    const swing = calm ? 0.4 : Math.sin(s * BEATS * Math.PI); balance.rotation.z = swing * 2.6; coils.forEach((c, i) => { c.visible = i === Math.round(6 + swing * 6); }); lever.rotation.z = clamp(Math.cos(s * BEATS * Math.PI) * 5, -1, 1) * 0.13;

    // glide between the poses of the two nearest steps
    seen += (step - seen) * (calm ? 1 : 1 - Math.exp(-dt * 6));
    const P = narrow ? tall : wide, i = Math.min(Math.floor(seen), P.length - 2), k = smooth(clamp(seen - i, 0, 1)), A = P[i], B = P[i + 1];
    for (const n of ['open', 'dist', 'rx', 'ry']) pose[n] = lerp(A[n], B[n], k); const clear = lerp(A.clear ?? 0, B.clear ?? 0, k), home = Math.round(seen) !== lastStep; if (home) lastStep = Math.round(seen);
    if (held === null) { spin *= Math.exp(-dt * (home ? 20 : 0.25)); tip *= Math.exp(-dt * 0.25); }
    for (const n in layers) { const l = layers[n]; l.g.position.z = lerp(l.z, l.out, pose.open); }
    layers.train.g.scale.z = lerp(0.36, 1, pose.open); layers.plate.g.position.z += clear * 0.75; // flat enough to fit under the dial when closed
    // for the close-ups, lift the front half out of the way
    for (const n of ['glass', 'bezel', 'hands', 'dial']) { layers[n].g.position.y = clear * 7; layers[n].g.visible = clear < 0.97; }
    whole.rotation.set((narrow ? pose.rx : -pose.rx) + tip, pose.ry + spin, 0);
    v.set(lerp(A.look[0], B.look[0], k), lerp(A.look[1], B.look[1], k), lerp(A.look[2], B.look[2], k)).applyEuler(whole.rotation);
    camera.position.set(v.x, v.y, v.z + pose.dist * Math.max(1, narrow ? 0.46 / camera.aspect : 1.5 / camera.aspect)); camera.lookAt(v); mat.position.z = -4.2 + Math.min(0, v.z);
    renderer.render(scene, camera);

    const near = Math.round(seen), settled = Math.abs(seen - near) < 0.18, placed = [];
    for (const q of spots) {
      const on = settled && q.step === near; q.el.style.opacity = on ? 1 : 0; if (!on) continue;
      q.on.updateWorldMatrix(true, false); v.set(...q.p); if (q.on === balance) v.applyAxisAngle(new THREE.Vector3(0, 0, 1), -balance.rotation.z); v.applyMatrix4(q.on.matrixWorld).project(camera);
      q.w ??= q.el.offsetWidth;
      if (narrow && near === 1) { // stacked upright on a phone, so the names go down the left side
        v.setFromMatrixPosition(q.on.matrixWorld).project(camera); q.el.style.setProperty('--stem', '0px'); q.el.style.transform = `translate(8px, ${(((1 - v.y) / 2) * h - 12).toFixed(1)}px)`; continue;
      }
      let stem = 22; const x = clamp(((v.x + 1) / 2) * w - q.w / 2, 6, w - q.w - 6), y0 = ((1 - v.y) / 2) * h;
      const top = () => (q.up ? y0 - stem - 24 : y0 + stem); // step past any label already there
      while (placed.some((o) => x < o.x + o.w + 6 && x + q.w + 6 > o.x && Math.abs(top() - o.y) < 27)) stem += 9;
      placed.push({ x, y: top(), w: q.w }); q.el.style.setProperty('--stem', `${stem}px`); q.el.style.transform = `translate(${x.toFixed(1)}px, ${top().toFixed(1)}px)`;
    }
    requestAnimationFrame(frame);
  }
  let lastStep = 0;
  requestAnimationFrame(frame);
  return { to(n) { step = n; }, dial, strap(c) { leather.color.set(c); }, speed(n) { speed = n; if (n === 1) extra = 0; } };
}
