#!/usr/bin/env bash
# ============================================================================
#  verify.sh — sanity checks before publishing
#   1. no secrets leaked into tracked files
#   2. opencode.jsonc parses as JSON(C)
#   3. expected counts of agents / commands / skills
# ============================================================================
set -uo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fail=0

echo "── secret scan ─────────────────────────────────────────────"
if grep -rnE \
  'github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{20,}|sk-or-v1-[a-f0-9]{40,}|gsk_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|nvapi-[A-Za-z0-9_-]{20,}|cfat_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{32,}|MR\.English[0-9]+|Waeyuk@[0-9]' \
  --exclude-dir=.git --exclude-dir=node_modules . >/dev/null 2>&1; then
  echo "✗ potential secret found:"
  grep -rnE \
    'github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{20,}|sk-or-v1-[a-f0-9]{40,}|gsk_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|nvapi-[A-Za-z0-9_-]{20,}|cfat_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{32,}|MR\.English[0-9]+|Waeyuk@[0-9]' \
    --exclude-dir=.git --exclude-dir=node_modules . | head -10
  fail=1
else
  echo "✓ clean"
fi

echo "── opencode.jsonc ──────────────────────────────────────────"
python3 - <<'PY'
import json, re, sys
s = open("opencode.jsonc", encoding="utf-8").read()
t = "\n".join(l for l in s.split("\n") if not re.match(r"^\s*//", l))
d = json.loads(t)
print(f"✓ valid JSONC — {len(d.get('provider', {}))} providers, {len(d.get('agent', {}))} agents")
PY
[ $? -ne 0 ] && fail=1

echo "── content counts ──────────────────────────────────────────"
printf "  agents   : %s\n" "$(find agents -name '*.md' | wc -l | tr -d ' ')"
printf "  commands : %s\n" "$(find commands -name '*.md' | wc -l | tr -d ' ')"
printf "  skills   : %s\n" "$(find skills -name SKILL.md | wc -l | tr -d ' ')"
printf "  tools    : %s\n" "$(find tools -type f | wc -l | tr -d ' ')"

exit $fail
