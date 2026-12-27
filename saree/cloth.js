import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GW, GH, motifOf } from './weaves.js';

const W = 2.1, H = 3.15, NX = 42, NY = 60, COLS = NX + 1, N = COLS * (NY + 1);
const PEG_EVERY = 7, GATHER = 0.77, WALL_Z = -0.62, FLOOR_Y = -3.62;

/** The cloth itself: points joined by threads, moved with verlet steps. */
function createSim() {
  const p = new Float32Array(N * 3), q = new Float32Array(N * 3), pinned = new Uint8Array(N);
  const anchor = new Float32Array(COLS * 3);
  const at = (i, j) => j * COLS + i;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const k = at(i, j) * 3;
    p[k] = (i / NX - 0.5) * W * GATHER;
    p[k + 1] = (-j / NY) * H;
    p[k + 2] = Math.sin((i / PEG_EVERY) * Math.PI * 2) * 0.09;
    if (j === 0) { anchor.set(p.subarray(k, k + 3), i * 3); if (i % PEG_EVERY === 0) pinned[at(i, 0)] = 1; }
  }
  q.set(p);
  const links = [];
  const dx = W / NX, dy = H / NY;
  const link = (i, j, a, b, stiff) => { if (i + a <= NX && i + a >= 0 && j + b <= NY) links.push([at(i, j), at(i + a, j + b), Math.hypot(a * dx, b * dy), stiff]); };
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    link(i, j, 1, 0, 1); link(i, j, 0, 1, 1); link(i, j, 1, 1, 0.35); link(i, j, -1, 1, 0.35); link(i, j, 2, 0, 0.12); link(i, j, 0, 2, 0.12);
  }
  const A = Int32Array.from(links, (l) => l[0] * 3), Bi = Int32Array.from(links, (l) => l[1] * 3);
  const rest = Float32Array.from(links, (l) => l[2]), stiff = Float32Array.from(links, (l) => l[3]);
  const inv = Float32Array.from(pinned, (v) => (v ? 0 : 1));

  function step(dt, t, wind, grab) {
    const g = -9 * dt * dt;
    for (let n = 0; n < N; n++) {
      if (pinned[n]) continue;
      const k = n * 3, x = p[k], y = p[k + 1], z = p[k + 2];
      const drop = -y / H;
      const push = (Math.sin(x * 1.7 - t * 1.9 + y * 0.9) * 0.6 + Math.sin(x * 3.9 + t * 2.7 - y * 2.3) * 0.4 + 0.25) * wind * drop;
      p[k] += (x - q[k]) * 0.982 + push * 0.35 * dt * dt;
      p[k + 1] += (y - q[k + 1]) * 0.982 + g;
      p[k + 2] += (z - q[k + 2]) * 0.982 + push * dt * dt;
      q[k] = x; q[k + 1] = y; q[k + 2] = z;
    }
    for (let it = 0; it < 9; it++) {
      if (grab) for (const [n, w, ox, oy, oz] of grab.points) {
        if (pinned[n]) continue;
        const k = n * 3, s = 0.5 * w;
        p[k] += (grab.x + ox - p[k]) * s; p[k + 1] += (grab.y + oy - p[k + 1]) * s; p[k + 2] += (grab.z + oz - p[k + 2]) * s;
      }
      for (let c = 0; c < A.length; c++) {
        const a = A[c], b = Bi[c], ia = inv[a / 3], ib = inv[b / 3], sum = ia + ib;
        if (!sum) continue;
        const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
        const len = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = ((len - rest[c]) / len / sum) * stiff[c];
        p[a] += x * f * ia; p[a + 1] += y * f * ia; p[a + 2] += z * f * ia;
        p[b] -= x * f * ib; p[b + 1] -= y * f * ib; p[b + 2] -= z * f * ib;
      }
    }
    // nothing hangs further from the line than its own length, or goes through the wall or floor
    for (let j = 1; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const k = at(i, j) * 3, a = i * 3, far = (j / NY) * H * 1.03 + 0.05;
      const x = p[k] - anchor[a], y = p[k + 1] - anchor[a + 1], z = p[k + 2] - anchor[a + 2], d = Math.hypot(x, y, z);
      if (d > far) { const s = far / d; p[k] = anchor[a] + x * s; p[k + 1] = anchor[a + 1] + y * s; p[k + 2] = anchor[a + 2] + z * s; }
      if (p[k + 2] < WALL_Z + 0.03) { p[k + 2] = WALL_Z + 0.03; q[k] += (p[k] - q[k]) * 0.4; q[k + 1] += (p[k + 1] - q[k + 1]) * 0.4; }
      if (p[k + 1] < FLOOR_Y + 0.02) p[k + 1] = FLOOR_Y + 0.02;
    }
  }
  return { p, q, pinned, at, step };
}

function wallTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#a6c8cf'; g.fillRect(0, 0, 1024, 1024);
  // old limewash: broad brush patches in slightly different blues
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    g.fillStyle = ['#b4d2d6', '#98bdc6', '#a0c6ca', '#bcd6d5'][i % 4]; g.globalAlpha = 0.09;
    g.save(); g.translate(rnd() * 1024, rnd() * 1024); g.rotate((rnd() - 0.5) * 0.7); g.beginPath(); g.ellipse(0, 0, 30 + rnd() * 120, 12 + rnd() * 44, 0, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(4, 2);
  return t;
}

export function createCloth(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;
  const sun = new THREE.DirectionalLight('#fff0d8', 2.15);
  sun.position.set(-3.2, 2.6, 4.6); sun.target.position.set(0, -1.6, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
  scene.add(sun, sun.target);

  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  add(new THREE.PlaneGeometry(24, 12), new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 1 }), 0, FLOOR_Y + 6, WALL_Z);
  add(new THREE.PlaneGeometry(24, 8), new THREE.MeshStandardMaterial({ color: '#8a2d20', roughness: 0.55 }), 0, FLOOR_Y, WALL_Z + 4).rotation.x = -Math.PI / 2;
  add(new THREE.BoxGeometry(24, 0.2, 0.05), new THREE.MeshStandardMaterial({ color: '#8a2d20', roughness: 0.7 }), 0, FLOOR_Y + 0.1, WALL_Z + 0.02);
  const rope = add(new THREE.CylinderGeometry(0.012, 0.012, 24, 8), new THREE.MeshStandardMaterial({ color: '#d9c7a0', roughness: 1 }), 0, 0.03, 0);
  rope.rotation.z = Math.PI / 2; rope.castShadow = true;

  const sim = createSim();
  const pegMat = new THREE.MeshStandardMaterial({ color: '#c58f4e', roughness: 0.8 });
  for (let i = 0; i <= NX; i += PEG_EVERY) add(new THREE.BoxGeometry(0.045, 0.17, 0.07), pegMat, sim.p[i * 3], 0.01, sim.p[i * 3 + 2]).castShadow = true;

  /* ---------- the cloth's look: old saree and new saree, with the dye front between them ---------- */
  const texture = (weave) => weave.tex ??= (() => {
    const c = document.createElement('canvas'); c.width = GW * 4; c.height = GH * 4;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(weave.grid, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  })();
  const u = { k: { value: 1 }, wet: { value: 0 }, from: { value: new THREE.Vector2(0.5, 0.45) } };
  for (const s of ['A', 'B']) { u['t' + s] = { value: null }; for (const c of ['g', 'b', 'm']) u[c + s] = { value: new THREE.Color() }; }
  const mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.72, sheen: 0.1, sheenRoughness: 0.5, sheenColor: '#ffffff' });
  mat.defines.USE_UV = '';
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tA, tB; uniform vec3 gA, bA, mA, gB, bB, mB; uniform float k, wet; uniform vec2 from;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        vec4 cloth(vec4 t, vec3 g, vec3 b, vec3 m){
          vec3 c = mix(mix(g, b, t.g), m, t.r);
          return vec4(mix(c, vec3(.86, .43, .1), t.b), t.b); }`)
      .replace('#include <map_fragment>', `
        vec2 thread = vUv * vec2(${GW}., ${GH}.);
        if (vUv.y < .022 && fract(thread.x / 5.) > .5) discard;
        // dye runs further along single threads than it does across them
        vec2 q = (vUv - from) * vec2(${(W / H).toFixed(3)}, 1.);
        float edge = nn(vUv*vec2(9., 13.))*.16 + nn(vUv*vec2(150., 12.))*.05 + nn(vUv*vec2(9., 210.))*.05;
        float gone = k * 1.55 - length(q) - edge;
        float m = smoothstep(0., .035, gone);
        vec4 look = mix(cloth(texture2D(tA, vUv), gA, bA, mA), cloth(texture2D(tB, vUv), gB, bB, mB), m);
        float rim = m * (1. - smoothstep(0., .12, gone)) * step(k, .999);
        float damp = max(m * wet, rim);
        look.rgb *= 1. - .34 * damp;
        // over and under, only when close enough to see single threads
        thread *= 2.; vec2 wv = fwidth(thread); float close = 1. - smoothstep(.25, .8, max(wv.x, wv.y));
        float over = mod(floor(thread.x) + floor(thread.y), 2.);
        float round_ = over > .5 ? sin(3.1416 * fract(thread.x)) : sin(3.1416 * fract(thread.y));
        look.rgb *= mix(1., (.68 + .42 * round_) * (over > .5 ? 1.06 : .92), close);
        diffuseColor.rgb = look.rgb;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .36, max(look.a, damp * .7));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = look.a * .55;');
  };
  const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
  const pos = new THREE.BufferAttribute(sim.p, 3); pos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);

  let queue = false;
  function show({ weave, dye, border }) {
    // if the last dye had mostly soaked in, it becomes the cloth we dye over
    if (u.k.value > 0.45) for (const s of ['t', 'g', 'b', 'm']) { const a = u[s + 'A'], b = u[s + 'B']; if (s === 't') a.value = b.value; else a.value.copy(b.value); }
    u.tB.value = texture(weave); u.gB.value.set(dye); u.bB.value.set(border); u.mB.value.set(motifOf(dye, border));
    if (calm || !u.tA.value) {
      u.tA.value = u.tB.value; for (const s of ['g', 'b', 'm']) u[s + 'A'].value.copy(u[s + 'B'].value);
      u.k.value = 1; u.wet.value = 0;
    } else { u.k.value = 0; u.wet.value = 1; queue = true; }
  }

  /* ---------- pulling ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1)), hit = new THREE.Vector3();
  const spot = new THREE.Vector3(0.45, -1.7, 0);
  let grab = null, last = null;
  const aim = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, camera); };
  const onPlane = (z) => { plane.constant = -z; return ray.ray.intersectPlane(plane, hit); };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    aim(e); geo.computeBoundingSphere();
    const h = ray.intersectObject(mesh)[0];
    if (!h) return;
    u.k.value >= 1 && u.from.value.copy(h.uv);
    nextFrom = h.uv.clone(); spot.copy(h.point);
    const points = [];
    for (let n = 0; n < N; n++) {
      const x = sim.p[n * 3] - h.point.x, y = sim.p[n * 3 + 1] - h.point.y, z = sim.p[n * 3 + 2] - h.point.z, d = Math.hypot(x, y, z);
      if (d < 0.2) points.push([n, 1 - d / 0.2, x, y, z]);
    }
    grab = { points, x: h.point.x, y: h.point.y, z: h.point.z, base: h.point.z };
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('held');
  });
  let nextFrom = null;
  canvas.addEventListener('pointermove', (e) => {
    aim(e);
    if (grab) {
      const z = Math.min(grab.base + 0.35, 0.8);
      if (onPlane(z)) { grab.x = hit.x; grab.y = Math.max(hit.y, FLOOR_Y + 0.1); grab.z = z; }
      return;
    }
    if (!onPlane(0)) return;
    // passing a hand over the cloth stirs it a little
    if (last && !calm) {
      const vx = THREE.MathUtils.clamp(hit.x - last.x, -0.2, 0.2), sp = Math.min(Math.hypot(hit.x - last.x, hit.y - last.y), 0.2);
      for (let n = COLS; n < N; n++) {
        const k = n * 3, d = Math.hypot(sim.p[k] - hit.x, sim.p[k + 1] - hit.y);
        if (d < 0.4) { const f = (1 - d / 0.4) * 0.045; sim.q[k] -= vx * f; sim.q[k + 2] += sp * f; }
      }
    }
    last = { x: hit.x, y: hit.y };
  });
  const drop = () => { grab = null; canvas.classList.remove('held'); };
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, drop);
  canvas.addEventListener('pointerleave', () => { last = null; });

  /* ---------- the loop ---------- */
  let near = 0, nearTo = 0, gustT = -9, clock = 0, before = performance.now(), left = 0, dist = 10;
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), c0 = new THREE.Vector3(0, -1.72, 0);
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const t = Math.tan((camera.fov * Math.PI) / 360);
    dist = Math.max(4.25 / 2 / t, 2.35 / 2 / t / camera.aspect);
  }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  const STEP = 1 / 60;
  for (let i = 0; i < 90; i++) sim.step(STEP, i * STEP, 0.6, null);

  function frame(now) {
    const dt = Math.min((now - before) / 1000, 0.05); before = now; clock += dt;
    if (queue) { queue = false; if (nextFrom) u.from.value.copy(nextFrom); }
    if (u.k.value < 1) u.k.value = Math.min(1, u.k.value + dt / 2.8);
    else u.wet.value = Math.max(0, u.wet.value - dt / 3);
    const g = clock - gustT, gust = g < 3.4 ? Math.sin((g / 3.4) * Math.PI) ** 2 * (calm ? 3 : 15) : 0;
    const wind = (calm ? 0 : 0.9 + 0.5 * Math.sin(clock * 0.37)) + gust;
    left += dt;
    for (let n = 0; left >= STEP && n < 3; n++, left -= STEP) sim.step(STEP, clock, wind, grab);
    if (left > STEP) left = 0;
    pos.needsUpdate = true; geo.computeVertexNormals();
    near += (nearTo - near) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    look.lerpVectors(c0, spot, near);
    eye.copy(look); eye.z += dist + (1.35 - dist) * near; eye.y += 0.25 * (1 - near);
    camera.position.copy(eye); camera.lookAt(look);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { show, gust() { gustT = clock; }, closer(on) { nearTo = on ? 1 : 0; } };
}
