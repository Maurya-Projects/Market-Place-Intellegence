# prompt.md: Master Task Router for MarketPulse AI

**Loaded by [`instruction.md`](instruction.md) at activation stage 6.**  
Prefer calling the entry file, not this one alone.

## How to use

Start any new Cursor chat with one line:

```text
Read instruction.md and run it for this task: <describe the bug, feature, question, or review in plain words>
```

Optional: force a template with `Mode: bug`, `Mode: feature`, `Mode: phase`, `Mode: ui`, `Mode: risky`, `Mode: review`, `Mode: audit`, `Mode: question`, `Mode: ship`.

The agent enters via `instruction.md`, reaches this file in the activation chain, picks one template from Step 3, says which one it chose, and executes it.

---

## Step 0: Boot (every task, before any work)

1. Confirm the turn entered via [`instruction.md`](instruction.md) and its activation chain (stages 0–5 already done, or run them now).
2. Companions already in the chain: `AGENTS.md`, `CONTEXT.md`, `WORKFLOW.md`, `execution.md`.
3. Default stack already required by `instruction.md` stage 3: `.cursor/skills/using-superpowers/SKILL.md`, `.cursor/skills/karpathy-guidelines/SKILL.md`, `.cursor/skills/ponytail/SKILL.md` at `full` unless the task says `lite`, `ultra`, or `off`. On conflict: user instruction > `instruction.md` stitch > Superpowers > Ponytail/Karpathy.
4. If the task names a slash command (`/gsd-*`, `/ponytail-*`, `/superpowers`, or `superpowers:<name>`), keep stages 0–3, then load that skill's `SKILL.md` and follow it.
5. First line of the reply: `Template: <letter + name>. Why: <one line>.`

## Step 1: Pick exactly one template

| Task looks like | Template |
|---|---|
| Something is broken, errors, wrong result, crash | **A. Bug fix** |
| Small feature, small change, refactor, rename | **B. Small feature / refactor** |
| Multi-step product work, phases, milestones, roadmap | **C. Phase (GSD)** |
| Vague request, unclear scope, "make it better" | **D. Clarify first** |
| Page, layout, component, modal, dropdown, table, styling | **E. UI change** |
| Money, credits, wallet, payments, auth, roles, data writes, scraper jobs | **F. High-risk change** |
| "Review this", "check my changes", "review the last commit" | **G. Review** |
| "Audit the repo", "find bloat", "what is risky" | **H. Audit (read-only)** |
| "Ship it", "make a PR", "merge-ready" | **I. Ship** |
| "How does X work", "where is Y" | **J. Question (read-only)** |

Ties: the higher-risk template wins (F over B, A, or E). If two templates still fit equally, ask (Step 6).

---

## Step 2: Project rules (apply to every template)

- **TypeScript strict.** New code in `src/` is `.ts` or `.tsx`.
- **Icons and UI kit:** import icons from `@/components/ui/icons` and UI from `@/components/ui` (`Modal`, `Select`, `Menu`, `Button`, `DataTable`, `Badge`, `Spinner`). Do not import `lucide-react` or raw `@atlaskit/*` in pages.
- **Layout uses CSS Grid.** The user rule is to use grid strictly for layout (`grid`, `grid-cols-*`, `gap-*`). Do not use flex to build page or section structure. Small inline alignment is fine.
- **Tailwind prefix conflict.** The user rule says `tw-` prefixed Tailwind classes. `tailwind.config.js` has no `prefix`, and existing code uses unprefixed classes. Before any UI work, check `tailwind.config.js`:
  - If `prefix: 'tw-'` is set, use `tw-` on all new classes.
  - If it is not set, do not add `tw-` classes that Tailwind would ignore, and do not migrate the whole repo silently. Report the conflict and ask (Step 6).
- **Tenant isolation:** every workspace route calls `getAuthContext(req)`, scopes queries by `auth.workspace.id`, and checks `hasPermission(auth.membership.role, '<permission>')` from `src/lib/permissions.ts`. Platform admin checks use `roleAllows(auth.user.role, 'platform_admin')`.
- **Input validation:** request bodies go through `parseJsonBody(req, schema)` (`src/lib/validation/`). Route params that are IDs go through `uuidSchema` or `isUuid` (`src/lib/ids.ts`). Keep the response shape `{ data, meta: { requestId } }` and errors `{ error: { code?, message, issues? } }`.
- **Money:** store and compute in integer `*Minor` fields (paise). Never use floats for money.
- **Credits:** balance changes go only through `src/lib/billing/wallet.ts`, using atomic conditional `updateMany` and a unique `idempotencyKey`.
- **Multi-step writes with side effects** use `Saga` (`src/lib/saga/saga.ts`).
- **Scraper billing:** never bill failed targets. Unused reserved credits are released.
- **Sandbox payments:** never enable the sandbox pay bypass in production.
- **Database:** schema changes need a new migration folder in `prisma/migrations/`. Never edit an applied migration.
- **Secrets:** never print or copy values from `.env` into a reply, a test, or a commit.
- **Surgical changes:** touch only the files the task needs. No drive-by refactors, no new dependencies unless asked.
- **Ask before:** adding a dependency, creating a migration, deleting data, or changing a billing or auth rule.

---

## Step 3: Templates

### A. Bug fix

1. Restate the bug and your assumptions. Ask only if you cannot reproduce it or the expected result is unclear.
2. Map callers. Grep the function, route, or component name. Find existing tests in `tests/` for that area.
3. Write a failing check first (`test-driven-development`): a `tests/*.test.mjs` case or a clear repro. Run it and confirm it fails.
4. Find the root cause before fixing (`systematic-debugging`). Fix it once, in shared code. Do not patch each caller.
5. Verify (`verification-before-completion`): the failing check now passes, plus the gates in Step 4 that apply.
6. Report, then optionally run template G on your diff.

Skills: `using-superpowers`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `karpathy-guidelines`, `ponytail` (full). For bugs that do not reproduce or come from a long chain of events, load `gsd-debug` and follow it.

### B. Small feature or refactor

1. `brainstorming`: agree scope in chat (short for small changes). For a multi-step feature, also use `writing-plans` (saves to `docs/superpowers/plans/`), then `executing-plans` or `subagent-driven-development`. Otherwise write a plan in this form: `1. [step] → verify: [check]`.
2. Reuse existing helpers, components, and validators before writing new ones.
3. Implement the smallest complete change with `test-driven-development`. Non-trivial logic (branches, parsers, money, auth, sagas) gets at least one test. Pure copy or styling edits may skip a new test.
4. Verify with `verification-before-completion` and the gates in Step 4 that apply.
5. Report with skips and risks.

Skills: `using-superpowers`, `brainstorming`, `test-driven-development`, `verification-before-completion`, `karpathy-guidelines`, `ponytail`. Use `gsd-quick` only if the user wants tracked quick-task artifacts.

### C. Phase work (GSD)

Use this when the work spans several subsystems, needs a roadmap, or the user names phases or milestones.

Order:
1. `gsd-onboard` (first time only, when `.planning/PROJECT.md` does not exist)
2. `gsd-spec-phase <N>`: what the phase delivers, with acceptance criteria
3. `gsd-discuss-phase <N>`: decisions and gray areas
4. `gsd-plan-phase <N>`: plans
5. `gsd-execute-phase <N>`: implementation
6. `gsd-verify-work <N>`: user acceptance testing
7. `gsd-ship <N>`: PR, only after verification passes

Rules:
- Run one step at a time. Report the result, then continue unless the step needs input.
- Ponytail `full`, Karpathy, and Superpowers (`test-driven-development`, `verification-before-completion`, `finishing-a-development-branch` at ship) apply to all code edits made during execution.
- GSD owns planning here. Do not also run Superpowers `writing-plans` or `executing-plans` for the same work.
- Runtime check: GSD's `gsd-tools` runtime is not installed on this machine (`~/.claude/gsd-core` is missing). If a skill calls it and it is missing, follow the skill's objective and write its artifacts under `.planning/` by hand, and tell the user. The user can also install the runtime with `npx -y @opengsd/gsd-core@latest --claude --local`.

### D. Clarify first

1. Do not write code. Use `brainstorming` as the questioning method.
2. Ask up to 5 questions with `AskQuestion`. Each question gets concrete options, and the recommended option goes first.
3. After the answers, route to A, B, C, or F.

### E. UI change

1. Read the target page, `src/components/ui/index.ts`, and `src/app/globals.css`.
2. Build layout with CSS Grid (Step 2). Reuse the UI kit components and `--mp-*` CSS variables.
3. Modal rule (from `.planning/debug/modal-scroll.md`): the overlay is `overflow-hidden`, the dialog is `max-h-[calc(100vh-2rem)] flex flex-col`, and the body is `min-h-0 flex-1 overflow-y-auto`. Do not change this without a reason.
4. Verify: `pnpm build` and `pnpm exec tsc --noEmit`. For a visual check, use the browser tools only when the user asks.
5. Run template G or `gsd-ui-review` on the result if the user wants a design audit.

Skills: B's Superpowers skills apply (`brainstorming`, `verification-before-completion`).

### F. High-risk change (money, credits, payments, auth, roles, data writes, scraper pipeline)

1. Read the full flow end to end: route, then `src/lib/*`, then `prisma/schema.prisma`. Name each invariant it must keep (for example: no negative balance, idempotent grants, viewers cannot mutate).
2. Add or extend a test in `tests/` that asserts each invariant. Confirm it fails before the fix when fixing a bug.
3. Implement the smallest complete change.
4. Verify with `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint`. If the schema or DB queries changed, also run `pnpm check:schema-types`.
5. `pnpm test:db` runs against the live Supabase database and creates and deletes rows. Ask before running it.
6. Run `ponytail-review` and `requesting-code-review` on the diff (both mandatory for this template). Also run `gsd-code-review` on the changed files if the user wants a second pass.

### G. Review

1. Scope: uncommitted changes (`git diff` and `git diff --staged`). If there are none, review the last commit. If the user names files or a branch, use that.
2. Load `ponytail-review` and `requesting-code-review` and follow their output formats.
3. When the user later sends review feedback, load `receiving-code-review` before acting on it.
4. Report only. Do not edit code unless the user asks.

### H. Audit (read-only)

1. Load `ponytail-audit` and run it on the whole repo, or on the folder the user names.
2. Also load `ponytail-debt` to list every `shortcut:` marker and whether it has an upgrade trigger.
3. Report only. Do not edit code.

### I. Ship

Only when the user says ship:
1. Confirm the verification gates for the work passed in this chat (`verification-before-completion`). If they did not, run them first.
2. Load `finishing-a-development-branch` to pick merge, PR, keep, or discard. Load `gsd-ship` if the GSD runtime is available. Otherwise, check `git status` and `git diff`, make atomic commits, push, and open a PR with the GitHub CLI.
3. Never mark work shipped without verification.
4. Isolation: if the user wants a separate branch, load `using-git-worktrees` (ask first). For 2+ independent tasks with no shared state, load `dispatching-parallel-agents`.

### J. Question (read-only)

1. Answer from the code. Cite `file:line` for every claim.
2. Do not edit files.
3. For Ponytail usage questions, use `ponytail-help`.

---

## Step 4: Verification gates

Run the gates that apply to the change. Report the exact commands and results. Do not claim a task is done without them.

| Gate | Command | When |
|---|---|---|
| Tests | `pnpm test` | Any code change |
| Types | `pnpm exec tsc --noEmit` | Any TypeScript change |
| Lint | `pnpm lint` | Any `.ts` or `.tsx` change |
| Build | `pnpm build` | Routes, pages, UI, `next.config.mjs` |
| Schema types | `pnpm check:schema-types` | `prisma/schema.prisma` or migrations |
| Live DB smoke | `pnpm test:db` | Only after the user approves (live database) |

---

## Step 5: Final report format

1. **Template used** and why.
2. **What changed:** files and key lines, cited as `file:line`.
3. **Verification:** commands run, with pass or fail.
4. **Review findings:** from template G, `ponytail-review`, or `requesting-code-review`, if run.
5. **Skipped and risks:** one or two lines on what you did not check and what could go wrong.

---

## Step 6: When to stop and ask

Use `AskQuestion` only in these cases:
- The request fits two templates equally well.
- The fix needs a new dependency, a migration, a data deletion, or a change to a billing or auth rule.
- The `tw-` prefix conflict in Step 2 needs a decision.
- The user wants GSD tracking but the GSD runtime is missing.
- A check requires the live database (`pnpm test:db`).

Otherwise, proceed with stated assumptions.

---

## Quick reference: user words to skills

| You say | Skills |
|---|---|
| fix, bug, broken, error | `using-superpowers`, `systematic-debugging`, `test-driven-development`, `karpathy-guidelines`, `ponytail` (A) |
| add, build, feature, change | `using-superpowers`, `brainstorming`, `writing-plans` (multi-step), `test-driven-development`, `karpathy-guidelines`, `ponytail` (B) |
| plan this | `writing-plans` (or `gsd-plan-phase` under GSD) |
| 2+ independent tasks | `dispatching-parallel-agents` |
| separate branch | `using-git-worktrees` |
| got review feedback | `receiving-code-review` |
| superpowers misbehaved | `diagnosing-superpowers` |
| phase, milestone, roadmap | `gsd-spec-phase` → `gsd-discuss-phase` → `gsd-plan-phase` → `gsd-execute-phase` → `gsd-verify-work` → `gsd-ship` (C) |
| unclear, not sure | `brainstorming` + `karpathy-guidelines` clarify step (D) |
| UI, page, modal, layout | `gsd-ui-review` for audit (E) |
| credits, payments, auth, roles | `ponytail-review` + `requesting-code-review` mandatory (F) |
| review this | `ponytail-review` + `requesting-code-review` (G) |
| audit repo | `ponytail-audit`, `ponytail-debt` (H) |
| ship, PR | `verification-before-completion`, `finishing-a-development-branch`, `gsd-ship` (I) |
| how does, where is | none, read-only (J) |
| `/ponytail-*`, `/gsd-*`, `/superpowers`, `superpowers:<name>` | the named skill, always |
