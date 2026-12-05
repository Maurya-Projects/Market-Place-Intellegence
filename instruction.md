# MarketPulse AI — Agent Entry Point

**This is the only file you need to call.** Everything else activates from here, in order.

## How to call it

Paste one line into a new Cursor chat:

```text
Read instruction.md and run it for this task: <describe the bug, feature, question, or review>
```

Optional mode force (same as `prompt.md`):

```text
Read instruction.md and run it for this task: <task>
Mode: bug | feature | phase | ui | risky | review | audit | question | ship
```

After that line, the agent must run the **Activation chain** below and must not skip stages.

---

## Activation chain (mandatory, top → bottom)

Do these stages in order. Each stage loads the named file or skill, then continues. Announce the stage briefly when useful (`Stage 3: default stack`).

| # | Stage | Load / do | Then |
|---|---|---|---|
| **0** | **Enter** | You are in this file (`instruction.md`) | Continue to 1 |
| **1** | **Catalog** | Read [AGENTS.md](AGENTS.md) — where things live | Continue to 2 |
| **2** | **Contract** | Read [CONTEXT.md](CONTEXT.md) — factory vs product | Continue to 3 |
| **3** | **Default stack (always on)** | Load and apply, in this order: | Continue to 4 |
| | | 1. `.cursor/skills/using-superpowers/SKILL.md` | |
| | | 2. `.cursor/skills/karpathy-guidelines/SKILL.md` | |
| | | 3. `.cursor/skills/ponytail/SKILL.md` at level **`full`** (unless user said `lite` / `ultra` / `off`) | |
| **4** | **Runbook** | Read [WORKFLOW.md](WORKFLOW.md) §0 boot + the matching task-type section (A–G) | Continue to 5 |
| **5** | **Skill router** | Read [execution.md](execution.md) — pick packs from its tables | Continue to 6 |
| **6** | **Task template** | Read [prompt.md](prompt.md) — pick **one** template (A–J); first reply line: `Template: … Why: …` | Continue to 7 |
| **7** | **Process skill** | From template + `execution.md`, load the matching Superpowers / GSD / Ponytail skill `SKILL.md` and follow it | Continue to 8 |
| **8** | **Domain map** | If the task touches code or schema: open [map/AGENTS.md](map/AGENTS.md) → [map/effects/CONTEXT.md](map/effects/CONTEXT.md) → only the named object/process cards | Continue to 9 |
| **9** | **ICM (when structure)** | If the task is map/restructure/workspace shape: load `.cursor/skills/icm-architect/SKILL.md` | Continue to 10 |
| **10** | **Execute** | Do the work with the smallest complete change; TDD when the template requires it | Continue to 11 |
| **11** | **Verify** | Load `.cursor/skills/verification-before-completion/SKILL.md` before claiming done | Continue to 12 |
| **12** | **Close** | End with 1–2 lines: what you skipped / did not check, and any risk | Stop |

**Slash override:** if the user names `/gsd-*`, `/ponytail*`, `/superpowers`, or `superpowers:<name>`, still run stages **0–3**, then load that skill’s `SKILL.md` and follow it (skip template pick only when the slash skill fully defines the run).

**Missing skill folder:** tell the user to run `pnpm skills:install` and stop guessing.

---

## How the pieces stitch (graph)

```text
instruction.md  ←── YOU CALL THIS
    │
    ├─► AGENTS.md ──────────► map/AGENTS.md ► objects/ | processes/ | effects/
    ├─► CONTEXT.md
    ├─► WORKFLOW.md ────────► task-type runbooks + copy-paste prompts
    ├─► execution.md ───────► which skill pack / SKILL.md
    ├─► prompt.md ──────────► template A–J
    │
    └─► .cursor/skills/ (same as .agents/skills/)
            ├─ using-superpowers ──► brainstorming | systematic-debugging |
            │                        writing-plans | test-driven-development |
            │                        verification-before-completion | …
            ├─ karpathy-guidelines
            ├─ ponytail | ponytail-review | ponytail-audit | …
            ├─ gsd-*  (phases / ship / onboard)
            └─ icm-architect  (map / restructure)
```

One fact has one home. This file **routes and activates**; it does not copy the full content of those files.

---

## Authority order (conflict)

1. User’s explicit instruction in the chat  
2. This file (`instruction.md`) + stitched companions it names  
3. Always-on Cursor rules (`.cursor/rules/`)  
4. **Superpowers** — *how* to work (process)  
5. **Karpathy + Ponytail** — *how much* to build (size)  
6. **GSD** — owns `.planning/` when a `gsd-*` flow is active (do not also run Superpowers `writing-plans` for that same task)  
7. **ICM / `map/`** — orientation for code edits; `src/` remains source of truth  

---

## Always-on powers (activated at stage 3)

| Pack | Skill(s) | Role after entry |
|---|---|---|
| Superpowers | `using-superpowers` first, then process skill | Process before action |
| Karpathy | `karpathy-guidelines` | Clarify, simplify, surgical, verify |
| Ponytail | `ponytail` @ `full` | Smallest complete change; skips + risks |
| GSD | matching `gsd-*` | Only for phase / milestone / ship / onboard / `/gsd-*` |
| ICM | `icm-architect` | Only when mapping or restructuring agent workspace |
| Domain map | `map/` cards | Before editing auth, billing, scraper, catalog, workspace |

Installed skill roots: `.cursor/skills/<name>/SKILL.md` (mirror of `.agents/skills/`).  
Versions: `skills-lock.json` — do not invent missing skills.

---

## Template → skill stitch (stage 6 → 7)

| `prompt.md` template | Activate next (after stage 3 stack) |
|---|---|
| A Bug fix | `systematic-debugging` → `test-driven-development` → fix → `verification-before-completion` |
| B Feature / refactor | `brainstorming` → (`writing-plans` if multi-step) → TDD → verify |
| C Phase (GSD) | `gsd-spec-phase` → discuss → plan → execute → `gsd-verify-work` → `gsd-ship` |
| D Clarify first | `brainstorming` only until scope is clear |
| E UI change | `brainstorming` (short) → Ponytail; check Tailwind `tw-` conflict in `prompt.md` |
| F High-risk | Same as A/B plus read `map/effects/` for money/auth/scraper; ask before migrations/deps |
| G Review | `ponytail-review` + `requesting-code-review` |
| H Audit | `ponytail-audit` (read-only) |
| I Ship | `verification-before-completion` → `gsd-verify-work` / `gsd-ship` → `finishing-a-development-branch` |
| J Question | `map/` first; read-only unless asked to change code |

Full tables and pack-specific steps live in [execution.md](execution.md) and [WORKFLOW.md](WORKFLOW.md). Follow those files when this stitch points at them.

---

## Project hard rules (every execute stage)

Apply from [prompt.md](prompt.md) Step 2 — summary:

- TypeScript in `src/`; UI via `@/components/ui`; layout with CSS **grid**
- Tenant isolation via `getAuthContext` + `hasPermission`
- Validate bodies with `parseJsonBody`; money in integer `*Minor`; credits only through `wallet.ts`
- Multi-step side effects use `Saga`; never bill failed scrape targets
- Schema changes = new Prisma migration; never edit applied migrations
- Secrets never printed or committed; use `.env` / `.env.example` only

For “what else moves,” open [map/effects/CONTEXT.md](map/effects/CONTEXT.md) before editing.

---

## Companion files (loaded by the chain — not alternate entries)

| File | Job in the stitch |
|---|---|
| [AGENTS.md](AGENTS.md) | Short catalog / where things live |
| [CONTEXT.md](CONTEXT.md) | Workspace contract |
| [WORKFLOW.md](WORKFLOW.md) | Detailed runbooks + copy-paste prompts |
| [execution.md](execution.md) | Skill-pack routing tables |
| [prompt.md](prompt.md) | Template A–J picker |
| [map/](map/) | System map (nouns / verbs / impact) |
| `.cursor/rules/*.mdc` | Always-on Cursor enforcement of this entry |

Do **not** start a turn from `WORKFLOW.md` or `prompt.md` alone when the user called this file — enter here, then follow the chain.

---

## Refresh skills

```powershell
pnpm skills:install
pnpm skills:link
pnpm skills:list
```

---

## Do not

- Skip stages in the activation chain  
- Load a skill without reading its `SKILL.md`  
- Expand scope beyond the task (Ponytail / Karpathy)  
- Claim done without verification (stage 11)  
- Restructure `src/` into ICM stage folders (map cites code; code stays Next.js)  
- Treat `WORKFLOW.md` / `prompt.md` as competing entry points after this file exists  
