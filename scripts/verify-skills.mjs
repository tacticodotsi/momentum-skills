#!/usr/bin/env node
/**
 * Automated verification suite for tacticodotai/momentum-skills.
 * Zero external dependencies — runs directly with Node.js 18+.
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
    const msg = detail ? `${name} — ${detail}` : name;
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

const OFFICIAL_MCP_TOOLS = new Set([
  // Discovery / Lifecycle
  "momentum_list_projects",
  "momentum_search_sessions",
  "momentum_get_session_binding",
  "momentum_attach_session",
  "momentum_detach_session",
  // Recall / L3.3 LME-V2
  "momentum_query_memory",
  "momentum_memory_search",
  "momentum_memory_aggregate_set",
  "momentum_memory_get_session",
  "momentum_memory_timeline",
  "momentum_memory_for_path",
  "momentum_memory_list_entities",
  "momentum_resume_horizon",
  // Writes
  "momentum_write_memory",
  "momentum_checkpoint",
  "momentum_create_goal",
  "momentum_record_attempt",
]);

const EXACT_CLI_LINES = [
  "status [--workspace <DIR>] [--harness-session <ID>] [--json]",
  "projects [--json]",
  "sessions [--project <NAME|PATH|ALL>] [--filter <Q>] [--limit 20] [--json]",
  "recall [<QUERY>] [--project <NAME|PATH|ALL>] [--mode auto|search|aggregate|horizon|session] [--source-id <ID>] [--max-bytes 4096] [--json]",
  "attach [--session <ID>] [--goal <GID>] [--new-goal <TITLE>] [--project <NAME|PATH>] [--harness <H>] [--harness-session <ID>] [--json]",
  "detach [--workspace <DIR>] [--harness-session <ID>] [--json]",
  'remember "<TEXT>" [--kind fact|decision|constraint|procedure] [--project <NAME|PATH>] [--json]',
  'checkpoint "<PROGRESS>" [--next "<ACTIONS>"] [--project <NAME|PATH>] [--json]',
];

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
];
for (const f of requiredFiles) {
  check(`File exists: ${f}`, fileExists(f));
}

console.log("\n=== 2. SKILL.md YAML Frontmatter & 3-Path Auto-Detection ===");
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

  // Every skill must implement all 3 environment probe paths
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
}

console.log("\n=== 3. Skill Workflow Invariants ===");
// /momentum invariants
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
  "/momentum: enforces bounded <= 4 KiB recall, typed writes, checkpoints, no-save & secret exclusion",
  momentumSkill.includes("<= 4 KiB") &&
    momentumSkill.includes("--max-bytes 4096") &&
    momentumSkill.includes("fact|decision|constraint|procedure") &&
    momentumSkill.includes("m remember") &&
    momentumSkill.includes("m checkpoint") &&
    momentumSkill.includes("no-save") &&
    /never save secrets/i.test(momentumSkill)
);
check(
  "/momentum: links to /recall, /sync, and /detach",
  momentumSkill.includes("../recall/SKILL.md") &&
    momentumSkill.includes("../sync/SKILL.md") &&
    momentumSkill.includes("../detach/SKILL.md")
);

// /recall and /sync invariants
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
    `/${name}: runs bounded <= 4 KiB L3.3/LME-V2 recall with source citations`,
    txt.includes("<= 4 KiB") &&
      txt.includes("--max-bytes 4096") &&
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
}

// /detach invariants
const detachSkill = skillContents.detach || "";
check(
  "/detach: offers optional final checkpoint before detaching",
  /checkpoint/i.test(detachSkill) &&
    detachSkill.includes("momentum_checkpoint") &&
    detachSkill.includes("m checkpoint")
);
check(
  "/detach: executes non-destructive detach (CLI + MCP)",
  detachSkill.includes("m detach") &&
    detachSkill.includes("momentum_detach_session") &&
    /non-destructive/i.test(detachSkill)
);
check(
  "/detach: explicitly verifies detached: true and history_preserved: true",
  detachSkill.includes("detached: true") &&
    detachSkill.includes("history_preserved: true") &&
    /were deleted/i.test(detachSkill)
);

console.log("\n=== 4. Exact CLI & MCP Contract Parity ===");
const contractDoc = readText("docs/cli-and-mcp-contract.md");
const allSkillsCombined = Object.values(skillContents).join("\n");

for (const cliLine of EXACT_CLI_LINES) {
  check(`Contract doc has exact CLI signature: ${cliLine}`, contractDoc.includes(cliLine));
}

const requiredCliFlags = [
  "--workspace",
  "--harness-session",
  "--project",
  "--filter",
  "--limit",
  "--mode",
  "--source-id",
  "--max-bytes 4096",
  "--session",
  "--goal",
  "--new-goal",
  "--harness",
  "--kind",
  "--next",
  "--json",
];
for (const flag of requiredCliFlags) {
  check(
    `CLI flag present across skills & contract: ${flag}`,
    allSkillsCombined.includes(flag) && contractDoc.includes(flag)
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
    `MCP tool present in skills & contract: ${toolName}`,
    allSkillsCombined.includes(toolName) && contractDoc.includes(toolName)
  );
}

// Ensure no unknown / misspelled momentum_* MCP tool names appear anywhere in the repo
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

console.log("\n=== 5. Harness Setup Docs & Valid JSON Snippets ===");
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
  "README.md & harness-setup.md document npx skills add tacticodotai/momentum-skills",
  readme.includes("npx skills add tacticodotai/momentum-skills") &&
    harnessDoc.includes("npx skills add tacticodotai/momentum-skills")
);
check(
  "README.md & harness-setup.md document shared $MOMENTUM_HOME between ADE and m CLI",
  readme.includes("$MOMENTUM_HOME") && harnessDoc.includes("$MOMENTUM_HOME")
);

// Parse every ```json fenced block across all markdown files
let jsonBlockCount = 0;
let invalidJsonBlocks = [];
for (const rel of allFiles) {
  if (!rel.endsWith(".md")) continue;
  const txt = readText(rel);
  const regex = /```json\r?\n([\s\S]*?)```/g;
  let m;
  while ((m = regex.exec(txt)) !== null) {
    jsonBlockCount += 1;
    try {
      JSON.parse(m[1]);
    } catch (err) {
      invalidJsonBlocks.push(`${rel}: ${err.message}`);
    }
  }
}
check(
  `All fenced JSON snippets parse cleanly (${jsonBlockCount} snippets checked)`,
  jsonBlockCount >= 10 && invalidJsonBlocks.length === 0,
  invalidJsonBlocks.join("; ")
);

console.log("\n=== 6. Legal, Hygiene, Secret & PII Scans ===");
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

// Assemble banned patterns dynamically so this script does not embed raw literal hits
const bannedPatterns = [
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
  `Zero stale identifiers, secrets, or personal paths across ${allFiles.length} repo files`,
  hygieneHits.length === 0,
  hygieneHits.join("; ")
);

console.log("\n=== 7. Internal Markdown Link & Anchor Integrity ===");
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
