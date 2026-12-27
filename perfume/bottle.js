import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const R = 1.62, STRAIGHT = 1.05, DEPTH = 0.8; // a dome on a short straight base, like a sun on the horizon
const FLOOR = -2.05;
const BACK_Z = -2.2;

function domeShape(r, straight, corner) {
  const s = new THREE.Shape();
  s.moveTo(-r + corner, 0);
  s.lineTo(r - corner, 0);
  s.quadraticCurveTo(r, 0, r, corner);
  s.lineTo(r, straight);
  s.absarc(0, straight, r, 0, Math.PI, false);
  s.lineTo(-r, corner);
  s.quadraticCurveTo(-r, 0, -r + corner, 0);
  return s;
}

/** Draws the bottle in `canvas`. show(look) repaints the room; spray() puffs the mist. */
export function createBottle(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(-3, 5, 6);
  scene.add(key);

  /* ---------- the room: two painted sheets, one dissolving into the other like mist ---------- */
  const sheets = [0, 1].map(() => {
    const c = document.createElement('canvas');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return { c, t };
  });
  const room = new THREE.ShaderMaterial({
    uniforms: { a: { value: sheets[0].t }, b: { value: sheets[1].t }, k: { value: 0 }, aspect: { value: 1 }, from: { value: new THREE.Vector2(0.5, 0.75) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D a, b; uniform float k, aspect; uniform vec2 from;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 q = (vUv - from) * vec2(aspect, 1.);
        float cloud = n(q*4. + k*1.5)*.6 + n(q*9. - k)*.28 + n(q*21.)*.12;
        float reach = k * (aspect*.5 + 1.5);
        float m = smoothstep(0., .45, reach - length(q) - cloud*.6);
        gl_FragColor = mix(texture2D(a, vUv), texture2D(b, vUv), m);
        #include <colorspace_fragment>
      }`,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), room);
  wall.position.z = BACK_Z;
  scene.add(wall);

  /* ---------- the glass. The liquid is tinted inside the glass shader, so the word still shows through it ---------- */
  const bottle = new THREE.Group();
  bottle.position.y = FLOOR;
  scene.add(bottle);
  const bevel = 0.2;
  const glassGeo = new THREE.ExtrudeGeometry(domeShape(R - bevel, STRAIGHT, 0.3), { depth: DEPTH - bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 10, curveSegments: 64 });
  glassGeo.translate(0, bevel, -(DEPTH - bevel) / 2);
  const liquid = { top: { value: new THREE.Color() }, heart: { value: new THREE.Color() }, base: { value: new THREE.Color() }, slosh: { value: 0 }, time: { value: 0 } };
  const glass = new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 1.5, ior: 1.42, roughness: 0.02, dispersion: 1.5, envMapIntensity: 0.9 });
  glass.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lTop: liquid.top, lHeart: liquid.heart, lBase: liquid.base, slosh: liquid.slosh, lTime: liquid.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp, vLv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLv = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp, vLv; uniform vec3 lTop, lHeart, lBase; uniform float slosh, lTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ld = normalize(vLv);
        vec2 lq = vLp.xy - ld.xy / max(abs(ld.z), .35) * .4; // look a little way into the glass
        float inR = ${(R - 0.24).toFixed(2)}, cy = ${(STRAIGHT + bevel).toFixed(2)};
        vec2 lc2 = abs(lq - vec2(0., (cy + 1.3) * .5)) - vec2(inR, (cy + .7) * .5) + .22; // runs past cy so only the bottom corners round
        float side = lq.y > cy ? length(lq - vec2(0., cy)) - inR : length(max(lc2, 0.)) + min(max(lc2.x, lc2.y), 0.) - .22;
        float inside = smoothstep(.02, -.02, side);
        float level = 2.02 + slosh * lq.x + sin(lq.x * 5. + lTime * 5.) * abs(slosh) * .12;
        vec3 lc = mix(lBase, lHeart, smoothstep(.45, 1.15, lq.y));
        lc = mix(lc, lTop, smoothstep(1.2, 1.95, lq.y));
        float wet = inside * smoothstep(.015, -.015, lq.y - level);
        float skin = inside * smoothstep(.05, .0, abs(lq.y - level));
        diffuseColor.rgb = mix(vec3(.98), pow(lc, vec3(1.35)), wet);
        diffuseColor.rgb = mix(diffuseColor.rgb, lTop, skin * .6);`);
  };
  bottle.add(new THREE.Mesh(glassGeo, glass));

  const neckY = STRAIGHT + R + bevel;
  const metal = new THREE.MeshStandardMaterial({ color: '#f3ede4', metalness: 1, roughness: 0.22 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.3, 48), metal);
  collar.position.y = neckY + 0.06;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }));
  knob.scale.set(1, 0.78, 1);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 20), metal);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, neckY + 0.1, 0.42);
  bottle.add(collar, knob, nozzle);

  /* ---------- the paper label ---------- */
  const labelC = Object.assign(document.createElement('canvas'), { width: 720, height: 400 });
  const labelT = new THREE.CanvasTexture(labelC);
  labelT.colorSpace = THREE.SRGBColorSpace;
  labelT.anisotropy = 8;
  // marked transparent so the glass does not refract a second copy of it
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.8), new THREE.MeshBasicMaterial({ map: labelT, transparent: true }));
  label.position.set(0, 0.82, DEPTH / 2 + bevel / 2 + 0.012);
  bottle.add(label);

  /* ---------- mist ---------- */
  const COUNT = 700;
  const born = new Float32Array(COUNT).fill(-99), seed = new Float32Array(COUNT * 4), tint = new Float32Array(COUNT * 3);
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
  mistGeo.setAttribute('born', new THREE.BufferAttribute(born, 1));
  mistGeo.setAttribute('seed', new THREE.BufferAttribute(seed.map(() => Math.random()), 4));
  mistGeo.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, origin: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3() }, px: { value: 1 } },
    vertexShader: `attribute float born; attribute vec4 seed; attribute vec3 tint; uniform float time, px; uniform vec3 origin, dir; varying float vA; varying vec3 vT;
      void main(){
        float life = 1.5 + seed.w * 1.5, t = (time - born) / life;
        float go = 1. - exp(-t * 3.4);
        vec3 fan = vec3(seed.x - .5, seed.y - .5, seed.z - .5) * vec3(2.6, 2., 1.6);
        vec3 p = origin + (dir * (1.2 + seed.z * 2.6) + fan) * go + vec3(0., -.55, 0.) * t * t;
        vA = t < 0. || t > 1. ? 0. : smoothstep(0., .06, t) * pow(1. - t, 1.6) * .34; vT = tint;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = vA > 0. ? px * (.08 + go * (.5 + seed.x * .9)) / -mv.z : 0.;
      }`,
    fragmentShader: `varying float vA; varying vec3 vT;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; if (vA <= 0. || d > 1.) discard;
        gl_FragColor = vec4(mix(vT, vec3(1.), .55), vA * pow(1. - d, 1.6));
        #include <colorspace_fragment>
      }`,
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  mist.frustumCulled = false;
  scene.add(mist);

  /* ---------- painting ---------- */
  let look = null, W = 0, H = 0, unit = 1, floorPx = 0;
  function paint(sheet, l) {
    const { c } = sheet, k = Math.min(devicePixelRatio || 1, 2), w = Math.round(W * k), h = Math.round(H * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; sheet.t.dispose(); }
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, l.top); g.addColorStop(0.46, l.heart); g.addColorStop(0.95, l.base);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.font = '800 200px Anybody, "Arial Black", sans-serif';
    x.textAlign = 'center';
    const m = x.measureText(l.word), size = Math.min((w * 0.95) / m.width * 200, h * 0.62);
    x.font = `800 ${size}px Anybody, "Arial Black", sans-serif`;
    const f = x.measureText(l.word);
    x.fillStyle = l.ink;
    x.fillText(l.word, w / 2, h * 0.53 + (f.actualBoundingBoxAscent - f.actualBoundingBoxDescent) / 2);
    // soft shadow where the bottle stands
    x.save();
    x.translate(w / 2, floorPx * k);
    x.scale(1, 0.09);
    const r = unit * 2.1 * k, s = x.createRadialGradient(0, 0, 0, 0, 0, r);
    s.addColorStop(0, `${l.ink}88`); s.addColorStop(0.6, `${l.ink}33`); s.addColorStop(1, `${l.ink}00`);
    x.fillStyle = s;
    x.fillRect(-r, -r, r * 2, r * 2);
    x.restore();
    sheet.t.needsUpdate = true;
  }
  function paintLabel(l) {
    const x = labelC.getContext('2d');
    x.fillStyle = '#fffdf8';
    x.fillRect(0, 0, 720, 400);
    x.fillStyle = l.ink;
    x.textAlign = 'center';
    x.font = '800 48px Anybody, sans-serif';
    x.fillText('Obela', 360, 84);
    const big = l.name || l.word;
    x.font = '800 100px Anybody, sans-serif';
    const size = Math.min(130, (610 / x.measureText(big).width) * 100);
    x.font = `800 ${size}px Anybody, sans-serif`;
    x.fillText(big, 360, 205 + size * 0.34);
    x.font = '600 44px "Instrument Sans", sans-serif';
    x.fillText(l.name ? `${l.word}, 50 ml` : 'Eau de parfum, 50 ml', 360, 346);
    labelT.needsUpdate = true;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const tall = Math.max(5.15, 4.5 / camera.aspect), tan = Math.tan((camera.fov * Math.PI) / 360); // world units that fit top to bottom
    camera.position.set(0, FLOOR - 0.38 + tall / 2, tall / 2 / tan);
    camera.updateProjectionMatrix();
    unit = H / tall;
    floorPx = H - 0.4 * unit;
    const wallH = 2 * tan * (camera.position.z - BACK_Z);
    wall.scale.set(wallH * camera.aspect, wallH, 1);
    wall.position.y = camera.position.y;
    room.uniforms.aspect.value = camera.aspect;
    mistMat.uniforms.px.value = (H * renderer.getPixelRatio()) / (2 * tan);
    const nozzleTop = (nozzle.position.y + FLOOR - (camera.position.y - tall / 2)) / tall;
    room.uniforms.from.value.set(0.5, nozzleTop);
    if (look) { paint(sheets[0], look); if (fade) paint(sheets[1], fade.look); }
  }

  /* ---------- changes ---------- */
  let fade = null, queued = null, press = 0, pressV = 0, sloshV = 0, time = 0;
  const goal = { top: new THREE.Color(), heart: new THREE.Color(), base: new THREE.Color() };
  function startFade(l) {
    paint(sheets[1], l);
    room.uniforms.k.value = 0;
    fade = { look: l, k: 0 };
  }
  function show(l, puff = true) {
    for (const k of ['top', 'heart', 'base']) goal[k].set(l[k]);
    paintLabel(l);
    if (!look) {
      look = l;
      for (const k of ['top', 'heart', 'base']) liquid[k].value.copy(goal[k]);
      knob.material.color.copy(goal.heart);
      paint(sheets[0], l);
      return;
    }
    if (fade) queued = l; else startFade(l);
    if (puff) spray();
  }
  let cursor = 0;
  function spray() {
    pressV = -3.4;
    sloshV += 1.5;
    if (calm) return;
    const colours = [goal.top, goal.heart, goal.base], spread = 0.45;
    bottle.updateMatrixWorld();
    nozzle.getWorldPosition(mistMat.uniforms.origin.value);
    mistMat.uniforms.dir.value.set(Math.sin(bottle.rotation.y), 0.22, Math.cos(bottle.rotation.y));
    for (let i = 0; i < 350; i++) {
      const j = cursor = (cursor + 1) % COUNT, c = colours[i % 3];
      born[j] = time + Math.random() * spread;
      tint.set([c.r, c.g, c.b], j * 3);
    }
    mistGeo.attributes.born.needsUpdate = mistGeo.attributes.tint.needsUpdate = true;
  }

  /* ---------- turning it by hand ---------- */
  let yaw = -0.5, yawV = 0, hand = 0, tiltX = 0, lean = 0, held = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, from: e.clientX }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (e.pointerType === 'mouse') { hand = ((e.clientX - r.left) / r.width - 0.5) * 0.5; tiltX = ((e.clientY - r.top) / r.height - 0.5) * 0.12; }
    if (!held) return;
    const dx = e.clientX - held.x;
    held.x = e.clientX;
    lean += dx * 0.009;
    sloshV += dx * 0.012;
  });
  const drop = (e) => {
    if (held && e.type === 'pointerup' && Math.abs(e.clientX - held.from) < 5) {
      const r = canvas.getBoundingClientRect(); // a tap on the bottle sprays it
      if (Math.abs(e.clientX - r.left - W / 2) < unit * R) spray();
    }
    held = null;
    canvas.classList.remove('held');
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  let last = performance.now(), visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  resize();

  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    if (!visible || !look || !W) return;
    time += dt;
    mistMat.uniforms.time.value = liquid.time.value = time;
    if (fade) {
      fade.k = calm ? 1 : fade.k + dt / (queued ? 0.35 : 1.5);
      room.uniforms.k.value = Math.min(1, fade.k);
      if (fade.k >= 1) {
        look = fade.look;
        sheets.reverse();
        room.uniforms.a.value = sheets[0].t;
        room.uniforms.b.value = sheets[1].t;
        room.uniforms.k.value = 0;
        fade = null;
        if (queued) { startFade(queued); queued = null; }
      }
    }
    const ease = calm ? 1 : 1 - Math.exp(-dt * 3);
    for (const k of ['top', 'heart', 'base']) liquid[k].value.lerp(goal[k], ease);
    knob.material.color.lerp(goal.heart, ease);
    // springs: the button, the liquid, and the turn back to face you
    pressV += (-press * 260 - pressV * 17) * dt; press += pressV * dt;
    knob.position.y = neckY + 0.52 + press;
    sloshV += (-liquid.slosh.value * 60 - sloshV * 2.4) * dt;
    liquid.slosh.value = calm ? 0 : THREE.MathUtils.clamp(liquid.slosh.value + sloshV * dt, -0.32, 0.32);
    if (!held) lean -= lean * Math.min(1, dt * 1.4);
    const idle = calm ? 0 : Math.sin(time * 0.5) * 0.12;
    yawV += ((lean + hand + idle - 0.12 - yaw) * 40 - yawV * 10) * dt; yaw += yawV * dt;
    bottle.rotation.set(tiltX * 0.6, yaw, 0);
    renderer.render(scene, camera);
  });

  return { show, spray, relabel: (l) => { paintLabel(l); } };
}
