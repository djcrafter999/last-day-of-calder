#!/usr/bin/env bash
# Backup restore check (#69): a backup taken while the server runs brings back
# the Cycle, the loop number and the mended sorrows (the loop module's store
# lives in the same database): restored over a crashed server's database with
# the README's steps, and opened on its own. Run from the game folder; uses /tmp.
set -euo pipefail
DB=$(mktemp -d)/calder.db
OUT=${DB%.db}-backup.db
start() { npx flagstone dev --db "$1" --no-watch --port 3300 > /tmp/check-backup-dev.log 2>&1 & for _ in $(seq 60); do curl -sf http://127.0.0.1:3300/health > /dev/null && return; sleep 1; done; echo "server did not start"; exit 1; }
stop() { pkill -TERM -f "flagstone dev --db .* --port 3300" || true; while pgrep -f "flagstone dev --db .* --port 3300" > /dev/null; do sleep 1; done; }
crash() { pkill -KILL -f "flagstone dev --db .* --port 3300" || true; while pgrep -f "flagstone dev --db .* --port 3300" > /dev/null; do sleep 1; done; }
admin() { npx flagstone admin "$@" 2>&1 | tail -1; }

start "$DB"
admin loop:mend s1
admin loop:mend s3
admin loop:reset
admin loop:reset
admin save
BEFORE=$(admin loop:state)
echo "before: $BEFORE"
npx flagstone db backup --db "$DB" --out "$OUT" | tail -1
admin loop:mend s5   # after the backup: must not come back
admin save
crash

strip() { sed -E 's/, [0-9]{2}:[0-9]{2} \((day|flood)\)//' <<< "$1"; }
check() {
  local after; after=$(admin loop:state)
  echo "$1: $after"
  if [ "$(strip "$BEFORE")" != "$(strip "$after")" ]; then echo "FAIL: $1 did not bring back the backup"; stop; exit 1; fi
}

# After a crash: the newest writes are still in the -wal file. The next server
# would apply them over the backup, so the README deletes it first.
if [ ! -s "$DB-wal" ]; then echo "FAIL: the crash left no -wal file, so this checks nothing"; exit 1; fi
cp "$OUT" "$DB.restore"
rm -f "$DB" "$DB-wal" "$DB-shm"
mv "$DB.restore" "$DB"
start "$DB"
check "restored after a crash"
stop

# The backup file on its own.
start "$OUT"
check "started on the backup"
stop
echo "OK: the backup restores the Cycle, loop and mended sorrows"
