# Security Policy

## Reporting a Vulnerability

Please report security vulnerabilities privately rather than opening a public GitHub issue.

Submit reports through GitHub Private Vulnerability Reporting:

https://github.com/tacticodotai/momentum-skills/security/advisories/new

Do not include live secrets, API keys, credentials, private keys, or personal memory contents in any report.

## Security Boundaries of Momentum Skills

- **Local-only memory plane:** These skills interact only with your local Momentum MCP server (`m mcp` or `momentumd mcp --standalone`) or local CLI binaries (`m` or `momentumd mem`) backed by your local `$MOMENTUM_HOME` store. They do not transmit memory contents to external third-party endpoints.
- **No secret persistence:** Every skill explicitly forbids writing API keys, passwords, tokens, private keys, `.env` secrets, or sensitive PII to Momentum memory (`remember`, `checkpoint`, `momentum_write_memory`, `momentum_checkpoint`, `momentum_create_goal`, `momentum_record_attempt`).
- **`no-save` respect:** Explicit user directives such as `no-save` or `off the record` override memory writes and checkpoints for the marked content.
- **Confirm-before-bind guard:** Unbound sessions never bind silently to a Momentum project or session. Agents must present the candidate session and require explicit user confirmation before writing bindings or session state.
- **Cross-project read isolation:** Running `/recall` or `/sync` against a sibling local project while bound to another project returns read-only context and never silently rebinds or cross-contaminates the active binding.
- **Non-destructive detach:** `/detach` unbinds only the active harness session (`detached: true`, `history_preserved: true`) and never deletes stored memories, decisions, goals, checkpoints, or session history.
- **Bounded context injection:** Recall commands enforce a `<= 4 KiB` (`--max-bytes 4096`) ceiling to avoid uncontrolled prompt expansion or accidental bulk data dumps.
