# loop

The Cycle and the loop of The Last Day of Calder (docs/design.md, Loop
and reset): the clock watcher on the lighting clock, the flood, the
reset, memories and the Wakers' Board, shared progress, moments,
mending, warnings, the ending and Cycles. World state lives in the
module store, one key per field (docs/content.md, Flags: world state).

## Config

| Field | Default | Meaning |
|-------|---------|---------|
| `map` | `last-day-of-calder:calder` | The town map the loop runs on. |
| `dayStart` | `06:00` | Every loop starts at this time (R1). |
| `floodHour` | `20:00` | The flood hour (R2). |
| `floodHourMended` | `20:30` | The flood hour once S1 is mended (R2). |
| `floodSorrow` | `s1` | The sorrow whose mending delays the flood. |
| `floodMinutes` | `30` | Game minutes the flood phase lasts (R3). |
| `waveMinutes` | `[0, 10, 20]` | Game minutes after the flood hour each wave rises (R3). |
| `listenSeconds` | `10` | Real seconds in a listen area that witness a secret (R17). |
| `warnSorrow` | `s5` | The sorrow that unlocks warnings (R24, R29). |
| `earlyWarnSorrow` | `s6` | The sorrow that sends the warned up early (R24). |
| `warnBefore` | `19:00` | Warnings count until this time (R29). |
| `warnHour` | `19:00` | When a warned townsperson starts up the hill (R29). |
| `warnHourEarly` | `18:45` | The same, once the early-warn sorrow is mended. |
| `warnable` | `15` | How many townsfolk can be warned (shown with the count). |
| `hillPlace` | `rookery_hill` | Where the warned go. |
| `helpersBefore` | `18:00` | Helpers must be asked before this time (R30). |
| `helpersGo` | `19:15` | When asked helpers walk to their marks (R30). |
| `hillRange` | `8` | Tiles from the hill mark that count as on Rookery Hill (R31 stage 3). |
| `hillTorches` | `[]` | Where the ending lights the hill torches. |
| `mereMap` | `last-day-of-calder:calder_mere` | Where the ending sends everyone (R31). |
| `mereSpawn` | `{ x: 32, y: 31 }` | Where players arrive in the mere: here, and on every other tile around and below it. |
| `epilogueQuest` | `second_morning` | The epilogue quest (short ID). |
| `rhymesQuest` | `side_sedges_rhymes` | Cleared by a new Cycle (R34). |
| `finaleQuest` | `the_last_bell` | The finale quest (short ID). |
| `newCycleAfterMs` | `172800000` | Real ms after an ending before a new Cycle starts (R34): 48 hours; 0 never. |

The game sets `hillRange` to 12 and the four `hillTorches`
(`flagstone.config.ts`).

## Content types

`calder_secret`, `calder_sorrow`, `calder_loop_quest`, `calder_moment`,
`calder_ending` (see `shared.ts` and docs/content.md). All five stay on
the server.

## Placed entity types

`calder_listen`, `calder_flood`, `calder_change` (tiles that differ for part
of the day), `calder_object`.

A `calder_object` placed with the animation `bell` is the tower bell: each
toll plays its `bell_swing` for nine seconds, the length of the sound.

## Dialogue hooks

Conditions:

- The hour and the day: `hour {from, to}`, `today {flag}`,
  `npc_at {npc, place, range}`.
- The Cycle: `mended {sorrow}`, `variant {secret, is}`,
  `pinned {secret}`, `sorrow_open {sorrow}`.
- The player: `memories {prefix, min}`, `stones_heard`.
- The finale: `warned {npc}`, `helper_free {place}`.

Actions: `hear`, `witness`, `open_board`, `news`, `set_today`,
`progress`, `rhymes_catchup`, `moment_ready`, `warn`, `warned_catchup`,
`ask_helper`.

## Commands

Players:

- `/plan <text>` posts a plan on the Wakers' Board (120 characters).
- `/hour` tells the time, the loop and the flood hour.
- `/guide` sums up how to play.

They are aliases: `/loop:plan`, `/loop:hour` and `/loop:guide` work too.

Admins, for testing and support:

- `loop:state`, `loop:skip <HH:MM>`, `loop:reset`
- `loop:mend <s>`, `loop:unmend <s>`
- `loop:warn <npc...>`, `loop:helper <npc> <place>`, `loop:ending`
- `loop:cycle new [seed]`, `loop:cycle after <seconds>`

## Intents

`loop:board` opens the board panel; `loop:take {secret}` takes a pinned
secret to heart.

## Events

`loop:state` (cycle, loop, flood hour, phase, mended), `loop:hour`,
`loop:memory`, `loop:journal`, `loop:board`, `loop:fade`.

## Browser part

`client.ts` draws the HUD clock, the journal (J), the board (B) and the
guide (H), and plays the phase music and the ambience. `theme.ts` is the
UI theme, `icons.ts` the signs, `guide.ts` the player guide and
`panels.ts` notices a panel opening.
