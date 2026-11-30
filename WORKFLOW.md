# MarketPulse AI — Master Agent Workflow

**This file is the single entrypoint for every Cursor agent turn.**  
Follow it every time. Do not skip steps.

Related files (all mandatory when referenced below):

| File | Role |
|------|------|
| `WORKFLOW.md` | This master workflow + copy-paste prompts |
| `instruction.md` | What to follow and order of authority |
| `execution.md` | Skill routing tables (Ponytail / Karpathy / Superpowers / GSD) |
| `AGENTS.md` | Short agent boot pointer |
| `.cursor/rules/project-skills-routing.mdc` | Always-on Cursor rule |
| `.cursor/rules/karpathy-guidelines.mdc` | Always-on Karpathy rule |
| `.cursor/skills/<name>/SKILL.md` | Canonical skill procedures |
| `skills-lock.json` | Installed skill versions |

---

## 0. Boot checklist (every turn, every command)

Before writing code or answering a task:

1. Confirm you will follow **`instruction.md`** + **`execution.md`** + **this `WORKFLOW.md`**.
2. Apply default stack:
   - **Karpathy** → `.cursor/skills/karpathy-guidelines/SKILL.md`
   - **Ponytail `full`** → `.cursor/skills/ponytail/SKILL.md`
   - **Superpowers** → `.cursor/skills/using-superpowers/SKILL.md` first, then the matching process skill(s) (see `execution.md` §Superpowers)
   - **GSD** only if the request maps to a `gsd-*` flow (see `execution.md`)
3. Route the user intent with `execution.md` → load the matching `.cursor/skills/<name>/SKILL.md` → follow it exactly.
4. Prefer the **smallest complete change**. No speculative features, deps, or drive-by refactors.
5. End coding replies with **1–2 lines**: what you skipped / did not check, and any risk.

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
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full + superpowers (using-superpowers, systematic-debugging, test-driven-development, verification-before-completion).

Bug: <what breaks>
Where: <file / page / API if known>
Repro: <steps>
Expected: <what should happen>
Actual: <what happens>

Find the root cause first, then fix it with the smallest complete change.
Write a failing test/repro first, then make it pass.
Do not refactor unrelated code.
End with what you skipped and any risk.
```

### 3.2 Bug fix — short prompt

```text
/ponytail
Follow WORKFLOW.md + instruction.md + execution.md (karpathy-guidelines + superpowers systematic-debugging).
Fix this bug surgically: <describe bug + repro>.
Smallest complete fix only. Verify before claiming done.
```

### 3.3 After a fix — review

```text
/ponytail-review
Follow WORKFLOW.md + execution.md (+ superpowers requesting-code-review).
Review the bugfix I just made. Check callers, security, missing tests, and bloat.
```

### 3.4 Bigger / multi-step bug

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full + superpowers (systematic-debugging, writing-plans) + gsd-quick.
Bug: <describe>. Plan → fix → verify. Smallest change only.
```

### 3.5 New feature (small)

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full + superpowers (brainstorming, test-driven-development, verification-before-completion).
Feature: <what to build>.
Smallest complete implementation. No extra abstractions. Verify when done.
End with skips + risks.
```

### 3.6 Ambiguous request (force clarify first)

```text
Follow WORKFLOW.md + karpathy-guidelines (Think Before Coding) + ponytail full + superpowers brainstorming.
Task: <vague ask>.
List assumptions and ask clarifying questions BEFORE coding. Then implement the smallest complete solution.
```

### 3.7 Whole-repo audit

```text
/ponytail-audit
Follow WORKFLOW.md + execution.md + karpathy-guidelines.
Audit this repo. Rank findings. Explain each in plain English. Do not change code unless I ask.
```

### 3.8 GSD onboard existing project

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Run gsd-onboard for this existing codebase, then tell me the next GSD step.
Keep Karpathy + Ponytail + Superpowers active for any code edits.
```

### 3.9 GSD phase loop

```text
Follow WORKFLOW.md + execution.md.
Use GSD phase loop with Karpathy + ponytail full + superpowers (TDD, verification-before-completion) on code edits:
/gsd-spec-phase <N>
Then discuss → plan → execute → verify → ship for phase <N>.
```

### 3.10 Ship / PR

```text
Follow WORKFLOW.md + execution.md.
Use superpowers verification-before-completion, gsd-verify-work, then gsd-ship (or gsd-pr-branch) and finishing-a-development-branch for phase <N>.
Do not ship without verification gates.
```

### 3.11 Universal activator (any task)

```text
Activate project setup:
1) Follow WORKFLOW.md (master)
2) Follow instruction.md + execution.md
3) Always-on: karpathy-guidelines + ponytail full + superpowers (using-superpowers first)
4) Use matching gsd-* skill if this is phase/milestone/ship/onboard work
5) Load .cursor/skills/<name>/SKILL.md before acting

My task: <describe here>
```

---

## 4. Agent turn algorithm (must follow)

```
ON every user message:
  READ WORKFLOW.md §0 boot checklist
  READ instruction.md priorities
  ROUTE via execution.md
  LOAD using-superpowers, then matched process skill(s) (brainstorming / systematic-debugging / writing-plans / TDD ...)
  LOAD matched SKILL.md from .cursor/skills/
  APPLY karpathy-guidelines
  APPLY ponytail (full) for coding unless user said lite|ultra|off
  IF gsd intent → LOAD matching gsd-* skill and follow its artifacts
  IMPLEMENT smallest complete change
  VERIFY via verification-before-completion (run checks, show evidence)
  REPLY with result + skips + risks
```

---

## 5. Do / Don’t

**Do**

- Follow `WORKFLOW.md` → `instruction.md` → `execution.md` → skill `SKILL.md`
- Ask when unclear (Karpathy)
- Fix root cause once; update broken callers/tests
- Keep diffs surgical

**Don’t**

- Skip loading a matched skill
- Over-engineer or add “while I’m here” changes
- Claim skills are missing if they exist under `.cursor/skills/`
- Mark GSD phase shipped without verification

---

## 6. Quick map: user words → skills

| You say | Skills activated |
|---------|------------------|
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
| Follow WORKFLOW.md | Full stack from this file (Karpathy + Ponytail + Superpowers, GSD when it maps) |

---

## 7. Session tip

Start a **new Cursor chat** after changing rules/skills so always-on rules reload.  
First message can be the **Universal activator** (§3.11) plus your task.
