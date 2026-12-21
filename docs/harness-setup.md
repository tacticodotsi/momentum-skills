# Harness Setup Guide

This guide gives copy-paste setup instructions for **both** **Skills-only (Zero-MCP)** and **MCP** modes across Claude Code, Codex, Cursor, Claude Desktop, Gemini CLI, Antigravity (Agy), and Windsurf.

## Shared `$MOMENTUM_HOME` Store

Both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) store local `LEDGE 3.3` memory in `$MOMENTUM_HOME` (defaulting to the standard platform user data path when unset). You can mix Momentum ADE, `m`, Skills-only CLI mode, and MCP mode across harnesses on the same machine and they will share the same local projects, sessions, decisions, and Execution Horizons.

Install Momentum locally if you have not yet:
- **Momentum ADE (Desktop + `momentumd`):** https://momentumachines.com/download/
- **Momentum CLI (`m`):** https://momentumachines.com/download/#cli

## Quick Skills Install (Works Across Harnesses)

```bash
npx skills add tacticodotai/momentum-skills
```

To install manually from a local clone of `tacticodotai/momentum-skills`, copy or symlink `skills/momentum`, `skills/recall`, `skills/sync`, and `skills/detach` into the target harness directory shown below.

---

## 1. Claude Code

### Skills-Only Setup

Install with `npx skills add tacticodotai/momentum-skills`, or copy/symlink into `~/.claude/skills/` (global) or `.claude/skills/` (project-local):

```bash
mkdir -p ~/.claude/skills
cp -R skills/momentum skills/recall skills/sync skills/detach ~/.claude/skills/
```

With `m` or `momentumd` on `PATH`, run `/momentum`, `/recall`, `/sync`, or `/detach` immediately — no MCP config needed.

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

Install with `npx skills add tacticodotai/momentum-skills`, or copy `skills/*` into `.agents/skills/` (or convert/link into `.cursor/rules/` for project-scoped rule loading):

```bash
mkdir -p .agents/skills
cp -R skills/momentum skills/recall skills/sync skills/detach .agents/skills/
```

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

Because Claude Desktop does not provide a default local shell tool, pair the Momentum skills (added as Claude Project instructions or local skills) with **Momentum MCP** so Path A activates automatically.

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

## Verifying Your Local Setup

After installing skills (and optionally MCP):

1. Verify your local binary responds:
   ```bash
   m --version
   # or
   momentumd --version
   ```
2. Verify read-only discovery works against `$MOMENTUM_HOME`:
   ```bash
   m status --json
   m projects --json
   ```
3. In your coding harness, run `/recall` for an instant zero-prompt recall test, or `/momentum` to bind the full session.

See [`cli-and-mcp-contract.md`](cli-and-mcp-contract.md) for the complete CLI and MCP tool specification.
