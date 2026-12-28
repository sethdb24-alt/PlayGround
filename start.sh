#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if command -v python3 >/dev/null; then
  python3 -m http.server 3003 --bind 127.0.0.1
else
  node "${RUNTIME_DIR:?}/scripts/default-start.mjs"
fi
