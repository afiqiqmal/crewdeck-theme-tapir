// The rig shared by a family of Crew themes: body parts with names, rubber arms, a face, chains (tail, trunk, tentacle), things to hold,
// and the reader that turns a move (a function of time) into an animation. A character gives its measures and its shapes.
// Units: about 1.6 high, feet on y = 0, looking towards +Z. "L" is the left of the picture (-X), "R" the right.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  Box3,
  AnimationClip, Bone, BufferAttribute, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler, Float32BufferAttribute, Group, LatheGeometry, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, Quaternion, QuaternionKeyframeTrack, Skeleton, SkinnedMesh, SphereGeometry, TorusGeometry, TubeGeometry, Uint16BufferAttribute, Vector2, Vector3, VectorKeyframeTrack
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend() }) } }
const PI = Math.PI, FPS = 30
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const INK = '#2b211c'

// ---------- shapes ----------
export const mat = (name, color, more = {}) => new MeshStandardMaterial({ name, color, roughness: 1, ...more })
export const ball = (r, w = 14, h = 10) => new SphereGeometry(r, w, h)
export const box = (x, y, z, r = 0.02) => new RoundedBoxGeometry(x, y, z, 1, Math.min(r, x / 2.1, y / 2.1, z / 2.1))
export const rod = (r, l, r2 = r, n = 12) => new CylinderGeometry(r2, r, l, n)
export const ring = (r, tube, arc = PI * 2) => new TorusGeometry(r, tube, 8, Math.max(8, Math.round(24 * arc / (PI * 2))), arc)
export const pill = (r, l) => new CapsuleGeometry(r, l, 4, 10)
export const lathe = (pts, n = 28) => new LatheGeometry(pts.map(p => new Vector2(...p)), n)
export const quat = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
const place = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s))
const plain = (geo) => { let g = geo.clone(); g.deleteAttribute('uv'); if (!g.index) g = mergeVertices(g); return g }
/** One shape out of many: [geometry, place, turn, scale]. */
export const join3 = list => mergeGeometries(list.map(([geo, p, r, s]) => plain(geo).applyMatrix4(place(p, r, s))))
/** The same with a colour for each: [geometry, colour, place, turn, scale]. */
export function pieces(list) {
  return mergeGeometries(list.map(([geo, color, p, r, s]) => {
    const g = plain(geo).applyMatrix4(place(p, r, s)), c = new Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    return g.setAttribute('color', new BufferAttribute(a, 3))
  }))
}
/** Turns +Y (or `from`) of a shape towards a direction. */
export const towards = (dir, from = [0, 1, 0]) => { const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(...from).normalize(), new Vector3(...dir).normalize())); return [e.x, e.y, e.z] }

// ---------- things to hold or meet ----------
const STEEL = '#aab2bd', DARK = '#4b5563', WOOD = '#c98645', WHITE = '#fffaf0', GOLD = '#fbbf24', RED = '#e23b3b', BLUE = '#3b82f6', GREEN = '#22c55e', PINK = '#f472b6'
const zed = s => [[box(s, s * 0.24, 0.05), WHITE, [0, s * 0.38, 0]], [box(s * 1.1, s * 0.24, 0.05), WHITE, [0, 0, 0], [0, 0, 0.85]], [box(s, s * 0.24, 0.05), WHITE, [0, -s * 0.38, 0]]]
const star = color => [0, 1, 2, 3, 4].map(i => [rod(0.045, 0.1, 0.004), color, [-Math.sin(i * PI * 0.4) * 0.06, Math.cos(i * PI * 0.4) * 0.06, 0], [0, 0, i * PI * 0.4], [1, 1, 0.6]]).concat([[ball(0.052, 10, 8), color, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]]])
const spore = c => [[ball(0.055, 10, 8), c]]
const drop = () => [[ball(0.045, 10, 8), '#7dd3fc'], [rod(0.04, 0.09, 0.003), '#7dd3fc', [0, 0.055, 0]]]
const note = () => [[ball(0.055, 10, 8), WHITE, [0, 0, 0], [0, 0, 0.3], [1.2, 0.9, 0.7]], [rod(0.016, 0.2), WHITE, [0.05, 0.1, 0]], [box(0.1, 0.045, 0.03), WHITE, [0.09, 0.18, 0], [0, 0, -0.4]]]
const tick = k => [[box(0.05 * k, 0.12 * k, 0.05), GREEN, [-0.05 * k, -0.01 * k, 0], [0, 0, 0.75]], [box(0.05 * k, 0.22 * k, 0.05), GREEN, [0.05 * k, 0.04 * k, 0], [0, 0, -0.6]]]
const petals = (y, z = 0) => [...[0, 1, 2, 3, 4].map(i => [ball(0.085, 10, 8), PINK, [Math.sin(i * PI * 0.4) * 0.1, y + Math.cos(i * PI * 0.4) * 0.1, z], [0, 0, 0], [1, 1, 0.45]]), [ball(0.07, 10, 8), GOLD, [0, y, z + 0.03]]]
const PROPS = {
  laptop: () => [[box(0.62, 0.04, 0.34), DARK], [box(0.62, 0.36, 0.035), STEEL, [0, 0.18, 0.18], [0.2, 0, 0]], [ball(0.05), WHITE, [0, 0.2, 0.205], [0.2, 0, 0], [1, 1, 0.3]]],
  hammer: () => [[rod(0.032, 0.42), WOOD, [0, 0.17, 0]], [box(0.3, 0.15, 0.15, 0.04), DARK, [0, 0.4, 0]]],
  block: () => [[box(0.44, 0.16, 0.3, 0.03), WOOD, [0, 0.08, 0]]],
  nail: () => [[rod(0.018, 0.2), STEEL, [0, 0.1, 0]], [rod(0.05, 0.03), STEEL, [0, 0.2, 0]]],
  saw: () => [[box(0.6, 0.15, 0.025, 0.01), STEEL, [-0.28, 0, 0]], [box(0.16, 0.2, 0.07, 0.04), RED, [0.08, 0, 0]]],
  sign: () => [[rod(0.03, 0.6), WOOD, [0, 0.1, 0]], [box(0.52, 0.44, 0.06, 0.05), WHITE, [0, 0.58, 0]], [box(0.09, 0.2, 0.04, 0.03), RED, [0, 0.64, 0.035]], [ball(0.052), RED, [0, 0.46, 0.035], [0, 0, 0], [1, 1, 0.6]]],
  bell: () => [[rod(0.03, 0.18), WOOD, [0, 0.02, 0]], [lathe([[0.2, -0.32], [0.17, -0.27], [0.125, -0.16], [0.1, -0.08], [0, -0.05]], 18), GOLD], [ball(0.05), DARK, [0, -0.32, 0]]],
  lens: () => [[ring(0.17, 0.035), DARK, [0, 0.3, 0]], [rod(0.035, 0.24), WOOD, [0, 0.02, 0]]],
  spyglass: () => [[rod(0.1, 0.2), GOLD, [0, 0, 0.36], [PI / 2, 0, 0]], [rod(0.08, 0.2), WOOD, [0, 0, 0.2], [PI / 2, 0, 0]], [rod(0.06, 0.18), GOLD, [0, 0, 0.05], [PI / 2, 0, 0]], [rod(0.075, 0.01), '#7dd3fc', [0, 0, 0.465], [PI / 2, 0, 0]]],
  mug: () => [[rod(0.11, 0.2, 0.12), BLUE], [rod(0.1, 0.01), '#7c4a21', [0, 0.1, 0]], [ring(0.06, 0.022), BLUE, [0.14, 0, 0]]],
  bulb: () => [[ball(0.15), '#fde047', [0, 0.06, 0]], [rod(0.07, 0.12), STEEL, [0, -0.11, 0]]],
  question: () => [[ring(0.1, 0.038, PI * 1.35), WHITE, [0, 0.12, 0], [0, 0, -PI * 0.42]], [pill(0.038, 0.06), WHITE, [0, -0.04, 0]], [ball(0.047), WHITE, [0, -0.16, 0]]],
  plan: () => [[box(0.74, 0.46, 0.025, 0.01), BLUE], [ring(0.09, 0.012), WHITE, [-0.18, -0.03, 0.016]], [box(0.2, 0.18, 0.012), WHITE, [0.17, 0.02, 0.012]], [box(0.16, 0.14, 0.014), BLUE, [0.17, 0.02, 0.014]], [box(0.26, 0.02, 0.012), WHITE, [-0.04, 0.15, 0.012]]],
  list: () => [[box(0.42, 0.54, 0.04, 0.03), WOOD], [box(0.36, 0.45, 0.02, 0.01), WHITE, [0, -0.02, 0.02]], [box(0.16, 0.06, 0.05), STEEL, [0, 0.25, 0.02]], ...[0.11, -0.03, -0.17].map(y => [box(0.17, 0.028, 0.012), '#9ca3af', [0.05, y, 0.033]])],
  tick1: () => tick(0.5), tick2: () => tick(0.5), tick3: () => tick(0.5), check: () => tick(2),
  pencil: () => [[rod(0.03, 0.26), GOLD, [0, 0.17, 0]], [rod(0.004, 0.07, 0.03), '#f5d0a9', [0, 0.01, 0]], [rod(0.034, 0.05), PINK, [0, 0.32, 0]]],
  cloud: () => [[ball(0.2), '#cbd5e1'], [ball(0.16), '#cbd5e1', [-0.22, -0.03, 0]], [ball(0.17), '#cbd5e1', [0.21, -0.02, 0]], [ball(0.14), '#cbd5e1', [0.08, 0.1, 0]]],
  barbell: () => [[rod(0.028, 1.36), STEEL, [0, 0, 0], [0, 0, PI / 2]], ...[-1, 1].flatMap(s => [[rod(0.2, 0.09), DARK, [s * 0.62, 0, 0], [0, 0, PI / 2]], [rod(0.14, 0.07), RED, [s * 0.72, 0, 0], [0, 0, PI / 2]]])],
  pot: () => [[lathe([[0, 0], [0.24, 0.02], [0.32, 0.14], [0.29, 0.3], [0.33, 0.33], [0.27, 0.33]], 20), DARK], [rod(0.27, 0.01), GREEN, [0, 0.29, 0]]],
  spoon: () => [[rod(0.028, 0.56), WOOD, [0, 0.2, 0]]],
  watch: () => [[ring(0.085, 0.025), DARK, [0, 0, 0], [PI / 2, 0, 0]], [rod(0.085, 0.035), GOLD, [0, 0, 0.1], [PI / 2, 0, 0]], [rod(0.066, 0.01), WHITE, [0, 0, 0.12], [PI / 2, 0, 0]], [box(0.014, 0.05, 0.008), INK, [0, 0.02, 0.127]]],
  flower: () => [[rod(0.022, 0.36), '#5cb544', [0, -0.16, 0]], [ball(0.07, 10, 8), '#5cb544', [0.07, -0.2, 0], [0, 0, 0.5], [1, 0.4, 0.4]], ...petals(0.06)],
  // a fly, for whoever catches or frightens one
  fly: () => [[ball(0.07, 12, 8), DARK, [0, 0, 0], [0, 0, 0], [1.2, 0.9, 0.9]], ...[-1, 1].flatMap(s => [[ball(0.035, 8, 6), RED, [0.07, 0.03, s * 0.035]], [ball(0.07, 10, 6), '#dbeafe', [-0.03, 0.08, s * 0.05], [s * 0.5, 0, 0.5], [0.6, 1, 0.2]]])],
  wall: () => [0, 1, 2, 3, 4, 5].flatMap(r => [0, 1].map(i => [box(0.2, 0.2, 0.16, 0.03), r % 2 ? '#c2643f' : '#d97757', [(i - 0.5) * 0.21 + (r % 2 ? 0.03 : -0.03), 0.1 + r * 0.21, 0]])),
  note1: () => note(), note2: () => note(), zed1: () => zed(0.17), zed2: () => zed(0.12),
  star1: () => star(GOLD), star2: () => star(GOLD), star3: () => star(GOLD), star4: () => star(GOLD),
  ball1: () => [[ball(0.095), GOLD]], ball2: () => [[ball(0.095), BLUE]], ball3: () => [[ball(0.095), GREEN]],
  spore1: () => spore('#fef3c7'), spore2: () => spore('#fde68a'), spore3: () => spore('#fef3c7'), spore4: () => spore('#fde68a'), spore5: () => spore('#fef3c7'), spore6: () => spore('#fde68a'),
  drop1: () => drop(), drop2: () => drop(), drop3: () => drop()
}

// ---------- the character ----------
/**
 * D, its measures: headY (what `head` turns round), top (highest point), faceInHead, face {at, eye, mouth, smile, cheek, brow, line}, shoulder, arm, hand, limb, rest (hand),
 * foot ([x,y,z, wide,high,long] or null), front (how far the belly stands out).  shape(c): puts the meshes in place, returns { chains, springs, extra }.
 */
export function character(def, helper, used) {
  const D = { ...def.measures, ...(helper ? def.helperMeasures : {}) }
  const o = {}, all = new Group(), root = new Group(), things = new Group()
  all.name = 'Character'; root.name = 'Root'; things.name = 'Things'; all.add(root, things); o.Root = root
  const put = (name, parent, geo, m, p = [0, 0, 0], r = [0, 0, 0], sc = [1, 1, 1]) => {
    const x = geo ? new Mesh(geo, m) : new Group()
    geo?.deleteAttribute('uv')
    x.name = name; x.position.set(...p); x.rotation.set(...r); x.scale.set(...(Array.isArray(sc) ? sc : [sc, sc, sc])); parent.add(x); o[name] = x
    return x
  }
  const ink = mat('NoOutline Ink', INK), shine = mat('NoOutline Shine', '#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 }), cheek = mat('NoOutline Cheek', D.face.cheekColor ?? '#ff9d9d')
  const status = mat('StatusColor', '#ffffff'), type = mat('TypeColor', '#7dd3fc'), prop = mat('Prop', '#ffffff', { vertexColors: true })
  put('Body', root); put('Head', o.Body, null, null, [0, D.headY, D.headZ ?? 0])
  /** A bending tube on bones: through `points`, as thick as radius(0..1). */
  const chain = (name, parent, points, radius, bones, material, extra = []) => {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p))), seg = bones * 5, around = 10
    let g = new TubeGeometry(curve, seg, 1, around)
    const pos = g.attributes.position, nor = g.attributes.normal, idx = [], w = []
    const weigh = (s) => { const f = clamp(s, 0, 0.9999) * bones, b = Math.min(bones - 1, Math.floor(f)), k = b === bones - 1 ? 0 : clamp((f - b - 0.5) * 2); idx.push(b, Math.min(b + 1, bones - 1), 0, 0); w.push(1 - k, k, 0, 0) }
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, c = curve.getPointAt(s), end = s > 0.88 ? Math.sqrt(Math.max(0, 1 - ((s - 0.88) / 0.12) ** 2)) : 1, tan = curve.getTangentAt(s), cap = s > 0.88 ? (s - 0.88) / 0.12 : 0
      for (let j = 0; j <= around; j++) {
        const q = i * (around + 1) + j, n = new Vector3().fromBufferAttribute(nor, q), at = c.clone().addScaledVector(n, radius(s) * end)
        pos.setXYZ(q, at.x, at.y, at.z); n.multiplyScalar(1 - cap * 0.95).addScaledVector(tan, cap).normalize(); nor.setXYZ(q, n.x, n.y, n.z); weigh(s)
      }
    }
    g.deleteAttribute('uv')
    if (extra.length) { const e = join3(extra.map(q => q.slice(1))); const count = e.attributes.position.count; g = mergeGeometries([g, e]); for (let i = 0; i < count; i++) weigh(extra[0][0]) }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new Float32BufferAttribute(w, 4))
    const list = []; let before = new Vector3()
    for (let i = 0; i < bones; i++) { const b = new Bone(), at = curve.getPointAt(i / bones); b.name = `${name}${i}`; b.position.copy(at.clone().sub(before)); before = at; list.push(b); o[b.name] = b; if (i) list[i - 1].add(b) }
    const m = new SkinnedMesh(g, material); m.name = name; m.add(list[0]); parent.add(m); o[name] = m
    all.updateMatrixWorld(true); m.bind(new Skeleton(list))
    return bones
  }
  const own = def.shape({ o, put, chain, helper, D, status, type, ink, shine, cheek, prop }) ?? {}
  own.chains ??= []; own.springs ??= []

  if (D.foot) for (const [n, s] of [['FootL', -1], ['FootR', 1]]) put(n, root, D.footShape ?? ball(1), mat('Foot', D.footColor), [s * D.foot[0], D.foot[1], D.foot[2]], [0, 0, 0], D.foot.slice(3))

  const F = D.face, line = F.line ? mat('NoOutline Line', F.line) : ink
  put('Face', D.faceInHead ? o.Head : o.Body, null, null, F.at)
  const [ex, ey, ez, er] = F.eye
  for (const [s, d] of [['L', -1], ['R', 1]]) {
    const at = [d * ex, ey, ez], turn = [0, d * (F.eyeTurn ?? 0), 0]
    if (F.white) {
      put(`Eye${s}`, o.Face, ball(er, 18, 14), mat('White', F.eyeColor ?? '#ffffff'), at, turn, [1, 1.12, 0.6])
      put(`Pupil${s}`, o[`Eye${s}`], ball(er * (F.pupil ?? 0.55), 14, 10), ink, [0, 0, er * 0.8], [0, 0, 0], [F.pupilWide ?? 1, 1.1, 0.5])
      put(`Shine${s}`, o[`Pupil${s}`], ball(er * 0.2, 10, 8), shine, [-er * 0.18, er * 0.22, er * 0.5], [0, 0, 0], [1, 1, 0.8])
    } else {
      put(`Eye${s}`, o.Face, ball(er, 16, 12), ink, at, turn, [1, 1.35, 0.5])
      put(`Shine${s}`, o[`Eye${s}`], ball(er * 0.36, 10, 8), shine, [-er * 0.3, er * 0.42, er * 0.84], [0, 0, 0], [1, 0.8, 0.8])
    }
    const near = [d * ex, ey - er * 0.2, ez + er * (F.white ? 0.62 : 0.12)]
    if (own.lid) put(`Lid${s}`, o.Face, ball(er * 0.99, 18, 14), own.lid, at, turn, 0)
    put(`Shut${s}`, o.Face, pill(0.021, er * 1.3).rotateZ(PI / 2), line, near, turn, 0)
    put(`Happy${s}`, o.Face, ring(er * 0.9, 0.024, PI), line, near, turn, 0)
    put(`Cross${s}`, o.Face, join3([0.78, -0.78].map(a => [pill(0.023, er * 1.55), [0, 0, 0], [0, 0, a]])), line, [d * ex, ey, ez + er * (F.white ? 0.64 : 0.3)], turn, 0)
    put(`Brow${s}`, o.Face, pill(0.021, 0.09).rotateZ(PI / 2), line, [d * ex, ey + er * 1.9, ez], turn, 0)
    if (F.cheek) put(`Cheek${s}`, o.Face, ball(0.055, 12, 8), cheek, [d * F.cheek[0], F.cheek[1], F.cheek[2]], [0, d * (F.cheek[3] ?? 0.5), 0], [1.2, 0.75, 0.3])
  }
  put('Smile', o.Face, ring(0.058, 0.02, PI).rotateZ(PI), line, F.smile, [F.smileLean ?? -0.12, 0, 0])
  put('Mouth', o.Face, ball(0.08), ink, F.mouth, [0, 0, 0], 0)
  put('Tongue', o.Mouth, ball(0.05, 10, 8), cheek, [0, -0.035, 0.05], [0, 0, 0], [1, 0.6, 0.7])

  const limb = mat('Limb', D.limbColor), hand = mat('Hand', D.handColor ?? D.limbColor)
  for (const [n, s] of [['L', -1], ['R', 1], ...(D.moreArms ? [['A', -1], ['B', 1]] : [])]) {
    const S = n === 'A' || n === 'B' ? D.moreArms : D.shoulder
    put(`Arm${n}`, o.Body, null, null, [s * S[0], S[1], S[2]])
    const hidden = n === 'A' || n === 'B'
    put(`Limb${n}`, o[`Arm${n}`], rod(D.limb * 0.95, D.arm, D.limb).translate(0, -D.arm / 2, 0), limb, [0, 0, 0], [0, 0, 0], hidden ? 0 : 1)
    put(`Hand${n}`, o[`Arm${n}`], (D.handShape ?? (() => ball(D.hand, 16, 12)))(s), hand, [0, -D.arm, 0], [0, 0, 0], hidden ? 0 : 1)
  }
  const list = { ...PROPS, ...def.things }
  const names = Object.keys(list).filter(n => used.has(n))
  for (const n of used) if (!list[n] && n !== 'bubble') throw new Error(`Nothing called ${n} to hold`)
  for (const n of names) put(n, things, pieces(list[n]()), prop, [0, 0.5, 0], [0, 0, 0], 0)
  if (used.has('bubble')) { put('bubble', things, ball(0.12, 16, 12), mat('NoOutline Bubble', '#dbeafe', { transparent: true, opacity: 0.65 }), [0, 0.5, 0], [0, 0, 0], 0); names.push('bubble') }
  const twin = all.clone(true), copy = {}; twin.traverse((x) => { copy[x.name] ??= x })
  // The circle Crewdeck shows, in the model's own measures (as app/lib/crewPuppet.ts fits it and app/lib/robot.ts looks at it).
  all.updateMatrixWorld(true)
  const view = (helper && def.helperView) || def.view, box = new Box3().setFromObject(all, true), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3())
  const fit = Math.min(1.95 / size.y, 1.75 / size.x) * view.zoom, reach = {}
  for (const n of names) if (KEEP[n]) {
    const t = o[n].clone(true); t.position.set(0, 0, 0); t.quaternion.identity(); t.scale.setScalar(1)
    const b = new Box3().setFromObject(t, true), e = b.getSize(new Vector3())
    reach[n] = { at: b.getCenter(new Vector3()), r: KEEP[n].r ?? Math.hypot(e.x, e.y) * 0.45 }
  }
  return { all, o, D, own, names, copy, seen: { x: mid.x - view.x / fit, y: mid.y - view.y / fit, r: 1.2 / fit, fit, reach } }
}

// ---------- a move becomes an animation ----------
const REST = {
  root: [0, 0, 0], turn: 0, pitch: 0, roll: 0, size: 1, b: [0, 0, 0], lean: 0, twist: 0, tilt: 0, sq: 0, fL: [0, 0, 0, 0], fR: [0, 0, 0, 0], look: [0, 0], head: [0, 0, 0], hat: [0, 0, 0], hatS: 1,
  hL: null, hR: null, rL: null, rR: null, hA: null, hB: null, eye: 1, happy: 0, cross: 0, brow: [0, 0], smile: 1, mouth: 0, big: 1, big2: 1, p: {}
}
const DOWN = new Vector3(0, -1, 0)
/** Things that must stay whole inside the circle, and the hand that holds them. */
const KEEP = { question: {}, bulb: { hand: ['hR'] }, bell: { hand: ['hR'] }, sign: { hand: ['hR'] }, note1: {}, note2: {}, zed1: {}, zed2: {}, check: {}, barbell: { hand: ['hL', 'hR'], r: 0.3 }, hammer: { hand: ['hR'], r: 0.2 }, banned: {}, anchor: { hand: ['hR'] }, plate1: { hand: ['hL'] }, plate2: { hand: ['hR'] }, plate3: { hand: ['hA'] }, plate4: { hand: ['hB'] }, stink1: {}, stink2: {}, stink3: {}, flag1: { hand: ['hL'] }, flag2: { hand: ['hR'] } }
function keepInside(p, seen) {
  p.p = { ...p.p }
  for (const [n, { at, r }] of Object.entries(seen.reach)) {
    const v = p.p[n]; if (!v || Array.isArray(v[3]) || v[8]) continue
    const size = v[3] ?? 1; if (size <= 0.02) continue
    const c = at.clone().multiplyScalar(size).applyQuaternion(quat(v[4] ?? 0, v[5] ?? 0, v[6] ?? 0))
    const x = v[0] + c.x - seen.x, y = v[1] + c.y - seen.y, l = Math.hypot(x, y), most = seen.r * (1 - (v[2] * seen.fit) / 5.6) - r * size
    if (l <= most) continue
    const by = Math.max(0, most) / l - 1, dx = x * by, dy = y * by, dz = KEEP[n].hand ? 0 : Math.min(0.35, (l - most) * 1.5)
    p.p[n] = [v[0] + dx, v[1] + dy, v[2] + dz, ...v.slice(3)]
    for (const h of n === 'hammer' && p.hB ? ['hB'] : KEEP[n].hand ?? []) if (p[h]) p[h] = [p[h][0] + dx, p[h][1] + dy, p[h][2]]
  }
}
function clip({ o, D, own, names, copy, seen }, name, length, fn, once) {
  const n = Math.round(length * FPS), tracks = {}, F = D.face
  const add = (key, v) => (tracks[key] ??= []).push(...v), flat = x => [x, x, x]
  const root = new Object3D(), body = new Object3D(), head = new Object3D()
  root.add(body); body.add(head)
  const at = (i) => {
    const t = once ? i / FPS : (i % n) / FPS, p = { ...REST, ...fn(t, t / length) }
    p.t = t; p.u = t / length; p.len = length
    if (D.keepHead) p.hat = [0, 0, 0]
    root.position.set(...p.root); root.quaternion.copy(quat(p.pitch, p.turn, p.roll)); root.scale.setScalar(p.size)
    body.position.set(p.b[0], p.b[1] + (p.still ? 0 : (D.bob ?? 0) * Math.sin(p.u * PI * 2 * Math.max(1, Math.round(length / 2.6)))), p.b[2]); body.quaternion.copy(quat(p.lean, p.twist, p.tilt)); body.scale.set(1 - p.sq * 0.55, 1 + p.sq, 1 - p.sq * 0.55)
    head.position.set(p.hat[0], D.headY + p.hat[1], (D.headZ ?? 0) + p.hat[2]); head.quaternion.copy(quat(...p.head)); head.scale.setScalar(p.hatS)
    root.updateMatrixWorld(true)
    return p
  }
  // What follows a moment later is a weight on a spring: ears, tail, stem, trunk.
  const springs = own.springs.map((s) => { const tip = new Object3D(); tip.position.set(...s.tip); (s.on === 'head' ? head : body).add(tip); return { ...s, tip, pos: null, v: new Vector3(), away: [] } })
  const rounds = once ? 1 : 3
  for (let r = 0; r < rounds; r++) for (let i = 0; i <= n; i++) {
    if (i === n && !once && r < rounds - 1) continue
    at(i)
    for (const s of springs) {
      const goal = s.tip.getWorldPosition(new Vector3()); s.pos ??= goal.clone()
      for (let q = 0; q < 4; q++) { const d = 1 / FPS / 4; s.v.addScaledVector(goal.clone().sub(s.pos), (s.stiff ?? 330) * d).multiplyScalar(1 - (s.calm ?? 7) * d); s.pos.addScaledVector(s.v, d) }
      if (r === rounds - 1) s.away[i] = s.pos.clone().sub(goal).applyQuaternion(s.tip.getWorldQuaternion(new Quaternion()).invert())
    }
  }
  for (let i = 0; i <= n; i++) {
    const p = at(i)
    add('Root.position', p.root); add('Root.quaternion', root.quaternion.toArray()); add('Root.scale', flat(p.size))
    add('Body.position', body.position.toArray()); add('Body.quaternion', body.quaternion.toArray()); add('Body.scale', body.scale.toArray())
    if (D.foot) for (const [f, s, foot] of [['FootL', -1, p.fL], ['FootR', 1, p.fR]]) {
      const [x, y, z, up = 0] = foot
      add(`${f}.position`, [s * D.foot[0] + x, D.foot[1] + y + Math.abs(up) * 0.06, D.foot[2] + z]); add(`${f}.quaternion`, quat(-up, s * 0.25, 0).toArray())
    }
    add('Head.quaternion', head.quaternion.toArray()); add('Head.position', head.position.toArray()); add('Head.scale', flat(p.hatS))

    const lookBy = F.white ? 0.45 : 1
    add('Face.quaternion', quat(F.straight ? 0 : -p.look[1] * lookBy, p.look[0] * lookBy, 0).toArray())
    if (F.straight) add('Face.position', [F.at[0], F.at[1] + p.look[1] * 0.22, F.at[2]]) // up and down a straight wall
    const er = F.eye[3]
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? -1 : 1, e = p.eye * (p[`eye${s}`] ?? 1), hidden = p.happy > 0.5 || p.cross > 0.5, shut = !hidden && e < 0.2
      if (own.lid) add(`Lid${s}.scale`, hidden || shut ? [1, 1.12, 0.6] : flat(0))
      const wide = 1 + Math.max(0, e - 1) * 0.6
      add(`Eye${s}.scale`, hidden || shut ? flat(0) : F.white ? [wide, 1.12 * Math.max(e, 0.2), 0.6] : [wide, 1.35 * e, 0.5])
      const own1 = p[`look${s}`] ?? p.look
      if (F.white) add(`Pupil${s}.position`, [clamp(own1[0] * 0.75, -0.5, 0.5) * er, clamp(own1[1] * 1.1, -0.45, 0.45) * er, er * 0.8])
      add(`Shut${s}.scale`, flat(shut ? 1 : 0)); add(`Happy${s}.scale`, flat(p.happy > 0.5 && !(p.cross > 0.5) ? 1 : 0)); add(`Cross${s}.scale`, flat(p.cross > 0.5 ? 1 : 0))
      const show = Math.min(1, (Math.abs(p.brow[0]) + Math.abs(p.brow[1])) * 4), up = F.browUp ?? 1.55
      add(`Brow${s}.scale`, flat(show)); add(`Brow${s}.position`, [d * F.eye[0], F.eye[1] + er * up + 0.035 * p.brow[0] - 0.012 * Math.abs(p.brow[1]), F.eye[2] + (F.browOut ?? (F.white ? er * 0.3 : 0))]); add(`Brow${s}.quaternion`, quat(0, d * (F.eyeTurn ?? 0), d * 0.45 * p.brow[1]).toArray())
    }
    const m = clamp(p.mouth), sm = m > 0.08 ? 0 : p.smile
    add('Mouth.scale', m > 0.08 ? [0.65 + 0.35 * m, 0.45 + 0.85 * m, 0.45] : flat(0))
    add('Smile.scale', m > 0.08 || p.noMouth ? flat(0) : [clamp(Math.abs(sm), 0.55, 1.35) * (F.smileSize ?? 1), (Math.abs(sm) < 0.15 ? 0.15 : sm) * (F.smileSize ? 1.2 : 1), 1])

    for (const c of own.chains) c.pose(p).forEach((r, j) => {
      const q = quat(...r), s = springs.find(x => x.chain === c.name)
      if (s) { const dir = new Vector3(...s.dir).normalize(), a = s.away[i], axis = dir.clone().cross(a), size = axis.length(); if (size > 1e-5) q.premultiply(new Quaternion().setFromAxisAngle(axis.normalize(), clamp(size * (s.gain ?? 2), 0, s.most ?? 0.7) * (j ? 1 : 0.5))) }
      add(`${c.name}${j}.quaternion`, q.toArray()); copy[`${c.name}${j}`]?.quaternion.copy(q)
    })
    // Something at the end of a tail or trunk goes where that end goes.
    if (p.atTip) {
      for (const [n, x] of [['Root', root], ['Body', body], ['Head', head]]) { copy[n].position.copy(x.position); copy[n].quaternion.copy(x.quaternion); copy[n].scale.copy(x.scale) }
      copy.Root.parent.updateMatrixWorld(true)
      const w = copy[p.atTip.bone].localToWorld(new Vector3(...p.atTip.at)); p.p = { ...p.p }
      for (const [n, [x, y, z, ...more]] of Object.entries(p.atTip.things ?? {})) p.p[n] = [w.x + x, w.y + y, w.z + z, ...more]
      for (const [h, x] of Object.entries(p.atTip.hands ?? {})) p[h] = root.worldToLocal(w.clone().add(new Vector3(...x))).toArray()
    }

    keepInside(p, seen)
    // Rubber arms: each hand goes to its place, and the arm stretches to it.
    if (p.spy) {
      const e = F.eye, s = D.faceInHead ? head : body, off = D.faceInHead ? [F.at[0], F.at[1], F.at[2]] : F.at
      const w = s.localToWorld(new Vector3(off[0] + e[0], off[1] + e[1], off[2] + e[2] + er * 0.5)), q = s.getWorldQuaternion(new Quaternion())
      p.p = { ...p.p, spyglass: [...w.toArray(), 1.1, 0, 0, 0, q] }
      const a = z => root.worldToLocal(w.clone().add(new Vector3(0, -0.09, z).applyQuaternion(q))).toArray()
      p.hR = a(0.1); p.hL = a(0.32)
    }
    for (const [s, d] of [['L', -1], ['R', 1], ...(D.moreArms ? [['A', -1], ['B', 1]] : [])]) {
      const more = s === 'A' || s === 'B', S = more ? D.moreArms : D.shoulder, shown = !more || p[`h${s}`]
      const rest = p[`r${s}`] ?? [d * D.rest[0], D.rest[1], D.rest[2]]
      const to = (p[`h${s}`] ? body.worldToLocal(root.localToWorld(new Vector3(...p[`h${s}`]))) : new Vector3(...rest)).sub(new Vector3(d * S[0], S[1], S[2]))
      const l = Math.max(0.05, to.length()), thin = clamp(Math.sqrt(D.arm / l), 0.8, 1.1), q = new Quaternion().setFromUnitVectors(DOWN, to.clone().normalize())
      add(`Arm${s}.quaternion`, q.toArray())
      add(`Limb${s}.scale`, shown ? [thin, l / D.arm, thin] : flat(0)); add(`Hand${s}.position`, [0, -l, 0]); add(`Hand${s}.scale`, flat(shown ? (s === 'R' ? p.big : s === 'L' ? p.big2 : 1) : 0))
      if (D.handUp) add(`Hand${s}.quaternion`, q.clone().invert().multiply(quat(0, 0, d * (p.palm ?? 0))).toArray())
    }
    own.extra?.(p, add, springs, i)
    for (const thing of names) {
      const [x, y, z, size = 1, rx = 0, ry = 0, rz = 0, q] = p.p[thing] ?? [0, 0, 0, 0]
      add(`${thing}.position`, p.p[thing] ? [x, y, z] : o[thing].position.toArray()); add(`${thing}.quaternion`, (q ?? quat(rx, ry, rz)).toArray()); add(`${thing}.scale`, Array.isArray(size) ? size : flat(size > 0.02 ? size : 0))
    }
  }
  const times = [...Array(n + 1)].map((_, i) => i / FPS), made = []
  for (const [key, all] of Object.entries(tracks)) {
    const [node, what] = key.split('.'); if (!o[node]) throw new Error(`No part called ${node}`)
    const size = all.length / times.length, rest = o[node][what].toArray().slice(0, size)
    const sign = what === 'quaternion' && all.slice(0, 4).reduce((s, x, i) => s + x * rest[i], 0) < 0 ? -1 : 1
    if (all.some(x => !Number.isFinite(x))) throw new Error(`${name}: ${key} is not a number`)
    if (all.every((x, i) => Math.abs(x * sign - rest[i % size]) < 1e-4)) continue // as at rest: nothing to say
    if (what === 'quaternion') for (let i = 4; i < all.length; i += 4) if (all[i] * all[i - 4] + all[i + 1] * all[i - 3] + all[i + 2] * all[i - 2] + all[i + 3] * all[i - 1] < 0) for (let j = 0; j < 4; j++) all[i + j] *= -1
    made.push(slim(new (what === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack)(key, times, all.map(x => Math.round(x * 1e4) / 1e4)), size))
  }
  return new AnimationClip(name, n / FPS, made)
}
/** Leaves out keys that lie on the line between their neighbours. */
function slim(track, size, within = 0.0015) {
  const { times, values } = track, keep = [0]
  for (let a = 0, i = 2; i < times.length; i++) {
    let ok = true
    for (let j = a + 1; j < i && ok; j++) { const f = (times[j] - times[a]) / (times[i] - times[a]); for (let c = 0; c < size; c++) if (Math.abs(values[a * size + c] * (1 - f) + values[i * size + c] * f - values[j * size + c]) > within) { ok = false; break } }
    if (!ok) { a = i - 1; keep.push(a) }
  }
  keep.push(times.length - 1)
  track.times = new Float32Array(keep.map(i => times[i])); track.values = new Float32Array(keep.flatMap(i => [...values.slice(i * size, (i + 1) * size)]))
  return track
}

/** Short notes on a soft wooden bar: [[hertz, from second], …]. */
function sound(notes, tone = 1) {
  const rate = 22050, n = Math.round(rate * (Math.max(...notes.map(q => q[1])) + 0.45)), b = Buffer.alloc(44 + n * 2)
  b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    let x = 0
    for (const [hz, from, to = hz] of notes) { const t = i / rate - from; if (t >= 0) { const f = hz * t + (to - hz) * Math.min(t, 0.3) ** 2 / 0.6 + (to - hz) * Math.max(0, t - 0.3); x += Math.min(1, t * 400) * (Math.sin(f * 2 * PI) * Math.exp(-t * 9) + 0.25 * tone * Math.sin(f * 8 * PI) * Math.exp(-t * 30)) } }
    b.writeInt16LE(Math.round(8000 * clamp(x * Math.min(1, (n - i) / 400), -2, 2)), 44 + i * 2)
  }
  return b
}

/** Writes captain.glb, helper.glb, theme.json and the sounds of a character. */
export async function build(def, movesFor, out) {
  const wanted = new Set(Object.values(def.states).flat()), once = def.once ?? []
  for (const [file, helper] of [['captain.glb', false], ['helper.glb', true]]) {
    const D = { ...def.measures, ...(helper ? def.helperMeasures : {}), helper }, moves = { ...movesFor(D), ...def.moves(D, movesFor.tools) }
    for (const n of wanted) if (!moves[n]) throw new Error(`No move called ${n}`)
    const mine = [...wanted].map(n => [n, moves[n]]), used = new Set()
    for (const [, [length, fn]] of mine) for (let t = 0; t < length; t += 0.05) { const p = fn(t, t / length); Object.keys(p.p ?? {}).forEach(x => used.add(x)); if (p.spy) used.add('spyglass') }
    const c = character(def, helper, used), clips = mine.map(([n, [length, fn]]) => clip(c, n, length, fn, once.includes(n)))
    const data = Buffer.from(await new GLTFExporter().parseAsync(c.all, { binary: true, animations: clips }))
    writeFileSync(join(out, file), data)
    console.log(def.name, file, `${(data.length / 1e6).toFixed(1)} MB, ${clips.length} animations, ${clips.reduce((s, x) => s + x.tracks.length, 0)} tracks`)
  }
  for (const [n, notes] of Object.entries(def.sounds)) writeFileSync(join(out, `${n}.wav`), sound(notes, def.tone))
  writeFileSync(join(out, 'theme.json'), JSON.stringify({
    format: 1, name: def.name, author: 'afiqiqmal', licence: 'MIT', description: def.description, captain: 'captain.glb', helper: 'helper.glb', style: 'cartoon',
    view: def.view, helperView: def.helperView ?? def.view, sounds: { needs_approval: 'ask.wav', your_turn: 'done.wav', failed: 'oh-no.wav' }, once, animations: def.states, helperAnimations: def.states
  }, null, 2) + '\n')
}
