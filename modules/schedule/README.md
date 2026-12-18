# schedule

What this module adds to the game, in a few sentences.

```ts
import { schedule } from '#schedule';

modules: [[schedule, { greeting: 'Hello' }]]
```

## Config

| Field | Default | Meaning |
|-------|---------|---------|
| `greeting` | `Hello` | Text the ping intent answers with. |

## Intents

- `schedule:ping` `{}`: answers with the `schedule:pinged` event.

## Events

- `schedule:pinged` `{ text }`: sent to the player who pinged.

## API (`ctx.use('schedule')`)

`config`, `pings()`.
