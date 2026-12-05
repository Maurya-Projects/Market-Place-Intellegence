# Skill Execution Guide

How to use the installed skill packs **in their own way**.  
**Loaded by [`instruction.md`](instruction.md) at activation stage 5.**  
Entry is always `instruction.md`; this file is the router table inside that chain (with `WORKFLOW.md` + `prompt.md`).

Skill files live at: `.cursor/skills/<name>/SKILL.md` (junction → `.agents/skills/`).

Also installed: **ICM Architect** (`icm-architect`) for system-map / workspace structure work — activated from `instruction.md` stage 9 when relevant.

---

## Default stack (every coding command)

Unless the user overrides, run this stack on **every** coding request (same as `instruction.md` stage 3):

1. **Superpowers** — `using-superpowers` first, then the matching process skill (see §Superpowers)
2. **Karpathy** — assume / clarify / simplify / surgical / verify  
3. **Ponytail `full`** — smallest complete change; name skips + risks at the end  
4. **GSD** — only when the work is a phase, milestone, ship, onboard, or named `/gsd-*` flow
5. **map/** + **icm-architect** — domain orientation / structure when the task needs them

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

## 3. Superpowers (process skills)

**Source:** https://github.com/obra/superpowers.git  
**Way of working:** mandatory process before action — clarify/design, root-cause before fix, test first, plan, verify with evidence, review. If a skill might apply (even 1%), load it before responding.

### When to activate which skill

| User says / intent | Skill | Notes |
|--------------------|-------|-------|
| Start of any task (always) | `using-superpowers` | Check for applicable skills before answering |
| Build / add / change behavior | `brainstorming` | Small change: agree in chat. Large: spec in `docs/superpowers/specs/` |
| Multi-step feature with a spec | `writing-plans` | Saves to `docs/superpowers/plans/` |
| Execute a plan inline | `executing-plans` | Current session |
| Execute a plan with a subagent per task | `subagent-driven-development` | Most thorough |
| 2+ independent tasks | `dispatching-parallel-agents` | No shared state |
| Bug / test failure / unexpected behavior | `systematic-debugging` | Root cause before any fix |
| Implement feature or bugfix | `test-driven-development` | RED → GREEN → REFACTOR |
| Need an isolated branch/workspace | `using-git-worktrees` | Ask the user first |
| Task done / before merge | `requesting-code-review` | Pair with `ponytail-review` |
| Got review feedback | `receiving-code-review` | Verify before implementing |
| About to say "done / fixed / passing" | `verification-before-completion` | Run checks, show evidence |
| Implementation complete, pick merge/PR/keep/discard | `finishing-a-development-branch` | Pair with `gsd-ship` under GSD |
| Create / edit a skill | `writing-skills` | |
| Superpowers session went wrong | `diagnosing-superpowers` | |
| User names `/superpowers` or `superpowers:<name>` | matching skill | Follow its `SKILL.md` exactly |

### Execution steps (Superpowers)

1. Load `.cursor/skills/using-superpowers/SKILL.md` first, then the specific skill(s) from the table.
2. Say "Using <skill> to <purpose>" and follow the skill; make a todo per checklist item.
3. Bug → `systematic-debugging` then `test-driven-development`. Feature → `brainstorming` then (if multi-step) `writing-plans`, then TDD.
4. Never claim completion without `verification-before-completion`.

### Composition with the other packs

- **Precedence:** user instruction > `instruction.md` stitch (`WORKFLOW.md` / `execution.md` / `prompt.md` / `map/`) > Superpowers (process) > Karpathy/Ponytail (size of change).
- **Size:** plans and tests contain only what the request needs. Ponytail/Karpathy cap scope; Superpowers does not license extra files or abstractions.
- **Planning owner:** under a `gsd-*` flow GSD owns plans (`.planning/`); skip `writing-plans` / `executing-plans` for that task. Outside GSD, Superpowers owns plans (`docs/superpowers/`).
- **TDD exemption:** pure copy/styling edits (e.g. a Tailwind class) need no new test, per Ponytail.
- **Brainstorming vs Karpathy "ask when unclear":** same goal; use `brainstorming` as the mechanism. Bugs go through `systematic-debugging`, not full brainstorming.

---

## 4. GSD Core — Git. Ship. Done.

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
| Implement a feature / refactor | `using-superpowers` → `brainstorming` → `ponytail` | `karpathy-guidelines`, `test-driven-development`, `verification-before-completion` |
| Fix a bug | `using-superpowers` → `systematic-debugging` → `ponytail` | `karpathy-guidelines`, `test-driven-development`, `verification-before-completion` |
| Multi-step plan (no GSD) | `writing-plans` → `executing-plans` / `subagent-driven-development` | Karpathy + Ponytail |
| Code review of a change | `ponytail-review` + `requesting-code-review` | `karpathy-guidelines` |
| Whole-repo audit | `ponytail-audit` | `karpathy-guidelines`, `using-superpowers` |
| Ambiguous product ask | `using-superpowers` → `brainstorming` (clarify) then `ponytail` | `karpathy-guidelines` |
| “Ship it” / PR / milestone / phase | matching `gsd-*` | Karpathy + Ponytail + Superpowers (`test-driven-development`, `verification-before-completion`, `finishing-a-development-branch`) |
| Explicit skill name | that skill’s `SKILL.md` | Do not substitute |

---

## Verify skills are installed

```powershell
pnpm exec skills list
# Expect: ponytail*, karpathy-guidelines, superpowers skills (brainstorming, systematic-debugging, ...), gsd-* under project scope
```

If missing, run `pnpm skills:install` (see `package.json` / `instruction.md`).
