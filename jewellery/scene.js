import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CUT, dress, gemMaterial, reach, shape } from './gem.js';
import { BANDS, CUTS, METALS, STONES } from './options.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

export function createScene(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60); scene.background = new THREE.Color('#041611'); scene.fog = new THREE.Fog('#041611', 9, 24);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.45, 2.4);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  /* ---------- light: lamps for the metal to mirror, and the firefly ---------- */
  const room = new THREE.Scene(), lamps = []; room.background = new THREE.Color('#2c4038');
  for (const [x, y, z, w, h, k] of [[-3, 5, 3, 3, 1.6, 9], [5, 3, 2, 1, 4, 8], [0, 5.5, -3, 5, 0.9, 7], [-5.5, 0.6, 2, 0.8, 5, 6], [1, 2, 6, 0.8, 2.6, 4], [3, -4, 3, 3, 0.8, 1.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4df').multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); lamps.push(m); }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.012).texture;
  const fly = V(-1, 1.4, 2), light = { uFly: { value: fly }, uLamp: { value: 1 } }, glow = new THREE.PointLight('#e4f58a', 9, 0, 1.5); scene.add(glow);
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const g = dot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.4, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const spark = new THREE.CanvasTexture(dot), me = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: new THREE.Color('#e9ff70').multiplyScalar(3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); me.scale.setScalar(0.3); scene.add(me);
  const others = Array.from({ length: 26 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: '#d9f25c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.userData = { x: (Math.random() - 0.5) * 13, y: Math.random() * 6 - 2.5, z: -2.5 - Math.random() * 6, k: i * 1.7 }; s.scale.setScalar(0.12 + Math.random() * 0.1); scene.add(s); return s; });

  /* ---------- leaves that only show when the light comes near ---------- */
  { const n = 28, m = 60, pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = (i / n) * 2 - 1, w = 0.62 * Math.sin(Math.PI * t ** 0.75) ** 0.8, rib = 0.018 * Math.sin((t * 34 - Math.abs(a) * 5) * 2); pos.push(a * w, t * 4.2, Math.abs(a) * w * 0.35 + rib * Math.min(1, Math.abs(a) * 4) - t * t * 1.5); if (i < n && j < m) { const p = j * (n + 1) + i, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const green = new THREE.MeshStandardMaterial({ color: '#1f7a4c', roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.1 });
    for (const [x, y, z, r, s] of [[-4.6, -3.4, -2.6, -0.5, 1.2], [-3.2, -3.6, -4, 0.15, 1.35], [-1.4, -3.5, -3.4, -0.2, 1.05], [0.6, -3.7, -4.4, 0.25, 1.4], [2.4, -3.5, -3, -0.35, 1.2], [4.2, -3.4, -3.6, 0.3, 1.3], [-6, -2.6, -5, -0.7, 1.4], [6, -2.8, -4.6, 0.7, 1.4], [-2.2, 3.9, -4.2, 2.8, 1.1], [3.4, 4.1, -4.4, 3.5, 1.2]]) { const o = new THREE.Mesh(g, green); o.position.set(x, y, z); o.rotation.set(0.12, r * 0.6, -r); o.scale.setScalar(s); scene.add(o); } }

  /* ---------- the ring: finger hole of radius 1 ---------- */
  const ring = new THREE.Group(), turn = new THREE.Group(); turn.add(ring); scene.add(turn);
  const metal = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.16, envMapIntensity: 1.15 }), gem = gemMaterial(light), tiny = gemMaterial(light); dress(tiny, CUT.round, STONES[0], 0.1);
  const shapes = Object.fromEntries(Object.entries(CUT).map(([k, f]) => [k, shape(f)])), stone = new THREE.Mesh(shapes.round, gem);
  let parts = []; const add = (geo, m = metal) => { const o = new THREE.Mesh(geo, m); ring.add(o); parts.push(o); return o; };
  const sheet = (nu, nv, f) => { const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p.x, p.y, p.z); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } return g; };
  const wire = (pts, r, closed = false, tip = 1) => { const c = new THREE.CatmullRomCurve3(pts, closed), fr = c.computeFrenetFrames(64, closed); return sheet(16, 64, (a, t) => { const i = Math.round(t * 64), k = a * TAU, w = r * lerp(1, tip, t); return c.getPoint(t).addScaledVector(fr.normals[i], Math.cos(k) * w).addScaledVector(fr.binormals[i], Math.sin(k) * w); }); };
  const ball = (p, r) => { add(new THREE.SphereGeometry(r, 18, 14)).position.copy(p); };

  function make({ cut, carat, band }) {
    parts.forEach((o) => { ring.remove(o); if (o.geometry !== shapes.round) o.geometry.dispose(); }); parts = [];
    const id = CUTS[cut].id, f = CUT[id], r = 0.39 * Math.cbrt(carat) * (id === 'step' ? 0.86 : 1), y = 1.1 + r * 0.86, style = BANDS[band].id;
    stone.geometry = shapes[id]; stone.scale.setScalar(r); stone.position.set(0, y, 0); ring.add(stone); dress(gem, f, null, r * 2.4);
    if (style === 'twist') for (const s of [0, Math.PI]) add(sheet(20, 420, (a, t) => { const th = t * TAU, w = th * 13 + s, R = 1.085 + Math.cos(w) * 0.052, z = Math.sin(w) * 0.07, k = a * TAU, q = 0.062; return V(Math.cos(th) * (R + Math.cos(k) * q), Math.sin(th) * (R + Math.cos(k) * q), z + Math.sin(k) * q); }));
    else add(sheet(40, 240, (a, t) => { const th = t * TAU + Math.PI / 2, up = Math.max(0, Math.sin(th)) ** 3, w = lerp(0.15, 0.105, up), k = a * TAU, c = Math.cos(k), s = Math.sin(k), R = 1 + (c > 0 ? 0.05 + (style === 'set' ? 0.055 * Math.abs(c) ** 0.3 : 0.085 * c) : 0.05 + 0.05 * c); return V(Math.cos(th) * R, Math.sin(th) * R, Math.sign(s) * Math.abs(s) ** 0.75 * w); }));
    // claws, following the edge of the stone
    const edge = (a, k = 1) => { const d = reach(f, a) * r * k; return [Math.cos(a) * d, Math.sin(a) * d]; }, g = id === 'step' ? 0.64 : id === 'oval' ? 0.66 : Math.PI / 4;
    for (const a of [g, Math.PI - g, Math.PI + g, TAU - g]) { const [x, z] = edge(a), at = (k, h) => V(x * k, h, z * k); add(wire([at(0.3, 1.03), at(0.62, y - r * 0.55), at(0.96, y - r * 0.16), at(1.045, y + r * 0.03), at(0.97, y + r * 0.13), at(0.86, y + r * 0.2)], 0.034, false, 0.75)); ball(at(0.86, y + r * 0.2), 0.0262); ball(at(0.3, 1.03), 0.04); }
    for (const [k, h, w] of [[0.76, y - r * 0.36, 0.022], [0.44, y - r * 0.72, 0.024]]) add(wire(Array.from({ length: 48 }, (_, i) => { const [x, z] = edge((i / 48) * TAU, k); return V(x, h, z); }), w, true));
    if (style === 'set') { const n = 9, at = []; for (const s of [1, -1]) for (let i = 0; i < n; i++) at.push(Math.PI / 2 + s * (0.42 + i * 0.125)); at.push(-Math.PI / 2); const o = new THREE.InstancedMesh(shapes.round, tiny, at.length), M = new THREE.Matrix4(); at.forEach((th, i) => { M.compose(V(Math.cos(th), Math.sin(th), 0).multiplyScalar(1.105), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), th - Math.PI / 2), V(0.056, 0.056, 0.056)); o.setMatrixAt(i, M); if (i < n * 2) for (const z of [-0.05, 0.05]) { const t2 = th + 0.0625; ball(V(Math.cos(t2) * 1.11, Math.sin(t2) * 1.11, z), 0.0155); } }); ring.add(o); parts.push(o); }
    wake();
  }

  /* ---------- holding the light, turning the ring ---------- */
  let yaw = 0.2, pitch = 0.5, toYaw = 0.62, toPitch = 0.78, last = 0, raf = 0, seen = true, drag = null, hold = null, idle = 0, lamp = 1, toLamp = 1, spread = 1, off = 0, lift = 0;
  const want = V(), ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), -1.7);
  const point = (e) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera); hold = ray.ray.intersectPlane(plane, V()); idle = 0; wake(); };
  canvas.addEventListener('pointerdown', (e) => { point(e); drag = { x: e.clientX, y: e.clientY, yaw: toYaw, pitch: toPitch, touch: e.pointerType === 'touch' }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { point(e); if (!drag) return; toYaw = drag.yaw + (e.clientX - drag.x) * 0.009; if (!drag.touch) toPitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.007, -0.5, 1.5); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; }); canvas.addEventListener('pointerleave', () => { if (!drag) idle = 3; });

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const wide = innerWidth > 860, dpr = Math.min(devicePixelRatio, wide ? 1.75 : 2); renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; const t = Math.tan((13 * Math.PI) / 180), d = Math.max(3.1 / (2 * t * (wide ? 0.8 : 0.6)), 2.9 / (2 * t * camera.aspect * (wide ? 0.44 : 0.86))); camera.position.set(0, 0.25, d); camera.lookAt(0, 0.25, 0); spread = wide ? 1 : 0.5; off = wide ? (innerWidth < 1100 ? 0.12 : 0.03) : 0; lift = wide ? 0 : 0.15;
    camera.setViewOffset(w, h, w * off, h * lift, w, h); camera.updateProjectionMatrix(); wake();
  }
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000, k = 1 - Math.exp(-dt * 6); last = now; idle += dt;
    if (!drag && !calm && idle > 4) toYaw += dt * 0.12;
    yaw += (toYaw - yaw) * k; pitch += (toPitch - pitch) * k; lamp += (toLamp - lamp) * (1 - Math.exp(-dt * 3)); turn.rotation.x = pitch; ring.rotation.y = yaw; turn.position.y = -0.25;
    if (hold && idle < 3) want.copy(hold); else want.set(Math.sin(t * 0.7) * 1.5 * spread, 0.75 + Math.sin(t * 1.1) * 0.75, 1.7);
    fly.lerp(want, 1 - Math.exp(-dt * (idle < 3 ? 10 : 2))); const beat = calm ? 1 : 0.88 + 0.12 * Math.sin(t * 5); glow.position.copy(fly); glow.intensity = 9 * beat; me.position.copy(fly);
    light.uLamp.value = lamp; scene.environmentIntensity = lerp(0.1, 1, lamp);
    for (const s of others) { const u = s.userData, w = calm ? u.k : t * 0.35 + u.k; s.position.set(u.x * spread + Math.sin(w) * 0.6, u.y + Math.sin(w * 1.6) * 0.35, u.z); s.material.opacity = calm ? 0.7 : Math.max(0.04, Math.sin(t * 1.3 + u.k * 0.35)) ** 2; } // they blink almost together, as real ones do
    composer.render(); if (seen && !document.hidden && (!calm || idle < 2 || Math.abs(toLamp - lamp) > 0.01)) wake();
  }
  function wake() { raf ||= requestAnimationFrame(frame); }
  new ResizeObserver(size).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas); document.addEventListener('visibilitychange', wake); size();
  return { make, stone(i) { dress(gem, [], STONES[i], gem.uniforms.uSize.value); idle = 0; wake(); }, metal(i) { metal.color.set(METALS[i].c); metal.roughness = METALS[i].rough; idle = 0; wake(); }, lamp(on) { toLamp = on ? 1 : 0; wake(); } };
}
