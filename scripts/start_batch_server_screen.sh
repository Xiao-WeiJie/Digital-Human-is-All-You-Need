#!/usr/bin/env bash
set -euo pipefail

SESSION_NAME="digital-human-batch"
PROJECT_DIR="$(cd -- "$(dirname -- "$0")/.." && pwd)"
PYTHON_BIN="${PYTHON_BIN:-/root/miniconda3/envs/portrait/bin/python}"
LOG_DIR="${PROJECT_DIR}/logs"
LOG_FILE="${LOG_DIR}/batch_server_screen.log"

mkdir -p "${LOG_DIR}"

if screen -list | grep -q "[.]${SESSION_NAME}[[:space:]]"; then
    echo "screen session ${SESSION_NAME} already exists, stopping it first"
    screen -S "${SESSION_NAME}" -X quit
fi

# Only the gateway owns its booking child. Never kill other Node applications.
cd "$PROJECT_DIR"
screen -dmS "$SESSION_NAME" bash -c \
    'exec "$1" start_batch_server.py --host 127.0.0.1 --port 8010 >> "$2" 2>&1' \
    _ "$PYTHON_BIN" "$LOG_FILE"

echo "started screen session: ${SESSION_NAME}"
echo "log file: ${LOG_FILE}"
echo "attach command: screen -r ${SESSION_NAME}"
