#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRunDirectory } from './parse-run.mjs';
import { readSessionTokens } from './token-extractor.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CONFIG_PATH = path.resolve(SCRIPT_DIR, '../../docs/agents/harness.toml');
export const DEFAULT_PROFILE_PATH = path.resolve(SCRIPT_DIR, '../../docs/agents/project.toml');
export const DEFAULT_ENDPOINT = 'http://127.0.0.1:6006';
const PYTHON_TOML_TIMEOUT_MS = 5_000;
const SUPPORTED_RUNTIMES = ['antigravity', 'claude-code'];
const SPAN_ID_RE = /^[0-9a-f]{16}$/i;
const DIGITS_RE = /^\d+$/;
const BOOLEAN_FLAGS = new Set(['dry-run', 'escaped-defect']);
const VALUE_FLAGS = new Set([
  'run-dir', 'pr', 'runtime', 'session-id', 'endpoint', 'project',
  'config', 'span-id', 'outcome', 'category', 'owner-bucket', 'runs-root',
]);
const ALLOWED_NUMERIC_ATTR_RE = /^(?:llm\.token_count\.[a-z0-9_.]+|harness\.diff\.lines_(?:added|deleted))$/i;
const FORBIDDEN_KEYS = new Set(['api_key', 'raw_prompt', 'raw_diff', 'token_value', 'raw_text']);
const FORBIDDEN_KEY_SEGMENTS = new Set([
  'prompt', 'prompts', 'transcript', 'chat', 'diff',
  'content', 'secret', 'authorization', 'password', 'body',
]);
const SECRET_PATTERNS = [
  /sk-[a-zA-Z0-9_-]{12,}/, /ghp_[a-zA-Z0-9]{20,}/, /github_pat_[a-zA-Z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/, /Bearer\s+[a-zA-Z0-9._-]{16,}/i,
];
const EVAL_INT_KEYS = [
  'defect_window_days', 'max_collector_secs',
  'size_bucket_xs_max', 'size_bucket_s_max', 'size_bucket_m_max',
];
const TOML_LOADER = 'import json, sys, tomllib; print(json.dumps(tomllib.load(open(sys.argv[1], "rb"))))';

// Verified against Arize-ai/phoenix/main:
// - POST /v1/traces (traces.py:493) accepts only `application/x-protobuf` and rejects JSON with HTTP 415.
// - POST /v1/projects/{project}/spans (spans.py:1482) accepts `application/json` `{ data: Span[] }` and returns HTTP 202.
// - POST /v1/span_annotations (spans.py:1274) accepts `application/json` `{ data: SpanAnnotationData[] }`.
const spansEndpoint = (base, project) => `${base}/v1/projects/${encodeURIComponent(project)}/spans`;
const annotationsEndpoint = (base) => `${base}/v1/span_annotations`;
const sha256Hex = (input) => crypto.createHash('sha256').update(input).digest('hex');
const resolveEndpoint = (ep) => (ep || process.env.PHOENIX_COLLECTOR_ENDPOINT || DEFAULT_ENDPOINT).replace(/\/+$/, '');
const httpErrorText = (res) => res.body || `HTTP ${res.status}`;

export function loadRepoSlug(profilePath = DEFAULT_PROFILE_PATH) {
  const profile = loadHarnessToml(profilePath);
  const slug = profile?.repo?.slug;
  if (typeof slug !== 'string' || !slug.trim()) {
    throw new Error(`Missing repo.slug in ${profilePath}`);
  }
  return slug.trim();
}

export function resolveEvalDefaults({
  profilePath = DEFAULT_PROFILE_PATH,
  homeDir = os.homedir(),
  project = null,
  env = process.env,
} = {}) {
  const slug = loadRepoSlug(profilePath);
  return {
    slug,
    runsRoot: path.join(homeDir, '.cache', slug, 'runs'),
    projectName: project || env.PHOENIX_PROJECT_NAME || `${slug}-harness`,
  };
}

export function loadHarnessToml(configPath = DEFAULT_CONFIG_PATH) {
  const out = execFileSync('python3', ['-c', TOML_LOADER, configPath], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: PYTHON_TOML_TIMEOUT_MS,
  });
  return JSON.parse(out);
}

// Where the harness skills come from: the pinned plugins, or the personal skill folders of this machine.
export function loadSkillSource(profilePath = DEFAULT_PROFILE_PATH) {
  const source = (fs.existsSync(profilePath) && loadHarnessToml(profilePath).skills?.source) || 'plugin';
  if (!['plugin', 'machine'].includes(source)) {
    throw new Error(`skills.source in ${profilePath} must be "plugin" or "machine", not "${source}"`);
  }
  return source;
}

export function loadEvalConfig(configPath = DEFAULT_CONFIG_PATH) {
  const raw = fs.readFileSync(configPath, 'utf8');
  const evalConfig = loadHarnessToml(configPath).eval;
  if (!evalConfig || typeof evalConfig !== 'object') {
    throw new Error(`Missing [eval] section in ${configPath}`);
  }
  for (const key of EVAL_INT_KEYS) {
    if (!Number.isInteger(evalConfig[key]) || evalConfig[key] <= 0) {
      throw new Error(`Invalid eval.${key} in ${configPath}: ${evalConfig[key]}`);
    }
  }
  if (!(evalConfig.size_bucket_xs_max < evalConfig.size_bucket_s_max && evalConfig.size_bucket_s_max < evalConfig.size_bucket_m_max)) {
    throw new Error('eval size bucket limits must strictly increase (xs < s < m)');
  }
  if (!Array.isArray(evalConfig.feedback_categories) || evalConfig.feedback_categories.length === 0) {
    throw new Error(`Invalid eval.feedback_categories in ${configPath}`);
  }
  return { evalConfig, configHash: sha256Hex(raw), configPath };
}

export function classifySizeBucket(totalLines, evalConfig) {
  if (totalLines === null || !Number.isFinite(totalLines)) return 'unknown';
  if (totalLines <= evalConfig.size_bucket_xs_max) return 'xs';
  if (totalLines <= evalConfig.size_bucket_s_max) return 's';
  if (totalLines <= evalConfig.size_bucket_m_max) return 'm';
  return 'l';
}

function isNumericValue(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === 'intValue') {
      return typeof value.intValue === 'string' && DIGITS_RE.test(value.intValue);
    }
    if (keys.length === 1 && keys[0] === 'doubleValue') {
      return typeof value.doubleValue === 'number' && Number.isFinite(value.doubleValue);
    }
  }
  return false;
}

function isAllowedNumericAttr(key, value) {
  return typeof key === 'string' && ALLOWED_NUMERIC_ATTR_RE.test(key) && isNumericValue(value);
}

function isForbiddenKey(key) {
  const lower = key.toLowerCase();
  if (FORBIDDEN_KEYS.has(lower)) return true;
  if (lower.split('.').some((part) => FORBIDDEN_KEYS.has(part))) return true;
  return lower.split(/[._-]+/).some((segment) => FORBIDDEN_KEY_SEGMENTS.has(segment));
}

export function assertSafePayload(payload) {
  const walk = (value, keyName) => {
    if (keyName && !isAllowedNumericAttr(keyName, value) && isForbiddenKey(keyName)) {
      throw new Error(`Privacy filter rejected forbidden key: ${keyName}`);
    }
    if (typeof value === 'string') {
      if (SECRET_PATTERNS.some((re) => re.test(value))) {
        throw new Error(`Privacy filter rejected secret-shaped value in: ${keyName ?? '<root>'}`);
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, keyName);
      return;
    }
    if (value && typeof value === 'object') {
      if (typeof value.key === 'string' && 'value' in value) {
        if (!isAllowedNumericAttr(value.key, value.value) && isForbiddenKey(value.key)) {
          throw new Error(`Privacy filter rejected forbidden attribute key: ${value.key}`);
        }
        walk(value.value, value.key);
        return;
      }
      for (const [k, v] of Object.entries(value)) walk(v, k);
    }
  };
  walk(payload, null);
  return payload;
}

function buildAttrs(pairs) {
  const out = {};
  for (const [key, value] of pairs) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    out[key] = value;
  }
  return out;
}

function collectGitAndPr({ pr, cwd, timeoutMs }) {
  const run = (bin, args) => execFileSync(bin, args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs,
  }).trim();
  const warnings = [];
  let harnessCommit = null;
  let churn = null;
  let prInfo = null;
  try {
    harnessCommit = run('git', [
      'log', '-n', '1', '--format=%H', '--',
      'docs/agents', 'plugin/skills',
    ]) || null;
  } catch (err) {
    warnings.push(`git commit unavailable: ${err.message}`);
  }
  try {
    let added = 0;
    let deleted = 0;
    for (const line of run('git', ['diff', '--numstat', 'origin/main...HEAD']).split(/\r?\n/)) {
      const [addedCol, deletedCol] = line.split('\t');
      if (addedCol && addedCol !== '-') added += Number.parseInt(addedCol, 10) || 0;
      if (deletedCol && deletedCol !== '-') deleted += Number.parseInt(deletedCol, 10) || 0;
    }
    churn = { added, deleted };
  } catch (err) {
    warnings.push(`git diff unavailable: ${err.message}`);
  }
  if (pr) {
    try {
      prInfo = JSON.parse(run('gh', ['pr', 'view', String(pr), '--json', 'number,state,url,additions,deletions']));
    } catch (err) {
      warnings.push(`gh pr view unavailable: ${err.message}`);
    }
  }
  return { harnessCommit, churn, prInfo, warnings };
}

function deriveInitialOutcome(parsed, prInfo) {
  if (!(prInfo?.state === 'MERGED' || parsed.mergeCount > 0)) return 'blocked_or_abandoned';
  if (parsed.review.mustFixCount === null) return 'merged_unreviewed';
  return parsed.review.mustFixCount === 0 && parsed.retryCount === 0 && parsed.fixPasses === 0
    ? 'first_pass_clean'
    : 'accepted_after_fix';
}

function statusCodeForOutcome(initialOutcome) {
  if (initialOutcome === 'blocked_or_abandoned') return 'ERROR';
  if (initialOutcome === 'merged_unreviewed') return 'UNSET';
  return 'OK';
}

export function buildPhoenixPayloads({
  parsed, evalConfig, configHash, harnessCommit, churn, prInfo, tokenResult,
  backfilled = false, nowMs = Date.now(),
}) {
  const traceId = sha256Hex(`${parsed.slug}:${harnessCommit ?? 'nogit'}`).slice(0, 32);
  const rootSpanId = sha256Hex(`root:${traceId}`).slice(0, 16);
  const startTime = new Date(nowMs).toISOString();
  const endTime = new Date(nowMs + 1).toISOString();
  const added = prInfo?.additions ?? churn?.added ?? null;
  const deleted = prInfo?.deletions ?? churn?.deleted ?? null;
  const sizeBucket = classifySizeBucket(added !== null && deleted !== null ? added + deleted : null, evalConfig);
  const initialOutcome = deriveInitialOutcome(parsed, prInfo);
  const timeRange = { start_time: startTime, end_time: endTime };

  const spans = [{
    name: 'harness.run',
    context: { trace_id: traceId, span_id: rootSpanId },
    span_kind: 'AGENT',
    parent_id: null,
    ...timeRange,
    status_code: statusCodeForOutcome(initialOutcome),
    status_message: '',
    attributes: buildAttrs([
      ['harness.slug', parsed.slug], ['harness.route', parsed.route],
      ['harness.size_bucket', sizeBucket], ['harness.commit', harnessCommit], ['harness.config_hash', configHash],
      ['harness.initial_outcome', initialOutcome], ['harness.backfilled', backfilled],
      ['harness.pr_number', prInfo?.number ?? null], ['harness.pr_url', prInfo?.url ?? null],
      ['harness.dispatches_total', parsed.dispatches.length], ['harness.retries_total', parsed.retryCount],
      ['harness.fix_passes', parsed.fixPasses], ['harness.assumptions_count', parsed.assumptionCount],
      ['harness.unresolved_count', parsed.unresolvedCount], ['harness.review.must_fix_count', parsed.review.mustFixCount],
      ['harness.review.should_fix_count', parsed.review.shouldFixCount], ['harness.review.fix_delta_verdict', parsed.review.fixDeltaVerdict],
      ['harness.review.axes_run', parsed.review.reviewAxesRun.join(',') || null],
      ['harness.diff.lines_added', added], ['harness.diff.lines_deleted', deleted],
      ['harness.token.source', tokenResult?.source ?? 'unavailable'],
    ]),
    events: [],
  }];

  for (const dispatch of parsed.dispatches) {
    spans.push({
      name: 'harness.dispatch',
      context: { trace_id: traceId, span_id: sha256Hex(`dispatch:${traceId}:${dispatch.dispatch_id}`).slice(0, 16) },
      span_kind: 'TOOL',
      parent_id: rootSpanId,
      ...timeRange,
      status_code: dispatch.outcome === 'failed' ? 'ERROR' : 'OK',
      status_message: '',
      attributes: buildAttrs([
        ['harness.dispatch_id', dispatch.dispatch_id],
        ['harness.dispatch.role', dispatch.role],
        ['harness.dispatch.outcome', dispatch.outcome],
        ['harness.dispatch.retries', dispatch.retries],
      ]),
      events: [],
    });
  }

  const byModel = tokenResult?.source === 'provider' ? tokenResult.value?.by_model ?? {} : {};
  for (const [modelKey, bucket] of Object.entries(byModel)) {
    // token-extractor.mjs treats input, output, cache_read, and cache_write as disjoint counts.
    const totalTokens = bucket.input_tokens + bucket.output_tokens + bucket.cache_read_tokens + (bucket.cache_write_tokens ?? 0);
    spans.push({
      name: `harness.llm.${modelKey}`,
      context: { trace_id: traceId, span_id: sha256Hex(`llm:${traceId}:${tokenResult.value?.runtime ?? 'unknown'}:${modelKey}`).slice(0, 16) },
      span_kind: 'LLM',
      parent_id: rootSpanId,
      ...timeRange,
      status_code: 'OK',
      status_message: '',
      attributes: buildAttrs([
        ['llm.provider', bucket.provider], ['llm.model_name', bucket.model_id],
        ['llm.token_count.prompt', bucket.input_tokens], ['llm.token_count.completion', bucket.output_tokens],
        ['llm.token_count.total', totalTokens],
        ['llm.token_count.prompt_details.cache_read', bucket.cache_read_tokens],
        // Omit cache_write when null (e.g. antigravity transcripts do not emit it).
        ['llm.token_count.prompt_details.cache_write', bucket.cache_write_tokens],
        ['llm.token_count.completion_details.reasoning', typeof bucket.thinking_tokens === 'number' ? bucket.thinking_tokens : null],
        ['harness.token.source', 'provider'], ['harness.token.turns', bucket.turns],
        ['harness.token.cache_hit_rate', bucket.cache_hit_rate], ['harness.token.cache_missed_input', bucket.cache_missed_input_tokens],
      ]),
      events: [],
    });
  }

  const annotations = [
    { span_id: rootSpanId, name: 'retries_total', annotator_kind: 'CODE', result: { score: parsed.retryCount } },
    { span_id: rootSpanId, name: 'fix_passes', annotator_kind: 'CODE', result: { score: parsed.fixPasses } },
  ];
  if (initialOutcome !== 'merged_unreviewed') {
    const isClean = initialOutcome === 'first_pass_clean';
    annotations.unshift({
      span_id: rootSpanId,
      name: 'first_pass_clean',
      annotator_kind: 'CODE',
      result: { label: String(isClean), score: isClean ? 1 : 0 },
    });
  }
  if (parsed.review.mustFixCount !== null) {
    annotations.push({ span_id: rootSpanId, name: 'must_fix_count', annotator_kind: 'CODE', result: { score: parsed.review.mustFixCount } });
  }
  if (parsed.review.fixDeltaVerdict !== null) {
    annotations.push({ span_id: rootSpanId, name: 'fix_delta_verdict', annotator_kind: 'CODE', result: { label: parsed.review.fixDeltaVerdict } });
  }

  return {
    traceId,
    spanId: rootSpanId,
    sizeBucket,
    initialOutcome,
    spansPayload: { data: spans },
    annotationsPayload: { data: annotations },
  };
}

async function postJson(url, payload, timeoutMs, fetchImpl = fetch) {
  assertSafePayload(payload);
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { ok: res.ok, status: res.status, body: await res.text().catch(() => '') };
}

export async function recordRun({
  runDir, pr = null, runtime = null, sessionId = null, endpoint, project,
  dryRun = false, backfilled = false, configPath = DEFAULT_CONFIG_PATH,
  profilePath = DEFAULT_PROFILE_PATH, cwd = process.cwd(),
  fetchImpl = fetch, homeDir = os.homedir(),
}) {
  const { evalConfig, configHash } = loadEvalConfig(configPath);
  const timeoutMs = evalConfig.max_collector_secs * 1000;
  const parsed = parseRunDirectory(runDir);
  // Historical backfills do not inherit the current checkout's commit or origin/main...HEAD churn.
  const git = backfilled
    ? { harnessCommit: null, churn: null, prInfo: null, warnings: [] }
    : collectGitAndPr({ pr, cwd, timeoutMs });
  const tokenResult = runtime || sessionId
    ? readSessionTokens({ runtime, sessionId, homeDir })
    : { value: null, source: 'unavailable', warning: null };
  const warnings = [...parsed.parseWarnings, ...git.warnings, tokenResult.warning].filter(Boolean);
  const { projectName } = resolveEvalDefaults({ profilePath, homeDir, project });
  const built = buildPhoenixPayloads({ parsed, evalConfig, configHash, ...git, tokenResult, backfilled });
  assertSafePayload(built.spansPayload);
  assertSafePayload(built.annotationsPayload);
  if (dryRun) {
    return {
      ok: true,
      dry_run: true,
      trace_id: built.traceId,
      span_id: built.spanId,
      spans_payload: built.spansPayload,
      annotations_payload: built.annotationsPayload,
      warnings,
    };
  }

  const base = resolveEndpoint(endpoint);
  const stages = [
    ['spans', spansEndpoint(base, projectName), built.spansPayload],
    ['span_annotations', annotationsEndpoint(base), built.annotationsPayload],
  ];
  for (const [stage, url, payload] of stages) {
    const res = await postJson(url, payload, timeoutMs, fetchImpl);
    if (!res.ok) {
      return {
        ok: false, stage, status: res.status, error: httpErrorText(res),
        trace_id: built.traceId, span_id: built.spanId, warnings,
      };
    }
  }
  return {
    ok: true,
    trace_id: built.traceId,
    span_id: built.spanId,
    spans_sent: built.spansPayload.data.length,
    annotations_sent: built.annotationsPayload.data.length,
    warnings,
  };
}

function parseArgs(argv) {
  const cmd = argv[0] ?? null;
  const flags = {};
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) throw new Error(`Unexpected positional argument: ${arg}`);
    const eqIdx = arg.indexOf('=');
    const name = eqIdx !== -1 ? arg.slice(2, eqIdx) : arg.slice(2);
    if (BOOLEAN_FLAGS.has(name)) {
      if (eqIdx !== -1) throw new Error(`Flag --${name} does not take a value`);
      flags[name] = true;
      continue;
    }
    if (!VALUE_FLAGS.has(name)) throw new Error(`Unknown flag: --${name}`);
    if (eqIdx !== -1) {
      const value = arg.slice(eqIdx + 1);
      if (!value) throw new Error(`Flag --${name} requires a non-empty value`);
      flags[name] = value;
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      throw new Error(`Flag --${name} requires a value`);
    }
    flags[name] = next;
    i += 1;
  }
  return { cmd, flags };
}

export async function main(argv = process.argv.slice(2), { fetchImpl = fetch } = {}) {
  const { cmd, flags } = parseArgs(argv);
  const configPath = flags.config ? path.resolve(flags.config) : DEFAULT_CONFIG_PATH;
  if (cmd === 'record') {
    if (!flags['run-dir']) throw new Error('record requires --run-dir <path>');
    if (flags.runtime && !SUPPORTED_RUNTIMES.includes(flags.runtime)) {
      throw new Error(`Invalid --runtime "${flags.runtime}". Allowed: ${SUPPORTED_RUNTIMES.join(', ')}`);
    }
    const res = await recordRun({
      runDir: path.resolve(flags['run-dir']), pr: flags.pr ?? null, runtime: flags.runtime ?? null,
      sessionId: flags['session-id'] ?? null, endpoint: flags.endpoint, project: flags.project,
      dryRun: Boolean(flags['dry-run']), configPath, fetchImpl,
    });
    console.log(JSON.stringify(res, null, 2));
    return res.ok ? 0 : 1;
  }
  if (cmd === 'annotate') {
    const { evalConfig } = loadEvalConfig(configPath);
    const rawSpanId = flags['span-id'];
    if (!rawSpanId || !SPAN_ID_RE.test(rawSpanId)) throw new Error('annotate requires --span-id <16-hex>');
    const spanId = rawSpanId.toLowerCase();
    if (flags.category && !evalConfig.feedback_categories.includes(flags.category)) {
      throw new Error(`Invalid --category "${flags.category}". Allowed: ${evalConfig.feedback_categories.join(', ')}`);
    }
    const data = [
      flags.outcome && { span_id: spanId, name: 'outcome', annotator_kind: 'HUMAN', result: { label: String(flags.outcome) } },
      flags.category && { span_id: spanId, name: 'feedback_category', annotator_kind: 'HUMAN', result: { label: String(flags.category) } },
      flags['owner-bucket'] && { span_id: spanId, name: 'owner_review_bucket', annotator_kind: 'HUMAN', result: { label: String(flags['owner-bucket']) } },
      flags['escaped-defect'] && { span_id: spanId, name: 'escaped_defect', annotator_kind: 'HUMAN', result: { label: 'true', score: 1 } },
    ].filter(Boolean);
    if (data.length === 0) throw new Error('annotate requires at least one of --outcome, --category, --owner-bucket, --escaped-defect');
    const res = await postJson(annotationsEndpoint(resolveEndpoint(flags.endpoint)), { data }, evalConfig.max_collector_secs * 1000, fetchImpl);
    console.log(JSON.stringify(
      res.ok
        ? { ok: true, span_id: spanId, annotations_sent: data.length }
        : { ok: false, status: res.status, error: httpErrorText(res), span_id: spanId },
      null,
      2,
    ));
    return res.ok ? 0 : 1;
  }
  if (cmd === 'backfill') {
    const runsRoot = flags['runs-root'] ? path.resolve(flags['runs-root']) : resolveEvalDefaults().runsRoot;
    if (!fs.existsSync(runsRoot)) throw new Error(`Runs directory not found: ${runsRoot}`);
    const entries = fs.readdirSync(runsRoot, { withFileTypes: true }).filter((dirEntry) => dirEntry.isDirectory());
    const results = [];
    let sent = 0;
    let failed = 0;
    for (const entry of entries) {
      try {
        const res = await recordRun({
          runDir: path.join(runsRoot, entry.name),
          endpoint: flags.endpoint,
          project: flags.project,
          dryRun: Boolean(flags['dry-run']),
          backfilled: true,
          configPath,
          fetchImpl,
        });
        if (res.ok) sent += 1;
        else failed += 1;
        results.push({ slug: entry.name, ok: res.ok, trace_id: res.trace_id, span_id: res.span_id, error: res.error ?? null });
      } catch (err) {
        failed += 1;
        results.push({ slug: entry.name, ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    }
    console.log(JSON.stringify({ ok: failed === 0, dry_run: Boolean(flags['dry-run']), total: entries.length, sent, failed, results }, null, 2));
    return failed === 0 ? 0 : 1;
  }
  throw new Error(`Unknown command "${cmd ?? ''}". Usage: record | annotate | backfill`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => { process.exitCode = code; },
    (err) => { console.error(`phoenix-bridge error: ${err instanceof Error ? err.message : String(err)}`); process.exitCode = 1; },
  );
}
