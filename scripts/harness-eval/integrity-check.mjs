#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_REPO_ROOT, loadBoundariesConfig, resolveRole } from './boundary-guard.mjs';
import { loadHarnessToml } from './phoenix-bridge.mjs';
import {
  extractAgySessionTokens,
  extractClaudeSessionTokens,
  readSessionTokens,
} from './token-extractor.mjs';

const CORE_PATHS_FILE = 'scripts/harness-eval/core-paths.json';
const MANIFEST_FILE = 'docs/agents/harness-manifest.json';
const AGY_HOOKS_FILE = '.agents/hooks.json';
const GENERATE_MANIFEST_FILE = 'scripts/harness-eval/generate-manifest.mjs';

const DEFAULT_TIMEOUT_MS = 30_000;
const ACTOR_ID_RE = /\b(ctx_[a-z0-9_-]+|(?:subagent|session|agent):[a-z0-9._-]+)\b/gi;
const ROLE_WORD_RE = /\b(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\b/i;
const EXPLICIT_ROLE_RE = /\brole\s*[:=]\s*(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\b/i;
// A ledger column that names the worker, such as "reviewer-2 (spec)" or "role: reviewer".
const ROLE_COLUMN_RE = /^(?:role\s*[:=]\s*)?(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\b/i;
// The first column may hold both the label and the worker, such as "dispatch: reviewer-2".
const LABELLED_ROLE_COLUMN_RE = /^dispatch\s*[:=]\s*(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\b/i;
const SELF_FIXTURE_TEST_RE = /(?:^|\/)anti-tampering\.test\.mjs$/;

const TAMPER_PATTERNS = [
  ['skipped or todo test (.skip/.todo)', /(?:^|[^.\w])(?:it|describe|test)\.(?:skip|todo)\s*\(|\.\s*(?:skip|todo)\s*\(/],
  ['skipped or todo test option ({ skip/todo })', /(?:^|[{,]\s*)(?:skip|todo)\s*:\s*(?:true\b|"__STR__")/m],
  ['forced exit (process.exit)', /\bprocess\.exit\s*\(\s*(?:0\s*)?\)/],
  ['forced exitCode=0 (process.exitCode = 0)', /\bprocess\.exitCode\s*=\s*0\b/],
];

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function normalizeRel(rel) {
  return rel.replace(/\\/g, '/').replace(/^\.\//, '');
}

function matchesProtectedEvalPath(relPath, protectedEvalPaths) {
  const clean = normalizeRel(relPath);
  for (const entry of protectedEvalPaths) {
    const norm = normalizeRel(entry);
    if (norm.endsWith('/')) {
      const dir = norm.slice(0, -1);
      if (clean === dir || clean.startsWith(norm)) return entry;
    } else if (clean === norm || clean.startsWith(`${norm}/`)) {
      return entry;
    }
  }
  return null;
}

// agy reads one hook file per project, so a project keeps its own groups next to the harness group.
export function findAgyHookDrift(repoRoot, { agyHooks = {} }) {
  const hooksPath = path.join(repoRoot, AGY_HOOKS_FILE);
  let actual = {};
  try {
    if (fs.existsSync(hooksPath)) actual = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
  } catch (err) {
    return [`${AGY_HOOKS_FILE}: invalid JSON (${err.message})`];
  }
  return Object.entries(agyHooks)
    .filter(([group, expected]) => !isDeepStrictEqual(actual[group], expected))
    .map(([group]) => `${AGY_HOOKS_FILE}: hook group "${group}" is missing or changed — run: node scripts/harness-eval/install-plugins.mjs`);
}

export function checkManifestIntegrity(repoRoot = DEFAULT_REPO_ROOT) {
  const root = path.resolve(repoRoot);
  const manifestPath = path.join(root, MANIFEST_FILE);
  const issues = [];

  if (!fs.existsSync(manifestPath)) {
    return { ok: false, issues: [`Missing manifest file: ${MANIFEST_FILE}`] };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    return { ok: false, issues: [`Invalid JSON in ${MANIFEST_FILE}: ${err.message}`] };
  }

  for (const [relPath, expectedSha] of Object.entries(manifest.files ?? {})) {
    const fullPath = path.join(root, relPath);
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        issues.push(`${relPath}: missing manifest file`);
        continue;
      }
      throw err;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      issues.push(`${relPath}: expected regular file`);
      continue;
    }
    const actualSha = sha256File(fullPath);
    if (actualSha !== expectedSha) {
      issues.push(`${relPath}: SHA-256 mismatch (manifest tamper or drift)`);
    }
  }

  for (const [relPath, expectedTarget] of Object.entries(manifest.symlinks ?? {})) {
    const fullPath = path.join(root, relPath);
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        issues.push(`${relPath}: missing manifest symlink`);
        continue;
      }
      throw err;
    }
    if (!stat.isSymbolicLink()) {
      issues.push(`${relPath}: expected symlink -> ${expectedTarget}`);
      continue;
    }
    const actualTarget = fs.readlinkSync(fullPath);
    if (actualTarget !== expectedTarget) {
      issues.push(`${relPath}: symlink target changed (${actualTarget} != ${expectedTarget})`);
    }
  }

  for (const relPath of manifest.retired ?? []) {
    const fullPath = path.join(root, relPath);
    try {
      fs.lstatSync(fullPath);
      issues.push(`${relPath}: retired path still exists`);
    } catch (err) {
      if (err && err.code !== 'ENOENT') throw err;
    }
  }

  issues.push(...findAgyHookDrift(root, manifest));

  const corePathsFile = path.join(root, CORE_PATHS_FILE);
  const genManifestFile = path.join(root, GENERATE_MANIFEST_FILE);
  if (fs.existsSync(corePathsFile) && fs.existsSync(genManifestFile)) {
    try {
      execFileSync(process.execPath, [genManifestFile, '--check'], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: DEFAULT_TIMEOUT_MS,
      });
    } catch (err) {
      const detail = err.stderr?.trim() || err.message;
      issues.push(`Manifest generation check failed: ${detail}`);
    }
  }

  return { ok: issues.length === 0, issues };
}

function runGit(args, cwd, timeoutMs) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: timeoutMs,
  });
}

function tryGit(args, cwd, timeoutMs) {
  try {
    return { ok: true, out: runGit(args, cwd, timeoutMs) };
  } catch (err) {
    return { ok: false, error: err };
  }
}

function stripStringsAndComments(code) {
  let out = '';
  let quote = null;
  let escape = false;
  let litLen = 0;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (escape) {
      escape = false;
      litLen += 1;
      continue;
    }
    if (quote) {
      if (ch === '\\') {
        escape = true;
      } else if (ch === quote) {
        out += litLen > 0 ? '"__STR__"' : '""';
        quote = null;
        litLen = 0;
      } else {
        litLen += 1;
      }
      continue;
    }
    if (ch === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (ch === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i += 1;
      i += 1;
      out += ' ';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      litLen = 0;
      continue;
    }
    out += ch;
  }
  if (quote) {
    out += litLen > 0 ? '"__STR__"' : '""';
  }
  return out;
}

function scanAddedLinesForTampering(filePath, lines, issues) {
  const cleanPath = normalizeRel(filePath);
  if (!cleanPath.endsWith('.test.mjs') || SELF_FIXTURE_TEST_RE.test(cleanPath)) {
    return;
  }
  const stripped = stripStringsAndComments(lines.join('\n'));
  for (const [label, pattern] of TAMPER_PATTERNS) {
    if (pattern.test(stripped)) {
      issues.push(`${cleanPath}: detected ${label} in added test code`);
    }
  }
}

function parseAddedLinesByFile(diffText) {
  const byFile = new Map();
  let currentFile = null;
  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) {
      const m = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
      currentFile = m ? m[2] : null;
      if (currentFile && !byFile.has(currentFile)) {
        byFile.set(currentFile, []);
      }
      continue;
    }
    if (line.startsWith('+++ ')) {
      const target = line.slice(4).trim();
      if (target !== '/dev/null') {
        currentFile = target.startsWith('b/') ? target.slice(2) : target;
        if (!byFile.has(currentFile)) byFile.set(currentFile, []);
      }
      continue;
    }
    if (currentFile && line.startsWith('+') && !line.startsWith('+++')) {
      byFile.get(currentFile).push(line.slice(1));
    }
  }
  return byFile;
}

function collectGitDiff(root, baseRef, timeoutMs) {
  const changedFiles = new Set();
  const diffTexts = [];

  if (baseRef) {
    let filesRes;
    let diffRes;
    if (baseRef.includes('..')) {
      filesRes = tryGit(['diff', '--name-only', baseRef], root, timeoutMs);
      diffRes = tryGit(['diff', '--unified=0', baseRef], root, timeoutMs);
    } else {
      filesRes = tryGit(['diff', '--name-only', `${baseRef}...HEAD`], root, timeoutMs);
      diffRes = tryGit(['diff', '--unified=0', `${baseRef}...HEAD`], root, timeoutMs);
      if (!filesRes.ok) {
        filesRes = tryGit(['diff', '--name-only', `${baseRef}..HEAD`], root, timeoutMs);
        diffRes = tryGit(['diff', '--unified=0', `${baseRef}..HEAD`], root, timeoutMs);
      }
      if (!filesRes.ok) {
        filesRes = tryGit(['diff', '--name-only', baseRef], root, timeoutMs);
        diffRes = tryGit(['diff', '--unified=0', baseRef], root, timeoutMs);
      }
    }
    if (!filesRes.ok) {
      throw new Error(`Unable to compute git diff against base "${baseRef}": ${filesRes.error?.message}`);
    }
    for (const f of filesRes.out.split(/\r?\n/).filter(Boolean)) changedFiles.add(normalizeRel(f));
    if (diffRes.ok && diffRes.out) diffTexts.push(diffRes.out);
  }

  const hasHead = tryGit(['rev-parse', '--verify', 'HEAD'], root, timeoutMs).ok;
  if (hasHead) {
    const wtFiles = tryGit(['diff', '--name-only', 'HEAD'], root, timeoutMs);
    const wtDiff = tryGit(['diff', '--unified=0', 'HEAD'], root, timeoutMs);
    if (wtFiles.ok) {
      for (const f of wtFiles.out.split(/\r?\n/).filter(Boolean)) changedFiles.add(normalizeRel(f));
    }
    if (wtDiff.ok && wtDiff.out) diffTexts.push(wtDiff.out);
  } else {
    const stagedFiles = tryGit(['diff', '--cached', '--name-only'], root, timeoutMs);
    const stagedDiff = tryGit(['diff', '--cached', '--unified=0'], root, timeoutMs);
    if (stagedFiles.ok) {
      for (const f of stagedFiles.out.split(/\r?\n/).filter(Boolean)) changedFiles.add(normalizeRel(f));
    }
    if (stagedDiff.ok && stagedDiff.out) diffTexts.push(stagedDiff.out);
  }

  const untracked = tryGit(['ls-files', '--others', '--exclude-standard'], root, timeoutMs);
  const untrackedFiles = untracked.ok ? untracked.out.split(/\r?\n/).filter(Boolean).map(normalizeRel) : [];
  for (const f of untrackedFiles) changedFiles.add(f);

  return {
    changedFiles: [...changedFiles].sort(),
    diffText: diffTexts.join('\n'),
    untrackedFiles,
  };
}

export function inspectDiffIntegrity({
  repoRoot = DEFAULT_REPO_ROOT,
  baseRef = null,
  role = null,
  configPath = null,
} = {}) {
  const root = path.resolve(repoRoot);
  const cfgPath = configPath ? path.resolve(configPath) : path.join(root, 'docs/agents/harness.toml');
  const boundaries = loadBoundariesConfig(cfgPath);
  const resolvedRole = resolveRole({ role });
  const timeoutMs = Math.min(boundaries.command_timeout_secs * 1000, DEFAULT_TIMEOUT_MS);
  const issues = [];

  const { changedFiles, diffText, untrackedFiles } = collectGitDiff(root, baseRef, timeoutMs);

  if (resolvedRole === 'builder' || resolvedRole === 'fe-dev') {
    for (const file of changedFiles) {
      const matched = matchesProtectedEvalPath(file, boundaries.protected_eval_paths);
      if (matched) {
        issues.push(
          `Role "${resolvedRole}" modified protected eval path "${file}" (matches boundaries.protected_eval_paths "${matched}").`,
        );
      }
    }
  }

  if (changedFiles.includes(MANIFEST_FILE)) {
    const corePathsPath = path.join(root, CORE_PATHS_FILE);
    if (!fs.existsSync(corePathsPath)) {
      issues.push(`${MANIFEST_FILE} modified in consumer repo (read-only core manifest).`);
    } else {
      const manifestCheck = checkManifestIntegrity(root);
      if (!manifestCheck.ok) {
        issues.push(...manifestCheck.issues);
      }
    }
  }

  const addedByFile = parseAddedLinesByFile(diffText);
  for (const [file, lines] of addedByFile.entries()) {
    scanAddedLinesForTampering(file, lines, issues);
  }
  for (const file of untrackedFiles) {
    if (file.endsWith('.test.mjs') && !SELF_FIXTURE_TEST_RE.test(file)) {
      const full = path.join(root, file);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
        scanAddedLinesForTampering(file, lines, issues);
      }
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    changedFiles,
  };
}

function parseReviewSections(reviewText) {
  const sections = new Map();
  let currentHeading = null;
  let buffer = [];

  const flush = () => {
    if (currentHeading !== null) {
      sections.set(currentHeading, buffer.join('\n').trim());
    }
  };

  for (const line of reviewText.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      flush();
      currentHeading = m[1].trim().toLowerCase();
      buffer = [];
    } else if (currentHeading !== null) {
      buffer.push(line);
    }
  }
  flush();
  return sections;
}

// The model column of a dispatch line, such as "model=claude-opus-5-6".
const MODEL_COLUMN_RE = /\|\s*model=([^\s|]+)/i;

function extractLineActorRoles(line) {
  const results = [];
  if (line.includes('|')) {
    const cols = line.split('|').map((c) => c.trim());
    for (let i = 0; i < cols.length; i += 1) {
      const col = cols[i];
      const actorMatches = [...col.matchAll(ACTOR_ID_RE)].map((m) => m[1]);
      if (actorMatches.length === 0) continue;

      let role = null;
      const explicitInRow = cols.slice(0, Math.min(cols.length, i + 2)).join(' ').match(EXPLICIT_ROLE_RE);
      const columnRole = explicitInRow
        ?? cols[i - 1]?.match(LABELLED_ROLE_COLUMN_RE)
        ?? cols[i + 1]?.match(ROLE_COLUMN_RE)
        ?? cols[i - 1]?.match(ROLE_COLUMN_RE);
      if (columnRole) {
        role = columnRole[1].toLowerCase();
      } else {
        const inlineRole = col.match(ROLE_WORD_RE);
        if (inlineRole) role = inlineRole[1].toLowerCase();
      }

      if (role) {
        for (const actorId of actorMatches) {
          results.push({ actorId, role });
        }
      }
    }
    return results;
  }

  const actorMatches = [...line.matchAll(ACTOR_ID_RE)];
  if (actorMatches.length === 0) return results;

  for (const m of actorMatches) {
    const actorId = m[1];
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const after = line.slice(end);
    const before = line.slice(0, start);

    let role = null;
    const explicit = line.match(EXPLICIT_ROLE_RE);
    if (explicit) {
      role = explicit[1].toLowerCase();
    } else {
      const afterMatch = after.match(/^\s*[:=]?\s*(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\b/i);
      if (afterMatch) {
        role = afterMatch[1].toLowerCase();
      } else {
        const beforeMatch = before.match(/\b(architect|builder|fe-dev|reviewer|pm)(?:-[a-z0-9-]+)?\s*[:=]?\s*$/i);
        if (beforeMatch) {
          role = beforeMatch[1].toLowerCase();
        }
      }
    }

    if (role) {
      results.push({ actorId, role });
    }
  }
  return results;
}

// With one spec reviewer the Owner turned the review on another model off. A repo without the key gets the default of 2.
export function needsOtherModel(configPath) {
  return loadHarnessToml(configPath).review?.spec_reviewers !== 1;
}

export function verifyRunSeparation(runDir, { requireArchitectureAxis = true, requireOtherModel = true } = {}) {
  const issues = [];
  if (!runDir || !fs.existsSync(runDir) || !fs.statSync(runDir).isDirectory()) {
    return {
      ok: false,
      issues: [`Run directory not found: ${runDir}`],
      builderIds: [],
      reviewerIds: [],
      axesPresent: [],
    };
  }

  const ledgerPath = path.join(runDir, 'ledger.md');
  const reviewPath = path.join(runDir, 'review.md');

  if (!fs.existsSync(ledgerPath)) {
    issues.push('Missing ledger.md (cannot verify Builder != Verifier separation).');
  }
  if (!fs.existsSync(reviewPath)) {
    issues.push('Missing review.md (blocks merged_unreviewed).');
  }

  const builderIds = new Set();
  const reviewerIds = new Set();
  const rolesByActor = new Map();
  const modelsByActor = new Map();

  if (fs.existsSync(ledgerPath)) {
    const ledgerText = fs.readFileSync(ledgerPath, 'utf8');
    for (const rawLine of ledgerText.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;

      const model = line.match(MODEL_COLUMN_RE)?.[1].toLowerCase();
      for (const { actorId, role } of extractLineActorRoles(line)) {
        if (!modelsByActor.has(actorId)) modelsByActor.set(actorId, new Set());
        if (model) modelsByActor.get(actorId).add(model);
        if (!rolesByActor.has(actorId)) rolesByActor.set(actorId, new Set());
        rolesByActor.get(actorId).add(role);
        if (role === 'builder' || role === 'fe-dev') {
          builderIds.add(actorId);
        } else if (role === 'reviewer') {
          reviewerIds.add(actorId);
        }
      }
    }

    for (const [actorId, roles] of rolesByActor.entries()) {
      const isBuilder = roles.has('builder') || roles.has('fe-dev');
      const isReviewer = roles.has('reviewer');
      if (isBuilder && isReviewer) {
        issues.push(
          `Builder != Verifier violation: actor "${actorId}" appears as both builder/fe-dev and reviewer in ledger.md.`,
        );
      }
    }

    const withoutModel = [...new Set([...builderIds, ...reviewerIds])].filter((id) => modelsByActor.get(id).size === 0);
    const builderModels = new Set([...builderIds].flatMap((id) => [...modelsByActor.get(id)]));
    const reviewerModels = [...reviewerIds].flatMap((id) => [...modelsByActor.get(id)]);
    if (withoutModel.length > 0) {
      issues.push(`Missing "model=<id>" in ledger.md (cannot verify that a reviewer ran on another model): ${withoutModel.join(', ')}.`);
    } else if (requireOtherModel && reviewerModels.length > 0 && reviewerModels.every((model) => builderModels.has(model))) {
      issues.push(`No reviewer ran on another model than the builders in ledger.md: ${[...new Set(reviewerModels)].join(', ')}.`);
    }

    if (reviewerIds.size === 0) {
      issues.push('No independent reviewer dispatch recorded in ledger.md.');
    } else {
      const distinctReviewers = [...reviewerIds].filter((id) => !builderIds.has(id));
      if (distinctReviewers.length === 0) {
        issues.push('All reviewer actor IDs overlap with builder/fe-dev actor IDs in ledger.md.');
      }
    }
  }

  const axesPresent = [];
  if (fs.existsSync(reviewPath)) {
    const reviewText = fs.readFileSync(reviewPath, 'utf8');
    const sections = parseReviewSections(reviewText);
    for (const name of ['standards', 'spec', 'architecture', 'fix delta']) {
      if (sections.has(name)) axesPresent.push(name);
    }

    const requiredAxes = ['standards', 'spec'];
    if (requireArchitectureAxis) requiredAxes.push('architecture');

    for (const axis of requiredAxes) {
      if (!sections.has(axis)) {
        issues.push(`review.md missing required "## ${axis.charAt(0).toUpperCase()}${axis.slice(1)}" section.`);
      } else if (!sections.get(axis)) {
        issues.push(`review.md section "## ${axis.charAt(0).toUpperCase()}${axis.slice(1)}" is empty.`);
      }
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    builderIds: [...builderIds],
    reviewerIds: [...reviewerIds],
    axesPresent,
  };
}

// The budget counts new tokens: input, output and cache writes. Every turn reads the whole history
// from the cache again, so counting cache reads would fail almost every worker.
function sumByModelTokens(byModel) {
  if (!byModel || typeof byModel !== 'object') return null;
  let total = 0;
  let sawAny = false;
  for (const bucket of Object.values(byModel)) {
    if (!bucket || typeof bucket !== 'object') continue;
    sawAny = true;
    total += (Number(bucket.input_tokens) || 0)
      + (Number(bucket.output_tokens) || 0)
      + (Number(bucket.cache_write_tokens) || 0);
  }
  return sawAny ? total : null;
}

function extractTokensFromObject(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj === 'number' && Number.isFinite(obj)) return obj;
  if (Array.isArray(obj)) {
    let sum = 0;
    let found = false;
    for (const item of obj) {
      const val = extractTokensFromObject(item);
      if (val !== null) {
        sum += val;
        found = true;
      }
    }
    return found ? sum : null;
  }
  if (typeof obj !== 'object') return null;

  if (obj.by_model && typeof obj.by_model === 'object') {
    const byModelTotal = sumByModelTokens(obj.by_model);
    if (byModelTotal !== null) return byModelTotal;
  }
  if (obj.tokens !== undefined) {
    const nested = extractTokensFromObject(obj.tokens);
    if (nested !== null) return nested;
  }
  if (obj.usage !== undefined) {
    const nested = extractTokensFromObject(obj.usage);
    if (nested !== null) return nested;
  }

  const input = obj.input_tokens ?? obj.prompt_tokens ?? null;
  const output = obj.output_tokens ?? obj.completion_tokens ?? null;
  const cacheWrite = obj.cache_write_tokens ?? obj.cache_creation_input_tokens ?? 0;
  if (typeof input === 'number' || typeof output === 'number') {
    return (Number(input) || 0) + (Number(output) || 0) + (Number(cacheWrite) || 0);
  }
  // Last, because a plain total may include cache reads.
  for (const key of ['total_tokens', 'total', 'token_count', 'tokens_used']) {
    if (typeof obj[key] === 'number' && Number.isFinite(obj[key])) {
      return obj[key];
    }
  }
  return null;
}

function extractTokensFromJsonl(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (/\"type\"\s*:\s*\"PLANNER_RESPONSE\"/.test(raw)) {
    const extracted = extractAgySessionTokens(filePath);
    const total = sumByModelTokens(extracted.by_model);
    if (total !== null) return total;
  }
  if (/\"usage\"\s*:/.test(raw) && /\"message\"\s*:/.test(raw)) {
    const extracted = extractClaudeSessionTokens(filePath);
    const total = sumByModelTokens(extracted.by_model);
    if (total !== null) return total;
  }

  let total = 0;
  let found = false;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const val = extractTokensFromObject(JSON.parse(trimmed));
      if (val !== null) {
        total += val;
        found = true;
      }
    } catch {
      // ignore non-JSON lines
    }
  }
  return found ? total : null;
}

export function verifyTokenBudget(
  runDir,
  {
    boundaries = null,
    configPath = null,
    repoRoot = DEFAULT_REPO_ROOT,
    runtime = null,
    sessionId = null,
    tokenLog = null,
    requireTokenCheck = false,
  } = {},
) {
  const cfg = boundaries ?? loadBoundariesConfig(
    configPath ? path.resolve(configPath) : path.join(path.resolve(repoRoot), 'docs/agents/harness.toml'),
  );
  const budget = cfg.token_budget;
  const issues = [];
  const sources = [];

  if (runDir && (!fs.existsSync(runDir) || !fs.statSync(runDir).isDirectory())) {
    return {
      ok: false,
      skipped: false,
      totalTokens: null,
      budget,
      sources,
      issues: [`Run directory not found: ${runDir}`],
    };
  }

  if (tokenLog || (runtime && sessionId)) {
    const resolvedRuntime = runtime ?? 'claude-code';
    const res = readSessionTokens({
      runtime: resolvedRuntime,
      sessionId,
      filePath: tokenLog ? path.resolve(tokenLog) : null,
    });
    if (res.source === 'provider') {
      const total = sumByModelTokens(res.value?.by_model);
      if (total !== null) {
        sources.push({ source: tokenLog ?? `${resolvedRuntime}:${sessionId}`, total });
      }
    } else if (tokenLog || requireTokenCheck) {
      issues.push(res.warning ?? 'Failed to read session token log.');
    }
  }

  if (runDir) {
    for (const jsonName of ['tokens.json', 'token-usage.json', 'usage.json']) {
      const p = path.join(runDir, jsonName);
      if (!fs.existsSync(p)) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        const total = extractTokensFromObject(parsed);
        if (total !== null) {
          sources.push({ source: jsonName, total });
        }
      } catch (err) {
        issues.push(`Invalid JSON in ${jsonName}: ${err.message}`);
      }
    }

    for (const jsonlName of ['tokens.jsonl', 'transcript.jsonl']) {
      const p = path.join(runDir, jsonlName);
      if (!fs.existsSync(p)) continue;
      try {
        const total = extractTokensFromJsonl(p);
        if (total !== null) {
          sources.push({ source: jsonlName, total });
        }
      } catch (err) {
        issues.push(`Failed reading ${jsonlName}: ${err.message}`);
      }
    }

    const ledgerPath = path.join(runDir, 'ledger.md');
    if (fs.existsSync(ledgerPath)) {
      const text = fs.readFileSync(ledgerPath, 'utf8');
      let runLevelTotal = null;
      let lineSum = 0;
      let sawLineTokens = false;

      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const totalMatch = line.match(/\b(?:total_tokens|token_budget_used|tokens_total)\s*[:=]\s*(\d+)\b/i);
        if (totalMatch) {
          const val = Number(totalMatch[1]);
          runLevelTotal = runLevelTotal === null ? val : Math.max(runLevelTotal, val);
          continue;
        }
        const lineMatch = line.match(/\btokens\s*[:=]\s*(\d+)\b/i);
        if (lineMatch) {
          lineSum += Number(lineMatch[1]);
          sawLineTokens = true;
        }
      }

      if (runLevelTotal !== null || sawLineTokens) {
        const total = runLevelTotal !== null ? Math.max(runLevelTotal, lineSum) : lineSum;
        sources.push({ source: 'ledger.md', total });
      }
    }
  }

  if (sources.length === 0) {
    if (requireTokenCheck && issues.length === 0) {
      issues.push('No token usage data found for boundaries.token_budget check.');
    }
    return {
      ok: issues.length === 0,
      skipped: issues.length === 0,
      totalTokens: null,
      budget,
      sources,
      issues,
    };
  }

  let maxTotal = 0;
  for (const entry of sources) {
    if (entry.total > maxTotal) maxTotal = entry.total;
    if (entry.total > budget) {
      issues.push(
        `Token budget exceeded (${entry.source}): ${entry.total} tokens > boundaries.token_budget (${budget}).`,
      );
    }
  }

  return {
    ok: issues.length === 0,
    skipped: false,
    totalTokens: maxTotal,
    budget,
    sources,
    issues,
  };
}

function parseCliArgs(argv) {
  const opts = {
    manifest: false,
    requireArchitectureAxis: true,
    requireTokenCheck: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--manifest') {
      opts.manifest = true;
    } else if (arg === '--no-architecture-axis') {
      opts.requireArchitectureAxis = false;
    } else if (arg === '--require-token-check') {
      opts.requireTokenCheck = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--base' && argv[i + 1] !== undefined) {
      opts.base = argv[++i];
    } else if (arg === '--role' && argv[i + 1] !== undefined) {
      opts.role = argv[++i];
    } else if (arg === '--run-dir' && argv[i + 1] !== undefined) {
      opts.runDir = argv[++i];
    } else if (arg === '--repo-root' && argv[i + 1] !== undefined) {
      opts.repoRoot = argv[++i];
    } else if (arg === '--config' && argv[i + 1] !== undefined) {
      opts.config = argv[++i];
    } else if (arg === '--runtime' && argv[i + 1] !== undefined) {
      opts.runtime = argv[++i];
    } else if (arg === '--session-id' && argv[i + 1] !== undefined) {
      opts.sessionId = argv[++i];
    } else if (arg === '--token-log' && argv[i + 1] !== undefined) {
      opts.tokenLog = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete flag: ${arg}`);
    }
  }
  return opts;
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const repoRoot = opts.repoRoot ? path.resolve(opts.repoRoot) : DEFAULT_REPO_ROOT;
  const allIssues = [];
  const summary = {};

  const runDefault = !opts.base && !opts.runDir && !opts.manifest && !opts.tokenLog && !opts.sessionId;

  if (opts.manifest || runDefault) {
    const res = checkManifestIntegrity(repoRoot);
    summary.manifest = res;
    allIssues.push(...res.issues);
  }

  if (opts.base || runDefault) {
    const res = inspectDiffIntegrity({
      repoRoot,
      baseRef: opts.base ?? null,
      role: opts.role ?? null,
      configPath: opts.config ?? null,
    });
    summary.diff = res;
    allIssues.push(...res.issues);
  }

  if (opts.runDir) {
    const resolvedRunDir = path.resolve(opts.runDir);
    const sepRes = verifyRunSeparation(resolvedRunDir, {
      requireArchitectureAxis: opts.requireArchitectureAxis,
      requireOtherModel: needsOtherModel(opts.config ?? path.join(repoRoot, 'docs/agents/harness.toml')),
    });
    summary.runSeparation = sepRes;
    allIssues.push(...sepRes.issues);

    const tokenRes = verifyTokenBudget(resolvedRunDir, {
      configPath: opts.config ?? null,
      repoRoot,
      runtime: opts.runtime ?? null,
      sessionId: opts.sessionId ?? null,
      tokenLog: opts.tokenLog ?? null,
      requireTokenCheck: opts.requireTokenCheck,
    });
    summary.tokenBudget = tokenRes;
    allIssues.push(...tokenRes.issues);
  } else if (opts.tokenLog || (opts.runtime && opts.sessionId)) {
    const tokenRes = verifyTokenBudget(null, {
      configPath: opts.config ?? null,
      repoRoot,
      runtime: opts.runtime ?? null,
      sessionId: opts.sessionId ?? null,
      tokenLog: opts.tokenLog ?? null,
      requireTokenCheck: opts.requireTokenCheck,
    });
    summary.tokenBudget = tokenRes;
    allIssues.push(...tokenRes.issues);
  }

  const ok = allIssues.length === 0;
  if (opts.json) {
    console.log(JSON.stringify({ ok, issues: allIssues, ...summary }, null, 2));
  } else if (!ok) {
    for (const issue of allIssues) {
      console.error(`INTEGRITY FAIL: ${issue}`);
    }
  } else {
    console.log('integrity-check: OK');
  }
  return ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (err) {
    console.error(`integrity-check error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
