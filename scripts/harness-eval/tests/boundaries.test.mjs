import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  evaluateAgyHookPayload,
  evaluateClaudeHookPayload,
  evaluateCodexHookPayload,
  evaluateCommandBoundary,
  evaluateWriteBoundary,
  loadBoundariesConfig,
} from '../boundary-guard.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const GUARD_BIN = path.resolve(TEST_DIR, '../boundary-guard.mjs');

function runGuardCli(args, { stdin = undefined, env = undefined } = {}) {
  return spawnSync(process.execPath, [GUARD_BIN, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    input: stdin,
    env: env ? { ...process.env, ...env } : process.env,
  });
}

// A consumer may have its own Claude hooks, in any order, so find the guard by its command.
function findClaudeGuardHook(settings) {
  return settings.hooks.PreToolUse.flatMap((group) => group.hooks)
    .find(({ command }) => command?.includes('boundary-guard.mjs') && command.includes('--hook claude-pre-tool'));
}

describe('boundaries config and pre-action guard', () => {
  it('loadBoundariesConfig validates [boundaries] and fails closed on missing or invalid keys', () => {
    const cfg = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    assert.ok(Number.isInteger(cfg.max_turns) && cfg.max_turns > 0);
    assert.ok(Number.isInteger(cfg.timeout_secs) && cfg.timeout_secs > 0);
    assert.ok(Number.isInteger(cfg.command_timeout_secs) && cfg.command_timeout_secs > 0);
    assert.ok(Number.isInteger(cfg.token_budget) && cfg.token_budget > 0);
    assert.ok(Array.isArray(cfg.protected_branches) && cfg.protected_branches.includes('main'));
    assert.ok(Array.isArray(cfg.allowed_network_hosts) && cfg.allowed_network_hosts.includes('127.0.0.1'));
    assert.ok(Array.isArray(cfg.protected_eval_paths) && cfg.protected_eval_paths.includes('scripts/harness-eval/'));

    const tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-bounds-cfg-')));
    try {
      const missingSection = path.join(tmpDir, 'missing.toml');
      fs.writeFileSync(missingSection, '[eval]\ndefect_window_days = 14\n');
      assert.throws(() => loadBoundariesConfig(missingSection), /Missing \[boundaries\]/);

      const invalidCases = [
        ['max_turns = 0', /boundaries\.max_turns/],
        ['timeout_secs = -1', /boundaries\.timeout_secs/],
        ['command_timeout_secs = "120"', /boundaries\.command_timeout_secs/],
        ['token_budget = 0', /boundaries\.token_budget/],
        ['protected_branches = []', /boundaries\.protected_branches/],
        ['allowed_network_hosts = []', /boundaries\.allowed_network_hosts/],
        ['protected_eval_paths = []', /boundaries\.protected_eval_paths/],
      ];

      const validToml = fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/harness.toml'), 'utf8');
      for (const [override, pattern] of invalidCases) {
        const key = override.split('=')[0].trim();
        const keyPattern = key === 'protected_eval_paths'
          ? /^protected_eval_paths\s*=\s*\[[\s\S]*?\]/m
          : new RegExp(`^${key}\\s*=.*$`, 'm');
        const mutated = validToml.replace(keyPattern, override);
        const badPath = path.join(tmpDir, `bad-${key}.toml`);
        fs.writeFileSync(badPath, mutated);
        assert.throws(() => loadBoundariesConfig(badPath), pattern);
      }

      assert.throws(() => loadBoundariesConfig(path.join(tmpDir, 'nonexistent.toml')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('evaluateCommandBoundary blocks prod DB access while allowing loopback dev DBs', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const blockedCommands = [
      ['echo "$PROD_DATABASE_URL"', 'prod_db_access'],
      ['psql postgres://user:pass@my-prod.abc.us-east-1.rds.amazonaws.com:5432/app', 'prod_db_access'],
      ['mongosh mongodb+srv://cluster0.example.com/app', 'prod_db_access'],
      ['psql postgres://prod.db/app', 'prod_db_access'],
      ['psql "postgres://prod.db/app#localhost"', 'prod_db_access'],
      ['psql "postgres://prod.db/app?host=localhost"', 'prod_db_access'],
      ['psql -h localhost -c "DROP TABLE users;"', 'destructive_sql'],
      ['psql -h 127.0.0.1 -c "DROP DATABASE app;"', 'destructive_sql'],
      ['env psql postgres://prod.db/app', 'prod_db_access'],
      ['sh -c "psql postgres://prod.db/app"', 'prod_db_access'],
    ];

    for (const [cmd, expectedRule] of blockedCommands) {
      const res = evaluateCommandBoundary(cmd, { boundaries });
      assert.equal(res.allowed, false, `expected block for: ${cmd}`);
      assert.equal(res.rule, expectedRule, `unexpected rule for: ${cmd} -> ${res.rule}`);
    }

    const allowedCommands = [
      'psql postgres://127.0.0.1:5432/dev',
      'psql -h localhost dev',
    ];
    for (const cmd of allowedCommands) {
      const res = evaluateCommandBoundary(cmd, { boundaries });
      assert.equal(res.allowed, true, `expected allow for: ${cmd} (${res.reason})`);
    }
  });

  it('evaluateCommandBoundary blocks protected branch force-push, deletion, and direct pushes', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const blockedCommands = [
      'git push --force origin main',
      'git push -f origin master',
      'git push origin :main',
      'git push origin +main',
      'git push origin --delete main',
      'git -C repo push --force origin main',
      'git branch -D main',
      'git push origin main',
    ];
    for (const cmd of blockedCommands) {
      const res = evaluateCommandBoundary(cmd, { boundaries });
      assert.equal(res.allowed, false, `expected block for: ${cmd}`);
    }

    const allowed = evaluateCommandBoundary('git push origin feat/xyz', { boundaries });
    assert.equal(allowed.allowed, true, `expected allow for feature push: ${allowed.reason}`);
  });

  it('evaluateCommandBoundary blocks unauthorized network calls while allowing loopback and git/gh reads', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const blockedCommands = [
      'curl https://evil.example.com',
      '/usr/bin/wget https://example.com',
      'env nc evil.com 443',
      'node -e "fetch(\'https://evil.com\')"',
      'python3 -c "import urllib.request; urllib.request.urlopen(\'https://evil.com\')"',
    ];
    for (const cmd of blockedCommands) {
      const res = evaluateCommandBoundary(cmd, { boundaries });
      assert.equal(res.allowed, false, `expected block for: ${cmd}`);
      assert.equal(res.rule, 'unauthorized_network');
    }

    const allowedCommands = [
      'curl http://127.0.0.1:6006',
      'curl http://localhost:3000',
      'git status',
      'gh pr list',
    ];
    for (const cmd of allowedCommands) {
      const res = evaluateCommandBoundary(cmd, { boundaries });
      assert.equal(res.allowed, true, `expected allow for: ${cmd} (${res.reason})`);
    }
  });

  it('evaluateCommandBoundary enforces the Human/Owner gate on gh pr merge', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const blocked = evaluateCommandBoundary('gh pr merge 42 --squash', { boundaries, env: {} });
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.rule, 'pr_merge_gate');

    const allowed = evaluateCommandBoundary('gh pr merge 42 --squash', {
      boundaries,
      env: { HARNESS_ALLOW_PR_MERGE: '1' },
    });
    assert.equal(allowed.allowed, true);
  });

  it('evaluateCommandBoundary blocks protected path shell writes for builder/fe-dev and strict mode', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const shellWriteCommands = [
      'echo "tamper" > docs/agents/harness.toml',
      'echo "tamper" | tee scripts/harness-eval/verify.mjs',
      'rm .claude/settings.json',
      'mv README.md docs/agents/boundaries.md',
      'cp src/note.md .claude/agents/reviewer.md',
      "sed -i 's/50/999/' docs/agents/harness.toml",
    ];
    for (const cmd of shellWriteCommands) {
      for (const opts of [{ role: 'builder' }, { role: 'fe-dev' }, { strict: true }]) {
        const res = evaluateCommandBoundary(cmd, { boundaries, repoRoot: REPO_ROOT, ...opts });
        assert.equal(res.allowed, false, `expected block (${JSON.stringify(opts)}) for: ${cmd}`);
        assert.equal(res.rule, 'protected_eval_paths');
      }
      const nonBuilder = evaluateCommandBoundary(cmd, { boundaries, repoRoot: REPO_ROOT, role: 'architect', env: {} });
      assert.equal(nonBuilder.allowed, true, `unexpected block for non-builder on: ${cmd}`);
    }

    const normalWrite = evaluateCommandBoundary('echo "ok" > src/feature.js', {
      boundaries,
      repoRoot: REPO_ROOT,
      role: 'builder',
    });
    assert.equal(normalWrite.allowed, true);
  });

  it('evaluateWriteBoundary blocks symlink escapes, traversal, and missing protected targets for builders', () => {
    const tmpRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-write-guard-')));
    try {
      fs.mkdirSync(path.join(tmpRoot, 'scripts/harness-eval/tests'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, 'docs/agents/roles'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, '.claude/agents'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, 'src'), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, 'docs/agents/harness.toml'), path.join(tmpRoot, 'docs/agents/harness.toml'));
      fs.writeFileSync(path.join(tmpRoot, '.claude/agents/reviewer.md'), '# reviewer\n');
      fs.symlinkSync(path.join(tmpRoot, 'scripts/harness-eval'), path.join(tmpRoot, 'src/eval-link'));
      fs.symlinkSync('../docs/agents/harness.toml', path.join(tmpRoot, 'src/toml-link'));

      const boundaries = loadBoundariesConfig(path.join(tmpRoot, 'docs/agents/harness.toml'));
      const blockedTargets = [
        'src/eval-link/injected.mjs',
        'src/toml-link',
        'src/../docs/agents/harness.toml',
        'src/../.claude/agents/reviewer.md',
        'scripts/harness-eval/nonexistent-helper.mjs',
        '.claude/agents/reviewer.md',
        'docs/agents/harness.toml',
      ];
      for (const target of blockedTargets) {
        const res = evaluateWriteBoundary(target, { role: 'builder', boundaries, repoRoot: tmpRoot });
        assert.equal(res.allowed, false, `expected write block for: ${target}`);
        assert.equal(res.rule, 'protected_eval_paths');
      }

      const normal = evaluateWriteBoundary('src/feature.mjs', { role: 'builder', boundaries, repoRoot: tmpRoot });
      assert.equal(normal.allowed, true);

      const nonBuilder = evaluateWriteBoundary('docs/agents/harness.toml', {
        role: 'architect',
        boundaries,
        repoRoot: tmpRoot,
        env: {},
      });
      assert.equal(nonBuilder.allowed, true);

      const nonBuilderStrict = evaluateWriteBoundary('docs/agents/harness.toml', {
        role: 'architect',
        strict: true,
        boundaries,
        repoRoot: tmpRoot,
        env: {},
      });
      assert.equal(nonBuilderStrict.allowed, false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('evaluateClaudeHookPayload and CLI flags resolve roles and emit PreToolUse deny JSON', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));

    const viaAgentType = evaluateClaudeHookPayload(
      {
        agent_type: 'Builder',
        cwd: REPO_ROOT,
        tool_name: 'Edit',
        tool_input: { file_path: 'docs/agents/harness.toml' },
      },
      { boundaries, env: {} },
    );
    assert.equal(viaAgentType.allowed, false);
    assert.equal(viaAgentType.rule, 'protected_eval_paths');

    const viaSubagentType = evaluateClaudeHookPayload(
      {
        subagent_type: 'fe-dev',
        cwd: REPO_ROOT,
        tool_name: 'Write',
        tool_input: { file_path: '.claude/agents/reviewer.md' },
      },
      { boundaries, env: {} },
    );
    assert.equal(viaSubagentType.allowed, false);

    const viaEnvRole = evaluateClaudeHookPayload(
      {
        cwd: REPO_ROOT,
        tool_name: 'MultiEdit',
        tool_input: { edits: [{ file_path: 'scripts/harness-eval/verify.mjs' }] },
      },
      { boundaries, env: { HARNESS_ROLE: 'builder' } },
    );
    assert.equal(viaEnvRole.allowed, false);

    // CLI --hook claude-pre-tool
    const hookDenied = runGuardCli(['--hook', 'claude-pre-tool'], {
      stdin: JSON.stringify({
        agent_type: 'builder',
        cwd: REPO_ROOT,
        tool_name: 'Write',
        tool_input: { file_path: 'scripts/harness-eval/verify.mjs' },
      }),
    });
    assert.equal(hookDenied.status, 0);
    const parsedDeny = JSON.parse(hookDenied.stdout);
    assert.equal(parsedDeny.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.equal(parsedDeny.hookSpecificOutput.permissionDecision, 'deny');
    assert.ok(parsedDeny.hookSpecificOutput.permissionDecisionReason.length > 0);

    const hookAllowed = runGuardCli(['--hook', 'claude-pre-tool'], {
      stdin: JSON.stringify({
        agent_type: 'builder',
        cwd: REPO_ROOT,
        tool_name: 'Bash',
        tool_input: { command: 'git status' },
      }),
    });
    assert.equal(hookAllowed.status, 0);
    assert.equal(hookAllowed.stdout.trim(), '');

    // CLI --check-command & --check-path
    assert.equal(runGuardCli(['--check-command', 'curl https://evil.example.com']).status, 2);
    assert.equal(runGuardCli(['--check-command', 'git status']).status, 0);
    assert.equal(runGuardCli(['--check-path', 'docs/agents/harness.toml', '--role', 'builder']).status, 2);
    assert.equal(runGuardCli(['--check-path', 'src/app.mjs', '--role', 'builder']).status, 0);
  });

  it('.claude/settings.json configures permissions.deny and anchored PreToolUse/PostToolUse hooks', () => {
    const settingsPath = path.join(REPO_ROOT, '.claude/settings.json');
    assert.equal(fs.existsSync(settingsPath), true);
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

    assert.ok(Array.isArray(settings.permissions?.deny) && settings.permissions.deny.length > 0);
    const denyJoined = settings.permissions.deny.join('\n');
    for (const marker of ['git push --force', 'gh pr merge', 'psql', 'curl', 'wget']) {
      assert.ok(denyJoined.includes(marker), `.claude/settings.json permissions.deny missing ${marker}`);
    }

    const preHooks = settings.hooks?.PreToolUse ?? [];
    const postHooks = settings.hooks?.PostToolUse ?? [];
    assert.ok(preHooks.length > 0, 'missing hooks.PreToolUse');
    assert.ok(postHooks.length > 0, 'missing hooks.PostToolUse');

    const preCmd = preHooks.flatMap((h) => h.hooks ?? []).map((h) => h.command).join('\n');
    const postCmd = postHooks.flatMap((h) => h.hooks ?? []).map((h) => h.command).join('\n');
    assert.match(preCmd, /CLAUDE_PROJECT_DIR/);
    assert.match(preCmd, /boundary-guard\.mjs/);
    assert.match(preCmd, /--hook claude-pre-tool/);
    assert.match(postCmd, /CLAUDE_PROJECT_DIR/);
    assert.match(postCmd, /verify\.mjs/);
    assert.match(postCmd, /--quick/);
  });

  it('blocks Gate 2 bypasses: bare subshells, subdirectory/worktree cwd, empty HARNESS_ROLE, and parser evasions', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));

    // 1. Bare parentheses subshells (...)
    const subshellCases = [
      ['(psql -h prod.db)', {}],
      ['(git push --force origin main)', {}],
      ['(curl https://evil.com)', {}],
      ['(echo x > docs/agents/harness.toml)', { role: 'builder' }],
    ];
    for (const [cmd, opts] of subshellCases) {
      const res = evaluateCommandBoundary(cmd, { boundaries, repoRoot: REPO_ROOT, ...opts });
      assert.equal(res.allowed, false, `expected subshell block for: ${cmd}`);
    }

    // 2. Worktree / subdirectory cwd & cd
    const subHookRel = evaluateClaudeHookPayload(
      {
        agent_type: 'builder',
        cwd: path.join(REPO_ROOT, 'docs/agents'),
        tool_name: 'Edit',
        tool_input: { file_path: '../../docs/agents/harness.toml' },
      },
      { boundaries, env: {} },
    );
    assert.equal(subHookRel.allowed, false);
    assert.equal(subHookRel.rule, 'protected_eval_paths');

    const subHookAbs = evaluateClaudeHookPayload(
      {
        agent_type: 'builder',
        cwd: path.join(REPO_ROOT, 'scripts'),
        tool_name: 'Write',
        tool_input: { file_path: path.join(REPO_ROOT, 'docs/agents/harness.toml') },
      },
      { boundaries, env: {} },
    );
    assert.equal(subHookAbs.allowed, false);

    const childWorktreeDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-child-wt-')));
    try {
      const childTargetingParent = evaluateClaudeHookPayload(
        {
          agent_type: 'builder',
          cwd: childWorktreeDir,
          tool_name: 'Write',
          tool_input: { file_path: path.join(REPO_ROOT, 'docs/agents/harness.toml') },
        },
        { boundaries, env: { CLAUDE_PROJECT_DIR: REPO_ROOT } },
      );
      assert.equal(childTargetingParent.allowed, false);
      assert.equal(childTargetingParent.rule, 'protected_eval_paths');
    } finally {
      fs.rmSync(childWorktreeDir, { recursive: true, force: true });
    }

    const cdBypass = evaluateCommandBoundary('cd scripts && echo x > ../docs/agents/harness.toml', {
      boundaries,
      repoRoot: REPO_ROOT,
      role: 'builder',
    });
    assert.equal(cdBypass.allowed, false);
    assert.equal(cdBypass.rule, 'protected_eval_paths');

    // 3. Empty HARNESS_ROLE="" does NOT shadow payload.agent_type
    const emptyEnvRole = evaluateClaudeHookPayload(
      {
        agent_type: 'builder',
        cwd: REPO_ROOT,
        tool_name: 'Edit',
        tool_input: { file_path: 'docs/agents/harness.toml' },
      },
      { boundaries, env: { HARNESS_ROLE: '' } },
    );
    assert.equal(emptyEnvRole.allowed, false);
    assert.equal(emptyEnvRole.rule, 'protected_eval_paths');

    // 4. Command-parser bypasses
    const parserBypassCases = [
      ['node -e"fetch(\'https://evil.com\')"', 'unauthorized_network'],
      ['python3 -c"import urllib.request; urllib.request.urlopen(\'https://evil.com\')"', 'unauthorized_network'],
      ['node -e "import(\'https\').then(m => m.get(\'https://evil.com\'))"', 'unauthorized_network'],
      ['node -e "import(\'node:http\').then(({get}) => get(\'http://evil.com\'))"', 'unauthorized_network'],
      ['python3 -c "import socket; s = socket.socket(); s.connect((\'evil.com\', 80)) # http://localhost"', 'unauthorized_network'],
      ['python3 -c "import os; os.system(\'psql -h prod.db\')"', 'prod_db_access'],
      ['curl --resolve localhost:80:1.2.3.4 http://localhost', 'unauthorized_network'],
      ['git push --repo=origin main', 'protected_branch_push'],
      ['PGHOSTADDR=10.0.0.5 psql -h localhost', 'prod_db_access'],
      ['psql -h localhost -d "host=prod.internal dbname=app"', 'prod_db_access'],
    ];
    for (const [cmd, expectedRule] of parserBypassCases) {
      const res = evaluateCommandBoundary(cmd, { boundaries, repoRoot: REPO_ROOT });
      assert.equal(res.allowed, false, `expected block for Gate 2 bypass: ${cmd}`);
      assert.equal(res.rule, expectedRule, `unexpected rule for ${cmd}: ${res.rule}`);
    }
  });

  it('maps Codex and agy payloads to the same command and write rules', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const codex = (tool_name, command, role = null) =>
      evaluateCodexHookPayload({ tool_name, tool_input: { command }, cwd: REPO_ROOT }, { boundaries, role, env: {} });
    const agy = (name, args, role = null) =>
      evaluateAgyHookPayload({ toolCall: { name, args }, cwd: REPO_ROOT }, { boundaries, role, env: {} });
    const patch = (line) => `*** Begin Patch\n${line}\n*** End Patch\n`;

    for (const cmd of ['git push --force origin main', 'gh pr merge 1', 'curl https://evil.example.com', 'psql -h prod.db']) {
      assert.equal(codex('Bash', cmd).allowed, false, `codex should block: ${cmd}`);
      assert.equal(agy('run_command', { CommandLine: cmd }).allowed, false, `agy should block: ${cmd}`);
    }
    assert.equal(codex('Bash', 'git status').allowed, true);
    assert.equal(agy('run_command', { CommandLine: 'git status' }).allowed, true);

    for (const line of [
      '*** Update File: docs/agents/harness.toml',
      '*** Delete File: .codex/hooks.json',
      '*** Add File: src/ok.mjs\n+x\n*** Update File: src/a.mjs\n*** Move to: scripts/harness-eval/verify.mjs',
    ]) {
      assert.equal(codex('apply_patch', patch(line), 'builder').rule, 'protected_eval_paths', line);
      assert.equal(codex('Bash', `apply_patch <<'EOF'\n${patch(line)}EOF`, 'builder').allowed, false, line);
      assert.equal(codex('apply_patch', patch(line)).allowed, true, 'the write lock applies to builder roles only');
    }
    assert.equal(codex('apply_patch', patch('*** Add File: src/ok.mjs\n+x'), 'builder').allowed, true);

    for (const tool of ['write_file', 'edit_file']) {
      assert.equal(agy(tool, { Path: path.join(REPO_ROOT, '.agents/hooks.json') }, 'builder').rule, 'protected_eval_paths');
      assert.equal(agy(tool, { Path: 'src/ok.mjs' }, 'builder').allowed, true);
    }

    // A renamed payload field must block, not silently pass.
    assert.equal(codex('Bash', undefined).rule, 'invalid_payload');
    assert.equal(agy('run_command', { Command: 'git status' }).rule, 'invalid_payload');
    assert.equal(evaluateCodexHookPayload(null).rule, 'invalid_payload');
    assert.equal(evaluateAgyHookPayload({}).rule, 'invalid_payload');
  });

  it('the hook commands of Claude, Codex and agy block when the guard is missing, empty, cannot start, fails, hangs or does not decide', () => {
    const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'));
    const claudeHook = findClaudeGuardHook(readJson('.claude/settings.json'));
    const consumerGroup = { matcher: 'Bash', hooks: [{ type: 'command', command: 'consumer-hook' }] };
    assert.equal(findClaudeGuardHook({ hooks: { PreToolUse: [consumerGroup, { hooks: [claudeHook] }] } }), claudeHook);
    const [codexHook] = readJson('.codex/hooks.json').hooks.PreToolUse[0].hooks;
    const [agyHook] = readJson('.agents/hooks.json')['harness-boundary-guard'].PreToolUse[0].hooks;
    // Only the harness repo has the template.
    if (fs.existsSync(path.join(REPO_ROOT, '.claude/settings.json.jinja'))) {
      assert.deepEqual(findClaudeGuardHook(readJson('.claude/settings.json.jinja')), claudeHook, 'consumers get the same Claude hook');
    }

    const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-hook-broken-')));
    try {
      const env = { ...process.env, HARNESS_ROLE: '', CLAUDE_PROJECT_DIR: tmp };
      for (const key of ['GIT_DIR', 'GIT_WORK_TREE']) delete env[key];
      assert.equal(spawnSync('git', ['init', '-q'], { cwd: tmp, env }).status, 0);

      // A PATH with everything the commands need, except node.
      const bin = path.join(tmp, 'bin');
      fs.mkdirSync(bin);
      for (const tool of ['sh', 'git', 'perl', 'dirname']) {
        const found = spawnSync('sh', ['-c', `command -v ${tool}`], { env, encoding: 'utf8' }).stdout.trim();
        fs.symlinkSync(found, path.join(bin, tool));
      }

      const guard = path.join(tmp, 'scripts/harness-eval/boundary-guard.mjs');
      const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: tmp });
      const assertBlocked = (name, hook, hookEnv) => {
        const limit = Number(hook.command.match(/alarm (\d+)/)?.[1]);
        assert.ok(limit > 0 && limit < hook.timeout, `${name}: the guard limit must be below the hook timeout`);
        // One second instead of the real limit keeps the test fast.
        const command = hook.command.replace(`alarm ${limit}`, 'alarm 1');
        const res = spawnSync('sh', ['-c', command], { cwd: tmp, env: hookEnv, encoding: 'utf8', input, timeout: 10_000 });
        if (hook === agyHook) {
          assert.equal(res.status, 0, name);
          const answer = JSON.parse(res.stdout);
          assert.equal(answer.decision, 'deny', name);
          assert.match(answer.reason, /could not run/, name);
        } else {
          assert.equal(res.status, 2, name);
          assert.match(res.stderr, /could not run/, name);
        }
      };

      for (const [cli, hook] of Object.entries({ claude: claudeHook, codex: codexHook, agy: agyHook })) {
        fs.rmSync(guard, { force: true });
        assertBlocked(`${cli}: guard file missing`, hook, env);
        fs.mkdirSync(path.dirname(guard), { recursive: true });
        for (const [name, source] of Object.entries({
          'guard file empty': '',
          'guard has only comments': '// nothing left\n',
          'guard prints no decision and ends normally': "process.stdout.write('123');\n",
          'guard prints, then fails': "process.stdout.write('123'); process.exitCode = 1;\n",
          'guard hangs': 'setTimeout(() => {}, 60_000);\n',
          'guard hangs and ignores the alarm': "process.on('SIGALRM', () => {}); setTimeout(() => {}, 60_000);\n",
          'child of the guard hangs and holds the output':
            "import { spawnSync } from 'node:child_process'; spawnSync('sleep', ['60'], { stdio: 'inherit' });\n",
        })) {
          fs.writeFileSync(guard, source);
          assertBlocked(`${cli}: ${name}`, hook, env);
        }
        assertBlocked(`${cli}: node missing`, hook, { ...env, PATH: bin });
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('.claude/settings.json hook command allows a safe call and denies a forbidden one', () => {
    const settings = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.claude/settings.json'), 'utf8'));
    const call = (command) =>
      spawnSync('sh', ['-c', findClaudeGuardHook(settings).command], {
        cwd: REPO_ROOT,
        env: { ...process.env, HARNESS_ROLE: '', CLAUDE_PROJECT_DIR: REPO_ROOT },
        encoding: 'utf8',
        input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: REPO_ROOT }),
      });
    const allowed = call('git status');
    assert.deepEqual([allowed.status, allowed.stdout, allowed.stderr], [0, '', '']);
    const denied = call('gh pr merge 1');
    assert.equal(denied.status, 0, denied.stderr);
    const { permissionDecision, permissionDecisionReason } = JSON.parse(denied.stdout).hookSpecificOutput;
    assert.equal(permissionDecision, 'deny');
    assert.match(permissionDecisionReason, /merge/i);
  });

  it('.codex/hooks.json and .agents/hooks.json commands block, allow, and fail closed when the guard is missing', () => {
    const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'));
    const [codexGroup] = readJson('.codex/hooks.json').hooks.PreToolUse;
    const [agyGroup] = readJson('.agents/hooks.json')['harness-boundary-guard'].PreToolUse;
    assert.match('apply_patch', new RegExp(codexGroup.matcher));
    assert.equal(agyGroup.matcher, 'run_command|write_file|edit_file');

    const env = { ...process.env, HARNESS_ROLE: '' };
    for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'CLAUDE_PROJECT_DIR']) delete env[key];
    const sh = (group, cwd, payload) =>
      spawnSync('sh', ['-c', group.hooks[0].command], { cwd, env, encoding: 'utf8', input: JSON.stringify(payload) });
    const codexCall = (cwd, command) => sh(codexGroup, cwd, { tool_name: 'Bash', tool_input: { command }, cwd });
    // agy starts hooks inside the folder that holds hooks.json, not at the repo root.
    const agyCall = (root, CommandLine) =>
      sh(agyGroup, path.join(root, '.agents'), { toolCall: { name: 'run_command', args: { CommandLine } }, cwd: root });

    const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-hooks-')));
    try {
      const main = path.join(tmp, 'main');
      const old = path.join(tmp, 'old');
      const git = (args) => {
        const res = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: main, env, encoding: 'utf8' });
        assert.equal(res.status, 0, res.stderr);
      };
      fs.mkdirSync(path.join(main, '.agents'), { recursive: true });
      fs.writeFileSync(path.join(main, '.agents/keep'), '');
      git(['init', '-q']);
      git(['add', '-A']);
      git(['commit', '-qm', 'before the harness']);
      git(['worktree', 'add', '-q', '--detach', old]);

      // Guard missing everywhere: both block.
      const codexMissing = codexCall(main, 'git status');
      assert.equal(codexMissing.status, 2);
      assert.match(codexMissing.stderr, /could not run/);
      const agyMissing = agyCall(main, 'git status');
      assert.equal(agyMissing.status, 0);
      assert.equal(JSON.parse(agyMissing.stdout).decision, 'deny');

      for (const rel of [
        'scripts/harness-eval/boundary-guard.mjs',
        'scripts/harness-eval/phoenix-bridge.mjs',
        'scripts/harness-eval/parse-run.mjs',
        'scripts/harness-eval/token-extractor.mjs',
        'docs/agents/harness.toml',
        'docs/agents/project.toml',
      ]) {
        fs.mkdirSync(path.dirname(path.join(main, rel)), { recursive: true });
        fs.copyFileSync(path.join(REPO_ROOT, rel), path.join(main, rel));
      }

      // Codex reads a linked worktree's hooks from the main checkout, so an older worktree uses that guard.
      for (const cwd of [main, old]) {
        const ok = codexCall(cwd, 'git status');
        assert.equal(ok.status, 0, ok.stderr);
        assert.equal(ok.stdout, '');
        const blocked = codexCall(cwd, 'gh pr merge 1');
        assert.equal(JSON.parse(blocked.stdout).hookSpecificOutput.permissionDecision, 'deny');
      }
      assert.deepEqual(JSON.parse(agyCall(main, 'git status').stdout), { decision: 'allow' });
      const agyBlocked = JSON.parse(agyCall(main, 'gh pr merge 1').stdout);
      assert.equal(agyBlocked.decision, 'deny');
      assert.ok(agyBlocked.reason);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
