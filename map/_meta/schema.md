# System map schema

Closed node types for this map.

| type | Meaning | Template |
|---|---|---|
| `object` | Durable noun: model, module, or boundary type | `_templates/object.md` |
| `process` | Real movement that runs in code | `_templates/process.md` |

## Required frontmatter

### object

`type`, `cluster`, `universe` (`live` \| `leftover` \| `ghost`), `status` (`stub` \| `verified` \| `stale`), `entity` (owning path)

### process

`type`, `status`, `consumes` (object card paths), `produces` (object card paths)

## Status rules

- `verified` needs a date, a commit/branch, and citations.
- `stub` is frontmatter + title only until filled.
- Regenerate each cluster `_index.md` with `python -I _tools/index.py objects/<cluster>` from `map/`.
