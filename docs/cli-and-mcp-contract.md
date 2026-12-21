# CLI and MCP Contract Reference

All skills in `tacticodotai/momentum-skills` target the exact local **Momentum `LEDGE 3.3`** CLI and MCP contracts shared by **Momentum CLI (`m`)** and **Momentum ADE (`momentumd`)** over `$MOMENTUM_HOME`.

## Auto-Detection Matrix

| Priority | Path | Probe | Transport |
| --- | --- | --- | --- |
| 1 | **Path A — MCP Connected** | Momentum MCP tools present in active toolset | Direct MCP tool calls (`momentum_*`) |
| 2 | **Path B — Zero-MCP CLI (`m`)** | `m --version` succeeds | `m <subcommand> ... --json` |
| 3 | **Path B — Zero-MCP CLI (`momentumd`)** | `momentumd --version` succeeds | `momentumd mem <subcommand> ... --json` |
| 4 | **Path C — Not Installed** | Neither MCP nor local binaries available | Stop without fabricating memory; show ADE (`https://momentumachines.com/download/`) and CLI (`https://momentumachines.com/download/#cli`) links |

## Exact CLI Contract (`m` or `momentumd mem`)

Every subcommand below works with either prefix (`m <subcommand>` or `momentumd mem <subcommand>`) and supports `--json` for structured machine-readable output:

```text
status [--workspace <DIR>] [--harness-session <ID>] [--json]
projects [--json]
sessions [--project <NAME|PATH|ALL>] [--filter <Q>] [--limit 20] [--json]
recall [<QUERY>] [--project <NAME|PATH|ALL>] [--mode auto|search|aggregate|horizon|session] [--source-id <ID>] [--max-bytes 4096] [--json]
attach [--session <ID>] [--goal <GID>] [--new-goal <TITLE>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--json]
detach [--workspace <DIR>] [--harness-session <ID>] [--json]
remember "<TEXT>" [--kind fact|decision|constraint|procedure] [--project <NAME|PATH>] [--json]
checkpoint "<PROGRESS>" [--next "<ACTIONS>"] [--project <NAME|PATH>] [--json]
```

### Stdio MCP Launch Commands

```text
m mcp
momentumd mcp --standalone
```

## Exact MCP Tool Contract

### Discovery & Lifecycle

- `momentum_list_projects` — Discover locally registered Momentum projects (current workspace and sibling local projects).
- `momentum_search_sessions` — Search local Momentum sessions by project, query, or recency.
- `momentum_get_session_binding` — Check current harness session binding (`bound: true|false`, bound project/session/goal).
- `momentum_attach_session` — Bind the current harness session to an existing Momentum session/goal (only after user confirmation when unbound).
- `momentum_detach_session` — Non-destructively detach the current harness session (`detached: true`, `history_preserved: true`).

### Recall (`LEDGE 3.3` / `LME-V2`)

All recall workflows keep injected context bounded to `<= 4 KiB` (`4096` bytes):

- `momentum_query_memory` — High-level bounded memory retrieval.
- `momentum_memory_search` — Ranked semantic/lexical search over local memory.
- `momentum_memory_aggregate_set` — Aggregated synthesis across multiple related facts, decisions, or constraints.
- `momentum_memory_get_session` — Retrieve context from a specific session source ID.
- `momentum_memory_timeline` — Chronological progression of events and changes.
- `momentum_memory_for_path` — File- or directory-scoped memory lookup.
- `momentum_memory_list_entities` — Enumerate tracked entities and relationships.
- `momentum_resume_horizon` — Fetch the bounded `L3.3` Execution Horizon for resuming active work.

### Writes

All writes honor `no-save` directives and strictly exclude secrets, credentials, tokens, private keys, and sensitive PII:

- `momentum_write_memory` — Persist a typed durable memory (`fact`, `decision`, `constraint`, `procedure`).
- `momentum_checkpoint` — Record milestone progress and next actions before pausing or switching harnesses.
- `momentum_create_goal` — Create a new Momentum goal for the workspace.
- `momentum_record_attempt` — Record a concrete implementation attempt and its reusable outcome.

## Key State Invariants

| Operation | Expected Field / Invariant | Skill Behavior |
| --- | --- | --- |
| `status` / `momentum_get_session_binding` | `bound: true` | `/momentum` skips confirmation and confirms active binding in 1 line; `/recall` and `/sync` skip binding prompts and never silently rebind. |
| `status` / `momentum_get_session_binding` | `bound: false` | `/momentum`, `/recall`, and `/sync` present candidate session details and require explicit user confirmation before binding. |
| `recall` / L3.3 MCP tools | `<= 4 KiB` (`--max-bytes 4096`) | Context injection stays bounded and source-cited. |
| `detach` / `momentum_detach_session` | `detached: true`, `history_preserved: true` | `/detach` confirms zero deletion of recorded memories, decisions, goals, checkpoints, or session history. |
