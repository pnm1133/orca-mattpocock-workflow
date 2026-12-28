#!/usr/bin/env node
// Lands one worker branch on the integration branch: integrity check, merge, check, push.
// Each step runs only when the one before it passed. A failure puts the integration branch back.
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { DEFAULT_REPO_ROOT, loadBoundariesConfig } from './boundary-guard.mjs';
import { inspectDiffIntegrity } from './integrity-check.mjs';
import { loadHarnessToml } from './phoenix-bridge.mjs';

const ROLES = ['builder', 'fe-dev'];
const USAGE = 'Usage: land-branch.mjs --branch <worker-branch> --role <builder|fe-dev> [--no-push] [--repo-root <path>]';

class LandError extends Error {
  constructor(step, message) {
    super(message);
    this.step = step;
  }
}

function parseCliArgs(argv) {
  const opts = { push: true, repoRoot: DEFAULT_REPO_ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--no-push') opts.push = false;
    else if (arg === '--branch' && argv[i + 1]) opts.branch = argv[++i];
    else if (arg === '--role' && argv[i + 1]) opts.role = argv[++i];
    else if (arg === '--repo-root' && argv[i + 1]) opts.repoRoot = path.resolve(argv[++i]);
    else throw new LandError('start', `Unknown or incomplete flag: ${arg}. ${USAGE}`);
  }
  if (!opts.branch || !ROLES.includes(opts.role)) throw new LandError('start', USAGE);
  return opts;
}

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function gitSucceeds(root, ...args) {
  try {
    git(root, ...args);
    return true;
  } catch {
    return false;
  }
}

const gitOutput = (err) => [err.stdout, err.stderr].map((text) => text?.trim()).filter(Boolean).join('\n') || err.message;

// The check runs in its own process group, so a stop or a timeout also ends the processes it started.
function runCheck(command, root, timeoutSecs) {
  return new Promise((resolve) => {
    const child = spawn(command, { cwd: root, shell: true, detached: true, stdio: ['ignore', 'inherit', 'inherit'] });
    let failure = null;
    const stop = (reason) => {
      failure ??= reason;
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        // The group has already ended.
      }
    };
    const onSignal = (signal) => stop(`stopped by ${signal}`);
    const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
    for (const signal of signals) process.on(signal, onSignal);
    const timer = setTimeout(() => stop(`took longer than boundaries.timeout_secs (${timeoutSecs}s)`), timeoutSecs * 1000);
    const finish = (reason) => {
      clearTimeout(timer);
      for (const signal of signals) process.off(signal, onSignal);
      resolve(failure ?? reason);
    };
    child.on('error', (err) => finish(err.message));
    child.on('exit', (code, signal) => finish(code === 0 ? null : `exit ${code ?? signal}`));
  });
}

function readStart({ repoRoot: root, branch }) {
  const boundaries = loadBoundariesConfig(path.join(root, 'docs/agents/harness.toml'));
  const profile = loadHarnessToml(path.join(root, 'docs/agents/project.toml'));
  const check = profile.commands?.check;
  if (!check) throw new LandError('start', 'commands.check is empty in docs/agents/project.toml, so nothing can prove the merge.');

  if (!gitSucceeds(root, 'symbolic-ref', '-q', 'HEAD')) throw new LandError('start', 'Check out the integration branch first.');
  const current = git(root, 'symbolic-ref', '--short', 'HEAD');
  const baseBranch = profile.repo?.base_branch?.replace(/^origin\//, '');
  if ([...boundaries.protected_branches, baseBranch].includes(current)) {
    throw new LandError('start', `"${current}" is protected. Land on an integration branch.`);
  }
  if (git(root, 'status', '--porcelain')) throw new LandError('start', 'The worktree is not clean.');

  // Everything below uses the commit, so the checked commit is the merged one.
  if (!gitSucceeds(root, 'rev-parse', '--verify', '--quiet', '--end-of-options', `${branch}^{commit}`)) {
    throw new LandError('start', `Branch not found: ${branch}`);
  }
  const tip = git(root, 'rev-parse', '--verify', '--end-of-options', `${branch}^{commit}`);
  if (gitSucceeds(root, 'merge-base', '--is-ancestor', tip, 'HEAD')) {
    throw new LandError('start', `"${branch}" is already merged into "${current}".`);
  }
  return { boundaries, profile, check, current, tip, start: git(root, 'rev-parse', 'HEAD') };
}

async function land(opts) {
  const { repoRoot: root, branch, role } = opts;
  const { boundaries, profile, check, current, tip, start } = readStart(opts);

  // Three dots: only what the branch changed, not newer commits of the integration branch.
  const integrity = inspectDiffIntegrity({ repoRoot: root, baseRef: `HEAD...${tip}`, role });
  if (!integrity.ok) throw new LandError('integrity', integrity.issues.join('\n'));

  const checks = [check];
  const landingDoc = profile.docs?.landing;
  const uiPaths = profile.paths?.ui ?? [];
  if (!landingDoc && profile.commands.ui_check && integrity.changedFiles.some((file) => uiPaths.some((ui) => file.startsWith(ui)))) {
    checks.push(profile.commands.ui_check);
  }

  try {
    git(root, 'merge', '--no-ff', '-m', `Merge branch '${branch}' into ${current}`, tip);
  } catch (err) {
    if (!gitSucceeds(root, 'merge', '--abort')) git(root, 'reset', '--hard', start);
    throw new LandError('merge', gitOutput(err));
  }
  for (const command of checks) {
    const failure = await runCheck(command, root, boundaries.timeout_secs);
    if (failure) {
      git(root, 'reset', '--hard', start);
      throw new LandError('check', `${command}: ${failure}. The merge is undone.`);
    }
  }

  const merged = `Merged ${branch} into ${current} as ${git(root, 'rev-parse', '--short', 'HEAD')}, checks passed`;
  if (landingDoc) return `${merged}. NOT pushed: run the merge checks in ${landingDoc}, then push.`;
  if (!opts.push) return `${merged}. NOT pushed (--no-push).`;
  try {
    git(root, 'push', '--set-upstream', 'origin', `HEAD:refs/heads/${current}`);
  } catch (err) {
    throw new LandError('push', `${merged}, but the push failed:\n${gitOutput(err)}`);
  }
  return `${merged}, pushed.`;
}

try {
  console.log(`land-branch: ${await land(parseCliArgs(process.argv.slice(2)))}`);
} catch (err) {
  console.error(`LAND FAIL [${err.step ?? 'error'}]: ${err.message}`);
  process.exitCode = 1;
}
