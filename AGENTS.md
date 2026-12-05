# MarketPulse AI

Next.js marketplace intelligence app (scrape → price matrix → credits).  
**Agent entry point:** [instruction.md](instruction.md) — call that file; it activates every other stage.

## How to start any turn

```text
Read instruction.md and run it for this task: <your task>
```

## Where things live

| Path | What it holds |
|---|---|
| [instruction.md](instruction.md) | **Entry** — activation chain that stitches all docs + skills |
| [CONTEXT.md](CONTEXT.md) | Workspace contract (factory vs product) |
| [WORKFLOW.md](WORKFLOW.md) | Detailed runbooks + copy-paste prompts (loaded by entry) |
| [execution.md](execution.md) | Skill-pack routing tables (loaded by entry) |
| [prompt.md](prompt.md) | Template A–J picker (loaded by entry) |
| [map/](map/) | System map: nouns, verbs, change-impact |
| `.agents/skills/` / `.cursor/skills/` | Installed skills (`SKILL.md` each) |
| `src/` | App code (Next.js) — source of truth |
| `prisma/` | Schema + migrations |
| `tests/` | Node test suite |
| `scripts/` | Maintenance scripts |

## Route by task (after entry chain)

| If | Go to | Stop at |
|---|---|---|
| Any new chat / coding turn | [instruction.md](instruction.md) | end of its activation chain |
| “what is X” / change impact | [map/AGENTS.md](map/AGENTS.md) | object card or `effects/` |
| auth / billing / scraper / catalog / workspace | `map/objects/<cluster>/` | cited source file |
| Named slash skill | entry stages 0–3, then that `SKILL.md` | skill’s own stop |

## The one rule

Call [instruction.md](instruction.md) first. Load only what the current chain stage names.
