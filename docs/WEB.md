# 🌐 OpenCode Web

This repository works on OpenCode Web as well as Desktop/CLI. OpenCode reads
configuration from the project directory (`.opencode/`) and from the global
config directory (`~/.config/opencode/`). Web builds usually have no writable
`$HOME`, so the **project-scope layout is the reliable path**.

## 1. What works unchanged

| Item | Works on Web? | Notes |
|---|---|---|
| `agents/*.md` | ✅ | plain markdown + frontmatter |
| `commands/*.md` | ✅ | slash commands |
| `skills/*/SKILL.md` | ✅ | text only |
| `AGENTS.md` | ✅ | loaded as project instructions |
| `.opencode/` symlinks | ✅* | `*` only if the host preserves symlinks |
| `opencode.jsonc` providers | ⚠️ | cloud providers only |
| `tools/*.mjs` | ⚠️ | only if the sandbox can run Node and reach your services |
| `models/ollama/*` | ❌ | requires a local Ollama daemon |
| `cf-vision`, `agentrouter`, `tokenrouter` | ❌ | `127.0.0.1` services |

## 2. Recommended setup

```
1. Clone/import this repo.
2. Copy .env.example -> .env and fill the cloud keys:
      GROQ_API_KEY, GOOGLE_API_KEY, OPENROUTER_API_KEY(+2..7),
      CLOUDFLARE_API_KEY, CLOUDFLARE_ACCOUNT_ID,
      CLOUDFLARE_ACC2_API_KEY, CLOUDFLARE_ACC2_ACCOUNT_ID,
      NVIDIA_API_KEY
3. In opencode.jsonc, replace agents that point at local providers:
      ollama-local/*     -> groq/<model>  or  cloudflare-acc2/@cf/openai/gpt-oss-120b
      cf-vision/*        -> google/gemini-flash-lite-latest   (vision)
      tokenrouter/*      -> openrouter/<model>
      agentrouter/*      -> openrouter/<model>
4. Switch the top-level "model" to a cloud model:
      "model": "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free"
```

If the platform does **not** preserve symlinks, replace `.opencode/agent` etc.
with real directories (or just point the web workspace at the repository root,
where `agents/`, `commands/`, `skills/` already exist).

## 3. Minimal cloud-only `opencode.jsonc`

If you only need agents/skills/commands on Web and don't care about the local
router stack, replace `opencode.jsonc` with:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free",
  "permission": "allow",
  "provider": {
    "openrouter": { "options": { "apiKey": "{env:OPENROUTER_API_KEY}" } },
    "google":     { "options": { "apiKey": "{env:GOOGLE_API_KEY}" } },
    "groq":       { "options": { "apiKey": "{env:GROQ_API_KEY}" } },
    "cloudflare-acc2": {
      "options": {
        "apiKey": "{env:CLOUDFLARE_ACC2_API_KEY}",
        "baseURL": "https://api.cloudflare.com/client/v4/accounts/{env:CLOUDFLARE_ACC2_ACCOUNT_ID}/ai/v1"
      }
    }
  }
}
```

All 32 agents and 179 skills still load — they are plain files.

## 4. Agent overrides for Web

The 34 entries under `"agent": { … }` in the full config mostly just set
`model`. If you use the minimal config above, OpenCode falls back to the
top-level model for every agent, which is exactly what you want on Web.

Special cases:

- `vision` / `vision-lite` need a vision model → `google/gemini-flash-lite-latest`
  or `nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b`.
- `red` / `blue` need the local lab models → disable them (`"disable": true`)
  on Web; they are for isolated local lab use only.
- `image-gen` → `google/gemini-flash-lite-latest` (image-capable) or keep
  Cloudflare Workers AI.

## 5. Skills with binary assets

`skills/motionmaxxing/docs/media/` (~19 MB) and the skill's nested `.git` are
excluded from the repo. The skill code, scripts and docs are included, so it
runs; only the demo GIFs/MP4s are missing.

`skills/stick-figure/engine/template/audio/vo_kokoro.wav` **is** included (1 MB)
because the engine expects it.

## 6. Verifying a Web deployment

```bash
# in the workspace
ls .opencode/agent .opencode/skills | head
node scripts/verify.sh 2>/dev/null || ./scripts/verify.sh
```

Then, in OpenCode, run `opencode agent list` (Desktop/CLI) or open the agent
picker (Web) and confirm the 32 agents and 179 skills appear.

## 7. Self-hosted Web server (opencode.waeyuk.com)

The hosted Web instance does **not** read your Mac's `~/.config/opencode`.
It runs `opencode serve` on its own machine, so skills must be copied to the
server's global config directory and the service restarted:

```bash
# from your machine (adapt host, service name and paths)
rsync -az --delete \
  --exclude='.git' --exclude='docs/media' --exclude='.DS_Store' \
  ~/.config/opencode/skills/ HOST:/root/.config/opencode/skills/

ssh HOST 'systemctl restart opencode-web.service'

# verify (the login/password are the server's OpenCode credentials)
ssh HOST 'curl -s -u "$OPENCODE_SERVER_USERNAME:$OPENCODE_SERVER_PASSWORD" \
  http://127.0.0.1:4096/api/skill | python3 -c "import sys,json;print(len(json.load(sys.stdin)["data"]))"'
```

Notes:

- v2 scans both the **global** config dir (`~/.config/opencode/skills`) and the
  **project** dir (`<project>/.opencode/skills`) for the location it serves.
  Copy into the global dir to make the skills available to every session.
- The API returns the merged list (global + project + `.agents/skills` +
  built-ins), so the count can legitimately exceed 179.
- After the restart, the browser tab needs a reload (`Ctrl/Cmd+R`) to fetch
  the new skill list.
- A skill with invalid frontmatter (e.g. a duplicated YAML key) is skipped
  silently by v2. Keep frontmatter keys unique at every level.
