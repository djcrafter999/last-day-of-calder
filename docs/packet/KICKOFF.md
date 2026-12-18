# Kickoff: start The Last Day of Calder from this packet

You are the Claude Code session that starts **The Last Day of Calder**.
This packet is the plan. Do these steps in order, then stop and report.

1. **Unpack the packet.** If it arrived as a zip or as the single
   `last-day-of-calder-packet.md` file, recreate its files (each one is
   marked `=== FILE: <name> ===` in the single file). Keep them aside
   until step 3.
2. **Scaffold the game** in the repository root:
   `npx @flagstone-engine/cli@latest new last-day-of-calder --name "The Last Day of Calder"`,
   then `npm install`, `npx flagstone validate` and `npx flagstone test`.
   Both must pass. The packet targets engine v1.1.1; if `latest` is
   newer, read the engine CHANGELOG entries since v1.1.1 and note anything
   that changes the plan in `docs/engine-notes.md`. Pay special attention
   to anything new in the npc module (schedules, walk-to), lighting (time
   API) and any public tile-override or teleport API: `engine-notes.md`
   lists these as gaps with workarounds, and a newer engine may close them.
3. **Put the plan in the repository.**
   - `design.md` replaces `docs/design.md`.
   - `story.md`, `content.md`, `milestones.md`, `art-and-audio.md` and
     `engine-notes.md` go into `docs/`.
   - `README.md` and `KICKOFF.md` go into `docs/packet/`.
   - Set the title in `CLAUDE.md` and `README.md` to The Last Day of
     Calder, and content ids to `last-day-of-calder:<name>`.
4. **Open the backlog.** Create a GitHub milestone for each milestone in
   `milestones.md`, and one issue for each entry in `backlog.md`, with its
   labels and milestone. If you cannot create issues, write them to
   `docs/backlog.md` and tell me so I can post them.
5. **Open a pull request** named "Start The Last Day of Calder from its
   packet" with steps 2-3. Do not start on milestone issues in it.
6. **Report:** the PR link, the number of issues opened (the packet has
   71), and anything in the packet that does not fit the current engine.

After that PR merges, work the backlog one issue at a time, in milestone
order, following `CLAUDE.md`.

