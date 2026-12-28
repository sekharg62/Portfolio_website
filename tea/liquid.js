/** Moving liquid in a glass. A small fluid simulation carries three things: tea, milk and lemon. */
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
const VERT = HEAD + 'in vec2 a; out vec2 uv; void main() { uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }`;
const TALL = 1.2; // the inside of the glass is this many times taller than wide
const SHADERS = {
  carry: `uniform sampler2D uV, uA; uniform float uDt, uKeep; in vec2 uv; out vec4 o; void main() { o = texture(uA, uv - uDt * texture(uV, uv).xy * vec2(1., ${1 / TALL})) * uKeep; }`,
  force: `uniform sampler2D uV, uDye; uniform float uDt, uT, uHeat, uLevel; uniform vec4 uHand, uJet; in vec2 uv; out vec4 o; ${NOISE}
    float psi(vec2 p) { return noise(p * 3.2 + vec2(0., -uT * .22)) + .5 * noise(p * 7. + vec2(uT * .17, uT * .1)); }
    void main() { vec2 v = texture(uV, uv).xy, p = uv * vec2(1., ${TALL}); vec4 d = texture(uDye, uv); float e = .01;
      v += uDt * uHeat * vec2(psi(p + vec2(0, e)) - psi(p - vec2(0, e)), psi(p - vec2(e, 0)) - psi(p + vec2(e, 0))) / (2. * e);
      vec4 up = textureLod(uDye, uv + vec2(0., .06), 0.), side = (textureLod(uDye, uv + vec2(.07, 0.), 0.) + textureLod(uDye, uv - vec2(.07, 0.), 0.)) * .5;
      v.y -= uDt * ((d.x - side.x) * 1.1 + (d.y - side.y) * 3.4 + (d.z - side.z) * 1.2);
      vec2 q = p - uHand.xy; v += uHand.zw * exp(-dot(q, q) / .006);
      q = p - uJet.xy; v += uDt * vec2(sin(uT * 9.) * .25, -1.) * uJet.z * exp(-q.x * q.x / (uJet.w * uJet.w) - max(0., -q.y) * 3.5) * step(uv.y, uLevel);
      o = vec4(v * (1. - .35 * uDt), 0., 1.); }`,
  curl: `uniform sampler2D uV; uniform vec2 uPx; in vec2 uv; out vec4 o; void main() { o = vec4(texture(uV, uv + vec2(uPx.x, 0)).y - texture(uV, uv - vec2(uPx.x, 0)).y - texture(uV, uv + vec2(0, uPx.y)).x + texture(uV, uv - vec2(0, uPx.y)).x, 0, 0, 1); }`,
  swirl: `uniform sampler2D uV, uC; uniform vec2 uPx; uniform float uDt; in vec2 uv; out vec4 o; void main() { float c = texture(uC, uv).x; vec2 g = vec2(abs(texture(uC, uv + vec2(0, uPx.y)).x) - abs(texture(uC, uv - vec2(0, uPx.y)).x), abs(texture(uC, uv - vec2(uPx.x, 0)).x) - abs(texture(uC, uv + vec2(uPx.x, 0)).x)); g /= length(g) + 1e-4; o = vec4(texture(uV, uv).xy + g * c * 9. * uDt, 0, 1); }`,
  div: `uniform sampler2D uV; uniform vec2 uPx; in vec2 uv; out vec4 o; void main() { o = vec4(.5 * (texture(uV, uv + vec2(uPx.x, 0)).x - texture(uV, uv - vec2(uPx.x, 0)).x + texture(uV, uv + vec2(0, uPx.y)).y - texture(uV, uv - vec2(0, uPx.y)).y), 0, 0, 1); }`,
  press: `uniform sampler2D uP, uD; uniform vec2 uPx; in vec2 uv; out vec4 o; void main() { o = vec4((texture(uP, uv + vec2(uPx.x, 0)).x + texture(uP, uv - vec2(uPx.x, 0)).x + texture(uP, uv + vec2(0, uPx.y)).x + texture(uP, uv - vec2(0, uPx.y)).x - texture(uD, uv).x) * .25, 0, 0, 1); }`,
  settle: `uniform sampler2D uV, uP; uniform vec2 uPx; uniform float uLevel; in vec2 uv; out vec4 o; void main() { vec2 v = texture(uV, uv).xy - .5 * vec2(texture(uP, uv + vec2(uPx.x, 0)).x - texture(uP, uv - vec2(uPx.x, 0)).x, texture(uP, uv + vec2(0, uPx.y)).x - texture(uP, uv - vec2(0, uPx.y)).x);
      v.x *= smoothstep(0., .025, uv.x) * smoothstep(1., .975, uv.x); v.y *= smoothstep(0., .025, uv.y) * smoothstep(uLevel, uLevel - .025, uv.y); o = vec4(v * step(uv.y, uLevel + .01), 0, 1); }`,
  dye: `uniform sampler2D uA; uniform vec4 uMean, uJet; uniform vec3 uAdd; uniform float uDt, uLevel, uMix; in vec2 uv; out vec4 o; ${NOISE} void main() { vec4 d = texture(uA, uv); vec2 p = uv * vec2(1., ${TALL}), q = p - vec2(uJet.x, uLevel * ${TALL} - .02); d.xyz += uAdd * uDt * exp(-dot(q, q) / (uJet.w * uJet.w * 1.6)); d.xyz = mix(d.xyz, uMean.xyz, uMix * uDt); o = clamp(d, 0., 3.) * step(uv.y, uLevel + .012); }`,
  show: `uniform sampler2D uDye; uniform vec2 uRes, uFoot; uniform float uS, uT, uLevel, uSteam, uPour, uPourX, uFall, uDpr; uniform vec3 uSoak, uSour, uPourC; uniform vec4 uMean; in vec2 uv; out vec4 o; ${NOISE}
    const float RY = .042, FLOOR = .07;
    vec3 wall(vec2 p) { vec3 a = mix(vec3(.60, .52, .84), vec3(.80, .75, .96), smoothstep(1.1, 0., length((p - vec2(-.05, .62)) * vec2(.75, .9)))); return a; }
    vec3 table(vec2 p) { return mix(vec3(.38, .30, .62), vec3(.52, .44, .77), smoothstep(-.5, .2, p.y)); }
    vec3 back(vec2 p) { return mix(table(p), wall(p), smoothstep(.166, .17, p.y)); }
    vec3 soak(float z) { return mix(uSoak, uSour, smoothstep(.02, .35, z)); }
    vec3 brew(vec4 d, float deep, vec3 light) { vec3 k = soak(d.z); float m = 1. - exp(-d.y * 5.5 * deep); vec3 clear = light * exp(-k * d.x * deep * 1.5); vec3 milky = vec3(.95, .92, .86) * exp(-k * d.x * .27) * (.8 + .2 * light); return mix(clear, milky, m); }
    float width(float y) { return .335 + .06 * y; }
    void main() {
      vec2 p = (gl_FragCoord.xy - uFoot) / uS; float px = 1. / uS; vec3 c = back(p);
      // light through the glass lands on the table, in the colour of the tea
      vec2 q = (p - vec2(.34, -.012)) * vec2(1., 3.6); q.x -= q.y * -.15; float sh = smoothstep(.62, .2, length(q * vec2(.85, 1.))); vec3 tint = brew(uMean, .8, vec3(1.));
      if (p.y < .168) { c *= mix(1., .62, sh); c = mix(c, tint * vec3(1., .97, .95), smoothstep(.4, .0, length((q - vec2(.06, 0.)) * vec2(.8, 1.3))) * (.1 + .75 * uLevel) * (.7 + .5 * fbm(q * 5. + uT * .12))); q = p * vec2(1., 6.5); c *= 1. - .45 * smoothstep(.44, .3, length(q - vec2(.0, -.06))); }
      // steam behind the rim
      float w = width(clamp(p.y, 0., 1.)), x = p.x / w, n = sqrt(max(0., 1. - x * x)), yb = FLOOR - RY * n * .8, ys = FLOOR + (1. - FLOOR) * uLevel;
      float foot = -.004 - RY * n * .85, top = 1. + RY * n;
      if (abs(x) < 1. && p.y > foot && p.y < top) {
        float wi = w - .02, u = p.x / wi, ni = sqrt(max(0., 1. - u * u)); vec3 g = back(vec2(p.x * .85 - .03 * x * x * x, p.y)) * .985;
        if (abs(u) < 1.) {
          float yf = ys - RY * ni * .92, yk = ys + RY * ni * .92, bot = FLOOR - RY * ni * .7;
          if (uLevel > .004 && p.y > bot && p.y < yf) {
            float v = (p.y - bot) / max(.001, yf - bot) * uLevel; vec2 s = vec2(asin(clamp(u, -1., 1.)) / 3.1416 + .5, v); s.x = mix(s.x, u * .5 + .5, .6);
            vec4 d = texture(uDye, s) * .8 + textureLod(uDye, vec2(u * .3 + .58, clamp(v * .72 + .11, 0., uLevel - .03)), 0.) * .2;
            vec2 gr = vec2(texture(uDye, s + vec2(.014, 0)).y - texture(uDye, s - vec2(.014, 0)).y, texture(uDye, s + vec2(0, .014)).y - texture(uDye, s - vec2(0, .014)).y);
            vec3 li = mix(back(vec2(-p.x * .7, .35 + p.y * .6)), vec3(1.), .5) * (.9 + .22 * p.y); g = brew(d, .35 + .8 * ni, li);
            g *= 1. + dot(gr, vec2(-.5, .9)) / (1. + 2.5 * length(gr)) * smoothstep(0., .5, d.y) * .3; // milk clouds catch the light
            g *= mix(.6, 1., smoothstep(0., .28, ni)); g += vec3(1., .97, .92) * smoothstep(.03, 0., abs(p.y - yf)) * .1;
          } else if (uLevel > .004 && p.y >= yf && p.y < yk) {
            float t = (p.y - yf) / max(.0001, yk - yf); vec4 d = texture(uDye, vec2(u * .5 + .5, uLevel - .03 - t * .16)); d = mix(d, uMean, .35); vec3 li = mix(wall(vec2(p.x, .9)), vec3(1.), .55);
            g = brew(d, .55 + .3 * (1. - t), li) * 1.04; float rip = noise(vec2(p.x * 26., t * 9. - uT * 2.)) * uPour; g += rip * .16; g = mix(g, vec3(1.), smoothstep(.35, .0, abs(u + .45 + (t - .5) * .5)) * .22 * smoothstep(0., .3, t) * smoothstep(1., .7, t));
            float e = min(p.y - yf, yk - p.y); g += vec3(.55) * smoothstep(.0045, .0, e) * .8;
          } else if (p.y >= yk) { g = mix(g, vec3(1.), .07); g = mix(g, vec3(1.), uSteam * .16 * smoothstep(1.05, ys, p.y)); }
          else { // thick glass foot, glowing with whatever sits above it
            float t = clamp((bot - p.y) / FLOOR, 0., 1.); vec3 b = brew(uMean, .55, vec3(1.)); g = mix(g, b, .62 * step(.004, uLevel)) * mix(1.1, .72, smoothstep(.0, .5, t)); g += b * .38 * smoothstep(.12, 0., abs(t - .74 + .1 * u * u)); g *= mix(.7, 1., ni); }
        }
        // the wall of the glass: dark and bright edges, a window's reflection
        float edge = (1. - abs(x)) * w; g = mix(g, vec3(.30, .22, .50), .55 * smoothstep(.006, .0, abs(edge - .02))); g = mix(g, vec3(1.), .55 * smoothstep(.007, 0., abs(edge - .011))); g = mix(g, vec3(.33, .25, .55), .55 * smoothstep(.004, 0., edge));
        float win = smoothstep(.055, .04, abs(x + .70)) * smoothstep(.13, .17, p.y) * smoothstep(.93, .9, p.y + .05 * x) * (1. - .9 * smoothstep(.006, .0, abs(p.y - .56))); g = mix(g, vec3(1.), win * .52);
        g = mix(g, vec3(1.), .3 * smoothstep(.02, .008, abs(x + .56)) * smoothstep(.13, .17, p.y) * smoothstep(.93, .9, p.y)); g = mix(g, vec3(1.), .34 * smoothstep(.045, .0, abs(x - .82)) * smoothstep(.1, .3, p.y) * smoothstep(.97, .7, p.y));
        c = mix(c, g, smoothstep(0., px * 1.5, min(edge, p.y - foot)));
      }
      // rim
      float re = length(vec2(p.x / width(1.), (p.y - 1.) / RY)), rl = abs(re - 1.) / fwidth(re); float front = step(p.y, 1.); c = mix(c, vec3(.36, .28, .58), .5 * smoothstep(3.2, 1.6, rl)); c = mix(c, vec3(1.), (.5 + .45 * front) * smoothstep(2., .6, rl) * (.55 + .45 * smoothstep(-.4, -.9, p.x / width(1.)) + .3 * front));
      // the pouring stream
      if (uPour > .01) { float sx = p.x - uPourX - .006 * sin(p.y * 14. - uT * 16.), sw = .0165 * (.75 + .25 * uPour) * (1. + .22 * sin(p.y * 31. - uT * 24.)) * mix(1.25, .85, smoothstep(1.6, ys, p.y)); float a = smoothstep(sw, sw - px * 2., abs(sx)) * step(ys, p.y) * step(uFall, p.y); float k = sx / sw; vec3 st = mix(mix(c, vec3(1.), .25 + .5 * smoothstep(.35, .0, abs(k + .35))) * (1. - .3 * k * k), uPourC * (1. - .22 * k * k), step(.01, uPourC.r)); c = mix(c, st, a * smoothstep(0., .15, uPour)); }
      // steam
      if (uSteam > .01 && p.y > ys - .02 && p.y < 2.2) { float h = p.y - ys; vec2 s = vec2(p.x * 2.6, h * 1.5 - uT * .26); s.x += (fbm(vec2(h * 1.7 - uT * .2, 3.)) - .5) * (.5 + h * 2.4); float f = fbm(s + fbm(s * 1.4 + vec2(uT * .05, 7.)) * 1.6); float a = smoothstep(.5, .86, f) * smoothstep(.34 + h * .32, .05, abs(p.x)) * smoothstep(0., .22, h) * smoothstep(1.15, .25, h); c = mix(c, vec3(1.), a * uSteam * .95); }
      c += (hash(gl_FragCoord.xy) - .5) / 200.; o = vec4(c, 1.);
    }`,
};
const LEAF_V = HEAD + `in vec2 a; in vec4 leaf; in vec3 how; uniform vec2 uRes, uFoot; uniform float uS, uSoakd, uEmit, uFade; uniform sampler2D uDye; out vec2 q; out float seed; out float hide;
  void main() { q = a; seed = how.x; float c = cos(leaf.z), s = sin(leaf.z), turn = .35 + .65 * abs(cos(leaf.w)); vec2 size = vec2(.027, .0092 * (1. + 1.1 * uSoakd)) * (.7 + .7 * how.x); vec2 r = a * size * vec2(1., turn) * 1.35; r = mat2(c, s, -s, c) * r;
    if (uEmit > 0.) { vec2 g = (leaf.xy + a * .022 * vec2(1., ${1 / TALL})) * 2. - 1.; gl_Position = vec4(g, 0., 1.); hide = 0.; return; }
    float y = .07 + .93 * leaf.y - .03 * sqrt(max(0., 1. - pow(leaf.x * 2. - 1., 2.))) * 1.; float w = .315 + .06 * y; vec2 p = vec2((leaf.x * 2. - 1.) * w * .93, y) + r; hide = max(clamp(texture(uDye, leaf.xy).y * 2.6 * (.4 + how.y), 0., 1.), 1. - uFade);
    gl_Position = vec4(((p * uS + uFoot) / uRes) * 2. - 1., 0., 1.); }`;
const LEAF_F = HEAD + `in vec2 q; in float seed; in float hide; uniform float uEmit; uniform vec3 uLeaf; out vec4 o; void main() { if (uEmit > 0.) { o = vec4(uEmit * exp(-dot(q, q) * 4.), 0., 0., 0.); return; } vec2 p = q * 1.35; p.y += (seed - .5) * 1.5 * (p.x * p.x - .4); float w = sqrt(max(0., 1. - p.x * p.x)) * (.72 + .2 * sin(p.x * 7. + seed * 20.)); float d = abs(p.y) - w; float a = smoothstep(.06, -.1, d) * step(abs(p.x), 1.); vec3 c = uLeaf * (.65 + .8 * seed) * (1. + .5 * smoothstep(-.2, .6, p.y)) ; c = mix(c, c * 1.9 + .03, smoothstep(.1, .0, abs(p.y)) * .45); a *= 1. - hide; o = vec4(c * a, a); }`;

export function createLiquid(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 is needed');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('Float textures are needed'); gl.getExtension('OES_texture_float_linear');
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'leaf'); gl.bindAttribLocation(p, 2, 'how'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
  const P = Object.fromEntries(Object.entries(SHADERS).map(([k, f]) => [k, program(VERT, HEAD + f)])), leafP = program(LEAF_V, LEAF_F);
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h }; };
  const pair = (w, h) => { const s = { a: tex(w, h), b: tex(w, h), flip() { [s.a, s.b] = [s.b, s.a]; } }; return s; };
  const W = 144, H = Math.round(W * TALL), vel = pair(W, H), prs = pair(W, H), dv = tex(W, H), cu = tex(W, H), dye = pair(480, 576), px = [1 / W, 1 / H];
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const N = 130, leaves = new Float32Array(N * 4), how = new Float32Array(N * 3).map(() => Math.random()), lv = gl.createVertexArray(); gl.bindVertexArray(lv); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const hb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, hb); gl.bufferData(gl.ARRAY_BUFFER, how, gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
  const lb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, leaves, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  const set = (pr, vals) => { gl.useProgram(pr.p); let unit = 0; for (const [k, v] of Object.entries(vals)) { const l = pr.u[k]; if (l === undefined) continue; if (v?.t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, unit++); } else if (typeof v === 'number') gl.uniform1f(l, v); else gl[`uniform${v.length}fv`](l, v); } };
  const run = (name, to, vals) => { set(P[name], vals); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const drawLeaves = (vals, n = N) => { set(leafP, vals); gl.bindVertexArray(lv); gl.enable(gl.BLEND); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); };

  return {
    TALL, leaves, how, N,
    clear() { for (const t of [vel.a, vel.b, prs.a, prs.b, dye.a, dye.b]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
    /** move everything on by dt seconds */
    step(dt, s) {
      run('carry', vel.b, { uV: vel.a, uA: vel.a, uDt: dt, uKeep: 1 }); vel.flip();
      run('force', vel.b, { uV: vel.a, uDye: dye.a, uDt: dt, uT: s.t, uHeat: s.heat, uLevel: s.level, uHand: s.hand, uJet: s.jet }); vel.flip();
      run('curl', cu, { uV: vel.a, uPx: px }); run('swirl', vel.b, { uV: vel.a, uC: cu, uPx: px, uDt: dt }); vel.flip();
      run('div', dv, { uV: vel.a, uPx: px }); for (let i = 0; i < 22; i++) { run('press', prs.b, { uP: prs.a, uD: dv, uPx: px }); prs.flip(); }
      run('settle', vel.b, { uV: vel.a, uP: prs.a, uPx: px, uLevel: s.level }); vel.flip();
      run('carry', dye.b, { uV: vel.a, uA: dye.a, uDt: dt, uKeep: 1 }); dye.flip();
      run('dye', dye.b, { uA: dye.a, uMean: s.mean, uJet: s.jet, uAdd: s.add, uDt: dt, uLevel: s.level, uMix: s.mix }); dye.flip();
      gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, leaves);
      if (s.emit > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, dye.a.f); gl.viewport(0, 0, dye.a.w, dye.a.h); gl.blendFunc(gl.ONE, gl.ONE); drawLeaves({ uEmit: s.emit * dt, uSoakd: 1, uDye: cu }); }
    },
    show(s) {
      const at = { uRes: [canvas.width, canvas.height], uFoot: s.foot, uS: s.size, uDye: dye.a }; run('show', null, { ...at, uT: s.t, uLevel: s.level, uSteam: s.steam, uPour: s.pour, uPourX: s.pourX, uFall: s.fall, uPourC: s.pourC, uSoak: s.soak, uSour: s.sour, uMean: s.mean });
      if (s.fade > 0.01) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawLeaves({ ...at, uEmit: 0, uSoakd: s.wet, uFade: s.fade, uLeaf: s.leaf }); }
    },
  };
}
