# CLI and MCP Contract Reference (`LEDGE 3.5` / `l3.5`)

All skills and proactive hook templates in `tacticodotsi/momentum-skills` target the exact local **Momentum `LEDGE 3.5` (`l3.5`)** CLI and MCP contracts shared by **Momentum CLI (`m`)** and **Momentum ADE (`momentumd`)** over `$MOMENTUM_HOME`. Existing `$MOMENTUM_HOME` stores created by earlier Momentum releases remain backward-compatible in place.

## Auto-Detection Matrix

| Priority | Path | Probe | Transport |
| --- | --- | --- | --- |
| 1 | **Path A: MCP Connected** | Momentum MCP tools present in active toolset | Direct MCP tool calls (`momentum_*`) |
| 2 | **Path B: Zero-MCP CLI (`m`)** | `m --version` succeeds | `m <subcommand> ... --json` (or `m mem <subcommand> ... --json`) |
| 3 | **Path B: Zero-MCP CLI (`momentumd`)** | `momentumd --version` succeeds | `momentumd mem <subcommand> ... --json` |
| 4 | **Path C: Not Installed** | Neither MCP nor local binaries available | Stop without fabricating memory; show ADE (`https://momentumachines.com/download/`) and CLI (`https://momentumachines.com/download/#cli`) links |

## Exact CLI Contract (`m`, `m mem`, or `momentumd mem`)

Every memory subcommand below is identical across `m <subcommand>`, `m mem <subcommand>`, and `momentumd mem <subcommand>` and supports `--json` for deterministic machine-readable output:

```text
status [--workspace <DIR>] [--harness-session <ID>] [--json]
projects [--json]
sessions [--project <NAME|PATH|ALL>] [--filter <Q>] [--limit 20] [--json]
recall [<QUERY>] [--project <NAME|PATH|ALL>] [--mode auto|search|aggregate|horizon|session|summary|timeline|conflicts] [--source-id <ID>] [--max-bytes 4096] [--json]
summarize [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]
conflicts [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]
timeline [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]
nudge [--workspace <DIR>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--tool <TOOL_NAME>] [--path <FILE_PATH>] [--query <TEXT>] [--stdin] [--format json|hook-text|claude-hook|cursor-hook] [--max-bytes 1024] [--json]
attach [--session <ID>] [--goal <GID>] [--new-goal <TITLE>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--json]
detach [--workspace <DIR>] [--harness-session <ID>] [--json]
remember "<TEXT>" [--kind fact|decision|constraint|procedure] [--project <NAME|PATH>] [--json]
checkpoint "<PROGRESS>" [--next "<ACTIONS>"] [--project <NAME|PATH>] [--json]
```

### One-Command Proactive Hook Manager

```text
m hooks print|install|uninstall|status --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
```

### Stdio MCP Launch Commands

```text
m mcp
momentumd mcp --standalone
```

## Canonical `nudge` JSON Schema (`l3.5`)

`m mem nudge ... --json` (or `--format json`) and `momentum_memory_nudge` share the exact canonical v1 schema below (`<10ms`, `$0` LLM, bounded to `<= 1024` bytes / `<= 1 KiB`):

```json
{
  "engine": "l3.5",
  "schema_version": 1,
  "bound": true,
  "project": "momentum-api",
  "session_id": "sess_01j9example",
  "elapsed_ms": 3,
  "hit_count": 1,
  "truncated": false,
  "items": [
    {
      "id": "mem_01j9dec1",
      "kind": "decision",
      "path": "src/auth/tokens.ts",
      "source_id": "sess_01j9prior",
      "summary": "Refresh token rotation must remain single-use across all clients.",
      "reason": "path_match"
    }
  ],
  "nudge_text": "[Momentum l3.5] src/auth/tokens.ts: Refresh token rotation must remain single-use across all clients (decision, sess_01j9prior)."
}
```

Required top-level fields:
- `engine`: `"l3.5"`
- `schema_version`: `1`
- `bound`: boolean indicating whether the workspace or harness session is bound
- `project`: active Momentum project name (empty when unbound)
- `session_id`: active Momentum session ID (empty when unbound)
- `elapsed_ms`: local deterministic lookup duration in milliseconds (`<10ms` target)
- `hit_count`: number of returned memory items
- `truncated`: boolean indicating whether output was clipped to respect `--max-bytes 1024`
- `items`: array of recalled items with source provenance, each containing exact keys `id`, `kind`, `path`, `source_id`, `summary`, and `reason`
- `nudge_text`: formatted bounded reminder string (`<= 1024` bytes / `<= 1 KiB`, empty string on miss or when unbound)

Supported `nudge --format` values:
- `json`: Canonical `l3.5` schema above (equivalent to `--json`).
- `hook-text`: Compact bounded plain text (`<= 1024` bytes) for stdout-based harnesses (Codex, Antigravity / Agy, Windsurf).
- `claude-hook`: Structured JSON (`hookSpecificOutput.additionalContext`) for Claude Code and Gemini CLI.
- `cursor-hook`: Cursor's documented hook runner JSON (`{"continue": true}` or `{"continue": true, "additional_context": "..."}`).

## Exact MCP Tool Contract (20 Tools)

### Discovery & Lifecycle (5)

- `momentum_list_projects`: Discover locally registered Momentum projects (current workspace and sibling local projects).
- `momentum_search_sessions`: Search local Momentum sessions by project, query, or recency.
- `momentum_get_session_binding`: Check current harness session binding (`bound: true|false`, bound project/session/goal).
- `momentum_attach_session`: Bind the current harness session to an existing Momentum session or goal (only after explicit user confirmation when unbound).
- `momentum_detach_session`: Non-destructively detach the current harness session (`detached: true`, `history_preserved: true`).

### Recall (`LEDGE 3.5` / `l3.5`) & Proactive Nudges (11)

Recall workflows keep injected context bounded to `<= 4 KiB` (`4096` bytes), and proactive nudges enforce a strict `<= 1 KiB` (`1024` bytes) ceiling:

- `momentum_query_memory`: High-level bounded memory retrieval (`<= 4096` bytes).
- `momentum_memory_search`: Ranked semantic and lexical search over local memory (`<= 4096` bytes).
- `momentum_memory_aggregate_set`: Aggregated synthesis across multiple related facts, decisions, or constraints (`<= 4096` bytes).
- `momentum_memory_get_session`: Retrieve context from a specific session source ID (`<= 4096` bytes).
- `momentum_memory_timeline`: Chronological progression of events, milestones, and changes (`<= 4096` bytes).
- `momentum_memory_for_path`: File- or directory-scoped memory lookup (`<= 4096` bytes).
- `momentum_memory_list_entities`: Enumerate tracked entities and relationships (`<= 4096` bytes).
- `momentum_resume_horizon`: Fetch the bounded `LEDGE 3.5` Execution Horizon for resuming active work (`<= 4096` bytes).
- `momentum_memory_summarize_scope`: Produce a bounded (`<= 4096` bytes) scoped summary of a project, path, or topic.
- `momentum_memory_find_conflicts`: Detect contradicting decisions, superseding constraints, or stale assumptions (`<= 4096` bytes).
- `momentum_memory_nudge`: Return a deterministic, read-only proactive nudge (`<= 1024` bytes / `<= 1 KiB`, `<10ms`, `$0` LLM cost).

### Writes (4)

All writes honor `no-save` directives and strictly exclude secrets, credentials, tokens, private keys, and sensitive PII:

- `momentum_write_memory`: Persist a typed durable memory (`fact`, `decision`, `constraint`, `procedure`).
- `momentum_checkpoint`: Record milestone progress and next actions before pausing or switching harnesses.
- `momentum_create_goal`: Create a new Momentum goal for the workspace.
- `momentum_record_attempt`: Record a concrete implementation attempt and its reusable outcome.

## Key State Invariants

| Operation | Expected Field / Invariant | Skill & Hook Behavior |
| --- | --- | --- |
| `status` / `momentum_get_session_binding` | `bound: true` | `/momentum` skips confirmation and confirms active binding in 1 line; `/recall` and `/sync` skip binding prompts and never silently rebind. |
| `status` / `momentum_get_session_binding` | `bound: false` | `/momentum`, `/recall`, and `/sync` present candidate session details and require explicit user confirmation before binding; `m mem nudge` fails open cleanly. |
| `recall` / `summarize` / `conflicts` / `timeline` / L3.5 recall tools | `<= 4 KiB` (`--max-bytes 4096`) | Context injection stays bounded and source-cited. |
| `nudge` / `momentum_memory_nudge` | `<= 1 KiB` (`--max-bytes 1024`), `<10ms`, `$0` LLM | Deterministic read-only proactive nudges never block harnesses and never write secrets. |
| `detach` / `momentum_detach_session` | `detached: true`, `history_preserved: true` | `/detach` confirms zero deletion of recorded memories, decisions, goals, checkpoints, or session history. |

See [`harness-setup.md`](harness-setup.md) and [`../hooks/README.md`](../hooks/README.md) for harness-specific setup and hook templates.
