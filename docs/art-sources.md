# The Last Day of Calder: art and audio sources

Every asset in [art-and-audio.md](art-and-audio.md) is made in code in
this repository (M5, issues #56-#62). Issue #55 had chosen free packs;
the art sites were out of reach of the build environment, and the game
moved to drawing with the flagstone-studio `pixel-art` skill, so the
packs were dropped (see `CREDITS.md`). The scripts are the source of the
art and sound: re-running them gives the same files byte for byte.

## Art: `art-scripts/` (pixelkit)

`art-scripts/lib/pixelkit.mjs` is copied from the flagstone-studio
plugin's `pixel-art` skill (the game builds without the plugin). Art is
drawn on a 16 px grid per tile and saved at scale 2, so one drawn pixel
is 2 x 2 screen pixels. Each script names its palette at the top.

| Script | Draws | Import |
|--------|-------|--------|
| `town.mjs` | `town` (12 tiles: grass, dirt, sand, floor, wall, still water, tree, door, stairs up and down, portal, slate roof) and `calder` (cobbles, flood water, planks, fence, field, river; then the river's and the flood's other animation frames). The tile order is the maps' order, so map scripts keep their tile numbers. | `npx flagstone art tileset data/art-out/town.png --name town --blocking 5,11 --opaque 4,6 --force` and `npx flagstone art tileset data/art-out/calder.png --name calder --blocking 3,5 --animate '5,6,7,8@450;1,9,10,11@300' --force`, then put back by hand: town 5 `tags: ["water"]`, town 6 `tall`, town 7 `tags: ["door"]`, calder 1 `moveCost: 3` and `tags: ["water", "flood"]`, calder 5 `tags: ["water"]`. |
| `buildings.mjs` | `buildings`: roofs in three tints (far edge, north slope, ridge, south slope and eave, each with its two gable ends, and a patched slope, skylight and chimney), stone and timber walls with windows, flower boxes and doors, and the Tide Tower's top with its tide dial. | `node art-scripts/import-tiles.mjs buildings` (see below) |
| `outdoors.mjs` | `outdoors`: worn edges for cobbles and dirt, the river bank, bridge rails and the landing, the weir's stone and white water, the mill wheel (4 frames), oaks, pines and bushes in autumn colours, fences, market stalls, the well, laundry, carts, sacks, lamp posts, graves, boats and the rest of the street. | `node art-scripts/import-tiles.mjs outdoors` |
| `interior.mjs` | `interior`: flagstones, rugs, beds, and the furniture of every room: bar, shelves, tables, fires (2 frames), the workshop's clocks, the post's pigeonholes, desks, the mill's stones and gears, pews, altar, organ and choir stalls, the tower's ropes and arches. | `node art-scripts/import-tiles.mjs interior` |
| `people.mjs` | One 16 x 24 body dressed per person (`PEOPLE`: skin, hair style, top, legs or skirt, hat, apron, beard, cape...), four rows (south, west, east, north) of three frames; the crowds' other colours are `crowd_market_b`, `_c`, `crowd_lowtown_b` and `_c`, handed out by `scripts/crowd.ts`; the Drowned Clockmaker is Elias recoloured; Elias and Wren sitting are one row of two frames. | For each walker: `npx flagstone art sprite data/art-out/people/<name>.png --name <name> --frame 32x48 --force --anims 'idle=0;walk=1,0,2,0@140;idle_south=0;walk_south=1,0,2,0@140;idle_west=3;walk_west=4,3,5,3@140;idle_east=6;walk_east=7,6,8,6@140;idle_north=9;walk_north=10,9,11,9@140'`. Sitting: `--anims 'idle=0,1@1400;walk=0'`. |
| `objects.mjs` | `objects` (64 x 64 frames: board, bench, bell, bell swung, lamp, cart, a plain stone, the seven carved stones and Biscuit asleep) and `modules/loop/icons.ts` from `signs.mjs`. | `npx flagstone art sprite data/art-out/objects.png --name objects --frame 64x64 --force --anims 'idle=0;walk=0;board=0;bench=1;bell=2;bell_swing=2,3@700;lamp=4;cart=5;stone=6;stone_wheel=7;stone_letter=8;stone_lamp=9;stone_hands=10;stone_weir=11;stone_bell=12;stone_clock=13;cat=14,15@1100'` |
| `signs.mjs` | The 14 signs as 11 x 11 art rows: the seven sorrows' (wheel, letter, lamp, hands, weir, bell, clock) and heard, witnessed, plan, warned, title, journal, board. | Used by `objects.mjs`. |

Run each with `node art-scripts/<script>.mjs` from the game folder; they
write to `data/art-out/` (git ignores `data/`). Look at the PNG (or `npx
flagstone art inspect`) before importing.

Tilesets drawn with `lib/named-sheet.mjs` name their tiles. The script
writes `map-scripts/tiles/<sheet>.ts` (name to index) for the map scripts,
and `node art-scripts/import-tiles.mjs <sheet>` runs `npx flagstone art
tileset` with the blocking, opaque and animated tiles and adds the tags,
so nothing is put back by hand. A new tile goes at the end of its sheet,
or the map is built again (`map-scripts/calder.ts`). The colours all the
tile scripts share are in `lib/palette.mjs`.

## Sound and music: `sound-scripts/`

`sound-scripts/lib/synth.mjs` is a small deterministic synthesizer
(additive partials, filtered seeded noise, a Schroeder reverb, seamless
loops). `sh sound-scripts/build.sh` renders and encodes everything to
`content/sounds/<id>.ogg` (ffmpeg with libvorbis); the JSON beside each
file (volume, range, channel) is kept by hand.

| Script | Makes |
|--------|-------|
| `sounds.mjs` | The Tide Bell (`bell_toll`: a church bell's hum, prime, minor-third tierce, quint and nominal partials, slightly detuned so they beat, tuned to a flat E3; `bell_clunk`: the same, choked), the chimes and sting, the flood (`flood_roar`, `water_rise`, `splash`), the ambient loops (`river`, `mill_wheel`, `crowd_murmur`), `door` and `page_turn`. |
| `music.mjs` | Seven cues from one theme, a lullaby in 3/4 in D: dawn (lone piano), morning (plucked strings and a pipe), afternoon (in G, strings under piano), dusk (the theme in D minor over a clockwork tick), flood (drones on the bell's pitch, a slow bell, rumbling water), ending (the theme in full, played once), mere (a quiet piano over water). |

## If real packs come back

Swap a script's output for an imported pack only with a license that
allows a public repository: CC0, CC-BY or OGA-BY (CC-BY-SA for tile art
only). Add the pack's authors and license to `CREDITS.md`.
