# Harness Setup Guide (`LEDGE 3.5` + Proactive Hooks)

This guide gives copy-paste setup instructions for **Skills-only (Zero-MCP)**, **Phase 1.5 Proactive Hooks (`m mem nudge`)**, and **MCP** modes across Claude Code, Codex, Cursor, Claude Desktop, Gemini CLI, Antigravity (Agy), Windsurf, and OpenCode.

## Shared `$MOMENTUM_HOME` Store

Both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) store local `LEDGE 3.5` (`l3.5`) memory in `$MOMENTUM_HOME` (defaulting to the standard platform user data path when unset). Existing `$MOMENTUM_HOME` stores from earlier Momentum releases remain backward-compatible in place. You can mix Momentum ADE, `m`, Skills-only CLI mode, Proactive Hooks, and MCP mode across harnesses on the same machine and they will share the same local projects, sessions, decisions, conflict checks, timelines, and Execution Horizons.

Install Momentum locally if you have not yet:
- **Momentum ADE (Desktop + `momentumd`):** https://momentumachines.com/download/
- **Momentum CLI (`m`):** https://momentumachines.com/download/#cli

## Quick Skills & Hooks Install (Works Across Harnesses)

Install the skills pack:

```bash
npx skills add tacticodotai/momentum-skills
```

Install `<10ms`, `$0`-LLM fail-open proactive hooks (`PostToolUse` & `UserPromptSubmit`):

```bash
m hooks install --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
```

Inspect, check status, or remove hooks anytime:

```bash
m hooks print --harness <harness> [--scope project|user] [--json]
m hooks status --harness <harness> [--scope project|user] [--json]
m hooks uninstall --harness <harness> [--scope project|user] [--dry-run] [--json]
```

See [`../hooks/README.md`](../hooks/README.md) for POSIX (`sh`/`bash`/`zsh`) vs. Windows PowerShell fail-open wrappers and the canonical `nudge` JSON schema.

> **Platform note:** All 6 manual JSON templates in `hooks/*.json` are **POSIX (`sh`/`bash`/`zsh`) templates** guarded with `command -v m >/dev/null 2>&1 && ... 2>/dev/null || true`. Because `|| true` fails closed in Windows `cmd.exe` and Windows PowerShell 5.1, Windows users should run **`m hooks install --harness <name>`** (authoritative OS-native generator, previewable via `m hooks print --harness <name>`) or use the BOM-free UTF-8 PowerShell fail-open wrapper below (avoiding UTF-8 BOM under `chcp 65001` and non-ASCII corruption under `chcp 437`):

```powershell
powershell -NoProfile -Command "try { if (Get-Command m -ErrorAction SilentlyContinue) { $e = [Text.UTF8Encoding]::new($false); [Console]::InputEncoding = $e; [Console]::OutputEncoding = $e; $OutputEncoding = $e; $in = [Console]::In.ReadToEnd(); $in | & m mem nudge --harness <name> --stdin --format <fmt> --max-bytes 1024 2>$null } } catch {}; exit 0"
```

---

## 1. Claude Code

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink into `~/.claude/skills/` (global) or `.claude/skills/` (project-local):

```bash
mkdir -p ~/.claude/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.claude/skills/
```

With `m` or `momentumd` on `PATH`, run `/momentum`, `/recall`, `/sync`, or `/detach` immediately without any MCP config.

### Proactive Hooks Setup (`PostToolUse` & `UserPromptSubmit`)

One-command install:

```bash
m hooks install --harness claude-code --scope project
```

Or merge the POSIX template [`../hooks/claude-code.json`](../hooks/claude-code.json) into `.claude/settings.json` (or `~/.claude/settings.json`). It invokes `command -v m >/dev/null 2>&1 && m mem nudge --harness claude-code --stdin --format claude-hook --max-bytes 1024 2>/dev/null || true` so missing binaries or unbound workspaces fail open cleanly with zero stderr noise. On Windows, run `m hooks install --harness claude-code` or use the PowerShell wrapper in [`../hooks/README.md`](../hooks/README.md).

### MCP Setup (Optional Complement)

Using `m` CLI:

```bash
claude mcp add --transport stdio momentum -- m mcp
```

Using Momentum ADE (`momentumd`):

```bash
claude mcp add --transport stdio momentum -- momentumd mcp --standalone
```

Or add `.mcp.json` to your project root:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

For Momentum ADE (`momentumd`) in `.mcp.json`:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

---

## 2. Codex

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink into `~/.codex/skills/` (global) or `.agents/skills/` (project-local):

```bash
mkdir -p ~/.codex/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.codex/skills/
```

### Proactive Hooks Setup

One-command install:

```bash
m hooks install --harness codex --scope project
```

Or copy/merge the POSIX template [`../hooks/codex.json`](../hooks/codex.json) (nested matcher-group `hooks[]` format) into `.codex/hooks.json` (or `~/.codex/hooks.json`). On Windows, run `m hooks install --harness codex`.

### MCP Setup (Optional Complement)

Add one of the following blocks to `~/.codex/config.toml`:

Using `m` CLI:

```toml
[mcp_servers.momentum]
command = "m"
args = ["mcp"]
```

Using Momentum ADE (`momentumd`):

```toml
[mcp_servers.momentum]
command = "momentumd"
args = ["mcp", "--standalone"]
```

---

## 3. Cursor

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy `skills/*` into `.agents/skills/` (or link into `.cursor/rules/` for project-scoped rule loading):

```bash
mkdir -p .agents/skills
cp -R skills/momentum skills/recall skills/sync skills/detach .agents/skills/
```

### Proactive Hooks Setup

One-command install:

```bash
m hooks install --harness cursor --scope project
```

Or copy/merge the POSIX template [`../hooks/cursor.json`](../hooks/cursor.json) (uses `--format cursor-hook` to emit Cursor's `{"continue": true, ...}` JSON contract) into `.cursor/hooks.json` (or `~/.cursor/hooks.json`). On Windows, run `m hooks install --harness cursor`.

### MCP Setup (Optional Complement)

Add `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

Using `m` CLI:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

Using Momentum ADE (`momentumd`):

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

---

## 4. Claude Desktop

### Skills Setup

Because Claude Desktop does not provide a default local shell tool or `PostToolUse` command hooks, pair the Momentum skills (added as Claude Project instructions or local skills) with **Momentum MCP** so Path A activates automatically (including `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, and `momentum_memory_nudge`).

### MCP Setup (Recommended for Claude Desktop)

Edit `claude_desktop_config.json`:
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

Using `m` CLI:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

Using Momentum ADE (`momentumd`):

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

Restart Claude Desktop after saving.

---

## 5. Gemini CLI

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink into `~/.gemini/skills/` (global) or `.agents/skills/` (project-local):

```bash
mkdir -p ~/.gemini/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.gemini/skills/
```

### Proactive Hooks Setup

One-command install:

```bash
m hooks install --harness gemini-cli --scope project
```

Or merge the POSIX template [`../hooks/gemini-cli.json`](../hooks/gemini-cli.json) (uses `timeout: 5000` in milliseconds and `--format claude-hook`) into `.gemini/settings.json` (or `~/.gemini/settings.json`). On Windows, run `m hooks install --harness gemini-cli`.

### MCP Setup (Optional Complement)

Add `mcpServers.momentum` to `~/.gemini/settings.json` (or `.gemini/settings.json`):

Using `m` CLI:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

Using Momentum ADE (`momentumd`):

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

---

## 6. Antigravity / Agy

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink into `~/.agents/skills/` or `~/.gemini/antigravity/skills/` (or `.agents/skills/` inside a repository):

```bash
mkdir -p ~/.agents/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.agents/skills/
```

### Proactive Hooks Setup

One-command install:

```bash
m hooks install --harness agy --scope project
```

Or copy/merge the POSIX template [`../hooks/antigravity.json`](../hooks/antigravity.json) (official native `momentum-nudge` schema with `PreInvocation` and `PostToolUse`) into `.agents/hooks.json` (workspace) or `~/.gemini/config/hooks.json` (global). On Windows, run `m hooks install --harness agy`.

### MCP Setup (Optional Complement)

Add Momentum to your Antigravity MCP server configuration (`mcp_config.json`):

Using `m` CLI:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

Using Momentum ADE (`momentumd`):

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

---

## 7. Windsurf

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink `skills/*` into `~/.codeium/windsurf/skills/` or `.agents/skills/`:

```bash
mkdir -p ~/.codeium/windsurf/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.codeium/windsurf/skills/
```

### Proactive Hooks Setup

One-command install:

```bash
m hooks install --harness windsurf --scope project
```

Or copy/merge the POSIX template [`../hooks/windsurf.json`](../hooks/windsurf.json) into `.windsurf/hooks.json` (or `~/.codeium/windsurf/hooks.json`). On Windows, run `m hooks install --harness windsurf`.

### MCP Setup (Optional Complement)

Edit `~/.codeium/windsurf/mcp_config.json`:

Using `m` CLI:

```json
{
  "mcpServers": {
    "momentum": {
      "command": "m",
      "args": ["mcp"]
    }
  }
}
```

Using Momentum ADE (`momentumd`):

```json
{
  "mcpServers": {
    "momentum": {
      "command": "momentumd",
      "args": ["mcp", "--standalone"]
    }
  }
}
```

---

## 8. OpenCode (Proactive Hooks & Skills)

Install skills into `.agents/skills/` (`npx skills add tacticodotai/momentum-skills`) and install proactive hooks in one command:

```bash
m hooks install --harness opencode --scope project
```

---

## Verifying Your Local Setup

After installing skills, hooks, or MCP:

1. Verify your local binary responds:
   ```bash
   m --version
   # or
   momentumd --version
   ```
2. Verify read-only discovery, `LEDGE 3.5` recall, and deterministic `<10ms` nudges against `$MOMENTUM_HOME`:
   ```bash
   m status --json
   m projects --json
   m mem nudge --max-bytes 1024 --json
   m hooks status --harness claude-code --json
   ```
3. In your coding harness, run `/recall` for an instant zero-prompt recall test, or `/momentum` to bind the full session.

See [`cli-and-mcp-contract.md`](cli-and-mcp-contract.md) for the complete `LEDGE 3.5` CLI and MCP specification.
