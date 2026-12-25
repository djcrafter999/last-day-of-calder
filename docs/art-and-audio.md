# The Last Day of Calder: art and audio

The engine takes art as PNG sheets, imported with
`npx flagstone art inspect|tileset|sprite`. Packs as bought go in
`art-source/` (git-ignored); every source and license is listed in
`CREDITS.md`; a repository with paid art stays private. Placeholder art
ships with the scaffold, so milestones M1-M4 never wait on art; M5 swaps
it out.

## Style

- **Look:** a soft, painterly river town in late September. Warm slate
  greys, moss greens, honey stone and river blue-green, with
  low-contrast outlines. The town should look lived-in and loved: flower
  boxes, washing lines, carts, mill dust. Nothing grim; the sadness comes
  from light and sound, not from ruin. The flood water is darker and
  greener than the river, with a pale foam edge.
- **Tile size and scale:** 32 x 32, integer zoom 2 by default.
  Characters one tile wide, about 1.5 tiles tall (drawn anchored at the
  base).
- **Character style:** small, readable people in period working
  clothes (aprons, waistcoats, shawls, caps). Each named townsperson
  needs one strong colour so players can find them across the square:
  Tamsin's red apron, Elias's brass spectacles and green coat, Wren's
  yellow scarf, Hal's flour-white shirt, Pryce's black coat and top
  hat, Ned's blue courier bag, Osric's oilskin, Maren's grey shawl,
  Ada's purple, the twins' matching brown caps, Pip's oversized jacket,
  Lettice's white collar, Gideon's red beard, Moll's green bodice,
  Sedge's patched hat. Wakers wear travel cloaks in muted colours, with
  a few palette swaps. The Drowned Clockmaker is Elias, blue-white and
  translucent, dripping.
- **UI feel:** a clockmaker's notebook. Cream paper panels with a thin
  brass border, serif type for dialogue and journal, a round brass
  clock face for the HUD with a red mark at the flood hour. The board
  panel looks like chalk on slate. Keep the dialogue window large and
  easy to read: this game is mostly reading.

## Sourcing plan

- **Acceptable licenses:** CC0 (preferred), CC-BY 3.0/4.0 and OGA-BY
  with credit, and paid packs whose license allows commercial games.
  CC-BY-SA only for art if the repository is fine with it and the
  credits say so. No non-commercial (NC) licenses, no "personal use"
  packs, no AI-generated art without a clear license.
- **Free first:** look on OpenGameArt and itch.io for 32 x 32 top-down
  town tilesets with interiors and rivers (CC0 or CC-BY), and for a
  32 x 32 character base with clothing layers that can be recoloured
  per townsperson.
- **Paid if needed:** a 32 x 32 top-down "village" or "medieval town"
  pack with interiors and water animation is usually low cost and fills
  most of the town; buy one with a commercial license if the free
  options don't match.
- **Commission only if needed:** the Tide Tower (exterior and the
  belfry interior with the bell) and the seven memorial stones are the
  two things most likely to need custom work.
- **Audio:** CC0 or CC-BY sound libraries (freesound.org with CC0 or
  CC-BY filters) for the bell, water and ambience; music from CC-BY
  composers or a commissioned short score (7 cues). The bell matters
  most: a real recorded church bell, long tail, slightly detuned.
- **When:** placeholder art and sounds from M1 to M4. M5 swaps
  everything.
- **Made (M5):** issue #55 chose free packs, but M5 draws every tile,
  sprite and icon in code with the flagstone-studio `pixel-art` skill
  (`art-scripts/`) and synthesizes every sound and music cue
  (`sound-scripts/`). No pack is used. How each script works is in
  [art-sources.md](art-sources.md); `CREDITS.md` lists every file.

## Asset list

| Asset | Kind (tileset / sprite / icon / effect) | Frames or tiles | Used by | Milestone | Placeholder ok until |
|-------|-----------------------------------------|-----------------|---------|-----------|----------------------|
| Town exterior | tileset | about 400 tiles: cobbles, grass, paths, slate roofs, stone and timber walls, windows, doors, market stalls, well, fences, flower boxes, carts | `calder` | M1 | M5 |
| Interiors | tileset | about 200 tiles: wood floors, rugs, tables, beds, bar, counters, shelves, workbench and clocks, mill machinery, pews, choir stalls | `calder` | M1 | M5 |
| River and water | tileset | river (animated, 4 frames), millrace, weir stone, spillway, bridge timber, ferry jetty; flood water (animated, 4 frames) with foam edge | `calder`, flood | M1 | M5 |
| Tide Tower | tileset | exterior (tall tiles), stairs, ringing chamber, belfry with the bell (a 2 x 2 object) | `calder` | M1 | M5 |
| Hill and mere | tileset | hill grass, gate, path, still lake (blocking), shore, bench | `calder`, `calder_mere` | M3, M4 | M5 |
| Wakers | sprite | 4 directions x 3 walk frames + idle, 4 palette swaps | players | M1 | M5 |
| Townsfolk (16) | sprite | 4 directions x 3 walk frames + idle each | townsfolk NPCs | M1-M3 | M5 |
| Crowd (2 kinds x 3 swaps) | sprite | 4 directions x 3 frames | crowd NPCs | M2 | M5 |
| Drowned Clockmaker | sprite | idle 4 frames (drifting), translucent | flood | M1 | M5 |
| Elias and Wren, morning after | sprite | sitting idle 2 frames each | `calder_mere` | M4 | M5 |
| Memorial stones (7) | sprite | 1 frame each, each carved with its sorrow's sign (wheel, letter, lamp, two hands, weir, bell, clock) | `calder_mere` | M4 | M5 |
| Wakers' Board | sprite | 1 frame, chalk slate on an easel | inn | M1 | M5 |
| Gear bench, belfry bell, lamp | sprite | 1 frame each (bell 2 frames: still, swinging) | workshop, belfry, window | M3 | M5 |
| HUD clock | icon | face, two hands, flood mark | HUD | M1 | M5 |
| Journal and board icons | icon | 12 small icons: memory heard, memory witnessed, sorrow (7 signs), plan, warned, title | journal, board | M1 | M5 |
| Moment mark glow | effect | a soft ring drawn by a placed light during a moment window | moments | M3 | M5 |

## Lighting, particles and weather

Lighting only (no particles or weather modules).

- **Day length:** 2,880,000 ms (48 real minutes a day; the loop uses
  06:00-20:30 of it). The clock is set back to 06:00 at each reset.
- **Palette** (ambient colours, blended between points):

  | Time | Colour | Feel |
  |------|--------|------|
  | 05:30 | deep blue-grey | before dawn (seen only at the reset fade) |
  | 06:00 | pale rose-gold | waking |
  | 08:00 | white | full day |
  | 16:00 | white with warmth | late afternoon |
  | 18:00 | amber | evening |
  | 19:00 | deep orange-red | dusk, the warning hour |
  | 20:00 | dusky violet | the flood |
  | 20:30 | dark blue, light enough to see people and water | the end of the flood |

- **Lights:** inn lamps and the workshop lamp are always on (they only
  show where it is dark); Maren's window lamp from 18:00 (and at the
  hill gate once S3 is mended); the tower lantern; the Drowned
  Clockmaker's cold blue light; four hill torches in the ending;
  moment marks glow softly during their windows.
- **Indoors:** interior areas use the outdoor clock (their windows let
  in the dusk); this keeps the deadline visible everywhere.
- **`calder_mere`:** fixed pale morning ambient.

## Audio

| Sound / music | Use | Map or event | Milestone |
|---------------|-----|--------------|-----------|
| `bell_toll` | The hour bell; Pip's 19:00 bell; the finale bell | Tower, town-wide | M1 (placeholder), M5 |
| `bell_clunk` | The jammed hour | Tower, positional | M1, M5 |
| `wake_chime` | The reset | Everyone | M1, M5 |
| `memory_chime` | A new memory | The player | M1, M5 |
| `warning_chime` | 19:00 | Everyone | M1, M5 |
| `flood_roar` | The weir breaks | Everyone | M1, M5 |
| `water_rise` | Each flood wave | Everyone | M1, M5 |
| `mended_sting` | A sorrow mended | Everyone | M1, M5 |
| `splash` | The letter in the river at noon | Old Bridge | M2, M5 |
| `river` | River and millrace ambience | Placed along the water | M5 |
| `mill_wheel` | The mill | Mill | M5 |
| `crowd_murmur` | Market hours | Square | M5 |
| `door` | Anyone goes through a door | Door tiles, positional | M5 |
| `page_turn` | Journal open | The player | M5 |
| `music_dawn` | 06:00-09:00: a lone piano, hopeful | `calder` | M5 |
| `music_morning` | 09:00-13:00: light strings and pipe | `calder` | M5 |
| `music_afternoon` | 13:00-17:00: warmer, slower | `calder` | M5 |
| `music_dusk` | 17:00-flood: the morning theme in a minor key, a ticking pulse | `calder` | M5 |
| `music_flood` | The flood: low drones, the bell's pitch | `calder` | M5 |
| `music_ending` | The ending scene: the dawn theme, full | Ending | M5 |
| `music_mere` | Calder Mere: quiet piano and water | `calder_mere` | M5 |

