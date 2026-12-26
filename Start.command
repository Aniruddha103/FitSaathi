#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
PY=python3
if [[ -x .venv/bin/python ]]; then
  PY="$PWD/.venv/bin/python"
elif [[ -x "$HOME/ml-workspace/.venv/bin/python" ]]; then
  PY="$HOME/ml-workspace/.venv/bin/python"
fi
if ! "$PY" -c 'import uvicorn, fastapi, sarvamai, dotenv' 2>/dev/null; then
  python3 -m venv .venv
  PY="$PWD/.venv/bin/python"
  "$PY" -m pip install -r backend/requirements.txt
fi
if [[ ! -d frontend/node_modules ]]; then (cd frontend && npm ci); fi
(cd frontend && npm run build)
if [[ ! -f backend/.env && -z "${SARVAM_API_KEY:-}" ]]; then
  echo "Local mode. Add a fresh SARVAM_API_KEY to backend/.env for voice and chat."
fi
echo "Open http://127.0.0.1:8000 in your browser. Press Ctrl+C to stop."
exec "$PY" -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
