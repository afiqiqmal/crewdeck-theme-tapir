# Tapir

A Crew theme for [Crewdeck](https://github.com/syahmi-the-dev/Crewdeck): tapirs in place of the robots.

- **Main agents** are a Malayan tapir; its collar has the colour of the status.
- **Subagents** are striped tapir calves with a collar in the colour of the kind of subagent.
- 55 animations, 3 to 8 for each status. It does nearly everything with its nose: types, paints, keeps a ball in the air, trumpets
  when it needs you, showers itself, and gets stuck in a jam jar when something fails. It ends the day in a mud bath.
- Its own short sounds, for people who turn sounds on.

![The tapir and its calf in six statuses](preview.png)

## Install

In Crewdeck: the robot button in the top bar → Add another one, paste the address of this repository, Install. Then choose Tapir for
main agents, subagents, or both.

## Change it

```
npm install
npm run build
```

`source/character.mjs` has the two bodies, `source/own.mjs` the moves only this theme has and which status each move goes with,
`source/moves.mjs` the everyday moves, and `source/kit.mjs` the rig and the things they hold. `source/build.mjs` writes `captain.glb`,
`helper.glb`, `theme.json` and the sounds. Commit those: Crewdeck reads nothing else.

Check it from a copy of Crewdeck: `node scripts/crew-theme.mjs <this folder>`.

## Licence

MIT, see [LICENSE](LICENSE).
