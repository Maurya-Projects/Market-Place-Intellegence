# MarketPulse AI — Master Agent Workflow

**This file is the single entrypoint for every Cursor agent turn.**  
Follow it every time. Do not skip steps.

Related files (all mandatory when referenced below):

| File | Role |
|------|------|
| `WORKFLOW.md` | This master workflow + copy-paste prompts |
| `instruction.md` | What to follow and order of authority |
| `execution.md` | Skill routing tables (Ponytail / Karpathy / GSD) |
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
| GSD Core | https://github.com/open-gsd/gsd-core.git | Phases, milestones, onboard, ship, `/gsd-*` |

Skills path: `.cursor/skills/` (junction → `.agents/skills/`).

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
Boot → Karpathy (clarify assumptions) → Ponytail full
  → reproduce / failing check → root-cause fix → verify → optional ponytail-review
```

**Steps for the agent**

1. State assumptions; ask if repro/expected is unclear.
2. Load `karpathy-guidelines` + `ponytail`.
3. Map callers / tests / config the change must touch.
4. Reproduce (test or clear repro steps) → fix root cause once → make verification pass.
5. Touch only required lines; clean only your orphans.
6. Optional: load `ponytail-review` after the fix.
7. Reply with skips + risks.

### B. Small feature / refactor

```
Boot → Karpathy → Ponytail full → implement → verify
```

Use `gsd-quick` only if the user wants structured GSD quick-task tracking.

### C. Code review of a change

```
Boot → karpathy-guidelines → ponytail-review
```

### D. Whole-repo audit

```
Boot → karpathy-guidelines → ponytail-audit
```

(Report only; do not edit unless asked.)

### E. Large / multi-phase product work (GSD)

```
Boot → Karpathy always
  → gsd-onboard OR gsd-new-project (first time)
  → gsd-spec-phase → gsd-discuss-phase → gsd-plan-phase
  → gsd-execute-phase → gsd-verify-work → gsd-ship
```

During code edits inside execute: still apply **Ponytail full**.

### F. Explicit skill name

If the user says `/ponytail`, `/ponytail-review`, `/gsd-ship`, etc. → load that skill’s `SKILL.md` and follow it. Do not substitute.

---

## 3. Copy-paste prompts (user → agent)

Paste one of these into Cursor chat. They force this workflow + skills.

### 3.1 Bug fix — full prompt (recommended)

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full.

Bug: <what breaks>
Where: <file / page / API if known>
Repro: <steps>
Expected: <what should happen>
Actual: <what happens>

Fix the root cause with the smallest complete change.
Write a failing check/repro first if needed, then make it pass.
Do not refactor unrelated code.
End with what you skipped and any risk.
```

### 3.2 Bug fix — short prompt

```text
/ponytail
Follow WORKFLOW.md + instruction.md + execution.md (karpathy-guidelines).
Fix this bug surgically: <describe bug + repro>.
Smallest complete fix only. Verify before claiming done.
```

### 3.3 After a fix — review

```text
/ponytail-review
Follow WORKFLOW.md + execution.md.
Review the bugfix I just made. Check callers, security, missing tests, and bloat.
```

### 3.4 Bigger / multi-step bug

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full + gsd-quick.
Bug: <describe>. Plan → fix → verify. Smallest change only.
```

### 3.5 New feature (small)

```text
Follow WORKFLOW.md, instruction.md, and execution.md.
Use karpathy-guidelines + ponytail full.
Feature: <what to build>.
Smallest complete implementation. No extra abstractions. Verify when done.
End with skips + risks.
```

### 3.6 Ambiguous request (force clarify first)

```text
Follow WORKFLOW.md + karpathy-guidelines (Think Before Coding) + ponytail full.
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
Keep Karpathy + Ponytail active for any code edits.
```

### 3.9 GSD phase loop

```text
Follow WORKFLOW.md + execution.md.
Use GSD phase loop with Karpathy + ponytail full on code edits:
/gsd-spec-phase <N>
Then discuss → plan → execute → verify → ship for phase <N>.
```

### 3.10 Ship / PR

```text
Follow WORKFLOW.md + execution.md.
Use gsd-verify-work then gsd-ship (or gsd-pr-branch) for phase <N>.
Do not ship without verification gates.
```

### 3.11 Universal activator (any task)

```text
Activate project setup:
1) Follow WORKFLOW.md (master)
2) Follow instruction.md + execution.md
3) Always-on: karpathy-guidelines + ponytail full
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
  LOAD matched SKILL.md from .cursor/skills/
  APPLY karpathy-guidelines
  APPLY ponytail (full) for coding unless user said lite|ultra|off
  IF gsd intent → LOAD matching gsd-* skill and follow its artifacts
  IMPLEMENT smallest complete change
  VERIFY (test / repro / skill gates)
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
| fix bug / broken / error | `karpathy-guidelines` + `ponytail` |
| /ponytail | `ponytail` |
| /ponytail-review | `ponytail-review` + Karpathy |
| /ponytail-audit | `ponytail-audit` + Karpathy |
| review this PR / diff | `ponytail-review` |
| /gsd-onboard | `gsd-onboard` (+ Karpathy/Ponytail on edits) |
| /gsd-quick | `gsd-quick` |
| /gsd-plan-phase N | `gsd-plan-phase` |
| /gsd-execute-phase N | `gsd-execute-phase` |
| /gsd-ship N | `gsd-ship` |
| Follow WORKFLOW.md | Full stack from this file |

---

## 7. Session tip

Start a **new Cursor chat** after changing rules/skills so always-on rules reload.  
First message can be the **Universal activator** (§3.11) plus your task.
