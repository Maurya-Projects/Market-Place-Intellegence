# MarketPulse system map

Loaded by root [`instruction.md`](../instruction.md) at activation stage 8 (domain map).  
Edit graph for the live app. The subject tree (`src/`, `prisma/`, `tests/`) stays the source of truth; cards cite it.

## Where things live

| Folder | What it holds |
|---|---|
| `objects/` | Nouns (types, durable modules), clustered by how an editor asks |
| `processes/` | Verbs that actually run (auth, checkout, scrape) |
| `effects/` | “If changing X, open these cards” |
| `_meta/` | Closed node schema |
| `_templates/` | Blank object/process stamps |
| `_tools/` | `index.py`, `links.py` |

## Route by question

| If | Go to |
|---|---|
| what is this module / model? | `objects/<cluster>/` then `_index.md` |
| how does this flow run? | `processes/` |
| what else moves if I touch X? | [effects/CONTEXT.md](effects/CONTEXT.md) |
| refresh object indexes | `python -I _tools/index.py objects/<cluster>` from `map/` |

## Clusters

| Cluster | Ask like |
|---|---|
| `auth` | session, login, Google OAuth, permissions |
| `billing` | wallet, credits, Razorpay, invoices |
| `scraper` | quote, scrape job, provider, schedules |
| `catalog` | product, competitor mapping, pincode |
| `workspace` | workspace, team membership |
