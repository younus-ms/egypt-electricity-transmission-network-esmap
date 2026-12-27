#!/usr/bin/env bash
# Serve the app locally. Everything runs in the browser; there is no backend.
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8000}"
echo "Serving egypt-electricity-transmission-network-esmap on http://localhost:$PORT/"
echo "Open http://localhost:$PORT/app/Egypt-Transmission-Network.html in your browser."
python3 -m http.server "$PORT"
