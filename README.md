# The Last Day of Calder

A town relives the same day until someone breaks the curse: learn every
townsperson's routine, remember what the loop forgets, and coordinate
with other players to change the ending.

A time-loop mystery adventure for 4-20 players in the browser, made with
the [Flagstone](https://github.com/djcrafter999/flagstone-engine) engine.
No combat: a game of timing, listening and talking.

## Docs

- `docs/design.md`: what the game is (rules R1-R40, systems, maps)
- `docs/story.md`: world, characters, plot, quests
- `docs/content.md`: every map, NPC, routine, secret and quest, with ids
- `docs/milestones.md`: M1 First loop to M6 Launch
- `docs/art-and-audio.md`: style guide and asset list
- `docs/engine-notes.md`: engine version, modules, gaps
- The backlog is this repository's issues, grouped by milestone.

## Run it

Needs Node 24.11 or newer.

```
npm install
npx flagstone validate     check everything
npx flagstone test         play the scenario tests headless
npx flagstone dev          play it: open the printed URL
```
