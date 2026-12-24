---
name: momentum
description: "Attach local Momentum LEDGE 3.5 (l3.5) memory to the entire coding session across Claude Code, Codex, Cursor, Gemini CLI, Antigravity, Windsurf, and Claude Desktop. Auto-detects Momentum MCP or local m / momentumd CLI, skips confirmation if already bound, confirms before binding when unbound, and enforces bounded recall (<= 4 KiB), proactive nudges (<= 1 KiB), typed writes, checkpoints, and privacy rules."
---

# `/momentum`: Whole-Session Memory Attach & Coordinator

Attach local **Momentum LEDGE 3.5 (`l3.5`)** memory to the current coding session so context, decisions, constraints, conflict checks, timelines, and execution horizons carry cleanly across projects, sessions, and harnesses.

Works identically for both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) users. Both read and write the same local `$MOMENTUM_HOME` store.

## Step 1: Probe Local Momentum Environment

Detect the available transport in strict priority order. Do not fabricate or guess memory if Momentum is unavailable.

### Path A: Momentum MCP Connected (Preferred)

Check whether Momentum MCP tools are available in your active toolset:

- **Discovery & Lifecycle:** `momentum_list_projects`, `momentum_search_sessions`, `momentum_get_session_binding`, `momentum_attach_session`, `momentum_detach_session`
- **Recall (`LEDGE 3.5` / `l3.5`):** `momentum_query_memory`, `momentum_memory_search`, `momentum_memory_aggregate_set`, `momentum_memory_get_session`, `momentum_memory_timeline`, `momentum_memory_for_path`, `momentum_memory_list_entities`, `momentum_resume_horizon`, `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, `momentum_memory_nudge`
- **Writes:** `momentum_write_memory`, `momentum_checkpoint`, `momentum_create_goal`, `momentum_record_attempt`

If present, use Path A directly without shell commands.

### Path B: Zero-MCP CLI Fallback

If Momentum MCP tools are not connected, probe the local binaries in shell:

1. Run `m --version`. If it succeeds, use `m` (or `m mem`, identical subcommands) as your CLI prefix (`m <subcommand> ... --json`).
2. Otherwise run `momentumd --version`. If it succeeds, use `momentumd mem` as your CLI prefix (`momentumd mem <subcommand> ... --json`).

Always pass `--json` for structured output. If an installed binary exits with an unknown subcommand error (older release), report the version honestly and direct the user to update (`m update` or the download links below) rather than inventing memory.

### Path C: Momentum Not Installed Locally

If neither Momentum MCP tools nor `m` nor `momentumd` are found:

1. Stop immediately. **Never fabricate or guess Momentum memories, goals, or session history.**
2. Report concisely that Momentum was not detected locally, and provide exact install links:
   - **Momentum ADE (Desktop + `momentumd`):** https://momentumachines.com/download/
   - **Momentum CLI (`m`):** https://momentumachines.com/download/#cli
3. Note that if Momentum is already installed outside `PATH`, the user can add `m` or `momentumd` to `PATH`, or connect Momentum MCP (`m mcp` or `momentumd mcp --standalone`).

## Step 2: Check Current Session Binding

Check whether this harness session is already attached to a Momentum session:

- **Path A (MCP):** Call `momentum_get_session_binding` (passing the workspace directory and harness session ID when available).
- **Path B (CLI):** Run:
  ```bash
  m status --workspace "<DIR>" [--harness-session "<ID>"] --json
  # or: momentumd mem status --workspace "<DIR>" [--harness-session "<ID>"] --json
  ```

### If ALREADY Bound (`bound: true`)

1. **Skip the confirmation prompt immediately.** Never ask the user to re-confirm an active binding.
2. Confirm the active Momentum project, session, and goal in **one concise line** (for example: `Momentum attached: <project> / <session-or-goal> (<session_id>).`).
3. Load the bounded (`<= 4 KiB`) `LEDGE 3.5` Execution Horizon:
   - **Path A (MCP):** `momentum_resume_horizon` (or `momentum_query_memory` bounded to `<= 4096` bytes).
   - **Path B (CLI):** `m recall --mode horizon --max-bytes 4096 --json`
4. Proceed directly with the user's request.

### If NOT Bound (`bound: false`)

1. Discover local Momentum projects and candidate sessions matching the current working directory, repository name, or recent activity:
   - **Path A (MCP):** Call `momentum_list_projects` and `momentum_search_sessions` (search the workspace match first; if none matches, inspect recent sessions across projects). Optionally fetch a short bounded preview via `momentum_resume_horizon`, `momentum_memory_summarize_scope`, or `momentum_query_memory`.
   - **Path B (CLI):** Run:
     ```bash
     m projects --json
     m sessions --project "<NAME|PATH|ALL>" [--filter "<Q>"] --limit 20 --json
     m recall --project "<CANDIDATE_PROJECT>" --mode horizon --max-bytes 4096 --json
     ```
     Use `--project ALL` if the current directory is not yet registered as a Momentum project or has no sessions.
2. Present the best candidate Momentum session(s) concisely, showing for each:
   - **Project name** (and workspace path)
   - **Session / goal title** and ID
   - **Last active time**
   - **Short recalled context** (1 to 3 crisp lines summarizing current focus or recent decisions)
3. **Ask the user to confirm before binding.** Never silently attach an unbound session. Offer four clear choices:
   - **Confirm candidate:** Bind to the suggested session.
   - **Pick another project or session:** Choose from another listed local project or session.
   - **Start a new Momentum goal:** Create and attach a new goal for this workspace.
   - **Cancel:** Keep the session unbound.
4. Once the user confirms, perform the attach:
   - **Path A (MCP):** Call `momentum_attach_session` (or `momentum_create_goal` followed by `momentum_attach_session` when starting a new goal).
   - **Path B (CLI):** Run:
     ```bash
     m attach --session "<ID>" [--goal "<GID>"] [--project "<NAME|PATH>"] [--harness "<H>"] [--harness-session "<ID>"] --json
     # Or to start a new goal:
     m attach --new-goal "<TITLE>" --project "<NAME|PATH>" [--harness "<H>"] [--harness-session "<ID>"] --json
     ```
5. After attaching, load the bounded (`<= 4 KiB`) `LEDGE 3.5` Execution Horizon (`momentum_resume_horizon` or `m recall --mode horizon --max-bytes 4096 --json`) and continue with the user's task.

## Step 3: Session-Long Continuity Discipline

While this session remains attached to Momentum, follow five rules:

### 1. Bounded Recall (`<= 4 KiB`) Before Substantive Work

Before editing architecture, debugging recurring failures, or touching sensitive subsystems, retrieve bounded (`<= 4096` bytes) `LEDGE 3.5` context:

- **Path A (MCP):**
  - `momentum_query_memory` / `momentum_memory_search` for targeted lookup
  - `momentum_memory_aggregate_set` for synthesizing across multiple decisions or entities
  - `momentum_memory_summarize_scope` (`<= 4096` bytes) for a scoped project or subsystem summary
  - `momentum_memory_find_conflicts` (`<= 4096` bytes) to detect contradicting decisions, constraints, or outdated assumptions before editing
  - `momentum_memory_get_session` to inspect a specific prior session
  - `momentum_memory_timeline` for chronological changes
  - `momentum_memory_for_path` for file- or directory-scoped history
  - `momentum_memory_list_entities` for known entities and relationships
  - `momentum_resume_horizon` for active goal and next-action state
- **Path B (CLI):**
  ```bash
  m recall "<QUERY>" [--project "<NAME|PATH|ALL>"] --mode auto --max-bytes 4096 --json
  # Supported modes: auto|search|aggregate|horizon|session|summary|timeline|conflicts [--source-id "<ID>"]
  m summarize [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
  m conflicts [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
  m timeline [--project "<NAME|PATH|ALL>"] [--query "<Q>"] --max-bytes 4096 --json
  ```

### 2. Proactive Deterministic Nudges (`<= 1 KiB`, `<10ms`, `$0` LLM)

For lightweight, deterministic, path- or tool-triggered nudges during active coding:

- **Path A (MCP):** Call `momentum_memory_nudge` (strict `<= 1024` bytes / `<= 1 KiB`, `<10ms`, `$0` LLM cost).
- **Path B (CLI):**
  ```bash
  m mem nudge [--workspace "<DIR>"] [--project "<NAME|PATH>"] [--harness "<H>"] [--harness-session "<ID>"] [--tool "<TOOL_NAME>"] [--path "<FILE_PATH>"] [--query "<TEXT>"] [--stdin] [--format json|hook-text|claude-hook|cursor-hook] [--max-bytes 1024] --json
  ```
- **Automatic Harness Hooks:** When the user wants automatic `PostToolUse` / `UserPromptSubmit` nudges in their harness, install or inspect hooks in one command:
  ```bash
  m hooks install --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
  ```
  See [`hooks/README.md`](../../hooks/README.md) for fail-open templates and hook lifecycle commands (`print|install|uninstall|status`).

### 3. Typed Memory Writes at Meaningful Boundaries

Persist durable knowledge at clear boundaries (after a settled design choice, verified root cause, hard invariant, or repeatable procedure) rather than trivial scratchpad chatter:

- **Path A (MCP):**
  - `momentum_write_memory` with an explicit type (`fact`, `decision`, `constraint`, `procedure`)
  - `momentum_record_attempt` when a concrete implementation attempt succeeds or fails with a reusable takeaway
- **Path B (CLI):**
  ```bash
  m remember "<TEXT>" --kind fact|decision|constraint|procedure [--project "<NAME|PATH>"] --json
  ```

### 4. Checkpoints Before Pausing or Switching Harnesses

Before ending a milestone, pausing, handing off, or switching harnesses, save a concise progress checkpoint:

- **Path A (MCP):** `momentum_checkpoint`
- **Path B (CLI):**
  ```bash
  m checkpoint "<PROGRESS>" --next "<ACTIONS>" [--project "<NAME|PATH>"] --json
  ```

### 5. Privacy, Redaction, and `no-save` Rules

- **Honor `no-save`:** If the user says `no-save`, `don't save this`, or `off the record`, skip all memory writes and checkpoints for that content.
- **Never save secrets or sensitive PII:** Never write API keys, access tokens, JWTs, OAuth secrets, passwords, private keys, `.env` secrets, payment details, or private credentials into `remember`, `checkpoint`, `momentum_write_memory`, `momentum_checkpoint`, `momentum_create_goal`, or `momentum_record_attempt`. Redact or omit sensitive values before writing.
- **Keep shell arguments safe:** Quote text carefully when passing dynamic strings to `m`, `m mem`, or `momentumd mem`.

## Related Skills & Hooks

- [`/recall`](../recall/SKILL.md) (or [`/sync`](../sync/SKILL.md)): Zero-prompt local or cross-project `LEDGE 3.5` recall (for example, `/recall pathways`) with confirm-before-bind only when unbound.
- [`/detach`](../detach/SKILL.md): Non-destructive detach from the current Momentum session while preserving 100% of stored memory and history.
- [`hooks/README.md`](../../hooks/README.md): Fail-open `<10ms`, `$0`-LLM proactive hook templates (`PostToolUse` & `UserPromptSubmit`).
