#!/bin/bash
set -euo pipefail
umask 077
mkdir -p data/logs
"$1" apps/server/dist/main.js 2>&1 | "$1" ops/log.mjs
