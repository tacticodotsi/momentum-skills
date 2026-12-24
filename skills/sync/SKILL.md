---
name: sync
description: "Alias for /recall: zero-prompt local and cross-project recall from Momentum LEDGE 3.5 (l3.5) memory. Run /sync or /sync <project-or-topic> (for example, /sync pathways) for bounded (<= 4 KiB) source-cited recall, summaries, conflict checks, and timelines (or <= 1 KiB deterministic nudges) across MCP or local m / momentumd CLI, skipping bind prompts if already bound and confirming before binding if unbound."
---

# `/sync`: Alias for `/recall` (Zero-Prompt Local & Cross-Project Recall)

`/sync` is the direct alias for [`/recall`](../recall/SKILL.md). It pulls bounded (`<= 4 KiB`) **Momentum LEDGE 3.5 (`l3.5`)** memory from the current workspace or any sibling local project stored in `$MOMENTUM_HOME` with **zero prompt required** (`/sync`) or scoped to a project or topic (`/sync pathways`, `/sync deployment constraints`).

## Step 1: Probe Local Momentum Environment

Detect the active Momentum transport in priority order:

- **Path A (MCP Connected):** Use Momentum MCP tools (`momentum_get_session_binding`, `momentum_list_projects`, `momentum_search_sessions`, `momentum_attach_session`, `momentum_query_memory`, `momentum_memory_search`, `momentum_memory_aggregate_set`, `momentum_memory_get_session`, `momentum_memory_timeline`, `momentum_memory_for_path`, `momentum_memory_list_entities`, `momentum_resume_horizon`, `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, `momentum_memory_nudge`).
- **Path B (Zero-MCP CLI Fallback):** Check `m --version` (prefix `m` or `m mem`), else check `momentumd --version` (prefix `momentumd mem`). Always pass `--json`. If the binary is older and rejects a subcommand, report honestly and advise updating (`m update` or download latest).
- **Path C (Not Installed):** Stop immediately without fabricating memory. Direct the user to:
  - Momentum ADE: https://momentumachines.com/download/
  - Momentum CLI (`m`): https://momentumachines.com/download/#cli

## Step 2: Check Current Binding Status First

Check binding state without mutating it:

- **Path A (MCP):** `momentum_get_session_binding`
- **Path B (CLI):** `m status --workspace "<DIR>" [--harness-session "<ID>"] --json` (or `momentumd mem status ... --json`)

Record `bound` (`true` or `false`) and the currently bound project/session if present.

## Step 3: Discover Local Projects & Run Bounded (`<= 4 KiB`) `LEDGE 3.5` Recall

1. List all local Momentum projects (current workspace and sibling local projects):
   - **Path A (MCP):** `momentum_list_projects`
   - **Path B (CLI):** `m projects --json`
2. Resolve target scope:
   - **No argument (`/sync`):** Match current CWD to a local Momentum project (or fall back to `--project ALL` / `momentum_search_sessions` if CWD is unregistered).
   - **Project or topic (`/sync <project-or-topic>`, e.g., `/sync pathways`):** Match sibling local project names/paths first to support cross-project recall; otherwise query the current project and `--project ALL` as appropriate.
3. Run bounded (`<= 4096` bytes) `LEDGE 3.5` recall (or `<= 1 KiB` / `1024` bytes for deterministic nudges):
   - **Path A (MCP):** Use `momentum_memory_search`, `momentum_memory_aggregate_set`, `momentum_memory_summarize_scope` (`<= 4096` bytes), `momentum_memory_find_conflicts` (`<= 4096` bytes), `momentum_memory_get_session`, `momentum_resume_horizon`, and `momentum_query_memory` (plus `momentum_memory_timeline`, `momentum_memory_for_path`, `momentum_memory_list_entities`, and `momentum_memory_nudge` `<= 1024` bytes / `<10ms` / `$0` LLM when useful), keeping recalled context `<= 4 KiB`.
   - **Path B (CLI):**
     ```bash
     m recall [<QUERY>] [--project "<NAME|PATH|ALL>"] --mode auto --max-bytes 4096 --json
     # Supported modes: auto|search|aggregate|horizon|session|summary|timeline|conflicts [--source-id "<ID>"]
     m summarize [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m conflicts [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m timeline [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m mem nudge [--workspace "<DIR>"] [--project "<NAME|PATH>"] [--path "<FILE_PATH>"] [--query "<TEXT>"] [--stdin] [--format json|hook-text|claude-hook|cursor-hook] --max-bytes 1024 --json
     ```

## Step 4: Present Source-Cited Summary

Summarize the retrieved results cleanly with source/session citations (honoring `no-save` and never echoing secrets):

- **Scope & Sources:** Project(s) and session/source IDs consulted
- **Decisions & Constraints:** Settled choices and invariants
- **Relevant Memory, Timeline & Conflicts:** Key facts, chronological shifts, and any conflicts flagged by `conflicts` / `momentum_memory_find_conflicts`
- **Execution Horizon:** Active goal and next actions (if available)

## Step 5: Smart Post-Recall Binding Behavior

- **If ALREADY bound (`bound: true`):** **Skip any binding prompt.** Return the recalled context and continue working. **Never silently rebind**, even after a cross-project `/sync` from another local project.
- **If NOT bound (`bound: false`):** Identify the best candidate Momentum session from the recall results (or `m sessions --project "<TARGET>" --limit 20 --json` / `momentum_search_sessions`), show its project, session/goal title, ID, and last active time, and **ask the user to confirm before binding** (Confirm bind / Pick another / Stay unbound). Run `momentum_attach_session` or `m attach --session "<ID>" [--goal "<GID>"] [--project "<NAME|PATH>"] [--harness "<H>"] [--harness-session "<ID>"] --json` only after explicit confirmation.

See [`/recall`](../recall/SKILL.md) for the canonical recall reference, [`/momentum`](../momentum/SKILL.md) for full-session coordination, [`/detach`](../detach/SKILL.md) for non-destructive detach, and [`hooks/README.md`](../../hooks/README.md) for proactive `m mem nudge` hooks.
