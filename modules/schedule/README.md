# schedule

Townsfolk routines (docs/design.md, R11-R15): each townsperson walks from
place to place by the hour, pauses while someone talks to them, and can be
sent elsewhere for the day. The engine has no walk-to for NPCs, so the
module plans the walks itself (docs/engine-notes.md, gap 1; #81).

```ts
import { schedule } from '#schedule';

modules: [[schedule, {}]]
```

It needs the `npc` and `lighting` modules, and uses `dialogue` and `chat`
when they are on (talk pauses and the leaving line).

## Config

| Field | Default | Meaning |
|-------|---------|---------|
| `map` | `last-day-of-calder:calder` | The map the townsfolk live on. |
| `pauseMs` | `30000` | Real ms a talk pauses a walk before the leaving line (R12). |

## Content types

`calder_routine`, one per townsperson: `npc`, the `leaving` line and the
`stops`. A stop has `at` (HH:MM), `place` (a mark, or null to leave town)
and `when` (tags that must all hold). It can also have `say`, an idle line
that docs/design.md plans; nothing shows it yet, and no routine sets it.
See `shared.ts` and docs/content.md.

## Placed entity types

- `calder_mark` `{ place }`: a named one-tile place.
- `calder_door` `{ pair }`: declared, not used by the module yet.

## API (`ctx.use('schedule')`)

- `place(name)`: a mark's tile. `entity(npc)`: a townsperson in town.
- `stopAt(npc, minutes)`: the stop a routine gives for a time, overrides
  included.
- `setTagCheck(check)`: decides `when` tags; the `loop` module sets it.
- `override(npc, { stops })`: sends someone elsewhere today (R15). It is
  saved, and takes over from its first stop.
- `resetAll()`: clears the overrides and puts everyone at their stop.
- `placeAll()`: the same, keeping the overrides.
- `walkTo(entity, place)`: walks any NPC on the town map to beside a mark.
