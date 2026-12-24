---
name: recall
description: "Zero-prompt local and cross-project recall from Momentum LEDGE 3.5 (l3.5) memory (also accessible via /sync). Run /recall with no arguments or /recall <project-or-topic> (for example, /recall pathways) to retrieve bounded (<= 4 KiB) source-cited decisions, summaries, conflict checks, timelines, and Execution Horizon, or <= 1 KiB deterministic nudges. Skips binding prompts when already bound and confirms before binding when unbound."
---

# `/recall`: Zero-Prompt Local & Cross-Project Recall

Retrieve bounded (`<= 4 KiB`) **Momentum LEDGE 3.5 (`l3.5`)** context from the current project **or any sibling local project** stored in `$MOMENTUM_HOME`. Works with **zero prompt required** (`/recall`) or with a project name or topic (`/recall pathways`, `/recall auth retry policy`).

> **Alias:** `/sync` ([`skills/sync/SKILL.md`](../sync/SKILL.md)) triggers the exact same workflow.

Works seamlessly for both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) users via Momentum MCP or zero-MCP CLI fallback.

## Step 1: Probe Local Momentum Environment

Detect the active transport in priority order:

- **Path A (MCP Connected):** Use Momentum MCP tools (`momentum_get_session_binding`, `momentum_list_projects`, `momentum_search_sessions`, `momentum_attach_session`, `momentum_query_memory`, `momentum_memory_search`, `momentum_memory_aggregate_set`, `momentum_memory_get_session`, `momentum_memory_timeline`, `momentum_memory_for_path`, `momentum_memory_list_entities`, `momentum_resume_horizon`, `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, `momentum_memory_nudge`).
- **Path B (Zero-MCP CLI Fallback):** Check `m --version`; if present use `m <subcommand> ... --json` (or `m mem <subcommand> ... --json`). Otherwise check `momentumd --version`; if present use `momentumd mem <subcommand> ... --json`. If an older binary does not recognize the subcommand, report the version honestly and direct the user to update (`m update` or download latest) without fabricating memory.
- **Path C (Not Installed):** Stop cleanly. **Never fabricate memory.** Tell the user Momentum was not detected locally and share:
  - Momentum ADE: https://momentumachines.com/download/
  - Momentum CLI (`m`): https://momentumachines.com/download/#cli

## Step 2: Check Current Binding Status First

Before recalling or offering any attachment, inspect whether this session is already bound. **Do not mutate or rebind in this step.**

- **Path A (MCP):** Call `momentum_get_session_binding`.
- **Path B (CLI):**
  ```bash
  m status --workspace "<DIR>" [--harness-session "<ID>"] --json
  # or: momentumd mem status --workspace "<DIR>" [--harness-session "<ID>"] --json
  ```

Record `bound` (`true` or `false`) and, if bound, the currently bound project and session ID.

## Step 3: Discover Local Projects & Run Bounded (`<= 4 KiB`) `LEDGE 3.5` Recall

1. **Discover all local Momentum projects** (both the current workspace and sibling local projects):
   - **Path A (MCP):** Call `momentum_list_projects`.
   - **Path B (CLI):**
     ```bash
     m projects --json
     ```
2. **Resolve scope from the user's invocation:**
   - **Zero-prompt (`/recall` with no arguments):** Match the current working directory against the returned local projects. If the workspace matches a project, recall that project's active horizon and recent decisions; if it does not match any registered project yet, inspect recent cross-project context (`--project ALL` / `momentum_search_sessions`).
   - **Project name or path (for example, `/recall pathways`):** Match the argument against local project names and paths from `projects` / `momentum_list_projects`. When it matches a sibling local project (such as `pathways`), target that project directly so the user can pull background from another local project into the current session.
   - **Topic or mixed query (for example, `/recall pathways billing webhook` or `/recall redis retry`):** If a prefix matches a local project, scope to that project and pass the rest as `<QUERY>`. Otherwise search the current project first and broaden to `--project ALL` when cross-project memory is relevant.
3. **Execute bounded (`<= 4 KiB` / `4096` bytes) `LEDGE 3.5` recall (or `<= 1 KiB` nudge when checking a single file/tool):**
   - **Path A (MCP):** Combine the appropriate `LEDGE 3.5` tools while keeping total recalled payload bounded to `<= 4 KiB` (and `<= 1 KiB` for nudges):
     - `momentum_memory_search` for ranked semantic and lexical memory retrieval
     - `momentum_memory_aggregate_set` when synthesizing multiple facts, decisions, or constraints across a topic or project
     - `momentum_memory_summarize_scope` (`<= 4096` bytes) for a concise scope-wide architectural or project summary
     - `momentum_memory_find_conflicts` (`<= 4096` bytes) to surface conflicting decisions, superseding rules, or stale assumptions
     - `momentum_memory_get_session` to pull full context from a key candidate session
     - `momentum_resume_horizon` and `momentum_query_memory` for active goal state and Execution Horizon
     - `momentum_memory_timeline`, `momentum_memory_for_path`, or `momentum_memory_list_entities` when chronological order, file-specific history, or entity lookups help answer the recall
     - `momentum_memory_nudge` (`<= 1024` bytes / `<= 1 KiB`, `<10ms`, `$0` LLM) for fast deterministic file- or tool-scoped nudges
   - **Path B (CLI):** Run bounded JSON recall (defaulting to `--max-bytes 4096`, or `--max-bytes 1024` for `nudge`):
     ```bash
     # Auto-routed bounded recall (zero-prompt or with query/project):
     m recall [<QUERY>] [--project "<NAME|PATH|ALL>"] --mode auto --max-bytes 4096 --json

     # Focused recall modes: auto|search|aggregate|horizon|session|summary|timeline|conflicts
     m recall [<QUERY>] --project "<NAME|PATH|ALL>" --mode horizon --max-bytes 4096 --json
     m recall "<QUERY>" --project "<NAME|PATH|ALL>" --mode search --max-bytes 4096 --json
     m recall "<QUERY>" --project "<NAME|PATH|ALL>" --mode aggregate --max-bytes 4096 --json
     m recall --project "<NAME|PATH|ALL>" --mode session --source-id "<ID>" --max-bytes 4096 --json
     m recall [<QUERY>] --project "<NAME|PATH|ALL>" --mode summary --max-bytes 4096 --json
     m recall [<QUERY>] --project "<NAME|PATH|ALL>" --mode timeline --max-bytes 4096 --json
     m recall [<QUERY>] --project "<NAME|PATH|ALL>" --mode conflicts --max-bytes 4096 --json

     # Direct LEDGE 3.5 shorthand subcommands (identical on m, m mem, and momentumd mem):
     m summarize [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m conflicts [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m timeline [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
     m mem nudge [--workspace "<DIR>"] [--project "<NAME|PATH>"] [--path "<FILE_PATH>"] [--query "<TEXT>"] [--stdin] [--format json|hook-text|claude-hook|cursor-hook] --max-bytes 1024 --json
     ```
     (Substitute `momentumd mem` for `m` when running via Momentum ADE daemon.)

## Step 4: Present a Crisp, Source-Cited Summary

Return a tight, scannable brief grounded strictly in the retrieved tool or CLI output:

- **Recalled Scope & Sources:** Project name(s) and cited session or source IDs (plus timestamps when present).
- **Decisions & Constraints:** Settled architectural choices, invariants, or boundaries with source citations.
- **Active Memory, Timeline & Conflicts:** Key facts, chronological shifts, or any conflicting decisions flagged by `conflicts` / `momentum_memory_find_conflicts`.
- **Execution Horizon:** Active goal, recent checkpoint progress, and next actions (if available).

If no matching local memory exists, state that plainly without guessing. Honor `no-save` rules and never echo secrets if any raw excerpt looks sensitive.

## Step 5: Smart Post-Recall Binding Behavior

Check the `bound` flag recorded in Step 2:

### If ALREADY Bound (`bound: true`)

- **Skip any binding prompt completely.** Return the recalled summary and continue helping the user.
- **Never silently rebind**, even when the user just recalled cross-project background from Project A (for example, `pathways`) while currently bound to Project B. Keep the existing binding untouched. (If the user explicitly asks to switch projects later, use [`/detach`](../detach/SKILL.md) and [`/momentum`](../momentum/SKILL.md).)

### If NOT Bound (`bound: false`)

Because an auto-selected recall candidate is not always the session the user wants to bind (for example, read-only reference from a sibling project), **never auto-bind without asking**:

1. Identify the single most relevant candidate Momentum session from the recall results (or query `m sessions --project "<TARGET>" --limit 20 --json` / `momentum_search_sessions`).
2. After showing the recalled summary, **ask the user to confirm before binding** this harness session to that Momentum session, listing:
   - Project name
   - Session / goal title and session ID
   - Last active time
3. Offer clear options:
   - **Confirm bind** to the suggested session
   - **Pick another** local project or session
   - **Stay unbound** (keep this as a read-only recall)
4. Only execute `momentum_attach_session` or `m attach --session "<ID>" [--goal "<GID>"] [--project "<NAME|PATH>"] [--harness "<H>"] [--harness-session "<ID>"] --json` **after** explicit user confirmation. Once bound, follow the session continuity rules in [`/momentum`](../momentum/SKILL.md).
