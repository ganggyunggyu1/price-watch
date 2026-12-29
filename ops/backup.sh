#!/bin/bash
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
data="${1:-$root/data}"
cd "$data"
[[ -f price.db ]] || { echo "price.db 없음" >&2; exit 1; }
mkdir -p backups
today="backups/price-$(TZ=Asia/Seoul date +%F).db"
temp="$(mktemp -d backups/.verify.XXXXXXXX)"
trap 'rm -rf "$temp"' EXIT
source="$today"
if [[ ! -f "$today" ]]; then
  source="$temp/snapshot.db"
  sqlite3 -bail -readonly price.db "VACUUM INTO '$source';"
fi
cp "$source" "$temp/restore.db"
result="$(sqlite3 -bail -readonly "$temp/restore.db" "PRAGMA integrity_check; PRAGMA foreign_key_check; SELECT count(*) FROM sqlite_schema WHERE type='table';")"
[[ "$result" =~ ^ok[[:space:]][1-9][0-9]*$ ]] || { echo "복원 검사 실패" >&2; exit 1; }
if [[ "$source" != "$today" ]]; then mv "$source" "$today"; fi
files=(backups/price-[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].db)
for ((i=0; i<${#files[@]}-14; i++)); do rm -- "${files[i]}"; done
echo "$today 복원 검사 통과"
