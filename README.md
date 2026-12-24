# Momentum Skills

Installable agent skills and fail-open proactive hooks for sharing local **Momentum `LEDGE 3.5` (`l3.5`)** memory across projects, sessions, and external coding harnesses: **Claude Code, Codex, Cursor, Gemini CLI, Antigravity (Agy), Windsurf, and Claude Desktop**.

Use this pack in any combination:
- **Zero-MCP Skills-only mode:** Skills invoke your local `m` (`m mem`) or `momentumd mem` binary with `--json`.
- **Skills + MCP mode:** Skills detect Momentum MCP tools automatically and enforce bounded recall, confirmation, and privacy rules over structured tool calls.
- **Phase 1.5 Proactive Hooks (`m mem nudge`):** `<10ms`, `$0`-LLM deterministic nudges on `PostToolUse` and `UserPromptSubmit` (`<= 1 KiB`), installed in one command via `m hooks install --harness <name>`.

## How Momentum ADE and `m` CLI Work Together

Both **Momentum ADE** (`momentumd`) and **Momentum CLI** (`m`) read and write the same local `$MOMENTUM_HOME` store using the **`LEDGE 3.5` (`l3.5`)** engine. Existing local `$MOMENTUM_HOME` stores created by earlier Momentum releases stay backward-compatible in place. Decisions, goals, checkpoints, conflict findings, timelines, and session history recorded in Momentum ADE are immediately recallable from `m` (and vice versa) with no extra sync step.

Need Momentum locally?
- **Momentum ADE (Desktop + `momentumd`):** https://momentumachines.com/download/
- **Momentum CLI (`m`):** https://momentumachines.com/download/#cli

## Included Skills & Hooks

| Component | Path | What It Does |
| --- | --- | --- |
| `/momentum` | [`skills/momentum/SKILL.md`](skills/momentum/SKILL.md) | Whole-session attach and coordinator. Probes MCP or CLI, skips prompts when already bound, confirms before binding when unbound, loads the bounded (`<= 4 KiB`) `LEDGE 3.5` Execution Horizon, and maintains scoped summaries, conflict checks, timelines, `<= 1 KiB` nudges, typed writes, checkpoints, and `no-save` / secret-redaction rules. |
| `/recall` | [`skills/recall/SKILL.md`](skills/recall/SKILL.md) | Zero-prompt local and cross-project recall (`/recall` or `/recall <project-or-topic>`, e.g., `/recall pathways`). Runs bounded (`<= 4 KiB`) `LEDGE 3.5` retrieval (search, aggregate, summary, timeline, conflicts, horizon) or `<= 1 KiB` nudges. Skips bind prompts when already bound (never silently rebinds across projects) and confirms before binding when unbound. |
| `/sync` | [`skills/sync/SKILL.md`](skills/sync/SKILL.md) | Direct alias for `/recall` with identical zero-prompt local and cross-project `LEDGE 3.5` recall and confirm-before-bind behavior. |
| `/detach` | [`skills/detach/SKILL.md`](skills/detach/SKILL.md) | Non-destructive detach (`detached: true`, `history_preserved: true`). Optionally offers one final checkpoint if unsaved milestone progress exists, then unbinds without deleting any recorded memory, decisions, goals, checkpoints, or session history. Proactive hooks fail open cleanly once detached. |
| Proactive Hooks | [`hooks/README.md`](hooks/README.md) | Ready-to-copy fail-open hook templates (`PostToolUse` & `UserPromptSubmit`) running `m mem nudge --stdin` (`<10ms`, `$0` LLM, `<= 1 KiB`) plus 1-command install via `m hooks install --harness <name>`. |

## Quick Install

### 1. Install Skills with `npx skills`

```bash
npx skills add tacticodotsi/momentum-skills
```

Or clone and copy/symlink `skills/momentum`, `skills/recall`, `skills/sync`, and `skills/detach` into your harness skills folder (`.agents/skills/`, `~/.claude/skills/`, `~/.codex/skills/`, `.cursor/rules/`, `~/.gemini/skills/`, `~/.gemini/antigravity/skills/`, or `~/.codeium/windsurf/skills/`).

### 2. Enable Phase 1.5 Proactive Hooks (Optional, 1 Command)

Install `<10ms`, `$0`-LLM fail-open nudges (`PostToolUse` & `UserPromptSubmit`):

```bash
m hooks install --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]
```

Ready-to-copy POSIX (`sh`/`bash`/`zsh`) JSON templates for manual setup live in [`hooks/`](hooks/README.md) (`claude-code.json`, `cursor.json`, `codex.json`, `gemini-cli.json`, `antigravity.json`, `windsurf.json`). On Windows, run `m hooks install --harness <name>` (authoritative OS-native generator) or use the PowerShell fail-open wrapper in [`hooks/README.md`](hooks/README.md).

### 3. Add Zero-Config MCP (Optional Complement)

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

Both commands serve the same local `$MOMENTUM_HOME` memory plane over stdio MCP. Harness-specific setup guides (Skills, Hooks, and MCP) for **Claude Code, Codex, Cursor, Claude Desktop, Gemini CLI, Antigravity / Agy, and Windsurf** live in [`docs/harness-setup.md`](docs/harness-setup.md).

## Skills-Only vs. Skills + MCP vs. Proactive Hooks

| Mode | Requirements | How It Works | Best For |
| --- | --- | --- | --- |
| **Skills-only (Zero-MCP)** | Skills installed + `m` or `momentumd` on `PATH` + shell tool | Skills auto-detect `m` (`m mem`) or `momentumd mem` and run bounded `--json` subcommands directly. | Fast setup in Claude Code, Codex, Cursor, Gemini CLI, Antigravity, and Windsurf with zero MCP config. |
| **Skills + MCP (Complement)** | Skills installed + Momentum MCP server configured | Skills detect all 20 Momentum MCP tools first (`momentum_*`), keeping `/momentum`, `/recall`, `/sync`, and `/detach` workflow discipline. | Claude Desktop (no default local shell) and harnesses where you prefer structured MCP tool calls. |
| **Proactive Hooks (`m mem nudge`)** | `m` on `PATH` + `m hooks install` (or `hooks/*.json`) | Runs `<10ms`, `$0`-LLM `LEDGE 3.5` nudges (`<= 1 KiB`) on `PostToolUse` & `UserPromptSubmit`, failing open if `m` is missing or unbound. | Automatic file- and prompt-scoped memory reminders while coding without manual `/recall`. |

## Auto-Detection Order

Every skill runs the same three-step transport probe:

1. **Path A (MCP Connected):** If Momentum MCP tools (`momentum_get_session_binding`, `momentum_list_projects`, `momentum_memory_search`, `momentum_memory_summarize_scope`, `momentum_memory_find_conflicts`, `momentum_memory_nudge`, etc.) are available in the harness toolset, use them directly.
2. **Path B (Zero-MCP CLI Fallback):** Otherwise check `m --version` (using `m <subcommand>` / `m mem <subcommand> ... --json`), then `momentumd --version` (using `momentumd mem <subcommand> ... --json`).
3. **Path C (Not Installed):** Never fabricate memory. Report that Momentum was not found locally and link directly to https://momentumachines.com/download/ (ADE) and https://momentumachines.com/download/#cli (`m` CLI).

Full `LEDGE 3.5` CLI, `nudge` JSON schema, and 20-tool MCP contract reference: [`docs/cli-and-mcp-contract.md`](docs/cli-and-mcp-contract.md).

## Common Workflows

- **Attach Momentum for a full session:** Run `/momentum`. If already bound, it confirms in one line, loads the bounded `<= 4 KiB` `LEDGE 3.5` Execution Horizon, and proceeds. If unbound, it shows local candidates and asks for confirmation before binding.
- **Zero-prompt local recall:** Run `/recall` or `/sync`.
- **Cross-project recall without switching bindings:** Run `/recall pathways` (or `/sync pathways`). When already bound to your active project, `/recall` returns `pathways` context read-only and never rebinds your session.
- **Check conflicts, summaries, or timelines directly:** Run `m conflicts --json`, `m summarize --json`, `m timeline --json`, or `m recall --mode conflicts|summary|timeline --max-bytes 4096 --json`.
- **Stop tracking cleanly:** Run `/detach`. It unbinds only the active harness session (`detached: true`, `history_preserved: true`) without deleting any Momentum history.

## Verification

Run the built-in automated test suite (Node.js 18+, zero external dependencies):

```bash
node scripts/verify-skills.mjs
```

## Security & License

- **Security:** See [`SECURITY.md`](SECURITY.md) for local `$MOMENTUM_HOME` boundaries, `no-save` / secret redaction rules, fail-open hook guarantees, and private vulnerability reporting.
- **License:** Apache-2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). Copyright 2026 Tactico.
