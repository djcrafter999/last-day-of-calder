# The Last Day of Calder: development packet

A complete plan for building **The Last Day of Calder** with the Flagstone
engine. It was made in the Game Studio project, round 2026-12-v1.1.1-r4,
and targets Flagstone **v1.1.1**.

> A town relives the same day until someone breaks the curse: learn every
> townsperson's routine, remember what the loop forgets, and coordinate
> with other players to change the ending.

## How to use this packet

1. Create a GitHub repository for the game (private if it will hold paid
   art) and a new Claude Code project with that repository attached. Use
   an environment whose network allows `registry.npmjs.org`.
2. Paste `PROJECT-INSTRUCTIONS.md` into the new project's instructions.
3. Drag this packet into the project: the `last-day-of-calder.zip`, or the
   single file `last-day-of-calder-packet.md` if zips are awkward. Both
   hold the same thing.
4. Send the first message: **"Start from KICKOFF.md in the packet."**

## What's inside

Read the files in this order. The single-file version of the packet has
them in the same order.

| File | What it is | Where it ends up in the game repo |
|------|------------|-----------------------------------|
| `README.md` | This page | `docs/packet/README.md` |
| `PROJECT-INSTRUCTIONS.md` | Text for the new project's instructions | (pasted, not committed) |
| `KICKOFF.md` | The first task for the game project's Claude | `docs/packet/KICKOFF.md` |
| `design.md` | What the game is: pitch, rules, systems, maps, modules | `docs/design.md` (replaces the scaffold's) |
| `story.md` | World, characters, plot, quests, dialogue beats | `docs/story.md` |
| `content.md` | Every map, NPC, routine, secret, quest and sound, with ids | `docs/content.md` |
| `milestones.md` | Milestones from first playable to launch | `docs/milestones.md` |
| `backlog.md` | Issues to open, grouped by milestone | GitHub issues |
| `art-and-audio.md` | Style guide and asset list with licensing | `docs/art-and-audio.md` |
| `engine-notes.md` | Engine version, modules, config, gaps | `docs/engine-notes.md` |

## At a glance

- **Genre and tone:** time-loop mystery adventure; melancholy, with hope.
  No combat: a game of timing, listening and talking.
- **Players per world:** 4-20, all living the same loop together. The
  first three sorrows can be mended alone; the rest need two or more
  players in different places at the same moment.
- **The loop:** one in-game day from 06:00 to the flood at 20:00, about
  29 real minutes. At the flood everything resets except what players
  remember.
- **Modules:** 7 engine modules (flags, npc, chat, quests, dialogue,
  lighting, audio) plus 2 game-local modules (`loop` and `schedule`).
- **Milestones:** 6, from first playable to launch.
- **Backlog:** 71 issues.
- **Scope:** medium. One town map, one epilogue map, 16 townsfolk with
  hour-by-hour routines, 7 sorrow quest lines, a finale and 5 side
  quests. Plays well on placeholder art.

## Notes from selection

The selection thread asked this packet to strengthen three things. Where
each is answered:

| Ask | Answer |
|-----|--------|
| What new players see when they join mid-loop | `design.md`, Rules R7 and R37, and "First 10 minutes"; `story.md`, quest `first_bell` |
| Replay after the curse breaks | `design.md`, "Cycles" (each Cycle rolls new places and times for 4 secrets, keeps deeds and titles) and "Endings and endgame" in `story.md` |
| Keep the loop module's reset list explicit | `design.md`, Rule R4 and the "Loop and reset" system, and `content.md`, "Flags" (what survives and what is cleared) |

