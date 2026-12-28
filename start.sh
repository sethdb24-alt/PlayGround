#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
export PROJECT_DIR
PORT="${PORT:-3000}"
export PORT
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR is required for deployment metadata}"

run_timed() {
  printf '+ '
  printf '%q ' "$@"
  printf '\n'
  /usr/bin/time -p "$@"
}

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (received: $PORT)." >&2
  exit 1
fi

if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run_timed npm ci
  else
    run_timed npm install
  fi
else
  echo 'No package.json: no project dependencies to install (runtime libraries are vendored locally).'
fi

# This is a static project; the build step assembles only deployable files in-project.
run_timed rm -rf "$PROJECT_DIR/dist"
run_timed mkdir -p "$PROJECT_DIR/dist"
run_timed cp -a index.html style.css game.js js vendor assets "$PROJECT_DIR/dist/"
run_timed mkdir -p "$OPENCODE_WEB_DIR"
run_timed python3 -c 'import json, pathlib, sys; project, directory, output = sys.argv[1:]; pathlib.Path(output).write_text(json.dumps({"project": project, "directory": directory}, separators=(",", ":")) + "\\n")' \
  "$PROJECT_DIR" "$PROJECT_DIR/dist" "$OPENCODE_WEB_DIR/deployment-output.json"

# Keep the server in the foreground so the controller can supervise its lifecycle.
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
