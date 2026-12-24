---
name: detach
description: "Non-destructively detach the current coding harness session from Momentum LEDGE 3.5 (l3.5) without deleting any recorded memories, decisions, goals, checkpoints, or session history. Auto-detects MCP or local m / momentumd CLI, optionally offers one final checkpoint, verifies detached: true and history_preserved: true, and keeps proactive hooks fail-open."
---

# `/detach`: Non-Destructive Session Detach

Detach the active coding harness session from **Momentum LEDGE 3.5 (`l3.5`)** cleanly **without deleting or modifying any previously recorded memories, decisions, goals, checkpoints, or session history**.

Works seamlessly for both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) users via Momentum MCP or zero-MCP CLI fallback.

## Step 1: Probe Local Momentum Environment

Detect the active transport in priority order:

- **Path A (MCP Connected):** Check for `momentum_get_session_binding`, `momentum_detach_session`, and `momentum_checkpoint` (plus `momentum_write_memory`; read-only `LEDGE 3.5` tools such as `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, and `momentum_memory_nudge` remain non-destructive).
- **Path B (Zero-MCP CLI Fallback):** Check `m --version` (prefix `m` or `m mem`), else check `momentumd --version` (prefix `momentumd mem`). Always pass `--json`. If the installed binary rejects the subcommand due to an older version, report honestly and advise updating (`m update` or download latest).
- **Path C (Not Installed):** Stop cleanly. Do not fabricate state. Report that Momentum was not detected locally and share:
  - Momentum ADE: https://momentumachines.com/download/
  - Momentum CLI (`m`): https://momentumachines.com/download/#cli

## Step 2: Check Current Binding

Inspect whether the current session is attached to Momentum:

- **Path A (MCP):** Call `momentum_get_session_binding`.
- **Path B (CLI):**
  ```bash
  m status --workspace "<DIR>" [--harness-session "<ID>"] --json
  # or: momentumd mem status --workspace "<DIR>" [--harness-session "<ID>"] --json
  ```

If `bound: false`:
- Tell the user this session is already detached (not bound to any Momentum session) and confirm that all local Momentum history remains intact. Stop here.

## Step 3: Optional Final Checkpoint (Only If Appropriate)

Before detaching an active session:

- Check whether meaningful unsaved milestone progress, next actions, or a durable decision occurred during this session that has not yet been recorded.
- If **yes** (and the user has not indicated `no-save` or asked to detach immediately without saving), briefly ask if they want to save one final checkpoint before detaching.
- If the user declines, asked for an immediate detach, or there is no unsaved milestone progress, skip directly to Step 4.
- If the user confirms saving a final checkpoint (never including secrets, credentials, tokens, or PII):
  - **Path A (MCP):** Call `momentum_checkpoint` (and `momentum_write_memory` only if an unrecorded durable decision needs saving).
  - **Path B (CLI):**
    ```bash
    m checkpoint "<PROGRESS>" --next "<ACTIONS>" [--project "<NAME|PATH>"] --json
    ```

## Step 4: Execute Non-Destructive Detach

Unbind the harness session from Momentum:

- **Path A (MCP):** Call `momentum_detach_session`.
- **Path B (CLI):**
  ```bash
  m detach --workspace "<DIR>" [--harness-session "<ID>"] --json
  # or: momentumd mem detach --workspace "<DIR>" [--harness-session "<ID>"] --json
  ```

## Step 5: Verify and Confirm History Preservation

Check the returned response for both fields:
- `detached: true`
- `history_preserved: true`

Report concisely to the user:
1. The detached Momentum project/session identifier.
2. Explicit confirmation that **`detached: true`** and **`history_preserved: true`**. **Zero previously recorded Momentum memories, decisions, goals, checkpoints, or session history were deleted.**
3. Proactive hooks note: If the user has Phase 1.5 proactive hooks installed (`m mem nudge` / `momentum_memory_nudge`, `<= 1 KiB`, `<10ms`, `$0` LLM), those hooks fail open cleanly with `bound: false` once detached (and can also be uninstalled via `m hooks uninstall --harness <name>`).
4. Note that they can reattach anytime with [`/momentum`](../momentum/SKILL.md) or pull read-only `LEDGE 3.5` context (including bounded `<= 4 KiB` recall, `momentum_memory_summarize_scope`, and `momentum_memory_find_conflicts`) anytime with [`/recall`](../recall/SKILL.md) or [`/sync`](../sync/SKILL.md).
