# `.opencode/` — project-level layout (OpenCode Web + Desktop)

OpenCode reads configuration from a project's `.opencode/` directory as well as
from `~/.config/opencode/`. Both **singular** and **plural** folder names are
supported (`agent` / `agents`, `command` / `commands`, `skill` / `skills`), so
this repo provides both spellings.

Inside this repo the folders are **relative symlinks** to the real content at the
repository root, so there is exactly one copy of every file:

| symlink | points to | contents |
|---|---|---|
| `agent`, `agents` | `../agents` | 32 agent personas (`*.md`) |
| `command`, `commands` | `../commands` | 11 Spec-Kit slash commands (`*.md`) |
| `skill`, `skills` | `../skills` | 179 skills (`<name>/SKILL.md`) + `references/` |

This makes the repository usable in two ways:

1. **OpenCode Desktop / CLI — open this repo as the project.**
   The project-scoped `.opencode/` layout is picked up automatically.

2. **OpenCode Web / any other project.**
   Clone the repo and point OpenCode at it, or run `scripts/install.sh` to link
   the same folders into `~/.config/opencode/` (global scope).

> Symlinked directories are followed by OpenCode (verified with
> `opencode agent list` on v1.19.4).
