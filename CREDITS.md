# Credits

Every piece of art, sound and music in `content/`, where it came from and
its license. Add a line whenever you import something. Why each source
was picked, and which asset it fills, is in
[docs/art-sources.md](docs/art-sources.md).

## Imported

| What | Files in `content/` | Source | License |
|------|---------------------|--------|---------|
| Placeholder tiles | `tilesets/placeholder-tileset.png`, `tilesets/calder-placeholder.png` | Flagstone template; our placeholder script | MIT |
| Objects: board, benches, the Tide Bell (still and swinging), lamp, cart, memorial stones | `sprites/objects.png` | Drawn for the game by `tools/make-objects.py`; the stones' signs are the icons below | ours (CC-BY 3.0 for the carved signs) |
| Icons: the seven signs, journal and board icons | `modules/loop/icons.ts` (path data), the signs in `sprites/objects.png` | [game-icons.net](https://game-icons.net) via [game-icons/icons](https://github.com/game-icons/icons): water-mill and easel by Caro Asercion; envelope, eyeball and laurel-crown by Lorc; old-lantern, shaking-hands, dam, watch, human-ear, scroll-quill, megaphone and notebook by Delapouite. The bell icon is ours | CC-BY 3.0 |
| Characters (20 sheets) | `sprites/<name>.png` for the wakers and every NPC | Universal LPC Spritesheet Character Generator layers, see below | OGA-BY 3.0, CC-BY 3.0, CC0 (per layer) |

### Characters: layers from the Universal LPC Spritesheet Character Generator

`sprites/character.png` (the wakers), the 16 townsfolk, `crowd_market`,
`crowd_lowtown`, `drowned_clockmaker` (Elias recoloured), `elias_mere` and
`wren_mere` are built by `tools/make-characters.py` from layers of the
[Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
(recoloured with its palettes). Each layer is used under the license named
below, one of the options its authors offer; the script refuses a layer
with no CC0, OGA-BY or CC-BY option. Our edits (recolours, the
Clockmaker) are under the same license as the layer.

All authors: Ahmad3366, Benjamin K. Smith (BenCreating), bluecarrot16, Durrani, Eliza Wyatt (ElizaWy), ElizaWy, Evert, JaidynReiman, Joe White, Johannes Sjölund (wulax), kheftel, Lanea Zimmerman (Sharm), Mandi Paugh, Manuel Riecke (MrBeast), Marcel van de Steeg (MadMarcel), Matthew Krohn (makrohn), MuffinElZangano, Nila122, Pierre Vigier (pvigier), Stephen Challener (Redshrike), thecilekli, TheraHedwig.

| Layer | Authors | License used |
|-------|---------|--------------|
| `beards/beard/medium` | ElizaWy | OGA-BY 3.0 |
| `beards/beard/winter` | bluecarrot16 | CC0 |
| `body/bodies/child` | bluecarrot16, Benjamin K. Smith (BenCreating), ElizaWy, MuffinElZangano, Durrani, Nila122, kheftel, Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `body/bodies/female` | Benjamin K. Smith (BenCreating), bluecarrot16, TheraHedwig, Evert, MuffinElZangano, Durrani, Pierre Vigier (pvigier), ElizaWy, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `body/bodies/male` | bluecarrot16, JaidynReiman, Benjamin K. Smith (BenCreating), Evert, Eliza Wyatt (ElizaWy), TheraHedwig, MuffinElZangano, Durrani, Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `body/bodies/teen` | bluecarrot16, Evert, TheraHedwig, Benjamin K. Smith (BenCreating), MuffinElZangano, Durrani, Pierre Vigier (pvigier), Eliza Wyatt (ElizaWy), Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `cape/solid/bg` | Nila122, JaidynReiman | OGA-BY 3.0 |
| `cape/solid/fg` | bluecarrot16, JaidynReiman | OGA-BY 3.0 |
| `dress/bodice` | bluecarrot16, Matthew Krohn (makrohn), Lanea Zimmerman (Sharm) | OGA-BY 3.0 |
| `facial/glasses/halfmoon` | ElizaWy | OGA-BY 3.0 |
| `feet/boots/basic` | JaidynReiman, bluecarrot16, Nila122 | OGA-BY 3.0 |
| `feet/shoes` | JaidynReiman, bluecarrot16, Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `hair/balding` | ElizaWy | OGA-BY 3.0 |
| `hair/bangs_bun` | ElizaWy, bluecarrot16 | CC0 |
| `hair/bob` | ElizaWy, bluecarrot16 | CC0 |
| `hair/buzzcut` | ElizaWy | OGA-BY 3.0 |
| `hair/cowlick` | ElizaWy, bluecarrot16 | CC0 |
| `hair/curly_long` | ElizaWy | OGA-BY 3.0 |
| `hair/curtains` | Mandi Paugh, bluecarrot16 | CC-BY 3.0 |
| `hair/halfmessy` | Nila122, bluecarrot16 | OGA-BY 3.0 |
| `hair/high_ponytail` | JaidynReiman, ElizaWy, bluecarrot16 | OGA-BY 3.0 |
| `hair/long_messy` | Mandi Paugh, bluecarrot16 | CC-BY 3.0 |
| `hair/long_straight` | JaidynReiman, thecilekli, bluecarrot16 | CC0 |
| `hair/parted3` | ElizaWy | OGA-BY 3.0 |
| `hair/plain` | JaidynReiman, Manuel Riecke (MrBeast), Joe White | OGA-BY 3.0 |
| `hair/wavy` | JaidynReiman, Nila122 | OGA-BY 3.0 |
| `hair/wavy/child` | Nila122 | OGA-BY 3.0 |
| `hat/cloth/hood` | Johannes Sjölund (wulax), JaidynReiman | OGA-BY 3.0 |
| `hat/pirate/bicorne/athwart` | bluecarrot16 | OGA-BY 3.0 |
| `hat/pirate/kerchief` | bluecarrot16, JaidynReiman, Nila122 | OGA-BY 3.0 |
| `hat/pirate/tricorne` | bluecarrot16 | OGA-BY 3.0 |
| `head/heads/human/child` | Stephen Challener (Redshrike), kheftel, bluecarrot16 | OGA-BY 3.0 |
| `head/heads/human/female` | bluecarrot16, Benjamin K. Smith (BenCreating), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `head/heads/human/female_elderly` | Benjamin K. Smith (BenCreating), Eliza Wyatt (ElizaWy), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `head/heads/human/male` | bluecarrot16, Benjamin K. Smith (BenCreating), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `head/heads/human/male_elderly` | Benjamin K. Smith (BenCreating), Eliza Wyatt (ElizaWy), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `head/heads/human/male_gaunt` | Stephen Challener (Redshrike), bluecarrot16 | OGA-BY 3.0 |
| `head/heads/human/male_small` | ElizaWy, Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `legs/pants/child` | Nila122 | OGA-BY 3.0 |
| `legs/pants/male` | bluecarrot16, JaidynReiman, ElizaWy, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `legs/pants/thin` | bluecarrot16, JaidynReiman, ElizaWy, Joe White, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| `legs/skirts/belle` | bluecarrot16, Matthew Krohn (makrohn), Lanea Zimmerman (Sharm) | OGA-BY 3.0 |
| `legs/skirts/child` | Nila122 | OGA-BY 3.0 |
| `legs/skirts/plain` | bluecarrot16, Pierre Vigier (pvigier), Johannes Sjölund (wulax), Ahmad3366, JaidynReiman | OGA-BY 3.0 |
| `neck/capeclip` | bluecarrot16, JaidynReiman | OGA-BY 3.0 |
| `neck/cravat` | bluecarrot16 | OGA-BY 3.0 |
| `neck/jabot` | bluecarrot16 | OGA-BY 3.0 |
| `torso/aprons/apron` | Nila122 | OGA-BY 3.0 |
| `torso/aprons/apron_full` | ElizaWy, bluecarrot16 | OGA-BY 3.0 |
| `torso/aprons/apron_half` | ElizaWy, bluecarrot16 | OGA-BY 3.0 |
| `torso/aprons/suspenders` | ElizaWy, JaidynReiman | OGA-BY 3.0 |
| `torso/clothes/blouse_longsleeve` | bluecarrot16, ElizaWy, Lanea Zimmerman (Sharm) | OGA-BY 3.0 |
| `torso/clothes/longsleeve/longsleeve2` | ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `torso/clothes/longsleeve/longsleeve2_buttoned` | ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `torso/clothes/longsleeve/longsleeve2_cardigan` | ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `torso/clothes/longsleeve/longsleeve2_scoop` | ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `torso/clothes/shirt/child` | Nila122 | OGA-BY 3.0 |
| `torso/clothes/tunic` | bluecarrot16, JaidynReiman, Matthew Krohn (makrohn), Marcel van de Steeg (MadMarcel), Stephen Challener (Redshrike), Johannes Sjölund (wulax) | OGA-BY 3.0 |
| `torso/waist/sash` | bluecarrot16, Nila122 | OGA-BY 3.0 |

## Chosen, not yet imported

Move a line up to "Imported", with its files, when it lands in
`content/`. Copy the full author list from each pack's own credits file
(`credits.txt`, or the character generator's credits export) when you do.

### Art

| Pack | Author(s) | Link | License |
|------|-----------|------|---------|
| Slates (32 x 32 orthogonal tileset) | Ivan Voirol | https://opengameart.org/node/98249 | CC-BY 4.0 |
| [LPC] Sawmill | bluecarrot16, Lanea Zimmerman (Sharm), Ivan Voirol, Sander Franken | https://opengameart.org/node/168707 | CC-BY 4.0 |
| [LPC] City outside | Reemax and others (see its `credits.txt`) | https://opengameart.org/content/lpc-city-outside | CC-BY-SA 3.0 / GPL 3.0 (share-alike: tile art only) |
| [LPC] City inside | Reemax, Sharm, HughSpectrum (see its `credits.txt`) | https://opengameart.org/content/lpc-city-inside | CC-BY-SA 3.0 / GPL 3.0 / GPL 2.0 (share-alike: tile art only) |
| [LPC] House interior and decorations | Tuomo Untinen (Reemax), Lanea Zimmerman (Sharm) and others (see its `credits.txt`) | https://opengameart.org/content/lpc-house-interior-and-decorations | CC-BY-SA 3.0 / GPL 3.0, to confirm in `credits.txt` (share-alike: tile art only) |
| [LPC] Terrains (gravestone for the memorial stones) | bluecarrot16 and others (see `CREDITS-terrain.txt`) | https://opengameart.org/content/lpc-terrains-repacked | CC-BY-SA 3.0 / GPL 3.0 (share-alike: tile art only) |
| UI Pack: Adventure | Kenney | https://kenney.nl/assets/ui-pack-adventure | CC0 |
| UI Pack: RPG Expansion | Kenney | https://opengameart.org/content/ui-pack-rpg-extension | CC0 |

### Sound

| Sound | Author | Link | License |
|-------|--------|------|---------|
| Altenthann: Isolated Bavarian Church Bell at Distance | TSP-Talk | https://freesound.org/people/TSP-Talk/sounds/846302/ | CC0 |
| church-bell 7am 200m (second choice for the bell) | klankbeeld | https://freesound.org/s/329682/ | CC-BY 4.0 |
| rocky-stream calm 141015-0441 | klankbeeld | https://freesound.org/people/klankbeeld/sounds/579427/ | CC-BY 4.0 |
| Weir.wav | inchadney | https://freesound.org/s/48503/ | CC-BY 4.0 |
| Water mill - mill wheel from through the window | borralbi (Albrecht Ihlenburg) | https://freesound.org/s/342828/ | CC-BY 4.0 |
| green market NL 160409_08 | klankbeeld | https://freesound.org/people/klankbeeld/sounds/387439/ | CC-BY 4.0 |
| Interface Sounds | Kenney | https://kenney.nl/assets/interface-sounds | CC0 |
| RPG Audio | Kenney | https://www.kenney.nl/assets/rpg-audio | CC0 |

Freesound CC-BY credit form: "Title" by Author, Freesound.org, with the link.

### Music

| Track | Author | Link | License |
|-------|--------|------|---------|
| Without, and other pieces chosen in #61 | Alexandr Zhelanov | https://opengameart.org/content/without | CC-BY 3.0 |
| Melancholy piano BGM | syncopika | https://opengameart.org/content/melancholy-piano-bgm | CC-BY 3.0 |
| Emotional piano (fallback) | Centurion_of_war | https://opengameart.org/content/emotional-piano-0 | CC0 |

## Licenses in use

No art, sound or music here is under a non-commercial or "personal use"
license, and no paid pack is in this public repository. CC-BY-SA 3.0
applies only to the LPC tile images marked above and to our edits of
them; the game's code is not affected.

A pack you paid for usually lets you ship it in a game but not share its
files. If this repository ever holds such art, make it private first.
