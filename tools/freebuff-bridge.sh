#!/usr/bin/env bash
# ============================================================================
# freebuff-bridge.sh — Drive the freebuff TUI through tmux
#
# freebuff (v0.0.160) is interactive-only: no -p/--print mode, no API key.
# This bridge runs `freebuff` inside a dedicated tmux session (real TTY),
# sends prompts via send-keys, and captures responses from the pane.
#
# Usage:
#   freebuff-bridge.sh start [cwd]        # launch session (default cwd: $PWD)
#   freebuff-bridge.sh status             # not-started | login | ready | busy
#   freebuff-bridge.sh login              # print login URL if waiting for login
#   freebuff-bridge.sh ask "<prompt>" [timeout_sec]   # send + wait + capture
#   freebuff-bridge.sh history [lines]    # dump scrollback (default 500)
#   freebuff-bridge.sh reset              # kill session, forget conversation
#   freebuff-bridge.sh stop               # kill session
#
# Session name: freebuff-bridge   Pane: 220x60 (stable capture geometry)
# ============================================================================
set -u

SESSION="freebuff-bridge"
GEOM="-x 220 -y 60"
POLL_SEC=4
STABLE_ROUNDS=2          # consecutive identical captures => done
DEFAULT_TIMEOUT=240
SPINNER_CHARS='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏◐◓◑◒bolt'
BUSY_WORDS='(working|thinking|generating|running|esc to interrupt|interrupt)'

die() { echo "ERROR: $*" >&2; exit 1; }

session_alive() { tmux has-session -t "$SESSION" 2>/dev/null; }

capture() { tmux capture-pane -t "$SESSION" -p 2>/dev/null; }

pane_class() {
    local pane
    pane="$(capture)" || { echo "dead"; return; }
    if echo "$pane" | grep -qE "Press ENTER to login|Open this URL in your browser|Waiting for login"; then
        echo "login"
    elif echo "$pane" | grep -q "Login timed out"; then
        echo "login-error"
    elif echo "$pane" | grep -q "Select project directory"; then
        echo "picker"
    elif echo "$pane" | grep -qiE "$BUSY_WORDS"; then
        echo "busy"
    else
        echo "ready"
    fi
}

strip_spinner() {
    # Remove spinner frames + progress chars so stability checks aren't fooled.
    sed -E "s/[$SPINNER_CHARS]//g" | grep -viE "$BUSY_WORDS"
}

start_session() {
    local cwd="${1:-$PWD}"
    session_alive && { echo "Session '$SESSION' already running (reset first to change cwd)"; return 0; }
    [ -d "$cwd" ] || die "cwd does not exist: $cwd"
    command -v freebuff >/dev/null || die "freebuff not installed (npm i -g freebuff)"
    tmux new-session -d -s "$SESSION" $GEOM -c "$cwd" "freebuff --cwd '$cwd'; exec bash"
    sleep 8
    echo "Started (cwd=$cwd). Status: $(pane_class)"
    case "$(pane_class)" in
        login)  echo "--> Run: freebuff-bridge.sh login" ;;
        picker) echo "--> directory picker shown; freebuff needs an interactive 'Open' click." ;;
    esac
}

show_login() {
    local pane url
    pane="$(capture)" || die "session dead"
    if echo "$pane" | grep -q "Press ENTER to login"; then
        tmux send-keys -t "$SESSION" Enter
        sleep 4
        pane="$(capture)"
    fi
    url="$(echo "$pane" | grep -oE 'https://[^ ]+' | head -1)"
    if [ -n "$url" ]; then
        echo "LOGIN URL (open in browser, then wait ~10s):"
        echo "$url"
    else
        echo "No login URL found. Pane tail:"
        echo "$pane" | grep -vE '^\s*$' | tail -5
    fi
}

ask() {
    local prompt="$1" timeout="${2:-$DEFAULT_TIMEOUT}"
    session_alive || die "session not running — run: freebuff-bridge.sh start"
    local state; state="$(pane_class)"
    case "$state" in
        login)
            echo "LOGIN REQUIRED:"
            show_login
            return 2 ;;
        picker)
            echo "DIRECTORY PICKER shown — freebuff is stuck on 'Select project directory'."
            echo "Fix: stop the session and start it from the project dir: freebuff-bridge.sh reset && freebuff-bridge.sh start \"\$PWD\""
            return 2 ;;
    esac
    [ "$state" = "busy" ] && { echo "WARN: freebuff looks busy; sending anyway." >&2; }

    # Mark the baseline BEFORE sending so we can detect "new" output.
    local baseline
    baseline="$(capture | strip_spinner | tail -3 | tr '\n' '|')"

    # Send literal text then Enter.
    # NOTE: bracketed paste (paste-buffer -p) does NOT land in freebuff's input;
    # send-keys -l types the text literally. Works for long prompts too.
    tmux send-keys -t "$SESSION" -l -- "$prompt"
    sleep 1
    tmux send-keys -t "$SESSION" Enter

    # Poll until output stabilizes (spinner-free, unchanged for STABLE_ROUNDS polls).
    local waited=0 prev="" cur="" stable=0
    sleep 10; waited=10
    while [ "$waited" -lt "$timeout" ]; do
        cur="$(capture | strip_spinner)"
        if [ -n "$prev" ] && [ "$cur" = "$prev" ]; then
            stable=$((stable + 1))
            [ "$stable" -ge "$STABLE_ROUNDS" ] && break
        else
            stable=0
        fi
        prev="$cur"
        sleep "$POLL_SEC"; waited=$((waited + POLL_SEC))
    done

    # Print visible pane minus the echoed prompt line(s) decoration.
    echo "=== FREEBUFF RESPONSE (waited ${waited}s) ==="
    capture | grep -vE '^\s*$' | tail -45
    echo "=== END (if truncated or stale, run: freebuff-bridge.sh history 800) ==="
}

history_dump() {
    session_alive || die "session not running"
    tmux capture-pane -t "$SESSION" -p -S "-${1:-500}" | grep -vE '^\s*$'
}

case "${1:-}" in
    start)   start_session "${2:-}" ;;
    status)  if session_alive; then echo "running: $(pane_class)"; else echo "not-started"; fi ;;
    login)   session_alive || die "session not running — run: freebuff-bridge.sh start"; show_login ;;
    ask)     shift; [ $# -ge 1 ] || die "usage: ask \"<prompt>\" [timeout_sec]"; ask "$1" "${2:-}" ;;
    history) history_dump "${2:-500}" ;;
    reset)   tmux kill-session -t "$SESSION" 2>/dev/null; echo "killed. start again with: freebuff-bridge.sh start" ;;
    stop)    tmux kill-session -t "$SESSION" 2>/dev/null && echo "stopped" || echo "was not running" ;;
    *)       sed -n '2,20p' "$0" ;;
esac
