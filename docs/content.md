# The Last Day of Calder: content list

Every piece of content the game ships, with its id, so the game project
can create it object by object. Every id is `last-day-of-calder:<name>`;
the tables write only `<name>` to stay readable, except where a full id
makes the namespace clear. Times are game time (R1: one game hour is
2 real minutes). The last column says which milestone adds the row.

The game has no stats, combat, inventory, shops or skills, so the Items,
Loot tables, Skills and Shops sections say so and stay empty; keepsakes
and evidence are flags.

## Maps

| Id | Name | Size (tiles) | Floors | Contents | Milestone |
|----|------|--------------|--------|----------|-----------|
| `calder` (M1 part) | Calder: High Street and mill | 128 x 96 map, M1 paints the western half (about 64 x 96) | 0, 1, 2 | Drowsy Heron (hall, bed rooms on floor 1, 20 bed marks), the square with the well, market stalls and the Tide Tower (base, ringing chamber on floor 1, belfry on floor 2), Marrow Clockworks, the Guild Hall with Pryce's office, the Post Office, Corrin Mill (floor, yard, sluice wheel, millrace grate), the Crooked Pike (bar, back room), the first stretch of Low Lane. Map property lighting outdoor; music none (the `loop` module plays music). Tilesets `town` and `calder` (`art-scripts/town.mjs`); tags `water` on the river, still water and flood tiles, `flood` on the flood water. | M1 |
| `calder` (full) | Calder | 160 x 144, the town in 128 x 96 of it from 32, 32 | 0, 1, 2, 3 (roofs) | Tileset `buildings` (`art-scripts/buildings.mjs`) for roofs, walls and doors; `outdoors` (`art-scripts/outdoors.mjs`) for streets and yards, `interior` (`art-scripts/interior.mjs`) for rooms. Adds Low Town (Low Lane, Tully House and window, Hollis yard), the Chapel of Still Water (nave, yard, steps, loft on floor 1), the Pike's window seat, the Old Bridge, the Ferry Landing and Gideon's hut, the Weir Road with the milestone and the warden's lodge, the weir and spillway (north edge), the Rookery path, hill gate and Rookery Hill (east edge). Flood area: every Low Town tile below the "flood line", listed as three wave regions (`flood_1`, `flood_2`, `flood_3`) by placed `calder_flood` areas. | M2 (Low Town, bridge, ferry, weir), M3 (chapel, hill) |
| `calder_mere` | Calder Mere | 64 x 64 | 0 | Rookery Hill as an island above a still lake (water tiles, blocking), the hill bench, seven memorial stones along the shore, a small path ring. Fixed pale morning ambient. Spawn at the bench. | M4 |

## NPCs and monsters

There are no monsters. Every NPC is in the faction `townsfolk`
(hostile to nobody), is not attackable, has no stats or loot, and steps
every 500 ms. Townsfolk are spawned by the `schedule` module (one each,
at their routine's current stop), not by npc spawners, so they can be
placed by time; crowd NPCs use ordinary npc spawners.

| Id | Name | Faction | Behaviour | Stats sketch | Loot | Where | Milestone |
|----|------|---------|-----------|--------------|------|-------|-----------|
| `tamsin` | Tamsin Reed | townsfolk | Routine `r_tamsin`; first-talk tutorial | none | none | Inn, market | M1 |
| `elias` | Elias Marrow | townsfolk | Routine `r_elias` | none | none | Workshop, tower, weir | M1 |
| `hal` | Hal Corrin | townsfolk | Routine `r_hal` | none | none | Mill, Pike | M1 |
| `pryce` | Augustin Pryce | townsfolk | Routine `r_pryce` (variant stops) | none | none | Guild hall, square, mill | M1 |
| `ada` | Ada Kemp | townsfolk | Routine `r_ada` | none | none | Post office, square | M1 |
| `ned` | Ned Fallow | townsfolk | Routine `r_ned` | none | none | Pike, post office, weir road, bridge | M2 |
| `moll` | Moll Dunning | townsfolk | Routine `r_moll` (stays in the Pike) | none | none | Pike | M1 |
| `sedge` | Old Sedge | townsfolk | Routine `r_sedge`; sings rhymes at stops | none | none | Low Lane, bridge, Pike, ferry, square, hill | M1 (first two stops), M3 (all) |
| `osric` | Osric Hale | townsfolk | Routine `r_osric` | none | none | Lodge, weir, Pike | M2 |
| `maren` | Maren Tully | townsfolk | Routine `r_maren` | none | none | Tully House, Low Lane, post office | M2 |
| `gideon` | Gideon Vane | townsfolk | Routine `r_gideon` (despawns 19:00-19:40, "on the ferry") | none | none | Ferry, square | M2 |
| `wren` | Wren Marrow | townsfolk | Routine `r_wren` (despawns at 19:05 unless S7 mended or `wren_stays`) | none | none | Workshop, inn, chapel, ferry | M2 (routine), M4 (S7) |
| `bram` | Bram Hollis | townsfolk | Routine `r_bram` | none | none | Hollis yard, Pike, bridge | M3 |
| `bess` | Bess Hollis | townsfolk | Routine `r_bess` | none | none | Hollis yard, chapel, steps | M3 |
| `pip` | Pip Asher | townsfolk | Routine `r_pip` | none | none | Chapel yard, millrace, square, tower | M3 |
| `lettice` | Lettice Moor | townsfolk | Routine `r_lettice` | none | none | Chapel, post office, tower base | M3 |
| `drowned_clockmaker` | The Drowned Clockmaker | townsfolk | Spawned by `loop` on the belfry at the flood hour, despawned at the reset; not talkable; says "Again. Once more. Again." as he appears; a placed light (cold blue) moves with it | none | none | Belfry, flood only | M1 |
| `crowd_market` | Market folk | townsfolk | Spawner in the square, 3, wander 4, respawn 30 s; greeting lines by hour; gather at the well when `osric_confessed`; one in each of three colours (`crowd_colours`) | none | none | Square | M2 |
| `crowd_lowtown` | Low Town neighbour | townsfolk | Spawner on Low Lane, 3, wander 4; one in each of three colours (`crowd_colours`) | none | none | Low Lane | M2 |
| `elias_mere` | Elias | townsfolk | Stands at the hill bench | none | none | `calder_mere` | M4 |
| `wren_mere` | Wren | townsfolk | Sits at the hill bench; starts `second_morning` for late arrivals | none | none | `calder_mere` | M4 |
| `stone_mill`, `stone_letter`, `stone_lamp`, `stone_twins`, `stone_weir`, `stone_bell`, `stone_clock` | Memorial stones (one per sorrow) | townsfolk | Unmoving talkable NPCs with a stone sprite; each speaks its sorrow's farewell | none | none | `calder_mere` shore | M4 |

## Routines

`calder_routine` content, one per townsperson (the `schedule` module).
Each stop is a time and a place mark (see Places); the NPC leaves for a
stop at its time. A stop with a variant tag is used only in Cycles whose
seed picked that variant (R33). Cycle overrides apply once a sorrow is
mended (R15, R24); today overrides come from sorrow stages and warnings.
Every stop in town also has an idle line, `say` (design.md, Routines).

| Routine | Stops | Cycle overrides | Milestone |
|---------|-------|-----------------|-----------|
| `r_tamsin` | 06:00 `inn_hall`; 08:30 `market_stalls`; 10:00 `inn_hall`; 19:00 `inn_door` | none | M1 |
| `r_elias` | 06:00 `workshop`; 06:40 `workshop_door`; 06:50 `belfry`; 07:30 `tower_ringing`; 10:00 `weir_bank`; 12:00 `workshop`; 15:00 `tower_ringing`; 18:00 `workshop`; 19:15 `belfry` | S7 mended: 19:15 stop removed while `wren_stays`; finale: from 19:00 in `belfry` | M1 |
| `r_hal` | 06:00 `mill_floor`; 06:45 `mill_yard`; 07:30 `mill_floor`; 12:00 `pike_corner`; 13:00 `mill_floor`; 16:00 `mill_yard`; 16:45 `sluice_wheel`; 18:00 `mill_yard`; 19:00 `pike_corner` | S1 mended: extra stop 10:00 `sluice_wheel`, 10:30 `mill_floor` | M1 |
| `r_pryce` | 06:00 `guild_hall`; 10:45 `guild_office` (A) or 11:45 `pike_backroom` (B); 13:00 `square`; 14:00 `guild_hall`; 16:00 `mill_yard`; 17:00 `guild_hall`; 19:00 `pike_end` | S1 mended: 16:00 stop removed | M1 |
| `r_ada` | 06:00 `post_office`; 13:00 `square_well`; 13:30 `post_office`; 14:00 `square`; 14:45 `post_office`; 18:00 `inn_hall`; 19:00 `post_office` | none | M1 |
| `r_ned` | 06:00 `pike_table`; 06:15 `workshop_door`; 07:00 `post_office`; 08:30 `weir_milestone`; 09:30 `low_lane`; 11:30 `bridge_mid`; 12:15 `pike_table`; 14:00 `post_office`; 17:00 `pike_table` | S2 mended: 11:30 stop becomes `ferry_landing` || M2 |
| `r_moll` | 06:00 `pike_bar` (all day) | none | M1 |
| `r_sedge` | 06:00 `low_lane`; 09:00 `bridge_mid`; 11:00 `pike_end`; 13:00 `ferry_landing`; 14:45 `low_lane`; 16:45 `square_well`; 18:45 `rookery_path`; 19:40 `rookery_hill` | none | M1 (06:00, 11:00 stops), M3 (all) |
| `r_osric` | 06:00 `warden_lodge`; 08:00 `weir_bank`; 08:45 `weir_milestone`; 09:30 `warden_lodge`; 11:00 `pike_window`; 12:30 `warden_lodge`; 16:30 `pike_bar` | S5 mended: 16:30 stop becomes `hill_gate` at 18:30 | M2 |
| `r_maren` | 06:00 `tully_house`; 08:00 `low_lane`; 09:00 `tully_house`; 11:45 `post_office`; 12:30 `tully_house`; 18:00 `tully_window` | S3 mended: 18:00 stop becomes `hill_gate` (with her lamp) | M2 |
| `r_gideon` | 06:00 `ferry_landing`; 10:00 `ferry_hut`; 10:45 `ferry_landing`; 13:30 `square`; 14:30 `ferry_landing`; 19:00 despawn (ferry leaves); 19:40 `ferry_landing` | none | M2 |
| `r_wren` | 06:00 `workshop`; 06:30 `inn_hall`; 08:00 `market_stalls`; 10:45 `chapel`; 13:00 `hollis_yard`; 14:30 `inn_rooms`; 17:00 `inn_hall`; 18:00 `ferry_landing`; 19:05 despawn (on the ferry) | S7 mended: 18:00 stop becomes `workshop` at 18:30 | M2 |
| `r_bram` | 06:00 `hollis_yard`; 12:00 `pike_settle`; 14:00 `hollis_yard`; 15:30 `bridge_mid`; 17:00 `pike_settle` | S4 mended: 15:30 and 17:00 stops become `hollis_yard`; 18:30 `bridge_mid` (the cart) | M3 |
| `r_bess` | 06:00 `hollis_yard`; 08:00 `market_stalls`; 10:45 `chapel`; 13:00 `hollis_yard`; 15:30 `chapel_steps`; 17:00 `tully_house`; 18:00 `hollis_yard` | S4 mended: 15:30 stop removed; 18:30 `bridge_mid` | M3 |
| `r_pip` | 06:00 `chapel_yard`; 07:50 `millrace`; 09:00 `square`; 12:00 `tower_base`; 15:00 `square`; 18:00 `tower_base`; 19:15 `chapel` | S6 mended: 18:50 `belfry`; 19:15 `tower_base` | M3 |
| `r_lettice` | 06:00 `chapel`; 06:50 `chapel_yard`; 07:30 `chapel`; 12:45 `post_office`; 13:15 `chapel`; 16:45 `tower_base`; 18:00 `chapel` | none | M3 |

Today overrides (all cleared at the reset):

| Override | Set by | NPC does |
|----------|--------|----------|
| `o_pryce_leaves` | `debt_torn` | Pryce walks to `guild_hall` and stays. |
| `o_ned_ferry` | `ned_turned` | Ned walks to `ferry_landing`, waits until 13:30, then back to his routine. |
| `o_osric_window` | `osric_called_away` | Osric walks to `pike_bar` (cellar door) at once. |
| `o_twins_meet` | `twins_met` | Bram and Bess walk to `square_well` and stay until 18:00. |
| `o_osric_square` | S5 stage 2 | Osric walks to `square_well`; after `osric_confessed` he stays. |
| `o_pip_climbs` | S6 stage 4 | Pip walks to `belfry` and rings at 19:00. |
| `o_wren_home` | `wren_stays` | Wren walks to `workshop` and stays; Elias stays in `workshop` until 19:15. |
| `o_warned` | each warning | The townsperson walks to `rookery_hill` at 19:00 (18:45 with S6 mended). |
| `o_helper` | `ask_helper` | Hal to `sluice_wheel`, the twins to `bridge_mid`, Maren to `hill_gate`, at 19:15. |

## Places

Placed `calder_mark` entities on `calder` (prop `place`); routines,
moments and secrets refer to them. Each mark is one tile; "area" means a
placed `calder_listen` area for overheard secrets around it.

| Place | Floor | Where | Milestone |
|-------|-------|-------|-----------|
| `inn_hall`, `inn_door`, `inn_rooms`, `bed_1` ... `bed_20` | 0, 0, 1, 1 | The Drowsy Heron | M1 |
| `square`, `square_well`, `market_stalls` | 0 | The square | M1 |
| `tower_base`, `tower_ringing`, `belfry` | 0, 1, 2 | The Tide Tower | M1 |
| `workshop`, `workshop_door` | 0 | Marrow Clockworks | M1 |
| `guild_hall`, `guild_office` | 0, 1 | The Guild Hall | M1 |
| `post_office` | 0 | Post Office | M1 |
| `mill_floor`, `mill_yard`, `sluice_wheel`, `millrace`, `sluice_grate` | 0 | Corrin Mill | M1 |
| `pike_bar`, `pike_backroom`, `pike_window`, `pike_corner`, `pike_table`, `pike_settle`, `pike_end` | 0 | The Crooked Pike | M1 |
| `low_lane` | 0 | Low Lane (west end) | M1 |
| `tully_house`, `tully_window`, `hollis_yard` | 0 | Low Town | M2 |
| `bridge_mid` | 0 | The Old Bridge | M2 |
| `ferry_landing`, `ferry_hut` | 0 | The Ferry | M2 |
| `weir_milestone`, `warden_lodge`, `weir_bank`, `bank_by_the_lodge`, `spillway` | 0 | The Weir Road and weir | M2 |
| `chapel`, `chapel_yard`, `chapel_steps`, `chapel_loft` | 0, 0, 0, 1 | The Chapel of Still Water | M3 |
| `rookery_path`, `hill_gate`, `rookery_hill` | 0 | Rookery Hill (`rookery_hill` is an 8-tile-radius area) | M3 |

Doors are walkable door tiles in a building's wall, and `stairs`
entities join the floors: the inn, the tower (two flights), the Guild
Hall and the chapel loft. Townsfolk use both as players do (R14). The town
places no `calder_door` pairs: nowhere needs a portal.

## Items

None. The inventory module is off. Evidence and keepsakes (the dead
letter, the gear key, the farewell note) are `today.*` flags, shown in the
journal's Today tab.

## Loot tables

None.

## Skills and status effects

None. The skills module is off.

## Quests

All are `last-day-of-calder:<id>`. "Loop" quests are repeatable and on
the loop-quest list (R8). No quest gives XP, items or currency.

| Id | Name | Giver | Objectives | Rewards | Milestone |
|----|------|-------|------------|---------|-----------|
| `first_bell` | The First Bell | `tamsin` | custom `board_read`; custom `first_memory`; custom `dusk_watched`; custom `woke_again`; talk `tamsin` | `seen.first_bell`, witness `tamsin_dejavu` | M1 |
| `s1_millers_debt` | The Miller's Debt (loop) | `hal` | flag `memory.pryce_forgery` 1; flag `memory.false_date` 1; custom `debt_torn`; custom `sluice_open` | `deed.s1`, S1 mended | M1 |
| `s2_couriers_letter` | The Courier's Letter (loop) | `ned` | reach `bridge_mid` r2; custom `ned_turned`; custom `letter_delivered`; talk `gideon` | `deed.s2`, S2 mended | M2 |
| `s3_widows_lamp` | The Widow's Lamp (loop) | `maren` | flag `memory.dead_letter` 1; custom `got_dead_letter`; custom `maren_read` | `deed.s3`, S3 mended | M2 |
| `s4_twins_quarrel` | The Twins' Quarrel (loop) | `bram` or `bess` | flags `memory.bess_truth` 1 and `memory.ring_found` 1; custom `twins_reached`; custom `twins_reconciled` | `deed.s4`, S4 mended | M3 |
| `s5_wardens_shame` | The Warden's Shame (loop) | `elias` | flag `memory.osric_repairs` 1; custom `breach_and_warden`; custom `osric_confessed` | `deed.s5`, S5 mended | M3 |
| `s6_bellringers_fear` | The Bellringer's Fear (loop) | `lettice` | flag `memory.bell_jammed` 1; custom `clapper_freed`; flag `today.pip_trust` 1; custom `pip_rang` | `deed.s6`, S6 mended | M3 |
| `s7_clockmakers_grief` | The Clockmaker's Grief (loop) | `tamsin` | flags `memory.wren_glass` 1 and `memory.wren_leaves` 1; custom `got_note`; custom `wren_stays`; custom `elias_reconciled` | `deed.s7`, S7 mended, witness `elias_jams` | M4 |
| `the_last_bell` | The Last Bell (loop) | `elias` | custom `warned` 12; custom `marks_held`; custom `stood_firm` | `deed.last_bell`, `title.last_bell`, the ending | M4 |
| `second_morning` | Second Morning | ending, or `wren_mere` | talk each of the 7 stones; talk `elias_mere` | `title.keeper` | M4 |
| `side_lost_cat` | Biscuit (loop) | `ada` | flag `memory.cat_in_loft` 1; talk `ada` | `today.ada_trust` | M2 |
| `side_pikes_wager` | Moll's Wager (loop) | `moll` | custom `riddle` | `today.moll_favour`, witness `sedge_wager` | M2 |
| `side_choir_alto` | The Alto Line (loop) | `lettice` | talk `moll`; talk `lettice` | `today.lettice_trust`, witness `hymn_sheet` | M2 (Lettice placed at the post office stop only), M3 (full) |
| `side_millrace_boat` | Pip's Boat (loop) | `pip` | reach `sluice_grate` r1; talk `pip` | `today.pip_trust` | M3 |
| `side_sedges_rhymes` | Sedge's Rhymes | `sedge` | custom `rhyme` 7; talk `sedge` | `title.rhyme_keeper` | M3 |

Prerequisites (quest `requires`): none use level. Sorrow prerequisites
(R26) and the "not mended" check are dialogue conditions (`mended` with
`not`), because quest prerequisites cannot test world state.

## Dialogues

One dialogue per talkable NPC or object, `npc` field set to it. Every
townsperson's dialogue has: an `hour`-keyed greeting per routine stop,
the spoken secrets and quest choices listed in `story.md` ("Dialogue
beats"), and the warning choice (condition `mended` S5 and the warning
memory below; action `warn`). Helper choices use action `ask_helper`.
Greetings are written by `tools/gen-greetings.py` as copies of a base node
(`<base>_g<n>`): change an answer in the base node, then run it again.

| Id | NPC | Purpose | Opens shop / starts quest | Milestone |
|----|-----|---------|---------------------------|-----------|
| `d_tamsin` | `tamsin` | Tutorial and the newcomer line (R37); spoken `tamsin_dejavu`, `farewell_note`; gives the note. Warning needs `memory.farewell_note`. | starts `first_bell`, `s7_clockmakers_grief` | M1 (tutorial), M4 (S7) |
| `d_elias` | `elias` | Greetings; spoken `elias_measures`; S5 start; S7 last stage; finale offer and belfry line | starts `s5_wardens_shame`, `the_last_bell` | M1 (greetings), M3, M4 |
| `d_hal` | `hal` | Spoken `hal_sluice`; S1 start; sluice moment line; helper choice (S1 mended) | starts `s1_millers_debt` | M1 |
| `d_pryce` | `pryce` | Brush-offs; S1 confrontation. Warning needs `memory.false_date`. | none | M1 |
| `d_ada` | `ada` | Spoken `false_date`; Biscuit; gives the dead letter (variant A). Warning needs `memory.cat_in_loft`. | starts `side_lost_cat` | M1 (`false_date`), M2 |
| `d_ned` | `ned` | S2 start and bridge choice | starts `s2_couriers_letter` | M2 |
| `d_moll` | `moll` | The wager; hymn parcel; spoken `ring_found` (variant A); calls Osric away with `today.moll_favour`. Warning needs `memory.sedge_wager`. | starts `side_pikes_wager` | M2 |
| `d_sedge` | `sedge` | Greeting and a rhyme recap; rhymes quest. Warning needs `memory.rhyme_clock`. | starts `side_sedges_rhymes` | M1 (greeting), M3 |
| `d_osric` | `osric` | Spoken `osric_watch`, `osric_repairs`; window choice; S5 stages 2-3 | none | M2, M3 |
| `d_maren` | `maren` | Spoken `maren_waits`; S3 start and the reading; helper choice | starts `s3_widows_lamp` | M2 |
| `d_gideon` | `gideon` | Spoken `tobin_last_crossing`; gives the dead letter (variant B); S2 last stage; 13:45 announcement. Warning needs `memory.tobin_last_crossing`. | none | M2 |
| `d_wren` | `wren` | Spoken `wren_glass`, `wren_leaves`; S7 stage 3 | none | M2 (lines), M4 |
| `d_bram` | `bram` | S4 start; reconcile choice at the bridge; helper choice | starts `s4_twins_quarrel` | M3 |
| `d_bess` | `bess` | S4 start; reconcile choice at the steps | starts `s4_twins_quarrel` | M3 |
| `d_pip` | `pip` | Boat; climb choice | starts `side_millrace_boat` | M3 |
| `d_lettice` | `lettice` | Spoken `lettice_bell`; hymn parcel; S6 start; Pip's fall (with `today.lettice_trust`). Warning needs `memory.hymn_sheet`. | starts `side_choir_alto`, `s6_bellringers_fear` | M2 (parcel), M3 |
| `d_board` | object `wakers_board` | Opens the board panel; per pinned secret a "Take it to heart" choice (condition `pinned`, action sets heard) | none | M1 |
| `d_gear_bench` | object `gear_bench` | "Take the gear key" while Elias is out (condition `hour`), sets `today.has_gear_key` | none | M3 |
| `d_belfry_bell` | object `belfry_bell` | "Look at the bell" (witness `bell_jammed`); "Work the gear loose" (needs `today.has_gear_key`, sets `clapper_freed`) | none | M3 |
| `d_crowd` | `crowd_market`, `crowd_lowtown` | Hour-keyed small talk; echoes of the loop; reactions after S2 (13:45-17:00 once S5 is mended too) and S5 (from 17:00) | none | M2 |
| `d_stones` (7) | each `stone_*` | The farewell of that sorrow's people, with lines that change on `deed.*` | none | M4 |
| `d_elias_mere`, `d_wren_mere` | `elias_mere`, `wren_mere` | Epilogue; Wren starts `second_morning` for late arrivals; Elias's last line | starts `second_morning` | M4 |
| `ending_lines` | opened by script | Not a conversation: the list of last lines each townsperson says over their head in the ending scene (one per townsperson, 15 lines) | none | M4 |

## Shops

None. The shops module is off.

## Other content types

### Secrets (`calder_secret`, game-local, `loop` module)

37 secrets. Kind: **over** (overheard: stand in the listen area for 10
real seconds in the window, R17; its `said` lines are what the listener
hears) or **spoken** (a dialogue choice in the
window). The memory flag is `memory.<id>`. Board text is what the board
and journal say.

| Id | Sorrow | Kind | Place (variant) | Window | Needs | Board text | Milestone |
|----|--------|------|-----------------|--------|-------|-----------|-----------|
| `tamsin_dejavu` | first | spoken | Tamsin, anywhere | any | `first_bell` stage 5 | Tamsin half-remembers the loop. | M1 |
| `hal_debt` | S1 | over | `mill_yard` | 07:00-07:30 | - | Hal reads a guild debt note in the mill yard at seven. | M1 |
| `pryce_forgery` | S1 | over | `guild_office` (A) / `pike_backroom` (B) | 11:00-11:30 (A) / 12:00-12:30 (B) | - | Pryce practises Hal's signature. | M1 |
| `false_date` | S1 | spoken | Ada | 08:00-16:00 | `memory.hal_debt` | The note's seal is from a die cut last month. | M1 |
| `hal_sluice` | S1 | spoken | Hal at `sluice_wheel` | 17:00-17:30 | - | Hal could open the sluices, if he weren't ruined. | M1 |
| `elias_letter` | S2 | over | `workshop_door` | 06:30-06:50 | - | Elias gives Ned a letter for the county at dawn. | M2 |
| `ned_bribed` | S2 | over | `weir_milestone` | 09:00-09:30 | - | Osric pays Ned to drop the letter off the bridge at noon. | M2 |
| `osric_watch` | S2 | spoken | Osric at `pike_window` | 11:30-11:50 | - | Osric watches the bridge from the Pike's window. | M2 |
| `maren_waits` | S3 | spoken | Maren | any | - | Maren's lamp is for Tobin, three years gone. | M2 |
| `tobin_last_crossing` | S3 | spoken | Gideon | 06:00-10:00 | - | Gideon ferried Tobin to Saltmouth three years back. | M2 |
| `dead_letter` | S3 | over | `post_office` (A) / `ferry_hut` (B) | 15:00-15:30 (A) / 10:00-10:30 (B) | - | A water-stained letter for M. Tully sits in a dead-letter box. | M2 |
| `cat_in_loft` | side | over | `chapel_loft` | 14:00-15:00 | - | Biscuit the cat sleeps in the chapel loft after two. | M2 |
| `sedge_wager` | side | spoken | Moll | 11:00-11:30 | `side_pikes_wager` won | Moll owes a favour to whoever answers Sedge. | M2 |
| `hymn_sheet` | side | spoken | Lettice | 13:30-14:30 | `side_choir_alto` | Lettice talks about the choir, and Pip. | M2 |
| `bram_ring` | S4 | over | `hollis_yard` | 10:00-10:30 | - | Bram says Bess sold their mother's ring. | M3 |
| `bess_truth` | S4 | over | `chapel` | 11:00-11:30 | - | Bess pawned the ring to pay Bram's debt. | M3 |
| `ring_found` | S4 | spoken | Moll at the Pike (A) / Pryce at `guild_hall` (B) | 14:00-14:30 (A) / 14:00-15:00 (B) | `memory.bram_ring` | The ring was pawned, not sold. | M3 |
| `weir_crack` | S5 | over | `weir_bank` (A), the stone of the weir / `bank_by_the_lodge` (B), the weir's old footing | 08:00-09:00 | - | The weir's stone weeps at eight. | M2 |
| `elias_measures` | S5 | spoken | Elias at `weir_bank` | 10:30-11:30 | - | The river stands two fingers over the mark. | M2 |
| `osric_repairs` | S5 | spoken | Osric at the Pike | 17:00-18:00 | `memory.weir_crack` | Osric spent the repair money. | M3 |
| `breach_seen` | S5 | over | `spillway` | 18:00-18:10 | - | The spillway breaches at six. | M3 |
| `pip_fall` | S6 | over | `chapel_yard` | 07:00-07:20 | - | Pip fell from the belfry last spring. | M3 |
| `elias_jams` | S6 | over | `belfry` | 07:00-07:20 | - | Elias wedges something in the bell at seven. | M3 |
| `bell_jammed` | S6 | spoken | object `belfry_bell` | 07:30-17:00 | - | A clock gear jams the bell's clapper. | M3 |
| `lettice_bell` | S6 | spoken | Lettice | 17:00-18:00 | - | The bell rang six this morning, then nothing. | M3 |
| `toy_boat` | side | over | `sluice_grate` | 08:30-12:00 | `side_millrace_boat` | Pip's boat is caught on the sluice grate. | M3 |
| `quarrel` | S7 | over | `workshop` | 06:00-06:30 | - | Elias and Wren quarrel at breakfast. | M2 |
| `wren_glass` | S7 | spoken | Wren in `inn_rooms` | 15:00-17:00 | - | Wren is going to apprentice to a glassmaker. | M2 |
| `wren_leaves` | S7 | spoken | Wren at `ferry_landing` | 18:30-19:05 | - | Wren leaves on the seven o'clock ferry without goodbye. | M2 |
| `farewell_note` | S7 | spoken | Tamsin | 17:30-18:30 | `memory.wren_leaves` | Tamsin holds Wren's farewell note. | M4 |
| `rhyme_mill` | rhymes | over | `low_lane` | 06:00-08:00 | - | Sedge's rhyme of the mill. | M1 |
| `rhyme_lamp` | rhymes | over | `pike_bar` | 11:30-12:00 | - | Sedge's rhyme of the lamp. | M1 |
| `rhyme_letter` | rhymes | over | `bridge_mid` | 09:10-10:00 | - | Sedge's rhyme of the letter. | M3 |
| `rhyme_twins` | rhymes | over | `ferry_landing` | 13:15-14:00 | - | Sedge's rhyme of the twins. | M3 |
| `rhyme_weir` | rhymes | over | `low_lane` | 15:00-16:00 | - | Sedge's rhyme of the weir. | M3 |
| `rhyme_bell` | rhymes | over | `square_well` | 17:00-18:00 | - | Sedge's rhyme of the bell. | M3 |
| `rhyme_clock` | rhymes | over | `rookery_path` | 19:00-20:00 | - | Sedge's rhyme of the clock. | M3 |

### Sorrows (`calder_sorrow`, game-local, `loop` module)

| Id | Quest | Gating memory | Prerequisites | World today flags used | Mended effect (R24) | Helper | Milestone |
|----|-------|---------------|---------------|------------------------|---------------------|--------|-----------|
| `s1` | `s1_millers_debt` | `hal_debt` | none | `debt_torn`, `sluice_open` | Flood hour 20:30; `r_hal` override | Hal, `sluice_wheel` | M1 |
| `s2` | `s2_couriers_letter` | `ned_bribed` | none | `osric_called_away`, `ned_turned`, `letter_delivered` | Gideon's 13:45 announcement; `r_ned` override | none | M2 |
| `s3` | `s3_widows_lamp` | `maren_waits` | none | `maren_read` | Lamp at the hill gate; `r_maren` override | Maren, `hill_gate` | M2 |
| `s4` | `s4_twins_quarrel` | `bram_ring` | none | `twins_met`, `twins_reconciled` | The cart at the bridge; `r_bram`, `r_bess` overrides | the twins, `bridge_mid` | M3 |
| `s5` | `s5_wardens_shame` | `weir_crack` | `s1`, `s2` | `osric_confessed` | Warnings unlocked; `r_osric` override | none | M3 |
| `s6` | `s6_bellringers_fear` | `pip_fall` | none | `clapper_freed`, `pip_rang` | Hour bell rings; Pip rings at 19:00; warned leave at 18:45 | none | M3 |
| `s7` | `s7_clockmakers_grief` | `quarrel` | `s1`-`s6` | `wren_stays`, `elias_reconciled` | Finale offered; `r_wren` override | none | M4 |

Every sorrow, the finale and the four short side quests carry the
`loop_quest` tag (R8).

### Moments (`calder_moment`, game-local, `loop` module)

| Id | Window | Marks (who) | Helpers | Players needed | Advances | Milestone |
|----|--------|-------------|---------|----------------|----------|-----------|
| `m_sluice` | 17:00-17:20 | `sluice_wheel` (Hal there, and told that the note is torn) | no | 1 | `sluice_open` | M1 |
| `m_twins` | 16:00-16:15 | `bridge_mid` (Bram's choice made), `chapel_steps` (Bess's choice made) | no | 2 | `twins_reached` | M3 |
| `m_breach` | 18:00-18:10 | `spillway` (witnessing `breach_seen`), `pike_bar` (Osric's choice made) | no | 2 | `breach_and_warden` | M3 |
| `m_bell` | 18:55-19:05 | `tower_base` (Pip's choice made), `belfry` | no | 2 | `pip_rang` | M3 |
| `m_last_bell` | 19:30-19:40 | `sluice_wheel`, `belfry` (player only), `bridge_mid`, `hill_gate` | up to 2 (Hal, twins, Maren) | 2 | `marks_held` | M4 |

### Placed entity types (game-local)

| Type | Props | Module | Milestone |
|------|-------|--------|-----------|
| `calder_mark` | `place` | `schedule` | M1 |
| `calder_door` (none placed) | `pair` | `schedule` | M1 |
| `calder_listen` | `secret`, `variant` (optional), width, height | `loop` | M1 |
| `calder_flood` | `wave` (1-3) and a rectangle; the water tile to lay | `loop` | M1 |
| `calder_change` | a rectangle, the tile it shows `from` one hour (`to` another, or until the reset), a sound for players near it, and the secret and variant it goes with, if any: the weir's crack (in either place) and its breach | `loop` | M3 |
| `calder_object` | `object` (`wakers_board`, `gear_bench`, `belfry_bell`), sprite | `loop` (talkable through `dialogue.attach`) | M1 (`wakers_board`), M3 |

### Flags

| Flag or prefix | Values | Set by | Survives reset? | Milestone |
|----------------|--------|--------|-----------------|-----------|
| `memory.<secret>` | 1 heard, 2 witnessed | witness, board | yes (cleared by a new Cycle) | M1 |
| `today.ada_trust`, `today.moll_favour`, `today.lettice_trust`, `today.pip_trust` | 1 | side quests | no | M2-M3 |
| `today.has_dead_letter`, `today.has_gear_key`, `today.has_note`, `today.saw_breach` | 1 | sorrow stages | no | M2-M4 |
| `deed.s1` ... `deed.s7`, `deed.last_bell` | 1, or a count of Cycles | sorrow and finale completion | yes, always | M1-M4 |
| `title.last_bell`, `title.rhyme_keeper`, `title.keeper` | 1 | finale, rhymes, epilogue | yes, always | M3-M4 |
| `cycle.seen` | Cycle number | login (R34) | yes | M4 |
| `cycle.endings` | count | ending | yes | M4 |
| `loop.last` | loop number | reset, login (R6) | yes | M1 |
| `seen.first_bell`, `seen.intro` | 1 | tutorial | yes | M1 |

World state lives in the `loop` module's store, not in flags:
`cycle`, `seed`, `variants`, `loop`, `mended`, `board` (secret, first
witness name, loop), `today` (world today flags), `warned`,
`moments_done`, `helpers`, `plans`, `sealed`, `ended_at`.

### Sounds (`content/sounds`)

| Id | Channel | Positional | Cue | Milestone |
|----|---------|------------|-----|-----------|
| `bell_toll` | effects | no (heard town-wide) | Hour bell from the tower (R39); finale bell | M1 |
| `bell_clunk` | effects | yes, range 40 | Jammed hour (R39) | M1 |
| `wake_chime` | effects | no | Reset (R4) | M1 |
| `memory_chime` | effects | no | New memory (R20) | M1 |
| `warning_chime` | effects | no | 19:00 (R38) | M1 |
| `flood_roar` | effects | no | Flood start | M1 |
| `water_rise` | ambient | no | Each flood wave | M1 |
| `mended_sting` | effects | no | A sorrow mended (to everyone) | M1 |
| `splash` | effects | yes | Ned drops the letter at 12:00 | M2 |
| `river` | ambient | yes, range 10 | Placed on the river and millrace | M5 |
| `mill_wheel` | ambient | yes, range 12 | Mill | M5 |
| `crowd_murmur` | ambient | yes | Square, 08:00-17:00 | M5 |
| `door` | effects | yes, range 10 | Anyone, player or NPC, steps into a door (a tile tagged `door`) | M5 |
| `page_turn` | effects | no | Journal open | M5 |
| `music_dawn`, `music_morning`, `music_afternoon`, `music_dusk`, `music_flood` | music | no | Phase music (`loop` client) | M5 |
| `music_ending`, `music_mere` | music | no | Ending scene, `calder_mere` map music | M5 |

### Lights (lighting module)

| Light | Where | Settings | Milestone |
|-------|-------|----------|-----------|
| Inn lamps | 6 placed `light` in the Drowsy Heron | radius 4, warm, flicker 0.2 | M1 |
| Workshop lamp | 1 placed | radius 3, warm | M1 |
| Tower lantern | belfry | radius 5, warm | M1 |
| Maren's lamp | `tully_window`, turned on at 18:00 by `loop`; moves to `hill_gate` once S3 is mended | radius 5, gold, flicker 0.3 | M2 |
| Drowned Clockmaker | moves with the NPC | radius 3, cold blue | M1 |
| Hill torches | 4 placed on Rookery Hill, turned on in the ending | radius 4, warm | M4 |

## Scripts the game needs

| Script / module | Trigger | Does | Rule |
|-----------------|---------|------|------|
| `loop` module: clock watcher | every real second | Reads `lighting.time()`; works out phase; fires hour events, the 19:00 chime, the flood start | R1, R2, R38 |
| `loop`: flood | flood hour, +10, +20 game min | Lays the water tile overrides of each `calder_flood` wave; plays sounds; spawns the Drowned Clockmaker | R3 |
| `loop`: reset | flood end (if not a successful finale) | The R4 list, in order | R4, R5, R8 |
| `loop`: login check | `onPlayerEnter` | Lazy personal reset; Cycle catch-up; sealed redirect to `calder_mere` | R6, R7, R31, R34 |
| `loop`: listen areas | every real second | Counts each player's seconds inside active `calder_listen` areas; witnesses at 10 | R16, R17 |
| `loop`: witness and board | `witness` action, listen areas | Sets the memory, pins on first witness, plays the chime, journal line, system line | R16, R18, R20 |
| `loop`: shared progress | `set_today` | Sets the world today flag, applies overrides, calls `quests.progress` for every character with the sorrow active | R22, R28 |
| `loop`: moments | every real second in a moment's window | Checks marks; completes; advances the quest | R25, R27, R30 |
| `loop`: mending | a sorrow quest completes | Records mended, credits deeds, applies Cycle overrides, plays the sting to all | R23, R24 |
| `loop`: warnings and helpers | `warn`, `ask_helper` actions | Adds to the warned set or helpers; gives the override; advances finale stage 1 | R29, R30 |
| `loop`: ending | flood hour with the finale complete | Scene: hill torches, bell, waves, `ending_lines`, fade; moves players; seals the town; starts `second_morning` | R31 |
| `loop`: Cycles | admin command or 48 real hours after an ending | New seed and variants, clears Cycle state, runs the reset | R33, R34 |
| `loop`: commands | `/plan`, `/hour`, admin `loop:*` | As named | R10, R35 |
| `loop` client: HUD, journal, board panel, music | client | Clock, journal tabs, board panel, phase music, 19:50 edge darkening | R36, R38 |
| `loop`: hour bell | each game hour | `bell_toll` at 06:00 always, then clunk or toll by S6 | R39 |
| `schedule` module | every real second, and on reset or boot | Positions townsfolk, queues walks, talk pauses, overrides | R11-R15 |
| `first_bell` scripts | quest stages | `board_read`, `first_memory`, `dusk_watched`, `woke_again` progress | R37 |
| Dialogue conditions and actions | dialogues | `hour`, `mended`, `today`, `warned`, `pinned`, `variant`; `witness`, `set_today`, `warn`, `ask_helper`, `moment_ready` | R17, R19, R21, R29 |
| `chat` filter | each chat line | Adds the speaker's best title as a suffix | (titles, Progression) |

