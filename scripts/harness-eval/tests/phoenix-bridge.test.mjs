import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  assertSafePayload,
  buildPhoenixPayloads,
  loadEvalConfig,
  resolveEvalDefaults,
} from '../phoenix-bridge.mjs';
import { parseRunDirectory } from '../parse-run.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const BRIDGE_BIN = path.resolve(TEST_DIR, '../phoenix-bridge.mjs');
const HEX32 = /^[0-9a-f]{32}$/;
const HEX16 = /^[0-9a-f]{16}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const VALID_SPAN_KINDS = new Set(['AGENT', 'TOOL', 'LLM', 'CHAIN', 'RETRIEVER', 'EMBEDDING', 'RERANKER', 'GUARDRAIL', 'EVALUATOR', 'UNKNOWN']);
const VALID_STATUS_CODES = new Set(['OK', 'ERROR', 'UNSET']);
const VALID_ANNOTATOR_KINDS = new Set(['CODE', 'HUMAN', 'LLM', 'DECISION', 'AGENT']);
const CLI_TIMEOUT_MS = 15_000;

function makeTempDir(prefix = 'phoenix-bridge-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeSampleRun(baseDir, slug = 'sample-run', { reviewContent = null, ledgerContent = null } = {}) {
  const runDir = path.join(baseDir, slug);
  fs.mkdirSync(runDir, { recursive: true });
  fs.writeFileSync(path.join(runDir, 'brief.md'), '# Brief\n- Route: small\n');
  fs.writeFileSync(
    path.join(runDir, 'ledger.md'),
    ledgerContent ?? [
      'route: small',
      'ctx_abc123 | builder | worker_done succeeded',
      'merge abc1234',
      'ASSUMPTION: kept default timeout',
    ].join('\n'),
  );
  if (reviewContent !== false) {
    fs.writeFileSync(
      path.join(runDir, 'review.md'),
      reviewContent ?? ['## Standards', 'No must-fix items.', '## Spec', 'Clean.', '## Fix Delta', 'Resolved cleanly.'].join('\n'),
    );
  }
  return runDir;
}

function assertValidPhoenixSpansPayload(payload) {
  assert.ok(Array.isArray(payload.data) && payload.data.length >= 1);
  for (const span of payload.data) {
    assert.equal(typeof span.name, 'string');
    assert.match(span.context.trace_id, HEX32);
    assert.match(span.context.span_id, HEX16);
    assert.ok(VALID_SPAN_KINDS.has(span.span_kind), `invalid span_kind: ${span.span_kind}`);
    if (span.parent_id !== null) assert.match(span.parent_id, HEX16);
    assert.match(span.start_time, ISO_UTC);
    assert.match(span.end_time, ISO_UTC);
    assert.ok(VALID_STATUS_CODES.has(span.status_code), `invalid status_code: ${span.status_code}`);
    assert.equal(typeof span.status_message, 'string');
    assert.ok(span.attributes && typeof span.attributes === 'object' && !Array.isArray(span.attributes));
    assert.ok(Array.isArray(span.events));
  }
}

function assertValidAnnotationsPayload(payload) {
  assert.ok(Array.isArray(payload.data) && payload.data.length >= 1);
  for (const item of payload.data) {
    assert.match(item.span_id, HEX16);
    assert.equal(typeof item.name, 'string');
    assert.ok(VALID_ANNOTATOR_KINDS.has(item.annotator_kind));
    assert.ok(item.result && typeof item.result === 'object');
    for (const key of Object.keys(item.result)) {
      assert.ok(['label', 'score', 'explanation'].includes(key));
    }
  }
}

async function startMockPhoenix(handler) {
  const received = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        // leave null
      }
      const entry = { method: req.method, url: req.url, headers: req.headers, body: json };
      received.push(entry);
      const reply = handler ? handler(entry) : { status: 202, body: { total_received: 1, total_queued: 1 } };
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.body ?? {}));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    endpoint: `http://127.0.0.1:${port}`,
    received,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function runCli(args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BRIDGE_BIN, ...args], {
      cwd: REPO_ROOT,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`phoenix-bridge timed out: ${args.join(' ')}`));
    }, CLI_TIMEOUT_MS);
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
  });
}

describe('phoenix-bridge REST spans & annotations contract', () => {
  it('posts Phoenix REST JSON spans (HTTP 202) and CODE annotations', async () => {
    const tmp = makeTempDir();
    const runDir = writeSampleRun(tmp, 'demo-run');
    const mock = await startMockPhoenix((req) => (
      req.url.endsWith('/spans')
        ? { status: 202, body: { total_received: req.body.data.length, total_queued: req.body.data.length } }
        : { status: 200, body: { data: [] } }
    ));
    try {
      const res = await runCli(['record', '--run-dir', runDir, '--endpoint', mock.endpoint, '--project', 'test-proj']);
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const out = JSON.parse(res.stdout);
      assert.equal(out.ok, true);
      assert.match(out.trace_id, HEX32);
      assert.match(out.span_id, HEX16);

      const spansReq = mock.received.find((r) => r.url === '/v1/projects/test-proj/spans');
      const annReq = mock.received.find((r) => r.url === '/v1/span_annotations');
      assert.ok(spansReq, 'expected POST /v1/projects/test-proj/spans');
      assert.ok(annReq, 'expected POST /v1/span_annotations');
      assert.equal(mock.received.some((r) => r.url === '/v1/traces'), false);
      assert.equal(spansReq.headers['content-type'], 'application/json');
      assertValidPhoenixSpansPayload(spansReq.body);
      assertValidAnnotationsPayload(annReq.body);

      const [rootSpan, dispatchSpan] = spansReq.body.data;
      assert.equal(rootSpan.context.span_id, out.span_id);
      assert.equal(rootSpan.span_kind, 'AGENT');
      assert.equal(rootSpan.parent_id, null);
      assert.equal(rootSpan.attributes['harness.review.must_fix_count'], 0);
      assert.equal(rootSpan.attributes['harness.review.fix_delta_verdict'], 'clean');
      assert.equal(dispatchSpan.span_kind, 'TOOL');
      assert.equal(dispatchSpan.parent_id, rootSpan.context.span_id);

      const annNames = annReq.body.data.map((d) => d.name);
      for (const name of ['first_pass_clean', 'must_fix_count', 'retries_total', 'fix_passes', 'fix_delta_verdict']) {
        assert.ok(annNames.includes(name), `missing code annotation ${name}`);
      }
      assert.ok(annReq.body.data.every((d) => d.annotator_kind === 'CODE'));
    } finally {
      await mock.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('produces deterministic trace_id and span_id on --dry-run', async () => {
    const tmp = makeTempDir();
    const runDir = writeSampleRun(tmp, 'det-run');
    try {
      const res1 = await runCli(['record', '--run-dir', runDir, '--dry-run']);
      const res2 = await runCli(['record', '--run-dir', runDir, '--dry-run']);
      assert.equal(res1.status, 0);
      assert.equal(res2.status, 0);
      const out1 = JSON.parse(res1.stdout);
      const out2 = JSON.parse(res2.stdout);
      assert.equal(out1.trace_id, out2.trace_id);
      assert.equal(out1.span_id, out2.span_id);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('forwards antigravity tokens with cache_read in total, cache_write omitted, and no prompt leak', async () => {
    const tmp = makeTempDir();
    const fakeHome = path.join(tmp, 'home');
    const sessionId = 'agy-conv-1';
    const transcriptDir = path.join(fakeHome, '.gemini', 'antigravity-cli', 'brain', sessionId, '.system_generated', 'logs');
    fs.mkdirSync(transcriptDir, { recursive: true });
    fs.writeFileSync(
      path.join(transcriptDir, 'transcript.jsonl'),
      JSON.stringify({
        type: 'PLANNER_RESPONSE',
        model: 'gemini-2.5-pro',
        input_tokens: 100,
        output_tokens: 40,
        cache_read_tokens: 50,
        prompt: 'TOP_SECRET_PROMPT_DO_NOT_LEAK',
      }) + '\n',
    );
    const runDir = writeSampleRun(tmp, 'agy-run');
    const mock = await startMockPhoenix();
    try {
      const res = await runCli(
        ['record', '--run-dir', runDir, '--runtime', 'antigravity', '--session-id', sessionId, '--endpoint', mock.endpoint],
        { HOME: fakeHome },
      );
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const spansReq = mock.received.find((r) => r.url.endsWith('/spans'));
      assertValidPhoenixSpansPayload(spansReq.body);
      assert.ok(!JSON.stringify(spansReq.body).includes('TOP_SECRET_PROMPT_DO_NOT_LEAK'));
      const llmSpan = spansReq.body.data.find((s) => s.name.startsWith('harness.llm.'));
      assert.ok(llmSpan, 'expected LLM child span');
      assert.equal(llmSpan.span_kind, 'LLM');
      assert.equal(llmSpan.attributes['llm.token_count.prompt'], 100);
      assert.equal(llmSpan.attributes['llm.token_count.completion'], 40);
      assert.equal(llmSpan.attributes['llm.token_count.prompt_details.cache_read'], 50);
      assert.equal(llmSpan.attributes['llm.token_count.total'], 190);
      assert.equal('llm.token_count.prompt_details.cache_write' in llmSpan.attributes, false);
    } finally {
      await mock.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('forwards claude-code tokens with cache_read and cache_write in total and no prompt leak', async () => {
    const tmp = makeTempDir();
    const fakeHome = path.join(tmp, 'home');
    const sessionId = 'cc-sess-1';
    const projDir = path.join(fakeHome, '.claude', 'projects', 'demo');
    fs.mkdirSync(projDir, { recursive: true });
    fs.writeFileSync(
      path.join(projDir, `${sessionId}.jsonl`),
      JSON.stringify({
        message: {
          id: 'msg_1',
          model: 'claude-sonnet-4',
          content: 'PRIVATE_TRANSCRIPT_TEXT',
          usage: {
            input_tokens: 200,
            output_tokens: 50,
            cache_read_input_tokens: 80,
            cache_creation_input_tokens: 25,
          },
          diagnostics: { cache_miss_reason: { cache_missed_input_tokens: 10 } },
        },
      }) + '\n',
    );
    const runDir = writeSampleRun(tmp, 'cc-run');
    const mock = await startMockPhoenix();
    try {
      const res = await runCli(
        ['record', '--run-dir', runDir, '--runtime', 'claude-code', '--session-id', sessionId, '--endpoint', mock.endpoint],
        { HOME: fakeHome },
      );
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const spansReq = mock.received.find((r) => r.url.endsWith('/spans'));
      assertValidPhoenixSpansPayload(spansReq.body);
      assert.ok(!JSON.stringify(spansReq.body).includes('PRIVATE_TRANSCRIPT_TEXT'));
      const llmSpan = spansReq.body.data.find((s) => s.name.startsWith('harness.llm.'));
      assert.equal(llmSpan.attributes['llm.token_count.prompt_details.cache_write'], 25);
      assert.equal(llmSpan.attributes['llm.token_count.total'], 355);
      assert.equal(llmSpan.attributes['harness.token.cache_missed_input'], 10);
    } finally {
      await mock.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('rejects missing or non-directory --run-dir fail-closed', async () => {
    const tmp = makeTempDir();
    const missing = path.join(tmp, 'does-not-exist');
    const filePath = path.join(tmp, 'not-a-dir.txt');
    fs.writeFileSync(filePath, 'hi');
    try {
      assert.throws(() => parseRunDirectory(missing));
      assert.throws(() => parseRunDirectory(filePath));
      const res = await runCli(['record', '--run-dir', missing, '--dry-run']);
      assert.notEqual(res.status, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('does not count negated must-fix/should-fix or negated fix-delta phrases', () => {
    const tmp = makeTempDir();
    try {
      const cleanDir = writeSampleRun(tmp, 'negated-run', {
        reviewContent: [
          '## Standards',
          'No must-fix items. 0 must-fix blockers. zero must-fix found. must-fix: none.',
          'No should-fix items. should-fix: 0.',
          '## Spec',
          'Clean.',
          '## Fix Delta',
          'No regression, no new issues, zero regressions, 0 unresolved. Resolved cleanly.',
        ].join('\n'),
      });
      const cleanParsed = parseRunDirectory(cleanDir);
      assert.equal(cleanParsed.review.mustFixCount, 0);
      assert.equal(cleanParsed.review.shouldFixCount, 0);
      assert.equal(cleanParsed.review.fixDeltaVerdict, 'clean');

      const issueDir = writeSampleRun(tmp, 'issue-run', {
        reviewContent: [
          '## Standards',
          '- **must-fix**: null check missing in parser',
          '- **should-fix**: extract helper',
          '## Fix Delta',
          'Introduced a regression in auth handler.',
        ].join('\n'),
      });
      const issueParsed = parseRunDirectory(issueDir);
      assert.equal(issueParsed.review.mustFixCount, 1);
      assert.equal(issueParsed.review.shouldFixCount, 1);
      assert.equal(issueParsed.review.fixDeltaVerdict, 'issues_found');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('marks merged runs without review.md as merged_unreviewed without first_pass_clean annotation', () => {
    const { evalConfig, configHash } = loadEvalConfig();
    const tmp = makeTempDir();
    try {
      const runDir = writeSampleRun(tmp, 'unreviewed-run', { reviewContent: false });
      const built = buildPhoenixPayloads({
        parsed: parseRunDirectory(runDir),
        evalConfig,
        configHash,
        harnessCommit: 'deadbeef',
        churn: { added: 10, deleted: 5 },
        prInfo: null,
        tokenResult: null,
      });
      assert.equal(built.initialOutcome, 'merged_unreviewed');
      assert.equal(built.spansPayload.data[0].status_code, 'UNSET');
      assert.equal(built.annotationsPayload.data.some((a) => a.name === 'first_pass_clean'), false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('enforces segmented privacy filter for dotted keys and secrets while allowing numeric allowlist', () => {
    for (const bad of [
      { prompt: 'hello' },
      { transcript: 'chat log' },
      { diff: '+ secret' },
      { content: 'raw body' },
      { 'llm.prompt': 'user message' },
      { 'gen_ai.transcript': 'conversation' },
      { 'input.content': 'raw text' },
      { 'harness.diff': '+ secret' },
      { 'llm.token_count.prompt': 'not-a-number' },
      { 'harness.diff.lines_added': '+10' },
      { attributes: [{ key: 'llm.prompt', value: { stringValue: 'leak' } }] },
      { note: 'sk-1234567890abcdef' },
      { note: 'ghp_1234567890abcdefghij' },
      { note: 'AKIAIOSFODNN7EXAMPLE' },
    ]) {
      assert.throws(() => assertSafePayload(bad), `expected rejection for ${JSON.stringify(bad)}`);
    }
    assert.doesNotThrow(() => assertSafePayload({ 'llm.token_count.prompt': 42 }));
    assert.doesNotThrow(() => assertSafePayload({ 'harness.diff.lines_added': 12 }));
    assert.doesNotThrow(() =>
      assertSafePayload({ attributes: [{ key: 'llm.token_count.prompt', value: { intValue: '42' } }] }),
    );
  });

  it('validates eval.defect_window_days in loadEvalConfig', () => {
    const tmp = makeTempDir();
    try {
      const badConfig = path.join(tmp, 'bad.toml');
      fs.writeFileSync(
        badConfig,
        [
          '[eval]',
          'defect_window_days = 0',
          'max_collector_secs = 5',
          'size_bucket_xs_max = 50',
          'size_bucket_s_max = 250',
          'size_bucket_m_max = 800',
          'feedback_categories = ["other"]',
        ].join('\n'),
      );
      assert.throws(() => loadEvalConfig(badConfig), /defect_window_days/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('rejects value-taking flags when value is missing or starts with --', async () => {
    const missingVal = await runCli(['record', '--run-dir', '--endpoint', 'http://127.0.0.1:6006']);
    assert.notEqual(missingVal.status, 0);
    assert.match(missingVal.stderr, /requires a value/);

    const bareOutcome = await runCli(['annotate', '--span-id', '0123456789abcdef', '--outcome']);
    assert.notEqual(bareOutcome.status, 0);
    assert.match(bareOutcome.stderr, /requires a value/);
  });

  it('exits non-zero when collector returns HTTP 500 or is unreachable', async () => {
    const tmp = makeTempDir();
    const runDir = writeSampleRun(tmp, 'err-run');
    const mock500 = await startMockPhoenix(() => ({ status: 500, body: { error: 'boom' } }));
    try {
      const res500 = await runCli(['record', '--run-dir', runDir, '--endpoint', mock500.endpoint]);
      assert.notEqual(res500.status, 0);
      assert.equal(JSON.parse(res500.stdout).ok, false);
    } finally {
      await mock500.close();
    }

    const dead = await startMockPhoenix();
    const deadEndpoint = dead.endpoint;
    await dead.close();
    try {
      const resDown = await runCli(['record', '--run-dir', runDir, '--endpoint', deadEndpoint]);
      assert.notEqual(resDown.status, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('validates annotate category, lowercases uppercase span_id, and posts HUMAN annotations', async () => {
    const mock = await startMockPhoenix();
    try {
      const bad = await runCli(['annotate', '--span-id', '0123456789abcdef', '--category', 'bogus-cat', '--endpoint', mock.endpoint]);
      assert.notEqual(bad.status, 0);
      assert.equal(mock.received.length, 0);

      const good = await runCli([
        'annotate',
        '--span-id', '0123456789ABCDEF',
        '--outcome', 'accepted_after_fix',
        '--category', 'task-result',
        '--owner-bucket', 'needs-polish',
        '--escaped-defect',
        '--endpoint', mock.endpoint,
      ]);
      assert.equal(good.status, 0, good.stderr || good.stdout);
      assert.equal(JSON.parse(good.stdout).span_id, '0123456789abcdef');
      assert.equal(mock.received.length, 1);
      const payload = mock.received[0].body;
      assertValidAnnotationsPayload(payload);
      assert.equal(payload.data.length, 4);
      assert.ok(payload.data.every((d) => d.span_id === '0123456789abcdef'));
      assert.ok(payload.data.every((d) => d.annotator_kind === 'HUMAN'));
    } finally {
      await mock.close();
    }
  });

  it('supports non-destructive backfill --dry-run without inheriting current repo churn or commit', async () => {
    const tmp = makeTempDir();
    writeSampleRun(tmp, 'run-one');
    writeSampleRun(tmp, 'run-two');
    const mock = await startMockPhoenix();
    try {
      const res = await runCli(['backfill', '--runs-root', tmp, '--dry-run', '--endpoint', mock.endpoint]);
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const out = JSON.parse(res.stdout);
      assert.equal(out.ok, true);
      assert.equal(out.dry_run, true);
      assert.equal(out.total, 2);
      assert.equal(out.sent, 2);
      assert.equal(mock.received.length, 0);
      assert.ok(fs.existsSync(path.join(tmp, 'run-one', 'ledger.md')));
      assert.ok(fs.existsSync(path.join(tmp, 'run-two', 'ledger.md')));

      const live = await runCli(['backfill', '--runs-root', tmp, '--endpoint', mock.endpoint]);
      assert.equal(live.status, 0, live.stderr || live.stdout);
      const spansReqs = mock.received.filter((r) => r.url.endsWith('/spans'));
      assert.equal(spansReqs.length, 2);
      for (const req of spansReqs) {
        const attrs = req.body.data[0].attributes;
        assert.equal(attrs['harness.backfilled'], true);
        assert.equal('harness.commit' in attrs, false);
        assert.equal('harness.diff.lines_added' in attrs, false);
        assert.equal('harness.diff.lines_deleted' in attrs, false);
        assert.equal(attrs['harness.size_bucket'], 'unknown');
      }
    } finally {
      await mock.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('derives runsRoot and default project from repo.slug while PHOENIX_PROJECT_NAME wins', () => {
    const tmp = makeTempDir();
    const fakeHome = path.join(tmp, 'home');
    try {
      const sampleProfile = path.join(tmp, 'sample-project.toml');
      fs.writeFileSync(sampleProfile, '[repo]\nslug = "sample-app"\n');
      const sampleDefaults = resolveEvalDefaults({ profilePath: sampleProfile, homeDir: fakeHome, env: {} });
      assert.equal(sampleDefaults.runsRoot, path.join(fakeHome, '.cache', 'sample-app', 'runs'));
      assert.equal(sampleDefaults.projectName, 'sample-app-harness');

      const otherProfile = path.join(tmp, 'other-project.toml');
      fs.writeFileSync(otherProfile, '[repo]\nslug = "custom-repo"\n');
      const otherDefaults = resolveEvalDefaults({ profilePath: otherProfile, homeDir: fakeHome, env: {} });
      assert.equal(otherDefaults.runsRoot, path.join(fakeHome, '.cache', 'custom-repo', 'runs'));
      assert.equal(otherDefaults.projectName, 'custom-repo-harness');

      const envOverride = resolveEvalDefaults({
        profilePath: otherProfile,
        homeDir: fakeHome,
        env: { PHOENIX_PROJECT_NAME: 'explicit-env-proj' },
      });
      assert.equal(envOverride.runsRoot, path.join(fakeHome, '.cache', 'custom-repo', 'runs'));
      assert.equal(envOverride.projectName, 'explicit-env-proj');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
