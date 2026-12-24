# Embervale: The Lantern Road

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/endarfernandes/makefun-embervale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/endarfernandes/makefun-embervale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world game for the browser. You are **Wren**, a lantern-keeper's
apprentice. The Long Dusk is coming early, and the five beacon lanterns that guard
the vale of Embervale have all gone cold. Elder Maren charges you with relighting
them — from Lantern Market to Windmill Hill, Ember Point lighthouse, the Sunken
Temple and the Waterfall Gorge — before night takes the vale.

## How to play

Open `game/index.html` in a desktop browser (it works from `file://`, no network
needed), or run `node serve.ts` and visit <http://localhost:8080>.

Cross the vale however you like: **on foot** (roads, wheat fields, pine forest,
swimming the river and Mirror Lake) or by **sail-cart** (swift on roads, slower
cross-country, and it will not enter water). Route choice matters — the road is
longer but faster; the wilds are shorter but slower. Follow the teal route marker,
the compass, the minimap, or open the full map to plan. Gather the 22 ember shards
scattered across the vale for a better keeper's rating, and watch the day turn:
dawn, morning, midday, dusk and night each change the light, and every beacon you
relight throws a beam visible across the whole vale.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | Walk · drive and steer the sail-cart |
| Shift | Sprint (stamina) |
| E | Talk · climb into / out of the sail-cart · relight a beacon |
| Mouse click | Walk to a point |
| M or Tab | Full map with the suggested road route |
| H | Help |
| P or Esc | Pause |
| N | Sound on / off |
| R | Restart after completion |

## Features

- A continuous open world (~2600×1900 units): coast and sea, river and lake,
  pine forest, wheat fields, rocky hills, a market town with NPCs, and six named
  landmarks joined by roads and two bridges.
- A five-beacon quest chain with dialogue, quest card, compass, minimap, full
  map with route line, region-discovery banners and a completion rating.
- Foot travel with sprint stamina and swimming, plus a steerable sail-cart
  vehicle with road / off-road handling.
- A full day cycle with lantern glow, fireflies at dusk, drifting clouds, birds,
  animated waterfall, rotating windmill sails and a sweeping lighthouse beam.
- All art drawn in code on canvas 2D; all sound synthesised with WebAudio
  (wind, footsteps, cart rumble, plucked strings, beacon chimes). No external
  assets, fonts or network requests.

## Source layout

`game/src/` is split by job: `config` (constants and palette), `world`
(geography and painted terrain), `render` (the 2.5D scene), `player` (Wren and
the sail-cart), `quests` (the Lantern Road chain), `ui` (HUD and screens),
`audio` (synthesised sound), `input` (keyboard and mouse), `shots`
(screenshot scenes) and `main` (the game loop).

MIT licensed — see `LICENSE`.
