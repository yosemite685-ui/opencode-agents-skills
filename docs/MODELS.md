# 🧠 Models

Top-level default:

```jsonc
"model": "tokenrouter/deepseek/deepseek-v4.1-flash-1017-free"
```

## Agent → model routing

| Agent | Model |
|---|---|
| `build` | `ollama-local/qwen2.5-coder:14b` |
| `architect` | `or3/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `spec-architect` | `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `backend` | `ollama-local/qwen2.5-coder:14b` |
| `frontend` | `ollama-local/qwen2.5-coder:14b` |
| `critic` | `or2/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `implementer` | `ollama-local/qwen2.5-coder:14b` |
| `database` | `or7/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `orchestrator` | `or3/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `performance` | `or4/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `security` | `or6/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `bug-hunt` | `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `image-gen` | `google/gemini-flash-lite-latest` |
| `media-fetcher` | `ollama-local/qwen2.5-coder:14b` |
| `clean-code` | `ollama-local/qwen2.5-coder:14b` |
| `designer` | `tokenrouter/deepseek/deepseek-v4.1-flash-1017-free` |
| `legal-egypt` | `google/gemini-flash-lite-latest` |
| `nour` | `cloudflare-workers-ai/@cf/openai/gpt-oss-120b` |
| `vision-lite` | `cf-vision/llama-3.2-11b-vision` |
| `vision` | `cf-vision/llama-3.2-11b-vision` |
| `devops` | `ollama-local/qwen2.5-coder:14b` |
| `blender-director` | `ollama-local/qwen2.5-coder:14b` |
| `blender-world-architect` | `ollama-local/qwen2.5-coder:14b` |
| `blender-artist` | `ollama-local/qwen2.5-coder:14b` |
| `tester` | `ollama-local/qwen2.5-coder:14b` |
| `video-director` | `tokenrouter/deepseek/deepseek-v4.1-flash-1017-free` |
| `freebuff` | `ollama-local/qwen2.5-coder:7b` |
| `red` | `ollama-local/red-agent` |
| `blue` | `ollama-local/blue-agent` |
| `swarm-worker` | `ollama-local/qwen2.5-coder:14b` |
| `maestro` | `or2/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `scout` | `or5/nvidia/nemotron-3-ultra-550b-a55b:free` |
| `provider-hunter` | `cloudflare-acc2/@cf/openai/gpt-oss-120b` |
| `sentinel` | `ollama-local/qwen2.5-coder:14b` |

> `agents/*.md` also carry a `model:` in frontmatter for some personas. When both
> exist, `opencode.jsonc` wins (config scope > directory scope).

## TokenRouter (local proxy, port 18887)

| Model | Notes |
|---|---|
| `deepseek/deepseek-v4.1-flash-1017-free` | **default**, 128K ctx |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | free, quota-limited |
| `openai/gpt-6.1-sol` | paid, 400K ctx |
| `deepseek/deepseek-v4-pro` | paid, 200K |
| `qwen/qwen3.8-max` | paid, 200K |
| `moonshotai/kimi-k3` | paid, 256K |
| `z-ai/glm-5.2` | paid, 200K |
| `minimax/minimax-m2.7` | paid, 200K |
| `qwen/qwen3-coder-next` | paid, 200K |
| `stealth/union-alpha` | free, currently 404 |
| `z-ai/glm-5.3-free` | free, currently 404 |

TokenRouter keys are **IP-locked**; requests must exit through the SSH tunnel
(`tools/tokenrouter-tunnel.sh`, `127.0.0.1:18890`) — see `docs/TOOLS.md`.

## AgentRouter (local proxy, port 18888)

| Model | Notes |
|---|---|
| `deepseek-v4.1-flash` | 128K, tools |
| `gpt-6.2-sol` | 200K, `/responses` API |

AgentRouter rejects Arabic payloads (`content-blocked`). `tools/agentrouter-proxy.mjs`
translates Arabic → English before forwarding (MyMemory, Gemini fallback, disk cache).

## OpenRouter (7 accounts)

`openrouter` + `or2` … `or7`, each with its own key.
`or2..or7` pin `nvidia/nemotron-3-ultra-550b-a55b:free` (1M ctx).
Primary `openrouter` uses the built-in catalog.

## Cloudflare Workers AI (2 accounts)

- `cloudflare-workers-ai` — built-in catalog (account `CLOUDFLARE_ACCOUNT_ID`).
- `cloudflare-acc2` — explicit: `@cf/openai/gpt-oss-120b`,
  `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, `@cf/qwen/qwen3-30b-a3b-fp8` (128–131K ctx).

## NVIDIA NIM

`https://integrate.api.nvidia.com/v1`, 12 models, notably:

- `nvidia/nemotron-3-ultra-550b-a55b` — 1M ctx
- `nvidia/nemotron-3.5-super-vl-120b-a12b` — vision
- `z-ai/glm-5.3-flash`, `minimaxai/minimax-m3.1-flash` — 1M ctx
- `nvidia/llama-3.1-nemotron-safety-guard-8b-v3` — safety classifier

## Groq / Google

Built-in catalogs, no explicit `models` block. `google/gemini-flash-lite-latest`
is used for image/legal agents. Groq's free tier has a low ITPM ceiling
(~7K) — large agent prompts can be rejected; keep it for short calls only.

## Ollama (local, port 11434)

| Model | Size / use |
|---|---|
| `qwen2.5-coder:14b` | workhorse for code agents |
| `qwen2.5-coder:7b` | freebuff, light tasks |
| `qwen3:4b-instruct` | fast local |
| `llama3.1:8b` | general |
| `GFalcon-UA/dolphin3-r1-mistral` | 24B chat |
| `red-egy`, `red-agent` | offensive-security lab |
| `blue-egy`, `blue-agent` | defensive lab |

Build the red/blue models from `models/ollama/Modelfile-*`:

```bash
ollama create red-agent -f models/ollama/Modelfile-red-agent
ollama create blue-agent -f models/ollama/Modelfile-blue
```

## cf-vision (local shim, port 8799)

| Model | Ctx |
|---|---|
| `llama-3.2-11b-vision` | 32K |
| `moondream` | 8K |

The shim exposes an OpenAI-compatible `/v1`; `vision` and `vision-lite` use it.
