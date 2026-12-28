/** Real cut stones. A stone is a set of flat facets; light is followed through it, bouncing off the facets until it leaves. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

const RAD = Math.PI / 180, MAX = 76;
// facet: which way it faces (around, tilt from straight up) and a point it passes through (distance out, height)
const facet = (around, tilt, r, y) => { const s = Math.sin(tilt * RAD), c = Math.cos(tilt * RAD); return [s * Math.cos(around * RAD), c, s * Math.sin(around * RAD), s * r + c * y]; };
function round() {
  const g = 0.02, f = [facet(0, 0, 0, 0.29)];
  for (let i = 0; i < 8; i++) { const a = i * 45; f.push(facet(a, 34, 1, g), facet(a + 22.5, 20, 0.555, 0.29), facet(a, 180 - 40.8, 1, -g)); for (const h of [11.25, 33.75]) f.push(facet(a + h, 41, 0.995, g), facet(a + h, 180 - 42.2, 0.995, -g), facet(a + h, 90, 0.985, 0)); }
  return f;
}
function step() {
  const g = 0.02, f = [facet(0, 0, 0, 0.27)], up = [[0, g], [0.1, 0.12], [0.22, 0.2], [0.36, 0.27]], down = [[0, -g], [0.26, -0.34], [0.56, -0.62], [0.9, -0.84]];
  for (let i = 0; i < 8; i++) { const a = i * 45, D = i % 2 ? 1.29 : i % 4 ? 0.9 : 1.2; f.push(facet(a, 90, D, 0)); for (const [p, s] of [[up, 1], [down, -1]]) for (let k = 0; k < 3; k++) { const [o, y] = p[k], [q, z] = p[k + 1], t = Math.atan2(Math.abs(z - y), q - o) / RAD; f.push(facet(a, s > 0 ? t : 180 - t, D - o, y)); } }
  return f;
}
const stretch = (f, x, z) => f.map(([a, b, c, d]) => { const n = [a / x, b, c / z], l = Math.hypot(...n); return [n[0] / l, n[1] / l, n[2] / l, d / l]; });
export const CUT = { round: round(), oval: stretch(round(), 1.22, 0.9), step: step() };

export function shape(f) {
  const pts = [], n = f.length, V = (p) => new THREE.Vector3(p[0], p[1], p[2]), N = f.map(V), a = new THREE.Vector3(), q = new THREE.Vector3(), seen = new Set();
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { a.crossVectors(N[i], N[j]); if (a.lengthSq() < 1e-8) continue; const e = a.clone(); for (let k = j + 1; k < n; k++) { const det = e.dot(N[k]); if (Math.abs(det) < 1e-5) continue;
    q.copy(e).multiplyScalar(f[k][3]).add(a.crossVectors(N[j], N[k]).multiplyScalar(f[i][3])).add(a.crossVectors(N[k], N[i]).multiplyScalar(f[j][3])).divideScalar(det);
    if (Math.abs(q.x) > 2 || Math.abs(q.y) > 2 || Math.abs(q.z) > 2) continue; let ok = true; for (let m = 0; m < n && ok; m++) ok = N[m].dot(q) <= f[m][3] + 1e-4; if (!ok) continue;
    const id = [q.x, q.y, q.z].map((v) => Math.round(v * 500)).join(); if (!seen.has(id)) { seen.add(id); pts.push(q.clone()); } } }
  return new ConvexGeometry(pts);
}
/** how far out the edge is, in a direction */
export const reach = (f, a) => Math.min(...f.filter((p) => Math.abs(p[1]) < 0.01).map((p) => { const d = p[0] * Math.cos(a) + p[2] * Math.sin(a); return d > 0.01 ? p[3] / d : 9; }));

export function gemMaterial(light) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uF: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uN: { value: 0 }, uIor: { value: 2.4 }, uFire: { value: 0.02 }, uSoak: { value: new THREE.Vector3() }, uSize: { value: 1 }, ...light },
    vertexShader: `
      varying vec3 vP; varying vec3 vCam; varying vec3 vW; flat varying vec3 vA; flat varying vec3 vB; flat varying vec3 vC;
      void main() {
        mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = M * instanceMatrix;
        #endif
        vP = position; vCam = (inverse(M) * vec4(cameraPosition, 1.)).xyz; vA = normalize(M[0].xyz); vB = normalize(M[1].xyz); vC = normalize(M[2].xyz);
        vec4 w = M * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec4 uF[${MAX}]; uniform int uN; uniform float uIor, uFire, uLamp, uSize; uniform vec3 uSoak, uFly;
      varying vec3 vP; varying vec3 vCam; varying vec3 vW; flat varying vec3 vA; flat varying vec3 vB; flat varying vec3 vC;
      float box(vec3 d, vec3 c, vec3 x, vec2 s) { float z = dot(d, c); if (z <= 0.) return 0.; vec3 q = d / z - c; vec3 y = cross(c, x); vec2 k = abs(vec2(dot(q, x), dot(q, y))) / s; return smoothstep(1.12, .9, max(k.x, k.y)); }
      vec3 sky(vec3 l, vec3 fly) { // what the stone can see: a dim garden, a few lamps, and the firefly
        vec3 d = mat3(vA, vB, vC) * l; vec3 c = mix(vec3(.015, .02, .018), vec3(.3, .32, .31), smoothstep(-.4, 1., d.y)) * (.2 + .8 * uLamp);
        float a = box(d, normalize(vec3(-.5, .8, .5)), normalize(vec3(.8, .5, 0.)), vec2(.3, .16)) + .8 * box(d, normalize(vec3(.8, .5, .35)), normalize(vec3(-.4, 0., .9)), vec2(.1, .5)) + .7 * box(d, normalize(vec3(.05, .9, -.4)), vec3(1., 0., 0.), vec2(.5, .09)) + .6 * box(d, normalize(vec3(-.9, .1, .3)), vec3(0., 1., 0.), vec2(.5, .08)) + .5 * box(d, normalize(vec3(.15, .35, .95)), vec3(1., 0., 0.), vec2(.09, .3));
        c += a * vec3(2.6, 2.5, 2.35) * uLamp;
        vec3 g = floor(d * 7.); float r = fract(sin(dot(g, vec3(12.99, 78.23, 37.7))) * 43758.5); c += step(.93, r) * step(0., d.y) * vec3(1.1, 1.05, .95) * (.25 + .75 * uLamp);
        float f = max(dot(d, fly), 0.); return c + vec3(1., .98, .62) * (pow(f, 900.) * 60. + pow(f, 90.) * 5. + pow(f, 10.) * .22);
      }
      float fres(float c, float k) { float r = (k - 1.) / (k + 1.); r *= r; return r + (1. - r) * pow(1. - c, 5.); }
      void main() {
        vec3 rd = normalize(vP - vCam), p = vP, fly = normalize(uFly - vW), n = vec3(0., 1., 0.); float best = -9.;
        for (int i = 0; i < uN; i++) { float e = dot(uF[i].xyz, p) - uF[i].w; if (e > best) { best = e; n = uF[i].xyz; } }
        float f = fres(max(-dot(rd, n), 0.), uIor); vec3 col = sky(reflect(rd, n), fly) * f, thr = vec3(1. - f), d = refract(rd, n, 1. / uIor);
        for (int b = 0; b < 7; b++) {
          float t = 9.; vec3 m = n;
          for (int i = 0; i < uN; i++) { float k = dot(uF[i].xyz, d); if (k > 1e-4) { float s = (uF[i].w - dot(uF[i].xyz, p)) / k; if (s < t) { t = s; m = uF[i].xyz; } } }
          t = max(t, 0.); p += d * t; thr *= exp(-uSoak * t * uSize);
          vec3 o = refract(d, -m, uIor); float F = 1.;
          if (dot(o, o) > .5) { F = fres(dot(o, m), uIor); vec3 q = refract(d, -m, uIor * (1. - uFire)), v = refract(d, -m, uIor * (1. + uFire));
            col += thr * (1. - F) * vec3(sky(dot(q, q) > .5 ? q : o, fly).r, sky(o, fly).g, sky(dot(v, v) > .5 ? v : o, fly).b); }
          thr *= F; d = reflect(d, m); if (max(thr.r, max(thr.g, thr.b)) < .02) break;
        }
        gl_FragColor = vec4(min(col, vec3(24.)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
export function dress(m, facets, stone, size) { const u = m.uniforms; facets.forEach((f, i) => u.uF.value[i].set(...f)); if (facets.length) u.uN.value = facets.length; if (stone) { u.uIor.value = stone.ior; u.uFire.value = stone.fire; u.uSoak.value.set(...stone.soak); } u.uSize.value = size; }
