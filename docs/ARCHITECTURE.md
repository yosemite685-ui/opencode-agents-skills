# 🏗️ Architecture

## 1. How OpenCode resolves configuration

OpenCode merges configuration from several scopes. Highest priority wins:

```
1. CLI flags                       (--model, --agent …)
2. Project config                  <project>/opencode.json[c]
3. Project directories             <project>/.opencode/{agent,agents}/**/*.md
                                   <project>/.opencode/{command,commands}/**/*.md
                                   <project>/.opencode/{skill,skills}/<name>/SKILL.md
                                   <project>/.opencode/{tool,tools}/*.{js,ts}
                                   <project>/.opencode/{plugin,plugins}/*.{js,ts}
4. Global config                   ~/.config/opencode/opencode.json[c]
5. Global directories              ~/.config/opencode/{agent,agents}/**/*.md
                                   ~/.config/opencode/{command,commands}/**/*.md
                                   ~/.config/opencode/{skill,skills}/<name>/SKILL.md
6. Built-in agents/skills          build, plan, explore, general, summary, title, compaction …
```

Both **singular and plural** directory names are read (verified against
OpenCode 1.19.4 with `opencode agent list`). That is why this repo ships both
spellings in `.opencode/` as relative symlinks to the single real copy.

## 2. Repository layout

```
.
├── AGENTS.md          master rules (loaded in every session)
├── opencode.jsonc     providers + models + agent overrides + MCP
├── .env.example       every {env:VAR} used by opencode.jsonc
├── agents/            32 personas — frontmatter (description, mode, model, tools)
├── commands/          11 Spec-Kit slash commands
├── skills/            179 skills — <name>/SKILL.md + supporting assets
├── tools/             operational Node/Bash scripts (not auto-loaded plugins)
├── models/ollama/     Modelfiles for local red/blue agents
├── themes/            TUI theme CSS
├── docs/              this documentation
├── scripts/           install.sh, verify.sh
└── .opencode/         project-scope symlinks -> ../agents, ../commands, ../skills
```

## 3. Request flow

```mermaid
flowchart LR
  U[User] -->|prompt| A[Primary agent<br/>build / plan / spec-architect / maestro]
  A -->|task tool| S[Subagent<br/>architect / backend / tester / security …]
  A -->|skills| K[skills/&lt;name&gt;/SKILL.md]
  A -->|MCP| B[Blender MCP<br/>uvx mcp-for-blender]
  A --> P{Provider router}
  P -->|local| O[ollama-local :11434]
  P -->|local proxy| AR[agentrouter :18888]
  P -->|local proxy| TR[tokenrouter :18887]
  P -->|cloud| G[Groq / Google / OpenRouter ×7]
  P -->|cloud| CF[Cloudflare Workers AI ×2]
  P -->|cloud| NV[NVIDIA NIM]
  P -->|vision| CV[cf-vision shim :8799]
```

## 4. Providers

| Provider | Base URL | Explicit models | Auth env |
|---|---|---:|---|
| `groq` | built-in | catalog | `GROQ_API_KEY` |
| `google` | built-in | catalog | `GOOGLE_API_KEY` |
| `openrouter` | built-in | catalog | `OPENROUTER_API_KEY` |
| `or2` … `or7` | `https://openrouter.ai/api/v1` | 1 each | `OPENROUTER_KEY_2..7` |
| `cloudflare-workers-ai` | `api.cloudflare.com/.../{account}/ai/v1` | catalog | `CLOUDFLARE_API_KEY` + `CLOUDFLARE_ACCOUNT_ID` |
| `cloudflare-acc2` | same, second account | 3 | `CLOUDFLARE_ACC2_API_KEY` + `CLOUDFLARE_ACC2_ACCOUNT_ID` |
| `nvidia` | `https://integrate.api.nvidia.com/v1` | 12 | `NVIDIA_API_KEY` |
| `cf-vision` | `http://127.0.0.1:8799/v1` | 2 | `CF_VISION_API_KEY` (dummy ok) |
| `ollama-local` | `http://localhost:11434/v1` | 9 | — |
| `agentrouter` | `http://127.0.0.1:18888/v1` | 2 | `AGENTROUTER_API_KEY` |
| `tokenrouter` | `http://127.0.0.1:18887/v1` | 11 | `TOKENROUTER_API_KEY` |

**45 explicit model definitions** in total; `groq`, `google`, `openrouter` and
`cloudflare-workers-ai` primarily use each provider's built-in catalog.

## 5. Local services

Four providers depend on processes on `127.0.0.1`. Start them with the scripts
in `tools/`:

| Port | Service | Script |
|---:|---|---|
| 8799 | Cloudflare vision shim (OpenAI-compatible) | (external shim; `cf-vision` provider) |
| 11434 | Ollama | `ollama serve` |
| 18888 | AgentRouter proxy + AR→EN translation | `tools/agentrouter-proxy.mjs` |
| 18887/18889/18890 | TokenRouter proxy over SSH tunnel | `tools/tokenrouter-proxy.mjs` + `tools/tokenrouter-tunnel.sh` |

If a service is down, the provider fails on first request. Replace the model in
`opencode.jsonc` with a cloud model, or start the service.

## 6. MCP

```jsonc
"mcp": {
  "blender": {
    "type": "local",
    "command": ["/Users/<you>/.local/bin/uvx", "mcp-for-blender"],
    "enabled": true
  }
}
```

The absolute `uvx` path must be adjusted for each machine (`which uvx`).
Blender agents rely on `get_scene_info`, `execute_blender_code`, `look`.

## 7. Permissions

```jsonc
"permission": "allow"
```

All tools are auto-approved. For a safer setup replace with per-tool rules
(`edit: ask`, `bash: ask`, …). See OpenCode docs for the permission schema.

## 8. Secrets

`opencode.jsonc` never contains a key. Every credential is
`{env:NAME}`, resolved by OpenCode from the process environment and `.env`.
Cloudflare account IDs are placeholders too:

```jsonc
"baseURL": "https://api.cloudflare.com/client/v4/accounts/{env:CLOUDFLARE_ACCOUNT_ID}/ai/v1"
```
