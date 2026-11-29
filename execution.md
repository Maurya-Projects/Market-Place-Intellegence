# Skill Execution Guide

How to use the three installed skill packs **in their own way**.  
Always pair with **`WORKFLOW.md`** (master) and **`instruction.md`**.

Skill files live at: `.cursor/skills/<name>/SKILL.md` (junction → `.agents/skills/`).

---

## Default stack (every coding command)

Unless the user overrides, run this stack on **every** coding request:

1. **Karpathy** — assume / clarify / simplify / surgical / verify  
2. **Ponytail `full`** — smallest complete change; name skips + risks at the end  
3. **GSD** — only when the work is a phase, milestone, ship, onboard, or named `/gsd-*` flow

---

## 1. Ponytail (lazy senior mode)

**Source:** https://github.com/DietrichGebert/ponytail.git  
**Way of working:** least new code that fully solves the task; reuse existing code / stdlib / installed deps first; never cut security, validation, a11y, or requested behavior.

### When to activate which skill

| User says / intent | Skill to load | Action |
|--------------------|---------------|--------|
| Any coding task (default) | `ponytail` | Apply `full` level unless told `lite` / `ultra` / `off` |
| "ponytail", "be lazy", "yagni", "simplest", "over-engineered" | `ponytail` | Activate / keep mode |
| "ponytail lite/full/ultra" | `ponytail` | Switch level |
| "stop ponytail", "normal mode", "ponytail off" | `ponytail` | Deactivate lazy mode only; Karpathy still applies |
| Review this / PR / last commit / is this bloated | `ponytail-review` | Diff-connected quality review |
| Audit whole repo / find bloat / what to delete | `ponytail-audit` | Ranked repo audit (no edits) |
| Ponytail debt / list shortcuts | `ponytail-debt` | Harvest `shortcut:` comments |
| Ponytail gain / impact | `ponytail-gain` | Show measured savings |
| Ponytail help / how do I use ponytail | `ponytail-help` | Show reference card only |

### Execution steps (ponytail)

1. Read `.cursor/skills/ponytail/SKILL.md` (or the specific `ponytail-*` skill).
2. Before writing: map callers, tests, fixtures, config, exports; define scope.
3. Pick the first option that fully works: skip unnecessary → reuse repo → stdlib/platform → installed dep → one-liner → minimum code.
4. Finish every part the change needs (including broken callers/tests).
5. Non-trivial logic gets a small test/assert. Known limits: `shortcut: <limit>, <when to upgrade>`.
6. Reply ends with 1–2 lines: skipped checks + risks.

---

## 2. Andrej Karpathy Skills (behavioral guidelines)

**Source:** https://github.com/multica-ai/andrej-karpathy-skills.git  
**Way of working:** reduce LLM coding pitfalls — wrong assumptions, overcomplication, drive-by edits, vague “done”.

### Always-on principles (load `karpathy-guidelines`)

| Principle | Do this |
|-----------|---------|
| **Think Before Coding** | State assumptions; ask when unclear; surface tradeoffs; push back on worse designs |
| **Simplicity First** | Minimum code; no speculative features/abstractions/config |
| **Surgical Changes** | Touch only what the request requires; clean only your orphans |
| **Goal-Driven Execution** | Turn tasks into verifiable goals; brief plan with `→ verify:` checks; loop until verified |

### When to emphasize

| Intent | Emphasis |
|--------|----------|
| Ambiguous request | Think Before Coding — ask before coding |
| Feature / fix / refactor | All four principles |
| Review / critique | Simplicity + Surgical |
| Multi-step work | Goal-Driven plan with verify steps |

**Rule file (always applied):** `.cursor/rules/karpathy-guidelines.mdc`  
**Skill file:** `.cursor/skills/karpathy-guidelines/SKILL.md`

---

## 3. GSD Core — Git. Ship. Done.

**Source:** https://github.com/open-gsd/gsd-core.git  
**Way of working:** spec-driven phase loop with fresh-context execution. Heavy research/plan/execute work follows GSD artifacts under `.planning/` when that workflow is active.

### Core phase loop

```
discuss → plan → execute → verify → ship
```

(Often preceded by `spec` for what a phase delivers.)

### When to activate which skill

| User says / intent | Skill | Notes |
|--------------------|-------|-------|
| New greenfield GSD project | `gsd-new-project` | Creates `.planning/` artifacts |
| Existing repo first-time GSD | `gsd-onboard` | Brownfield onboarding |
| Map / explore codebase for GSD | `gsd-map-codebase`, `gsd-explore` | Prefer before planning on unfamiliar code |
| Spec what phase N delivers | `gsd-spec-phase` | Before discuss |
| Discuss phase decisions | `gsd-discuss-phase` | Capture decisions before plan |
| Plan phase N | `gsd-plan-phase` | Research + decompose |
| Execute phase N | `gsd-execute-phase` | Run plans (waves) |
| Verify work / UAT | `gsd-verify-work`, `gsd-audit-uat` | Before ship |
| Ship phase / PR | `gsd-ship`, `gsd-pr-branch` | After verification |
| Small one-off GSD task | `gsd-quick` / `gsd-quick-batch` | Not a full milestone |
| Progress / next / resume / pause | `gsd-progress`, `gsd-next`, `gsd-resume-work`, `gsd-pause-work` | Session navigation |
| Debug / review / health | `gsd-debug`, `gsd-review`, `gsd-code-review`, `gsd-health` | Diagnostics |
| Help / settings / update | `gsd-help`, `gsd-settings`, `gsd-update` | Meta |
| User names `/gsd-<name>` | matching `gsd-<name>` skill | Follow that skill’s `SKILL.md` exactly |

Full command reference for GSD lives in the upstream docs; for any named `/gsd-*` command, **open that skill’s `SKILL.md` and follow it**.

### Execution steps (GSD)

1. Detect if the user wants GSD workflow (explicit `/gsd-*`, milestone, phase, ship, onboard) vs a normal small coding change.
2. For normal small changes: **do not** force a full GSD milestone — use Karpathy + Ponytail; optionally `gsd-quick` if structured quick-task tracking helps.
3. For GSD flows: load the matching `.cursor/skills/gsd-*/SKILL.md` and produce/update the artifacts that skill defines (e.g. `.planning/STATE.md`, phase plans, verification).
4. Never mark a phase shipped without the skill’s verification gates.

---

## Routing cheat sheet

| User command type | Primary | Always also |
|-------------------|---------|-------------|
| Implement / fix / refactor | `ponytail` | `karpathy-guidelines` |
| Code review of a change | `ponytail-review` | `karpathy-guidelines` |
| Whole-repo audit | `ponytail-audit` | `karpathy-guidelines` |
| Ambiguous product ask | `karpathy-guidelines` (clarify) then `ponytail` | — |
| “Ship it” / PR / milestone / phase | matching `gsd-*` | Karpathy + Ponytail during code edits |
| Explicit skill name | that skill’s `SKILL.md` | Do not substitute |

---

## Verify skills are installed

```powershell
pnpm exec skills list
# Expect: ponytail*, karpathy-guidelines, gsd-* under project scope
```

If missing, run `pnpm skills:install` (see `package.json` / `instruction.md`).
