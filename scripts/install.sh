#!/usr/bin/env bash
# ============================================================================
#  install.sh — link this repository into your global OpenCode config dir
#
#  Usage:
#     ./scripts/install.sh              # link agents/commands/skills/tools
#     ./scripts/install.sh --copy       # copy files instead of symlinking
#     ./scripts/install.sh --config     # also install opencode.jsonc
#     ./scripts/install.sh --force      # replace existing entries (backed up)
#
#  Everything that already exists is moved to
#     ~/.config/opencode/.backup-<timestamp>/
#  so nothing is ever silently destroyed.
# ============================================================================
set -euo pipefail

OC_DIR="${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="link"
FORCE=0

for arg in "$@"; do
  case "$arg" in
    --copy)   MODE="copy" ;;
    --config) CFG=1 ;;
    --force)  FORCE=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown option: $arg" >&2; exit 1 ;;
  esac
done

TS="$(date +%Y%m%d-%H%M%S)"
BACKUP="$OC_DIR/.backup-$TS"
mkdir -p "$OC_DIR"

backup_and_remove() {
  local target="$1"
  [ -e "$target" ] || [ -L "$target" ] || return 0
  if [ "$FORCE" -eq 0 ]; then
    echo "!! $target already exists — rerun with --force to replace it (will be backed up)" >&2
    exit 1
  fi
  mkdir -p "$BACKUP"
  mv "$target" "$BACKUP/"
  echo "   backed up $target -> $BACKUP/"
}

install_dir() {
  local name="$1"   # agents | commands | skills | tools
  local src="$REPO_ROOT/$name"
  local dst="$OC_DIR/$name"
  [ -d "$src" ] || return 0
  backup_and_remove "$dst"
  if [ "$MODE" = "copy" ]; then
    cp -R "$src" "$dst"
    echo "   copied $name"
  else
    ln -s "$src" "$dst"
    echo "   linked $name -> $src"
  fi
}

echo "→ OpenCode config dir: $OC_DIR"
echo "→ repository:          $REPO_ROOT"
echo "→ mode:                $MODE"

install_dir agents
install_dir commands
install_dir skills
install_dir tools

# also expose the singular names OpenCode accepts
for pair in "agent:agents" "command:commands" "skill:skills"; do
  s="${pair%%:*}"; p="${pair##*:}"
  [ -e "$OC_DIR/$p" ] || continue
  [ -e "$OC_DIR/$s" ] || [ -L "$OC_DIR/$s" ] || ln -s "$p" "$OC_DIR/$s"
done

if [ "${CFG:-0}" = "1" ]; then
  backup_and_remove "$OC_DIR/opencode.jsonc"
  cp "$REPO_ROOT/opencode.jsonc" "$OC_DIR/opencode.jsonc"
  echo "   installed opencode.jsonc"
  if [ ! -f "$OC_DIR/.env" ] && [ -f "$REPO_ROOT/.env.example" ]; then
    cp "$REPO_ROOT/.env.example" "$OC_DIR/.env"
    echo "   created $OC_DIR/.env from .env.example — fill in your keys"
  fi
fi

echo "✔ done"
[ -d "$BACKUP" ] && echo "  backups: $BACKUP"
