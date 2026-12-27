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
- `docs/engine-notes.md`: engine version, modules, gaps, performance
- The backlog is this repository's issues, grouped by milestone.

## Run it

Needs Node 24.11 or newer.

```
npm install
npx flagstone validate     check everything
npx flagstone test         play the scenario tests headless
npx flagstone dev          play it: open the printed URL
```

## Run it on a server

The game ships the engine's deploy files (see the engine's
`docs/deploy.md`):

- `Dockerfile` and `deploy/compose.yaml`: the game behind Caddy, which
  gets the TLS certificate. Put `DOMAIN=play.example.com` in
  `deploy/.env`, then `docker compose -f deploy/compose.yaml up -d --build`.
- Without Docker: `deploy/last-day-of-calder.service` (systemd) and
  `deploy/Caddyfile`.
- Backups: `deploy/last-day-of-calder-backup.{service,timer}` copy the
  database every day and keep 14 days. The loop's state (the Cycle, the
  loop number, mended sorrows, the board) lives in the same database, so
  one backup holds everything. `tools/check-backup.sh` checks that a
  backup taken while the server runs restores it.
- Restore a backup in the order below. After a crash the newest changes are
  still in `last-day-of-calder.db-wal`, and the game would apply them over
  the backup without a word, so that file and `last-day-of-calder.db-shm`
  must go first. Everything saved since the backup is lost.

With systemd, from `/srv/last-day-of-calder` (`ls data/backups` lists the
backups):

```sh
sudo systemctl stop last-day-of-calder
sudo -u flagstone sh -c 'cp data/backups/last-day-of-calder-<time>.db data/restore.db && rm -f data/last-day-of-calder.db data/last-day-of-calder.db-wal data/last-day-of-calder.db-shm && mv data/restore.db data/last-day-of-calder.db'
sudo systemctl start last-day-of-calder
```

With Docker, from the game folder. Only `game` stops; Caddy keeps running,
because the game uses its network:

```sh
docker compose -f deploy/compose.yaml stop game
docker compose -f deploy/compose.yaml run --rm --no-deps game ls data/backups
docker compose -f deploy/compose.yaml run --rm --no-deps game sh -c 'cp data/backups/last-day-of-calder-<time>.db data/restore.db && rm -f data/last-day-of-calder.db data/last-day-of-calder.db-wal data/last-day-of-calder.db-shm && mv data/restore.db data/last-day-of-calder.db'
docker compose -f deploy/compose.yaml start game
```

Don't put the backup in place with `docker compose cp`, or as root: the file
then belongs to root, the game can't write to it, and every login fails.
Afterwards, log in with an account older than the backup to check it.

## Docs for players

- `docs/player-guide.md`: how to play (also in the game: H, and "How to
  play" on the login page).
