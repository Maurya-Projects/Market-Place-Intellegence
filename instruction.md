# Project Agent Instructions

These instructions are **mandatory** for every Cursor agent turn in this repo.

## Master entrypoint

**Always start with `WORKFLOW.md`.**  
It contains the full boot checklist, task workflows, and copy-paste prompts. This file and `execution.md` are required companions.

## Files that must be followed

| Priority | File | Purpose |
|----------|------|---------|
| 1 | `WORKFLOW.md` | Master workflow, prompts, turn algorithm |
| 2 | `instruction.md` (this file) | Authority order and install rules |
| 3 | `execution.md` | How to pick and run each skill pack |
| 4 | `AGENTS.md` | Short boot pointer |
| 5 | `.cursor/rules/project-skills-routing.mdc` | Always-on skill routing |
| 6 | `.cursor/rules/karpathy-guidelines.mdc` | Always-on coding behavior |
| 7 | `.cursor/skills/<skill-name>/SKILL.md` | Canonical skill procedures |
| 8 | `skills-lock.json` | Installed skill versions — do not invent missing skills |

## Installed skill sources (required)

These three packages are installed into this project. **Use them. Do not ignore them.**

1. **Ponytail** — https://github.com/DietrichGebert/ponytail.git  
   Skills: `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`

2. **Andrej Karpathy Skills** — https://github.com/multica-ai/andrej-karpathy-skills.git  
   Skills / rules: `karpathy-guidelines`

3. **GSD Core** — https://github.com/open-gsd/gsd-core.git  
   Skills: all `gsd-*` skills under `.cursor/skills/` / `.agents/skills/`

## What to do on every user command

1. **Read** `WORKFLOW.md` §0 boot checklist and the matching task workflow.
2. **Read** `execution.md` and apply the routing table for the user’s intent.
3. **Load** the matching skill’s `SKILL.md` from `.cursor/skills/<name>/SKILL.md` and follow it exactly.
4. **Always** apply Karpathy guidelines and Ponytail default mode (`full`) unless the user says otherwise.
5. For multi-step product work, use the **GSD phase loop** via matching `gsd-*` skills.
6. Prefer **smallest complete change**. No speculative features, deps, or refactors.
7. End coding replies with 1–2 lines: what you skipped / did not check, and any risk.

## Reinstall / refresh skills

```powershell
pnpm skills:install
pnpm skills:link
pnpm skills:list
```

## Do not

- Skip `WORKFLOW.md` / `instruction.md` / `execution.md`
- Skip reading a matched skill’s `SKILL.md`
- Over-engineer or expand scope beyond the request
- Touch unrelated files “while you’re here”
- Claim a skill is unavailable when it exists under `.cursor/skills/` or `.agents/skills/`
