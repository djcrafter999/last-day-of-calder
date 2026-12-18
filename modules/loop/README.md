# loop

The Cycle and the loop of The Last Day of Calder (docs/design.md, Loop
and reset): the clock watcher on the lighting clock, the flood, the
reset, memories and the Wakers' Board, shared progress, moments,
mending, warnings, the ending and Cycles. World state lives in the
module store, one key per field (docs/content.md, Flags: world state).

## Config

| Field | Default | Meaning |
|-------|---------|---------|
| `map` | `last-day-of-calder:calder` | The town map. |
| `dayStart` | `06:00` | Every loop starts here (R1). |
| `floodHour` / `floodHourMended` | `20:00` / `20:30` | The flood hour, and after `floodSorrow` is mended (R2). |
| `floodMinutes` | 30 | Length of the flood phase (R3). |
| `waveMinutes` | `[0, 10, 20]` | When each flood wave rises (R3). |
| `listenSeconds` | 10 | Real seconds in a listen area to witness (R17). |
| `newCycleAfterMs` | 48 h | Auto new Cycle after an ending (R34). |

## Content types

`calder_secret`, `calder_sorrow`, `calder_loop_quest`, `calder_moment`
(see `shared.ts` and docs/content.md).

## Placed entity types

`calder_listen`, `calder_flood`, `calder_object`.

## Dialogue hooks

Conditions `hour {from, to}`, `mended {sorrow}`, `today {flag}`,
`warned {npc}`, `pinned {secret}`, `variant {secret, is}`.

## Admin commands

`loop:state`, `loop:skip <HH:MM>`, `loop:reset`, `loop:mend <s>`,
`loop:unmend <s>`.

## Events

`loop:state` (cycle, loop, flood hour, phase, mended), `loop:hour`.
