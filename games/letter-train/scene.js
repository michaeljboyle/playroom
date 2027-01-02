// The toy railway: every solid shape, the train, the countryside going by, and the smoke and steam.
// The camera looks down at 45 degrees, from 45 degrees to one side. The train runs along x and stays in the
// middle; the world moves past it. Things are made of the parts described in things.js.
import * as THREE from './three.module.min.js';
import GLYPHS from './glyphs.js';
import { THINGS, TURN } from './things.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---- Shapes, each one unit across ----
function lathe(points, n = 28) { return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n); }
function solid(shape, depth = 1, bevel = .03) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 14 });
  return g.translate(0, 0, bevel - depth / 2);
}
const poly = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
// Letter outlines: M, L, H, V, Q and Z, all absolute.
function glyph(ch) {
  const p = new THREE.ShapePath(); let x = 0, y = 0;
  for (const [, op, rest] of GLYPHS[ch].matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (rest.match(/-?\d+/g) || []).map(Number);
    if (op === 'M') { [x, y] = n; p.moveTo(x, y); for (let i = 2; i < n.length; i += 2) p.lineTo(x = n[i], y = n[i + 1]); }
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) p.lineTo(x = n[i], y = n[i + 1]);
    else if (op === 'H') for (const v of n) p.lineTo(x = v, y);
    else if (op === 'V') for (const v of n) p.lineTo(x, y = v);
    else if (op === 'Q') for (let i = 0; i < n.length; i += 4) p.quadraticCurveTo(n[i], n[i + 1], x = n[i + 2], y = n[i + 3]);
  }
  return p.toShapes();
}
function letterShape(ch, tall, wide, depth) { // centred, as big as fits
  const g = new THREE.ExtrudeGeometry(glyph(ch), { depth: 1, bevelEnabled: false, curveSegments: 8 });
  g.computeBoundingBox(); const b = g.boundingBox, k = Math.min(tall / 740, wide / (b.max.x - b.min.x), tall * 1.12 / (b.max.y - b.min.y));
  return g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0).scale(k, k, depth);
}
function roundBox(w, h, d) {
  const r = Math.min(.09, .32 * Math.min(w, h, d)), g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, v = V(0, 0, 0);
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)], q = c.map(x => Math.sign(x) * Math.max(0, (Math.abs(x) - .1) / .4));
    v.set(...q).normalize(); n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, ...c.map((x, j) => Math.sign(x) * half[j] + v.getComponent(j) * r));
  }
  return g;
}
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const SHAPES = {
  ball: () => new THREE.SphereGeometry(.5, 26, 18),
  can: () => lathe([[0, -.5], [.45, -.5], [.49, -.48], [.5, -.44], [.5, .44], [.49, .48], [.45, .5], [0, .5]]),
  cone: () => lathe([[0, -.5], [.47, -.5], [.5, -.47], [.49, -.42], [.06, .45], [.03, .49], [0, .5]]),
  ring: () => new THREE.TorusGeometry(.43, .07, 10, 32),
  disc: () => new THREE.TorusGeometry(.405, .095, 8, 40).scale(1, 1, .3),
  dome: () => lathe([[0, 0], [.5, 0], ...Array.from({ length: 12 }, (_, i) => [.5 * Math.cos((i + 1) * PI / 24), .5 * Math.sin((i + 1) * PI / 24)]), [0, .5]]),
  hill: () => lathe([[0, -.5], [.5, -.5], [.38, -.25], [.27, .1], [.2, .42], [.18, .5], [0, .5]]),
  smile: () => new THREE.TorusGeometry(.5, .1, 8, 18, PI).rotateZ(PI).scale(1, .8, .8),
  wedge: () => solid(poly([[-.5, -.5], [.5, -.5], [0, .5]])),
  slice: () => solid(poly([[-.5, .5], [.5, .5], [0, -.5]])).rotateX(-PI / 2),
  delta: () => solid(poly([[-.5, .5], [.5, .5], [.5, .36], [.06, -.5], [-.06, -.5], [-.5, .36]])).rotateX(-PI / 2),
  half: () => { const s = new THREE.Shape(); s.absarc(0, 0, .5, PI, 2 * PI); s.closePath(); return solid(s).rotateX(-PI / 2); },
  hull: () => solid(poly([[-.5, .5], [.5, .5], [.34, -.5], [-.36, -.5]])),
  sail: () => solid(poly([[-.5, -.5], [.5, -.5], [-.5, .5]]), 1, .01),
  pants: () => solid(poly([[-.5, .5], [.5, .5], [.5, -.2], [.14, -.5], [0, -.12], [-.14, -.5], [-.5, -.2]])),
  moon: () => { const s = new THREE.Shape(); const A = .95, E = 2 * PI - .25, c = [.27, .16], q = a => [.5 * Math.cos(a), .5 * Math.sin(a)], on = a => { const [x, y] = q(a); return Math.atan2(y - c[1], x - c[0]); }, r = Math.hypot(q(A)[0] - c[0], q(A)[1] - c[1]); s.absarc(0, 0, .5, A, E, false); s.absarc(...c, r, on(E), on(A) - 2 * PI, true); return solid(s, 1, .02); },
  zero: () => { const g = letterShape('0', 1, 1, 1); return g.translate(0, .5, -.5); },
};
// All the parts of a thing become one solid, with its colours painted on: quick to draw.
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 });
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), C = new THREE.Color();
function weld(parts) {
  const pos = [], nor = [], col = [], idx = [];
  for (const { g, c, at, size, turn } of parts) {
    const box = g === 'box', m = (box ? once('box' + size, () => roundBox(...size)) : once(g, SHAPES[g])).clone();
    M.compose(V(...at), Q.setFromEuler(EU.set(...turn, 'YXZ')), box ? V(1, 1, 1) : V(...size)); m.applyMatrix4(M);
    const p = m.attributes.position, base = pos.length / 3, flip = M.determinant() < 0;
    C.set(c);
    for (let i = 0; i < p.count; i++) col.push(C.r, C.g, C.b);
    for (const v of p.array) pos.push(v); for (const v of m.attributes.normal.array) nor.push(v);
    const ix = m.index ? [...m.index.array] : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) idx.push(base + ix[i], base + ix[i + (flip ? 2 : 1)], base + ix[i + (flip ? 1 : 2)]);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx);
  return out;
}
const mesh = geo => { const m = new THREE.Mesh(geo, paint); m.castShadow = m.receiveShadow = true; return m; };
const P = (g, c, at, size, turn = [0, 0, 0]) => ({ g, c, at, size, turn });
const K = '#22223a', G = '#39a84e', R = '#e5322b', Y = '#ffcf1f', B = '#2b6be4', W = '#ffffff', GR = '#8d93a6', r90 = PI / 2;

// Something to look at: turned to the camera and tipped back a little.
export function thing(name) {
  const inner = mesh(once('thing ' + name, () => weld(THINGS[name]))), o = new THREE.Group();
  inner.rotation.set(-.2, PI / 4 + (TURN[name] || 0), 0, 'YXZ'); o.add(inner); return o;
}

// ---- Letters stand on a small flat wagon ----
const COLORS = ['#e5322b', '#2b6be4', '#8038b8', '#e8641b'];
function wheelset(d) { return once('wheel' + d, () => weld([...[-.52, .52].flatMap(z => [P('can', K, [0, 0, z], [d, .13, d], [r90, 0, 0]), P('can', R, [0, 0, z + Math.sign(z) * .05], [d * .72, .08, d * .72], [r90, 0, 0]), ...[0, 1].map(i => P('box', Y, [0, 0, z + Math.sign(z) * .09], [d * .62, d * .12, .03], [0, 0, i * r90])), P('can', W, [0, 0, z + Math.sign(z) * .08], [d * .2, .1, d * .2], [r90, 0, 0])]), P('can', GR, [0, 0, 0], [.1, 1, .1], [r90, 0, 0])])); }
function rolling(o, xs, d) { o.wheels = o.wheels || []; for (const x of xs) { const w = mesh(wheelset(d)); w.position.set(x, d / 2, 0); w.r = d / 2; o.add(w); o.wheels.push(w); } return o; }
export function letterCar(ch, color) {
  const o = new THREE.Group(), base = COLORS[color % 4];
  o.add(mesh(once('flat' + color, () => weld([P('box', base, [0, .52, 0], [1.75, .2, 1.1]), P('box', '#f4c98a', [0, .64, 0], [1.6, .08, .96]), P('box', GR, [.95, .48, 0], [.3, .1, .16]), P('box', GR, [-.95, .48, 0], [.3, .1, .16])]))));
  rolling(o, [-.5, .5], .5);
  const face = new THREE.Group(); face.rotation.set(-.55, PI / 4, 0, 'YXZ'); face.position.set(-.05, 1.36, -.05);
  face.add(mesh(once('tile', () => weld([P('box', W, [0, 0, 0], [1.55, 1.55, .26])]))));
  const l = new THREE.Mesh(once('letter ' + ch, () => letterShape(ch, 1.02, 1.2, .13)), once('ink' + color, () => new THREE.MeshStandardMaterial({ color: base, roughness: .45 })));
  l.position.z = .12; l.castShadow = true; face.add(l);
  o.add(face); o.face = face; return o;
}

// ---- The engine, face first along +x ----
function makeEngine() {
  const o = new THREE.Group(), body = new THREE.Group();
  const look = (az, el, r) => [1.16 + .36 * r * Math.cos(el) * Math.cos(az), 1.16 + .52 * r * Math.sin(el), .53 * r * Math.cos(el) * Math.sin(az)];
  body.add(mesh(weld([
    P('box', R, [-.02, .56, 0], [2.75, .18, 1.02]), P('can', G, [.3, 1.16, 0], [1.04, 1.5, 1.04], [0, 0, r90]),
    ...[-.2, .3, .8].map(x => P('can', Y, [x, 1.16, 0], [1.07, .07, 1.07], [0, 0, r90])),
    P('can', K, [1.06, 1.16, 0], [1.1, .22, 1.1], [0, 0, r90]), P('ball', '#ffe9c9', [1.16, 1.16, 0], [.7, 1, 1]),
    ...[.02, .82].flatMap(az => { const [x, y, z] = look(az, .42, .98); return [P('ball', W, [x, y, z], [.2, .28, .25]), P('ball', K, [x + .07, y + .03, z + .05], [.12, .17, .15]), P('ball', W, [x + .12, y + .09, z + .06], [.045, .05, .045])]; }),
    ...Array.from({ length: 21 }, (_, i) => { const q = i / 10 - 1; return P('ball', K, look(.42 + q * .46, -.07 - .24 * (1 - q * q), .985), [.06, .06, .06]); }),
    P('ball', '#ffab9a', look(-.32, .0, .98), [.1, .14, .14]), P('ball', '#ffab9a', look(1.16, .0, .98), [.12, .14, .14]),
    P('box', G, [-.86, 1.28, 0], [.95, 1.28, 1.14]), P('box', '#bfe6ff', [-.86, 1.56, .56], [.52, .42, .05]), P('box', '#bfe6ff', [-.86, 1.56, -.56], [.52, .42, .05]), P('box', '#bfe6ff', [-.4, 1.66, .3], [.05, .3, .3]), P('box', Y, [-.86, 1.27, .575], [.7, .07, .03]),
    P('box', R, [-.86, 2.0, 0], [1.25, .15, 1.42]), P('box', R, [-.86, 2.1, 0], [.95, .1, 1.1]),
    P('can', K, [.84, 1.86, 0], [.27, .56, .27]), P('can', K, [.84, 2.14, 0], [.42, .16, .42]), P('can', Y, [.84, 2.04, 0], [.37, .07, .37]),
    P('ball', Y, [.22, 1.68, 0], [.44, .42, .44]), P('can', Y, [-.18, 1.8, 0], [.1, .34, .1]), P('can', Y, [-.18, 1.95, 0], [.17, .06, .17]),
    ...[-.56, .56].flatMap(z => [P('box', GR, [.9, .6, z], [.62, .3, .22]), P('can', Y, [1.18, .6, z], [.2, .1, .2], [0, 0, r90])]),
    P('box', R, [1.34, .52, 0], [.14, .24, 1.2]), ...[-.4, .4].map(z => P('can', GR, [1.46, .54, z], [.22, .16, .22], [0, 0, r90])),
    ...[-.4, -.2, 0, .2, .4].map(z => P('box', Y, [1.48, .27, z], [.34, .07, .1], [0, 0, -.7])), P('box', GR, [-1.5, .48, 0], [.3, .1, .16]),
  ])));
  o.add(body); o.body = body; rolling(o, [-.95, -.18], .74); rolling(o, [.62, 1.06], .44);
  o.rods = [-.68, .68].map(z => { const r = mesh(once('rod', () => weld([P('box', '#dfe3ec', [0, 0, 0], [1.02, .1, .06])]))); r.position.z = z; o.add(r); return r; });
  return o;
}
function makeWagon() {
  const o = new THREE.Group();
  o.add(mesh(weld([P('box', K, [0, .5, 0], [4.1, .14, .9]), P('box', '#d9a566', [0, .6, 0], [4.15, .1, 1.2]), ...[-.62, .62].flatMap(z => [P('box', B, [0, .8, z], [4.2, .38, .12]), P('box', Y, [0, 1.0, z], [4.24, .07, .15])]), ...[-2.06, 2.06].map(x => P('box', B, [x, .8, 0], [.12, .38, 1.3])), ...[-.68, .68].map(x => P('box', B, [x, .74, 0], [.07, .24, 1.2])), P('box', GR, [2.25, .48, 0], [.34, .1, .16]), P('box', GR, [-2.25, .48, 0], [.34, .1, .16])])));
  return rolling(o, [-1.5, -.95, .95, 1.5], .48);
}

// ---- Countryside ----
const tree = (c, h = 1) => [P('can', '#8a5733', [0, .4 * h, 0], [.28, .9 * h, .28]), P('ball', c, [0, 1.35 * h, 0], [1.5, 1.4, 1.5]), P('ball', c, [.42, 1.0 * h, .3], [.95, .85, .95]), P('ball', c, [-.42, 1.1 * h, .2], [.9, .85, .9])];
const SCENE = {
  oak: [1.0, () => tree('#3f9d4a')], lime: [.9, () => tree('#64b944', 1.15)], blossom: [.9, () => tree('#f7a8c4')],
  pine: [.8, () => [P('can', '#8a5733', [0, .3, 0], [.26, .6, .26]), ...[[.95, 1.5, 1.1], [1.55, 1.2, 1], [2.1, .85, .9]].map(([y, w, h]) => P('cone', '#2d8a57', [0, y, 0], [w, h, w]))]],
  bush: [.5, () => [P('ball', '#57b04a', [0, .25, 0], [.9, .75, .8]), P('ball', '#57b04a', [.4, .2, .1], [.6, .5, .6]), ...[[.1, .55, .25], [-.25, .45, .25], [.45, .4, .3]].map(p => P('ball', '#ff6b6b', p, [.13, .13, .13]))]],
  flowers: [.4, () => [[0, 0, Y], [.4, .25, W], [-.35, .3, P2], [.15, .55, R], [-.3, -.3, W]].flatMap(([x, z, c]) => [P('can', G, [x, .13, z], [.04, .26, .04]), ...[0, 1, 2, 3, 4].map(i => P('ball', c, [x + .085 * Math.sin(i * 1.257), .28, z + .085 * Math.cos(i * 1.257)], [.12, .06, .12])), P('ball', '#ff9a1f', [x, .31, z], [.09, .07, .09])])],
  rocks: [.5, () => [P('ball', '#a9afbf', [0, .2, 0], [.9, .6, .7]), P('ball', '#8f96a8', [.45, .12, .25], [.5, .36, .45])]],
  cottage: [1.5, () => [P('box', '#ffe9c4', [0, .7, 0], [1.9, 1.4, 1.5]), { ...P('wedge', '#d9473d', [0, 1.85, 0], [2.3, .95, 1.85]) }, P('box', '#8a5733', [.45, .5, .76], [.44, .95, .06]), P('box', '#9fdcff', [-.42, .78, .76], [.52, .48, .06]), P('box', '#9fdcff', [.96, .78, .1], [.06, .48, .5]), P('box', '#b5502f', [-.55, 2.1, -.2], [.3, .7, .3])]],
  barn: [1.7, () => [P('box', '#c93b32', [0, .8, 0], [1.9, 1.6, 2.2]), P('wedge', '#6b4a3a', [0, 2.0, 0], [2.3, .9, 2.5]), P('box', W, [0, .62, 1.11], [1.0, 1.2, .05]), P('box', '#c93b32', [0, .62, 1.13], [.82, 1.04, .05])]],
  pond: [1.8, () => [P('can', '#e9d8a6', [0, .01, 0], [3.5, .06, 2.7]), P('can', '#5cc4ee', [0, .03, 0], [3.15, .07, 2.35]), P('ball', W, [.5, .2, .1], [.5, .32, .34]), P('ball', W, [.72, .42, .18], [.24, .24, .24]), P('cone', '#ff8a22', [.88, .4, .24], [.1, .16, .1], [0, 0, -r90]), P('ball', '#4aa35a', [-.8, .07, .5], [.5, .05, .4]), P('ball', '#f7a8c4', [-.8, .13, .5], [.16, .12, .16])]],
  hill: [2.2, () => [P('dome', '#74c25f', [0, -.05, 0], [5, 2.6, 4.2]), P('can', '#8a5733', [.2, 1.5, 0], [.16, .6, .16]), P('ball', '#3f9d4a', [.2, 2.0, 0], [.9, .85, .9])]],
  sheep: [.6, () => [P('ball', W, [0, .45, 0], [.95, .62, .62]), P('ball', W, [-.25, .55, .1], [.5, .45, .5]), P('ball', K, [.5, .55, .05], [.34, .32, .28]), ...[-.25, .25].flatMap(x => [-.15, .15].map(z => P('can', K, [x, .13, z], [.09, .28, .09])))]],
  tower: [1, () => [...[-.4, .4].flatMap(x => [-.4, .4].map(z => P('can', '#8a5733', [x, .8, z], [.13, 1.6, .13]))), P('can', '#b5713c', [0, 2.0, 0], [1.3, 1.0, 1.3]), ...[1.7, 2.3].map(y => P('can', GR, [0, y, 0], [1.34, .08, 1.34])), P('cone', R, [0, 2.75, 0], [1.5, .55, 1.5])]],
  launchpad: [1.8, () => [P('can', '#b9bfcc', [0, .08, 0], [3, .16, 3]), P('can', W, [0, 1.5, 0], [.9, 1.8, .9]), P('cone', R, [0, 2.8, 0], [.9, .9, .9]), P('ball', '#9fdcff', [.24, 1.9, .28], [.36, .4, .36]), ...[0, 1, 2, 3].map(i => P('box', B, [.5 * Math.sin(i * r90), .75, .5 * Math.cos(i * r90)], [.1, .85, .55], [0, i * r90, 0])), P('box', '#e2483d', [-1.05, 1.5, -.5], [.3, 2.9, .3]), P('box', '#e2483d', [-.65, 2.2, -.35], [.7, .1, .1])]],
  airfield: [2.2, () => [P('box', '#70758a', [0, .02, 0], [6, .06, 1.5]), ...[-2, -1, 0, 1, 2].map(x => P('box', W, [x, .05, 0], [.5, .03, .1])), P('can', W, [-.4, .55, 0], [.5, 1.9, .5], [0, 0, r90]), P('ball', W, [.55, .55, 0], [.7, .5, .5]), P('ball', '#9fdcff', [.45, .7, 0], [.4, .3, .36]), P('box', B, [-.35, .55, 0], [.55, .07, 2.3]), P('box', B, [-1.3, .6, 0], [.35, .06, .8]), P('box', R, [-1.3, .9, 0], [.35, .55, .07])]],
};
const P2 = '#ff9dbd';
const SPAN = 40; // the countryside repeats after this far

// ---- Smoke and steam: soft, lit puffs that billow, curl and thin out ----
const MANY = 420;
function makeSmoke(scene) {
  const n = 128, px = new Uint8Array(n * n * 4), lattice = {};
  const at = (f, x, y) => lattice[f + '_' + (x % f) + '_' + (y % f)] ??= Math.random();
  const ease = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, a = .5;
    for (const f of [4, 8, 16, 32]) { const u = x / n * f, w = y / n * f, i = u | 0, j = w | 0, s = ease(u - i), t = ease(w - j); v += a * ((at(f, i, j) * (1 - s) + at(f, i + 1, j) * s) * (1 - t) + (at(f, i, j + 1) * (1 - s) + at(f, i + 1, j + 1) * s) * t); a /= 2; }
    px.set([v / .94 * 255, 0, 0, 255], (y * n + x) * 4);
  }
  const noise = new THREE.DataTexture(px, n, n); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = noise.minFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(MANY * 3), look = new Float32Array(MANY * 4), tone = new Float32Array(MANY * 2);
  const put = (k, a, s) => { const t = new THREE.BufferAttribute(a, s); t.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, t); return t; };
  const attrs = [put('position', pos, 3), put('look', look, 4), put('tone', tone, 2)];
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { noise: { value: noise }, scale: { value: 1 } },
    vertexShader: `attribute vec4 look; attribute vec2 tone; uniform float scale; varying vec4 vl; varying vec2 vt;
      void main(){ vl=look; vt=tone; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=look.x*scale; }`,
    // look: size, age 0-1, seed, strength. tone: how dark, slow roll
    fragmentShader: `uniform sampler2D noise; varying vec4 vl; varying vec2 vt;
      float cloud(vec2 p){ return texture2D(noise,p).r; }
      void main(){
        vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float r=length(p); if(r>1.) discard;
        float age=vl.y, sn=sin(vt.y), cs=cos(vt.y); vec2 q=mat2(cs,-sn,sn,cs)*p;
        vec2 o=vec2(vl.z*7.31,vl.z*3.77);
        vec2 w=q+(vec2(cloud(q*.16+o),cloud(q*.16+o.yx+.5))-.5)*.9; // ragged, not round
        float rim=0.; vec3 N=vec3(0.,0.,.001); // nine lobes, melted together where they meet
        for(int i=0;i<9;i++){
          float f=float(i), a=f*2.4+vl.z*6.28, d=i==0?0.:.3+.27*fract(f*.618+vl.z), s=i==0?.5:.27+.16*fract(f*.37+vl.z*3.);
          vec2 c=w-vec2(cos(a),sin(a))*d; float k=dot(c,c)/(s*s); rim=max(rim,1.-k);
          if(k<1.){ float z=s*sqrt(1.-k)+.32*(1.-d); N+=exp(z*11.)*(1.-k)*vec3(mat2(cs,sn,-sn,cs)*c/s,sqrt(1.-k)); }
        }
        float lump=cloud(q*.3+o*1.7+age*.1);
        float body=smoothstep(0.,mix(.3,.75,age),rim-(.5-lump)*.5);
        float thin=smoothstep(age*1.05-.5,age*1.05+.05,lump*.75+rim*.3);
        float a=body*thin*vl.w*(1.-smoothstep(.85,1.,r)); if(a<.004) discard;
        N=normalize(mix(vec3(p*.9,.55),normalize(N),mix(.55,.3,age)));
        float lit=clamp(dot(N,normalize(vec3(-.5,.8,.45)))*.6+.45+(lump-.5)*.22,0.,1.);
        vec3 pale=mix(vec3(.74,.80,.90),vec3(1.),lit), dark=mix(vec3(.27,.28,.35),vec3(.74,.75,.80),lit);
        gl_FragColor=vec4(mix(pale,dark,vt.x*(1.-age*.65)),a);
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const live = [];
  // from, speed, size at birth and at the end, seconds, darkness 0-1, strength
  function puff(x, y, z, vx, vy, vz, a, b, life, dark, strong, heavy = 0) {
    if (live.length >= MANY) live.shift();
    live.push({ x, y, z, vx, vy, vz, a, b, life: life * rnd(.85, 1.2), t: 0, dark, strong, seed: Math.random(), roll: rnd(0, 6.3), turn: rnd(-.7, .7), heavy, sway: rnd(0, 6.3) });
  }
  function step(dt, wind) {
    for (let i = live.length; i--;) { const p = live[i]; p.t += dt; if (p.t >= p.life) { live.splice(i, 1); continue; }
      const drag = Math.exp(-dt * 1.9), k = 1 - Math.exp(-dt * 3.2);
      p.vx = p.vx * drag; p.vz *= drag; p.vy = p.vy * drag + (p.heavy ? .25 : .95) * dt;
      p.wind = (p.wind || 0) + (-wind * .92 - (p.wind || 0)) * k;
      const c = p.t * 1.7 + p.sway;
      p.x += (p.vx + p.wind + .22 * Math.sin(c)) * dt; p.y = Math.max(.12, p.y + p.vy * dt); p.z += (p.vz + .18 * Math.cos(c * .8)) * dt; p.roll += p.turn * dt; }
    live.sort((a, b) => (a.x + a.z + a.y * 1.414) - (b.x + b.z + b.y * 1.414)); // far ones first
    live.forEach((p, i) => { const u = p.t / p.life;
      pos.set([p.x, p.y, p.z], i * 3); look.set([p.a + (p.b - p.a) * (1 - (1 - u) ** 2.2), u, p.seed, p.strong * clamp(p.t * 14) * (1 - u * u)], i * 4); tone.set([p.dark, p.roll], i * 2); });
    geo.setDrawRange(0, live.length); for (const a of attrs) a.needsUpdate = true;
  }
  return { puff, step, live, mat };
}

// ---- Everything together ----
export function railway(canvas, still) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fd36f');
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160), FROM = V(1, Math.SQRT2, 1).normalize();
  cam.position.copy(FROM).multiplyScalar(70); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  scene.add(new THREE.HemisphereLight('#f3f9ff', '#a5cf86', 1.75));
  const sun = new THREE.DirectionalLight('#fff3d8', 2.5); sun.position.set(-9, 22, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: '#8fd36f', roughness: 1 })); ground.rotation.x = -r90; ground.receiveShadow = true; scene.add(ground);

  // The line
  const bed = mesh(weld([P('box', '#cdbb97', [0, .0, 0], [60, .12, 2.0]), ...[-.52, .52].map(z => P('box', '#8d93a6', [0, .17, z], [60, .1, .1]))])); bed.castShadow = false; scene.add(bed);
  const sleepers = new THREE.Group(); { const g = weld([P('box', '#8a5733', [0, .09, 0], [.28, .1, 1.6])]); for (let i = -22; i <= 22; i++) { const s = mesh(g); s.castShadow = false; s.position.x = i * .8; sleepers.add(s); } } scene.add(sleepers);

  const world = []; // things that go by: {o, x}
  const goes = (name, x, z, size = 1, turn = 0) => { const o = mesh(once('scene ' + name, () => weld(SCENE[name][1]()))); o.position.z = z; o.scale.setScalar(size); o.rotation.y = turn; scene.add(o); world.push({ o, x }); };
  { const taken = [], free = (x, z, r) => taken.every(([a, b, q]) => { let d = Math.abs(a - x); d = Math.min(d, SPAN - d); return Math.hypot(d, b - z) > r + q; });
    const plant = (name, x, z, size = 1, turn = 0) => { const r = SCENE[name][0] * size; if (!free(x, z, r)) return; taken.push([x, z, r]); goes(name, x, z, size, turn); };
    let seed = 7; const rand = (a, b) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
    for (const [n, x, z, t] of [['launchpad', 6, -9, 0], ['airfield', -9, -10, 0], ['pond', -1, 9.5, .3], ['cottage', 14, -8.5, 0], ['cottage', -14, 9.5, r90], ['barn', -18, -8, .4], ['barn', 10, 10.5, r90], ['hill', 0, -13, 0], ['hill', 18, 12, 0], ['hill', -8, 14, 0], ['pond', -17, -13.5, 0], ['tower', -2.5, -7.4, 0], ['cottage', 4, 13.5, r90]]) plant(n, x, z, 1, t);
    const few = ['oak', 'lime', 'pine', 'pine', 'blossom', 'oak', 'bush', 'rocks', 'sheep', 'flowers', 'lime', 'sheep'];
    for (let i = 0; i < 420; i++) { const far = rand(0, 1) < .5; plant(few[i % few.length], rand(-SPAN / 2, SPAN / 2), far ? rand(-17, -6) : rand(6.4, 17), rand(.85, 1.2), rand(-.5, .5)); }
    for (let i = 0; i < 60; i++) { const z = rand(1.5, 5.6) * (i % 2 ? 1 : -1); plant(i % 3 ? 'flowers' : 'bush', rand(-SPAN / 2, SPAN / 2), z, .8, rand(0, 6)); } }

  // The station comes round each time: a platform in front of the train, a house behind it
  const stops = [0, 1].map(i => { const o = new THREE.Group(); const roof = [R, B][i];
    o.add(mesh(weld([P('box', '#e9cfa0', [1.3, .16, 3.45], [11, .36, 3.1]), P('box', W, [1.3, .35, 2.05], [11, .03, .16]), ...Array.from({ length: 10 }, (_, j) => P('box', '#dabd8a', [-3.65 + j * 1.1, .345, 3.5], [.05, .03, 2.9])),
      P('box', '#e9cfa0', [-.4, .16, -3.1], [6.5, .36, 3.4]), P('box', '#fff1d6', [-.6, 1.25, -3.5], [3.4, 1.9, 1.7]), P('wedge', roof, [-.6, 2.75, -3.5], [4.1, 1.2, 2.3]), P('box', '#8a5733', [-.6, .95, -2.63], [.62, 1.25, .06]),
      ...[-1.75, .55].map(x => P('box', '#9fdcff', [x, 1.35, -2.63], [.7, .7, .06])), P('box', '#9fdcff', [1.12, 1.35, -3.5], [.06, .7, .7]), P('can', W, [-.6, 2.55, -2.33], [.72, .08, .72], [r90, 0, 0]), P('box', K, [-.6, 2.64, -2.27], [.05, .22, .03]), P('box', K, [-.52, 2.55, -2.27], [.18, .05, .03]),
      ...[1.9].flatMap(x => [P('can', K, [x, 1.2, -2.1], [.1, 1.9, .1]), P('ball', '#fff2a8', [x, 2.25, -2.1], [.36, .36, .36])]), P('box', '#8a5733', [-2.9, .65, -2.4], [.9, .1, .4]), P('box', '#8a5733', [-2.9, .9, -2.6], [.9, .4, .08]),
    ])));
    o.x = i ? 1e3 : 0; scene.add(o); return o; });
  const tunnel = (() => { const half = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); for (let i = 0; i <= 24; i++) s.lineTo(-w * Math.cos(i * PI / 24), h * Math.sin(i * PI / 24) ** .8); s.closePath(); return s; }, o = new THREE.Group(), LONG = 11;
    const add = (shape, d, c, x, bevel = .2) => { const g = solid(shape, d, bevel).rotateY(r90).translate(x, 0, 0), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); m.castShadow = m.receiveShadow = true; o.add(m); };
    add(half(2.9, 3.6), LONG, '#6cbd58', 0); for (const q of [-1, 1]) { add(half(1.75, 2.9), .5, '#a9afbf', q * LONG / 2, .08); add(half(1.3, 2.5), .56, '#15152a', q * LONG / 2, 0); }
    for (const [n, x, y, z, k] of [['oak', -2.6, 3.3, 0, .8], ['pine', .4, 3.35, .4, .8], ['bush', 2.6, 3.2, .9, 1], ['lime', 3, 3.3, -.4, .7], ['bush', -1, 3.1, 1.1, 1]]) { const m = mesh(once('scene ' + n, () => weld(SCENE[n][1]()))); m.position.set(x, y, z); m.scale.setScalar(k); o.add(m); }
    o.x = 1e3; scene.add(o); return o; })();

  // The train
  const train = new THREE.Group(), engine = makeEngine(), wagon = makeWagon(); engine.position.set(3.15, .2, 0); wagon.position.set(-.85, .2, 0); train.add(engine, wagon); scene.add(train);
  const SEATS = [1.37, 0, -1.37].map(x => V(-.85 + x, .86, 0)), HOOK = V(-4.15, .2, 0);

  // Movement
  const tweens = new Set(); let on = true;
  const tween = (ms, f) => new Promise(ok => { const w = { t: 0, ms: still ? Math.min(ms, 80) : ms, f, ok }; tweens.add(w); });
  const inOut = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
  let gone = 0, speed = 0, roll = 0, beat = 0, lazy = 0, jets = 0, blow = 0;
  const smoke = makeSmoke(scene);
  function place() {
    for (const w of world) { const x = w.x - gone; w.o.position.x = x - SPAN * Math.round(x / SPAN); }
    for (const w of world) if (Math.abs(w.o.position.z) < 5.8) w.o.visible = [...stops, tunnel].every(o => Math.abs(o.x - gone - w.o.position.x) > 7.4); // nothing grows through a platform
    sleepers.position.x = -(gone % .8); for (const o of [...stops, tunnel]) { o.position.x = o.x - gone; o.visible = Math.abs(o.position.x) < 24; }
  }
  const inTunnel = x => tunnel.visible && Math.abs(x - tunnel.position.x) < 5.3;
  function frame(dt, draw = true) {
    for (const w of [...tweens]) { w.t += dt * 1000; const u = clamp(w.t / w.ms); w.f(u); if (u === 1) { tweens.delete(w); w.ok(); } }
    const ds = gone - frame.was; frame.was = gone; speed = dt ? ds / dt : 0; roll += ds;
    for (const v of [engine, wagon, ...train.children.filter(c => c.hooked)]) for (const w of v.wheels) w.rotation.z = -roll / w.r;
    const a = -roll / .37; for (const r of engine.rods) r.position.set(-.565 + .2 * Math.cos(a), .37 + .2 * Math.sin(a), r.position.z);
    engine.body.position.y = speed > .3 ? .022 * Math.sin(roll * 3.4) : 0;
    place();
    // Chimney: a chuff for each quarter turn when moving, a lazy curl when standing
    const top = [4.0, 2.44, 0];
    if (!inTunnel(4)) {
      beat += ds; lazy += dt; const fast = clamp(speed / 11);
      if (beat > .95 - .1 * fast && speed > .2) { beat = 0; const hard = 1 - fast * .45;
        for (let i = 0; i < 4; i++) smoke.puff(top[0] + rnd(-.05, .05), top[1] + i * .1, rnd(-.05, .05), rnd(-.3, .3), rnd(2.3, 3.4) * (.75 + hard * .5), rnd(-.3, .3), .6, rnd(2.0, 3.0), rnd(1.7, 2.5), rnd(.35, .95) * (.55 + hard * .45), .97); }
      if (speed < .2 && lazy > .34) { lazy = 0; smoke.puff(top[0], top[1], 0, rnd(-.1, .1), rnd(.75, 1.0), rnd(-.1, .1), .36, rnd(1.1, 1.5), 2.9, .15, .8); }
      if (jets > 0) { jets -= dt; for (const z of [-1, 1]) if (Math.random() < dt * 46) smoke.puff(4.05 + rnd(-.1, .1), .62, z * .78, rnd(-.5, .7), rnd(-.1, .3), z * rnd(2.0, 3.6), .34, rnd(1.5, 2.3), rnd(1.0, 1.7), 0, .9, 1); }
    }
    if (blow > 0) { blow -= dt; for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) smoke.puff(2.97, 2.22, 0, rnd(-.25, .25), rnd(4.2, 5.4), rnd(-.25, .25), .2, rnd(1.0, 1.5), rnd(.7, 1.1), 0, .95); }
    smoke.step(dt, speed);
    if (draw) gl.render(scene, cam);
  }
  frame.was = 0;
  let last = 0, cap = .07; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(cap, (t - last) / 1000 || 0); last = t; if (on) frame(dt); }; requestAnimationFrame(loop);

  // What has to be on screen: the whole train, and everything waiting on the platform
  const KEEP = [V(-5.1, .2, -.6), V(-4.75, 2.75, 0), V(-3.5, 2.75, 0), V(4.85, .2, .6), V(4.9, 1, -.65), V(4.0, 2.9, 0), V(-2.9, .3, 4.4), V(-2.5, 2.2, 3.4), V(5.5, .3, 4.3), V(5.3, 2.2, 3.4)];
  const right = V(1, 0, -1).normalize(), up = V(-1, Math.SQRT2, -1).normalize();
  let zoom = 1, mid = [0, 0], wide = 1, tall = 1;
  function size() {
    wide = canvas.clientWidth || 1; tall = canvas.clientHeight || 1;
    const xs = KEEP.map(p => p.dot(right)), ys = KEEP.map(p => p.dot(up)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    zoom = Math.min(wide / (x1 - x0 + .5), tall / (y1 - y0 + .3)); mid = [(x0 + x1) / 2, (y0 + y1) / 2];
    Object.assign(cam, { left: mid[0] - wide / 2 / zoom, right: mid[0] + wide / 2 / zoom, top: mid[1] + tall / 2 / zoom, bottom: mid[1] - tall / 2 / zoom }); cam.updateProjectionMatrix();
    const dpr = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(dpr); gl.setSize(wide, tall, false); smoke.mat.uniforms.scale.value = zoom * dpr;
  }
  const where = p => [(p.dot(right) - mid[0]) * zoom + wide / 2, tall / 2 - (p.dot(up) - mid[1]) * zoom];
  // A point on the screen, on the floor of the platform
  const floor = (x, y) => { const a = (x - wide / 2) / zoom + mid[0], b = (tall / 2 - y) / zoom + mid[1], s = (.6 * Math.SQRT1_2 - b) / .5; return V((s + a * Math.SQRT2) / 2, .6, (s - a * Math.SQRT2) / 2); };

  const jump = (o, to, { ms = 750, high = 1.8, size: k = o.scale.x, spin = 0 } = {}) => { const from = o.position.clone(), s = o.scale.x, r = o.rotation.y; return tween(ms, u => { const e = inOut(u); o.position.lerpVectors(from, to, e); o.position.y += high * 4 * u * (1 - u); o.scale.setScalar(s + (k - s) * e); o.rotation.y = r + spin * e; if (u === 1) o.rotation.y = r; }); };
  let arriving = Promise.resolve();
  return {
    get arriving() { return arriving; },
    size, where, floor, tween, jump, train, scene, SEATS, HOOK, smoke, get zoom() { return zoom; },
    pause(v) { on = !v; }, set cap(v) { cap = v; }, play(sec) { const n = Math.round(sec * 60); for (let i = 1; i <= n; i++) frame(1 / 60, i === n); },
    spot: (i, n) => V(1.45 + (i - (n - 1) / 2) * (n > 3 ? 2.15 : 2.6), .36, 3.45),
    hop: o => { const y = o.position.y; return tween(460, u => { const h = Math.abs(Math.sin(u * 2 * PI)) * (1 - u * .5); o.position.y = y + .5 * h; }); },
    shake: o => { const x = o.position.x, z = o.position.z; return tween(500, u => { const d = .16 * Math.sin(u * 6 * PI) * (1 - u); o.position.x = x + d; o.position.z = z - d; }); },
    pop: (o, k = 1) => { o.scale.setScalar(.001); return tween(420, u => o.scale.setScalar(Math.max(.001, k * (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2)))); },
    steam: s => { jets = s; }, whistle: s => { blow = s; }, chuff: () => { beat = 9; for (let i = 0; i < 5; i++) smoke.puff(4, 2.44 + i * .1, 0, rnd(-.3, .3), rnd(2.4, 3.6), rnd(-.3, .3), .55, rnd(1.8, 2.5), rnd(1.5, 2.2), rnd(.3, .9), .95); },
    // Rolls on to the next station. With a tunnel, `inside` runs while the train can't be seen.
    travel(inside) { return arriving = this.roll(inside); },
    async roll(inside) {
      const far = inside ? 46 : 26, a = gone, next = stops[0].x - gone < -5 || stops[0].x > 500 ? stops[0] : stops[1]; let did = !inside;
      next.x = a + far; tunnel.x = inside ? a + 23 : 1e3; jets = 1.1;
      await tween(inside ? 6200 : 3900, u => { const e = u < .5 ? 4 * u * u * u * .55 + .45 * 2 * u * u : 1 - (.55 * 4 * (1 - u) ** 3 + .45 * 2 * (1 - u) ** 2); gone = a + far * e; if (!did && tunnel.x - gone < .4) { did = true; inside(); } });
      gone = a + far; jets = .7;
    },
  };
}
