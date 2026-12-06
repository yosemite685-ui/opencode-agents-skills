# 🧠 Local Ollama models

These `Modelfile`s define the isolated red/blue security agents used by the
`red` and `blue` agents (both disabled by default in `opencode.jsonc`).

| File | Model name | Purpose |
|---|---|---|
| `Modelfile-red` | `red-egy` / red base | offensive-security teacher, isolated lab |
| `Modelfile-red-qwen` | `red-qwen` | red variant on Qwen |
| `Modelfile-red-agent` | `red-agent` | tool-capable red agent (used by `red`) |
| `Modelfile-blue` | `blue-egy` | defensive helper |
| `Modelfile-blue-qwen` | `blue-qwen` | blue variant on Qwen |

## Build

```bash
cd models/ollama

# pick a base already pulled locally, e.g. qwen2.5-coder:14b
ollama create red-agent  -f Modelfile-red-agent
ollama create blue-agent -f Modelfile-blue
ollama create red-egy    -f Modelfile-red
ollama create blue-egy   -f Modelfile-blue
ollama list
```

Then `ollama serve` must be running on `127.0.0.1:11434` for the `ollama-local`
provider in `opencode.jsonc`.

## Safety

The red agents are prompt-scoped to an **isolated lab**. They refuse real
targets and are disabled on shared/remote deployments. Keep that boundary.
