#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory}"

[[ -f "$RUNTIME_DIR/scripts/default-capture.mjs" ]] || { echo "Capture runtime not found: $RUNTIME_DIR/scripts/default-capture.mjs" >&2; exit 1; }
# Evidence must not be written into the source tree.
project_real="$(realpath "$PROJECT_DIR")"
capture_real="$(realpath -m "$CAPTURE_DIR")"
case "$capture_real/" in
  "$project_real/"*) echo "CAPTURE_DIR must be outside the project source tree." >&2; exit 1 ;;
esac
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
export RUNTIME_DIR CAPTURE_URL CAPTURE_DIR

# The runtime opens the supplied URL in Chromium, waits for loaded/rendered
# content, captures desktop and mobile, and closes its browser before returning.
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
[[ -s "$CAPTURE_DIR/final-desktop.png" ]] || { echo "Desktop screenshot was not created." >&2; exit 1; }
[[ -s "$CAPTURE_DIR/final-mobile.png" ]] || { echo "Mobile screenshot was not created." >&2; exit 1; }
