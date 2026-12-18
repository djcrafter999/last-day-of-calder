# The Last Day of Calder: art and audio sources

Which pack fills which line of the asset list in
[art-and-audio.md](art-and-audio.md), and why. Chosen for issue #55; the
import issues (#56-#62) bring the files into `content/` and move each
line of `CREDITS.md` from "chosen" to "imported".

## License decisions

- The repository is public, so **no paid packs**: their licenses allow
  shipping in a game but not publishing the files.
- **CC0 first, then CC-BY / OGA-BY** (credit in `CREDITS.md` and on the
  in-game credits screen).
- **CC-BY-SA 3.0 is accepted for tile art only**, because the free
  32 x 32 top-down interiors and town props (the LPC sets) exist under
  no other license. It applies to those image files and anything drawn
  from them, not to the game code. Every CC-BY-SA file is marked in
  `CREDITS.md`, and our edits of those files stay CC-BY-SA. Characters,
  icons, UI and audio use no share-alike license.
- No NC, "personal use", or unclear-license art, and no art whose page
  gives no license (for example Bleed's watermill, which says only
  "credit appreciated").

## Art

| Asset (art-and-audio.md) | Source | License | Notes |
|--------------------------|--------|---------|-------|
| Town exterior | **Slates** by Ivan Voirol (main), with **[LPC] City outside** (Reemax et al.) for the market booth, well, sun clock and statues | CC-BY 4.0; LPC: CC-BY-SA 3.0 / GPL 3.0 (its page defers to `credits.txt`; confirm on download) | Slates is 32 x 32 and modular: roofs, brick and timber walls, windows, awnings, fences, stairs, pontoons. Its colours are vivid; we tint it toward the slate, moss and honey palette on import (CC-BY allows edits). |
| Interiors | **[LPC] House interior and decorations** and **[LPC] City inside** (Reemax, Sharm, HughSpectrum et al.) | City inside: CC-BY-SA 3.0 / GPL 3.0 / GPL 2.0; House interior: expected the same, confirm on download | Floors, rugs, tables, beds, bar, shelves, cupboards, doors. Pews, choir stalls, clock workbench and mill machinery are not in any free set: assemble them from these parts in #58. |
| River and water | **Slates** water and **[LPC] Sawmill** by bluecarrot16, Sharm, Ivan Voirol, Sander Franken | CC-BY 4.0 (both) | Animated water, pontoons and bridge timber from Slates; the sawmill's animated water wheel is the mill. Flood water: a darker, greener recolour of the Slates water with a pale foam edge drawn by us. |
| Tide Tower | Built from **Slates** brick and columns and the LPC city walls and roofs; the bell is ours | as its parts | The 2 x 2 bell (still and swinging) is drawn for the game (#58). |
| Hill and mere | **Slates** grass, slopes, stairs, water; fence and gate from Slates; bench from LPC city outside | CC-BY 4.0; LPC: CC-BY-SA 3.0 | |
| Wakers, townsfolk (16), crowd, Elias and Wren sitting (imported: `tools/make-characters.py`) | **Universal LPC Spritesheet Character Generator** (LiberatedPixelCup on GitHub) | per layer: OGA-BY 3.0, CC-BY 3.0+ or CC0 only | Use only layers with an OGA-BY, CC-BY or CC0 option: 11,885 of its 13,915 layers have one (its `CREDITS.csv`, checked 2026-12-18), so no share-alike is needed. Export the generator's credits file with each sheet and copy every author into `CREDITS.md`. Frames are 64 x 64 with the body about 32 wide and 48 tall, anchored at the base: the 1 x 1.5 tile size we want. It has walk (9 frames per direction, we use 3) and sit animations; each townsperson's colour is a layer colour choice. |
| Drowned Clockmaker | Elias's sheet, recoloured blue-white and drawn translucent | as Elias's layers | Done in #57. |
| Memorial stones (7) | A gravestone from the LPC terrains (CC-BY-SA 3.0) carved with the sign icon from **game-icons.net** | CC-BY-SA 3.0 + CC-BY 3.0 | One stone, seven signs (wheel, letter, lamp, two hands, weir, bell, clock). |
| Wakers' Board, gear bench, lamp | LPC interior props and our own chalk slate drawing | CC-BY-SA 3.0 | #58. |
| HUD clock, journal and board icons | **game-icons.net** (various authors), redrawn as brass and ink | CC-BY 3.0 | Credit each icon's author. |
| UI panels | **Kenney UI Pack: Adventure** and **UI Pack: RPG Expansion**, recoloured cream and brass | CC0 | #62. |
| Moment mark glow | Drawn by us (a soft ring) | ours | |

## Audio

| Sound (art-and-audio.md) | Source | License |
|--------------------------|--------|---------|
| `bell_toll`, `bell_clunk` | Freesound 846302, "Altenthann: Isolated Bavarian Church Bell at Distance" by TSP-Talk (25 s, long tail). `bell_clunk`: its strike, cut short and damped. Second choice for a lower bell: Freesound 329682, "church-bell 7am 200m" by klankbeeld (CC-BY 4.0). | CC0 |
| `wake_chime`, `memory_chime`, `warning_chime`, `mended_sting` | Kenney **Interface Sounds** (100 files), pitched and layered with the bell | CC0 |
| `page_turn`, `door` | Kenney **RPG Audio** (book flips, doors, footsteps) | CC0 |
| `river`, `splash`, `water_rise` | Freesound 579427, "rocky-stream calm" by klankbeeld (4:41); `splash` and `water_rise` cut and layered from it and the weir | CC-BY 4.0 |
| `flood_roar` | Freesound 48503, "Weir.wav" by inchadney (a weir on the Leine at high water, 4:01) | CC-BY 4.0 |
| `mill_wheel` | Freesound 342828, "Water mill - mill wheel from through the window" by borralbi (Albrecht Ihlenburg), Golspie Mill (2:03) | CC-BY 4.0 |
| `crowd_murmur` | Freesound 387439, "green market NL" by klankbeeld (1:49) | CC-BY 4.0 |
| Music (7 cues) | **Alexandr Zhelanov** on OpenGameArt (piano and small-ensemble pieces, e.g. "Without") for dawn, morning, afternoon, ending and mere; **"Melancholy piano BGM"** by syncopika for dusk; a low drone made from the bell recording for the flood. CC0 fallback: "Emotional piano" by Centurion_of_war. | CC-BY 3.0 (CC0 fallback) |

Freesound's CC-BY 4.0 recordings ask for the credit "Author, Freesound.org"
with a link; klankbeeld asks that the raw files not be resold as stock,
which a game does not do.

## Gaps and risks

- **Music cohesion.** The plan wants the dusk cue to be the morning theme
  in a minor key. Tracks from different free composers cannot do that;
  picking one composer (Zhelanov) for most cues keeps the sound
  consistent. A commissioned score stays possible later and would
  replace only the music lines.
- **Style match.** Slates is brighter and higher-contrast than LPC. Both
  are 32 x 32 top-down, and the LPC sawmill already mixes them. The
  import issues apply one shared palette pass so they sit together.
- **Freesound access.** Downloads need a free Freesound account; the
  pack pages are linked in `CREDITS.md`.
- **Licenses to re-check on download.** LPC pages keep the authoritative
  credits in each zip (`credits.txt`); copy those authors in full when
  importing.
