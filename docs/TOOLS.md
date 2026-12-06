# 🔧 Tools

Everything in `tools/` is a standalone Node/Bash script. None of them are
OpenCode plugins or auto-registered tools — they are run manually, by an agent
through `bash`, or by an `automation` job.

Set `OPENCODE_CONFIG_DIR` if your config is not at `~/.config/opencode`.

```bash
export OPENCODE_CONFIG_DIR="$HOME/.config/opencode"   # default
chmod +x tools/*.sh
```

---

## `wc-doctor.mjs` — stack health check

```bash
node tools/wc-doctor.mjs
```

Checks: config parses, providers reachable, state files present, swarm registry
sane. Exit `0` healthy / `1` warnings / `2` fatal.

## `wc-model-sync.mjs` — model health + load balancing

```bash
node tools/wc-model-sync.mjs            # probe, echo, write opencode.jsonc
node tools/wc-model-sync.mjs --probe    # health only
node tools/wc-model-sync.mjs --rotate <agent>
```

Probes every free model, redistributes agents across healthy providers, writes
`wc-model-state.json` + `opencode.jsonc`. On a managed machine this is the only
allowed writer of `agent.model`.

## `wc-session-guardian.mjs` — session supervisor

```bash
node tools/wc-session-guardian.mjs --managed
node tools/wc-session-guardian.mjs --all --stall-min 15
```

- kills a session that produced no parts for > 30 minutes,
- quarantines sessions idle > 12 h instead of restarting them forever,
- rotates the model when a provider quota dies.

## `wc-swarm.mjs` — parallel task grid

```bash
node tools/wc-swarm.mjs plan
node tools/wc-swarm.mjs enqueue --task "..." --lanes 6 --dir /path/to/project
node tools/wc-swarm.mjs run --concurrency 4
node tools/wc-swarm.mjs status
```

Registry, slots, results and logs live under `~/.config/opencode/wc-swarm/`.
`swarm-worker` handles exactly one slot and exits.

## `wc-hunt-providers.mjs` — key/model discovery

```bash
node tools/wc-hunt-providers.mjs scan
```

Scans the machine for unused API keys (regex matched, never printed in full) and
searches the web for free coding-model providers. Valid providers are added via
`wc-model-sync.mjs`.

## `agentrouter-proxy.mjs` — AgentRouter bridge (port 18888)

```bash
AGENTROUTER_API_KEY=sk-... node tools/agentrouter-proxy.mjs
```

OpenAI-compatible proxy to `https://agentrouter.org/v1`. Adds the headers
AgentRouter expects and translates any Arabic text in the payload to English
(MyMemory → Gemini fallback, cached in `wc-translate-cache.json`) because the
upstream rejects Arabic with `content-blocked`.

Used by the `agentrouter` provider.

## `agentrouter-chat-bridge.mjs` — chat bridge

Thin wrapper used to drive a chat completion through the proxy for scripts and
automations that expect a plain request/response.

## `tokenrouter-proxy.mjs` — TokenRouter bridge (port 18887/18889)

```bash
TOKENROUTER_API_KEY=sk-... node tools/tokenrouter-proxy.mjs
```

TokenRouter keys are allowlisted by source IP. The proxy forwards to
`https://api.tokenrouter.com` over a local TLS tunnel (`127.0.0.1:18890`) that a
stable-IP host opens. Required whenever the local ISP address changes.

## `tokenrouter-tunnel.sh` — stable egress

```bash
./tools/tokenrouter-tunnel.sh
```

Keeps `127.0.0.1:18890 → stable-host → api.tokenrouter.com:443` alive. The host
is configured at the top of the script — replace it with your own.

## `freebuff-bridge.sh` — Freebuff TUI via tmux

```bash
./tools/freebuff-bridge.sh "your question"
```

`freebuff` is interactive-only (no `-p`, no API key). The bridge starts it in a
dedicated tmux session, sends the prompt, captures the reply. Slow (~30s+) but
free. Backs the `freebuff` agent.

---

## Related scripts (repo root)

| Script | Purpose |
|---|---|
| `scripts/install.sh` | link/copy this repo into `~/.config/opencode` |
| `scripts/verify.sh` | secret scan + JSONC validity + counts |

## Automation wiring (examples)

```bash
# daily provider hunt at 06:30
opencode automation create --cron "30 6 * * *" --command "node $OPENCODE_CONFIG_DIR/bin/wc-hunt-providers.mjs scan"

# session guardian every 5 minutes
opencode automation create --cron "*/5 * * * *" --command "node $OPENCODE_CONFIG_DIR/bin/wc-session-guardian.mjs --all --stall-min 15"
```
