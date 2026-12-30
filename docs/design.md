# The Last Day of Calder: design

What the game is. Read this before changing the game, and keep it
current: when a rule, map or system changes, change it here in the same
commit. Plans and bugs are issues in this repository, not notes here.

All content ids in this file are short forms of
`last-day-of-calder:<name>`; `content.md` lists every one in full.

## Pitch

Calder is a river town on the last day before its dam breaks, and the
day will not end. Every 29 real minutes the bell tolls, the water comes,
and the town wakes again at six in the morning with no memory of it,
except for the players: travellers who slept at the Drowsy Heron inn and
woke inside the loop. Townsfolk keep their routines to the minute, so a
player who learns that the courier stops on the Old Bridge at noon, or
that the miller reads his debt note in the yard at seven, can be there
next time. What players learn are **memories**, the only thing that
survives the reset, and memories open new answers in conversations.
Seven townspeople carry a sorrow that stops the town from listening; mend
all seven and the players can try the last day properly: warn the town,
hold four places at once at half past seven, and lead everyone up
Rookery Hill before the water comes. It is for players who like
mysteries, notebooks and planning with friends more than fighting, and it
is fun because each loop you go further than the last, and because the
hardest moments need two or four people acting at once in different
corners of town.

## Pillars

1. **Time is the puzzle.** Every secret happens at a place and an hour.
   Knowing when matters more than knowing where.
2. **Memory is the only progress.** Players carry knowledge, never items
   or power. A new answer in a conversation is the reward.
3. **Together you change the ending.** Knowledge is shared freely; the
   decisive moments need people in different places at the same time.
4. **Melancholy, with hope.** Every sorrow is human-sized and is mended
   by listening, never by force. The ending is bittersweet, not tragic.

## Players and sessions

- **Players per world:** 4-20. A world is one server running one shared
  town. It stays fun with 2 players (every quest can be finished with 2,
  using townsfolk helpers in the finale); 4-8 is the sweet spot.
- **How players relate:** fully co-operative. There is no combat and no
  way to undo another player's progress (R28). Players share what they
  find on the Wakers' Board, post plans with `/plan`, and split up to be
  in two places at once.
- **First 10 minutes:** a new character wakes in a bed at the Drowsy
  Heron at whatever hour the loop is at, and a line in the chat sends them
  to Tamsin (R7). Tamsin the innkeeper looks
  at them strangely ("Have we met? You have the look of someone who's
  already had breakfast."), starts `first_bell` and shows the Wakers'
  Board, where earlier players' discoveries are already pinned. The HUD
  clock and the journal (key J) are introduced in two lines each.
  The quest sends the player to overhear one secret (Hal reading his
  debt note at seven, or, if it is past seven, Sedge's rhyme on the Old
  Bridge or any secret still ahead today, chosen by the hour). Then it
  asks them to watch the dusk from the square. The first reset happens
  within their first half hour, and waking again at 06:00 with the
  memory still in their journal is the moment the game explains itself.
- **A typical session:** 1-2 loops (30-60 minutes). At dawn players
  read the board and their journals, agree in chat who goes where
  ("I'll take the bridge at noon, you watch the weir road at nine"),
  follow leads, and talk to townsfolk at the right hours. At dusk they
  regroup, then the bell and the water, and the next morning.
- **Long-term goals:** mend all seven sorrows (world-wide, per Cycle),
  break the loop in the finale, read every townsperson's farewell in the
  epilogue, collect Sedge's seven rhymes and titles, and come back for
  the next Cycle, where four secrets move to new places and times.

## Core loop

- **Minute to minute:** check the clock, walk to where someone will be,
  stand close enough to overhear, or talk and pick the answer your
  memories allow. A chime and a journal line confirm a new memory.
- **Loop (about 29 real minutes):** dawn planning, a day of leads,
  timed meetings with other players, dusk, the flood, the reset. Each
  loop players try a sorrow's whole chain in one day, because quest
  progress, `today.*` flags and the town's state reset at the flood.
- **Long loop (a Cycle, several evenings of play):** memories open
  sorrow quests; mended sorrows stay mended for the Cycle and change
  the town (a delayed flood, an earlier bell, helpers for the finale);
  all seven open the finale; the ending moves everyone to the epilogue
  map; a new Cycle rolls fresh variants.

## Rules

Each rule has a scenario test named `R<n>: <short rule>` (see
`backlog.md`). Times are game time on the lighting clock unless they say
"real".

### Clock and loop

- **R1.** The loop runs on the lighting module's clock with a day length
  of 2,880,000 ms: one game hour is 2 real minutes, one game minute is
  2 real seconds. Every loop starts at 06:00.
- **R2.** The flood hour is 20:00. Once sorrow S1 is mended in this
  Cycle it is 20:30.
- **R3.** The flood phase lasts 30 game minutes (1 real minute). Water
  tile overrides spread over Low Town in 3 waves at flood +0, +10 and
  +20 game minutes. Water tiles are walkable at move cost 3. During the
  flood no secret can be witnessed and no quest progresses, except the
  finale's last stage.
- **R4. The reset.** At the end of the flood phase the `loop` module
  does exactly this, in this order:
  1. Stops every open dialogue.
  2. For every online character: clears every flag whose name starts
     with `today.`; abandons every active quest on the loop-quest list
     (R8); moves the character to its bed mark in the Drowsy Heron
     (floor 1; bed marks are handed out in login order, 20 of them,
     shared round-robin past 20); sets `loop.last` to the new loop
     number.
  3. Clears the world's today state in the module store: today world
     flags, the warned set, completed moments, helper assignments and
     plans.
  4. Clears every tile override on the `calder` map (the flood water and
     anything a sorrow changed).
  5. Despawns every townsperson and crowd NPC and spawns each at its
     06:00 routine stop.
  6. Sets the lighting time to 06:00.
  7. Adds 1 to the world's loop number.
  8. Plays the wake sound to everyone and sends one system chat line:
     "Morning. The same morning. Loop <n>." In the first loop of a new
     Cycle the line is "Morning. Cycle <c> has begun. The town has
     forgotten its mended sorrows, and you your memories. Some secrets may
     not be where you left them."
- **R5. What survives the reset:** flags starting `memory.`, `deed.`,
  `title.`, `cycle.`, `loop.` and `seen.`; non-loop quests
  (`first_bell`, `side_sedges_rhymes`, `second_morning`); and the
  world's Cycle state (mended sorrows, the board, the seed and variants,
  the loop number).
- **R6.** A character that was offline during a reset gets step 2 of R4
  on its next login, before it enters the world, whenever its
  `loop.last` differs from the world's loop number.
- **R7. Joining mid-loop.** A character that logs out and back in during
  the same loop keeps its today state and its position. A new character
  appears at the Drowsy Heron's bed marks at the current hour and reads one
  chat line: "You wake in a bed at the Drowsy Heron. Tamsin, the
  innkeeper, may know what day it is." One who joins after an ending reads
  it at their first morning in town. Nothing about the world waits for a
  player.
- **R8.** Every sorrow quest, the finale and the four short side quests
  are **loop quests**: repeatable, and abandoned by the reset. The list
  is kept as content (a `loop_quest` tag on the quest's entry in the
  `calder_sorrow` and side-quest tables of `content.md`), not in code.
- **R9.** The loop keeps running with nobody online: the clock, routines
  and resets do not pause.
- **R10.** Admin commands: `loop:state` (cycle, loop number, time, flood
  hour, mended, warned count), `loop:skip <HH:MM>` (move the clock
  forward within the current loop only), `loop:reset` (run R4 now),
  `loop:mend <sorrow>` and `loop:unmend <sorrow>` (for testing),
  `loop:cycle new [seed]` (R34).

### Townsfolk routines

- **R11.** Every townsperson follows its routine (`content.md`,
  Routines): a list of stops, each a time and a place mark. At a stop's
  time the NPC walks to the stop by pathfinding at its own speed
  (townsfolk step every 500 ms, players every 250 ms). Routines leave at
  least 10 game minutes between stops so walks finish before the next,
  and a townsperson a secret or moment needs sets off early enough to
  stand on its mark when the window opens (`tests/windows.test.ts` plays
  a whole day for each set of variants and checks every window). No
  mark stands in front of a door: one standing there blocks the way.
- **R12.** While a player talks to a townsperson, its walk pauses. After
  30 real seconds of pause it says its routine's leaving line ("The mill
  won't wait, friend.") and the dialogue closes. A mended sorrow can
  change that line (Wren is not packing any more).
- **R13.** A townsperson's place at any time is reproducible: after a
  reset, a server restart or an admin `loop:skip` each one is put at the
  mark of the stop its routine says for the current time (not partway
  along the walk). Townsfolk sharing a place stand beside the mark.
- **R14.** Townsfolk go in and out of buildings as players do: doors are
  walkable door tiles in the walls, and upper floors are reached by
  `stairs`, which NPCs walk too. (The engine keeps NPCs off portals, so
  no building uses a portal.) A `calder_door` pair moves an NPC that
  arrives on one door mark to the other, for any place only a portal
  could reach; the town has none at present.
- **R15.** A routine can be overridden. A **today override** (Ned walks
  to the ferry with a player, a warned townsperson goes up Rookery Hill
  at 19:00) lasts until the reset, and is saved, so it survives a server
  restart mid-loop. A **Cycle override** (the mended
  miller opens the sluices at 10:00 each loop) replaces stops for the
  rest of the Cycle.

### Memories and secrets

- **R16.** A memory flag is 1 (heard) or 2 (witnessed). Witnessing a
  secret sets its flag to 2; reading it on the Wakers' Board sets it to
  1 if it is unset. A memory flag is never lowered by play.
- **R17.** An **overheard** secret is witnessed by standing inside its
  area (a placed `calder_listen` area, usually 3 x 3 to 5 x 5 tiles)
  for 10 real seconds during its time window. A **spoken** secret is
  witnessed by a dialogue choice that is only shown in its window.
- **R18.** The first character to witness a secret in a Cycle pins it to
  the Wakers' Board with their name and the loop number. The board shows
  every pinned secret's text, place and time.
- **R19.** Dialogue choices that rest on a memory say which kind they
  need: most need heard (1 or more); choices that begin "I saw..." need
  witnessed (2).
- **R20.** A new or upgraded memory plays the memory chime, adds a
  journal line, and sends the player one system line ("You will remember
  this: Hal reads a debt note at seven.").

### Sorrows

- **R21.** A sorrow's quest starts only from its gating dialogue choice,
  only when the player holds its gating memory (1 or more), its
  prerequisite sorrows are mended (R26), and the sorrow is not yet
  mended in this Cycle.
- **R22. Shared progress.** When a sorrow stage's world event happens
  (Ned turns back on the bridge, Pryce tears up the note), every
  character with that sorrow's quest active gets the progress, wherever
  they are.
- **R23.** A sorrow is mended when its final stage completes within one
  loop. The world records it as mended for the Cycle, and every
  character with the quest active at that moment gets `deed.<sorrow>`
  and the quest's completion.
- **R24. Mended effects** (for the rest of the Cycle):

  | Sorrow | Effect |
  |--------|--------|
  | S1 The Miller's Debt | Hal opens the sluices at 10:00 each loop: the flood hour becomes 20:30 (R2). Hal can be a finale helper at the sluice wheel. |
  | S2 The Courier's Letter | Gideon announces at 13:45 in the square that the county has the warning; townsfolk talk about it. S5 can start. |
  | S3 The Widow's Lamp | Maren's lamp hangs at the Rookery Hill gate from 18:00 (a placed light). Maren can be a finale helper at the hill gate. |
  | S4 The Twins' Quarrel | Bram and Bess keep the carters' yard together; their cart waits at the Old Bridge from 18:30. The twins can be a finale helper at the bridge. |
  | S5 The Warden's Shame | The town believes the warning: every townsperson gains the "Go up the hill at seven" answer (needed for warnings, R29). |
  | S6 The Bellringer's Fear | The hour bell rings every hour again (R39), and Pip rings the warning bell at 19:00. Warned townsfolk start up the hill at 18:45 instead of 19:00. |
  | S7 The Clockmaker's Grief | Elias offers the finale, `the_last_bell`, at dawn. Wren stays in town instead of leaving on the 19:00 ferry. |

- **R25.** The decisive moments of S4, S5 and S6 need two different
  characters, each at a different mark.
- **R26. Prerequisites:** S5 needs S1 and S2 mended; S7 needs S1 to S6;
  the finale needs S7. S1, S2, S3, S4 and S6 have none.
- **R27. Moments.** A moment is checked once a real second during its
  window. It completes when every one of its marks has, within 1 tile,
  a character whose quest is at the moment's stage (or an assigned
  helper, where the moment allows helpers). A character counts for one
  mark only.
- **R28. No griefing by dialogue.** World-wide today flags can only be
  set, never cleared, by players, and no dialogue choice reverses a
  townsperson's override set by another player. A player's unhelpful
  choices only close doors for themselves, for this loop.

### The finale

- **R29. Warnings.** With S5 mended, any player can warn a townsperson
  by choosing "Go up Rookery Hill at seven. Please." Fifteen townsfolk
  can be warned (everyone but Elias). Warning someone whose sorrow is
  mended needs nothing more; the seven without a sorrow of their own (Tamsin, Pryce, Ada, Lettice,
  Gideon, Moll, Sedge) need the player to hold the memory named
  in their warning line in `content.md`, Dialogues. A warned
  townsperson gets a today override: up the hill at 19:00 (18:45 with
  S6 mended). The finale's first stage needs 12 of the 15 warned
  before 19:00.
- **R30. The four marks.** Between 19:30 and 19:40 the four finale
  marks must be held at once: the sluice wheel, the belfry, the Old
  Bridge, and the Rookery Hill gate. The belfry must be a player. At
  most 2 marks may be held by helpers (Hal at the sluice wheel, the
  twins at the bridge, Maren at the hill gate), and a helper must have
  been asked before 18:00 that loop. At least 2 different players are
  needed.
- **R31. Success.** If the finale's stages are complete at 20:00, there
  is no reset. The ending scene plays (story.md, Act 5), every character
  with the finale active gets `deed.last_bell` and the title
  `title.last_bell`, and at the end of the scene every online player is
  moved to `calder_mere` at 06:00 (each to a tile
  of their own below the bench, so nobody is shut in) and `second_morning` starts for them.
  The town map is sealed: logins and the inn's portal lead to the mere
  until a new Cycle.
- **R32. Failure** of the finale is a normal reset. Mended sorrows stay.

### Cycles

- **R33.** A Cycle has a seed. Each secret with variants (`pryce_forgery`,
  `dead_letter`, `ring_found`, `weir_crack`) uses the variant the seed
  picks, for the whole Cycle.
  The roll for each secret comes from the seed and the secret's own
  name (the engine's seeded `Rng`), so adding a secret never changes
  another's roll for the same seed. The first Cycle's seed comes from
  the world's RNG; the seed and variants are kept in the store.
- **R34.** A new Cycle starts with `loop:cycle new`, or automatically 48
  real hours after an ending (config). It clears the mended set, the
  board and the seal, sets the loop number to 1, rolls a new seed and
  runs a reset. Each character, on its next login, clears its `memory.*`
  flags and its `side_sedges_rhymes` progress and gets `cycle.seen` set
  to the new Cycle; `deed.*`, `title.*` and `cycle.endings` are kept. A
  returning character who was offline as it began reads step 8's line,
  without its "Morning", at that login.

### Players together

- **R35.** `/plan <text>` posts the player's plan for this loop (at most
  120 characters, one per player; a new one replaces the old). Plans
  show on the Wakers' Board panel and as one system line to everyone.
  The reset clears them. A plan is moderated like chat: a muted player
  cannot post one, and blocked words are starred (the engine has no API
  to run its filter on other text yet: flagstone-engine#9, so the loop
  module copies the built-in one). Chat blocks a short list of strong
  swear words and allows 5 lines per 5 seconds.
  `/hour` tells the time, the loop and the flood hour; `/guide` sums up
  how to play. (The long names, `/loop:plan` and so on, work too.)
- **R36.** The Wakers' Board (an object in the Drowsy Heron's hall)
  opens the board panel: pinned secrets by sorrow, mended sorrows,
  today's plans and the warned count. Taking a heard memory from it is a
  click per secret.
- **R37.** A character with no `first_bell` state gets it from Tamsin at
  first talk, at any hour. Tamsin's opening line names the hour, how
  many sorrows are mended and how many secrets are on the board. (The
  engine's dialogue text takes only `{player}` and `{speaker}`, so the
  counts come as Tamsin's line in chat, from the `news` action, right
  under her dialogue; until the first memory it also names the next
  overheard secret still ahead today.)
- **R38.** The HUD shows the game time as a clock face with the hour,
  the loop number and the flood hour. At 19:00 the warning chime plays;
  from 19:50 the edges of the town darken; the clock, the chat and the
  windows stay bright.
- **R39.** The tower bell tolls the hour at 06:00. Elias jams it at
  07:00, so until S6 is mended every later hour gives only a dull
  clunk from the tower. With S6 mended the bell tolls every hour.
  The Tide Bell in the belfry swings for as long as a toll sounds,
  whoever or whatever rings it; it hangs still for a clunk.
- **R40.** Chat: local lines reach 12 tiles; the global channel is the
  town-wide channel; whispers are on.
- **R41.** Players walk through one another and may share a tile, and
  townsfolk walk through players, so a player standing still in a doorway
  shuts nobody in or out. Townsfolk still block players and each other.

## Systems

### Loop and reset (game-local module `loop`)

Owns the Cycle and the loop: reads the lighting clock every real second
(`lighting.time()`), works out the phase (day, flood, reset), runs the
flood waves and the reset list (R1-R10), and keeps the world state in its
module store: Cycle number and seed, chosen variants, loop number, flood
hour, mended sorrows, the board, and today's world flags, warned set,
moments, helpers and plans. It registers the dialogue conditions and
actions every dialogue uses:

| Name | Kind | Meaning |
|------|------|---------|
| `hour` | condition | Game time is within `from`-`to` (HH:MM, inclusive start, exclusive end). |
| `mended` | condition | A sorrow is mended in this Cycle. |
| `today` | condition | A world today flag is set. |
| `warned` | condition | A townsperson is warned this loop. |
| `pinned` | condition | A secret is pinned on the board. |
| `variant` | condition | This Cycle's variant of a secret is A or B. |
| `witness` | action | Sets a memory to 2 and pins it if first (R16-R18). |
| `set_today` | action | Sets a world today flag and fires its effects (R22). |
| `warn` | action | Adds a townsperson to the warned set, gives the override and counts `warned` for finale players (R29). |
| `warned_catchup` | action | On starting the finale, counts the townsfolk already warned today. |
| `ask_helper` | action | Assigns a helper to a finale mark before 18:00; they walk there at 19:15 (R30). |
| `helper_free` | condition | No helper is assigned to a finale mark yet this loop. |
| `stones_heard` | condition | The player's Second Morning is at its last stage (all seven stones heard). |
| `moment_ready` | action | Marks the player as at a moment's stage (R27). |
| `sorrow_open` | condition | A sorrow's quest can start now: gating memory held, prerequisites mended, not mended, quest startable (R21, R26). |
| `hear` | action | Sets a memory to 1 if unset (the board, R36). |
| `open_board` | action | Opens the board panel and counts `board_read`. |
| `news` | action | The speaker's chat line with the hour and counts (R37). |
| `progress` | action | Counts one of the player's own custom objectives (`got_dead_letter`, `riddle`, `told_ada`, `parcel`, `hymns_delivered`, `boat_returned`, `sung`). |
| `npc_at` | condition | A townsperson stands within `range` tiles of a place mark (`not` inverts): the gear bench only while Elias is away. |
| `memories` | condition | The player holds at least `min` memories whose secret starts with `prefix` (Sedge's rhymes). |
| `rhymes_catchup` | action | On starting Sedge's Rhymes, counts the rhymes already witnessed. |

A secret may name a flag it `sets` on its witness: seeing the breach at
the spillway sets `today.saw_breach`, which Osric's confession needs. The
flag is set each time the secret is witnessed, so a waker who saw the breach
in an earlier loop can see it again today and use it. Witnessing a `rhymes`
secret counts one `rhyme` objective of Sedge's Rhymes, which is an
ordinary quest and survives the reset.

The journal is resent to its owner on arrival, after a reset, and within
a real second whenever its today notes, deeds or titles change.

Titles in chat: a chat filter appends a player's best title to each of
their lines, " (Keeper of Calder)" over " (Ringer of the Last Bell)" over
" (Rhyme-Keeper)".

### Routines (game-local module `schedule`)

Moves townsfolk through their routines (R11-R15). Each townsperson has a
`calder_routine` content object: stops with a time, a place mark (or
none: out of town, despawned), an idle line, and `when` tags that make a
stop depend on a mended sorrow (`s1`, `!s1`) or a Cycle variant
(`pryce_forgery=A`); Cycle overrides are written as tagged stops. The module computes where
each NPC should be from the clock, queues walks, handles door pairs,
pauses during talks, applies today and Cycle overrides, and places
everyone correctly after a reset or a restart. Routines are data, so
writers can move a stop without code. Two townsfolk who meet head-on in a
doorway make way for each other (the engine does this), and players are never
in their way (R41). A townsperson whose way is blocked by another tries again
every second until the way is clear. In the Crooked Pike the regulars have a seat
each, so nobody at the bar is boxed in, and Rookery Hill's gate is three tiles
wide, so whoever holds its mark leaves room to pass.

A townsperson standing at a stop says its idle line, which floats over
their head for 5 real seconds and stays out of the chat. A player sees the
line of the nearest one within 5 tiles on their floor, at most one line
every 12 real seconds and the same line again only after 90. A
player outside sees none from under a roof. There are none
while the player is in a conversation, from a townsperson who is walking,
talking or sent elsewhere for the day, or during the flood and the ending.
Idle lines are small talk: they never tell a secret, and they hold whatever
is mended.

Talking to a townsperson opens on a greeting for the stop they stand at,
and where a mended sorrow would make it untrue, on another one. Walking or
sent elsewhere, they have a line that fits anywhere. The greeting never
changes the answers on offer. A few openings are scenes of their own and
win over it (Pryce in the mill yard at four, Ada looking for Biscuit,
Elias at the last dawn). `tools/gen-greetings.py` holds the greetings and
writes them into the dialogues.

### Memories, secrets and the board

Secrets are `calder_secret` content: the memory flag, the sorrow, the
kind (overheard or spoken), the place and window (per variant where it
has variants), the board text and the journal line. Overheard secrets use
placed `calder_listen` areas that the `loop` module watches; spoken ones
are dialogue choices with an `hour` condition and a `witness` action. A
player who listens long enough to an overheard scene first reads its lines
(`said`, per variant where they differ) in chat, then the memory. Once the
scene's sorrow is mended they are other lines (`said_mended`), which look
back on it, so a latecomer can still learn the memory. The
board and journal are client panels of the `loop` module.

### Sorrows and moments

Each sorrow is a quest (stages as in `story.md`, `autoComplete`, so the
last stage completes it) plus a `calder_sorrow` content row: gating
memory, prerequisites, the world today flags its stages use, the today
overrides each flag gives, and its helper. The first completion of a
sorrow quest in a Cycle records it mended; its Cycle overrides are
routine stops tagged with the sorrow. A `calder_moment` content
object describes each place-and-time convergence: marks, window,
whether helpers count, and the custom quest objective it advances.

A few story beats are timed by the `loop` module, once a loop each:
Moll calls the warden from the Pike's window at 11:45 if any waker holds
`today.moll_favour` (sets `osric_called_away`); unless `ned_turned` is
set, the letter splashes off the Old Bridge at 12:00 (positional
`splash`); while `ned_turned` is set and before 13:00, Ned reaching the
ferry landing with an S2 waker within 5 tiles sets `letter_delivered`;
with S2 mended, Gideon tells the square the county's news at 13:45;
from 18:00 Maren's lamp (a light) burns in her window, or at the
hill gate once S3 is mended; both twins within 2 tiles of the well with an
S4 waker within 6 sets `twins_reconciled`; once `osric_confessed` is set
the market crowd walks to the well and one of them speaks; once
`pip_rang` is set the bell tolls; and with S4 mended the Hollis cart (a
sprite) stands at the bridge from 18:30, where the twins wait by it.
Biscuit (a sprite) sleeps in a corner of the chapel loft from 14:00 to 15:00,
and blocks nobody.

The weir shows the day too: from 08:00 to 09:00 a crack in its stone weeps,
and at 18:00 the spillway breaks, heard by whoever is within 24 tiles, and
stays broken until the reset. Each is a placed `calder_change`: other tiles
for part of the day, on tiles nobody can walk on either way.

A moment mark with `ready` counts only a player who has picked the
dialogue choice that runs `moment_ready` this loop (Osric's "Say it to
the town", Pip's "Every rung", Hal's "The note's torn"). While a two-player moment's window is
open, each of its marks glows (a pale blue light, radius 2) inside a pale
ring on the ground, which shows by day too, so players who split up can
find their tile; both go when the window closes or the moment is done.

S7 runs through dialogue alone: Tamsin starts it at breakfast, gives
Wren's note after half past five to a waker who knows Wren leaves, Wren
at the landing sets `wren_stays` (a today override walks her home to the
workshop), and Elias, with Wren beside him in the workshop, sets
`elias_reconciled` and tells the truth about the bell (`elias_jams`).

Mended effects of S4-S6 (R24): the twins work Hollis Yard at 15:30 and
wait by their cart at the bridge at 18:30; Osric walks up to the hill
gate at 18:30 instead of drinking; Pip climbs to the belfry at 18:50 and
is at the tower door after seven, and the bell tolls every hour (R39).
Warnings (R29): each of the fifteen warnable townsfolk has the choice
"Go up Rookery Hill at seven. Please." from 06:00 to 19:00 once S5 is
mended, at whatever stop they are met (written by `tools/gen-warnings.py`). The eight with a sorrow need
it mended; the seven without one need their warning memory. Without it
they refuse with a line of their own. The `warn` action adds them to the
world's warned set, gives a today override to `rookery_hill` at 19:00
(18:45 with S6), counts `warned` for every player with the finale active,
and tells the warner the count. A today override now takes over from its
first stop, keeping an earlier override's stops before it, so a warned
helper can still walk to their mark.

Crowds are two `npc_spawner`s, three market folk around the square and
three Low Town neighbours on Low Lane, wandering within 4 tiles, with
hour-keyed small talk (`d_crowd`, `d_crowd_lowtown`), a line about
the county once S2 is mended (from 13:45), and one about the warden and
the weir once S5 is (from 17:00).

When a Cycle's first sorrow is mended by a quest, everyone reads Sedge
singing: "One wheel turned. Six to go." When the flood starts, the Drowned
Clockmaker says "Again. Once more. Again." in the belfry, and everyone
elsewhere reads it as a voice from the tower. In the belfry on the last
evening, Elias tells a waker on the finale: "Ring it with me."

### The finale and the ending

Elias offers `the_last_bell` at dawn once S7 is mended. Its first stage
counts warnings (12); the second is the moment `m_last_bell`
(19:30-19:40: sluice wheel, belfry for a player only, Old Bridge, hill
gate; at most 2 helpers; at least 2 players). Moments search every way
to hold their marks at once: each mark by a different player at the
stage, or by its asked helper standing there. An asked helper who was
also warned is counted as warned but goes to their mark, not the hill.
A moment of a quest that is not a sorrow's (the finale) gives its
progress directly, as a sorrow's moment does through its today flag.

At the flood hour (20:30, since S1 is mended) every finale player on
Rookery Hill (within `hillRange` 12 tiles of `rookery_hill`) or within a
tile of a finale mark gets `stood_firm`. If anyone's finale is then
complete the ending plays instead of the flood; otherwise the flood and
the reset run as on any loop (R32). The ending, one step a real second:

| Second | What happens |
|--------|--------------|
| 0 | The four hill torches light (loop config `hillTorches`); the bell tolls; `music_ending` (from M5); a line to everyone. |
| 3, 6, 9 | The three waves rise over Low Town, each with the bell. |
| 10, then every 3 | Each warned townsperson on the map says their line from `ending_lines` (`calder_ending` content), in its order. |
| after the lines + 2 | The screen fades to white (`loop:fade`). |
| 3 later | Finale players get `deed.last_bell`, `title.last_bell` and `cycle.endings` +1; every online player moves to `calder_mere` at the bench and gets `second_morning`; the town is sealed; the clock goes back to 06:00; the fade lifts 2 seconds later. |

The loop number does not change. While sealed, logins on `calder`
(and new characters) are sent to the mere, and no clock, flood or reset
runs. A new Cycle starts 48 real hours after the ending (loop config
`newCycleAfterMs`, counted in real seconds and kept in the store), or by
`loop:cycle new`; `loop:cycle after <seconds>` brings the automatic one
closer. For testing and support, `loop:warn <npc...>`, `loop:helper <npc>
<place>` and `loop:ending` do what a player's warning, a helper's ask and
a completed finale would. A new Cycle drains the flood, unseals the town and runs the
reset, which brings everyone from the mere to a bed. Each character's
first reset in a new Cycle (online at the time, or at the next login)
clears its `memory.*` flags and an unfinished Sedge's Rhymes; deeds,
titles and `cycle.endings` stay.

Calder Mere (`map-scripts/calder_mere.ts`): an island of grass in a
still lake, a fixed pale morning ambient, the hill bench, Elias and Wren
(`elias_mere`, `wren_mere`, from spawners) and the seven memorial
stones (talkable `calder_object`s with the `stone` sprite). Each stone's
dialogue counts its Second Morning objective and adds a thank-you by name
for a player with that sorrow's deed. Wren starts Second Morning for a
player who has not got it; Elias, once the stones are heard, stops his
watch and the quest gives `title.keeper`. A Keeper, then or at a later
ending, is not sent round the stones again. The ending counts only for
those on the finale in this Cycle, whatever they finished in an earlier
one.

### Journal and HUD

Client panels from the `loop` module: the clock HUD (top centre), the
journal (J) with three tabs (Memories, Today, The Town; T turns the page), and the board
panel. The quest tracker (top right) and quest log (L) are the quests
module's own. Second Morning shows in the tracker only on Calder Mere: a
player who has not heard every stone when the next Cycle begins keeps the
quest and what they heard, in the log, and takes it up again at the town's
next ending.

The UI theme (`modules/loop/theme.ts`, art-and-audio.md "UI feel") is a
stylesheet the loop client adds: every window is cream paper with a
brass border and serif type, the dialogue window is wide with large type
and the speaker's name in red capitals (it scrolls when the board offers
more notes than fit), and the chat is paper tabs over a
dark ink wash. The board stays chalk on slate. Sorrow headings carry
their sign (`icons.ts`), memories show whether they were heard or
witnessed, and the clock is a brass face with hour marks and the red
flood mark. A test checks the text contrast (WCAG AA) of each panel, and
`tools/readability.ts` measures every text on the page as it is drawn, by
day, at dusk, at night and in the flood: at least 12 px and 4.5 to 1.
Nothing is told by colour alone: a mark, a word or a shape says it too.

Nothing shakes or flashes. The morning's light comes up over 2.5 seconds
after a reset, and the ending's white takes 3.

The player guide is `docs/player-guide.md`. The client bundles it (a
Vite `?raw` import) and draws it as plain elements, never as HTML: H
opens it in the game, and a "How to play" link on the login page opens
it before logging in. `/help` lists the player commands with a line
each; `/guide` sums the game up in four lines.

### Sound of the day

Per-hour music and the bell (R39) are cues the `loop` module plays
through the audio module: the client part switches a named music loop at
each phase (dawn 06-09, morning 09-13, afternoon 13-17, dusk 17 to the
flood, flood; `musicFor` in `shared.ts`), only on `calder`, and stops it
when the ending's `music_ending` plays. `calder_mere` has map music
`music_mere`. The server plays the hour bell (heard everywhere) or the
clunk (positional, range 40) from the tower.

Ambience is placed in `AMBIENT` (`shared.ts`): the river along its
course and the millrace, the mill wheel, and the market crowd in the
square from 08:00 to 17:00. The client plays each clip again as it ends,
positioned at the source's tile nearest the player, while the player is
within 14 tiles on floor 0. Opening the journal turns a page. A door
sounds when a player or a townsperson steps into it (any tile tagged
`door`), heard up to 10 tiles away; stairs are silent. All sounds
and music are synthesized (`sound-scripts/`).

## Progression and economy

There is no XP, level, currency or item in this game (no stats or
inventory module). Progression is:

- **Memories:** 37 secrets (30 story secrets and 7 rhymes). A first
  player typically witnesses 4-6 per loop.
- **Mended sorrows:** world-wide, per Cycle. Pacing target for a group
  of 4 playing 2 loops an evening: S1-S3 in the first evening, S4-S6 in
  the second and third, S7 and the finale in the fourth (about 8 hours
  of play for a first Cycle). A solo player can mend S1-S3 in about 2
  hours.
- **Deeds and titles:** `deed.<sorrow>` for each sorrow a character took
  part in, `title.last_bell` for the ending, `title.rhyme_keeper` for all
  seven rhymes, `title.keeper` for finishing `second_morning`. Titles
  show in the journal's Town tab and as a suffix in chat (via the chat
  filter hook).

## Multiplayer

- **Parties and guilds:** none. Groups form in chat. The town is small
  enough that everyone is a few minutes' walk away.
- **Sharing:** the board shares secrets as heard memories; `/plan`
  shares intentions; shared progress (R22) means anyone on a sorrow
  benefits when anyone else completes a stage.
- **Needing each other:** S4, S5 and S6 and the finale need people in
  two or four places at once (R25, R30). The quest tracker says so for
  S4, S5 and S6 ("Two wakers at four: Bram and Bess"), and the player
  guide lists what one waker can mend alone.
- **Griefing:** there is nothing to steal and no fighting. Players can
  only set world flags, never clear them (R28), and cannot stand in
  anyone's way (R41). Chat has the engine's
  mute and flood limits.
- **Logging out mid-loop:** today progress stays until the reset; a
  logout during a moment simply leaves that mark empty.
- **A quiet server:** every quest works with 2 players; the finale's
  helpers (R30) cover two marks.

## Maps

| Map | Floors | What it is | Instance policy | Connects to |
|-----|--------|------------|-----------------|-------------|
| `calder` | 4 (0 ground, 1 upper rooms and the tower's ringing chamber, 2 the belfry, 3 the roofs) | The whole town: Drowsy Heron, square and tower, High Street, Low Town, the mill and millrace, the chapel, the Old Bridge, the ferry landing, the weir road and weir, Rookery Hill. Interiors sit inside building footprints with roofs. | shared | `calder_mere` (only after an ending) |
| `calder_mere` | 1 | The morning after: Rookery Hill as an island above a still lake where the town was, seven memorial stones, the hill bench. | shared | `calder` (sealed until a new Cycle) |

**Roofs.** Floor 3 of `calder` holds a roof over every building
(`map-scripts/lib/houses.ts`). It is hidden while the player stands under
it, so a roof lifts as they step inside, and whoever is in a room is seen
by going in. A roof never covers a door, a street, or anyone standing in
front of a wall: the south wall, and a side door with the tile above it,
are left clear (`tests/town-art.test.ts`).

**Things.** Furniture, stalls and trees stand on the
map's `objects` layer and block the way. None may stand on a place mark,
next to one, or in a doorway, and none may make a walk between two marks
longer: routines are timed on those walks, and `tests/town-art.test.ts`
checks every pair. In a room, a crowd around a townsperson must still be
able to get past the furniture. In the flood things stand in the water.

**The land around.** The camera keeps the player in the middle of the
window, so a map that stops at the last house shows black past it. Calder
lies in the north-east of a larger map (160 x 144): 32 tiles of land to
its west and north and 16 to its south, with hedges, meadows, stubble
fields, woods and the river going on (`map-scripts/lib/surrounds.ts`).
Nobody can walk there: a hedge runs along the old edge and every open
tile beyond it is blocked. The flood covers the low part of it too. From
any tile a player can reach, an ordinary window shows no black
(`tests/surrounds.test.ts`).

Distances matter: from the square, the inn is 12 tiles, the chapel 30,
the mill 35, the Old Bridge 40, the ferry 55, Rookery Hill gate 45 and
the weir 90 (about 22 real seconds, 11 game minutes, at a player's
pace). The weir run in S5 depends on this.

## Modules

Engine modules on: **flags, npc, chat, quests, dialogue, lighting,
audio**. No stats, combat, inventory, shops, skills, trade, parties,
guilds, pvp, instances, building, particles or weather. Game-local
modules: **`loop`** (Cycle, loop, reset, memories, board, moments,
finale, journal and HUD) and **`schedule`** (routines). See
`docs/engine-notes.md` for config.

## UI and controls

- Click to walk, WASD or arrows to step; E to talk; numbered answers in
  the dialogue window.
- J, or the Journal button under the clock, opens the journal; H, or the
  Guide button, the guide; B opens the board panel when within 3 tiles of
  the Wakers' Board; L the quest log; O the sound window; Enter to chat;
  Escape closes the window that opened last.
- `/plan <text>`, `/hour` (prints the time and the flood hour) are
  player commands from the `loop` module.
- Every window fits the screen it is on, down to 320 x 568 upright and
  568 x 320 sideways, and scrolls inside when it is too long. Two windows
  open at once lie one over the other on a screen under 900 high.
  `tools/small-screens.ts` checks this by touch at 12 sizes.
- On a phone the chat folds into a Chat button that counts the lines that
  came since it was last open. New lines still show over the town for a
  while, the town's own (secrets overheard, warnings, the morning) longest,
  and they wait while a window lies over them. The clock and the quests
  stay on screen. Computers and tablets keep the whole chat.
- The HUD clock is the most important UI element; it must be readable at
  a glance and show minutes in 10-minute steps.

## Out of scope

- Combat, items, crafting, money, levels.
- Voice or portraits in dialogue (a later portrait panel is possible but
  not planned).
- Multiple towns or chapters at launch; new sorrow sets are post-launch
  content.
- Changing history outside the loop: the dam always breaks.
- Mobile and gamepad (the engine is keyboard and mouse).

## Launch numbers

The numbers the game launches with (#64). Every test passes with them.
Without a human playtest yet, they are the M3 and M4 bot findings
(#42); the closed playtest (#70) may still change them, and the open
questions below say what to watch.

| Number | Value | Where |
| --- | --- | --- |
| Day length | 2,880,000 ms (1 game minute = 2 real seconds) | `DAY_LENGTH_MS`, `flagstone.config.ts` |
| One loop | 06:00 to the reset 30 game minutes after the flood: about 29 real minutes (30 with S1 mended) | `loop` config |
| Flood hour | 20:00 (20:30 once S1 is mended, R2) | `loop` config, S1 effect |
| Flood | 30 game minutes, waves at +0, +10, +20 | `floodMinutes`, `waveMinutes` |
| Listening to overhear | 10 real seconds in the area | `listenSeconds` |
| Talk pause | 30 real seconds, then the leaving line | `schedule` `pauseMs` |
| Routine arrival | on the mark when the window opens (each walk leaves 10-30 game minutes early) | `tests/windows.test.ts` |
| Warnings | 12 of the 15 warnable townsfolk, from S5, before 19:00 | `the_last_bell` quest, `warnable` |
| To the hill | 19:00, or 18:45 with S6 mended | `warnHour`, `warnHourEarly` |
| Helpers | asked before 18:00, go to their mark at 19:15 | `helpersBefore`, `helpersGo` |
| Moment windows | twins 16:00-16:15, breach 18:00-18:10, bell 18:55-19:05, last bell 19:30-19:40 | `content/calder_moment/` |
| New Cycle after an ending | 48 real hours | `newCycleAfterMs` |
| Players per world | 4-20 (load-tested at 20) | `engine-notes.md` |
| Chat | 5 lines per 5 seconds; strong swear words starred | `chat` config |

## Open questions

- Is 29 real minutes the right loop length? Playtests in M3 decide;
  `dayLengthMs` and the flood hour are config, so changing it means
  re-checking the routine timings only.
- Should the board give heard memories automatically on waking instead
  of a click each? Start with clicks (it teaches the board), revisit
  after M3 playtests.
- Should a single player ever be able to finish S4-S6 with helpers? Not
  at launch; revisit if servers are quiet.

