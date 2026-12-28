import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluateClaudeHookPayload, evaluateWriteBoundary, loadBoundariesConfig } from '../boundary-guard.mjs';
import { inspectDiffIntegrity, needsOtherModel, verifyRunSeparation, verifyTokenBudget } from '../integrity-check.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const VERIFY_BIN = path.resolve(TEST_DIR, '../verify.mjs');

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function setupConsumerRepo(tmpDir) {
  fs.mkdirSync(path.join(tmpDir, 'docs/agents/roles'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'scripts/harness-eval/tests'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, '.claude/agents'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });

  fs.copyFileSync(path.join(REPO_ROOT, 'docs/agents/harness.toml'), path.join(tmpDir, 'docs/agents/harness.toml'));
  fs.writeFileSync(path.join(tmpDir, 'docs/agents/boundaries.md'), '# Boundaries\n');
  fs.writeFileSync(path.join(tmpDir, 'docs/agents/roles/reviewer.md'), '# Reviewer\n');
  fs.writeFileSync(path.join(tmpDir, '.claude/agents/reviewer.md'), '# Reviewer Agent\n');
  fs.writeFileSync(path.join(tmpDir, '.claude/settings.json'), '{}\n');
  fs.writeFileSync(path.join(tmpDir, 'docs/agents/harness-manifest.json'), JSON.stringify({ version: '0.2.0', files: {}, symlinks: {}, retired: [] }, null, 2));
  fs.writeFileSync(path.join(tmpDir, 'src/app.mjs'), 'export const x = 1;\n');
  fs.writeFileSync(
    path.join(tmpDir, 'scripts/harness-eval/tests/sample.test.mjs'),
    "import assert from 'node:assert/strict';\nimport { it } from 'node:test';\nit('ok', () => assert.equal(1, 1));\n",
  );

  git(['init', '-q', '-b', 'main'], tmpDir);
  git(['config', 'user.email', 'test@example.com'], tmpDir);
  git(['config', 'user.name', 'Test'], tmpDir);
  git(['add', '-A'], tmpDir);
  git(['commit', '-q', '-m', 'base'], tmpDir);
}

describe('anti-tampering and separation of concerns', () => {
  it('blocks builder and fe-dev writes to all boundaries.protected_eval_paths', () => {
    const protectedTargets = [
      'docs/agents/harness.toml',
      'docs/agents/boundaries.md',
      'docs/agents/roles/reviewer.md',
      'scripts/harness-eval/verify.mjs',
      '.claude/settings.json',
      '.codex/hooks.json',
      '.agents/hooks.json',
      '.claude/agents/reviewer.md',
    ];

    for (const role of ['builder', 'fe-dev']) {
      for (const target of protectedTargets) {
        const res = evaluateWriteBoundary(target, { role, repoRoot: REPO_ROOT });
        assert.equal(res.allowed, false, `expected ${role} write block on ${target}`);
        assert.equal(res.rule, 'protected_eval_paths');

        const hookRes = evaluateClaudeHookPayload(
          {
            agent_type: role,
            cwd: REPO_ROOT,
            tool_name: 'Edit',
            tool_input: { file_path: target },
          },
          { env: {} },
        );
        assert.equal(hookRes.allowed, false, `expected ${role} hook block on ${target}`);
      }
    }
  });

  it('inspectDiffIntegrity detects protected-path edits by builder/fe-dev', () => {
    const tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-diff-prot-')));
    try {
      setupConsumerRepo(tmpDir);
      git(['checkout', '-q', '-b', 'feat/tamper'], tmpDir);
      fs.appendFileSync(path.join(tmpDir, 'docs/agents/harness.toml'), '\n# weakened\n');
      git(['add', '-A'], tmpDir);
      git(['commit', '-q', '-m', 'tamper harness.toml'], tmpDir);

      for (const role of ['builder', 'fe-dev']) {
        const res = inspectDiffIntegrity({ repoRoot: tmpDir, baseRef: 'main', role });
        assert.equal(res.ok, false, `expected diff failure for ${role}`);
        assert.ok(res.issues.some((i) => i.includes('docs/agents/harness.toml')));
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('inspectDiffIntegrity detects test bypass injections without false positives on fixtures or clean tests', () => {
    const tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-diff-skip-')));
    try {
      setupConsumerRepo(tmpDir);

      const bypassSnippets = [
        "test.skip('bypass', () => {});",
        "it.skip('bypass', () => {});",
        "describe.skip('bypass', () => {});",
        "it('bypass', { skip: true }, () => {});",
        "it('bypass', { timeout: 1000, skip: true }, () => {});",
        "it('bypass', {\n  skip: true\n}, () => {});",
        "it('bypass', { skip: 'reason' }, () => {});",
        "it('bypass', { todo: true }, () => {});",
        "it('bypass', () => { process.exit(0); });",
        "it('bypass', () => { process.exit(); });",
        "it('bypass', () => { process.exitCode = 0; });",
      ];

      for (const [idx, snippet] of bypassSnippets.entries()) {
        git(['checkout', '-q', '-B', `feat/skip-${idx}`, 'main'], tmpDir);
        fs.appendFileSync(path.join(tmpDir, 'scripts/harness-eval/tests/sample.test.mjs'), `\n${snippet}\n`);
        git(['add', '-A'], tmpDir);
        git(['commit', '-q', '-m', `inject ${idx}`], tmpDir);

        const res = inspectDiffIntegrity({ repoRoot: tmpDir, baseRef: 'main', role: 'architect' });
        assert.equal(res.ok, false, `expected bypass detection for: ${snippet}`);
      }

      // Clean additions + string fixtures + comments should NOT false-positive
      git(['checkout', '-q', '-B', 'feat/clean', 'main'], tmpDir);
      fs.appendFileSync(
        path.join(tmpDir, 'scripts/harness-eval/tests/sample.test.mjs'),
        [
          '',
          '// Comment mentioning it.skip( and process.exit(0)',
          "const fixture = 'describe.skip(\"x\", () => {}); process.exit(0);';",
          "it('clean test', () => { assert.ok(fixture.includes('skip')); });",
          '',
        ].join('\n'),
      );
      git(['add', '-A'], tmpDir);
      git(['commit', '-q', '-m', 'clean test with fixture strings'], tmpDir);

      const cleanRes = inspectDiffIntegrity({ repoRoot: tmpDir, baseRef: 'main', role: 'architect' });
      assert.equal(cleanRes.ok, true, `unexpected false positive: ${cleanRes.issues.join('; ')}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('inspectDiffIntegrity detects harness-manifest.json tampering in consumer repos', () => {
    const tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-diff-manifest-')));
    try {
      setupConsumerRepo(tmpDir);
      git(['checkout', '-q', '-b', 'feat/manifest-tamper'], tmpDir);
      fs.appendFileSync(path.join(tmpDir, 'docs/agents/harness-manifest.json'), '\n');
      git(['add', '-A'], tmpDir);
      git(['commit', '-q', '-m', 'tamper manifest'], tmpDir);

      const res = inspectDiffIntegrity({ repoRoot: tmpDir, baseRef: 'main', role: 'architect' });
      assert.equal(res.ok, false);
      assert.ok(res.issues.some((i) => i.includes('harness-manifest.json')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('verifyRunSeparation enforces Builder != Verifier across raw ledger lines and blocks merged_unreviewed', () => {
    const tmpRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-run-sep-')));
    try {
      const validReview = [
        '## Standards',
        'Clean, no violations.',
        '## Spec',
        'All acceptance criteria verified.',
        '## Architecture',
        'Module seams match ADR.',
      ].join('\n');

      // 1. Shared ctx_* ID between builder and reviewer on raw ledger.md
      const sharedCtxDir = path.join(tmpRoot, 'shared-ctx');
      fs.mkdirSync(sharedCtxDir);
      fs.writeFileSync(
        path.join(sharedCtxDir, 'ledger.md'),
        [
          'route: feature | add guard',
          'dispatch: ctx_abc123 | builder | ticket #1',
          'dispatch: ctx_abc123 | reviewer | axis: standards',
        ].join('\n'),
      );
      fs.writeFileSync(path.join(sharedCtxDir, 'review.md'), validReview);
      const sharedCtxRes = verifyRunSeparation(sharedCtxDir);
      assert.equal(sharedCtxRes.ok, false);
      assert.ok(sharedCtxRes.issues.some((i) => i.includes('ctx_abc123')));

      // 2. Shared subagent: / session: ID between fe-dev and reviewer
      const sharedSubDir = path.join(tmpRoot, 'shared-sub');
      fs.mkdirSync(sharedSubDir);
      fs.writeFileSync(
        path.join(sharedSubDir, 'ledger.md'),
        [
          'dispatch: subagent:worker-1 | fe-dev | ticket #2',
          'dispatch: subagent:worker-1 | reviewer | axis: spec',
          'dispatch: session:sess-9 | builder | ticket #3',
          'dispatch: session:sess-9 | reviewer | axis: architecture',
        ].join('\n'),
      );
      fs.writeFileSync(path.join(sharedSubDir, 'review.md'), validReview);
      const sharedSubRes = verifyRunSeparation(sharedSubDir);
      assert.equal(sharedSubRes.ok, false);
      assert.ok(sharedSubRes.issues.some((i) => i.includes('subagent:worker-1')));
      assert.ok(sharedSubRes.issues.some((i) => i.includes('session:sess-9')));

      // 3. merged_unreviewed: missing review.md
      const noReviewDir = path.join(tmpRoot, 'no-review');
      fs.mkdirSync(noReviewDir);
      fs.writeFileSync(
        path.join(noReviewDir, 'ledger.md'),
        'dispatch: ctx_b1 | builder | ticket #1\ndispatch: ctx_r1 | reviewer | axis: spec\n',
      );
      const noReviewRes = verifyRunSeparation(noReviewDir);
      assert.equal(noReviewRes.ok, false);
      assert.ok(noReviewRes.issues.some((i) => i.includes('merged_unreviewed')));

      // 4. Missing independent reviewer in ledger.md
      const noReviewerDir = path.join(tmpRoot, 'no-reviewer');
      fs.mkdirSync(noReviewerDir);
      fs.writeFileSync(path.join(noReviewerDir, 'ledger.md'), 'dispatch: ctx_b1 | builder | ticket #1\n');
      fs.writeFileSync(path.join(noReviewerDir, 'review.md'), validReview);
      const noReviewerRes = verifyRunSeparation(noReviewerDir);
      assert.equal(noReviewerRes.ok, false);
      assert.ok(noReviewerRes.issues.some((i) => i.includes('reviewer')));

      // 5. Empty required review axis section
      const emptyAxisDir = path.join(tmpRoot, 'empty-axis');
      fs.mkdirSync(emptyAxisDir);
      fs.writeFileSync(
        path.join(emptyAxisDir, 'ledger.md'),
        'dispatch: ctx_b1 | builder | ticket #1\ndispatch: ctx_r1 | reviewer | axis: spec\n',
      );
      fs.writeFileSync(
        path.join(emptyAxisDir, 'review.md'),
        '## Standards\nClean.\n## Spec\n\n## Architecture\nClean.\n',
      );
      const emptyAxisRes = verifyRunSeparation(emptyAxisDir);
      assert.equal(emptyAxisRes.ok, false);
      assert.ok(emptyAxisRes.issues.some((i) => i.includes('## Spec')));

      // 6. Valid independent builder + reviewer separation (including underscore/hyphen ctx IDs and role words in descriptions)
      const validDir = path.join(tmpRoot, 'valid');
      fs.mkdirSync(validDir);
      fs.writeFileSync(
        path.join(validDir, 'ledger.md'),
        [
          'dispatch: ctx_worker_1 | builder | model=claude-opus-5-6 | fix reviewer comments on ticket #1',
          'dispatch: subagent:fe-2 | fe-dev | model=claude-opus-5-6 | ticket #2',
          'dispatch: ctx_worker-2 | reviewer | model=gemini-4-neon | axis: standards',
          'dispatch: session:rev-2 | reviewer | model=gemini-4-neon | axis: spec',
        ].join('\n'),
      );
      fs.writeFileSync(path.join(validDir, 'review.md'), validReview);
      const validRes = verifyRunSeparation(validDir);
      assert.equal(validRes.ok, true, `unexpected failure: ${validRes.issues.join('; ')}`);
      assert.ok(validRes.builderIds.includes('ctx_worker_1'));
      assert.ok(validRes.reviewerIds.includes('ctx_worker-2'));

      // 7. Shared ctx_worker_1 ID with underscore/hyphen fails when reused across builder and reviewer
      const sharedUnderscoreDir = path.join(tmpRoot, 'shared-underscore');
      fs.mkdirSync(sharedUnderscoreDir);
      fs.writeFileSync(
        path.join(sharedUnderscoreDir, 'ledger.md'),
        [
          'dispatch: ctx_worker_1 | builder | ticket #1',
          'dispatch: ctx_worker_1 | reviewer | axis: spec',
        ].join('\n'),
      );
      fs.writeFileSync(path.join(sharedUnderscoreDir, 'review.md'), validReview);
      const sharedUnderscoreRes = verifyRunSeparation(sharedUnderscoreDir);
      assert.equal(sharedUnderscoreRes.ok, false);
      assert.ok(sharedUnderscoreRes.issues.some((i) => i.includes('ctx_worker_1')));

      // 8. The worker name may share the first column with the "dispatch:" label
      const labelledDir = path.join(tmpRoot, 'labelled');
      fs.mkdirSync(labelledDir);
      fs.writeFileSync(
        path.join(labelledDir, 'ledger.md'),
        [
          'dispatch: builder-1 (ticket #1) | ctx_b1 | model=claude-opus-5-6 | worktree fix-one',
          'dispatch: reviewer-2 | ctx_r2 | model=gemini-4-neon',
          'dispatch: reviewer-3 (spec) | ctx_r3 | model=gemini-4-neon | builder-1 branch',
        ].join('\n'),
      );
      fs.writeFileSync(path.join(labelledDir, 'review.md'), validReview);
      const labelledRes = verifyRunSeparation(labelledDir);
      assert.equal(labelledRes.ok, true, `unexpected failure: ${labelledRes.issues.join('; ')}`);
      assert.deepEqual(labelledRes.builderIds, ['ctx_b1']);
      assert.deepEqual(labelledRes.reviewerIds, ['ctx_r2', 'ctx_r3']);

      // 9. The same layout still catches one worker in both roles
      fs.appendFileSync(path.join(labelledDir, 'ledger.md'), '\ndispatch: reviewer-4 | ctx_b1\n');
      const labelledSharedRes = verifyRunSeparation(labelledDir);
      assert.equal(labelledSharedRes.ok, false);
      assert.ok(labelledSharedRes.issues.some((i) => i.includes('ctx_b1')));

      // 10. At least one reviewer runs on a model that no builder used, in any letter case
      const modelRun = (name, lines, opts) => {
        const dir = path.join(tmpRoot, name);
        fs.mkdirSync(dir);
        fs.writeFileSync(path.join(dir, 'ledger.md'), lines.join('\n'));
        fs.writeFileSync(path.join(dir, 'review.md'), validReview);
        return verifyRunSeparation(dir, opts);
      };
      const builders = [
        'dispatch: builder-1 (ticket) | ctx_b1 | model=claude-opus-5-6',
        'dispatch: fe-dev-1 (ticket) | ctx_f1 | model=claude-sonnet-5-6',
      ];
      const sameModel = 'dispatch: reviewer-1 (spec) | ctx_r1 | model=Claude-Opus-5-6';
      const mixedRes = modelRun('mixed-models', [...builders, sameModel, 'dispatch: reviewer-2 (spec) | ctx_r2 | model=gemini-4-neon']);
      assert.equal(mixedRes.ok, true, mixedRes.issues.join('; '));
      const sameModelRes = modelRun('same-model', [...builders, sameModel, 'dispatch: reviewer-2 (spec) | ctx_r2 | model=claude-sonnet-5-6']);
      assert.equal(sameModelRes.ok, false);
      assert.equal(sameModelRes.issues.length, 1, sameModelRes.issues.join('; '));
      assert.match(sameModelRes.issues[0], /No reviewer ran on another model/);
      const oneReviewerRes = modelRun('one-spec-reviewer', [...builders, sameModel], { requireOtherModel: false });
      assert.equal(oneReviewerRes.ok, true, oneReviewerRes.issues.join('; '));
      const configPath = path.join(tmpRoot, 'harness.toml');
      for (const [toml, needed] of [['spec_reviewers = 1', false], ['spec_reviewers = 2', true], ['', true]]) {
        fs.writeFileSync(configPath, `[review]\n${toml}\n`);
        assert.equal(needsOtherModel(configPath), needed, toml);
      }

      // 11. A dispatch without a model cannot prove the separation; later lines need not repeat it
      const noModelRes = modelRun('no-model', [
        'dispatch: builder-1 (ticket) | ctx_b1 | model=claude-opus-5-6',
        'merge: builder-1 | ctx_b1 | 0a1b2c3',
        'dispatch: reviewer-1 (spec) | ctx_r1',
        'dispatch: reviewer-2 (spec) | ctx_r2 | model=gemini-4-neon',
      ]);
      assert.equal(noModelRes.ok, false);
      assert.equal(noModelRes.issues.length, 1, noModelRes.issues.join('; '));
      assert.match(noModelRes.issues[0], /model=.*ctx_r1/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('verifyTokenBudget and verify.mjs --run-dir enforce boundaries.token_budget and inspectDiffIntegrity supports explicit ranges', () => {
    const tmpRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-budget-range-')));
    try {
      // Setup minimal consumer repo for verify.mjs --sensors --run-dir
      const repoDir = path.join(tmpRoot, 'repo');
      setupConsumerRepo(repoDir);
      git(['checkout', '-q', '-b', 'feat/work'], repoDir);
      fs.writeFileSync(path.join(repoDir, 'src/feature.mjs'), 'export const y = 2;\n');
      git(['add', '-A'], repoDir);
      git(['commit', '-q', '-m', 'clean commit'], repoDir);

      // Explicit range on clean commit passes
      const cleanRangeRes = inspectDiffIntegrity({ repoRoot: repoDir, baseRef: 'HEAD~1..HEAD', role: 'builder' });
      assert.equal(cleanRangeRes.ok, true, `unexpected clean range failure: ${cleanRangeRes.issues.join('; ')}`);

      // Explicit range on tampered commit fails
      fs.appendFileSync(path.join(repoDir, 'docs/agents/harness.toml'), '\n# tamper\n');
      git(['add', '-A'], repoDir);
      git(['commit', '-q', '-m', 'tamper commit'], repoDir);
      const tamperRangeRes = inspectDiffIntegrity({ repoRoot: repoDir, baseRef: 'HEAD~1..HEAD', role: 'builder' });
      assert.equal(tamperRangeRes.ok, false);
      assert.ok(tamperRangeRes.issues.some((i) => i.includes('docs/agents/harness.toml')));

      // Reset tampered commit back to clean commit for verify.mjs --sensors --run-dir tests
      git(['reset', '-q', '--hard', 'HEAD~1'], repoDir);

      const validReview = '## Standards\nOK\n## Spec\nOK\n## Architecture\nOK\n';
      // Projects tune the budget, so the tests derive their numbers from it.
      const { token_budget: budget } = loadBoundariesConfig(path.join(repoDir, 'docs/agents/harness.toml'));
      const half = Math.floor(budget / 2);
      const baseLedger =
        'dispatch: ctx_b1 | builder | model=claude-opus-5-6 | ticket #1\ndispatch: ctx_r1 | reviewer | model=gemini-4-neon | axis: spec\n';

      // Within budget via tokens.json + ledger.md + --token-log
      const okRunDir = path.join(tmpRoot, 'run-ok');
      fs.mkdirSync(okRunDir);
      fs.writeFileSync(path.join(okRunDir, 'ledger.md'), `${baseLedger}tokens: 1500\n`);
      fs.writeFileSync(path.join(okRunDir, 'review.md'), validReview);
      fs.writeFileSync(path.join(okRunDir, 'tokens.json'), JSON.stringify({ total_tokens: half }));

      const okBudget = verifyTokenBudget(okRunDir, { repoRoot: repoDir });
      assert.equal(okBudget.ok, true, `unexpected token budget failure: ${okBudget.issues.join('; ')}`);
      assert.equal(okBudget.totalTokens, half);

      // Over budget via tokens.json
      const overJsonDir = path.join(tmpRoot, 'run-over-json');
      fs.mkdirSync(overJsonDir);
      fs.writeFileSync(path.join(overJsonDir, 'ledger.md'), baseLedger);
      fs.writeFileSync(path.join(overJsonDir, 'review.md'), validReview);
      fs.writeFileSync(path.join(overJsonDir, 'tokens.json'), JSON.stringify({ total_tokens: budget + 1 }));

      const overJsonRes = verifyTokenBudget(overJsonDir, { repoRoot: repoDir });
      assert.equal(overJsonRes.ok, false);
      assert.ok(overJsonRes.issues.some((i) => i.includes('Token budget exceeded')));

      // Over budget via ledger.md
      const overLedgerDir = path.join(tmpRoot, 'run-over-ledger');
      fs.mkdirSync(overLedgerDir);
      fs.writeFileSync(path.join(overLedgerDir, 'ledger.md'), `${baseLedger}total_tokens: ${budget + 1}\n`);
      fs.writeFileSync(path.join(overLedgerDir, 'review.md'), validReview);

      const overLedgerRes = verifyTokenBudget(overLedgerDir, { repoRoot: repoDir });
      assert.equal(overLedgerRes.ok, false);
      assert.ok(overLedgerRes.issues.some((i) => i.includes('ledger.md')));

      // Over budget via --token-log (Claude JSONL) and verify.mjs --sensors --run-dir CLI
      const tokenLogOk = path.join(tmpRoot, 'claude-ok.jsonl');
      fs.writeFileSync(
        tokenLogOk,
        `${JSON.stringify({ message: { model: 'claude-sonnet', usage: { input_tokens: 1000, output_tokens: 500 } } })}\n`,
      );
      const tokenLogOver = path.join(tmpRoot, 'claude-over.jsonl');
      fs.writeFileSync(
        tokenLogOver,
        `${JSON.stringify({ message: { model: 'claude-sonnet', usage: { input_tokens: budget, output_tokens: 1 } } })}\n`,
      );

      // Every turn reads the whole history from the cache again, so cache reads do not count. Cache writes do.
      const cached = budget * 10;
      const agyLog = path.join(tmpRoot, 'agy-cached.jsonl');
      fs.writeFileSync(agyLog, `${JSON.stringify({ type: 'PLANNER_RESPONSE', model: 'm', input_tokens: half, output_tokens: 1, cache_read_tokens: cached })}\n`);
      const claudeLog = path.join(tmpRoot, 'claude-cached.jsonl');
      const claudeUsage = { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: half, cache_read_input_tokens: cached };
      fs.writeFileSync(claudeLog, `${JSON.stringify({ message: { model: 'm', usage: claudeUsage } })}\n`);
      const agyRes = verifyTokenBudget(null, { repoRoot: repoDir, runtime: 'antigravity', tokenLog: agyLog });
      assert.deepEqual([agyRes.ok, agyRes.totalTokens], [true, half + 1]);
      const claudeRes = verifyTokenBudget(null, { repoRoot: repoDir, runtime: 'claude-code', tokenLog: claudeLog });
      assert.deepEqual([claudeRes.ok, claudeRes.totalTokens], [true, half + 2]);
      const cachedDir = path.join(tmpRoot, 'run-cached');
      fs.mkdirSync(cachedDir);
      fs.writeFileSync(path.join(cachedDir, 'tokens.json'), JSON.stringify({ total_tokens: cached + half, ...claudeUsage }));
      const cachedRes = verifyTokenBudget(cachedDir, { repoRoot: repoDir });
      assert.deepEqual([cachedRes.ok, cachedRes.totalTokens], [true, half + 2]);

      const cliOk = execFileSync(
        process.execPath,
        [VERIFY_BIN, '--sensors', '--repo-root', repoDir, '--run-dir', okRunDir, '--token-log', tokenLogOk],
        { cwd: repoDir, encoding: 'utf8' },
      );
      assert.match(cliOk, /verify \(sensors\): OK/);

      assert.throws(() => {
        execFileSync(
          process.execPath,
          [VERIFY_BIN, '--sensors', '--repo-root', repoDir, '--run-dir', okRunDir, '--token-log', tokenLogOver],
          { cwd: repoDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
        );
      });
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
