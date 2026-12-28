#!/usr/bin/env node
// Says which ticket the Factory takes next. Reads only: it writes nothing to GitHub or to disk.
// Exit 0: one JSON line on stdout. Exit 1: nothing to do. Exit 2: error. Exits 1 and 2 give one reason line on stderr.
// It fails closed: a list that may be partial or a label that is missing must never read as "nothing claimed".
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadHarnessToml } from '../harness-eval/phoenix-bridge.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const READY = 'ready-for-agent';
const OPT_IN = 'factory';
const CLAIMED = 'factory-claimed';
const LIST_LIMIT = 200;
// For all `gh` calls together. With the config reads it must stay below the 60 seconds of an Orca precheck.
const GH_TIME_LIMIT_MS = 20_000;

class Refusal extends Error {
  constructor(exitCode, message) {
    super(message);
    this.exitCode = exitCode;
  }
}
const nothingToDo = (message) => new Refusal(1, message);
const failure = (message) => new Refusal(2, message);

function readConfig(name) {
  const file = `docs/agents/${name}`;
  try {
    return loadHarnessToml(path.join(REPO_ROOT, file));
  } catch (err) {
    // The last line of a Python traceback names the cause.
    throw failure(`Cannot read ${file}: ${err.stderr?.trim().split('\n').at(-1) || err.message}`);
  }
}

// Refuses when the add-on is off or a Factory Run could not finish under this config.
function checkConfigAndGetLimit() {
  if (!readConfig('project.toml').addons?.factory) throw failure('The Factory is off: addons.factory is empty in docs/agents/project.toml.');
  const { factory, workers = {}, review } = readConfig('harness.toml');
  const limit = factory?.max_open_tickets;
  if (!Number.isInteger(limit) || limit < 1) throw failure('factory.max_open_tickets in docs/agents/harness.toml must be a positive integer.');
  // Same rule as `needsOtherModel` in integrity-check.mjs: without the key, the run still needs a second model.
  if (review?.spec_reviewers !== 1 && !workers.second_spec_reviewer) {
    throw failure('workers.second_spec_reviewer is empty, but review.spec_reviewers is not 1.');
  }
  return limit;
}

function createGh() {
  const deadline = Date.now() + GH_TIME_LIMIT_MS;
  return (...args) => {
    const name = `gh ${args.slice(0, 2).join(' ')}`;
    const remaining = deadline - Date.now();
    const late = () => failure(`${name}: the time limit of ${GH_TIME_LIMIT_MS / 1000}s for all gh calls has passed.`);
    // spawnSync reads a timeout of 0 as "no timeout".
    if (remaining <= 0) throw late();
    const res = spawnSync('gh', args, {
      cwd: REPO_ROOT, encoding: 'utf8', timeout: remaining, killSignal: 'SIGKILL', maxBuffer: 32 * 1024 * 1024,
    });
    if (res.error?.code === 'ETIMEDOUT') throw late();
    if (res.error) throw failure(`${name} failed: ${res.error.message}`);
    if (res.status !== 0) throw failure(`${name} failed: ${res.stderr.trim() || `exit ${res.status ?? res.signal}`}`);
    try {
      return JSON.parse(res.stdout);
    } catch {
      throw failure(`${name} returned invalid JSON.`);
    }
  };
}

function readList(gh, args, fields) {
  const items = gh(...args, '--limit', String(LIST_LIMIT), '--json', fields);
  const name = `gh ${args.join(' ')}`;
  if (!Array.isArray(items)) throw failure(`${name} did not return a list.`);
  if (items.length >= LIST_LIMIT) throw failure(`${name} returned ${items.length} items, so the list may be partial.`);
  return items;
}

const openIssues = (gh, labels, fields) =>
  readList(gh, ['issue', 'list', '--state', 'open', ...labels.flatMap((label) => ['--label', label])], fields);

function isEligible(issue, owner) {
  const labels = issue.labels.map((label) => label.name);
  return labels.includes(READY) && labels.includes(OPT_IN) && !labels.includes(CLAIMED)
    && issue.author?.login === owner
    && issue.assignees.length === 0
    && issue.subIssues.totalCount === 0
    && issue.blockedBy.nodes.length === issue.blockedBy.totalCount
    && issue.blockedBy.nodes.every((blocker) => blocker.state === 'CLOSED');
}

function pick() {
  const args = process.argv.slice(2);
  if (args.length > 0) throw failure(`This command takes no arguments, but got: ${args.join(' ')}`);
  const limit = checkConfigAndGetLimit();
  const gh = createGh();

  const owner = gh('repo', 'view', '--json', 'owner').owner?.login;
  if (!owner) throw failure('gh repo view returned no owner.');
  // `gh issue list` prints an empty list and exits 0 for a label that does not exist.
  const labels = readList(gh, ['label', 'list'], 'name').map((label) => label.name);
  const missing = [READY, OPT_IN, CLAIMED].filter((label) => !labels.includes(label));
  if (missing.length > 0) throw failure(`Missing label(s): ${missing.join(', ')}.`);

  const claimed = openIssues(gh, [CLAIMED], 'number').length;
  if (claimed >= limit) throw nothingToDo(`${claimed} claimed open ticket(s), and the limit is ${limit}.`);

  const [next] = openIssues(gh, [READY, OPT_IN], 'number,title,url,createdAt,author,assignees,labels,subIssues,blockedBy')
    .filter((issue) => isEligible(issue, owner))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.number - b.number);
  if (!next) throw nothingToDo('No eligible ticket.');
  return { number: next.number, title: next.title, url: next.url };
}

try {
  console.log(JSON.stringify(pick()));
} catch (err) {
  console.error(`pick-ticket: ${err.message.replace(/\s+/g, ' ').trim()}`);
  process.exitCode = err.exitCode ?? 2;
}
