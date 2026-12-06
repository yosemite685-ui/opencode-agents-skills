# 🔄 Workflows

## 1. Spec-Driven Development (default)

```
1. Spec     →  /speckit.specify [feature]     spec-architect
2. Clarify  →  /speckit.clarify               spec-architect
3. Plan     →  /speckit.plan                  spec-architect + architect
4. Tasks    →  /speckit.tasks                 spec-architect
5. Design   →  UI/UX + architecture           designer + architect
6. Build    →  frontend + backend             implementer
7. Test     →  unit/integration/E2E           tester
8. Security →  threat model + pentest         security / bug-hunt
9. Deploy   →  CI/CD + infra                  devops
10. Update  →  mark spec Completed + changelog spec-architect
```

Rule: **no production code before an approved spec.** Every feature gets
`specs/active/<feature>/{spec,plan,tasks}.md`, then moves to `specs/archived/`.

## 2. Agent team

```mermaid
flowchart TD
  M[maestro / orchestrator] --> SA[spec-architect]
  SA --> AR[architect]
  AR --> IM[implementer]
  IM --> FE[frontend] & BE[backend]
  FE & BE --> T[tester]
  T --> SEC[security / bug-hunt]
  SEC --> DB[database] & PF[performance] & CC[clean-code]
  CC --> CR[critic]
  CR --> DV[devops]
  V[vision] -.UI-QA.-> FE
  L[legal-egypt] -.policy.-> SA
```

Auto-routing rules (from `AGENTS.md`):

| Trigger | Agent |
|---|---|
| Image file on disk / "analyze this screenshot" | `vision` |
| Visual check of a UI after a change | `vision` |
| Unit/integration/E2E tests | `tester` |
| Vulnerabilities, permissions, threat model | `security` / `bug-hunt` |
| Schema, queries, data integrity | `database` |
| Maintainability, refactor | `clean-code` |
| Speed, bundles, queries, memory | `performance` |

`vision` refuses non-visual work and hands it back to the right agent.

## 3. Guard skills (quality gate)

Before delivering any diff:

| Producer | Guard(s) |
|---|---|
| backend / frontend / implementer | `clean-code-guard` + `test-guard` (+ `wp-guard`/`woo-guard` for WP/Woo) |
| tester | `test-guard` |
| clean-code | `clean-code-guard` |
| security / bug-hunt | `wp-guard` + `woo-guard` |
| docs (spec/architect/orchestrator/critic/designer) | `docs-guard` |

Must-fix findings are fixed before hand-off.

## 4. WC Swarm (parallel grid)

`tools/wc-swarm.mjs` builds a lane registry and runs independent work units.

```bash
node tools/wc-swarm.mjs plan
node tools/wc-swarm.mjs enqueue --task "..." --lanes 6 --dir /path/to/project
node tools/wc-swarm.mjs run --concurrency 4
node tools/wc-swarm.mjs status
```

State lives in `~/.config/opencode/wc-swarm/{registry,slots,results,logs}`.
Each `swarm-worker` executes exactly one slot, writes a result, and exits.

## 5. Model health & routing

`tools/wc-model-sync.mjs` is the single source of truth for model assignment:

```bash
node tools/wc-model-sync.mjs            # probe + rebalance + write config
node tools/wc-model-sync.mjs --probe    # health check only
node tools/wc-model-sync.mjs --rotate <agent>
```

Never hand-edit `agent.model` in `opencode.jsonc` on a managed machine — the
sync script overwrites it. On this repo the assignments are already written, so
manual editing is fine for forks.

## 6. Session supervision

`tools/wc-session-guardian.mjs`:

- detects stalled sessions (no new parts for > 30 min),
- refuses to restart sessions idle for > 12 h (quarantines instead of looping),
- switches model when a provider quota is exhausted.

```bash
node tools/wc-session-guardian.mjs --managed
node tools/wc-session-guardian.mjs --all --stall-min 15
```

## 7. Health check

```bash
node tools/wc-doctor.mjs
```

Exit codes: `0` healthy, `1` warnings, `2` fatal. Run after any config change.

## 8. Provider discovery

```bash
node tools/wc-hunt-providers.mjs scan
```

Scans the machine for unused keys (regex only — never prints them) and searches
the web for free model providers. Valid findings are added through
`wc-model-sync.mjs`, which rewrites `opencode.jsonc`.

## 9. Rules that bite

1. No code without a spec.
2. Tests are mandatory; a task is not done until they pass.
3. Security review for anything sensitive.
4. Test accounts/rows must be deleted after the task.
5. Never modify real user data without explicit owner approval.
6. Guard skills run on every delivered diff.
7. Never commit `.env`, keys, or passwords.
