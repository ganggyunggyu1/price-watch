#!/bin/bash
set -euo pipefail
domain="gui/$(id -u)"
for label in local.price-watch local.price-watch.backup; do
  if launchctl print "$domain/$label" >/dev/null 2>&1; then
    launchctl bootout "$domain/$label"
  fi
  rm -f "$HOME/Library/LaunchAgents/$label.plist"
done
