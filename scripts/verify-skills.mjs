#!/usr/bin/env node
/**
 * Automated verification suite for tacticodotai/momentum-skills (v0.8.0 / LEDGE 3.5 + Phase 1.5 hooks).
 * Zero external dependencies; runs directly with Node.js 18+.
 *
 * Usage:
 *   node scripts/verify-skills.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    const msg = detail ? `${name} -- ${detail}` : name;
    failures.push(msg);
    console.error(`  FAIL  ${msg}`);
  }
}

function readText(relPath) {
  const full = path.join(REPO_ROOT, relPath);
  return fs.readFileSync(full, "utf8");
}

function fileExists(relPath) {
  return fs.existsSync(path.join(REPO_ROOT, relPath));
}

function walkFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, results);
    } else if (entry.isFile()) {
      results.push(path.relative(REPO_ROOT, full).replace(/\\/g, "/"));
    }
  }
  return results;
}

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { error: "Missing opening YAML frontmatter delimiter '---' on line 1" };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { error: "Missing closing YAML frontmatter delimiter '---'" };
  }
  const rawYaml = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  const data = {};

  for (const rawLine of rawYaml.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) {
      return { error: `Malformed YAML line: ${rawLine}` };
    }
    const key = line.slice(0, colonIdx).trim();
    let value = line.slice(colonIdx + 1).trim();
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
      return { error: `Invalid YAML key: ${key}` };
    }
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      return { error: `Duplicate YAML key: ${key}` };
    }
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    } else if (/:\s/.test(value) || value.endsWith(":")) {
      return {
        error: `Unquoted YAML scalar for '${key}' contains ': ' which breaks strict YAML parsers: ${value}`,
      };
    }
    data[key] = value;
  }

  return { data, body };
}

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, "");
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function extractHeadingSlugs(markdown) {
  const slugs = new Set();
  const counts = new Map();
  const cleaned = stripFencedCodeBlocks(markdown.replace(/\r\n/g, "\n"));
  for (const line of cleaned.split("\n")) {
    const m = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (!m) continue;
    const base = slugifyHeading(m[1]);
    if (!base) continue;
    const seen = counts.get(base) || 0;
    counts.set(base, seen + 1);
    slugs.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return slugs;
}

function extractCommandsFromObject(obj, out = []) {
  if (Array.isArray(obj)) {
    for (const item of obj) extractCommandsFromObject(item, out);
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      if (k === "command" && typeof v === "string") {
        out.push(v);
      } else {
        extractCommandsFromObject(v, out);
      }
    }
  }
  return out;
}

function extractJsonBlocks(markdown) {
  const blocks = [];
  const regex = /```json\r?\n([\s\S]*?)```/g;
  let m;
  while ((m = regex.exec(markdown)) !== null) {
    blocks.push(m[1]);
  }
  return blocks;
}

const OFFICIAL_MCP_TOOLS = new Set([
  // Discovery / Lifecycle (5)
  "momentum_list_projects",
  "momentum_search_sessions",
  "momentum_get_session_binding",
  "momentum_attach_session",
  "momentum_detach_session",
  // Recall / LEDGE 3.5 & Proactive Nudges (11)
  "momentum_query_memory",
  "momentum_memory_search",
  "momentum_memory_aggregate_set",
  "momentum_memory_get_session",
  "momentum_memory_timeline",
  "momentum_memory_for_path",
  "momentum_memory_list_entities",
  "momentum_resume_horizon",
  "momentum_memory_summarize_scope",
  "momentum_memory_find_conflicts",
  "momentum_memory_nudge",
  // Writes (4)
  "momentum_write_memory",
  "momentum_checkpoint",
  "momentum_create_goal",
  "momentum_record_attempt",
]);

const NEW_L35_MCP_TOOLS = [
  "momentum_memory_summarize_scope",
  "momentum_memory_find_conflicts",
  "momentum_memory_nudge",
];

const EXACT_CLI_LINES = [
  "status [--workspace <DIR>] [--harness-session <ID>] [--json]",
  "projects [--json]",
  "sessions [--project <NAME|PATH|ALL>] [--filter <Q>] [--limit 20] [--json]",
  "recall [<QUERY>] [--project <NAME|PATH|ALL>] [--mode auto|search|aggregate|horizon|session|summary|timeline|conflicts] [--source-id <ID>] [--max-bytes 4096] [--json]",
  "summarize [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]",
  "conflicts [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]",
  "timeline [--project <NAME|PATH|ALL>] [--query <Q>] [--max-bytes 4096] [--json]",
  "nudge [--workspace <DIR>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--tool <TOOL_NAME>] [--path <FILE_PATH>] [--query <TEXT>] [--stdin] [--format json|hook-text|claude-hook] [--max-bytes 1024] [--json]",
  "attach [--session <ID>] [--goal <GID>] [--new-goal <TITLE>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--json]",
  "detach [--workspace <DIR>] [--harness-session <ID>] [--json]",
  'remember "<TEXT>" [--kind fact|decision|constraint|procedure] [--project <NAME|PATH>] [--json]',
  'checkpoint "<PROGRESS>" [--next "<ACTIONS>"] [--project <NAME|PATH>] [--json]',
];

const EXACT_HOOKS_CLI_LINE =
  "m hooks print|install|uninstall|status --harness <codex|cursor|agy|gemini-cli|windsurf|opencode|claude-code> [--scope project|user] [--dry-run] [--json]";

const CANONICAL_NUDGE_KEYS = [
  "engine",
  "schema_version",
  "bound",
  "project",
  "session_id",
  "elapsed_ms",
  "hit_count",
  "truncated",
  "items",
  "nudge_text",
];

const EXPECTED_HOOK_TEMPLATES = {
  "antigravity.json": { harness: "agy", format: "hook-text" },
  "claude-code.json": { harness: "claude-code", format: "claude-hook" },
  "codex.json": { harness: "codex", format: "hook-text" },
  "cursor.json": { harness: "cursor", format: "hook-text" },
  "gemini-cli.json": { harness: "gemini-cli", format: "claude-hook" },
  "windsurf.json": { harness: "windsurf", format: "hook-text" },
};

console.log("\n=== 1. Repository Structure ===");
const requiredFiles = [
  "README.md",
  "LICENSE",
  "NOTICE",
  "SECURITY.md",
  ".gitignore",
  "docs/harness-setup.md",
  "docs/cli-and-mcp-contract.md",
  "skills/momentum/SKILL.md",
  "skills/recall/SKILL.md",
  "skills/sync/SKILL.md",
  "skills/detach/SKILL.md",
  "hooks/README.md",
  ...Object.keys(EXPECTED_HOOK_TEMPLATES).map((f) => `hooks/${f}`),
];
for (const f of requiredFiles) {
  check(`File exists: ${f}`, fileExists(f));
}

console.log("\n=== 2. SKILL.md YAML Frontmatter, 3-Path Auto-Detection & LEDGE 3.5 ===");
const skillsDir = path.join(REPO_ROOT, "skills");
const skillFolders = fs
  .readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

check(
  "Expected skills present (momentum, recall, sync, detach)",
  ["detach", "momentum", "recall", "sync"].every((s) => skillFolders.includes(s)),
  `Found: ${skillFolders.join(", ")}`
);

const skillContents = {};
for (const skillName of skillFolders) {
  const rel = `skills/${skillName}/SKILL.md`;
  check(`${rel} exists`, fileExists(rel));
  if (!fileExists(rel)) continue;

  const content = readText(rel);
  skillContents[skillName] = content;
  const parsed = parseFrontmatter(content);

  check(`${rel}: valid YAML frontmatter`, !parsed.error, parsed.error || "");
  if (!parsed.error) {
    check(
      `${rel}: frontmatter name matches directory '${skillName}'`,
      parsed.data.name === skillName,
      `Got '${parsed.data.name}'`
    );
    check(
      `${rel}: frontmatter name format valid`,
      /^[a-z0-9][a-z0-9-]*$/.test(parsed.data.name || "")
    );
    check(
      `${rel}: frontmatter description is non-empty and descriptive`,
      typeof parsed.data.description === "string" && parsed.data.description.length >= 40,
      `Length: ${(parsed.data.description || "").length}`
    );
    check(
      `${rel}: markdown body is non-empty`,
      parsed.body.trim().length >= 200
    );
  }

  check(`${rel}: Path A (MCP detection)`, /Path A/i.test(content) && content.includes("momentum_get_session_binding"));
  check(
    `${rel}: Path B (Zero-MCP CLI m & momentumd --version + --json)`,
    /Path B/i.test(content) &&
      content.includes("m --version") &&
      content.includes("momentumd --version") &&
      content.includes("momentumd mem") &&
      content.includes("--json")
  );
  check(
    `${rel}: Path C (Not Installed download URLs & no fabrication)`,
    /Path C/i.test(content) &&
      content.includes("https://momentumachines.com/download/") &&
      content.includes("https://momentumachines.com/download/#cli") &&
      /fabricat/i.test(content)
  );
  check(
    `${rel}: targets LEDGE 3.5 (l3.5)`,
    content.includes("LEDGE 3.5") && content.includes("l3.5")
  );
  for (const newTool of NEW_L35_MCP_TOOLS) {
    check(`${rel}: references new LEDGE 3.5 MCP tool ${newTool}`, content.includes(newTool));
  }
}

console.log("\n=== 3. Skill Workflow Invariants ===");
const momentumSkill = skillContents.momentum || "";
check(
  "/momentum: skips confirmation when already bound (bound: true)",
  momentumSkill.includes("bound: true") && /skip the confirmation prompt/i.test(momentumSkill)
);
check(
  "/momentum: confirms before binding when unbound (bound: false)",
  momentumSkill.includes("bound: false") &&
    /confirm before binding/i.test(momentumSkill) &&
    /Confirm candidate/i.test(momentumSkill) &&
    /Pick another/i.test(momentumSkill) &&
    /new Momentum goal/i.test(momentumSkill) &&
    /Cancel/i.test(momentumSkill)
);
check(
  "/momentum: enforces <= 4 KiB recall cap, <= 1 KiB nudge cap, typed writes, checkpoints, no-save & secret exclusion",
  momentumSkill.includes("<= 4 KiB") &&
    momentumSkill.includes("--max-bytes 4096") &&
    momentumSkill.includes("<= 1 KiB") &&
    momentumSkill.includes("--max-bytes 1024") &&
    momentumSkill.includes("<10ms") &&
    momentumSkill.includes("$0") &&
    momentumSkill.includes("fact|decision|constraint|procedure") &&
    momentumSkill.includes("m remember") &&
    momentumSkill.includes("m checkpoint") &&
    momentumSkill.includes("m summarize") &&
    momentumSkill.includes("m conflicts") &&
    momentumSkill.includes("m timeline") &&
    momentumSkill.includes("m mem nudge") &&
    momentumSkill.includes("m hooks install") &&
    momentumSkill.includes("no-save") &&
    /never save secrets/i.test(momentumSkill)
);
check(
  "/momentum: links to /recall, /sync, /detach, and hooks/README.md",
  momentumSkill.includes("../recall/SKILL.md") &&
    momentumSkill.includes("../sync/SKILL.md") &&
    momentumSkill.includes("../detach/SKILL.md") &&
    momentumSkill.includes("../../hooks/README.md")
);

for (const name of ["recall", "sync"]) {
  const txt = skillContents[name] || "";
  check(
    `/${name}: supports zero-prompt AND cross-project recall (e.g. pathways)`,
    /zero-prompt/i.test(txt) &&
      /cross-project/i.test(txt) &&
      txt.includes("pathways") &&
      txt.includes("--project") &&
      txt.includes("momentum_list_projects") &&
      txt.includes("m projects --json")
  );
  check(
    `/${name}: runs bounded <= 4 KiB LEDGE 3.5 recall (incl. summary/timeline/conflicts) & <= 1 KiB nudges with source citations`,
    txt.includes("<= 4 KiB") &&
      txt.includes("--max-bytes 4096") &&
      txt.includes("<= 1 KiB") &&
      txt.includes("--max-bytes 1024") &&
      txt.includes("auto|search|aggregate|horizon|session|summary|timeline|conflicts") &&
      txt.includes("m summarize") &&
      txt.includes("m conflicts") &&
      txt.includes("m timeline") &&
      txt.includes("m mem nudge") &&
      txt.includes("momentum_memory_search") &&
      txt.includes("momentum_memory_aggregate_set") &&
      txt.includes("momentum_memory_get_session") &&
      /source-cited/i.test(txt)
  );
  check(
    `/${name}: checks bound status first, skips prompt if bound, never silently rebinds`,
    txt.includes("bound: true") &&
      /skip any binding prompt/i.test(txt) &&
      /never silently rebind/i.test(txt)
  );
  check(
    `/${name}: asks user to confirm before binding when unbound (bound: false)`,
    txt.includes("bound: false") && /confirm before binding/i.test(txt)
  );
  check(
    `/${name}: honors no-save and secret redaction`,
    txt.includes("no-save") && /secrets/i.test(txt)
  );
}

const detachSkill = skillContents.detach || "";
check(
  "/detach: offers optional final checkpoint before detaching & honors no-save / secret exclusion",
  /checkpoint/i.test(detachSkill) &&
    detachSkill.includes("momentum_checkpoint") &&
    detachSkill.includes("m checkpoint") &&
    detachSkill.includes("no-save") &&
    /secrets/i.test(detachSkill)
);
check(
  "/detach: executes non-destructive detach (CLI + MCP)",
  detachSkill.includes("m detach") &&
    detachSkill.includes("momentum_detach_session") &&
    /non-destructive/i.test(detachSkill)
);
check(
  "/detach: verifies detached: true, history_preserved: true, <= 1 KiB fail-open nudge behavior, and <= 4 KiB read-only recall",
  detachSkill.includes("detached: true") &&
    detachSkill.includes("history_preserved: true") &&
    detachSkill.includes("<= 1 KiB") &&
    detachSkill.includes("<= 4 KiB") &&
    /fail open/i.test(detachSkill) &&
    /were deleted/i.test(detachSkill)
);

console.log("\n=== 4. Exact CLI, Hook Manager, Nudge Schema & 20-Tool MCP Contract Parity ===");
const contractDoc = readText("docs/cli-and-mcp-contract.md");
const hooksReadme = readText("hooks/README.md");
const allSkillsCombined = Object.values(skillContents).join("\n");

for (const cliLine of EXACT_CLI_LINES) {
  check(`Contract doc has exact CLI signature: ${cliLine}`, contractDoc.includes(cliLine));
}
check(
  "Contract doc has exact m hooks CLI signature",
  contractDoc.includes(EXACT_HOOKS_CLI_LINE)
);

const requiredCliFlags = [
  "--workspace",
  "--harness-session",
  "--project",
  "--filter",
  "--limit",
  "--mode",
  "--source-id",
  "--max-bytes 4096",
  "--max-bytes 1024",
  "--query",
  "--tool",
  "--path",
  "--stdin",
  "--format json|hook-text|claude-hook",
  "--session",
  "--goal",
  "--new-goal",
  "--harness",
  "--scope project|user",
  "--dry-run",
  "--kind",
  "--next",
  "--json",
];
for (const flag of requiredCliFlags) {
  check(
    `CLI flag present in contract doc: ${flag}`,
    contractDoc.includes(flag)
  );
}

check(
  "Both MCP stdio launch commands documented (m mcp & momentumd mcp --standalone)",
  contractDoc.includes("m mcp") &&
    contractDoc.includes("momentumd mcp --standalone") &&
    allSkillsCombined.includes("m mcp") &&
    allSkillsCombined.includes("momentumd mcp --standalone")
);

for (const toolName of OFFICIAL_MCP_TOOLS) {
  check(
    `MCP tool present in skills & contract (${toolName})`,
    allSkillsCombined.includes(toolName) && contractDoc.includes(toolName)
  );
}

// Canonical nudge JSON schema check in both contract doc and hooks/README.md
for (const docRel of ["docs/cli-and-mcp-contract.md", "hooks/README.md"]) {
  const blocks = extractJsonBlocks(readText(docRel));
  let matchedNudgeSchema = false;
  for (const raw of blocks) {
    try {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.engine === "l3.5" &&
        parsed.schema_version === 1 &&
        CANONICAL_NUDGE_KEYS.every((k) => Object.prototype.hasOwnProperty.call(parsed, k)) &&
        Array.isArray(parsed.items) &&
        typeof parsed.nudge_text === "string"
      ) {
        matchedNudgeSchema = true;
      }
    } catch {
      // Caught in JSON block validation section
    }
  }
  check(
    `${docRel}: contains valid canonical nudge JSON schema (engine: "l3.5", schema_version: 1, all 10 keys)`,
    matchedNudgeSchema
  );
}

const allFiles = walkFiles(REPO_ROOT);
const unknownTools = new Set();
for (const rel of allFiles) {
  if (!rel.endsWith(".md")) continue;
  const txt = readText(rel);
  for (const match of txt.matchAll(/\bmomentum_[a-z0-9_]+\b/g)) {
    if (!OFFICIAL_MCP_TOOLS.has(match[0])) {
      unknownTools.add(`${rel}: ${match[0]}`);
    }
  }
}
check(
  "Zero unknown or misspelled momentum_* MCP tool names across all markdown files",
  unknownTools.size === 0,
  Array.from(unknownTools).join("; ")
);

console.log("\n=== 5. Phase 1.5 Proactive Hook Templates (hooks/) ===");
const hookFiles = fs
  .readdirSync(path.join(REPO_ROOT, "hooks"), { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".json"))
  .map((d) => d.name)
  .sort();

check(
  "All 6 expected hooks/*.json templates present",
  Object.keys(EXPECTED_HOOK_TEMPLATES).every((f) => hookFiles.includes(f)),
  `Found: ${hookFiles.join(", ")}`
);

for (const fileName of hookFiles) {
  const rel = `hooks/${fileName}`;
  let parsed = null;
  let parseErr = "";
  try {
    parsed = JSON.parse(readText(rel));
  } catch (err) {
    parseErr = err.message;
  }
  check(`${rel}: valid JSON`, parsed !== null, parseErr);
  if (!parsed) continue;

  const commands = extractCommandsFromObject(parsed);
  check(
    `${rel}: defines at least 2 hook commands (prompt + tool events)`,
    commands.length >= 2,
    `Found ${commands.length}`
  );

  const expected = EXPECTED_HOOK_TEMPLATES[fileName];
  for (let i = 0; i < commands.length; i += 1) {
    const cmd = commands[i];
    check(
      `${rel} [cmd #${i + 1}]: invokes m mem nudge --stdin --max-bytes 1024`,
      cmd.includes("m mem nudge") &&
        cmd.includes("--stdin") &&
        cmd.includes("--max-bytes 1024"),
      cmd
    );
    check(
      `${rel} [cmd #${i + 1}]: fail-open (|| true)`,
      /\|\|\s*true\s*$/.test(cmd),
      cmd
    );
    if (expected) {
      check(
        `${rel} [cmd #${i + 1}]: matches harness '--harness ${expected.harness}' and '--format ${expected.format}'`,
        cmd.includes(`--harness ${expected.harness}`) &&
          cmd.includes(`--format ${expected.format}`),
        cmd
      );
    }
  }
}

check(
  "hooks/README.md covers <10ms, $0 LLM, <= 1 KiB, PostToolUse, UserPromptSubmit, fail-open POSIX + PowerShell, privacy, and m hooks",
  hooksReadme.includes("<10ms") &&
    hooksReadme.includes("$0") &&
    hooksReadme.includes("<= 1 KiB") &&
    hooksReadme.includes("--max-bytes 1024") &&
    hooksReadme.includes("PostToolUse") &&
    hooksReadme.includes("UserPromptSubmit") &&
    hooksReadme.includes("m mem nudge --stdin --format hook-text --max-bytes 1024 || true") &&
    hooksReadme.includes("m mem nudge --stdin --format claude-hook --max-bytes 1024 || true") &&
    hooksReadme.includes("PowerShell") &&
    hooksReadme.includes("no-save") &&
    /fail-open/i.test(hooksReadme) &&
    hooksReadme.includes("m hooks install") &&
    hooksReadme.includes("m hooks print") &&
    hooksReadme.includes("m hooks status") &&
    hooksReadme.includes("m hooks uninstall")
);

console.log("\n=== 6. Harness Setup Docs & Valid JSON Snippets ===");
const readme = readText("README.md");
const harnessDoc = readText("docs/harness-setup.md");
const requiredHarnesses = [
  "Claude Code",
  "Codex",
  "Cursor",
  "Claude Desktop",
  "Gemini CLI",
  "Antigravity",
  "Windsurf",
];
for (const harness of requiredHarnesses) {
  check(`README.md mentions ${harness}`, readme.includes(harness));
  check(`docs/harness-setup.md covers ${harness}`, harnessDoc.includes(harness));
}
check(
  "README.md & harness-setup.md target LEDGE 3.5 (l3.5), npx skills add, $MOMENTUM_HOME, m hooks install, and m mem nudge",
  readme.includes("LEDGE 3.5") &&
    readme.includes("l3.5") &&
    readme.includes("npx skills add tacticodotai/momentum-skills") &&
    readme.includes("$MOMENTUM_HOME") &&
    readme.includes("m hooks install") &&
    readme.includes("m mem nudge") &&
    harnessDoc.includes("LEDGE 3.5") &&
    harnessDoc.includes("l3.5") &&
    harnessDoc.includes("npx skills add tacticodotai/momentum-skills") &&
    harnessDoc.includes("$MOMENTUM_HOME") &&
    harnessDoc.includes("m hooks install") &&
    harnessDoc.includes("m mem nudge")
);

let jsonBlockCount = 0;
const invalidJsonBlocks = [];
for (const rel of allFiles) {
  if (!rel.endsWith(".md")) continue;
  for (const raw of extractJsonBlocks(readText(rel))) {
    jsonBlockCount += 1;
    try {
      JSON.parse(raw);
    } catch (err) {
      invalidJsonBlocks.push(`${rel}: ${err.message}`);
    }
  }
}
check(
  `All fenced JSON snippets across markdown files parse cleanly (${jsonBlockCount} snippets checked)`,
  jsonBlockCount >= 16 && invalidJsonBlocks.length === 0,
  invalidJsonBlocks.join("; ")
);

console.log("\n=== 7. Legal, Hygiene, Stale Claims, Em-Dash, Secret & PII Scans ===");
const licenseText = readText("LICENSE");
const noticeText = readText("NOTICE");
check(
  "LICENSE is Apache-2.0 with 'Copyright 2026 Tactico' and no Limited/Ltd",
  licenseText.includes("Apache License") &&
    licenseText.includes("Version 2.0, January 2004") &&
    licenseText.includes("Copyright 2026 Tactico") &&
    !/Tactico\s+(Limited|Ltd)/i.test(licenseText)
);
check(
  "NOTICE has 'Copyright 2026 Tactico' and no Limited/Ltd",
  noticeText.includes("Copyright 2026 Tactico") && !/Tactico\s+(Limited|Ltd)/i.test(noticeText)
);

const bannedPatterns = [
  { label: "stale prior-gen engine version", re: new RegExp(["LEDGE", "\\s+3\\.3"].join(""), "i") },
  { label: "stale prior-gen shorthand", re: new RegExp(["\\bL3", "\\.3\\b"].join("")) },
  { label: "em dash in prose/files", re: new RegExp("\\u2014") },
  { label: "stale org handle", re: new RegExp(["tactico", "cc"].join(""), "i") },
  { label: "personal handle", re: new RegExp(["games", "onrblx"].join(""), "i") },
  { label: "Limited/Ltd entity suffix", re: /Tactico\s+(Limited|Ltd)\b/i },
  { label: "OpenAI-style secret key", re: new RegExp(["sk", "-", "[A-Za-z0-9]{20,}"].join("")) },
  { label: "GitHub PAT", re: new RegExp(["gh", "[po]_", "[A-Za-z0-9]{20,}"].join("")) },
  { label: "Google API key", re: new RegExp(["AI", "za[0-9A-Za-z_-]{20,}"].join("")) },
  { label: "AWS access key", re: new RegExp(["AK", "IA[0-9A-Z]{16}"].join("")) },
  { label: "Slack bot token", re: new RegExp(["xox", "[baprs]-[0-9A-Za-z-]{10,}"].join("")) },
  { label: "PEM private key block", re: new RegExp(["-----BEGIN ", "(RSA |EC |OPENSSH )?PRIVATE KEY-----"].join("")) },
  { label: "Windows local user path", re: new RegExp(["C:\\\\", "Users\\\\", "Games"].join(""), "i") },
];

const hygieneHits = [];
for (const rel of allFiles) {
  const txt = readText(rel);
  for (const { label, re } of bannedPatterns) {
    if (re.test(txt)) {
      hygieneHits.push(`${rel} matched ${label}`);
    }
  }
}
check(
  `Zero stale prior-gen engine claims, em dashes, stale handles, secrets, or personal paths across ${allFiles.length} repo files`,
  hygieneHits.length === 0,
  hygieneHits.join("; ")
);

console.log("\n=== 8. Internal Markdown Link & Anchor Integrity ===");
const headingCache = new Map();
function getSlugsFor(relPath) {
  if (!headingCache.has(relPath)) {
    headingCache.set(relPath, extractHeadingSlugs(readText(relPath)));
  }
  return headingCache.get(relPath);
}

let internalLinkCount = 0;
const brokenLinks = [];
for (const rel of allFiles) {
  if (!rel.endsWith(".md")) continue;
  const cleaned = stripFencedCodeBlocks(readText(rel));
  const linkRegex = /(?<![`!])\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = linkRegex.exec(cleaned)) !== null) {
    const rawTarget = m[1];
    if (
      rawTarget.startsWith("http://") ||
      rawTarget.startsWith("https://") ||
      rawTarget.startsWith("mailto:")
    ) {
      continue;
    }
    internalLinkCount += 1;
    const [rawPath, anchor] = rawTarget.split("#");
    const targetRel = rawPath
      ? path
          .relative(REPO_ROOT, path.resolve(path.dirname(path.join(REPO_ROOT, rel)), rawPath))
          .replace(/\\/g, "/")
      : rel;

    if (targetRel.startsWith("..") || !fileExists(targetRel)) {
      brokenLinks.push(`${rel} -> ${rawTarget} (file not found: ${targetRel})`);
      continue;
    }
    if (anchor && targetRel.endsWith(".md")) {
      const slugs = getSlugsFor(targetRel);
      if (!slugs.has(anchor.toLowerCase())) {
        brokenLinks.push(`${rel} -> ${rawTarget} (missing anchor #${anchor} in ${targetRel})`);
      }
    }
  }
}
check(
  `Zero broken internal markdown links (${internalLinkCount} links verified)`,
  internalLinkCount > 0 && brokenLinks.length === 0,
  brokenLinks.join("; ")
);

console.log(`\n=== Summary: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  console.error("\nFailures:");
  for (const f of failures) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}
