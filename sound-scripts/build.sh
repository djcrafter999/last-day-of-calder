#!/bin/sh
# Renders every sound and music cue and encodes it into content/sounds/<id>.ogg.
# The JSON files beside them (volumes, ranges, channels) are kept by hand.
#   sh sound-scripts/build.sh      (needs node and ffmpeg with libvorbis)
set -e
node sound-scripts/sounds.mjs
node sound-scripts/music.mjs
for f in data/audio-out/*.wav; do
  id=$(basename "$f" .wav)
  case "$id" in music_*) q=3 ;; *) q=4 ;; esac
  ffmpeg -hide_banner -loglevel error -y -i "$f" -c:a libvorbis -q:a $q -map_metadata -1 -fflags +bitexact -flags:a +bitexact "content/sounds/$id.ogg"
done
