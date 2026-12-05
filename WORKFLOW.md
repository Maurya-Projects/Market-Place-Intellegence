# MarketPulse AI — Master Agent Workflow

**Entry point is [`instruction.md`](instruction.md).**  
This file is the **runbook** loaded at activation stage 4. Do not start here unless `instruction.md` already sent you.

Related files (stitched by `instruction.md`):

| File | Role |
|------|------|
| `instruction.md` | **Call this** — activation chain for all docs + skills |
| `WORKFLOW.md` | This runbook + copy-paste prompts |
| `execution.md` | Skill routing tables (Ponytail / Karpathy / Superpowers / GSD) |
| `prompt.md` | Template A–J picker |
| `AGENTS.md` | Short catalog |
| `CONTEXT.md` | Workspace contract |
| `map/` | System map (domain orientation) |
| `.cursor/rules/project-skills-routing.mdc` | Always-on Cursor rule |
| `.cursor/rules/karpathy-guidelines.mdc` | Always-on Karpathy rule |
| `.cursor/skills/<name>/SKILL.md` | Canonical skill procedures |
| `skills-lock.json` | Installed skill versions |

---

## 0. Boot checklist (every turn, every command)

**Prefer:** user called `instruction.md` and you are already inside its activation chain. Then this section is the runbook detail for stage 4+.

If you landed here first, **redirect:** open [`instruction.md`](instruction.md) and run its full activation chain (stages 0–12), using this file when the chain says so.

Before writing code or answering a task:

1. Confirm the turn entered via **`instruction.md`** (or you have now switched to it).
2. Confirm companions for this stage: **`execution.md`** + **this `WORKFLOW.md`** + **`prompt.md`**.
3. Default stack (also stage 3 of `instruction.md`):
   - **Karpathy** → `.cursor/skills/karpathy-guidelines/SKILL.md`
   - **Ponytail `full`** → `.cursor/skills/ponytail/SKILL.md`
   - **Superpowers** → `.cursor/skills/using-superpowers/SKILL.md` first, then the matching process skill(s) (see `execution.md` §Superpowers)
   - **GSD** only if the request maps to a `gsd-*` flow (see `execution.md`)
   - **`map/`** when the task touches domain code; **`icm-architect`** when restructuring agent workspace
4. Route the user intent with `execution.md` → load the matching `.cursor/skills/<name>/SKILL.md` → follow it exactly.
5. Prefer the **smallest complete change**. No speculative features, deps, or drive-by refactors.
6. End coding replies with **1–2 lines**: what you skipped / did not check, and any risk.

If a required skill folder is missing → tell the user to run `pnpm skills:install` and stop guessing.

---

## 1. Installed skill packs

| Pack | Repo | Always / when |
|------|------|----------------|
| Ponytail | https://github.com/DietrichGebert/ponytail.git | Default on all coding (`full`) |
| Karpathy | https://github.com/multica-ai/andrej-karpathy-skills.git | Always |
| Superpowers | https://github.com/obra/superpowers.git | Always (process skills: brainstorm, debug, TDD, plan, review, verify) |
| GSD Core | https://github.com/open-gsd/gsd-core.git | Phases, milestones, onboard, ship, `/gsd-*` |

Skills path: `.cursor/skills/` (junction or copy of `.agents/skills/`).

**How the packs compose (precedence on conflict):**

1. User's explicit instruction, then repo rules (`WORKFLOW.md`, `instruction.md`, `execution.md`, `AGENTS.md`, `.cursor/rules/`).
2. **Superpowers** decides the *process* (clarify → root-cause → test first → plan → verify → review).
3. **Karpathy + Ponytail** bound the *size* of the change inside that process (no extra files, abstractions, or "complete code" beyond what the request needs).
4. **GSD** owns tracked phases/milestones. If a task is under a `gsd-*` flow, GSD owns planning/execution artifacts. Do not also run Superpowers `writing-plans` / `executing-plans` for the same task. Superpowers `systematic-debugging`, `test-driven-development`, `verification-before-completion`, and review skills still apply inside GSD.

Refresh:

```powershell
pnpm skills:install
pnpm skills:link
pnpm skills:list
```

---

## 2. Full workflow by task type

### A. Bug fix (default path)

```
Boot (using-superpowers) → systematic-debugging (root cause first) → Karpathy → Ponytail full
  → test-driven-development (failing test) → root-cause fix
  → verification-before-completion → optional ponytail-review / requesting-code-review
```

**Steps for the agent**

1. Load `using-superpowers`, then `systematic-debugging`. Find the root cause before proposing a fix.
2. State assumptions; ask if repro/expected is unclear.
3. Load `karpathy-guidelines` + `ponytail`.
4. Map callers / tests / config the change must touch.
5. Load `test-driven-development`: write a failing test or repro, watch it fail, fix the root cause once, watch it pass.
6. Touch only required lines; clean only your orphans.
7. Load `verification-before-completion`: run the checks and show evidence before saying "fixed".
8. Optional: `ponytail-review` or `requesting-code-review` after the fix.
9. Reply with skips + risks.

### B. Small feature / refactor

```
Boot (using-superpowers) → brainstorming → Karpathy → Ponytail full
  → test-driven-development → implement → verification-before-completion
```

- Small change: `brainstorming` is a short agree-in-chat step, not a design doc.
- Multi-step feature: add `writing-plans`, then `executing-plans` (inline) or `subagent-driven-development`. Plans save to `docs/superpowers/plans/`, specs to `docs/superpowers/specs/`.
- Pure copy/style edits (e.g. a Tailwind class) may skip TDD (Ponytail: smallest change).
- Use `gsd-quick` only if the user wants structured GSD quick-task tracking.

### C. Code review of a change

```
Boot → karpathy-guidelines → ponytail-review (+ requesting-code-review)
```

When review feedback comes back to you, load `receiving-code-review` before acting on it.

### D. Whole-repo audit

```
Boot → karpathy-guidelines → ponytail-audit
```

(Report only; do not edit unless asked.)

### E. Large / multi-phase product work (GSD)

```
Boot → Karpathy + using-superpowers always
  → gsd-onboard OR gsd-new-project (first time)
  → gsd-spec-phase → gsd-discuss-phase → gsd-plan-phase
  → gsd-execute-phase → gsd-verify-work → gsd-ship
```

During code edits inside execute: still apply **Ponytail full** plus Superpowers `test-driven-development` and `verification-before-completion`. At ship, add `finishing-a-development-branch`.

### F. Explicit skill name

If the user says `/ponytail`, `/ponytail-review`, `/gsd-ship`, `/superpowers`, `superpowers:brainstorming`, etc. → load that skill’s `SKILL.md` and follow it. Do not substitute.

### G. Independent parallel work / isolation / debugging a Superpowers session

- 2+ independent tasks with no shared state → `dispatching-parallel-agents`.
- Feature work that needs an isolated branch → `using-git-worktrees` (ask the user first).
- Work finished, deciding merge/PR/keep/discard → `finishing-a-development-branch`.
- Creating or editing a skill → `writing-skills`.
- "Superpowers misbehaved / skill didn't fire" → `diagnosing-superpowers`.

---

## 3. Copy-paste prompts (user → agent)

Paste one of these into Cursor chat. They force this workflow + skills.

### 3.1 Bug fix — full prompt (recommended)

```text
Read instruction.md and run it for this task:
Bug: <what breaks>
Where: <file / page / API if known>
Repro: <steps>
Expected: <what should happen>
Actual: <what happens>
Mode: bug
```

### 3.2 Bug fix — short prompt

```text
Read instruction.md and run it for this task: Fix surgically — <bug + repro>. Mode: bug
```

### 3.3 After a fix — review

```text
Read instruction.md and run it for this task: Review the fix I just made. Mode: review
```

### 3.4 Bigger / multi-step bug

```text
Read instruction.md and run it for this task: <bug>. Plan → fix → verify. Mode: bug
```

### 3.5 New feature (small)

```text
Read instruction.md and run it for this task: <feature>. Mode: feature
```

### 3.6 Ambiguous request (force clarify first)

```text
Read instruction.md and run it for this task: <vague ask>. Clarify before coding.
```

### 3.7 Whole-repo audit

```text
Read instruction.md and run it for this task: Audit this repo (read-only). Mode: audit
```

### 3.8 GSD onboard existing project

```text
Read instruction.md and run it for this task: Run gsd-onboard, then next GSD step. Mode: phase
```

### 3.9 GSD phase loop

```text
Read instruction.md and run it for this task: /gsd-spec-phase <N> then discuss → plan → execute → verify → ship. Mode: phase
```

### 3.10 Ship / PR

```text
Read instruction.md and run it for this task: Verify then ship phase <N> / open PR. Mode: ship
```

### 3.11 Universal activator (any task)

```text
Read instruction.md and run it for this task: <describe here>
```

That one line runs the full stitch (AGENTS → CONTEXT → default skills → WORKFLOW → execution → prompt → process skill → map → execute → verify).

---

## 4. Agent turn algorithm (must follow)

```
ON every user message:
  ENTER instruction.md activation chain (stages 0–12)
    0 enter instruction.md
    1 READ AGENTS.md
    2 READ CONTEXT.md
    3 LOAD using-superpowers → karpathy-guidelines → ponytail full
    4 READ WORKFLOW.md (this file) matching task-type section
    5 ROUTE via execution.md
    6 PICK prompt.md template A–J
    7 LOAD matched process skill SKILL.md
    8 OPEN map/ when code/schema touched
    9 LOAD icm-architect when structure/map work
   10 IMPLEMENT smallest complete change
   11 VERIFY via verification-before-completion
   12 REPLY with result + skips + risks
```

---

## 5. Do / Don’t

**Do**

- Enter via `instruction.md`, then follow the chain into this file → `execution.md` → skill `SKILL.md`
- Ask when unclear (Karpathy)
- Fix root cause once; update broken callers/tests
- Keep diffs surgical
- Use `map/effects/` before high-risk domain edits

**Don’t**

- Skip stages in `instruction.md`’s activation chain
- Skip loading a matched skill
- Over-engineer or add “while I’m here” changes
- Claim skills are missing if they exist under `.cursor/skills/`
- Mark GSD phase shipped without verification
- Start from this file alone when the user can call `instruction.md`

---

## 6. Quick map: user words → skills

| You say | Skills activated |
|---------|------------------|
| Read instruction.md … | Full activation chain (all packs as staged) |
| fix bug / broken / error | `using-superpowers` + `systematic-debugging` + `test-driven-development` + `karpathy-guidelines` + `ponytail` |
| build / add / change a feature | `using-superpowers` + `brainstorming` (+ `writing-plans` if multi-step) + `test-driven-development` + `karpathy-guidelines` + `ponytail` |
| plan this | `writing-plans` (or `gsd-plan-phase` under GSD) |
| 2+ independent tasks | `dispatching-parallel-agents` |
| isolate on a branch | `using-git-worktrees` |
| done / ready to merge | `verification-before-completion` + `requesting-code-review` + `finishing-a-development-branch` |
| got review feedback | `receiving-code-review` |
| superpowers went wrong | `diagnosing-superpowers` |
| /superpowers or "superpowers" | `using-superpowers` (then whichever process skill applies) |
| /ponytail | `ponytail` |
| /ponytail-review | `ponytail-review` + Karpathy |
| /ponytail-audit | `ponytail-audit` + Karpathy |
| review this PR / diff | `ponytail-review` + `requesting-code-review` |
| /gsd-onboard | `gsd-onboard` (+ Karpathy/Ponytail on edits) |
| /gsd-quick | `gsd-quick` |
| /gsd-plan-phase N | `gsd-plan-phase` |
| /gsd-execute-phase N | `gsd-execute-phase` |
| /gsd-ship N | `gsd-ship` |
| map / ICM / restructure agent docs | `icm-architect` + `map/` |

---

## 7. Session tip

Start a **new Cursor chat** after changing rules/skills so always-on rules reload.  
First message:

```text
Read instruction.md and run it for this task: <your task>
```
