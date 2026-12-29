#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
node="$(node -p 'process.execPath')"
"$node" -e 'if (parseInt(process.versions.node) < 24) process.exit(1)'
[[ -f apps/server/dist/main.js && -f apps/web/dist/index.html ]] || { echo 'pnpm build를 먼저 실행하세요.' >&2; exit 1; }
agents="$HOME/Library/LaunchAgents"
domain="gui/$(id -u)"
mkdir -p "$agents" data/logs
for label in local.price-watch local.price-watch.backup; do
  file="$agents/$label.plist"
  cp "ops/launchd/$label.plist" "$file"
  plutil -replace WorkingDirectory -string "$PWD" "$file"
  if [[ "$label" == local.price-watch ]]; then
    plutil -replace ProgramArguments.2 -string "$node" "$file"
  fi
  plutil -lint "$file"
  if launchctl print "$domain/$label" >/dev/null 2>&1; then
    launchctl bootout "$domain/$label"
  fi
  launchctl bootstrap "$domain" "$file"
done
