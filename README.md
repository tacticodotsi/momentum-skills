# Momentum Skills

Installable agent skills for sharing local **Momentum `LEDGE 3.3`** memory across projects, sessions, and external coding harnesses — **Claude Code, Codex, Cursor, Gemini CLI, Antigravity (Agy), Windsurf, and Claude Desktop**.

Use these skills either as a **zero-MCP alternative** (invoking your local `m` or `momentumd` binary with `--json`) or as a **workflow layer on top of Momentum MCP**. Every skill auto-detects what is available locally and follows the same bounded recall, confirmation, and privacy rules.

## How Momentum ADE and `m` CLI Work Together

Both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) read and write the same local `$MOMENTUM_HOME` store. Decisions, goals, checkpoints, and session history recorded in Momentum ADE are immediately recallable from `m` (and vice versa) with no extra sync step.

Don't have Momentum installed yet?
- **Momentum ADE (Desktop + `momentumd`):** https://momentumachines.com/download/
- **Momentum CLI (`m`):** https://momentumachines.com/download/#cli

## Included Skills

| Skill | File | What It Does |
| --- | --- | --- |
| `/momentum` | [`skills/momentum/SKILL.md`](skills/momentum/SKILL.md) | Whole-session attach and coordinator. Probes MCP or CLI, skips prompts when already bound, confirms before binding when unbound, loads the bounded (`<= 4 KiB`) L3.3 Execution Horizon, and maintains typed writes, checkpoints, and `no-save` / secret-redaction rules. |
| `/recall` | [`skills/recall/SKILL.md`](skills/recall/SKILL.md) | Zero-prompt local and cross-project recall (`/recall` or `/recall <project-or-topic>`, e.g., `/recall pathways`). Returns a bounded (`<= 4 KiB`) source-cited summary. Skips bind prompts when already bound (never silently rebinds across projects) and confirms before binding when unbound. |
| `/sync` | [`skills/sync/SKILL.md`](skills/sync/SKILL.md) | Direct alias for `/recall` with identical zero-prompt local and cross-project recall and confirm-before-bind behavior. |
| `/detach` | [`skills/detach/SKILL.md`](skills/detach/SKILL.md) | Non-destructive detach (`detached: true`, `history_preserved: true`). Optionally offers one final checkpoint if unsaved milestone progress exists, then unbinds without deleting any recorded memory, decisions, goals, checkpoints, or session history. |

## Quick Install (Skills-First)

### Option 1: Install with `npx skills`

```bash
npx skills add tacticodotai/momentum-skills
```

### Option 2: Manual Copy or Symlink

Clone the repository and copy or symlink the folders inside `skills/` (`momentum`, `recall`, `sync`, `detach`) into your harness's skills directory:

- **Universal / Multi-harness (`.agents/skills/`):** copy `skills/*` into `.agents/skills/` (project-local) or `~/.agents/skills/` (user-global)
- **Claude Code:** `~/.claude/skills/` or `<repo>/.claude/skills/`
- **Codex:** `~/.codex/skills/` or `<repo>/.codex/skills/`
- **Cursor:** `.agents/skills/` or `.cursor/rules/`
- **Gemini CLI:** `~/.gemini/skills/` or `<repo>/.agents/skills/`
- **Antigravity / Agy:** `~/.gemini/antigravity/skills/` or `<repo>/.agents/skills/`
- **Windsurf:** `~/.codeium/windsurf/skills/` or `<repo>/.agents/skills/`

See [`docs/harness-setup.md`](docs/harness-setup.md) for copy-paste installation and MCP setup instructions for each harness.

## Skills-Only vs. Skills + MCP

| Mode | Requirements | How It Works | Best For |
| --- | --- | --- | --- |
| **Skills-only (Zero-MCP)** | Skills installed + `m` or `momentumd` on `PATH` + shell tool | Skills auto-detect `m` (or `momentumd mem`) and run bounded `--json` subcommands directly. | Fast setup in Claude Code, Codex, Cursor, Gemini CLI, Antigravity, and Windsurf without editing MCP configs. |
| **Skills + MCP (Complement)** | Skills installed + Momentum MCP server configured | Skills detect Momentum MCP tools first and use structured tool calls directly, while still enforcing `/momentum`, `/recall`, `/sync`, and `/detach` workflow discipline. | Claude Desktop (no default local shell) and harnesses where you prefer structured MCP tool calls over shell execution. |

### Zero-Config MCP Snippets

For **`m` CLI** users:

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

For **Momentum ADE** (`momentumd`) users:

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

Both commands serve the same local `$MOMENTUM_HOME` memory plane over stdio MCP. Harness-specific config paths and TOML/JSON examples for **Claude Code, Codex, Cursor, Claude Desktop, Gemini CLI, Antigravity / Agy, and Windsurf** live in [`docs/harness-setup.md`](docs/harness-setup.md).

## Auto-Detection Order

Every skill runs the same three-step transport probe:

1. **Path A — MCP Connected:** If Momentum MCP tools (`momentum_get_session_binding`, `momentum_list_projects`, `momentum_memory_search`, etc.) are available in the harness toolset, use them directly.
2. **Path B — Zero-MCP CLI Fallback:** Otherwise check `m --version` (using `m <subcommand> ... --json`), then `momentumd --version` (using `momentumd mem <subcommand> ... --json`).
3. **Path C — Not Installed:** Never fabricate memory. Report that Momentum was not found locally and link directly to https://momentumachines.com/download/ (ADE) and https://momentumachines.com/download/#cli (`m` CLI).

Full CLI and MCP contract reference: [`docs/cli-and-mcp-contract.md`](docs/cli-and-mcp-contract.md).

## Common Workflows

- **Start a session with Momentum memory:** Run `/momentum`. If the session is already bound, it confirms in one line, loads the bounded L3.3 Execution Horizon, and gets out of the way. If unbound, it shows candidate local sessions and asks you to confirm before binding.
- **Pull background from the current project with zero prompt:** Run `/recall` or `/sync`.
- **Pull background from another local project without switching bindings:** Run `/recall pathways` (or `/sync pathways`). If you are already bound to your active project, `/recall` returns the `pathways` context read-only and never rebinds your session.
- **Stop tracking the current session safely:** Run `/detach`. It unbinds only the active harness session (`detached: true`, `history_preserved: true`) without deleting any Momentum history.

## Verification

Run the built-in test suite (requires Node.js 18+, zero external dependencies):

```bash
node scripts/verify-skills.mjs
```

## Security & License

- **Security:** See [`SECURITY.md`](SECURITY.md) for local memory boundaries, `no-save` / secret redaction rules, and private vulnerability reporting.
- **License:** Apache-2.0 — see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). Copyright 2026 Tactico.
