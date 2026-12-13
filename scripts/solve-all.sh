#!/usr/bin/env bash
# Dev tool: solve levels in parallel. Usage: OUT=dir scripts/solve-all.sh <level-id>...
# Writes OUT/<id>-target.json and OUT/<id>-gem.json. Not part of the app or tests.
cd "$(dirname "$0")/.."
out="${OUT:-solutions}"
mkdir -p "$out"
for id in "$@"; do
  target=$(node -e "import('./app/game/levels.js').then(m=>console.log(m.LEVELS.find(l=>l.id==='$id').target))")
  echo "$id target --max-placements $target"
  echo "$id gem --gem"
done | xargs -P "${JOBS:-4}" -L 1 sh -c 'timeout "${TIME:-900}" node scripts/solve.mjs "$0" $(echo "$@" | cut -d" " -f2-) --nodes "${NODES:-4000000}" > "'"$out"'/$0-$1.json" 2>&1 || echo "{\"failed\":true}" >> "'"$out"'/$0-$1.json"' 
