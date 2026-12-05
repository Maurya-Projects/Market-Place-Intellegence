# How to walk this map

1. Start at [AGENTS.md](AGENTS.md).
2. Open one object or process card — never the whole `objects/` tree.
3. Follow citations into `src/` / `prisma/`; code wins if a card disagrees.
4. Before a change, open [effects/CONTEXT.md](effects/CONTEXT.md) for the noun you touch.
5. Re-verify load-bearing Hits/Does-not-hit against source after large edits.

## Universes

- **live** — implement against these
- **leftover** — touch only if that path is in scope
- **ghost** — do not implement against these

## Name collisions

| Product language | Code / schema |
|---|---|
| Credits / wallet | `Wallet`, `CreditLedger`, `src/lib/billing/wallet.ts` |
| Fetch / scrape | `ScrapeJob`, `src/lib/scraper/job-runner.ts` |
| Intelligence matrix | pricing routes + `PriceSnapshot` |
| Team role | `WorkspaceMember.role` via `src/lib/permissions.ts` |

## mcpfs-aligned reading protocol

Treat this map like an OpenAI mcpfs catalog: discover by namespace (`objects/`, `processes/`, `effects/`), open one entry, then act. Do not remount the subject tree into these folders.
