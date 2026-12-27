/**
 * WebGL "glass page" hero.
 * A dark page is cut into thick smoked-glass shards. The page text is printed on the
 * shards, the slab tilts with the pointer, the shard under the pointer lifts, and
 * the link shatters the page to reveal a second view.
 *
 * Coordinates: "block space" is CSS px from the top-left of the hero (y down).
 * World space is centred (y up), and 1 world unit = 1 CSS px at z = 0.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface GlassHeroContent {
  brand: string;
  navLinks: { label: string; href: string }[];
  navAction: { label: string; onClick: () => void };
  eyebrow: string;
  headline: [string, string];
  sub: [string, string];
  cta: { label: string; href: string };
  link: string;
  footerLeft: string;
  footerRight: string;
  defsTitle: string;
  defs: { term: string; text: string }[];
  backLabel: string;
}

interface V2 { x: number; y: number }
interface Rect { x: number; y: number; w: number; h: number }
type Align = 'left' | 'right' | 'center';
interface TextSpec {
  key: string;
  text: string;
  x: number;
  y: number; // centre of the line box
  size: number;
  weight: number;
  ls: number; // em
  align: Align;
  fill: string;
  grad?: [string, string];
  lh: number; // px
}
interface HitSpec extends TextSpec {
  rect: Rect;
}

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
const FOV = 30;
const FLY = 0.72;
/** Width of the cuts between shards. Kept thin so letters printed across a cut stay readable. */
const GAP = 3;
/** On portrait screens the pattern is stretched so the first cell holds all the hero text. */
const PORTRAIT_STRETCH = 0.48;
/** Strength of the studio reflections. Low enough that the printed text stays readable. */
const ENV = 0.16;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

/** Small seeded random generator, so the pattern is the same on every load. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------ cut pattern ------------------------------ */

type PtMode = 'fixed' | 'edge' | 'free';
const POINTS: [string, number, number, PtMode][] = [
  ['TL', 0, 0, 'fixed'], ['TR', 1, 0, 'fixed'], ['BL', 0, 1, 'fixed'], ['BR', 1, 1, 'fixed'],
  ['tAB', 0.22, 0, 'edge'], ['tBC', 0.515, 0, 'edge'], ['tCE', 0.84, 0, 'edge'],
  ['bAD', 0.34, 1, 'edge'], ['bDE', 0.865, 1, 'edge'],
  ['J0', 0.385, 0.72, 'free'], ['J1', 0.48, 0.62, 'free'], ['J2', 0.716, 0.49, 'free'],
];
const CELLS: [string, string[]][] = [
  ['A', ['TL', 'tAB', 'J0', 'bAD', 'BL']],
  ['B', ['tAB', 'tBC', 'J1', 'J0']],
  ['C', ['tBC', 'tCE', 'J2', 'J1']],
  ['D', ['J0', 'J1', 'J2', 'bDE', 'bAD']],
  ['E', ['tCE', 'TR', 'BR', 'bDE', 'J2']],
];

interface Pt { x: number; y: number; mode: PtMode; px: number; py: number; fx: number; fy: number }

/* ------------------------------- geometry -------------------------------- */

function signedArea(p: V2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    a += p[i].x * q.y - q.x * p[i].y;
  }
  return a / 2;
}

/** Moves every edge of a counter-clockwise (y up) polygon inwards by d. */
function insetPolygon(p: V2[], d: number): V2[] {
  const n = p.length;
  return p.map((b, i) => {
    const a = p[(i + n - 1) % n];
    const c = p[(i + 1) % n];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const l2 = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const n1 = { x: -(b.y - a.y) / l1, y: (b.x - a.x) / l1 };
    const n2 = { x: -(c.y - b.y) / l2, y: (c.x - b.x) / l2 };
    const s = d / Math.max(1 + n1.x * n2.x + n1.y * n2.y, 0.35);
    return { x: b.x + (n1.x + n2.x) * s, y: b.y + (n1.y + n2.y) * s };
  });
}

function roundedShape(p: V2[], radius: number): THREE.Shape {
  const n = p.length;
  const corners = p.map((v, i) => {
    const a = p[(i + n - 1) % n];
    const b = p[(i + 1) % n];
    const l1 = Math.hypot(a.x - v.x, a.y - v.y) || 1;
    const l2 = Math.hypot(b.x - v.x, b.y - v.y) || 1;
    const u1 = { x: (a.x - v.x) / l1, y: (a.y - v.y) / l1 };
    const u2 = { x: (b.x - v.x) / l2, y: (b.y - v.y) / l2 };
    const angle = Math.acos(clamp(u1.x * u2.x + u1.y * u2.y, -1, 1));
    const t = Math.min(radius / Math.max(Math.tan(angle / 2), 1e-4), l1 * 0.45, l2 * 0.45);
    return {
      v,
      start: { x: v.x + u1.x * t, y: v.y + u1.y * t },
      end: { x: v.x + u2.x * t, y: v.y + u2.y * t },
    };
  });
  const shape = new THREE.Shape();
  shape.moveTo(corners[0].end.x, corners[0].end.y);
  for (let i = 1; i <= n; i++) {
    const c = corners[i % n];
    shape.lineTo(c.start.x, c.start.y);
    shape.quadraticCurveTo(c.v.x, c.v.y, c.end.x, c.end.y);
  }
  return shape;
}

/** Projective transform that maps a w × h box onto four screen points (TL, TR, BR, BL). */
function matrix3dFor(w: number, h: number, dst: V2[]): string | null {
  const src = [[0, 0], [w, 0], [w, h], [0, h]];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const { x: X, y: Y } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]);
    b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]);
    b.push(Y);
  }
  for (let i = 0; i < 8; i++) {
    let m = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    if (Math.abs(A[m][i]) < 1e-10) return null;
    [A[i], A[m]] = [A[m], A[i]];
    [b[i], b[m]] = [b[m], b[i]];
    for (let r = i + 1; r < 8; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const s = new Array<number>(8).fill(0);
  for (let i = 7; i >= 0; i--) {
    let v = b[i];
    for (let c = i + 1; c < 8; c++) v -= A[i][c] * s[c];
    s[i] = v / A[i][i];
  }
  return `matrix3d(${[s[0], s[3], 0, s[6], s[1], s[4], 0, s[7], 0, 0, 1, 0, s[2], s[5], 0, 1].join(',')})`;
}

/* -------------------------------- drawing --------------------------------- */

function setFont(ctx: CanvasRenderingContext2D, size: number, weight: number, ls: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls * size}px`;
}

function drawText(ctx: CanvasRenderingContext2D, t: TextSpec, fill = t.fill) {
  setFont(ctx, t.size, t.weight, t.ls);
  ctx.textAlign = t.align;
  ctx.textBaseline = 'middle';
  if (t.grad) {
    const g = ctx.createLinearGradient(0, t.y - t.lh / 2, 0, t.y + t.lh / 2);
    g.addColorStop(0, t.grad[0]);
    g.addColorStop(1, t.grad[1]);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = fill;
  }
  ctx.fillText(t.text, t.x, t.y);
}

interface PageTexture { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; w: number; h: number }

/* --------------------------------- engine --------------------------------- */

interface Piece {
  id: string;
  order: number;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  print: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  c: V2;
  half: V2;
  lift: number; liftV: number;
  tipX: number; tipXV: number;
  tipY: number; tipYV: number;
  glow: number; glowV: number;
  dir: V2;
  dist: number; down: number; grav: number; near: number;
  axis: THREE.Vector3;
  tumble: number;
}

export function createGlassHero(host: HTMLElement, content: GlassHeroContent): { dispose: () => void } {
  const rnd = seeded(20261227);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const texDpr = clamp(window.devicePixelRatio || 1, 1.5, 2);

  /* ---- three ---- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x050507, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  const key = new THREE.DirectionalLight(0xdce8ff, 1.5);
  scene.add(key, key.target, new THREE.AmbientLight(0xdce8ff, 1.4));
  const slab = new THREE.Group();
  scene.add(slab);

  /* ---- DOM: transparent text copy, second view, back button ---- */
  const textLayer = document.createElement('div');
  textLayer.className = 'gh-text';
  const navQuad = document.createElement('div');
  navQuad.className = 'gh-quad';
  const pageQuad = document.createElement('div');
  pageQuad.className = 'gh-quad';
  textLayer.append(navQuad, pageQuad);

  const defs = document.createElement('div');
  defs.className = 'gh-defs';
  const defsTitle = document.createElement('div');
  defsTitle.className = 'gh-defs-title';
  defsTitle.textContent = content.defsTitle;
  defs.append(defsTitle);
  for (const d of content.defs) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = d.term;
    p.append(b, ` — ${d.text}`);
    defs.append(p);
  }
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'gh-back';
  back.textContent = content.backLabel;

  host.append(renderer.domElement, textLayer, defs, back);

  /* ---- state ---- */
  const points = new Map<string, Pt>();
  for (const [id, x, y, mode] of POINTS) {
    points.set(id, {
      x, y, mode,
      px: 10 + rnd() * 10, py: 10 + rnd() * 10,
      fx: rnd() * Math.PI * 2, fy: rnd() * Math.PI * 2,
    });
  }

  const glow = { mouse: { value: new THREE.Vector2() }, amount: { value: 0 }, radius: { value: 300 } };

  const glassMaterial = (withGlow: boolean, iridescence: number) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0x17171b,
      roughness: 0.36,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      specularIntensity: 0.7,
      iridescence,
      iridescenceIOR: 1.3,
      iridescenceThicknessMinimum: 250,
      iridescenceThicknessMaximum: 650,
      // set per material: envMapIntensity is ignored for scene.environment
      envMap: envTarget.texture,
      envMapIntensity: ENV,
    });
    if (withGlow) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uMouse = glow.mouse;
        shader.uniforms.uGlow = glow.amount;
        shader.uniforms.uGlowR = glow.radius;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vGlowPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlowPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vGlowPos;\nuniform vec2 uMouse;\nuniform float uGlow;\nuniform float uGlowR;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec2 gd = (vGlowPos.xy - uMouse) / uGlowR; totalEmissiveRadiance += vec3(.42, .37, .62) * .16 * exp(-1.6 * dot(gd, gd)) * uGlow; }');
      };
    }
    return m;
  };

  const makePiece = (id: string, order: number, material: THREE.MeshBasicMaterial): Piece => {
    const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>(new THREE.BufferGeometry(), glassMaterial(true, 0.55));
    const print = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(new THREE.BufferGeometry(), material);
    print.renderOrder = 2;
    mesh.add(print);
    slab.add(mesh);
    const axis = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    return {
      id, order, mesh, print,
      c: { x: 0, y: 0 }, half: { x: 1, y: 1 },
      lift: 0, liftV: 0, tipX: 0, tipXV: 0, tipY: 0, tipYV: 0, glow: 0, glowV: 0,
      dir: { x: 0, y: 1 },
      dist: 0.55 + rnd() * 0.4, down: 0.12 + rnd() * 0.16, grav: 0.45 + rnd() * 0.3, near: 420 + rnd() * 380,
      axis,
      tumble: (2 + rnd() * 1.6) * (rnd() < 0.5 ? -1 : 1),
    };
  };

  const printMaterial = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const navPrint = printMaterial();
  const pagePrint = printMaterial();
  const nav = makePiece('nav', 0, navPrint);
  const cells = CELLS.map(([id], i) => makePiece(id, i + 1, pagePrint));
  const pieces = [nav, ...cells];

  const sliver = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>(new THREE.BufferGeometry(), glassMaterial(false, 0.35));
  sliver.visible = false;
  scene.add(sliver);
  const sliverState = { c: { x: 0, y: 0 }, half: { x: 1, y: 1 }, scale: 0, from: 0, to: 0, t0: 0, dur: 1, tipX: 0, tipY: 0 };

  /* ---- layout (recomputed on resize) ---- */
  let W = 0;
  let H = 0;
  let S = 1; // physical scale of the glass, with a floor so phones keep a visible thickness
  let portrait = false;
  let navRect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let pageRect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let topZ = 0;
  let pageTex: PageTexture | null = null;
  let navTex: PageTexture | null = null;
  let pageTexts: TextSpec[] = [];
  let pill: HitSpec | null = null;
  let link: HitSpec | null = null;
  let navTexts: TextSpec[] = [];
  let navHits: HitSpec[] = [];
  let mark: Rect = { x: 0, y: 0, w: 0, h: 0 };
  const hover = { cta: false, link: false, nav: -1 };

  const scratch = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  const measure = (text: string, size: number, weight: number, ls: number) => {
    setFont(scratch, size, weight, ls);
    return scratch.measureText(text).width;
  };

  const layoutPage = () => {
    const { w, h } = pageRect;
    const scale = (W * 0.89) / 1730;
    const x = portrait ? w * 0.08 : Math.max(26, w * 0.05);
    const small = Math.max(11 * scale, 10.5);
    const head = portrait ? Math.min(w * 0.165, h * 0.12) : Math.min(w * 0.078, h * 0.17);
    const headTop = h * (portrait ? 0.115 : 0.25);
    const sub = portrait ? clamp(w * 0.04, 13, 16) : clamp(w * 0.0118, 14, 19);
    const y1 = headTop + head * 0.485;
    const y2 = y1 + head * 0.97;
    const s1 = y2 + head * 0.485 + head * 0.28 + sub * 0.7;
    const s2 = s1 + sub * 1.55;
    const label = Math.max(13 * scale, 13);
    const pillH = Math.max(40 * scale, 38);
    const pillW = Math.max(116 * scale, measure(content.cta.label, label, 500, -0.01) + 34);
    const pillY = s2 + sub * 1.1 + 20;
    const linkSize = Math.max(14 * scale, 13.5);
    const linkW = measure(content.link, linkSize, 500, -0.01);
    const footY = h - Math.max(h * 0.05, 24);
    const text = (key_: string, t: string, tx: number, ty: number, size: number, weight: number, ls: number, fill: string, align: Align = 'left', lh = size * 1.4): TextSpec =>
      ({ key: key_, text: t, x: tx, y: ty, size, weight, ls, align, fill, lh });

    pageTexts = [
      text('eyebrow', content.eyebrow, x, h * (portrait ? 0.06 : 0.135), small, 500, 0.2, 'rgba(255,255,255,.38)'),
      { ...text('h1', content.headline[0], x, y1, head, 500, -0.045, '#dcdce0', 'left', head * 0.97), grad: ['#dcdce0', '#cdcdd2'] },
      { ...text('h2', content.headline[1], x, y2, head, 500, -0.045, '#bdbdc3', 'left', head * 0.97), grad: ['#cdcdd2', '#bdbdc3'] },
      text('sub1', content.sub[0], x, s1, sub, 400, -0.005, 'rgba(255,255,255,.55)'),
      text('sub2', content.sub[1], x, s2, sub, 400, -0.005, 'rgba(255,255,255,.55)'),
      text('footL', content.footerLeft, x, footY, small, 400, 0, 'rgba(255,255,255,.34)'),
      text('footR', content.footerRight, w - (portrait ? x : 28), footY, small, 400, 0, 'rgba(255,255,255,.34)', 'right'),
    ];
    pill = {
      ...text('cta', content.cta.label, x + pillW / 2, pillY + pillH / 2, label, 500, -0.01, '#0b0b0e', 'center'),
      rect: { x, y: pillY, w: pillW, h: pillH },
    };
    const lx = x + pillW + 24;
    link = {
      ...text('link', content.link, lx, pillY + pillH / 2, linkSize, 500, -0.01, 'rgba(255,255,255,.82)'),
      rect: { x: lx - 4, y: pillY, w: linkW + 8, h: pillH },
    };
  };

  const layoutNav = () => {
    const { w, h } = navRect;
    const pad = Math.max(18, w * 0.025);
    const m = clamp(h * 0.34, 18, 30);
    mark = { x: pad, y: (h - m) / 2, w: m, h: m };
    const brandSize = clamp(h * 0.2, 14, 18);
    const linkSize = clamp(h * 0.17, 13, 15);
    navTexts = [
      { key: 'brand', text: content.brand, x: pad + m + 11, y: h / 2, size: brandSize, weight: 600, ls: -0.01, align: 'left', fill: 'rgba(255,255,255,.92)', lh: brandSize * 1.4 },
    ];
    navHits = [];
    const hit = (key_: string, t: string, x: number, align: Align): HitSpec => {
      const width = measure(t, linkSize, 500, -0.005);
      const left = align === 'right' ? x - width : x;
      return {
        key: key_, text: t, x, y: h / 2, size: linkSize, weight: 500, ls: -0.005, align,
        fill: 'rgba(255,255,255,.8)', lh: linkSize * 1.4,
        rect: { x: left - 8, y: h / 2 - 18, w: width + 16, h: 36 },
      };
    };
    if (w >= 800) {
      let x = w * 0.34;
      content.navLinks.forEach((l, i) => {
        const s = hit(`nav-${i}`, l.label, x, 'left');
        navHits.push(s);
        x += s.rect.w - 16 + 40;
      });
    }
    navHits.push(hit('nav-action', content.navAction.label, w - pad, 'right'));
  };

  const makeTexture = (w: number, h: number): PageTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * texDpr);
    canvas.height = Math.ceil(h * texDpr);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return { canvas, ctx: canvas.getContext('2d') as CanvasRenderingContext2D, tex, w, h };
  };

  const drawPage = () => {
    if (!pageTex || !pill || !link) return;
    const { ctx, w, h, tex } = pageTex;
    ctx.setTransform(texDpr, 0, 0, texDpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const t of pageTexts) drawText(ctx, t);
    ctx.fillStyle = hover.cta ? '#36d67e' : '#ececee';
    ctx.beginPath();
    ctx.roundRect(pill.rect.x, pill.rect.y, pill.rect.w, pill.rect.h, 6);
    ctx.fill();
    drawText(ctx, pill, hover.cta ? '#04140b' : pill.fill);
    drawText(ctx, link, hover.link ? '#ffffff' : link.fill);
    if (hover.link) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(link.x, link.y + link.size * 0.72, link.rect.w - 8, 1);
    }
    tex.needsUpdate = true;
  };

  const drawNav = () => {
    if (!navTex) return;
    const { ctx, w, h, tex } = navTex;
    ctx.setTransform(texDpr, 0, 0, texDpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(mark.x, mark.y, mark.x, mark.y + mark.h);
    g.addColorStop(0, '#f0f0f3');
    g.addColorStop(1, '#b9b9c2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(mark.x, mark.y, mark.w, mark.h, 4);
    ctx.fill();
    ctx.fillStyle = '#0b0b0e';
    ctx.beginPath();
    ctx.roundRect(mark.x + mark.w * 0.3, mark.y + mark.h * 0.3, mark.w * 0.4, mark.h * 0.4, 2);
    ctx.fill();
    for (const t of navTexts) drawText(ctx, t);
    navHits.forEach((t, i) => drawText(ctx, t, hover.nav === i ? 'rgba(255,255,255,.96)' : t.fill));
    tex.needsUpdate = true;
  };

  /* ---- transparent DOM copy of the text ---- */
  const scrollTo = (href: string) => document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  const spanFor = (t: TextSpec) => {
    const el = document.createElement('span');
    el.className = 'gh-t';
    el.textContent = t.text;
    Object.assign(el.style, {
      left: `${t.x}px`,
      top: `${t.y - t.lh / 2}px`,
      fontSize: `${t.size}px`,
      fontWeight: String(t.weight),
      letterSpacing: `${t.ls}em`,
      lineHeight: `${t.lh}px`,
      transform: t.align === 'right' ? 'translateX(-100%)' : t.align === 'center' ? 'translateX(-50%)' : '',
    });
    return el;
  };
  const hitFor = (t: HitSpec, onClick: () => void, onHover: (on: boolean) => void, href?: string) => {
    const el = document.createElement(href ? 'a' : 'button');
    if (href) (el as HTMLAnchorElement).href = href;
    else (el as HTMLButtonElement).type = 'button';
    el.className = 'gh-hit';
    el.textContent = t.text;
    Object.assign(el.style, {
      left: `${t.rect.x}px`, top: `${t.rect.y}px`, width: `${t.rect.w}px`, height: `${t.rect.h}px`,
      fontSize: `${t.size}px`, lineHeight: `${t.rect.h}px`,
    });
    el.addEventListener('click', (e) => { e.preventDefault(); onClick(); });
    el.addEventListener('pointerenter', () => onHover(true));
    el.addEventListener('pointerleave', () => onHover(false));
    el.addEventListener('focus', () => onHover(true));
    el.addEventListener('blur', () => onHover(false));
    return el;
  };

  const rebuildDom = () => {
    navQuad.replaceChildren();
    pageQuad.replaceChildren();
    Object.assign(navQuad.style, { width: `${navRect.w}px`, height: `${navRect.h}px` });
    Object.assign(pageQuad.style, { width: `${pageRect.w}px`, height: `${pageRect.h}px` });
    for (const t of navTexts) navQuad.append(spanFor(t));
    navHits.forEach((t, i) => {
      const linkDef = content.navLinks[i];
      const isAction = t.key === 'nav-action';
      navQuad.append(hitFor(
        t,
        () => (isAction ? content.navAction.onClick() : scrollTo(linkDef.href)),
        (on) => { hover.nav = on ? i : -1; drawNav(); },
        isAction ? undefined : linkDef.href,
      ));
    });
    // the headline is one heading for screen readers
    const h1 = document.createElement('h1');
    h1.className = 'gh-h1';
    for (const t of pageTexts) (t.key === 'h1' || t.key === 'h2' ? h1 : pageQuad).append(spanFor(t));
    pageQuad.prepend(h1);
    if (pill) pageQuad.append(hitFor(pill, () => scrollTo(content.cta.href), (on) => { hover.cta = on; drawPage(); }, content.cta.href));
    if (link) pageQuad.append(hitFor(link, shatter, (on) => { hover.link = on; drawPage(); }));
  };

  const layoutDefs = () => {
    const narrow = portrait || W < 760;
    const title = narrow ? 20 : clamp(W * 0.0136, 19, 32);
    const body = narrow ? 13.5 : clamp(W * 0.0073, 13, 18);
    const gap = narrow ? 14 : clamp(W * 0.0105, 13, 24);
    Object.assign(defs.style, {
      left: `${W * (narrow ? 0.08 : 0.324)}px`,
      width: `${W * (narrow ? 0.84 : 0.339)}px`,
      fontSize: `${body}px`,
      top: '0px',
    });
    defsTitle.style.fontSize = `${title}px`;
    defs.querySelectorAll('p').forEach((p) => { p.style.marginTop = `${gap}px`; });
    const wanted = (narrow ? H * 0.26 : H * 0.359) - title;
    defs.style.top = `${Math.max(24, Math.min(wanted, H - defs.offsetHeight - 28))}px`;
    const backSize = clamp(W * 0.0066, 12, 17);
    const at = narrow ? { x: 0.2, y: 0.12 } : { x: 0.219, y: 0.238 };
    Object.assign(back.style, { left: `${W * at.x}px`, top: `${H * at.y}px`, fontSize: `${backSize}px` });
  };

  /* ---- glass geometry ---- */
  const toWorld = (p: V2): V2 => ({ x: p.x - W / 2, y: H / 2 - p.y });

  const slabGeometry = (block: V2[], inset: number, radius: number, depth: number, bevel: number) => {
    let world = block.map(toWorld);
    if (signedArea(world) < 0) world = world.reverse();
    const xs = world.map((p) => p.x);
    const ys = world.map((p) => p.y);
    const c = { x: xs.reduce((a, b) => a + b, 0) / xs.length, y: ys.reduce((a, b) => a + b, 0) / ys.length };
    const half = { x: (Math.max(...xs) - Math.min(...xs)) / 2, y: (Math.max(...ys) - Math.min(...ys)) / 2 };
    const local = insetPolygon(world.map((p) => ({ x: p.x - c.x, y: p.y - c.y })), inset);
    const shape = roundedShape(local, radius);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5,
    });
    geometry.translate(0, 0, -depth / 2);
    return { geometry, shape, c, half };
  };

  /** Flat copy of the shard outline just above its face; UVs point at the page position it covers. */
  const printGeometry = (shape: THREE.Shape, c: V2, rect: Rect) => {
    const g = new THREE.ShapeGeometry(shape, 5);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const bx = pos.getX(i) + c.x + W / 2;
      const by = H / 2 - (pos.getY(i) + c.y);
      uv.setXY(i, (bx - rect.x) / rect.w, 1 - (by - rect.y) / rect.h);
    }
    uv.needsUpdate = true;
    g.translate(0, 0, topZ + 0.6);
    return g;
  };

  const pointer = { x: 0, y: 0, inside: false, tx: 0, ty: 0, presence: 0, sx: 0, sy: 0 };

  const pointPosition = (id: string, t: number): V2 => {
    const p = points.get(id) as Pt;
    let x = p.x;
    let y = p.y;
    if (p.mode !== 'fixed') {
      x += 0.03 * Math.sin((t * Math.PI * 2) / p.px + p.fx);
      if (p.mode === 'free') y += 0.05 * Math.sin((t * Math.PI * 2) / p.py + p.fy);
      if (pointer.presence > 0.001) {
        // pointer in the pattern's own axes (the pattern is transposed on portrait screens)
        const nx = (pointer.sx - pageRect.x) / pageRect.w;
        const ny = (pointer.sy - pageRect.y) / pageRect.h;
        const mu = portrait ? Math.pow(Math.max(ny, 0), 1 / PORTRAIT_STRETCH) : nx;
        const mv = portrait ? nx : ny;
        const dw = portrait ? pageRect.h : pageRect.w;
        const dh = portrait ? pageRect.w : pageRect.h;
        const dx = (x - mu) * dw;
        const dy = (y - mv) * dh;
        const d = Math.hypot(dx, dy);
        const r = 0.6 * dw;
        if (d > 1 && d < r) {
          const f = 0.05 * Math.pow(1 - d / r, 2) * pointer.presence;
          x += (f * dx) / d;
          if (p.mode === 'free') y += (f * dy) / d;
        }
      }
    }
    return portrait
      ? { x: pageRect.x + y * pageRect.w, y: pageRect.y + Math.pow(clamp(x, 0, 1), PORTRAIT_STRETCH) * pageRect.h }
      : { x: pageRect.x + x * pageRect.w, y: pageRect.y + y * pageRect.h };
  };

  const rebuildGlass = (t: number) => {
    const bevel = 2.6 * S;
    const inset = (GAP / 2) * S + bevel;
    const radius = 10 * S;
    const depth = 13 * S;
    const apply = (piece: Piece, block: V2[], rect: Rect) => {
      const { geometry, shape, c, half } = slabGeometry(block, inset, radius, depth, bevel);
      piece.mesh.geometry.dispose();
      piece.mesh.geometry = geometry;
      piece.print.geometry.dispose();
      piece.print.geometry = printGeometry(shape, c, rect);
      piece.c = c;
      piece.half = half;
      const len = Math.hypot(c.x, c.y);
      piece.dir = len > 1 ? { x: c.x / len, y: c.y / len } : { x: 0, y: 1 };
    };
    cells.forEach((cell, i) => apply(cell, CELLS[i][1].map((id) => pointPosition(id, t)), pageRect));
    const n = navRect;
    apply(nav, [{ x: n.x, y: n.y }, { x: n.x + n.w, y: n.y }, { x: n.x + n.w, y: n.y + n.h }, { x: n.x, y: n.y + n.h }], navRect);
  };

  const rebuildSliver = () => {
    const k = Math.max(W / 1918, 0.6);
    const narrow = portrait || W < 760;
    const outline: [number, number][] = narrow
      ? [[0.06, 0.125], [0.33, 0.07], [0.38, 0.145], [0.07, 0.165]]
      : [[0.147, 0.243], [0.252, 0.169], [0.287, 0.277], [0.151, 0.258]];
    const { geometry, c, half } = slabGeometry(outline.map(([x, y]) => ({ x: x * W, y: y * H })), 2.4 * k, 9 * k, 11 * k, 2.4 * k);
    sliver.geometry.dispose();
    sliver.geometry = geometry;
    sliverState.c = c;
    sliverState.half = half;
  };

  /* ---- timeline ---- */
  type Mode = 'in' | 'home' | 'out' | 'defs';
  let mode: Mode = 'in';
  let started = performance.now() / 1000 + 0.15;
  const stagger = () => (mode === 'out' ? 0.05 : 0.03);

  const flight = (piece: Piece, now: number) => {
    if (mode === 'home') return 0;
    if (mode === 'defs') return 1;
    const q = clamp((now - started - piece.order * stagger()) / FLY, 0, 1);
    return mode === 'out' ? easeInCubic(q) : 1 - easeOutBack(q);
  };

  const showText = (on: boolean) => {
    textLayer.classList.toggle('is-on', on);
  };

  function shatter() {
    if (mode !== 'home') return;
    mode = 'out';
    started = performance.now() / 1000;
    showText(false);
    defs.classList.add('is-on');
    back.classList.add('is-on');
    Object.assign(sliverState, { from: 0, to: 1, t0: started + 0.3, dur: 0.55 });
  }

  function assemble() {
    if (mode !== 'defs' && mode !== 'out') return;
    mode = 'in';
    started = performance.now() / 1000;
    defs.classList.remove('is-on');
    back.classList.remove('is-on');
    Object.assign(sliverState, { from: sliverState.scale, to: 0, t0: started, dur: 0.3 });
  }
  back.addEventListener('click', assemble);

  /* ---- input ---- */
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    if (!pointer.inside) {
      pointer.sx = pointer.x;
      pointer.sy = pointer.y;
    }
    pointer.inside = true;
  };
  const onLeave = () => { pointer.inside = false; };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && active) assemble(); };
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerdown', onMove);
  host.addEventListener('pointerleave', onLeave);
  window.addEventListener('keydown', onKey);

  /* ---- build / resize ---- */
  const build = () => {
    W = host.clientWidth;
    H = host.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.set(0, 0, H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.updateProjectionMatrix();
    key.position.set(-W * 0.45, H * 0.6, 900);

    const block: Rect = { x: W * 0.055, y: W < 640 ? 16 : H * 0.085, w: W * 0.89, h: 0 };
    block.h = H - block.y * 2;
    S = Math.max(block.w / 1730, 0.55);
    glow.radius.value = 300 * S;
    topZ = 6.5 * S + 2.6 * S;
    const navH = Math.max(block.h * 0.108, 52);
    const navGap = Math.max(2, 8 - GAP * S);
    navRect = { x: block.x, y: block.y, w: block.w, h: navH };
    pageRect = { x: block.x, y: block.y + navH + navGap, w: block.w, h: block.h - navH - navGap };
    portrait = pageRect.w < pageRect.h * 0.95;

    layoutPage();
    layoutNav();
    pageTex?.tex.dispose();
    navTex?.tex.dispose();
    pageTex = makeTexture(pageRect.w, pageRect.h);
    navTex = makeTexture(navRect.w, navRect.h);
    pagePrint.map = pageTex.tex;
    navPrint.map = navTex.tex;
    pagePrint.needsUpdate = true;
    navPrint.needsUpdate = true;
    drawPage();
    drawNav();
    rebuildDom();
    layoutDefs();
    rebuildGlass(performance.now() / 1000);
    rebuildSliver();
  };

  /* ---- frame ---- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmp = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const tip = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const meshes = pieces.map((p) => p.mesh);

  const project = (x: number, y: number): V2 => {
    const w = toWorld({ x, y });
    tmp.set(w.x, w.y, topZ).applyMatrix4(slab.matrixWorld).project(camera);
    return { x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * H };
  };
  const placeQuad = (el: HTMLElement, r: Rect) => {
    const m = matrix3dFor(r.w, r.h, [
      project(r.x, r.y), project(r.x + r.w, r.y), project(r.x + r.w, r.y + r.h), project(r.x, r.y + r.h),
    ]);
    if (m) el.style.transform = m;
  };

  /** Pointer offset from a centre, −1…1 (y up). */
  const pointerOffset = (c: V2, half: V2): V2 => ({
    x: clamp((pointer.x - W / 2 - c.x) / half.x, -1, 1),
    y: clamp((H / 2 - pointer.y - c.y) / half.y, -1, 1),
  });

  let last = performance.now();
  let lastGlass = 0;

  const frame = (ms: number) => {
    const now = ms / 1000;
    const dt = Math.min((ms - last) / 1000, 0.05);
    last = ms;

    // tilt, as if the slab is pressed at the pointer
    const k = 1 - Math.exp(-dt / 0.3);
    pointer.tx += ((pointer.inside ? (pointer.x / W) * 2 - 1 : 0) - pointer.tx) * k;
    pointer.ty += ((pointer.inside ? (pointer.y / H) * 2 - 1 : 0) - pointer.ty) * k;
    pointer.presence += ((pointer.inside ? 1 : 0) - pointer.presence) * k;
    pointer.sx += (pointer.x - pointer.sx) * k;
    pointer.sy += (pointer.y - pointer.sy) * k;
    slab.rotation.set(
      THREE.MathUtils.degToRad(pointer.ty * 5.5 - 0.8),
      THREE.MathUtils.degToRad(pointer.tx * 7 - 1.2),
      0,
    );
    glow.mouse.value.set(pointer.x - W / 2, H / 2 - pointer.y);
    glow.amount.value = pointer.presence;

    // end of a transition
    if ((mode === 'in' || mode === 'out') && now - started > FLY + stagger() * (pieces.length - 1) + 0.02) {
      mode = mode === 'in' ? 'home' : 'defs';
      if (mode === 'home') showText(true);
    }

    if (ms - lastGlass > 22 && mode !== 'defs') {
      rebuildGlass(now);
      lastGlass = ms;
    }

    // which shard is under the pointer
    let hit: THREE.Object3D | null = null;
    if (pointer.inside && (mode === 'home' || mode === 'defs')) {
      ndc.set((pointer.x / W) * 2 - 1, 1 - (pointer.y / H) * 2);
      raycaster.setFromCamera(ndc, camera);
      hit = raycaster.intersectObjects(mode === 'home' ? meshes : [sliver], false)[0]?.object ?? null;
    }

    for (const p of pieces) {
      const on = hit === p.mesh;
      const off = on ? pointerOffset(p.c, p.half) : { x: 0, y: 0 };
      const target = { lift: on ? (p === nav ? 32 : 50) * S : 0, x: -off.y * 0.24, y: off.x * 0.24, glow: on ? 1 : 0 };
      if (p.id === 'A' || p.id === 'B') {
        // these two carry the headline: move them gently so the words don't split
        target.lift *= 0.2;
        target.x *= 0.2;
        target.y *= 0.2;
      }
      if (p === nav) target.x *= 0.5; // a wide thin bar needs less tip
      if (p === nav) target.y *= 0.25;
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        p.liftV += (170 * (target.lift - p.lift) - 19 * p.liftV) * h;
        p.lift += p.liftV * h;
        p.tipXV += (170 * (target.x - p.tipX) - 19 * p.tipXV) * h;
        p.tipX += p.tipXV * h;
        p.tipYV += (170 * (target.y - p.tipY) - 19 * p.tipYV) * h;
        p.tipY += p.tipYV * h;
        p.glowV += (170 * (target.glow - p.glow) - 19 * p.glowV) * h;
        p.glow += p.glowV * h;
      }
      const g = clamp(p.glow, 0, 1);
      p.mesh.material.iridescence = lerp(0.55, 1, g);
      p.mesh.material.envMapIntensity = ENV * lerp(1, 1.9, g);

      const f = flight(p, now);
      const reach = Math.max(W, H);
      p.mesh.visible = mode !== 'defs';
      p.mesh.position.set(
        p.c.x + p.dir.x * p.dist * reach * f,
        p.c.y + p.dir.y * p.dist * reach * f - p.down * H * f - p.grav * H * f * Math.abs(f),
        p.lift + p.near * S * f,
      );
      tip.setFromEuler(euler.set(p.tipX, p.tipY, 0));
      p.mesh.quaternion.copy(spin.setFromAxisAngle(p.axis, p.tumble * f)).multiply(tip);
    }

    // back sliver
    const sq = clamp((now - sliverState.t0) / sliverState.dur, 0, 1);
    sliverState.scale = lerp(sliverState.from, sliverState.to, sliverState.to ? easeOutBack(sq) : easeOutCubic(sq));
    sliver.visible = sliverState.scale > 0.002;
    if (sliver.visible) {
      const off = hit === sliver ? pointerOffset(sliverState.c, sliverState.half) : { x: 0, y: 0 };
      const ks = 1 - Math.exp(-dt / 0.12);
      sliverState.tipX += (-off.y * 0.14 - sliverState.tipX) * ks;
      sliverState.tipY += (off.x * 0.14 - sliverState.tipY) * ks;
      sliver.position.set(sliverState.c.x, sliverState.c.y, 0);
      sliver.rotation.set(
        -0.08 + Math.sin(now * 5.6) * 0.03 + sliverState.tipX,
        -0.16 + Math.sin(now * 5 + 1) * 0.035 + sliverState.tipY,
        0,
      );
      sliver.scale.setScalar(Math.max(sliverState.scale, 0.002));
    }

    slab.updateMatrixWorld(true);
    if (mode === 'home') {
      placeQuad(navQuad, navRect);
      placeQuad(pageQuad, pageRect);
    }
    renderer.render(scene, camera);
  };

  /* ---- run only while the hero is on screen ---- */
  let raf = 0;
  let active = false;
  const loop = (ms: number) => {
    raf = requestAnimationFrame(loop);
    if (W && H) frame(ms);
  };
  const setActive = (on: boolean) => {
    if (on === active) return;
    active = on;
    cancelAnimationFrame(raf);
    if (on) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  let onScreen = true;
  const sync = () => setActive(onScreen && !document.hidden);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); });
  io.observe(host);
  document.addEventListener('visibilitychange', sync);
  const ro = new ResizeObserver(() => {
    if (host.clientWidth !== W || host.clientHeight !== H) build();
  });
  ro.observe(host);

  build();
  sync();

  let disposed = false;
  // draw again once Inter has loaded, so the print and the text layer line up
  Promise.all(['400', '500', '600'].map((w) => document.fonts.load(`${w} 20px Inter`)))
    .then(() => { if (!disposed) build(); })
    .catch(() => {});

  return {
    dispose() {
      disposed = true;
      setActive(false);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('keydown', onKey);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onMove);
      host.removeEventListener('pointerleave', onLeave);
      for (const p of pieces) {
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        p.print.geometry.dispose();
      }
      navPrint.dispose();
      pagePrint.dispose();
      sliver.geometry.dispose();
      sliver.material.dispose();
      pageTex?.tex.dispose();
      navTex?.tex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      host.replaceChildren();
    },
  };
}
