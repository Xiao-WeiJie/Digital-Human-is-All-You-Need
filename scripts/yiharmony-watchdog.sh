#!/usr/bin/env bash
set -u
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"

frpc_is_running() {
    local pid state
    for pid in $(pgrep -f '[f]rpc .*frpc.toml' 2>/dev/null); do
        state=$(awk '{print $3}' "/proc/$pid/stat" 2>/dev/null || true)
        if [[ -n "$state" && "$state" != "Z" ]]; then
            return 0
        fi
    done
    return 1
}

while true; do
    screen -wipe >/dev/null 2>&1 || true

    if ! pgrep -f '[s]tart_batch_server.py.*--host 127.0.0.1.*--port 8010' >/dev/null; then
        "$SCRIPT_DIR/start_batch_server_screen.sh"
    fi

    if ! frpc_is_running; then
        /root/start-frpc.sh
    fi

    sleep 10
done
