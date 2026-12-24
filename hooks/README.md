# Momentum Phase 1.5 Proactive Hooks (`m mem nudge`)

Proactive hooks run deterministic **Momentum LEDGE 3.5 (`l3.5`)** lookups automatically on `PostToolUse` and `UserPromptSubmit` (or harness-native equivalents such as `PreInvocation`, `BeforeAgent`/`AfterTool`, `beforeSubmitPrompt`/`postToolUse`, and `pre_user_prompt`/`post_read_code`/`post_write_code`) so your coding harness gets timely, bounded reminders from `$MOMENTUM_HOME` without waiting for a manual `/recall`.

- **Latency & Cost:** `<10ms` local lookup, `$0` LLM cost (pure deterministic local retrieval over `$MOMENTUM_HOME`, no model calls).
- **Strict Size Cap:** `<= 1024` bytes (`<= 1 KiB`, `--max-bytes 1024`) so proactive nudges never bloat context windows.
- **Fail-Open & Quiet Stderr Guarantee:** Every hook checks for `m` first, silences stderr, and exits `0` cleanly if `m` is missing from `PATH`, errors, or the workspace is unbound (`bound: false`). Hooks never break or block your harness.
- **Privacy & Redaction:** Proactive hooks are strictly read-only. They honor `no-save` rules and secret redaction, never write tool outputs to disk, and never echo secrets, API keys, tokens, private keys, or sensitive PII.

## One-Command Hook Manager (`m hooks`, Authoritative Generator)

`m hooks print --harness <name>` and `m hooks install --harness <name>` are the **authoritative generators for your OS** (macOS, Linux, and Windows) and harness version. Supported harnesses: `codex`, `cursor`, `agy`, `gemini-cli`, `windsurf`, `opencode`, and `claude-code`.

```bash
# Install OS-native fail-open proactive hooks (project or user scope)
m hooks install --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]

# Print the authoritative hook config for your OS without writing files
m hooks print --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--json]

# Check current hook installation status
m hooks status --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--json]

# Remove Momentum hooks cleanly without touching any other harness hooks or Momentum memory
m hooks uninstall --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
```

## Ready-to-Copy POSIX (`sh`/`bash`/`zsh`) Hook Templates

> **Platform note (POSIX vs. Windows):** All 6 `hooks/*.json` templates below are **POSIX (`sh`/`bash`/`zsh`) templates** (macOS, Linux, WSL, Git Bash). Do **not** paste POSIX `|| true` commands directly into Windows `cmd.exe` or Windows PowerShell 5.1, where `|| true` fails closed. On Windows, run **`m hooks install --harness <name>`** (recommended) or use the verified PowerShell fail-open wrapper below.

| Harness | POSIX Template | Target Config Path | Output Format | Timeout Unit |
| --- | --- | --- | --- | --- |
| Claude Code | [`claude-code.json`](claude-code.json) | `.claude/settings.json` or `~/.claude/settings.json` | `claude-hook` | Seconds (`5`) |
| Cursor | [`cursor.json`](cursor.json) | `.cursor/hooks.json` or `~/.cursor/hooks.json` | `cursor-hook` | Harness default |
| Codex | [`codex.json`](codex.json) | `.codex/hooks.json` or `~/.codex/hooks.json` | `hook-text` | Seconds (`5`) |
| Gemini CLI | [`gemini-cli.json`](gemini-cli.json) | `.gemini/settings.json` or `~/.gemini/settings.json` | `claude-hook` | Milliseconds (`5000`) |
| Antigravity / Agy | [`antigravity.json`](antigravity.json) | `.agents/hooks.json` or `~/.gemini/config/hooks.json` | `hook-text` | Seconds (`5`) |
| Windsurf | [`windsurf.json`](windsurf.json) | `.windsurf/hooks.json` or `~/.codeium/windsurf/hooks.json` | `hook-text` | Harness default |

Format summary:
- `hook-text`: Compact bounded plain text (`<= 1024` bytes) for stdout-based harnesses (Codex, Antigravity / Agy, Windsurf).
- `claude-hook`: Structured JSON (`hookSpecificOutput.additionalContext`) for Claude Code and Gemini CLI.
- `cursor-hook`: Cursor's documented hook runner JSON (`{"continue": true}` or `{"continue": true, "additional_context": "..."}`).
- `json`: Canonical `l3.5` schema (same as `--json`).

For OpenCode (`--harness opencode`), run `m hooks print --harness opencode` or `m hooks install --harness opencode`.

## Fail-Open Shell Helpers (POSIX & Windows PowerShell)

All hook commands read the harness event payload from `--stdin` and fail open cleanly with zero stderr noise when `m` is missing or the workspace is unbound:

### POSIX (`sh` / `bash` / `zsh`)

Guarded zero-stderr fail-open forms (used in all 6 `hooks/*.json` templates):

```bash
# Plain bounded text (Codex, Antigravity / Agy, Windsurf)
command -v m >/dev/null 2>&1 && m mem nudge --stdin --format hook-text --max-bytes 1024 2>/dev/null || true

# Claude Code / Gemini CLI structured hook JSON
command -v m >/dev/null 2>&1 && m mem nudge --stdin --format claude-hook --max-bytes 1024 2>/dev/null || true

# Cursor hook runner JSON ({"continue": true, ...})
command -v m >/dev/null 2>&1 && m mem nudge --stdin --format cursor-hook --max-bytes 1024 2>/dev/null || true
```

### Windows (PowerShell 5.1+ / `cmd.exe` Safe, BOM-Free UTF-8)

On Windows, prefer `m hooks install --harness <name>` (which emits an OS-native fail-open command automatically). For manual configuration, wrap the call in PowerShell with explicit BOM-free UTF-8 encodings (`[Text.UTF8Encoding]::new($false)`) before reading and piping stdin (Windows PowerShell 5.1 prepends a UTF-8 BOM under `chcp 65001` and corrupts non-ASCII characters under `chcp 437` if encoding is not set explicitly; never use POSIX `|| true` in `cmd.exe` or PowerShell 5.1):

```powershell
powershell -NoProfile -Command "try { if (Get-Command m -ErrorAction SilentlyContinue) { $e = [Text.UTF8Encoding]::new($false); [Console]::InputEncoding = $e; [Console]::OutputEncoding = $e; $OutputEncoding = $e; $in = [Console]::In.ReadToEnd(); $in | & m mem nudge --harness <name> --stdin --format <fmt> --max-bytes 1024 2>$null } } catch {}; exit 0"
```

Replace `<name>` with your harness (`codex`, `cursor`, `agy`, `gemini-cli`, `windsurf`, `opencode`, `claude-code`) and `<fmt>` with `hook-text` (Codex, Antigravity / Agy, Windsurf), `claude-hook` (Claude Code, Gemini CLI), or `cursor-hook` (Cursor).

## Canonical `nudge` CLI & JSON Schema

Full CLI signature (identical on `m mem nudge`, `m nudge`, and `momentumd mem nudge`):

```text
nudge [--workspace <DIR>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--tool <TOOL_NAME>] [--path <FILE_PATH>] [--query <TEXT>] [--stdin] [--format json|hook-text|claude-hook|cursor-hook] [--max-bytes 1024] [--json]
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
  "hit_count": 1,
  "truncated": false,
  "items": [
    {
      "id": "mem_01j9dec1",
      "kind": "constraint",
      "path": "src/auth/tokens.ts",
      "source_id": "sess_01j9prior",
      "summary": "Refresh token rotation must remain single-use; do not reuse revoked families.",
      "reason": "path_match"
    }
  ],
  "nudge_text": "[Momentum l3.5] src/auth/tokens.ts: Refresh token rotation must remain single-use (constraint, sess_01j9prior)."
}
```

When unbound (`bound: false`) or when no relevant memory matches, `hit_count` is `0`, `items` is `[]`, `nudge_text` is `""`, and the command exits `0`.

See [`../docs/harness-setup.md`](../docs/harness-setup.md) for full skills + MCP + hooks setup per harness, and [`../docs/cli-and-mcp-contract.md`](../docs/cli-and-mcp-contract.md) for the complete `LEDGE 3.5` CLI and MCP specification.
