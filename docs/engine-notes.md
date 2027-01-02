# The Last Day of Calder: engine notes

- **Targets:** Flagstone v1.1.1 (commit `03eac82`, released 2026-12-15)
- **Packet made:** 2026-12-16, Game Studio round 2026-12-v1.1.1-r4
- **Scaffolded on:** Flagstone **v1.2.0** (2026-12-18). The engine is
  updated often: read the CHANGELOG before each upgrade and add a
  section below for each version the game moves to.

## Engine changes since the packet

### v1.1.2 - v1.2.0 (read at kickoff, 2026-12-18)

The CHANGELOG closes none of the gaps below, but reading the v1.2.0
types (`@flagstone-engine/sim`) shows two of them were never gaps:

- **Gap 2 (tile overrides) is closed:** `MapInstance` has public
  `setTile`, `clearTile` and `tileOverrides()`. `loop` uses them
  directly for the flood and the reset.
- **Gap 3 (moving a player) is closed:** `MapInstance.requestTransfer
  (entity, { map, x, y, floor })` moves an entity at the end of the tick,
  on the same map or another; the admin `teleport` command is built on
  it.
- **Gap 1 (walk-to) stays:** the npc module walks home when an NPC is
  farther than `leash` (default 10) from its spawn, so townsfolk need a
  large `leash`, no wander and no patrol. `schedule` sets the path with
  the sim's `findPath` and the `Movement` component, as npc does.

Other changes since the packet:

- **Node 24.11 or newer** is required by every engine package (CI uses
  `.nvmrc`). v1.1.2 fixed the CLI hanging on exit under Node 24.
- **`npc` onThink now runs on every think** (v1.1.3), whatever state the
  NPC chose. `schedule` may use an `onThink` script to notice arrival at
  a mark instead of polling positions from the module, if that proves
  simpler in M1.
- **NPCs never step onto portal tiles** (v1.1.3) and plan walks around
  them. Townsfolk therefore cannot use map portals to change floors or
  maps; door pairs (R14) must be `calder_door` entities moved by
  `schedule`, as already planned, and no mark may sit on a portal tile.
  Stairs still work for NPCs as for players.
- **`flagstone capture`** (v1.2.0) drives one player in the real browser
  plus bots and saves PNGs/GIFs; a failed check exits 1. Use it for the
  M5 look checks and the M6 playtest clips, and as an end-to-end test of
  the HUD clock, journal and board panel.
- Guild-owned building plots (v1.2.0) do not affect this game (guilds
  and building are off).

### v1.2.1 - v1.2.2 (read on 2026-12-21, never merged)

- **Doorways** (v1.2.2, flagstone-engine#11 and #12): a blocked walker
  re-plans near its walk only, and two walkers meeting head-on in a
  one-tile door make way for each other. `schedule` dropped its 3-second
  wait after `core:moveBlocked` and its side-step (#82, #83);
  `tests/doorway.test.ts` covers both cases at the inn door.
- **NPCs** (v1.2.1) no longer walk through a portal on a re-plan or spawn
  on a portal tile. `calder` has no portals.
- The other v1.2.2 fixes (arrivals on portals, `onSpawn` scripts at boot,
  point sounds on `perParty` maps, `reach` floors below 0, trade, private
  resources, centre windows under corner panels) had no workaround here.

### v1.3.0 (upgraded 2026-12-24)

- The game skipped v1.2.2: its bounded re-plan stopped long walks at the
  first person in the way. v1.3.0 fixes that, and the bots' `moveTo` no
  longer answers `stopped` while a walker only waits.
- Saves write only the tiles and entities that changed. The database
  format is unchanged.
- Packages are pinned to the exact version, with no `^` range.
- **The seven gaps open then were rechecked on 2026-12-25** against the
  installed 1.3.0 packages, the CHANGELOG and the engine's docs. 1.3.0
  closes none of them, so every stand-in stays:

  | Engine issue | What 1.3.0 still does | Game issue |
  | --- | --- | --- |
  | #8 | A module's command name must start with its ID and `:` or `-`; there are no aliases | #88 |
  | #9 | `ChatApi.filter` adds a filter; nothing runs the filters on other text | #89 |
  | #13 | `NpcApi` has no walk-to and no arrival event; past `leash` an NPC walks home | #81 |
  | #14 | Dialogue text fills only `{player}` and `{speaker}` | #84 |
  | #15 | `core:sprite` holds a sprite and an animation, no tint (only client effects have one) | #85 |
  | #16 | Windows and the chat have class names; the inside of the dialogue and quest panels has inline styles only | #86 |
  | #17 | The module guide (`05-modules.md`) names neither `setTile` nor `requestTransfer`; only the API listing does | #87 |

### v1.4.0 (upgraded 2026-12-27)

- **Double clicks** (#107): the second click of a double click no longer
  answers the next question. Checked in the running game, by mouse and by
  touch: on 1.3.0 a double click on "I'll take that bet." lost Moll's wager,
  on 1.4.0 it stops at the riddle. `tests/engine.test.ts` covers the
  server's part, a late answer refused with `not_shown`.
- **Short commands** (#88): player commands take `aliases`, so players type
  `/plan`, `/hour` and `/guide`. The long names work too.
- **The module guide** (#87) has a chapter on `setTile`, `clearTile` and
  `requestTransfer`, as `loop` uses them.
- **Crowds:** a walker that waits behind others looks for another way after
  10 seconds, or stops. `schedule` still sends anyone who stands idle away
  from their mark on again, which it needs for other reasons (a talk that
  ended, a changed stop).
- **Memory:** new games now get `MALLOC_MMAP_THRESHOLD_=1048576`. This
  game's `Dockerfile` and systemd unit have it since #65; it stays.
- The database format is unchanged, and a save made on 1.3.0 loads with
  nothing lost or changed.
- Looked at, nothing to do here: containers, plots, `slots` and `replace`,
  skill refusals, NPC levels and corpses, `respawn.resources`, typed guards
  and `ctx.character`. Sounds at a point reach every copy of a map unless
  they name one; `calder` has only one copy.
- **Six of the engine's gaps are still open**, checked against the installed
  1.4.0 packages. Each has a stand-in, or waits, as below:

  | Engine issue | What 1.4.0 still does | Game issue |
  | --- | --- | --- |
  | #9 | `ChatApi.filter` adds a filter; nothing runs the filters on other text | #89 |
  | #13 | `NpcApi` has no walk-to and no arrival event. The guide now names a way to send an entity walking (`queueIntent` with `core:moveTo`), but past `leash` an NPC still walks home | #81 |
  | #14 | Dialogue text fills only `{player}` and `{speaker}` | #84 |
  | #15 | No tint on an entity's sprite | #85 |
  | #16 | The inside of the dialogue and quest panels has inline styles only | #86 |
  | not public | The quest tracker shows every active quest | #124 |

### v1.5.0 (tried 2026-12-30, never merged)

- **The database changes once.** The server migrates it at its first start
  on 1.5.0 (character IDs are never used again), and older versions then
  refuse it: back up first (`npx flagstone db backup`). A save made on
  1.4.0, with a finished Cycle and a second one under way, loads with
  nothing lost or changed.
- **Phones** (#127): the engine's page has the viewport tag, so `fitPhone`
  no longer adds it.
- **Speech over heads** (#120) wraps and is shown whole.
- **Login page:** the engine's buttons are now dark enough for their white
  letters (4.9 and 5.0 to 1) and its page is titled with the game's name,
  so the game sets neither. `tests/art.test.ts` reads the engine's colours.
- **Enter** after a mouse click on a button belongs to the game again, and
  presses the button for a player who went to it with Tab. The game's
  buttons now give up the focus only after a click: kept, it drew a ring
  around the button as soon as the player walked on with the keys.
- **Windows** now end inside the page and scroll. The engine leaves 64 px
  free around the centre ones, and as the theme lays two windows over each
  other on small screens (a grid), ours ran up to 25 px off the bottom
  there. The theme now gives them the whole height, as before. It also
  keeps the Chat button at the bottom of a phone, where the engine would
  leave room for its hidden status line.
- **Escape** closes the window that opened last. The game binds nothing to
  it and closes no window on it itself.
- **A planned restart** of the server no longer puts players out: checked in
  the browser, the clock, the darkening and the windows are there once, and
  walking works.
- Looked at, nothing to do here: default `mana` and bonuses to maximum
  health (no stats, no combat); the order of effect layers (the game's one
  layer draws only lines); sounds at an entity out of view (every
  positional sound names a tile); NPCs that trade places (townsfolk walk by
  `schedule`); the restore steps (the README has had the right order since
  #144); `minTiles` (the zoom stays as it was). A HUD element with a class
  of its own is not kept clear of by the engine; the game has none.
- **The gaps still open**, checked against the installed 1.5.0 packages:
  this game's #81, #84, #85, #86 and #89 are as the 1.4.0 table above says,
  and #108, #124, #128, #139, #140, #141 and the rest of #127 are as listed
  below.

### v1.6.0 (upgraded 2027-01-02)

- The game went from 1.4.0 straight to 1.6.0; 1.5.0 was never merged. No
  second database change: a 1.4.0 save loads with nothing lost or changed.
- **The quest tracker** (#124): Second Morning names Calder Mere under
  `tracker` in its content file, so the style rules that hid it are gone.
- **Windows by touch** (#128): the engine's row of window buttons is off
  (`windowButtons: 'never'`). It repeated the game's own Journal and Guide
  buttons and pushed the clock down 42 px on a phone. In its place touch
  screens get a Quests and a Sound button beside those two, which open the
  engine's windows with `ctx.openPanel`.
- **Phones** (#127): the engine makes a window's x 44 px, login fields 16 px
  and the login page no wider than the screen, so the game no longer does.
  One thing is left, gap 8.
- **Less motion** (#141): lights, animated tiles and rising text stand still
  for a player whose system asks for it. The game has no particles to mark
  `essential`, and its own fades are slow and stay.
- **Keyboard focus:** a window that opens takes it and gives it back. Checked
  for the journal, board, guide, quest log and sound window: walking goes
  on, Escape closes them, and a journal tab keeps the focus when the
  journal is redrawn (`data-tab`). On small screens, where windows lie over
  each other, the one with the focus is on top, so Escape closes the one
  the player sees.
- **Keys 1 to 9** answer in a dialogue. The game binds no number.
- **Darkness and size of names** (#139, #140): `mapText` in
  `flagstone.config.ts` draws names and speech above the dark, names at 12 px
  (they were 10) and speech at 14 (it was 11). Names of 14 px were tried and
  cover each other more where people stand side by side, as in the Pike.
  `aboveDark: 'all'` shows every name, not only the player's own: nobody in
  Calder hides in the dark. Names under a roof stay hidden.
- Looked at, nothing to do here: TW1080 (no stats, no warnings), `teleport`
  (no script uses it, only tests and tools), `uiTextScale`, `ws` 8.23.4.
- **Still open**, checked against the installed 1.6.0 packages: #81, #84,
  #85, #86 and #89, as the 1.4.0 table above says, #108, and what is left
  of #127.

## Modules

The game lists its modules one by one; it does not use `kit-rpg`,
because it needs only 7 of the kit's 16 and none of combat, stats or
inventory.

| Module | On? | Config that matters (in words) | Why |
|--------|-----|--------------------------------|-----|
| flags | on | Default 1,000 flags per character (a character uses about 60) | Memories, today flags, deeds, titles, loop bookkeeping |
| npc | on | Factions: only `townsfolk`, hostile to nobody; think every 500 ms; townsfolk step every 500 ms | Townsfolk, crowd, epilogue NPCs, memorial stones |
| chat | on | Local range 12; global and whisper on; flood limit default; blocked words list set at launch | Planning across town (R40) |
| quests | on | Max active 20 (default); reach checks every 500 ms | Sorrows, finale, side quests, tutorial, epilogue |
| dialogue | on | Range 2 (default) | Every conversation; registered conditions and actions from `loop` |
| lighting | on | Day length 2,880,000 ms; start time 06:00; the palette in art-and-audio.md; default map lighting outdoor | The loop clock (R1) and the look of the day |
| audio | on | Music volume 0.4; max voices 16 | The bell, flood, chimes, phase music |
| stats, combat, inventory, shops, skills, trade, parties, guilds, pvp, instances, building, particles, weather | off | | No combat, items, money or groups; maps are shared; no weather |

Project config: tile size 32, start map `calder` at the inn, diagonals
off, max characters per account 5 (default). Player step time should be
about 250 ms per tile (twice the townsfolk's speed); the timings in
`design.md` assume it, and M6 re-measures.

## Game-local modules

| Id | What it does | Depends on | Milestone |
|----|--------------|------------|-----------|
| `loop` | The Cycle and loop: clock watcher, flood, the reset list, login handling, secrets and listen areas, memories, the Wakers' Board, shared progress, moments, mending, warnings, helpers, the ending, Cycles; dialogue conditions and actions; player commands `/plan` and `/hour`; admin `loop:*`; client HUD clock, journal, board panel and phase music | flags, quests, dialogue, lighting, npc, audio, chat, `schedule` | M1-M4 |
| `schedule` | Townsfolk routines: spawning by time, walks to marks, door pairs, talk pauses, today and Cycle overrides | npc, lighting | M1-M2 |

## Hooks and scripts

- **Dialogue hooks:** `loop` registers the conditions `hour`, `mended`,
  `today`, `warned`, `pinned`, `variant` and the actions `witness`,
  `set_today`, `warn`, `ask_helper`, `moment_ready`
  (`dialogue.condition`, `dialogue.action`). `dialogue.attach` gives the
  board, gear bench and belfry bell their dialogues.
- **Quest hooks:** custom objectives advanced by `quests.progress` from
  `loop`; `quests.abandon` in the reset; quest state reads for "who has
  this sorrow active".
- **Lighting:** `lighting.time()` read once a real second; `setTime`
  at the reset; `setLight` for the Drowned Clockmaker and Maren's lamp.
- **Audio:** server `audio.play` for the bell, chimes and flood; client
  named music loop per phase.
- **Runtime map changes:** tile overrides on the `calder` instance for
  the flood waves (see gap 2).
- **Module store:** all world state (content.md, Flags, world state).
- **`onPlayerEnter`:** lazy reset, Cycle catch-up and the sealed
  redirect.
- **Map properties:** `lighting` on `calder_mere` (fixed ambient); no
  music property on `calder` (the `loop` client plays phase music);
  `music` on `calder_mere`.
- **Formula hooks, combat rules, instance policies:** none.
- **Admin commands the game relies on:** `loop:state`, `loop:skip`,
  `loop:reset`, `loop:mend`, `loop:unmend`, `loop:cycle`, plus the
  engine's `teleport`, `flags:show`, `quests:show` for support.

## Performance budget

- **Players:** 4-20 per world; tested at 20 bots in M6.
- **NPCs:** 16 townsfolk + 6 crowd + 1 apparition on `calder`; 2 + 7
  stones on `calder_mere`. About 30 NPCs in all, far under the 1,000
  measured in `docs/performance.md`.
- **Per-second work:** the clock watcher, listen areas (about 10 active
  at a time) and moments (at most one active) are small loops over 20
  players.
- **The reset:** the heaviest moment: despawn and respawn 23 NPCs,
  clear about 1,500 flood tile overrides and personal state for 20
  characters in one tick. If it exceeds the 50 ms tick budget, spread
  steps 2, 4 and 5 over a few ticks during the white fade.
- **Measured (M6, #65).** 20 bots walk between the town's marks, talk
  to whoever is next to them and stand in listen areas, for a whole
  loop and its reset (31 real minutes), against `flagstone start` pinned
  to 2 cores (`taskset -c 0,1`), bots on the other two
  (`tools/load-live.ts`):

  | Run | Slow-tick reports (p95 > 25 ms) | Server RSS, steady | Peak |
  | --- | --- | --- | --- |
  | Default heap | none | 323 MB | 375 MB |
  | `--max-old-space-size=128` | none | 305 MB | 309 MB |
  | Heap cap, after the blocked-walk fix (final) | none | 308 MB | 319 MB |
  | Idle, no players | - | 156-163 MB | - |

  The same day in simulated time (`tests/load.test.ts`, in CI) reads
  the engine's tick stats once a minute. After a townsperson whose way
  is blocked waits 3 seconds before retrying (each failed try is a
  whole-map path search), the worst minute's p99 is 11.7 ms and the
  median minute's 1.8 ms; the longest single tick is 58 ms. Before that
  fix the worst minute's p99 was 40-45 ms.
- **Measured again (#65, 2026-12-25), Flagstone 1.3.0.** The same tool,
  full run and pinning, Node 26.14.0, the 128 MB heap cap, both servers
  running at the same time on one machine. Both passed the flood and the
  reset, with no slow-tick reports:

  | Run | Server RSS, steady | Peak |
  | --- | --- | --- |
  | Settings as they were | 262-266 MB | 266 MB |
  | With `MALLOC_MMAP_THRESHOLD_=1048576` | 185-187 MB | 195 MB |
  | The same, then 20 more logins at one moment | 188 MB | 251 MB |

  Peak is the kernel's own high-water mark (`VmHWM`), not a one-minute
  sample. The run with the old settings held about 45 MB less than the
  308 MB of 18 December; what made that difference was not found.
- **With the town art (#105, 2026-12-25).** The same tool, settings and
  pinning, 31 real minutes, the game before the art (commit 070a6e3) and
  after it side by side: 186-188 MB and 186-187 MB held in the last ten
  minutes, 205 and 211 MB at peak. No slow-tick reports in either.
- **With the wider view and the land around the town (#65, 2026-12-25).**
  The same tool, settings and pinning, a whole loop and its reset (32
  real minutes), side by side: the game before the view radius grew to 26
  (commit 28becc8), and with that and the larger map of #123 (dcdd3e5).
  No slow-tick reports in either:

  | Run | Server RSS, steady | Flood and reset | Peak |
  | --- | --- | --- | --- |
  | Before | 184-187 MB | 187 MB | 210 MB |
  | Wider view, larger map | 186-190 MB | 196 MB | 214 MB |

  The peak is `VmHWM` and comes from the 20 logins in the first minute.
- **Where the memory went.** Each login hashes the password with scrypt,
  which needs a 16 MB buffer, on one of four threads. glibc kept those
  freed buffers in its thread arenas: 82 MB of a 250 MB server. With the
  setting, blocks of 1 MB and up go back to the system when they are
  freed. The Dockerfile and the systemd unit both set it. What is left at
  20 players is about 110 MB of V8 heap and other mapped memory, 59 MB of
  the node binary and 20 MB of the rest.
- **Verdict.** Ticks are far inside the 50 ms budget, the reset included.
  Memory is flat (no leak) and under the 300 MB target, held and at peak.
  Run the game on a server with at least 1 GB of memory.
- **Registration limit.** Each IP may register 10 accounts an hour
  (engine default); the live load test raised it in a scratch copy of
  the config only.

## Open engine issues

Eight more reached the engine's team on 2026-12-27. They have no public
engine issue, so the game's own issue is the one to follow:

| Game issue | State |
| --- | --- |
| #108 lamps light the roof above them | open |
| #120 speech cut at 40 characters | fixed in 1.5.0 |
| #124 a quest cannot be left out of the tracker | fixed in 1.6.0 |
| #127 the page on phones | fixed in 1.5.0 and 1.6.0, but for the character page (gap 8) |
| #128 windows that open only with a key | fixed in 1.6.0 |
| #139 names go dark at night | fixed in 1.6.0 (`mapText`) |
| #140 names have one small size | fixed in 1.6.0 (`mapText`) |
| #141 no reduced motion | fixed in 1.6.0 |

One line per open issue on djcrafter999/flagstone-engine, with what in the game waits on it and its game issue.

- [#9](https://github.com/djcrafter999/flagstone-engine/issues/9) word filters for other text: `loop` copies the chat filter for plans (#89).
- [#13](https://github.com/djcrafter999/flagstone-engine/issues/13) no walk-to for NPCs (gap 1): `schedule` plans walks itself, with a large `leash` (#81).
- [#14](https://github.com/djcrafter999/flagstone-engine/issues/14) no dialogue placeholders: the morning news is a chat line from the `news` action (#84).
- [#15](https://github.com/djcrafter999/flagstone-engine/issues/15) no per-entity sprite tint: the crowds' colours are separate sprites that `scripts/crowd.ts` hands out, and the player colour variants wait on it (#85).
- [#16](https://github.com/djcrafter999/flagstone-engine/issues/16) module panels have no class names: `theme.ts` uses `!important` and inline-style selectors (#86), also for the quest log, whose line colours are made for a dark window.
- A lamp indoors lights the outside of the roof above it, seen from the street at dusk (#108). No stand-in.

## Engine gaps

### 1. No NPC daily schedules or "walk to" API

- **Needed for:** routines (R11-R15), M1.
- **Stand-in in the game:** the `schedule` module. The npc module's
  public API has `spawn`, `despawn` and `state` but no walk-to. The
  module plans each walk with the sim's `findPath`, as npc does for its
  own walks, and sets the path on the `Movement` component. Townsfolk
  have no wander, no patrol and a `leash` of 1000, so npc's idle
  behaviour does not send them home. Arrival is noticed by reading
  positions once a second.
- **Engine issue:** filed as
  [flagstone-engine#13](https://github.com/djcrafter999/flagstone-engine/issues/13).

### 2. No documented public API for tile overrides from a module

**Closed.** The engine's module guide documents it since v1.4.0 (#87).

- **Needed for:** the flood waves (R3) and clearing them (R4 step 4),
  M1.
- **Workaround in the game:** the building module sets tiles on an
  instance (`instance.setTile`), so the capability exists; use the same
  route from `loop`, remembering every changed tile and its template
  value so the reset can write the template values back. Fallback: draw
  the flood with placed water entities over Low Town (spawned and
  despawned), or tint plus sound only.
- **Engine issue draft:** "Public API for instance tile overrides from
  modules: set, read and clear." Body: Modules can change tiles (the
  building module does) but the docs do not name a public way to set an
  instance's tile overrides or to clear them back to the template.
  Story games need temporary map changes (floods, opened doors) that
  reset; a documented `setTile` and `clearOverrides(instance)` would make
  that safe.

### 3. Moving a player from a module

**Closed.** The engine's module guide documents it since v1.4.0 (#87).

- **Needed for:** the reset (R4 step 2: to bed marks) and the ending
  (R31: to `calder_mere`), M1 and M4.
- **Workaround in the game:** the server has an admin `teleport`
  command (by name, to a map and tile). Check in M1 whether the server
  context offers a teleport for modules; if not, run the admin command
  line from the module, or place a portal entity under the player.
- **Engine issue draft:** "A module API to move an entity to a tile or
  map." Body: Admins can teleport players, but a module that resets a
  scene or moves players after a cutscene has no documented call for
  it. A `ctx.teleport(entity, { map, x, y, floor })` would cover story
  resets and endings.

### 4. No world-wide story state

- **Needed for:** mended sorrows, the board, today world flags,
  warnings, Cycles; M1-M4.
- **Workaround in the game:** the `loop` module's key-value store, as
  the engine brief recommends. Not an engine issue.

### 5. No hour-of-day dialogue condition

- **Needed for:** every timed spoken secret; M1.
- **Workaround in the game:** the registered `hour` condition. Not an
  engine issue.

### 6. Clearing flags by prefix

- **Needed for:** the reset (R4) and new Cycles (R34).
- **Workaround in the game:** `flags.all(entity, 'today.')` then
  `clear` each; there are never more than about 10. Not an engine
  issue.

### 7. Several players talking to one townsperson

- **Needed for:** busy NPCs such as Tamsin at dawn.
- **Workaround in the game:** dialogue is one player and one speaker
  per conversation, but several players can each be talking to the same
  NPC. Check in M1; if the engine refuses a second talker, spread
  important lines over two NPCs (Tamsin and Wren in the morning) and
  keep talk pauses short (R12).
- **Engine issue draft:** only if the check fails: "dialogue: allow
  several players to talk to one NPC at once."

### 8. The character page does not fit a small phone

- **Needed for:** playing on a phone. The field for a new character's name
  does not shrink, so on a page under 380 px wide "Create" runs off it.
  Checked on 1.6.0, in a new game too.
- **Stand-in in the game:** the rule for `.tw-ui-row input` in `fitLogin`
  (`modules/loop/theme.ts`), there since #127.
- **Game issue:** #127. Everything else in it is fixed in 1.5.0 and 1.6.0.
