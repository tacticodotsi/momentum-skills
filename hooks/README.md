# Momentum Phase 1.5 Proactive Hooks (`m mem nudge`)

Proactive hooks run deterministic **Momentum LEDGE 3.5 (`l3.5`)** lookups automatically on `PostToolUse` and `UserPromptSubmit` events so your coding harness gets timely, bounded reminders from `$MOMENTUM_HOME` without waiting for a manual `/recall`.

- **Latency & Cost:** `<10ms` local lookup, `$0` LLM cost (pure deterministic local retrieval over `$MOMENTUM_HOME`, no model calls).
- **Strict Size Cap:** `<= 1024` bytes (`<= 1 KiB`, `--max-bytes 1024`) so proactive nudges never bloat context windows.
- **Fail-Open Guarantee:** Every hook is designed to exit `0` cleanly and emit nothing disruptive if `m` is missing from `PATH`, returns a non-zero status, or the workspace is unbound (`bound: false`). Hooks never break or block your harness.
- **Privacy & Redaction:** Proactive hooks are strictly read-only. They honor `no-save` rules and secret redaction, never write tool outputs to disk, and never echo secrets, API keys, tokens, private keys, or sensitive PII.

## One-Command Hook Manager (`m hooks`)

Instead of editing harness config files by hand, use the built-in `m hooks` command (supports `codex`, `cursor`, `agy`, `gemini-cli`, `windsurf`, `opencode`, and `claude-code`):

```bash
# Install fail-open proactive hooks (project or user scope)
m hooks install --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]

# Preview exact hook config without writing files
m hooks print --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--json]

# Check current hook installation status
m hooks status --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--json]

# Remove Momentum hooks cleanly without touching any other harness hooks or Momentum memory
m hooks uninstall --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
```

## Ready-to-Copy Hook Templates

If you prefer manual configuration, copy or merge the template for your harness:

| Harness | Template | Target Config Path | Output Format |
| --- | --- | --- | --- |
| Claude Code | [`claude-code.json`](claude-code.json) | `.claude/settings.json` or `~/.claude/settings.json` | `claude-hook` |
| Cursor | [`cursor.json`](cursor.json) | `.cursor/hooks.json` or `~/.cursor/hooks.json` | `hook-text` |
| Codex | [`codex.json`](codex.json) | `.codex/hooks.json` or `~/.codex/hooks.json` | `hook-text` |
| Gemini CLI | [`gemini-cli.json`](gemini-cli.json) | `.gemini/settings.json` or `~/.gemini/settings.json` | `claude-hook` |
| Antigravity / Agy | [`antigravity.json`](antigravity.json) | `.agent/hooks.json` or `~/.gemini/antigravity/hooks.json` | `hook-text` |
| Windsurf | [`windsurf.json`](windsurf.json) | `.windsurf/hooks.json` or `~/.codeium/windsurf/hooks.json` | `hook-text` |

For OpenCode (`--harness opencode`), run `m hooks print --harness opencode` or `m hooks install --harness opencode`.

## Fail-Open Shell Helpers (POSIX & PowerShell)

All templates read the harness hook event payload from `--stdin` and fail open so missing binaries or unbound workspaces never interrupt your editor:

### POSIX (macOS / Linux / Git Bash)

Plain bounded text output (`hook-text`):

```bash
m mem nudge --stdin --format hook-text --max-bytes 1024 || true
```

Structured Claude Code / Gemini CLI hook JSON (`claude-hook`):

```bash
m mem nudge --stdin --format claude-hook --max-bytes 1024 || true
```

Optional explicit binary check before invoking:

```bash
command -v m >/dev/null 2>&1 && m mem nudge --stdin --format hook-text --max-bytes 1024 || true
```

### Windows PowerShell

```powershell
powershell -NoProfile -Command "try { if (Get-Command m -ErrorAction SilentlyContinue) { $input | m mem nudge --stdin --format hook-text --max-bytes 1024 } } catch {}; exit 0"
```

Use `--format claude-hook` in place of `--format hook-text` for Claude Code and Gemini CLI hooks. Running `m hooks install --harness <name>` selects the right OS-native fail-open command automatically.

## Canonical `nudge` CLI & JSON Schema

Full CLI signature (identical on `m mem nudge`, `m nudge`, and `momentumd mem nudge`):

```text
nudge [--workspace <DIR>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--tool <TOOL_NAME>] [--path <FILE_PATH>] [--query <TEXT>] [--stdin] [--format json|hook-text|claude-hook] [--max-bytes 1024] [--json]
```

Canonical JSON output schema (`--json` or `--format json`):

```json
{
  "engine": "l3.5",
  "schema_version": 1,
  "bound": true,
  "project": "momentum-api",
  "session_id": "sess_01j9example",
  "elapsed_ms": 3,
  "hit_count": 2,
  "truncated": false,
  "items": [
    {
      "id": "mem_01j9dec1",
      "kind": "constraint",
      "source_id": "sess_01j9prior",
      "path": "src/auth/tokens.ts",
      "text": "Refresh token rotation must remain single-use; do not reuse revoked families."
    }
  ],
  "nudge_text": "[Momentum l3.5] src/auth/tokens.ts: Refresh token rotation must remain single-use (constraint, sess_01j9prior)."
}
```

When unbound (`bound: false`) or when no relevant memory matches, `hit_count` is `0`, `items` is `[]`, `nudge_text` is `""`, and the command exits `0`.

See [`../docs/harness-setup.md`](../docs/harness-setup.md) for full skills + MCP + hooks setup per harness, and [`../docs/cli-and-mcp-contract.md`](../docs/cli-and-mcp-contract.md) for the complete `LEDGE 3.5` CLI and MCP specification.
