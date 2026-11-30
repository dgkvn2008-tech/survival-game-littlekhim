# Kindlewild

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dgkvn2008-tech/survival-game-littlekhim/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dgkvn2008-tech/survival-game-littlekhim/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

![Kindlewild at dusk: the camp's fire and palisade, gloomlings at the edge of the light](screenshots/1-dusk.jpg)

Gather by day. Keep the fire by night. Live to see the dawn.

Kindlewild is a top-down survival game for the desktop browser, played with keyboard and mouse. You wake on a
fog-bound island with nothing in your pack. By day you chop trees, break rocks, pick berries and cut reeds while
Thornback boars roam the grass. Craft a flint axe to work faster, a bone spear to fight back, palisade stakes to
hold the beasts off, torches to carry light, and a campfire. When night falls the Gloomlings rise: shadow
creatures that fear the light, circle your fire and dart in to bite. The fire burns wood, and burns it faster in
the rain, so every log is a choice between a wall tonight and light until dawn.

- A procedural island with beaches, meadows, forest and bare stone, a full day-night cycle and passing storms
- Health and hunger; eat berries, or roast meat by the fire for a real meal
- Eight-slot pack, crafting bench, placeable campfires and palisades
- Two kinds of threat with their own rules, and edge-of-screen arrows toward hunters you cannot see yet
- All art is drawn in code and all sound is synthesised; no network, no build step

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Left click | Gather or strike |
| Right click | Build the held campfire or palisade |
| C | Open the crafting bench (click a recipe) |
| Q | Eat |
| E | Feed the nearest fire a log |
| 1-8, wheel | Choose a pack slot |
| R | Wake again after a death |

## Run it

The game is static files under `game/`:

```sh
cd game
python -m http.server 8000
# open http://localhost:8000
```

`?seed=<n>` picks an island. `?shot=dusk|night|day|craft` stages the screenshot scenes by playing the real rules
forward with an autopilot (`game/src/shots.js`, `game/src/autopilot.js`).

To build the make.fun hand-in (`dossier.json`): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22.18+).

## Layout

`game/src/` holds one job per file: `world.js` (the step), `terrain.js`, `nodes.js`, `items.js`, `recipes.js`,
`builds.js`, `creatures.js`, `combat.js`, `player.js`, `daynight.js`, `weather.js`, `physics.js`, and the
renderers `render-terrain.js`, `render-sprites.js`, `render-light.js`, `render-weather.js`, `render-hud.js`.

MIT licensed. Built for [make.fun](https://make.fun/?ref=fmesv985).
