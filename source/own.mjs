// What only the tapir does, nearly all of it with its nose.
import { ball, box, INK, join3, lathe, ring, rod } from './kit.mjs'
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs
const drop = () => [[ball(0.05, 10, 8), '#7dd3fc'], [rod(0.044, 0.1, 0.003), '#7dd3fc', [0, 0.06, 0]]]
const leaf = (x, y, a, s = 1) => [ball(1, 14, 8), s > 0.9 ? '#5cb544' : '#7cc95f', [x, y, 0], [0, 0, a], [0.13 * s, 0.055 * s, 0.03]]
export const things = {
  w1: drop, w2: drop, w3: drop, w4: drop, w5: drop, w6: drop,
  leaves: () => [[rod(0.018, 0.34), '#4d8f3a', [0, 0.02, 0]], leaf(0.1, 0.16, 0.5), leaf(-0.1, 0.12, -0.5 + PI, 0.85), leaf(0.1, 0.04, 0.3, 0.85), leaf(-0.09, 0.0, PI - 0.3), leaf(0, 0.24, PI / 2, 0.85)],
  jar: () => [[lathe([[0, -0.26], [0.15, -0.26], [0.18, -0.22], [0.18, -0.02], [0.13, 0.03], [0.14, 0.07], [0.11, 0.07], [0, 0.0]], 20), '#fbbf24'], [box(0.2, 0.13, 0.02, 0.01), '#fffaf0', [0, -0.13, 0.178]], [ball(1, 10, 8), '#e23b3b', [0, -0.13, 0.19], [0, 0, 0], [0.035, 0.035, 0.01]]],
  mud: () => [[ball(1, 28, 12), '#8a5a3c', [0, 0, 0], [0, 0, 0], [0.86, 0.2, 0.42]], [ball(1, 16, 8), '#a06f4d', [-0.36, 0.14, 0.24], [0, 0, 0], [0.16, 0.04, 0.08]], [ball(1, 16, 8), '#a06f4d', [0.4, 0.12, 0.22], [0, 0, 0], [0.12, 0.035, 0.07]]],
  mudball1: () => [[ball(0.06, 10, 8), '#8a5a3c']], mudball2: () => [[ball(0.05, 10, 8), '#8a5a3c']],
  easel: () => [[box(0.56, 0.48, 0.04, 0.02), '#fffaf0', [0, 0.72, 0]], [box(0.62, 0.05, 0.07, 0.015), '#c98645', [0, 0.46, 0.02]], ...[-0.22, 0.22].map(x => [rod(0.022, 0.6), '#c98645', [x, 0.24, 0], [0, 0, x * 0.4]])],
  paint1: () => [[ball(1, 14, 8), '#fbbf24', [0, 0, 0], [0, 0, 0], [0.075, 0.075, 0.02]]], paint2: () => [[ball(1, 14, 8), '#22c55e', [0, 0, 0], [0, 0, 0], [0.2, 0.055, 0.02]]], paint3: () => [[ball(1, 14, 8), '#3b82f6', [0, 0, 0], [0, 0, 0], [0.13, 0.04, 0.02]]],
  brush: () => [[rod(0.018, 0.2), '#c98645', [0, 0, 0]], [ball(1, 10, 8), '#e23b3b', [0, 0.13, 0], [0, 0, 0], [0.03, 0.055, 0.03]]],
  beach: () => [[ball(0.17, 20, 14), '#ffffff'], ...[0, 1, 2].map(i => [ball(1, 14, 10), ['#e23b3b', '#3b82f6', '#fbbf24'][i], [cos(i * PI * 2 / 3 + PI / 2) * 0.05, sin(i * PI * 2 / 3 + PI / 2) * 0.05, 0.085], [0, 0, i * PI * 2 / 3], [0.045, 0.085, 0.085]])]
}
export const once = ['Faint']
export function moves(D, { k, on, pop, blink, hop, wave, mod, jumpSq, breathe, puff, notes, zeds, spin, mix, clamp }) {
  const RL = [-D.rest[0], D.rest[1], D.rest[2]], RR = D.rest, f = D.front + 0.22
  const TIP = { bone: 'Trunk3', at: [0, -0.1, 0.04] }, back = { rL: [-0.26, 0.4, -0.26], rR: [0.26, 0.4, -0.26] }
  const spray = (t, n, x = 0, y = 1.5) => Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => { const v = mod(t * 1.1 + i / 6), d = [-0.75, 0.75, -0.45, 0.45, -0.15, 0.2][i - 1]; return [`w${i}`, [x + d * v, y + 0.34 * v - 0.95 * v * v, 0.5, n * 1.1 * Math.min(1, v * 6, (1 - v) * 5), 0, 0, -d * v]] }))
  return {
    // No hands.
    NoseType: [4, (t, u) => {
      const at = [0.4, 0.8, 1.2, 1.6, 2, 2.4], h = at.reduce((s, a) => s + on(t, a - 0.14, a + 0.14, 0.1), 0), side = k(t, [0.2, -0.5], [0.6, 0.5], [1, -0.2], [1.4, 0.6], [1.8, -0.6], [2.2, 0.3], [2.8, 0], [3.6, 0], [4, -0.5])
      return { ...back, trunk: [0.1 - 0.85 * h + 1.1 * on(t, 2.9, 3.6, 0.2), side, 0.1], head: [0.2 + 0.08 * h - 0.25 * on(t, 2.9, 3.6, 0.2), side * 0.12, 0], look: [side * 0.3, -0.28], happy: +(t > 2.9 && t < 3.6), smile: 1, eye: blink(t, 1.3, 3.8), sq: breathe(u, 2), ears: [0.2 * h, 0.2 * h], p: { laptop: [0, 0.12, f + 0.02, 1, 0, 0, 0], block: [0, -0.06, f, 1.2] } }
    }],
    Trumpet: [3, (t, u) => {
      const a = on(t, 0.25, 2.75, 0.25), b = on(t, 0.5, 1.2, 0.1) + on(t, 1.4, 2.6, 0.1)
      return { trunk: [2.1 * a + 0.12 * sin(t * 40) * b, (0.75 + 0.15 * sin(t * 6)) * a, 0.35 * a], head: [-0.24 * a, 0, 0], ears: [0.6 * b * abs(sin(t * 12)), 0.6 * b * abs(sin(t * 12))], sq: 0.07 * b, mouth: 0.8 * b, brow: [a, 0], eye: b > 0.5 ? 0.12 : 1, hL: mix(RL, [-0.5, 0.75, 0.3], a), hR: mix(RR, [0.5, 0.75, 0.3], a), p: b > 0.02 ? Object.fromEntries([0, 1].map((i) => { const v = mod(t * 1.6 + i / 2), d = i ? -1 : 1; return [`note${i + 1}`, [d * 0.12 + 0.46 + 0.24 * v, 1.12 + 0.2 * v, 0.6, b * 1.3 * Math.min(1, v * 6, (1 - v) * 4), 0, 0, d * 0.3]] })) : {} }
    }],
    NoseWave: [3, (t, u) => {
      const a = wave(u, 5)
      return { trunk: [1.75, 1.1 * a, 0.35], head: [-0.15, 0.08 * a, -0.05 * a], look: [0, 0.1], ears: [0.15, 0.15], root: [0, hop(t, 0.4, 0.4, 0.1) + hop(t, 1.9, 0.4, 0.1), 0], sq: jumpSq(t, 0.4, 0.4) + jumpSq(t, 1.9, 0.4), mouth: 0.6, brow: [1, 0], tilt: 0.05 * a, hR: [0.68 + 0.09 * a, 1.0, 0.36], rL: [-0.5, 0.42, 0.2], eye: blink(t, 1.4) }
    }],
    // Nose to the ground.
    Sniff: [5, (t, u) => {
      const x = k(t, [0, -1], [2, 1], [2.5, 1], [4.5, -1], [5, -1]), s = abs(sin(t * 13)) * (1 - on(t, 2, 2.6, 0.1)), f1 = on(t, 2.05, 2.75, 0.12)
      return { root: [0.2 * x, 0, 0], lean: 0.42, b: [0, 0, -0.12], twist: 0.28 * x, head: [0.32 - 0.4 * f1, 0.2 * x, 0], trunk: [-0.75 + 0.14 * s + 0.9 * f1, 0.35 * x, -0.12], look: [0.25 * x, -0.3 + 0.3 * f1], brow: [f1, 0.5 * (1 - f1)], ears: [0.3 * f1, 0.3 * f1], eye: blink(t, 1, 3.5), ...back, fL: [0, 0.05 * Math.max(0, sin(t * 7)), 0], fR: [0, 0.05 * Math.max(0, -sin(t * 7)), 0], p: { flower: [0.6, 0.3 * f1 + 0.05, 0.5, 1.05 * f1, 0, 0, -0.15] } }
    }],
    Munch: [5, (t, u) => {
      const n = on(t, 0.5, 3.6, 0.4), chew = on(t, 1, 3.4, 0.2) * sin(t * 14), big = k(t, [1.2, 1], [1.4, 0.85], [2.2, 0.85], [2.4, 0.6], [3.2, 0.6], [3.4, 0], [4.4, 0], [4.8, 1]), y = 0.42 + 0.14 * n
      return { hR: [0.2 - 0.04 * n, y - 0.06, f - 0.02], rL: [-0.4, 0.34, 0.16], trunk: [0.8 * n + 0.1 * chew, 0.5 * n, 0.4 * n], head: [0.05, 0, -0.06 * n], mouth: n > 0.6 ? 0.18 + 0.16 * abs(chew) : 0, happy: +(t > 3.5 && t < 4.6), smile: 1.4, look: [0.15, -0.12], eye: blink(t, 0.7, 2.6), sq: breathe(u, 2) + 0.012 * chew, ears: [0.12 * chew, -0.12 * chew], p: { leaves: [0.17 - 0.04 * n, y + 0.02, f + 0.05, 1.15 * big, 0, 0, 0.35] } }
    }],
    Shower: [4, (t, u) => {
      const a = on(t, 0.3, 3.7, 0.3)
      return { trunk: [2.15 * a, 0.1 * wave(u, 2), 0.75 * a], head: [-0.14 * a, 0, 0.06 * wave(u, 2)], happy: +(a > 0.5), smile: 1.4, mouth: 0.35 * a, tilt: 0.07 * wave(u, 2), ears: [0.2 * wave(u, 4), 0.2 * wave(u, 4)], hL: mix(RL, [-0.24, 0.42 + 0.1 * sin(t * 12), 0.4], a), hR: mix(RR, [0.24, 0.42 - 0.1 * sin(t * 12), 0.4], a), sq: 0.03 * wave(u, 4), p: spray(t, a) }
    }],
    // The jar was not empty, and now it will not come off.
    Stuck: [5, (t, u) => {
      const pull = t < 3.1 ? on(t, 0.3, 1.1, 0.25) + on(t, 1.3, 2.1, 0.25) + on(t, 2.3, 3.15, 0.25, 0.05) : 0, off = t > 3.1, fly = clamp((t - 3.1) / 0.6), s = sin(t * 40) * pull, back2 = k(t, [3.1, 0], [3.3, 1, 'out'], [3.8, 0]), again = k(t, [4.2, 0], [4.8, 1])
      return { trunk: [off ? 0.9 * (1 - again) * on(t, 3.1, 4.6, 0.1, 0.4) : 0.35 + 0.15 * pull, 0.05 * s, 0], head: [-0.3 * pull - 0.3 * back2, 0.04 * s, 0], lean: -0.2 * pull - 0.25 * back2, b: [0.01 * s, 0, 0], sq: 0.06 * pull, eye: pull > 0.5 ? 0.1 : blink(t, 4), brow: [0.4, off ? -0.4 : 1.1 * pull], cross: +(t > 3.15 && t < 3.8), smile: -0.8, mouth: 0.5 * back2, fL: [-0.04, 0, 0, 0.5 * pull], fR: [0.04, 0, 0, 0.5 * pull], ears: [-0.3 * pull, -0.3 * pull],
        atTip: { ...TIP, hands: off ? {} : { hL: [-0.17, -0.12, 0.04], hR: [0.17, -0.12, 0.04] }, things: off && t < 4.2 ? {} : { jar: [0, 0.02, 0.04, off ? again : 1, 0.15, 0, 0.1 * s] } }, p: off && t < 4.2 ? { jar: [0.1 + 0.5 * fly, 0.8 + 1.4 * fly - 2.1 * fly * fly, 0.8, 1 - fly * 0.98, 0, 0, -6 * fly] } : {} }
    }],
    MudBath: [5, (t, u) => {
      const b = 0.5 + 0.5 * wave(u, 1, -0.25)
      return { root: [0, -0.42 + 0.02 * b, 0], tilt: 0.05 * wave(u, 1), head: [-0.08, 0, 0.06 * wave(u, 1)], eye: 0.08, smile: 1, trunk: [0.9 + 0.15 * b, 0.35, 0.3], rL: [-0.62, 0.62, 0.1], rR: [0.62, 0.62, 0.1], ears: [0.1 * wave(u, 1), -0.1 * wave(u, 1)], p: { mud: [0, 0.03, 0.36, 1], ...zeds(u), mudball1: [-0.5, 0.2 + 0.05 * b, 0.62, 0.9 * b], mudball2: [0.32, 0.2 + 0.05 * (1 - b), 0.66, 1 - b] } }
    }],
    Paint: [5, (t, u) => {
      const s = [0.4, 1.4, 2.4], n = s.reduce((q, a) => q + on(t, a, a + 0.8, 0.15), 0), y = 0.12 * sin(t * 9) * n, done = on(t, 3.4, 4.6, 0.25), end = k(t, [4.5, 1], [4.8, 0])
      return { b: [-0.26, 0, 0], fL: [-0.26, 0, 0], fR: [-0.26, 0, 0], twist: 0.45 - 0.3 * done, head: [-0.05 + y * 0.4, 0.15 - 0.2 * done, 0.12 * done], trunk: [0.3 + 1.6 * y + 0.7 * done, 0.7 - 0.5 * done, 0.1], look: [0.4 - 0.4 * done, 0], brow: [0.7, 0], happy: +(done > 0.5), smile: 1.3, eye: blink(t, 1.3, 2.3), sq: breathe(u, 2), ...back, atTip: { ...TIP, things: { brush: [0.09, 0.02, 0.12, 1.4, 0, 0, -1.0 + 0.6 * done] } },
        p: { easel: [0.58, 0.04, 0.12, 1.02, 0, -0.35, 0], paint1: [0.68, 0.92, 0.2, 1.1 * end * k(t, [0.5, 0], [1.1, 1])], paint2: [0.57, 0.64, 0.2, 1.05 * end * k(t, [1.5, 0], [2.1, 1])], paint3: [0.46, 0.86, 0.17, 1.05 * end * k(t, [2.5, 0], [3.1, 1])] } }
    }],
    // Keeps a ball up with its nose.
    NoseBall: [3, (t, u) => {
      const v = mod(u * 3), h = 4 * v * (1 - v), n = 1 - Math.min(1, v * 6, (1 - v) * 6), i = Math.floor(u * 3)
      return { trunk: [1.95 + 0.35 * n, 0.12 * wave(u, 1), 0.55], head: [-0.24, 0, 0.05 * wave(u, 1)], sq: -0.07 * n, look: [0, 0.35], mouth: 0.3, brow: [0.9, 0], ears: [0.35 * n, 0.35 * n], rL: [-0.56, 0.6, 0.2], rR: [0.56, 0.6, 0.2], fL: [0, 0.07 * n * (i % 2), 0], fR: [0, 0.07 * n * ((i + 1) % 2), 0], p: { beach: [0.05 * wave(u, 1), 1.24 + 0.17 * h, 0.62, 1.0, 0, 0, u * PI * 2] } }
    }],
    EarFlap: [4, (t, u) => {
      const a = on(t, 0.6, 3, 0.4), fl = sin(t * 30) * a
      return { ears: [0.7 * abs(fl) + 0.1 * a, 0.7 * abs(fl) + 0.1 * a], root: [0, 0.12 * k(t, [0.8, 0], [1.6, 1], [2.6, 1], [2.95, 0, 'in']) + 0.02 * sin(t * 30) * a, 0], sq: k(t, [0.3, 0], [0.7, -0.12], [1, 0.05], [2.9, 0.04], [3, -0.16, 'out'], [3.4, 0]), fL: [0, 0, 0, -0.7 * on(t, 1, 2.8)], fR: [0, 0, 0, -0.7 * on(t, 1, 2.8)], brow: [a, 0], mouth: 0.5 * on(t, 1.1, 2.6), smile: 1.3, happy: +(t > 1.2 && t < 2.4), trunk: [0.5 * a, 0.2 * wave(u, 2), 0.2], rL: mix(RL, [-0.56, 0.62, 0.1], a), rR: mix(RR, [0.56, 0.62, 0.1], a), look: [0, 0.12], eye: blink(t, 3.4) }
    }],
    Snort: [4, (t, u) => {
      const h = k(t, [0.2, 0], [1.6, 1], [1.75, 0], [4, 0]), b = on(t, 1.7, 2.5, 0.06, 0.4)
      return { sq: 0.1 * h - 0.08 * b, head: [-0.14 * h + 0.2 * b, 0, 0], trunk: [0.4 + 0.9 * h - 0.7 * b, 0.05 * sin(t * 30) * h, 0.2 * h], brow: [0.2, 1.1 * Math.max(h, b)], smile: -0.4, eye: h > 0.6 ? 0.15 : blink(t, 3), ears: [-0.25 * h + 0.4 * b, -0.25 * h + 0.4 * b], look: [0.3 * on(t, 2.6, 3.7), 0.05], rL: [-0.4, 0.34, 0.2], rR: [0.4, 0.34, 0.2], p: Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => { const v = clamp((t - 1.7 - i * 0.04) / 0.9), d = i % 2 ? -1 : 1; return [`spore${i}`, [d * (0.06 + 0.13 * i * v), 0.7 - 0.12 * v + 0.05 * i * v, 0.75, v > 0 && v < 1 ? 2 * sin(PI * Math.sqrt(v)) : 0]] })) }
    }]
  }
}
export const states = {
  idle: ['Sit', 'Munch', 'EarFlap', 'Look', 'Yawn', 'Shower'], thinking: ['Ponder', 'Snort', 'Idea', 'Pace'],
  running_tool: ['NoseType', 'Paint', 'NoseBall', 'Sprint', 'Lift', 'Stir', 'Juggle', 'Frenzy'], waiting_subagent: ['Munch', 'Tap', 'Watch', 'Whistle', 'NoseBall'],
  needs_approval: ['Trumpet', 'NoseWave', 'Sign', 'Hop', 'Bell', 'Knock'], your_turn: ['Shower', 'Offer', 'Cheer', 'Tada', 'Dance'],
  failed: ['Stuck', 'Rain', 'Dizzy', 'Sulk', 'Faint'], unresponsive: ['Droop', 'Doze', 'Stare'], ended: ['MudBath', 'Sleep', 'Flop', 'Float'],
  planning: ['Paint', 'Blueprint', 'Checklist', 'Ponder', 'Idea'], typing: ['NoseType', 'Type', 'Frenzy', 'Groove'], hammering: ['Hammer', 'Saw', 'Bonk', 'Lift'],
  searching: ['Sniff', 'Magnify', 'Spyglass', 'Look'], completed: ['Trumpet', 'AllDone', 'Twirl', 'Tada', 'EarFlap'], stopped: ['MudBath', 'Sleep', 'Flop', 'Float']
}
