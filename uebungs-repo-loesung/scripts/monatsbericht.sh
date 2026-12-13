#!/bin/sh
# Writes berichte/JJJJ-MM.json with codex exec and checks its numbers.
# Usage: scripts/monatsbericht.sh 2026-12 [codex exec options]
# Example: scripts/monatsbericht.sh 2026-12 -m gpt-6-luna
set -eu
monat="${1:?Aufruf: scripts/monatsbericht.sh JJJJ-MM [Codex-Optionen]}"
shift
cd "$(dirname "$0")/.."

liste="$(node bin/ausgaben.js list --monat "$monat")"
if [ "$liste" = "Keine Ausgaben." ]; then
  echo "Keine Ausgaben im Monat $monat." >&2
  exit 1
fi

mkdir -p berichte
probe=$(mktemp "berichte/.probe-XXXXXX")
trap 'rm -f "$probe"' EXIT
printf '%s\n' "$liste" | codex exec --ephemeral "$@" \
  --output-schema scripts/monatsbericht.schema.json \
  -o "$probe" \
  "Below are all expenses of $monat, one per line: #id date amount description (category).
Fill the report schema. monat is \"$monat\". All amounts in whole cents.
kategorien lists every category with its sum, largest sum first.
auffaelligkeiten: at most three short German sentences about notable expenses.
Use only the lines below; do not run commands and do not read files." > /dev/null

node scripts/check-bericht.js "$probe" "$monat"
mv "$probe" "berichte/$monat.json"
