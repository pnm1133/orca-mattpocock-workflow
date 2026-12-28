import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const LAND_BIN = path.resolve(TEST_DIR, '../land-branch.mjs');

const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const profile = ({ check, uiCheck = '', landing = '' }) => [
  '[repo]', 'slug = "sample"', 'base_branch = "origin/main"',
  '[commands]', `check = ${JSON.stringify(check)}`, `ui_check = ${JSON.stringify(uiCheck)}`,
  '[paths]', 'ui = ["app/"]',
  '[docs]', `landing = ${JSON.stringify(landing)}`, '',
].join('\n');

// An integration branch "feat" with a remote, and a worker branch "work" that changes one file.
function withRepo(options, run) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'land-branch-')));
  const repo = path.join(tmp, 'repo');
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
    fs.writeFileSync(path.join(repo, rel), text);
  };
  const commit = (message) => {
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', message);
  };
  const cleanUp = () => fs.rmSync(tmp, { recursive: true, force: true });
  try {
    git(tmp, 'init', '-q', '--bare', 'remote.git');
    git(tmp, 'init', '-q', '-b', 'main', 'repo');
    git(repo, 'config', 'user.email', 'test@example.com');
    git(repo, 'config', 'user.name', 'Test');
    git(repo, 'remote', 'add', 'origin', path.join(tmp, 'remote.git'));
    const harnessToml = fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/harness.toml'), 'utf8');
    write('docs/agents/harness.toml', harnessToml.replace(/^timeout_secs = \d+$/m, `timeout_secs = ${options.timeoutSecs ?? 60}`));
    write('docs/agents/project.toml', profile({ check: 'test ! -e broken', ...options }));
    write('src.txt', 'base\n');
    commit('base');
    git(repo, 'push', '-q', 'origin', 'main');
    git(repo, 'switch', '-q', '-c', 'feat');
    git(repo, 'push', '-q', 'origin', 'feat');
    git(repo, 'switch', '-q', '-c', 'work');
    for (const [rel, text] of Object.entries(options.work ?? { 'new.txt': 'work\n' })) write(rel, text);
    commit('work');
    git(repo, 'switch', '-q', 'feat');
    const state = {
      tmp, repo, write, commit,
      start: git(repo, 'rev-parse', 'HEAD'),
      head: () => git(repo, 'rev-parse', 'HEAD'),
      pushed: () => git(repo, 'ls-remote', 'origin', 'refs/heads/feat').split(/\s/)[0],
      status: () => git(repo, 'status', '--porcelain'),
      land: (...args) => spawnSync(
        process.execPath,
        [LAND_BIN, '--repo-root', repo, '--branch', 'work', '--role', 'builder', ...args],
        { cwd: repo, encoding: 'utf8', timeout: 60_000 },
      ),
    };
    const result = run(state);
    if (typeof result?.then === 'function') return result.finally(cleanUp);
    cleanUp();
    return result;
  } catch (err) {
    cleanUp();
    throw err;
  }
}

function assertNothingLanded(state, res, step) {
  assert.notEqual(res.status, 0, `expected a failure, got: ${res.stdout}`);
  assert.match(res.stderr, new RegExp(`LAND FAIL \\[${step}\\]`));
  assert.equal(state.head(), state.start, 'the integration branch must be back at its start');
  assert.equal(state.pushed(), state.start, 'nothing may be pushed');
  assert.equal(state.status(), '', 'the worktree must be clean');
}

describe('land-branch', () => {
  it('merges, checks and pushes a good branch', () => withRepo({}, (state) => {
    const res = state.land();
    assert.equal(res.status, 0, res.stderr);
    assert.notEqual(state.head(), state.start);
    assert.equal(git(state.repo, 'rev-parse', 'HEAD^2'), git(state.repo, 'rev-parse', 'work'));
    assert.equal(state.pushed(), state.head());
  }));

  it('undoes the merge and pushes nothing when the check fails', () => withRepo({ work: { broken: 'x\n' } }, (state) => {
    assertNothingLanded(state, state.land(), 'check');
  }));

  it('refuses a builder branch that touches a protected path', () => withRepo({ work: { 'docs/agents/harness.toml': '\n' } }, (state) => {
    const res = state.land();
    assertNothingLanded(state, res, 'integrity');
    assert.match(res.stderr, /docs\/agents\/harness\.toml/);
  }));

  it('checks only the changes of the branch, not newer commits of the integration branch', () => withRepo({}, (state) => {
    state.write('docs/agents/boundaries.md', 'newer policy\n');
    state.commit('docs: supervisor change');
    const res = state.land();
    assert.equal(res.status, 0, res.stderr);
    assert.equal(state.pushed(), state.head());
  }));

  it('aborts a conflicting merge', () => withRepo({ work: { 'src.txt': 'work\n' } }, (state) => {
    state.write('src.txt', 'feat\n');
    state.commit('feat change');
    git(state.repo, 'push', '-q', 'origin', 'feat');
    state.start = state.head();
    const res = state.land();
    assertNothingLanded(state, res, 'merge');
    assert.match(res.stderr, /src\.txt/);
  }));

  it('refuses an unclean worktree, a protected branch and an already merged branch', () => withRepo({}, (state) => {
    state.write('left-over.txt', 'x\n');
    const dirty = state.land();
    assert.match(dirty.stderr, /LAND FAIL \[start\].*clean/);
    assert.equal(fs.existsSync(path.join(state.repo, 'left-over.txt')), true);
    fs.rmSync(path.join(state.repo, 'left-over.txt'));

    git(state.repo, 'switch', '-q', 'main');
    assert.match(state.land().stderr, /LAND FAIL \[start\].*main/);
    git(state.repo, 'switch', '-q', 'feat');

    git(state.repo, 'merge', '-q', '--no-edit', 'work');
    assert.match(state.land().stderr, /LAND FAIL \[start\].*already/);
  }));

  it('refuses to land without commands.check', () => withRepo({ check: '' }, (state) => {
    assertNothingLanded(state, state.land(), 'start');
  }));

  it('runs commands.ui_check only for a branch that touches paths.ui', () => {
    withRepo({ uiCheck: 'false' }, (state) => {
      assert.equal(state.land().status, 0);
    });
    withRepo({ uiCheck: 'false', work: { 'app/page.txt': 'x\n' } }, (state) => {
      assertNothingLanded(state, state.land(), 'check');
    });
  });

  it('keeps the merge but does not push when docs.landing or --no-push asks for more checks', () => {
    withRepo({ landing: 'docs/landing.md' }, (state) => {
      const res = state.land();
      assert.equal(res.status, 0, res.stderr);
      assert.match(res.stdout, /NOT pushed.*docs\/landing\.md/);
      assert.notEqual(state.head(), state.start);
      assert.equal(state.pushed(), state.start);
    });
    withRepo({}, (state) => {
      const res = state.land('--no-push');
      assert.equal(res.status, 0, res.stderr);
      assert.equal(state.pushed(), state.start);
    });
  });

  it('kills a hung check with its child processes and undoes the merge', () => withRepo(
    { check: 'sleep 47 & echo $! > ../child.pid; wait', timeoutSecs: 1 },
    (state) => {
      const res = state.land();
      assertNothingLanded(state, res, 'check');
      assert.match(res.stderr, /boundaries\.timeout_secs/);
      const pid = Number(fs.readFileSync(path.join(state.tmp, 'child.pid'), 'utf8'));
      assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
    },
  ));

  it('undoes the merge when it is stopped during the check', () => withRepo(
    { check: 'echo $$ > ../check.pid; sleep 47' },
    async (state) => {
      const child = spawn(
        process.execPath,
        [LAND_BIN, '--repo-root', state.repo, '--branch', 'work', '--role', 'builder'],
        { cwd: state.repo, stdio: 'ignore' },
      );
      const exited = once(child, 'exit');
      const pidFile = path.join(state.tmp, 'check.pid');
      for (let i = 0; i < 200 && !(fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8').trim()); i += 1) await sleep(50);
      child.kill('SIGTERM');
      const [code] = await exited;
      assert.notEqual(code, 0);
      assert.equal(state.head(), state.start);
      assert.equal(state.pushed(), state.start);
      assert.throws(() => process.kill(Number(fs.readFileSync(pidFile, 'utf8')), 0), { code: 'ESRCH' });
    },
  ));
});
