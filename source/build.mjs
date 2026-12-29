// Writes captain.glb, helper.glb, theme.json and the sounds:  npm install && npm run build
import { resolve } from 'node:path'
import character from './character.mjs'
import { build } from './kit.mjs'
import moves from './moves.mjs'

await build(character, moves, resolve(import.meta.dirname, '..'))
