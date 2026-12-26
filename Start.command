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
if [[ -z "${SARVAM_API_KEY:-}" ]] && ! "$PY" -c 'from dotenv import dotenv_values; exit(not bool((dotenv_values("backend/.env").get("SARVAM_API_KEY") or "").strip()))'; then
  if [[ -t 0 ]]; then
    echo "For live coaching, paste a fresh Sarvam key below. Input stays hidden."
    echo "Press Return without a key to use local mode."
    read -rs 'SARVAM_API_KEY?Sarvam key: ' || SARVAM_API_KEY=""
    echo
    if [[ -n "$SARVAM_API_KEY" ]]; then
      export SARVAM_API_KEY
      echo "Key loaded for this launch only."
    fi
  fi
fi
echo "Open http://127.0.0.1:8000 in your browser. Press Ctrl+C to stop."
exec "$PY" -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
