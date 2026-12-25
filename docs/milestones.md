# The Last Day of Calder: milestones

From the scaffolded starter game to launch. Each milestone ends with
something playable and testable. Rule numbers (R1-R40) are in
`design.md`; every rule has a scenario test named `R<n>: <short rule>`.
Scenario tests use simulated time (`world.advance`), so a whole 29-minute
loop runs in seconds.

| # | Name | Goal | Size |
|---|------|------|------|
| M1 | First loop | One full loop of the day, the reset, memories, 7 townsfolk and the first sorrow, on placeholder art | L |
| M2 | What the Town Hides | The whole town map, the letter and the lamp sorrows, side quests, Cycle variants and plans: everything a solo player can do | L |
| M3 | Two Places at Once | The three sorrows that need two players, the chapel and the hill, Sedge's rhymes, a full journal | L |
| M4 | The Last Day | The clockmaker's sorrow, the finale, the ending, the epilogue map and new Cycles: the game is complete start to finish | L |
| M5 | Sound and Light | Real art, the bell and flood sounds, phase music and the lighting palette replace placeholders | M |
| M6 | Launch | Timings tuned, 20-player load test, restart safety, deploy and a closed playtest of a whole Cycle | M |

## M1: First loop

**Goal.** A player wakes at the Drowsy Heron, follows Tamsin's first
quest, overhears Hal in the mill yard at seven, and watches the water
come at eight. The town resets to six in the morning, and the memory is
still in their journal. With two players, the miller's sorrow can be
mended and the flood comes half an hour later next loop.

**Includes.**
- Engine setup: the 7 modules and their config (`engine-notes.md`).
- The `loop` module: clock and phases (R1, R9, R10), flood (R2, R3),
  reset (R4, R5, R8), login handling (R6, R7), secrets, listen areas
  and memories (R16, R17, R19, R20), the Wakers' Board (R18, R36),
  shared progress, moments and mending (R21-R24 for S1, R27, R28),
  the HUD clock, a first journal and the hour bell (R38, R39).
- The `schedule` module with marks, doors, routines and talk pauses
  (R11-R14).
- Map: the western half of `calder` (content.md, Maps).
- Townsfolk: Tamsin, Elias, Hal, Pryce, Ada, Moll and Sedge (two stops),
  plus the Drowned Clockmaker.
- Story: Act 1 (story.md): `first_bell` and `s1_millers_debt`; secrets
  marked M1 in content.md.
- Placeholder art and placeholder sounds for every M1 sound id.

**Done when.**

- [x] `npx flagstone validate` passes with no warnings about unknown
  types or missing sounds.
- [x] Scenario tests R1-R14, R16-R23, R27, R28, R36-R40 pass, and the
  S1 parts of R24.
- [x] A scenario test runs a full loop (06:00 to reset) with two bots
  and checks: the bots wake on bed marks, `today.*` is empty, the loop
  number went up, and Hal is back at `mill_floor`.
- [x] A scenario test plays `first_bell` start to finish with one bot
  across two loops.
- [x] A scenario test plays `s1_millers_debt` with one bot over three
  loops (learn, then do it in one day) and checks the next flood starts
  at 20:30.
- [x] `npx flagstone map render calder` shows the west half with all M1
  marks; a screenshot at 07:00 shows Hal in the mill yard with the HUD
  clock.

**Playtest.** Two browser tabs. In tab one, follow `first_bell`; in tab
two, wait in the square. At 19:50 both should see the edges darken, at
20:00 the flood; after the reset both wake in the inn. In the next loop,
split: one overhears Pryce at eleven, the other asks Ada about the seal,
and at four both confront Pryce. Check the board shows who found what.

**Risks.** NPC walking from a module may not be possible as planned
(engine-notes.md, gaps 1 and 3). Fallback: move townsfolk by placing
them at the next stop while no player can see them, and walk them only
when a player is near. Tile overrides from a module (gap 2): fallback is
water drawn as placed entities, or a lighting tint plus sounds only.

## M2: What the Town Hides

**Goal.** The whole town is open. A solo player can mend the courier's
letter and the widow's lamp, help Ada and win Moll's wager, and each
Cycle hides four secrets in new places. Players post plans for each
other with `/plan`.

**Includes.**
- Map: Low Town, Old Bridge, ferry, Weir Road and weir (content.md,
  Maps, M2).
- Routine overrides, today and Cycle (R15); routines for Ned, Osric,
  Maren, Gideon and Wren; crowd NPCs.
- Cycle seeds and variants (R33).
- Story: Act 2: `s2_couriers_letter`, `s3_widows_lamp`, `side_lost_cat`,
  `side_pikes_wager`, the post office part of `side_choir_alto`;
  secrets marked M2.
- `/plan`, `/hour` and the full board panel (R35, R36).
- Mended effects of S2 and S3 (R24).

**Done when.**

- [x] Scenario tests R15, R33, R35 pass, and the S2 and S3 parts of R24.
- [x] A scenario test mends S2 with one bot using Moll's favour, and
  another with two bots using the Pike window.
- [x] A scenario test mends S3 in each variant (A and B).
- [x] A test with two seeds shows `pryce_forgery`, `dead_letter`,
  `ring_found` and `weir_crack` in different places.
- [x] `npx flagstone map render calder` shows the whole town but the
  chapel and the hill.

**Playtest.** One tab only: from a fresh character, can a player who
reads the board find and mend S2 within three loops? Note where they get
stuck; add a Sedge rhyme or a crowd line there.

**Risks.** Ned's walk to the ferry must arrive before 13:00 from the
bridge: if not, move `ferry_landing`'s mark closer or start the
override earlier. Too many timed things may overwhelm: the board and
journal must say where and when clearly.

## M3: Two Places at Once

**Goal.** Players who split up can mend the twins' quarrel, the
warden's shame and the bellringer's fear. The bell rings at seven for
the first time. Sedge's rhymes give a hint for every sorrow.

**Includes.**
- Map: the chapel and Rookery Hill.
- Routines: Bram, Bess, Pip, Lettice and Sedge's full day.
- Two-player moments (R25) and sorrow prerequisites (R26).
- Story: Act 3: `s4_twins_quarrel`, `s5_wardens_shame`,
  `s6_bellringers_fear`, `side_millrace_boat`, the rest of
  `side_choir_alto`, `side_sedges_rhymes`; secrets marked M3.
- Mended effects of S4-S6 and the ringing hour bell (R24, R39).
- The full journal (Memories, Today, The Town) and titles in chat.

**Done when.**

- [x] Scenario tests R25 and R26 pass, and the S4-S6 parts of R24 and
  the ringing part of R39.
- [x] Scenario tests mend S4, S5 and S6 with two bots each, and show
  each moment fails with one bot standing at both marks in turn.
- [x] A test shows S5 cannot start before S1 and S2 are mended.
- [ ] A four-player playtest (four tabs or four people) mends one of
  S4-S6 within two loops. (Waits on players: #42.)

**Playtest.** Four people, voice off, chat only. Can they plan with
`/plan` and the board alone? Is 29 real minutes too short to cross town
for the 16:00 and 18:00 moments? Record the answers in an issue for M6.

**Risks.** Two-player moments may be frustrating with lag or unclear
marks: show a glowing mark tile (a placed light) during each window, and
allow the full window, not a single instant.

## M4: The Last Day

**Goal.** The game is complete: the clockmaker's sorrow, the finale,
the ending on Rookery Hill, Calder Mere and Second Morning, and new
Cycles that start the mystery again.

**Includes.**
- Story: Act 4 and Act 5 and the epilogue: `s7_clockmakers_grief`,
  `the_last_bell`, `second_morning`; secrets marked M4; `ending_lines`.
- Warnings (R29), helpers and the four-mark moment (R30), the ending
  (R31), failure (R32), new Cycles (R34).
- The `calder_mere` map, its NPCs and the seven memorial stones.
- The seal on the town after an ending.

**Done when.**

- [x] Scenario tests R29-R32 and R34 pass.
- [x] A scenario test plays a whole Cycle with four bots and admin
  `loop:mend` only for S1-S6, then S7 and the finale properly, and ends
  with all four in `calder_mere`.
- [x] A test with two bots and three helpers shows the finale needs a
  player in the belfry and at most two helpers.
- [x] A test of `loop:cycle new` shows memories cleared at next login
  and deeds and titles kept.

**Playtest.** Two people play S7 and the finale with the earlier
sorrows mended by admin command. Does the ending land? Is warning twelve
townsfolk in one day fun or a chore? If a chore, lower the count in
config (it is a number in the `the_last_bell` stage).

**Risks.** The ending is the game's emotional payoff and is a script of
many parts: write it as a timeline table first (story.md, Act 5) and
test it step by step.

## M5: Sound and Light

**Goal.** Calder looks and sounds like a real place: painted tiles and
characters, a bell you feel, water you dread, music that follows the
hour, and light that turns gold, then red, then blue.

**Includes.** Everything in `art-and-audio.md`: sourcing and credits,
the town tileset, character sprites, objects and icons, the lighting
palette and lights, all sounds and music, and the UI theme.

**Done when.**

- [x] No placeholder art or sound remains (a check lists none:
  `tests/art.test.ts`, `tests/sound.test.ts`).
- [x] `CREDITS.md` lists every file and its source (all made in code;
  no pack is used).
- [x] Screenshots at 06:00, 12:00, 18:30 and during the flood are
  attached to the milestone's last PR (`captures/m5.ts`).
- [x] `npx flagstone validate` passes.

**Playtest.** One loop with sound on: is the bell heard everywhere in
town, and does the flood feel urgent without being loud?

**Risks.** No free pack fits a 32 px early-industrial river town:
mix a CC0 town pack with recoloured characters; commission the bell
tower only if needed.

## M6: Launch

**Goal.** A world of 20 players runs a whole Cycle smoothly, timings
are tuned, a restart mid-loop loses nothing, and the game is deployed.

**Includes.** Tuning routine timings and the loop length, a 20-bot load
test, a restart test, moderation checks, the player guide and help
text, deploy and backups, and a closed playtest.

**Done when.**

- [x] A 20-bot load test runs a full loop with tick p99 under 50 ms.
- [x] A restart at 12:00 mid-loop continues the same loop with every
  townsperson in place and today state kept.
- [ ] The game is deployed with backups, following the engine's
  `docs/deploy.md`. (Waits on a server: #69.)
- [ ] A closed playtest of at least 4 players finishes a Cycle; issues
  from it are fixed or moved to a post-launch milestone. (Waits on the
  server and players: #70.)

**Playtest.** The closed playtest, over several evenings.

**Risks.** If players finish a Cycle too quickly, raise the finale's
warned count or shorten the loop; if too slowly, add Sedge hints and
crowd lines rather than cutting secrets.

