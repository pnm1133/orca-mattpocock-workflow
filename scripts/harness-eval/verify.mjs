#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_REPO_ROOT, loadBoundariesConfig } from './boundary-guard.mjs';
import { checkManifestIntegrity, inspectDiffIntegrity, needsOtherModel, verifyRunSeparation, verifyTokenBudget } from './integrity-check.mjs';

// The Factory tests run here too, so that a failing one breaks `commands.check`.
const SCRIPT_DIRS = ['scripts/harness-eval', 'scripts/factory'];
const TOML_VALIDATOR = 'import sys, tomllib; [tomllib.load(open(p, "rb")) for p in sys.argv[1:]]';

function walkFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, out);
    } else if (entry.isFile() && predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function parseCliArgs(argv) {
  const opts = { quick: false, sensors: false, requireTokenCheck: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--quick') {
      opts.quick = true;
    } else if (arg === '--sensors') {
      opts.sensors = true;
    } else if (arg === '--require-token-check') {
      opts.requireTokenCheck = true;
    } else if (arg === '--base' && argv[i + 1] !== undefined) {
      opts.base = argv[++i];
    } else if (arg === '--role' && argv[i + 1] !== undefined) {
      opts.role = argv[++i];
    } else if (arg === '--run-dir' && argv[i + 1] !== undefined) {
      opts.runDir = argv[++i];
    } else if (arg === '--repo-root' && argv[i + 1] !== undefined) {
      opts.repoRoot = argv[++i];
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

function resolveBaseRef(explicitBase, repoRoot, timeoutMs) {
  if (explicitBase) return explicitBase;
  const ghBase = process.env.GITHUB_BASE_REF;
  if (!ghBase) return null;
  const candidates = [`origin/${ghBase}`, ghBase];
  for (const ref of candidates) {
    try {
      execFileSync('git', ['rev-parse', '--verify', ref], {
        cwd: repoRoot,
        stdio: ['ignore', 'ignore', 'ignore'],
        timeout: timeoutMs,
      });
      return ref;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export function runVerify({
  repoRoot = DEFAULT_REPO_ROOT,
  quick = false,
  sensors = false,
  base = null,
  role = null,
  runDir = null,
  runtime = null,
  sessionId = null,
  tokenLog = null,
  requireTokenCheck = false,
} = {}) {
  const root = path.resolve(repoRoot);
  const harnessTomlPath = path.join(root, 'docs/agents/harness.toml');
  const projectTomlPath = path.join(root, 'docs/agents/project.toml');
  const errors = [];

  let boundaries = null;
  let timeoutMs = 120_000;
  try {
    boundaries = loadBoundariesConfig(harnessTomlPath);
    timeoutMs = boundaries.command_timeout_secs * 1000;
  } catch (err) {
    errors.push(`boundaries config invalid: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 1. Node syntax check on all .mjs files of the harness
  const mjsFiles = SCRIPT_DIRS.flatMap((dir) => walkFiles(path.join(root, dir), (f) => f.endsWith('.mjs'))).sort();
  for (const file of mjsFiles) {
    try {
      execFileSync(process.execPath, ['--check', file], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: timeoutMs,
      });
    } catch (err) {
      const detail = err.stderr?.trim() || err.message;
      errors.push(`syntax check failed (${path.relative(root, file)}): ${detail}`);
    }
  }

  // 2. JSON validation
  const jsonFiles = [
    ...walkFiles(path.join(root, 'scripts/harness-eval'), (f) => f.endsWith('.json')),
    ...walkFiles(path.join(root, 'docs/agents'), (f) => f.endsWith('.json')),
  ];
  for (const rel of ['.claude/settings.json', '.codex/hooks.json', '.agents/hooks.json']) {
    const file = path.join(root, rel);
    if (fs.existsSync(file)) jsonFiles.push(file);
  }

  for (const file of jsonFiles.sort()) {
    try {
      JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      errors.push(`JSON parse failed (${path.relative(root, file)}): ${err.message}`);
    }
  }

  // 3. TOML validation
  const tomlFiles = [projectTomlPath, harnessTomlPath].filter((f) => fs.existsSync(f));
  if (tomlFiles.length > 0) {
    try {
      execFileSync('python3', ['-c', TOML_VALIDATOR, ...tomlFiles], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: timeoutMs,
      });
    } catch (err) {
      const detail = err.stderr?.trim() || err.message;
      errors.push(`TOML parse failed: ${detail}`);
    }
  }

  if (quick) {
    return {
      ok: errors.length === 0,
      mode: 'quick',
      checkedMjs: mjsFiles.length,
      checkedJson: jsonFiles.length,
      checkedToml: tomlFiles.length,
      errors,
    };
  }

  // 4. Manifest & drift integrity
  const manifestRes = checkManifestIntegrity(root);
  if (!manifestRes.ok) {
    errors.push(...manifestRes.issues.map((issue) => `manifest: ${issue}`));
  }

  // 5. Diff integrity (when --base or GITHUB_BASE_REF is present)
  const resolvedBase = resolveBaseRef(base, root, timeoutMs);
  if (resolvedBase) {
    const diffRes = inspectDiffIntegrity({ repoRoot: root, baseRef: resolvedBase, role });
    if (!diffRes.ok) {
      errors.push(...diffRes.issues.map((issue) => `diff: ${issue}`));
    }
  }

  // 6. Optional run separation & token budget verification
  if (runDir) {
    const resolvedRunDir = path.resolve(runDir);
    const sepRes = verifyRunSeparation(resolvedRunDir, { requireOtherModel: needsOtherModel(harnessTomlPath) });
    if (!sepRes.ok) {
      errors.push(...sepRes.issues.map((issue) => `run-separation: ${issue}`));
    }
    const tokenRes = verifyTokenBudget(resolvedRunDir, {
      boundaries,
      repoRoot: root,
      runtime,
      sessionId,
      tokenLog,
      requireTokenCheck,
    });
    if (!tokenRes.ok) {
      errors.push(...tokenRes.issues.map((issue) => `token-budget: ${issue}`));
    }
  } else if (tokenLog || (runtime && sessionId)) {
    const tokenRes = verifyTokenBudget(null, {
      boundaries,
      repoRoot: root,
      runtime,
      sessionId,
      tokenLog,
      requireTokenCheck,
    });
    if (!tokenRes.ok) {
      errors.push(...tokenRes.issues.map((issue) => `token-budget: ${issue}`));
    }
  }

  if (sensors) {
    return {
      ok: errors.length === 0,
      mode: 'sensors',
      checkedMjs: mjsFiles.length,
      checkedJson: jsonFiles.length,
      checkedToml: tomlFiles.length,
      baseRef: resolvedBase,
      errors,
    };
  }

  // 7. Full test suite (default mode)
  const testFiles = SCRIPT_DIRS.flatMap((dir) => walkFiles(path.join(root, dir, 'tests'), (f) => f.endsWith('.test.mjs'))).sort();
  if (testFiles.length === 0) {
    errors.push(`No test files found under ${SCRIPT_DIRS.map((dir) => `${dir}/tests`).join(' or ')}`);
  } else {
    try {
      execFileSync(process.execPath, ['--test', ...testFiles], {
        cwd: root,
        stdio: 'inherit',
        timeout: timeoutMs,
      });
    } catch (err) {
      errors.push(`test suite failed: ${err.message}`);
    }
  }

  return {
    ok: errors.length === 0,
    mode: 'full',
    checkedMjs: mjsFiles.length,
    checkedJson: jsonFiles.length,
    checkedToml: tomlFiles.length,
    checkedTests: testFiles.length,
    baseRef: resolvedBase,
    errors,
  };
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const res = runVerify(opts);
  if (!res.ok) {
    for (const err of res.errors) {
      console.error(`VERIFY FAIL [${res.mode}]: ${err}`);
    }
    return 1;
  }
  console.log(`verify (${res.mode}): OK (${res.checkedMjs} mjs, ${res.checkedJson} json, ${res.checkedToml} toml)`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (err) {
    console.error(`verify error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
