# MarketPulse AI — workspace contract

**Entered from [`instruction.md`](instruction.md) (activation stage 2).**

Factory (stable): agent entry + stitch in `instruction.md`, runbooks in `WORKFLOW.md` / `execution.md` / `prompt.md`, skills in `.agents/skills/`, schemas in `prisma/`.  
Product (running system): Next.js app in `src/`, data via Prisma, checks in `tests/`.

## How to walk

1. Call [instruction.md](instruction.md) — it activates the full chain.
2. Use [AGENTS.md](AGENTS.md) only as the catalog stage inside that chain.
3. For code edits, open the matching [map/](map/) object or process card, then only the cited files.
4. Run the check the task names (`pnpm test`, targeted `node --test`, or the stage’s `check.md` if present).

## Universes (system map)

| Universe | Meaning here |
|---|---|
| **live** | Wired into routes or lib and covered by current schema |
| **leftover** | Present but not the main path |
| **ghost** | Named in docs/types but not wired |

Status of the product is whatever exists on disk plus green tests — not a separate status board.
