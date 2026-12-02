# EMBERLINE: keep the forge alive through 12 waves — 5 ember kinds, 5 lanterns, 2 ash bosses, 1 twist: STOKE

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sura19/arcade-game-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sura19/arcade-game-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun. Static files, no network, keyboard + mouse, desktop browser.

## The game

You are the Kindler, keeper of the last forge. Embers rain from the sky — catch them in your brass crucible. Wet ash falls with them — never catch the ash: each one puts out a lantern, and you have five. From wave 2, spiked **CINDER BOMBS** zigzag down too: catch one and a lantern bursts — and **STOKE cannot burn them**, so a bomb in the air still has to be dodged. Every bomb you let hit the ground is counted as a dodge.

**The twist — STOKE:** press **Space** to burn every ash on screen at once. It costs one caught ember and adds **+25 HEAT**. At **100 HEAT** the forge overheats and a lantern bursts. Stoke also hurts the boss: 5 damage a stoke.

**Risk pays:** catch an ember below the glowing **DANGER LINE** for **double points**. Consecutive catches build a **chain up to x8**; one miss or one ash resets it.

**12 waves, 2 ash bosses:** waves get faster, ash gets thicker, and the wind pushes embers sideways. Waves 4, 8 and 12 bring the **ASH GIANT** (wave 12: the **ASH TYRANT**) — it rains ash in bursts and only falls to stokes. Clear wave 12 to become **FORGE MASTER**.

## Controls

| Key | Action |
| --- | --- |
| ← → or A / D | Move the Kindler |
| Mouse | Steer the Kindler |
| Space | **STOKE** — burn all ash (+25 HEAT) |
| P | Pause |
| M | Mute |
| R | Instant restart |
| Enter / click | Start, restart |

## HUD (everything the judge needs, on one screen)

Score on top, 5 lanterns (lives) top-left, wave number and credits top-right, chain meter, wave progress / boss HP bar, HEAT gauge and STOKE stock, ember-kind counts (coal / spark / gold / ash burned / bombs dodged), wind indicator, and the DANGER LINE — plus the twist and the goal written on screen.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `world.js` (rules, waves, boss, scoring), `render.js` (canvas + HUD + screens), `audio.js` (synth sounds, no files), `shots.js` (deterministic screenshot scenes), `main.js` (loop + bootstrap).
- `screenshots/` — 4 real renders of the game's own code: cover (wave 6 play, full HUD), title, wave-8 boss peak, game over with final score.
- `shots.json` — the scene for each screenshot (`?shot=…&seed=…`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `LICENSE` — MIT.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome, e.g. `python3 -m http.server` inside `game/` and open http://localhost:8000.

## License

MIT — see `LICENSE`.
