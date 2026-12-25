# Credits

Every piece of art, sound and music in `content/`, where it came from and
its license. Add a line whenever you import something.

Since M5 all of it is original and made in code in this repository: the
art with `pixelkit` (the `pixel-art` skill of the flagstone-studio
plugin), the sound and music with a small synthesizer. Nothing comes from
an art or sound pack, so nothing here needs a third-party credit or
license. It is the game's own work, under the same terms as the rest of
this repository. How each script works is in
[docs/art-sources.md](docs/art-sources.md).

## Art

| What | Files in `content/` | Source | License |
|------|---------------------|--------|---------|
| Town and water tiles | `tilesets/town.png`, `tilesets/calder.png` | Original, drawn by `art-scripts/town.mjs` in this repository | the game's own |
| Buildings: roofs, walls, windows, doors, the Tide Tower | `tilesets/buildings.png` | Original, drawn by `art-scripts/buildings.mjs` in this repository | the game's own |
| Streets, river, trees, the market, yards | `tilesets/outdoors.png` | Original, drawn by `art-scripts/outdoors.mjs` in this repository | the game's own |
| Rooms: floors, rugs, beds and furniture | `tilesets/interior.png` | Original, drawn by `art-scripts/interior.mjs` in this repository | the game's own |
| People: the wakers, 16 townsfolk, two crowds in three colours each, the Drowned Clockmaker, Elias and Wren sitting | `sprites/<name>.png` | Original, drawn by `art-scripts/people.mjs` in this repository | the game's own |
| Objects: the board, benches, Tide Bell, lamp, cart, seven memorial stones, Biscuit the cat | `sprites/objects.png` | Original, drawn by `art-scripts/objects.mjs` in this repository | the game's own |
| Signs and panel icons | `modules/loop/icons.ts` (and carved on the stones) | Original, drawn as art rows in `art-scripts/signs.mjs` in this repository | the game's own |
| `pixelkit` (the drawing toolkit, not art) | `art-scripts/lib/pixelkit.mjs` | Copied from the flagstone-studio plugin's `pixel-art` skill (djcrafter999/flagstone-studio) | that repository's terms |

## Sound and music

| What | Files in `content/` | Source | License |
|------|---------------------|--------|---------|
| Effects: `bell_toll`, `bell_clunk`, `wake_chime`, `memory_chime`, `warning_chime`, `mended_sting`, `flood_roar`, `water_rise`, `splash`, `door`, `page_turn` | `sounds/<id>.ogg` | Original, synthesized by `sound-scripts/sounds.mjs` in this repository | the game's own |
| Ambience: `river`, `mill_wheel`, `crowd_murmur` | `sounds/<id>.ogg` | Original, synthesized by `sound-scripts/sounds.mjs` | the game's own |
| Music: `music_dawn`, `music_morning`, `music_afternoon`, `music_dusk`, `music_flood`, `music_ending`, `music_mere` | `sounds/<id>.ogg` | Original, composed and synthesized by `sound-scripts/music.mjs` | the game's own |

## Packs considered and not used

Issue #55 chose free packs (Slates, the LPC tile sets and character
generator, game-icons.net, Kenney's UI and audio packs, Freesound
recordings and OpenGameArt music). M5 drew and synthesized everything in
code instead, so none of them is in the game and none needs a credit. If
one is ever imported, add it above with its authors and license, and keep
CC-BY-SA to tile art only (docs/art-sources.md).

## Licenses in use

No art, sound or music here comes from anyone else. No paid pack is in
this public repository. A pack you paid for usually lets you ship it in a
game but not share its files: if this repository ever holds such art,
make it private first.
