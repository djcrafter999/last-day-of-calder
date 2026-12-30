# The Last Day of Calder

A Flagstone game (top-down, tile-based, multiplayer, in the browser).

## Read first

1. `docs/design.md`: what the game is. Keep it current.
2. `AUTHORING.md`: the folder, the content formats, scripts and tests.
   `npx flagstone docs` has the full reference.
3. The open issues of this repository that the task touches: they are
   the backlog.

## How to work

- Change the game in small steps. After each: `npx flagstone validate`,
  then `npx flagstone test`. Both must pass before you move on.
- Look at your maps (`npx flagstone map ascii <map>`) and, for art and UI,
  take a screenshot (`npx flagstone screenshot --out shot.png`) and look at it.
- Start new content from existing objects (`npx flagstone content new
  <type> <name> --from <id>`); add art with `npx flagstone art`.
- Write a scenario test in `tests/` for every rule a script implements.
- Use `--json` when you parse a command's output.
- When a rule, map or system changes, update `docs/design.md` in the same
  commit. Ideas and bugs for later become issues, not notes.
- Commits are small, one change each, with an imperative subject
  (`maps: add the mill`). CI (`.github/workflows/ci.yml`) runs the
  public check, validate, test and build on every pull request, and
  `privacy.yml` the shared privacy check.
- Commit `package-lock.json`: CI installs from it with `npm ci`.

## Rules

- Content is JSON in `content/`; logic is TypeScript in `scripts/`.
- Scripts are deterministic: use `ctx.rng` and ticks, never `Math.random`
  or `Date`.
- IDs are `last-day-of-calder:<name>`.
- `data/` holds the database and generated files: never commit it.
- Art packs as bought go in `art-source/`, which git ignores. Only what
  `npx flagstone art` imports into `content/` is committed. List every
  art, sound and music source with its license in `CREDITS.md`. A
  repository holding paid art stays private.

## What stays out of this repository

Everything here counts as public: files, pictures, commit messages and
authors, branch names, pull requests, issues, comments and logs. Never put
in any of them:

- keys, tokens or passwords
- the owner's name, email address, job, home, money or health (write "the
  owner")
- links to private pages, projects or sessions, or text from chats
- names, links, issue numbers or code from private repositories, except
  the plugin setting in `.claude/settings.json`
- security problems that aren't public yet

Commits use a GitHub no-reply address, as author and as committer: set it
with `git config user.email` before the first commit.

Two checks look for this on every pull request. `.github/privacy-check.mjs`
is shared by several repositories: never change the copy.
`tools/public-check.ts` adds what only this repository looks for.

- Before every push: `node .github/privacy-check.mjs` and
  `node tools/public-check.ts --base origin/main`. Before posting a pull
  request, issue or comment, run both with `--text <file>`. A match is fixed,
  not skipped. Loosening either check needs the owner's yes.
- Rewrite the unpushed commit that holds a match, as an earlier commit is
  public too, and don't describe the match in public.
- Neither can read what a picture shows or tell code copied from elsewhere:
  look for those yourself.

## Team rules

- Every pull request that changes what players see or hear shows it in the description: screenshots taken after the work is done, or a capture where motion matters.
- End each milestone with a visual HTML report: what was built, screenshots and captures, test results, and what is next.
- Write each known engine problem and any stand-in for it in docs/engine-notes.md, and open an issue here labelled "engine" to remove the stand-in later.

## The engine

- Do not edit `node_modules/`.
- Send engine problems to the flagstone-engine project as a message. Do
  not file them on its repository. Search its
  [open issues](https://github.com/djcrafter999/flagstone-engine/issues)
  first. Include the engine version (from `package-lock.json`), the
  command and its full output with the problem code, and a failing
  scenario test that shows the problem as the smallest repro.
- A module only this game needs lives here (`npx flagstone module new
  <id>`). Propose one that any game could use in a message to
  flagstone-engine.
- Upgrade the engine only in a round the director starts, to that round's
  exact version: read the
  [CHANGELOG](https://github.com/djcrafter999/flagstone-engine/blob/main/CHANGELOG.md),
  run `npm install --save-exact @flagstone-engine/cli@<version>` and the
  same for each `@flagstone-engine/*` package in `package.json` (all at
  that version, with no `^` range), then validate and test.
