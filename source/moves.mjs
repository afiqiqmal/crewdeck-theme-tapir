// Moves that suit any of the family; own.mjs has the ones only this character does.
// Every move: [seconds, (t, u) => pose]. t in seconds, u from 0 to 1. What a pose leaves out stays as in REST (kit.mjs).
//   root [x,y,z]  turn, pitch, roll  the whole mushroom          size        its scale
//   b [x,y,z]  lean, twist, tilt, sq the body on its feet        fL, fR      a foot: [x,y,z,turn up]
//   look [side, up]                  the face round the stem     head [x,y,z] turn of the head   hat [x,y,z] lifted
//   hL, hR [x,y,z]                   a hand at a place           rL, rR      the same, but it moves with the body
//   eye, eyeL, eyeR, happy, cross, brow [up, angry], smile (-1..1), mouth (0..1)
//   p { name: [x,y,z, size, rx,ry,rz] }  things, which do not move with root
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const EASE = {
  s: x => x * x * (3 - 2 * x), in: x => x * x * x, out: x => 1 - (1 - x) ** 3, lin: x => x, hold: x => (x < 1 ? 0 : 1),
  snap: x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2 // a little too far, and back
}
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k)
/** Key poses: k(t, [second, value], [second, value, how it gets there], …). */
function k(t, ...keys) {
  let i = keys.findIndex(q => q[0] > t)
  if (i < 0) return keys.at(-1)[1]
  if (!i) return keys[0][1]
  const [t0, a] = keys[i - 1], [t1, b, e = 's'] = keys[i]
  return mix(a, b, EASE[e]((t - t0) / (t1 - t0)))
}
/** 1 between two moments, 0 outside. */
const on = (t, a, b, i = 0.15, o = i) => k(t, [a, 0], [a + i, 1], [Math.max(a + i, b - o), 1], [b, 0])
const pop = (t, a, b) => k(t, [a, 0], [a + 0.2, 1, 'snap'], [b - 0.12, 1], [b, 0])
const blink = (t, ...at) => (at.some(a => abs(t - a) < 0.07) ? 0.08 : 1)
const hop = (t, a, d, h) => (t < a || t > a + d ? 0 : 4 * h * ((t - a) / d) * (1 - (t - a) / d))
const wave = (u, n, ph = 0) => sin((u * n + ph) * PI * 2)
const mod = (x, m = 1) => ((x % m) + m) % m
/** Squash before and after a hop, stretch in the air. */
const jumpSq = (t, a, d) => k(t, [a - 0.18, 0], [a - 0.04, -0.16], [a + 0.08, 0.12, 'out'], [a + d - 0.03, 0.05], [a + d + 0.05, -0.16, 'out'], [a + d + 0.25, 0])
const breathe = (u, n = 1) => 0.018 * wave(u, n)
/** Walking feet: n steps a round, h how high, d how far. */
const steps = (u, n, h, d) => [0, 0.5].map((ph) => { const a = (u * n + ph) * PI * 2; return [0, Math.max(0, sin(a)) * h, cos(a) * d, Math.max(0, sin(a)) * 0.5] })
const chin = [0.12, 0.4, 0.5]
/** Little spores that puff out of the hat and are gone. */
const puff = (t, a, n = 6, x = 0, y = 1.2, spread = 0.75) => Object.fromEntries([...Array(n)].map((_, i) => {
  const s = clamp((t - a - i * 0.03) / 1.1), dir = (i / (n - 1) - 0.5) * 2
  return [`spore${i + 1}`, [x + dir * spread * EASE.out(s), y + (0.38 - abs(dir) * 0.12) * EASE.out(s) - 0.5 * s * s, 0.35, s > 0 && s < 1 ? 2 * sin(PI * Math.sqrt(s)) : 0]]
}))

function notes(u) { return Object.fromEntries([0, 1].map((i) => { const v = mod(u * 2 + i / 2), d = i ? -1 : 1; return [`note${i + 1}`, [d * (0.72 + 0.08 * sin(v * 7)), 0.85 + 0.5 * v, 0.4, 1.35 * Math.min(1, v * 6, (1 - v) * 4), 0, 0, 0.25 * sin(v * 9)]] })) }
function zeds(u) { return Object.fromEntries([0, 1].map((i) => { const v = mod(u * 2 + i / 2); return [`zed${i + 1}`, [0.5 + 0.28 * v + 0.05 * sin(v * 6), 1.02 + 0.42 * v, 0.45, (i ? 1.5 : 1.15) * Math.min(1, v * 5, (1 - v) * 4), 0, 0, 0.2 * sin(v * 5)]] })) }


/** Turned by `a` round its own middle, `c` above the ground. */
const spin = (a, c = 0.64, x = 0, y = 0) => ({ roll: a, root: [x + c * sin(a), y + c - c * cos(a), 0] })

/** For a character with these measures: where its hands rest, how high its face is, how far its belly stands out. */
export default function moves(D) {
  const RL = [-D.rest[0], D.rest[1], D.rest[2]], RR = D.rest, dy = D.face.at[1] + (D.faceInHead ? D.headY : 0) - 0.56, dz = D.front - 0.4, U = D.top - 1.5
  const all = {
    // ---------- idle ----------
    Sit: [5, (t, u) => ({
      sq: breathe(u, 2), look: k(t, [1, [0, 0]], [1.2, [-0.5, 0.05]], [2.1, [-0.5, 0.05]], [2.3, [0.5, 0.05]], [3.3, [0.5, 0.05]], [3.5, [0, 0]]), head: [0, 0, k(t, [1, 0], [1.3, 0.06], [2.1, 0.06], [2.5, -0.06], [3.3, -0.06], [3.7, 0])], eye: blink(t, 1.1, 2.2, 3.4, 4.3)
    })],
    Look: [6, (t, u) => {
      const a = k(t, [0.3, 0], [0.55, -1], [2.4, -1], [2.75, 1], [4.9, 1], [5.3, 0])
      return { twist: 0.45 * a, look: [0.4 * a, 0.1], tilt: -0.1 * a, sq: breathe(u, 2), eye: blink(t, 0.4, 2.6, 5.1), brow: [on(t, 0.4, 5.2), 0],
        ...(t > 0.3 && t < 5.2 ? { hL: k(t, [0.3, RL], [0.6, [-0.42, 0.72 + dy, 0.5], 'snap'], [2.3, [-0.42, 0.72 + dy, 0.5]], [2.7, RL]), hR: k(t, [2.6, RR], [3, [0.42, 0.72 + dy, 0.5], 'snap'], [4.8, [0.42, 0.72 + dy, 0.5]], [5.2, RR]) } : {}) }
    }],
    Yawn: [5, (t, u) => {
      const a = k(t, [0.6, 0], [1.5, 1], [2.7, 1], [3.1, 0])
      return { sq: 0.1 * a + breathe(u, 2) * (1 - a), head: [-0.22 * a, 0, 0.1 * a], mouth: a, smile: 0, eye: t > 0.8 && t < 3 ? 0.07 : k(t, [3, 0.3], [3.6, 0.5], [4.2, 1]) * blink(t, 3.4), look: [0, 0.12 * a],
        rL: [-0.46 - 0.4 * a, 0.22 + 0.62 * a + 0.02 * a * sin(t * 30), 0.14 + 0.2 * a], rR: [0.46 + 0.4 * a, 0.22 + 0.7 * a + 0.02 * a * sin(t * 31), 0.14 + 0.2 * a] }
    }],
    // ---------- thinking, planning ----------
    Ponder: [5, (t, u) => ({
      tilt: 0.1 + 0.03 * wave(u, 1), head: [0, 0, 0.1 + 0.05 * wave(u, 1)], look: [k(t, [0.8, 0.4], [1.05, -0.35], [2.7, -0.35], [2.95, 0.4]), 0.25], brow: [0.7, k(t, [0.8, 0], [1.05, 0.5], [2.7, 0.5], [2.95, 0])], smile: 0.1, sq: breathe(u, 2), eye: blink(t, 0.95, 2.85, 4.2),
      hR: [0.14, 0.4 + dy + 0.02 * abs(wave(u, 5)), 0.5], rL: [-0.12, 0.27, 0.45], p: { question: [0.72, 1.18 + U + 0.05 * wave(u, 2), 0.3, 1.25 + 0.08 * wave(u, 2), 0, 0, 0.18 * wave(u, 2)] }
    })],
    Idea: [5, (t, u) => {
      const d = t > 1.7, a = k(t, [1.7, 0], [1.9, 1, 'snap'], [4.3, 1], [4.7, 0])
      return { root: [0, hop(t, 1.72, 0.42, 0.13), 0], sq: jumpSq(t, 1.72, 0.42) + breathe(u, 2), tilt: 0.1 * (1 - a), head: [-0.1 * a, 0, 0.1 * (1 - a)], look: [0.3 * a * (t < 4.4), 0.22], mouth: 0.9 * on(t, 1.7, 2.6, 0.1, 0.3), smile: k(t, [1.6, 0], [2.4, 1.4], [4.3, 1.4], [4.7, 0]), brow: [d ? 1 : 0.6, 0], eye: blink(t, 0.8, 1.68, 3.6),
        hR: k(t, [1.65, chin], [1.88, [0.84, 0.98, 0.4], 'snap'], [4.2, [0.84, 0.98, 0.4]], [4.7, chin]), rL: k(t, [1.65, [-0.12, 0.27, 0.45]], [1.88, [-0.66, 0.42, 0.3], 'snap'], [4.2, [-0.6, 0.35, 0.3]], [4.7, [-0.12, 0.27, 0.45]]),
        p: { bulb: [0.66, 1.3 + U + 0.02 * wave(u, 5), 0.3, 1.15 * pop(t, 1.7, 4.5), 0, 0, -0.2] } }
    }],
    Pace: [5, (t, u) => {
      const x = k(t, [0, -0.2], [2.1, 0.2, 'lin'], [2.5, 0.2], [4.6, -0.2, 'lin']), y = k(t, [0, 0.95], [2.1, 0.95], [2.5, -0.95], [4.6, -0.95], [5, 0.95]), w = 1 - on(t, 2.1, 2.5, 0.05) - on(t, 4.6, 5, 0.05), st = steps(mod(t, 2.5) / 2.1, 4, 0.1, 0.12)
      return { root: [x, 0.03 * abs(sin(mod(t, 2.5) / 2.1 * PI * 8)) * w, 0], turn: y, fL: st[0].map(v => v * w), fR: st[1].map(v => v * w), lean: 0.14, head: [0.1, 0, 0.05 * sin(t * PI * 2 * 0.8)], look: [0, -0.08], brow: [0.2, 0.9], smile: -0.3, rL: [-0.3, 0.33, -0.32], rR: [0.3, 0.33, -0.32], eye: blink(t, 1.2, 2.3, 3.7, 4.8) }
    }],
    Overheat: [4, (t, u) => {
      const s = sin(t * 40), h = k(t, [0, 0], [1.9, 1, 'in'], [2.05, 0], [4, 0])
      return { b: [0.018 * s * h, 0, 0], sq: k(t, [0, 0], [1.9, -0.14], [2.05, 0.12, 'out'], [2.5, -0.03], [3, 0]), hat: [0, k(t, [1.9, 0], [2.15, 0.25, 'out'], [2.6, 0, 'in'], [2.75, 0.06, 'out'], [2.9, 0, 'in']), 0], brow: [0.2, 1.2 * h], eye: k(t, [0.3, 1], [1.6, 0.35], [1.95, 0.1], [2.1, 1.2], [3, 1]) * blink(t, 3.3), smile: 1 - 2 * on(t, 0.3, 3, 0.4), mouth: 0.7 * on(t, 2, 2.9, 0.1, 0.4),
        rL: mix(RL, [-0.36, 0.62 + dy, 0.4], on(t, 0.4, 2.8, 0.4)), rR: mix(RR, [0.36, 0.62 + dy, 0.4], on(t, 0.4, 2.8, 0.4)), p: puff(t, 1.98, 6, 0, 1.0 + U, 0.85) }
    }],
    Blueprint: [5, (t, u) => ({
      look: [k(t, [0.6, -0.3], [1.6, 0.3], [2, -0.3], [3, 0.3], [3.3, 0], [4.5, 0], [4.8, -0.3]), k(t, [3, -0.2], [3.3, 0.12], [4.4, 0.12], [4.7, -0.2])], brow: [k(t, [3, 0.2], [3.3, 1], [4.4, 1], [4.7, 0.2]), 0], happy: +(t > 3.5 && t < 4.4), lean: 0.06, head: [0.04, 0, 0.06 * wave(u, 1)], sq: breathe(u, 2), eye: blink(t, 1.8, 3.2),
      hL: [-0.38, 0.3 + 0.015 * wave(u, 2), 0.62], hR: [0.38, 0.3 - 0.015 * wave(u, 2), 0.62], p: { plan: [0, 0.24, 0.66, 1.08, -0.25, 0, -0.04 * wave(u, 2)] }
    })],
    Checklist: [5, (t, u) => {
      const at = [0.7, 1.7, 2.7], w = at.reduce((s, a) => s + on(t, a - 0.25, a + 0.35, 0.15), 0), row = t < 1.3 ? 0 : t < 2.3 ? 1 : 2, y = 0.45 - row * 0.12
      const f = k(t, [4.5, 1], [4.75, 0])
      return { look: [-0.3, t > 3.2 && t < 4.5 ? 0.1 : -0.15], head: [0.04, 0, 0.08], tilt: 0.04, sq: breathe(u, 2) + 0.03 * on(t, 3.2, 3.6, 0.1), happy: +(t > 3.2 && t < 4.4), smile: 1.2, brow: [0.5, 0], eye: blink(t, 2.2), hL: [-0.52, 0.2, 0.6], hR: mix([0.4, 0.42, 0.55], [-0.1, y, 0.72], w),
        p: { list: [-0.32, 0.34, 0.62, 0.95, -0.12, 0.1, 0.06], pencil: [...mix([0.4, 0.42, 0.66], [-0.14, y, 0.8], w), 1, 0, 0, -0.55], ...Object.fromEntries(at.map((a, i) => [`tick${i + 1}`, [-0.43, 0.45 - i * 0.13, 0.7, f * k(t, [a, 0], [a + 0.2, 1.15, 'snap']), -0.12, 0.1, 0.06]])) } }
    }],

    // ---------- running a tool, typing ----------
    Type: [4, (t, u) => {
      const r = on(t, 0.05, 2.7, 0.1), y = n => 0.03 * abs(sin(t * 15 + n)) * r
      return { lean: 0.12, head: [0.08, 0, 0.04 * wave(u, 2)], look: [k(t, [0, 0], [0.3, -0.18], [1.3, 0.18], [1.6, -0.18], [2.6, 0.18], [2.8, 0], [4, 0]), k(t, [0, -0.14], [2.7, -0.14], [3, 0.1], [3.7, 0.1], [4, -0.14])], sq: 0.01 * sin(t * 15) * r, happy: +(t > 3 && t < 3.6), eye: blink(t, 1.45, 2.8, 3.8),
        hL: [-0.24, 0.31 + y(0), 0.6], hR: [0.24, 0.31 + y(1.6) + k(t, [2.75, 0], [2.95, 0.2], [3.05, 0, 'in']), 0.6], p: { laptop: [0, 0.03, 0.66, 0.92, 0, 0, 0] } }
    }],
    Frenzy: [3, (t, u) => {
      const s = n => abs(wave(u, 27, n))
      return { b: [0.012 * wave(u, 24), 0, 0], lean: 0.1, head: [-0.05, 0, 0.05 * wave(u, 6)], hat: [0, 0.05 * s(0), 0], look: [0.25 * wave(u, 2), -0.12], brow: [0.1, 1], smile: 0, mouth: 0.35, eye: 1.15, sq: 0.02 * wave(u, 12),
        hL: [-0.27 + 0.1 * wave(u, 5), 0.31 + 0.1 * s(0), 0.62], hR: [0.27 + 0.1 * wave(u, 7), 0.31 + 0.1 * s(0.25), 0.62], p: { laptop: [0.01 * wave(u, 24), 0.03, 0.68, 0.92, 0, 0, 0.03 * wave(u, 18)], ...Object.fromEntries([0, 1, 2].map((i) => { const v = mod(u * 3 + i / 3), d = i === 1 ? -1 : 1; return [`drop${i + 1}`, [d * (0.45 + 0.42 * v), 0.72 + 0.3 * v - 0.55 * v * v, 0.45, 1.1 * sin(PI * v), 0, 0, -d * 0.8]] })) } }
    }],
    Peck: [4, (t, u) => {
      const at = [0.5, 1, 1.35, 2.6, 2.85], h = at.reduce((s, a) => s + on(t, a - 0.12, a + 0.12, 0.1), 0)
      return { lean: 0.07, tilt: -0.05, head: [0, 0, -0.08], look: [k(t, [1.5, 0.12], [1.7, -0.3], [2.3, -0.3], [2.5, 0.12]), k(t, [2.9, -0.2], [3.15, 0.08], [3.7, 0.08], [3.9, -0.2])], brow: [0.4, 0.6], smile: 0.2, eyeL: 0.55 * blink(t, 1.6, 3), eyeR: blink(t, 1.6, 3), sq: breathe(u, 2),
        hL: [-0.42, 0.15, 0.4], hR: [0.18 + 0.08 * sin(t * 3 * PI / 2), 0.44 - 0.13 * h, 0.62], p: { laptop: [0, 0.03, 0.66, 0.92, 0, 0, 0], question: [-0.72, 1.18 + U, 0.3, pop(t, 1.6, 2.5), 0, 0, 0.1] } }
    }],
    Groove: [4, (t, u) => {
      const b = abs(wave(u, 4))
      return { tilt: 0.13 * wave(u, 2), head: [0, 0, -0.16 * wave(u, 2, 0.08)], sq: -0.06 * (1 - b), happy: 1, smile: 1.3, twist: 0.12 * wave(u, 2), fR: [0, 0, 0, 0.45 * b],
        hL: [-0.24, 0.31 + 0.12 * Math.max(0, wave(u, 4)), 0.6], hR: [0.24, 0.31 + 0.12 * Math.max(0, -wave(u, 4)), 0.6], p: { laptop: [0, 0.03, 0.66, 0.92, 0, 0, 0], ...notes(u) } }
    }],
    Juggle: [3, (t, u) => {
      const ballAt = (ph) => {
        const v = mod(u * 2 + ph) * 2, i = Math.floor(v), f = v - i, d = i ? -1 : 1
        return f < 0.72 ? [d * (0.5 - 1.0 * f / 0.72), 0.55 + 4 * 0.78 * (f / 0.72) * (1 - f / 0.72), 0.72, 1.15] : [-d * 0.5, 0.55 - 0.1 * sin((f - 0.72) / 0.28 * PI), 0.72, 1.15]
      }
      return { look: [0.25 * wave(u, 4), 0.3], head: [-0.2, 0, 0.05 * wave(u, 4)], sq: 0.03 * wave(u, 4), b: [0.03 * wave(u, 4), 0, 0], brow: [0.9, 0], mouth: 0.3, smile: 0,
        hL: [-0.5, 0.45 + 0.07 * wave(u, 4), 0.6], hR: [0.5, 0.45 - 0.07 * wave(u, 4), 0.6], p: { ball1: ballAt(0), ball2: ballAt(1 / 3), ball3: ballAt(2 / 3) } }
    }],
    Sprint: [3, (t, u) => {
      const st = steps(u, 6, 0.2, 0.26), a = wave(u, 6)
      return { turn: 0.95, root: [-0.1, 0.07 * abs(wave(u, 6, 0.1)), 0], lean: 0.28, fL: st[0], fR: st[1], head: [-0.22, 0, 0], brow: [0.1, 0.8], mouth: 0.35, smile: 0, look: [-0.25, 0.05], rL: [-0.42, 0.42 + 0.12 * a, 0.36 * a], rR: [0.42, 0.42 - 0.12 * a, -0.36 * a], sq: 0.03 * wave(u, 12),
        p: Object.fromEntries([0, 1, 2, 3].map((i) => { const v = mod(u * 3 + i / 4); return [`spore${i + 1}`, [-0.35 - 0.6 * v, 0.08 + 0.2 * v * (1 + i % 2), 0.2, 1.3 * sin(PI * v)]] })) }
    }],
    Lift: [4, (t, u) => {
      const y = k(t, [0.5, 0.24], [0.95, 0.5, 'out'], [1.3, 0.47], [1.65, 1.32, 'snap'], [2.9, 1.3], [3.15, 0.2, 'in'], [3.28, 0.27, 'out'], [3.4, 0.24]), up = on(t, 1.4, 3.1, 0.2, 0.15), s = sin(t * 38) * on(t, 1.7, 2.9)
      return { sq: k(t, [0.2, 0], [0.5, -0.17], [0.95, -0.05], [1.35, -0.15], [1.65, 0.07, 'out'], [2.9, 0.02], [3.15, -0.08], [3.6, 0]), lean: k(t, [0.2, 0], [0.5, 0.2], [1.2, 0], [3, 0], [3.2, 0.2], [3.7, 0]), b: [0.014 * s, 0, 0], brow: [0.1, 1.1 * on(t, 0.4, 3, 0.2)], happy: +(t > 3.45 && t < 3.9), eye: up > 0.5 ? 0.12 : blink(t, 0.3), smile: 1 - 1.8 * up, mouth: 0.4 * on(t, 3.1, 3.5, 0.08), look: [0, 0.1 * up],
        hL: [-0.46, y, 0.6], hR: [0.46, y, 0.6], p: { barbell: [0, y, 0.64, 1, 0, 0, 0.05 * s] } }
    }],
    Stir: [4, (t, u) => {
      const a = u * PI * 2 * 3, x = 0.13 * cos(a), z = 0.07 * sin(a)
      return { b: [0, 0, -0.1], twist: -0.12 * cos(a), tilt: -0.07 * cos(a), head: [0.08, 0, 0.05 * cos(a)], look: [0.12 * cos(a), -0.15], smile: 1.2, eye: blink(t, 1.1, 3), happy: +(t > 2 && t < 2.8), sq: breathe(u, 3),
        hL: [-0.02 + x, 0.46, 0.6 + z], hR: [0.09 + x, 0.36, 0.64 + z], p: { pot: [0, 0, 0.62, 0.92], spoon: [x, 0.17, 0.62 + z, 0.85, 0, 0, -0.16 * cos(a)], ...Object.fromEntries([0, 1, 2, 3].map((i) => { const v = mod(u * 2 + i / 4); return [`ball${i + 1}`, [[-0.5, 0.52, -0.62][i % 3], 0.34 + 0.6 * v, 0.6, 0.75 * sin(PI * v)]] }).filter(q => q[0] !== 'ball4')) } }
    }],

    // ---------- waiting for a subagent ----------
    Tap: [4, (t, u) => {
      const f = on(t, 0.05, 2.6, 0.1) * abs(sin(t * PI * 3)), sigh = on(t, 2.7, 3.9, 0.3)
      return { fR: [0.04, 0, 0.03, 0.75 * f], tilt: 0.05, twist: -0.12, look: [k(t, [0.4, 0], [0.6, 0.6], [2.4, 0.6], [2.6, 0]), 0.12 - 0.2 * sigh], brow: [0.3, 0.7 * (1 - sigh)], smile: -0.6 * (1 - sigh), mouth: 0.25 * sigh, sq: k(t, [2.6, 0], [3, 0.07], [3.5, -0.08], [3.95, 0]), eye: (sigh > 0.5 ? 0.12 : 0.7) * blink(t, 0.5, 2.5) + 0.1, rL: [0.15, 0.33, 0.46], rR: [-0.15, 0.41, 0.46], head: [0.1 * sigh, 0, 0.05] }
    }],
    Watch: [5, (t, u) => {
      const tap = on(t, 1.5, 2.5, 0.15) * abs(sin(t * 11)), ear = on(t, 2.7, 4.4, 0.25)
      const w = mix([-0.1, 0.33, 0.6], [-0.46, 0.66 + dy, 0.42], ear)
      return { look: mix([-0.15, -0.2], [0.35, 0.12], ear), tilt: 0.12 * ear, head: [0.06, 0, 0.12 * ear], brow: [0.4 + 0.6 * ear, 0.5 * (1 - ear)], smile: -0.3, eye: blink(t, 1.3, 2.75, 4.5), sq: breathe(u, 2) + 0.012 * sin(t * PI * 4) * ear,
        hL: w, hR: k(t, [1.2, [0.44, 0.24, 0.2]], [1.5, [0.13, 0.32, 0.74]], [2.5, [0.13, 0.32, 0.74]], [2.8, [0.44, 0.24, 0.2]]).map((v, i) => v + (i === 2 ? -0.07 : 0) * tap), p: { watch: [w[0] + 0.02, w[1], w[2] - 0.02 + 0.04, 1.35] } }
    }],
    Mug: [5, (t, u) => {
      const d = on(t, 1, 2.6, 0.35), m = mix([0.3, 0.36, 0.62], [0.05, 0.5 + dy, 0.64], d), st = i => { const v = mod(u * 3 + i / 3); return [m[0] + 0.05 * sin(v * 6 + i), m[1] + 0.16 + 0.3 * v, m[2], (1 - d) * 0.7 * sin(PI * v)] }
      return { head: [-0.2 * d, 0, -0.05 * d], lean: -0.08 * d, look: [0.12 * (1 - d), 0.05 * d], eye: d > 0.5 ? 0.1 : blink(t, 0.5, 4.4), happy: +(t > 2.7 && t < 4), smile: t > 1.1 && t < 2.5 ? 0 : 1.2, sq: breathe(u, 2) + k(t, [2.6, 0], [2.9, 0.07], [3.5, 0]), tilt: 0.05 * wave(u, 1),
        hR: [m[0] + 0.15, m[1] - 0.02, m[2]], hL: [m[0] - 0.13, m[1] - 0.04, m[2] + 0.02], p: { mug: [...m, 1.15, -0.75 * d, 0, 0], spore1: st(0), spore2: st(1), spore3: st(2) } }
    }],
    Whistle: [4, (t, u) => ({
      look: [0.45 * wave(u, 1), 0.25], head: [-0.1, 0, 0.1 * wave(u, 1)], tilt: -0.07 * wave(u, 1), sq: 0.03 * abs(wave(u, 4)), lean: 0.05 * wave(u, 2), fL: [0, 0, 0, 0.3 * Math.max(0, -wave(u, 2))], fR: [0, 0, 0, 0.3 * Math.max(0, -wave(u, 2))], brow: [0.8, 0], smile: 0, mouth: 0.22 + 0.06 * wave(u, 8), eye: blink(t, 1, 3.1), rL: [-0.26, 0.3, -0.3], rR: [0.26, 0.3, -0.3], p: notes(u)
    })],
    // ---------- needs you ----------
    Wave: [3, (t, u) => {
      const a = wave(u, 6)
      return { root: [0, hop(t, 0.3, 0.4, 0.12) + hop(t, 1.8, 0.4, 0.12), 0], sq: jumpSq(t, 0.3, 0.4) + jumpSq(t, 1.8, 0.4), tilt: 0.12, head: [-0.12, 0, 0.1 + 0.03 * a], look: [0.05, 0.12], mouth: 0.75, smile: 0, brow: [1, 0], hR: [0.74 + 0.13 * a, 1.04 - 0.05 * abs(a), 0.5], big: 1.3, rL: [-0.6, 0.3, 0.2], eye: blink(t, 1.5) }
    }],
    Hop: [2.4, (t, u) => {
      const h = [0.2, 1, 1.8].map(a => hop(t, a, 0.5, 0.15)).reduce((x, y) => x + y), f = [0.2, 1, 1.8].reduce((s, a) => s + jumpSq(t, a, 0.5), 0), a = wave(u, 9)
      return { root: [0, h - 0.04, 0], sq: f, fL: [-0.02, 0, 0, -1.2 * h], fR: [0.02, 0, 0, -1.2 * h], mouth: 1, smile: 0, brow: [1, 0], look: [0, 0.12], head: [-0.14, 0, 0], hL: [-0.72 + 0.07 * a, 1.04 + h * 0.6, 0.45], hR: [0.72 + 0.07 * a, 1.04 + h * 0.6, 0.45], big: 1.25 }
    }],
    Sign: [4, (t, u) => {
      const y = 0.07 * abs(wave(u, 4)), r = 0.07 * wave(u, 4)
      return { sq: -0.05 + 0.6 * y, tilt: 0.09, look: [k(t, [1.9, -0.05], [2.1, 0.45], [3, 0.45], [3.2, -0.05]), 0.12], brow: [1, 0], mouth: 0.45, smile: 0, eye: blink(t, 2, 3.1), head: [-0.08, 0, 0.12], b: [-0.2, 0, 0], fL: [-0.2, 0, 0], fR: [-0.2, 0, 0], hR: [0.42, 0.44 + y, 0.6], hL: [0.02, 0.32, 0.55], p: { sign: [0.42, 0.42 + y, 0.64, 1.2, 0, -0.08, r - 0.04] } }
    }],
    Bell: [3, (t, u) => {
      const s = wave(u, 9), x = 0.56 + 0.05 * s
      return { b: [-0.14 + 0.012 * s, 0, 0], fL: [-0.14, 0, 0], fR: [-0.14, 0, 0], tilt: 0.08 + 0.02 * s, head: [-0.05, 0, 0.1 + 0.04 * s], brow: [1, 0], mouth: 0.6 + 0.15 * wave(u, 3), smile: 0, look: [0.1, 0.1], eye: blink(t, 1.4), rL: [-0.58, 0.32, 0.2], hR: [x, 0.98, 0.6], p: { bell: [x, 0.96, 0.66, 1.35, 0, 0, 0.55 * s], ...Object.fromEntries([1, 2].map((i) => { const v = mod(u * 3 + i / 2); return [`star${i}`, [0.22 + (i - 1) * 0.66, 0.66 - 0.16 * v, 0.72, 0.9 * sin(PI * v), 0, 0, v]] })) } }
    }],
    Knock: [4, (t, u) => {
      const c = k(t, [0.1, 0], [0.65, 1], [3.3, 1], [3.8, 0]), n = [1, 1.25, 1.5, 2.4, 2.65].reduce((s, a) => s + on(t, a - 0.1, a + 0.1, 0.08), 0)
      return { root: [0, -0.02 * c, 1.05 * c], sq: 0.04 * abs(sin(t * PI * 3)) * (c > 0 && c < 1), look: [k(t, [1.7, 0], [1.9, -0.3], [2.1, 0.3], [2.3, 0]), 0.12 * c], brow: [c, 0], eye: (1 + 0.15 * c) * blink(t, 2), smile: 0.6, mouth: 0.4 * on(t, 2.7, 3.3, 0.15), tilt: 0.05 * c, hR: [0.47 - 0.13 * c, 0.22 + 0.5 * c, 0.14 + 1.55 * c + 0.12 * n], rL: [-0.46, 0.24, 0.14], big: 1 + 0.2 * c }
    }],

    // ---------- your turn, done ----------
    Cheer: [3, (t, u) => {
      const h = hop(t, 0.3, 0.45, 0.17) + hop(t, 1.05, 0.45, 0.17) + hop(t, 1.8, 0.45, 0.17), w = on(t, 0.1, 2.75, 0.2)
      return { root: [0, h, 0], sq: jumpSq(t, 0.3, 0.45) + jumpSq(t, 1.05, 0.45) + jumpSq(t, 1.8, 0.45), happy: 1, mouth: 0.55 * w, smile: 1.4, tilt: 0.1 * wave(u, 1) * w, head: [-0.1 * w, 0, 0], hL: mix(RL, [-0.74, 1.0 + h, 0.42], w), hR: mix(RR, [0.74, 1.0 + h, 0.42], w) }
    }],
    Tada: [4, (t, u) => {
      const a = k(t, [0.2, 0], [0.55, -0.4], [0.8, 1, 'snap'], [3.2, 1], [3.7, 0]), w = clamp(a)
      return { root: [0, hop(t, 0.62, 0.3, 0.09), 0], sq: k(t, [0.2, 0], [0.55, -0.18], [0.75, 0.13, 'out'], [1.1, 0]) + breathe(u, 4), head: [-0.18 * w, 0, 0.08 * w], tilt: 0.06 * w, happy: +(t > 0.9 && t < 3.2), mouth: 0.8 * on(t, 0.65, 2.4, 0.1, 0.3), smile: 1.4, brow: [w, 0], hL: mix(RL, [-0.88, 0.8, 0.4], a), hR: mix(RR, [0.88, 0.8, 0.4], a),
        p: { ...puff(t, 0.72, 6, 0, 1.3, 0.85), ...Object.fromEntries([0, 1, 2, 3].map((i) => { const v = clamp((t - 0.8 - i * 0.12) / 2), s = v > 0 && v < 1; return [`star${i + 1}`, [(-0.78 + i * 0.52) * (0.4 + 0.6 * EASE.out(v)), 1.28 + 0.12 * (i % 2) + 0.12 * sin(PI * v) - 0.95 * v * v, 0.7, s ? 1.3 * Math.min(1, v * 8, (1 - v) * 5) : 0, 0, 0, v * 5 * (i % 2 ? 1 : -1)]] })) } }
    }],
    Dance: [4, (t, u) => {
      const a = wave(u, 4), b = wave(u, 2)
      return { root: [0.1 * b, 0.05 * abs(a), 0], tilt: -0.18 * b, twist: 0.3 * b, head: [0, 0, 0.22 * b], sq: -0.06 * (1 - abs(a)), happy: 1, smile: 1.4, fL: [0, 0.09 * Math.max(0, b), 0, 0.3 * Math.max(0, b)], fR: [0, 0.09 * Math.max(0, -b), 0, 0.3 * Math.max(0, -b)], hL: [-0.66 + 0.08 * b, 0.64 + 0.34 * b, 0.4], hR: [0.66 + 0.08 * b, 0.64 - 0.34 * b, 0.4], p: notes(u) }
    }],
    Offer: [5, (t, u) => {
      const a = k(t, [0.4, 0], [0.9, 1, 'snap'], [3.9, 1], [4.4, 0]), pick = k(t, [0, 0], [0.4, 1.1, 'snap'], [4.5, 1.1], [4.8, 0])
      return { tilt: -0.1 * a, lean: 0.08 * a, head: [0, 0, -0.14 * a], look: [0.12 * a, 0.08], happy: +(t > 1.8 && t < 3.8), smile: 1.4, brow: [0.8 * a, 0], sq: breathe(u, 2) + 0.02 * wave(u, 5) * a, eye: blink(t, 0.6, 1.5, 4.2), hL: mix([-0.3, 0.3, 0.42], [0.34, 0.25, 0.7], a), hR: mix([0.1, 0.3, 0.42], [0.58, 0.34, 0.66], a),
        p: { flower: [...mix([-0.1, 0.42, 0.5], [0.52, 0.56, 0.8], a), pick * 1.1, 0, 0, -0.12 + 0.08 * wave(u, 3)] } }
    }],
    Twirl: [3, (t, u) => {
      const s = k(t, [0.2, 0], [0.5, -0.5], [1.6, PI * 4, 'out']), w = on(t, 0.45, 1.6, 0.2, 0.4), end = on(t, 1.5, 2.8, 0.2)
      return { turn: s, root: [0, 0.1 * w, 0], sq: k(t, [0.2, 0], [0.5, -0.15], [0.75, 0.1], [1.5, 0.02], [1.65, -0.12], [1.9, 0]), happy: +(t > 0.4 && t < 2.6), smile: 1.4, mouth: 0.5 * end, tilt: 0.12 * end, head: [0, 0, 0.12 * end], fR: [0.04 * end, 0, 0, 0.5 * end], hL: null, rL: mix(mix(RL, [-0.72, 0.5, 0], w), [-0.5, 0.34, 0.1], end), rR: mix(mix(RR, [0.72, 0.5, 0], w), [0.78, 0.96, 0.4], end) }
    }],
    AllDone: [4, (t, u) => {
      const s = k(t, [0.4, 0], [0.7, 1, 'snap'], [3.4, 1], [3.7, 0]), a = on(t, 0.35, 3.6, 0.25)
      return { b: [-0.2 * a, 0, 0], fL: [-0.2 * a, 0, 0], fR: [-0.2 * a, 0, 0], tilt: 0.08 * a, head: [-0.05 * a, 0, 0.1 * a], sq: k(t, [0.25, 0], [0.42, -0.12], [0.6, 0.09, 'out'], [1, 0]) + breathe(u, 3), eyeL: t > 1.4 && t < 2.2 ? 0.08 : 1, eye: blink(t, 0.3, 3.5), smile: 1.4, brow: [a, 0], look: [0.12 * a, 0.08], hR: mix(RR, [0.36, 0.5, 0.62], a), rL: [-0.4, 0.3, 0.12], p: { check: [0.54, 0.9 + 0.02 * wave(u, 3), 0.7, 1.25 * s, 0, 0, 0.1 * wave(u, 2)] } }
    }],

    // ---------- it went wrong ----------
    Faint: [3, (t) => {
      const f = k(t, [1.1, 0], [1.6, 1, 'in'], [1.72, 0.93, 'out'], [1.86, 1, 'in']), w = on(t, 0.2, 1.3, 0.3) * sin(t * 9)
      return { roll: 0.16 * w + 1.42 * f, root: [0.6 * f, 0.5 * f, 0], tilt: 0.05 * w, look: [0.2 * w, 0.1], cross: +(t > 1.55), eye: 0.7, smile: 0, mouth: 0.35 + 0.3 * f, brow: [0.8 * (1 - f), -0.6], rL: k(t, [0.2, RL], [0.5, [-0.3, 0.72 + dy, 0.4]], [1.2, [-0.3, 0.72 + dy, 0.4]], [1.7, [-0.56, 0.2, 0.3]]), rR: k(t, [1.2, RR], [1.7, [0.62, 0.55, 0.25]]), fL: [0, 0, 0, 0.6 * f], fR: [0.03 * f, 0, 0, 0.6 * f], hat: [0, 0.03 * f, 0], size: 1 - 0.18 * f,
        p: Object.fromEntries([1, 2, 3].map((i) => { const a = i * 2.1 + t * 3; return [`star${i}`, [-0.2 + 0.34 * cos(a), 1.26 + 0.06 * sin(a), 0.4 + 0.2 * sin(a), k(t, [1.7, 0], [2, 1.2])]] })) }
    }],
    Rain: [4, (t, u) => ({
      sq: -0.1 + breathe(u, 2), head: [0.12, 0, 0.05 * wave(u, 1)], look: [0.05 * wave(u, 1), -0.12], brow: [0.2, -1], smile: -1, eye: 0.75 * blink(t, 1.2, 3), rL: [-0.36, 0.16, 0.2], rR: [0.36, 0.16, 0.2], b: [0, 0, 0], size: 0.86,
      p: { cloud: [0.1 * wave(u, 1), 1.36 + U * 0.86 + 0.02 * wave(u, 2), 0.32, 1.2], ...Object.fromEntries([1, 2, 3].map((i) => { const v = mod(u * 5 + i * 0.37); return [`drop${i}`, [(i - 2) * 0.3 + 0.1 * wave(u, 1), 1.26 + U * 0.86 - 0.4 * v, 0.6, 1.1 * Math.min(1, v * 6, (1 - v) * 8)]] })) }
    })],
    Dizzy: [4, (t, u) => {
      const a = u * PI * 4
      return { b: [0.05 * cos(a), 0, 0.03 * sin(a)], tilt: -0.13 * cos(a), lean: 0.1 * sin(a), head: [0.1 * sin(a - 0.7), 0, -0.14 * cos(a - 0.7)], cross: 1, smile: 0, mouth: 0.35 + 0.08 * wave(u, 4), rL: [-0.62, 0.4 + 0.1 * cos(a), 0.2], rR: [0.62, 0.4 - 0.1 * cos(a), 0.2], fL: [0, 0.04 * Math.max(0, -cos(a)), 0], fR: [0, 0.04 * Math.max(0, cos(a)), 0], p: Object.fromEntries([1, 2, 3, 4].map((i) => { const b = u * PI * 2 * 2 + i * PI / 2; return [`star${i}`, [0.8 * cos(b), 1.12 + dy * 0.5 + 0.06 * sin(b), 0.75 * sin(b), 1.35, 0, 0, b]] })) }
    }],
    Sulk: [5, (t, u) => {
      const g = k(t, [2.2, 0], [2.6, 1], [3.7, 1], [3.85, 0])
      return { turn: 2.55 - 0.5 * g, sq: -0.13 + breathe(u, 2) + k(t, [3.8, 0], [3.95, 0.06], [4.2, 0]), lean: 0.15, head: [0.12, 0, 0.1 * g], look: [-0.95 * g, 0], brow: [0.1, 1], smile: -1, eye: 0.7 * blink(t, 3), rL: [-0.16, 0.26, 0.42], rR: [0.16, 0.26, 0.42], b: [0, -0.02, 0] }
    }],
    // ---------- no sign of life ----------
    Droop: [5, (t, u) => ({ sq: -0.12 + 0.02 * wave(u, 1), lean: 0.06, head: [0.08, 0, 0.12 * wave(u, 1)], look: [0.1 * wave(u, 1), -0.22], eye: 0.35 * blink(t, 2.5), smile: -0.5, brow: [0.1, -0.8], rL: [-0.32, 0.12, 0.3 + 0.04 * wave(u, 1)], rR: [0.32, 0.12, 0.3 - 0.04 * wave(u, 1)] })],
    Doze: [5, (t, u) => {
      const n = k(t, [0.2, 0], [1.2, 0.55], [1.5, 0.4], [2.8, 1], [2.95, -0.35, 'out'], [3.3, 0], [4.2, 0]), j = on(t, 2.85, 3.9, 0.06, 0.3)
      return { lean: 0.22 * n, tilt: 0.12 * Math.max(0, n), head: [0.3 * Math.max(0, n), 0, 0.22 * Math.max(0, n)], hat: [0, 0.12 * hop(t, 2.88, 0.3, 1), 0], eye: j ? 1.25 : k(t, [0, 0.8], [1.1, 0.12], [1.5, 0.25], [2.4, 0.08], [2.8, 0.08], [3.9, 1], [5, 0.8]) * blink(t, 3.6, 4.2), brow: [j, 0], look: [j * 0.4 * sin(t * 7), -0.1 * Math.max(0, n)], smile: 0.2, mouth: 0.4 * j, sq: breathe(u, 2), rL: [-0.44, 0.18, 0.16], rR: [0.44, 0.18, 0.16] }
    }],
    Stare: [5, (t, u) => ({ eyeL: 1.1 * k(t, [2, 1], [2.4, 0.08], [2.9, 0.08], [3.3, 1]), eyeR: 1.1 * k(t, [2.3, 1], [2.7, 0.08], [3.2, 0.08], [3.6, 1]), smile: 0, mouth: 0.1, tilt: 0.2 * k(t, [0, 0], [3.7, 1, 's'], [3.85, 0, 'snap']), sq: 0.005 * wave(u, 2), rL: [-0.4, 0.14, 0.1], rR: [0.4, 0.14, 0.1] })],

    // ---------- ended ----------
    Sleep: [5, (t, u) => {
      const b = 0.5 + 0.5 * wave(u, 1, -0.25)
      return { sq: -0.13 + 0.05 * b, tilt: 0.1, head: [0.12, 0, 0.16 + 0.04 * b], hat: [0, -0.08, 0.02], eye: 0.07, smile: 0.6, mouth: 0.12 * b, rL: [-0.16, 0.2, 0.42], rR: [0.16, 0.2, 0.42], p: { bubble: [0.1, 0.5 + dy, 0.52, 0.35 + 1.0 * b], ...zeds(u) } }
    }],
    Flop: [5, (t, u) => {
      const b = 0.5 + 0.5 * wave(u, 1, -0.25)
      return { roll: 1.36, root: [0.62, 0.42, 0], size: 0.86, sq: 0.03 * b, eye: 0.07, smile: 0.6, mouth: 0.15 * b, rL: [-0.3, 0.2, 0.36], rR: [0.4, 0.3 + 0.03 * b, 0.36], hat: [0, -0.04, 0], fL: [0, 0, 0, 0.5], fR: [0.05, 0, 0.06, 0.8 + 0.2 * b], p: zeds(u) }
    }],
    Float: [6, (t, u) => ({ root: [0.06 * wave(u, 1), 0.05 + 0.09 * wave(u, 1, 0.25), 0], tilt: 0.12 * wave(u, 1), head: [0, 0, -0.08 * wave(u, 1)], hat: [0, 0.05 + 0.02 * wave(u, 1), 0], sq: 0.04, eye: 0.07, smile: 0.9, rL: [-0.56, 0.3 - 0.05 * wave(u, 1), 0.1], rR: [0.56, 0.3 + 0.05 * wave(u, 1), 0.1], fL: [0.03, -0.02 + 0.02 * wave(u, 2), 0, -0.7], fR: [-0.03, -0.02 - 0.02 * wave(u, 2), 0, -0.7], p: zeds(u) })],

    // ---------- hammering, searching ----------
    Hammer: [2.4, (t, u) => {
      const v = mod(t, 0.8), a = k(v, [0, 0], [0.42, 1, 'out'], [0.5, 1], [0.6, 0, 'in'], [0.68, 0.1, 'out'], [0.8, 0]), n = k(t, [0, 0.12], [0.55, 0.12], [0.6, 0.06], [1.35, 0.06], [1.4, 0], [2.15, 0], [2.2, -0.05], [2.25, -0.05], [2.39, 0.12])
      return { lean: 0.16 - 0.14 * a, twist: 0.2 * a, tilt: -0.08 * a, sq: 0.06 * a - 0.05 * on(v, 0.56, 0.74, 0.04), head: [0.06 - 0.14 * a, 0, 0], look: [0.05, -0.18], brow: [0.1, 0.8], smile: 0.4, eye: v > 0.55 && v < 0.68 ? 0.1 : 1, hL: [-0.18, 0.28, 0.6], hR: mix([0.44, 0.44, 0.64], [0.62, 0.84, 0.5], a), p: { block: [0, 0, 0.68, 1], nail: [0.02, 0.16 + n * 0.8, 0.7, 1], hammer: [...mix([0.42, 0.42, 0.68], [0.62, 0.84, 0.54], a), 1, 0, 0, mix(1.45, -0.15, a)], star1: [-0.12, 0.44, 0.8, 0.9 * on(v, 0.58, 0.78, 0.05)], star2: [0.14, 0.5, 0.8, 0.7 * on(v, 0.6, 0.79, 0.05)] } }
    }],
    Saw: [3, (t, u) => {
      const s = wave(u, 5)
      return { b: [0.05 * s, 0, 0], tilt: -0.07 * s, lean: 0.16, head: [0.05, 0, 0.05 * s], look: [-0.05, -0.18], brow: [0.1, 0.8], smile: 0.3, eye: blink(t, 1.5), hL: [-0.34, 0.3, 0.56], hR: [0.5 + 0.13 * s, 0.4 + 0.03 * s, 0.72], p: { block: [0, 0, 0.66, 1.25], saw: [0.42 + 0.13 * s, 0.32 + 0.03 * s, 0.78, 1.1, 0, 0, 0.28], ...Object.fromEntries([1, 2, 3].map((i) => { const v = mod(u * 5 + i / 3); return [`spore${i}`, [0.1 + 0.3 * v * (i - 1.6), 0.22 + 0.2 * v - 0.36 * v * v, 0.85, 0.65 * sin(PI * v)]] })) } }
    }],
    Bonk: [4.5, (t, u) => {
      const a = k(t, [0.2, 0], [0.6, 1, 'out'], [0.72, 1], [0.82, 0, 'in']), o = on(t, 0.82, 3.6, 0.08, 0.4), s = sin(t * 30) * on(t, 1.1, 2.8, 0.2)
      const thumb = mix([-0.05, 0.3, 0.68], [-0.62, 0.95, 0.5], on(t, 0.95, 3.6, 0.2, 0.45))
      return { root: [0, hop(t, 0.9, 0.35, 0.14), 0], lean: 0.12 * (1 - o) - 0.1 * a, sq: jumpSq(t, 0.9, 0.35), tilt: 0.08 * o, b: [0.012 * s, 0, 0], brow: [o, -0.8 * o], cross: +(t > 0.84 && t < 1.5), eye: blink(t, 2.9, 4), look: [-0.35 * on(t, 1.5, 3.4), 0.2 * on(t, 1.5, 3.4) - 0.16 * (1 - o)], mouth: 0.95 * on(t, 0.84, 2.1, 0.06, 0.3), smile: 1 - 2 * o, hL: [thumb[0] + 0.03 * s, thumb[1], thumb[2]], big2: 1 + 0.65 * on(t, 0.9, 3.6, 0.1, 0.5), hR: mix(mix([0.4, 0.44, 0.64], [0.62, 0.84, 0.5], a), [0.5, 0.3, 0.4], o),
        p: { block: [0, 0, 0.68, 1], nail: [0.12, 0.2, 0.72, 1], hammer: [...mix(mix([0.38, 0.42, 0.68], [0.62, 0.84, 0.54], a), [0.5, 0.26 + hop(t, 0.9, 0.35, 0.14), 0.5], o), 1, 0, 0, mix(mix(1.4, -0.15, a), -0.4, o)], star1: [-0.36, 1.22, 0.6, 1.1 * on(t, 1, 2.2)], star2: [-0.86, 1.1, 0.6, 0.9 * on(t, 1.2, 2.4)] } }
    }],
    Magnify: [5, (t, u) => {
      const x = k(t, [0, -0.36], [1.5, 0.3], [2, 0.3], [2.4, 0], [4.2, 0], [5, -0.36]), z = on(t, 2.1, 4.5, 0.3), y = k(t, [0, 0.22], [1.5, 0.22], [2.3, 0.38 + dy], [4.2, 0.38 + dy], [5, 0.22])
      return { lean: 0.22 - 0.16 * z, twist: x * 0.6, look: [mix(x * 0.9, 0.05, z), -0.2 + 0.25 * z], brow: [0.2 + 0.8 * z, 0.5 * (1 - z)], head: [0.06, 0, -x * 0.15], smile: 0.3, mouth: 0.25 * z, eyeR: (1 + 0.95 * z) * blink(t, 1.75, 3.4), eyeL: blink(t, 1.75, 3.4) * (1 - 0.35 * z), fL: [0, 0, 0], sq: breathe(u, 2), hR: [x + 0.17, y - 0.06, 0.78], rL: [-0.3, 0.3, -0.3], p: { lens: [x + 0.15, y - 0.1, 0.86, 1, 0, 0, 0.12 * (1 - z)] } }
    }],
    Spyglass: [5, (t, u) => {
      const a = k(t, [0.2, -0.75], [2, 0.65], [2.6, 0.65], [4.6, -0.75]), l = on(t, 2, 2.6, 0.1)
      return { twist: a * 0.75, tilt: -a * 0.05, sq: 0.03 + breathe(u, 2) + 0.05 * l, look: [0, 0.03], head: [-0.05, 0, 0], eyeL: 0.12, eyeR: 1, brow: [0.8, 0], smile: 0.2, mouth: 0.5 * l, spy: 1 }
    }]
  }
  return forward(all, dz)
}
/** What is held in front of the belly comes forward with the belly. */
function forward(all, dz) {
  return Object.fromEntries(Object.entries(all).map(([n, [length, fn]]) => [n, [length, (t, u) => {
    const q = fn(t, u), f = v => (v && v[2] > 0.5 ? [v[0], v[1], v[2] + dz, ...v.slice(3)] : v)
    for (const h of ['hL', 'hR', 'hA', 'hB']) if (q[h]) q[h] = f(q[h])
    if (q.p) q.p = Object.fromEntries(Object.entries(q.p).map(([a, v]) => [a, f(v)]))
    return q
  }]]))
}
moves.tools = { k, on, pop, blink, hop, wave, mod, jumpSq, breathe, steps, puff, notes, zeds, spin, mix, clamp, EASE }
