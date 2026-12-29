import { ball, box, join3, lathe, mat, pill, ring, rod } from './kit.mjs'
import { moves, states, once, things } from './own.mjs'
const PI = Math.PI
export default {
  name: 'Tapir', description: 'A Malayan tapir who does everything with its nose, with striped calves as subagents.', moves, states, once, things,
  view: { zoom: 0.97, x: 0, y: -0.03 }, sounds: { ask: [[392, 0, 587], [392, 0.26, 659]], done: [[392, 0], [494, 0.1], [587, 0.2], [784, 0.32, 880]], 'oh-no': [[330, 0, 262], [262, 0.24, 165]] }, tone: 0.6,
  measures: {
    headY: 0.74, headZ: 0.02, top: 1.52, faceInHead: true, keepHead: true, front: 0.38, face: { at: [0, 0.24, 0], eye: [0.185, 0.11, 0.285, 0.092], eyeTurn: 0.45, white: true, pupil: 0.68, smile: [0, -0.165, 0.345], smileLean: 0.3, mouth: [0, -0.19, 0.31], cheek: [0.27, -0.06, 0.24, 0.75], line: '#fff8ea', browUp: 1.75 },
    shoulder: [0.27, 0.6, 0.08], rest: [0.42, 0.3, 0.14], arm: 0.32, hand: 0.1, limb: 0.07, limbColor: '#565c6b', handColor: '#6b7282', foot: [0.17, 0.08, 0.06, 0.15, 0.1, 0.2], footColor: '#565c6b'
  },
  helperMeasures: { limbColor: '#8f6246', handColor: '#a87a5a', footColor: '#8f6246' },
  shape({ o, put, chain, helper, status, type }) {
    const dark = mat('Dark', helper ? '#8f6246' : '#565c6b'), pale = mat('Pale', helper ? '#f7e3bf' : '#f7f3ea'), spot = mat('NoOutline Spot', '#f7e3bf')
    put('Torso', o.Body, lathe([[0, 0.09], [0.2, 0.1], [0.31, 0.17], [0.365, 0.3], [0.36, 0.44], [0.31, 0.58], [0.25, 0.7], [0.2, 0.78], [0, 0.8]]), helper ? dark : pale)
    if (helper) put('Stripes', o.Body, join3([[-0.2, 0.42, 0.285, -0.6], [0.0, 0.46, 0.34, 0], [0.2, 0.42, 0.285, 0.6], [-0.12, 0.25, 0.34, -0.35], [0.12, 0.25, 0.34, 0.35], [-0.29, 0.26, 0.21, -0.95], [0.29, 0.26, 0.21, 0.95]].map(([x, y, z, a]) => [ball(1, 12, 8), [x, y, z], [0, a, 0], [0.032, 0.075, 0.03]])), spot)
    else put('Shoulders', o.Body, lathe([[0.335, 0.54], [0.342, 0.55], [0.315, 0.62], [0.262, 0.71], [0.2, 0.79], [0, 0.8]]), dark)
    put('Tail', o.Body, ball(1), dark, [0, 0.28, -0.37], [0.5, 0, 0], [0.05, 0.09, 0.05])
    put('Skull', o.Head, ball(1, 28, 20), dark, [0, 0.26, 0], [0, 0, 0], [0.4, 0.345, 0.35])
    if (helper) put('Dots', o.Head, join3([[-0.1, 0.565, 0.14], [0.1, 0.565, 0.14], [0, 0.59, 0.02], [-0.2, 0.52, 0.03], [0.2, 0.52, 0.03]].map(p => [ball(1, 10, 8), p, [0, 0, 0], [0.036, 0.03, 0.05]])), spot)
    for (const [s, d] of [['L', -1], ['R', 1]]) {
      put(`Ear${s}`, o.Head, null, null, [d * 0.27, 0.47, -0.02], [0, 0, -d * 0.45])
      put(`EarShape${s}`, o[`Ear${s}`], ball(1, 16, 12), dark, [0, 0.1, 0], [0, 0, 0], [0.1, 0.15, 0.055])
      put(`EarTip${s}`, o[`Ear${s}`], ball(1, 14, 10), pale, [0, 0.185, 0.006], [0, 0, 0], [0.062, 0.062, 0.052])
      put(`EarIn${s}`, o[`Ear${s}`], ball(1, 12, 8), mat('NoOutline Pink', '#f3a5a5'), [0, 0.09, 0.043], [0, 0, 0], [0.05, 0.08, 0.02])
    }
    chain('Trunk', o.Head, [[0, 0.24, 0.22], [0, 0.235, 0.4], [0, 0.18, 0.54], [0, 0.09, 0.61], [0, 0.03, 0.625]], s => 0.14 - 0.05 * s, 4, dark, [[0.98, ball(1, 14, 10), [0, 0.018, 0.63], [0, 0, 0], [0.1, 0.05, 0.085]]])
    // Its end is pink inside, so that you see it when it points at you.
    put('Snout', o.Trunk3, ball(1, 14, 10), mat('NoOutline Snout', '#f3a5a5'), [0, -0.095, 0.03], [0.5, 0, 0], [0.07, 0.03, 0.055])
    put('Scarf', o.Body, join3([[ring(0.255, 0.058), [0, 0.725, 0.01], [PI / 2, 0, 0]], [rod(0.17, 0.24, 0.02, 3), [0, 0.6, 0.27], [PI - 0.42, 0, 0], [1, 1, 0.35]]]), helper ? type : status)
    if (helper) put('Bell', o.Body, ball(0.05), status, [0, 0.655, 0.335])
    return {
      lid: dark,
      // trunk: [up, side, curl]; the nose is never quite still
      chains: [{ name: 'Trunk', pose: (p) => { const [up, side, curl] = p.trunk ?? [0.1, 0.16 + 0.1 * Math.sin(p.u * PI * 2), 0]; return [0, 1, 2, 3].map(i => [-(up * 0.36 + curl * i * 0.3) + 0.03 * Math.sin(p.u * PI * 4 + i), side * 0.34 + 0.03 * Math.sin(p.u * PI * 2 + i), -side * 0.5 * Math.max(0, Math.min(1, up - 0.6))]) } }],
      springs: [{ chain: 'Trunk', on: 'head', tip: [0, 0.03, 0.62], dir: [0, -0.4, 0.8], gain: 0.7, most: 0.35, calm: 9 }],
      extra: (p, add, s, i) => { const a = s[0].away[i], e = p.ears ?? [0, 0]; for (const [n, d, k] of [['L', -1, e[0]], ['R', 1, e[1]]]) { const z = -d * (0.45 + k) + a.x * 1.2, q = Math.sin(z / 2); add(`Ear${n}.quaternion`, [0, 0, q, Math.cos(z / 2)]) } }
    }
  }
}
