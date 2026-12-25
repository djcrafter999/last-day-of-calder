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
| `idleRange` | `5` | Tiles from which a player sees an idle line, on the same floor; 0 turns them off. |
| `idleGapMs` | `12000` | Real ms between two idle lines for one player. |
| `idleRepeatMs` | `90000` | Real ms before a player sees the same line again. |

## Content types

`calder_routine`, one per townsperson: `npc`, the `leaving` line (and in
`leaving_when` others, for when it is no longer true, by tag) and the
`stops`. A stop has `at` (HH:MM), `place` (a mark, or null to leave town)
and `when` (tags that must all hold). It can also have `say`, an idle line
of at most 44 characters, shown over the head of a townsperson who stands
there. A today override's stops have none.
See `shared.ts` and docs/content.md.

## Placed entity types

- `calder_mark` `{ place }`: a named one-tile place.
- `calder_door` `{ pair }`: declared, not used by the module yet.

## API (`ctx.use('schedule')`)

- `place(name)`: a mark's tile. `entity(npc)`: a townsperson in town.
- `stopAt(npc, minutes)`: the stop a routine gives for a time, overrides
  included.
- `setTagCheck(check)`: decides `when` tags; the `loop` module sets it.
- `setQuiet(check)`: holds idle lines back; the `loop` module sets it for
  the flood and the ending.
- `override(npc, { stops })`: sends someone elsewhere today (R15). It is
  saved, and takes over from its first stop.
- `resetAll()`: clears the overrides and puts everyone at their stop.
- `placeAll()`: the same, keeping the overrides.
- `walkTo(entity, place)`: walks any NPC on the town map to beside a mark.

## Events

`schedule:idle` `{ entity, text, floor }`: an idle line, sent to one player.
The browser part floats it over the townsperson for 5 seconds; it is not a
chat line. `floor` is where it is drawn: the map's top floor outdoors, above
the roofs. A player outside gets no lines from under a roof.
