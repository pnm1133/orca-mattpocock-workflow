import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PICK = 'scripts/factory/pick-ticket.mjs';
const LABELS = ['ready-for-agent', 'factory', 'factory-claimed'];

// Answers like `gh`: it filters by label and limit, and prints an empty list for a label that does not exist.
const FAKE_GH = `#!${process.execPath}
const fs = require('node:fs');
const path = require('node:path');
const args = process.argv.slice(2);
const dir = path.dirname(__dirname);
const state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
fs.appendFileSync(path.join(dir, 'calls.log'), JSON.stringify(args) + '\\n');
const flags = (name) => args.flatMap((arg, i) => (arg === name ? [args[i + 1]] : []));
const command = args.slice(0, 2).join(' ');
const answers = {
  'repo view': () => ({ owner: { login: state.owner } }),
  'label list': () => state.labels.map((name) => ({ name })),
  'issue list': () => state.issues.filter((issue) =>
    flags('--label').every((name) => issue.labels.some((label) => label.name === name))),
};
const failure = state.fail?.[command];
setTimeout(() => {
  if (failure?.exit) {
    process.stderr.write(failure.stderr);
    process.exit(failure.exit);
  }
  if (failure?.stdout !== undefined) return process.stdout.write(failure.stdout);
  let answer = answers[command]();
  if (Array.isArray(answer)) answer = answer.slice(0, Number(flags('--limit')[0] ?? 30));
  const fields = flags('--json')[0].split(',');
  const only = (item) => Object.fromEntries(fields.map((field) => [field, item[field]]));
  process.stdout.write(JSON.stringify(Array.isArray(answer) ? answer.map(only) : only(answer)));
}, state.delayMs ?? 0);
`;

const issue = (number, { labels = ['ready-for-agent', 'factory'], ...rest } = {}) => ({
  number,
  title: `Ticket ${number}`,
  url: `https://github.com/acme/shop/issues/${number}`,
  createdAt: new Date(Date.UTC(2026, 0, number)).toISOString(),
  author: { login: 'acme' },
  assignees: [],
  labels: labels.map((name) => ({ name })),
  subIssues: { nodes: [], totalCount: 0 },
  blockedBy: { nodes: [], totalCount: 0 },
  ...rest,
});
const blockedBy = (...states) => ({ nodes: states.map((state, i) => ({ number: 900 + i, state })), totalCount: states.length });

// Tests of the time limit shorten it in their copy of the script, so that nobody waits for the real one.
const TIME_LIMIT = /GH_TIME_LIMIT_MS = [\d_]+;/;

const PROJECT = '[addons]\nfactory = "docs/agents/addons/factory-flow.md"\n';
const HARNESS = '[factory]\nmax_open_tickets = 1\n[workers]\ndefault = ""\nsecond_spec_reviewer = "claude/other-model"\n[review]\nspec_reviewers = 2\n';

// Runs the command in a temporary repo with its own config and a fake `gh` first on PATH.
async function pick({ project = PROJECT, harness = HARNESS, cwd = '.', args = [], timeLimitMs, ...state } = {}) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pick-ticket-')));
  const repo = path.join(tmp, 'repo');
  try {
    fs.cpSync(path.join(REPO_ROOT, 'scripts'), path.join(repo, 'scripts'), {
      recursive: true,
      filter: (source) => path.basename(source) !== 'tests',
    });
    if (timeLimitMs) {
      const source = fs.readFileSync(path.join(repo, PICK), 'utf8');
      assert.match(source, TIME_LIMIT, 'the time limit must be one constant');
      fs.writeFileSync(path.join(repo, PICK), source.replace(TIME_LIMIT, `GH_TIME_LIMIT_MS = ${timeLimitMs};`));
    }
    fs.mkdirSync(path.join(repo, 'docs/agents'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'docs/agents/project.toml'), project);
    fs.writeFileSync(path.join(repo, 'docs/agents/harness.toml'), harness);
    fs.mkdirSync(path.join(tmp, 'bin'));
    fs.writeFileSync(path.join(tmp, 'bin/gh'), FAKE_GH, { mode: 0o755 });
    fs.writeFileSync(path.join(tmp, 'state.json'), JSON.stringify({ owner: 'acme', labels: LABELS, issues: [], ...state }));
    const child = spawn(process.execPath, [path.join(repo, PICK), ...args], {
      cwd: path.join(repo, cwd),
      env: { ...process.env, PATH: `${path.join(tmp, 'bin')}${path.delimiter}${process.env.PATH}` },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const status = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    const log = path.join(tmp, 'calls.log');
    const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line)) : [];
    return { status, stdout, stderr, calls };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function assertPicked(res, number) {
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /^[^\n]+\n$/);
  assert.deepEqual(JSON.parse(res.stdout), {
    number, title: `Ticket ${number}`, url: `https://github.com/acme/shop/issues/${number}`,
  });
}

function assertRefused(res, status, reason) {
  assert.equal(res.status, status, res.stdout + res.stderr);
  assert.equal(res.stdout, '');
  assert.match(res.stderr, /^[^\n]+\n$/, 'the reason must be one line');
  assert.match(res.stderr, reason);
}

describe('pick-ticket', { concurrency: 4 }, () => {
  it('prints the oldest eligible ticket', async () => {
    assertPicked(await pick({ issues: [issue(9), issue(7), issue(8)] }), 7);
  });

  it('prints the lower number when two tickets have the same creation time', async () => {
    const createdAt = '2026-01-01T00:00:00Z';
    assertPicked(await pick({ issues: [issue(10, { createdAt }), issue(9, { createdAt })] }), 9);
  });

  const skipped = {
    'has no opt-in label': { labels: ['ready-for-agent'] },
    'is not ready for an agent': { labels: ['factory'] },
    'was opened by someone else': { author: { login: 'visitor' } },
    'has no author': { author: null },
    'has an assignee': { assignees: [{ login: 'acme' }] },
    'has a sub-issue': { subIssues: { nodes: [{ number: 50, state: 'CLOSED' }], totalCount: 1 } },
    'has an open blocker': { blockedBy: blockedBy('CLOSED', 'OPEN') },
    'has blockers that were not all listed': { blockedBy: { ...blockedBy('CLOSED'), totalCount: 2 } },
  };
  for (const [reason, fields] of Object.entries(skipped)) {
    it(`skips a ticket that ${reason}`, async () => {
      assertPicked(await pick({ issues: [issue(1, fields), issue(2)] }), 2);
    });
  }

  it('skips a ticket with a Claim', async () => {
    const claimed = issue(1, { labels: LABELS });
    const harness = HARNESS.replace('max_open_tickets = 1', 'max_open_tickets = 2');
    assertPicked(await pick({ harness, issues: [claimed, issue(2)] }), 2);
  });

  it('picks a ticket whose blockers are all closed', async () => {
    assertPicked(await pick({ issues: [issue(1, { blockedBy: blockedBy('CLOSED', 'CLOSED') }), issue(2)] }), 1);
  });

  it('exits 1 when no ticket is eligible', async () => {
    assertRefused(await pick({ issues: [issue(1, { labels: ['factory'] })] }), 1, /no eligible ticket/i);
  });

  it('exits 1 when the claimed open tickets reach the limit, whatever their other labels', async () => {
    assertRefused(await pick({ issues: [issue(1, { labels: ['factory-claimed'] }), issue(2)] }), 1, /1 claimed .*limit is 1/i);
  });

  const HANG_MS = 40_000;
  const manyLabels = [...LABELS, ...Array.from({ length: 198 }, (_, i) => `label-${i}`)];
  const manyIssues = (labels) => Array.from({ length: 201 }, (_, i) => issue(i + 1, { labels }));
  const errors = {
    'gh fails': [{ fail: { 'issue list': { exit: 1, stderr: 'HTTP 502\nBad gateway\n' } } }, /gh issue list.*HTTP 502/],
    'gh returns invalid JSON': [{ fail: { 'issue list': { stdout: 'not json' } } }, /gh issue list.*JSON/],
    'gh returns JSON of another shape': [{ fail: { 'issue list': { stdout: '{}' } } }, /gh issue list.*list/],
    'gh gives no repo owner': [{ fail: { 'repo view': { stdout: '{"owner":{}}' } } }, /owner/],
    'one gh call hangs': [{ delayMs: HANG_MS, timeLimitMs: 2_000 }, /time limit/],
    'several slow gh calls pass the limit together': [{ delayMs: 900, timeLimitMs: 2_000 }, /time limit/],
    'the label list may be partial': [{ labels: manyLabels }, /200/],
    'the list of claimed tickets may be partial': [{ issues: manyIssues(['factory-claimed']) }, /200/],
    'the list of opted-in tickets may be partial': [{ issues: manyIssues(['ready-for-agent', 'factory']) }, /200/],
  };
  for (const label of LABELS) {
    errors[`the label ${label} does not exist`] = [{ labels: LABELS.filter((name) => name !== label) }, new RegExp(`label.*${label}`, 'i')];
  }
  for (const [reason, [state, message]] of Object.entries(errors)) {
    it(`exits 2 when ${reason}`, async () => {
      assertRefused(await pick({ issues: [issue(1)], ...state }), 2, message);
    });
  }

  const badConfig = {
    'the add-on is off': [{ project: '[addons]\nfactory = ""\n' }, /addons\.factory/],
    'the add-on key is missing': [{ project: '[repo]\nslug = "shop"\n' }, /addons\.factory/],
    'the config cannot be read': [{ harness: 'not toml' }, /harness\.toml/],
    'the limit is missing': [{ harness: HARNESS.replace('max_open_tickets = 1', '') }, /factory\.max_open_tickets/],
    'the limit is zero': [{ harness: HARNESS.replace('= 1', '= 0') }, /factory\.max_open_tickets/],
    'the limit is a fraction': [{ harness: HARNESS.replace('= 1', '= 1.5') }, /factory\.max_open_tickets/],
    'the limit is text': [{ harness: HARNESS.replace('= 1', '= "1"') }, /factory\.max_open_tickets/],
    'the second spec reviewer is not set': [{ harness: HARNESS.replace('claude/other-model', '') }, /workers\.second_spec_reviewer/],
    'neither the second spec reviewer nor the number of spec reviewers is set': [
      { harness: HARNESS.replace('claude/other-model', '').replace('spec_reviewers = 2', '') }, /workers\.second_spec_reviewer/,
    ],
  };
  for (const [reason, [config, message]] of Object.entries(badConfig)) {
    it(`exits 2 without calling gh when ${reason}`, async () => {
      const res = await pick({ issues: [issue(1)], ...config });
      assertRefused(res, 2, message);
      assert.deepEqual(res.calls, []);
    });
  }

  it('exits 2 without calling gh when it gets an argument', async () => {
    const res = await pick({ args: ['--unknown'], issues: [issue(1)] });
    assertRefused(res, 2, /no arguments.*--unknown/);
    assert.deepEqual(res.calls, []);
  });

  it('accepts one spec reviewer without a second model', async () => {
    const harness = '[factory]\nmax_open_tickets = 1\n[workers]\nbuilder = "claude/some-model"\nreviewer = "claude"\n[review]\nspec_reviewers = 1\n';
    assertPicked(await pick({ harness, issues: [issue(1)] }), 1);
  });

  it('accepts workers on Codex and agy', async () => {
    const harness = HARNESS
      .replace('default = ""', 'default = "codex/some-model"\npm = "antigravity"')
      .replace('claude/other-model', 'antigravity/other-model');
    assertPicked(await pick({ harness, issues: [issue(1)] }), 1);
  });

  it('makes only read calls, from any folder of the repo', async () => {
    const res = await pick({ cwd: 'docs/agents', issues: [issue(1)] });
    assertPicked(res, 1);
    assert.ok(res.calls.length > 0);
    for (const call of res.calls) assert.match(call.slice(0, 2).join(' '), /^(repo view|label list|issue list)$/);
  });
});
