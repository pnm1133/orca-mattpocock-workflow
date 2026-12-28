import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function calcCacheHitRate(input, cacheRead, cacheWrite) {
  const denom = (input || 0) + (cacheRead || 0) + (cacheWrite || 0);
  if (denom <= 0) return null;
  return Number((((cacheRead || 0) / denom) * 100).toFixed(1));
}

export function extractAgySessionTokens(transcriptPath) {
  const raw = fs.readFileSync(transcriptPath, 'utf8');
  const byModel = {};
  let skippedLines = 0;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      skippedLines += 1;
      continue;
    }
    if (!obj || obj.type !== 'PLANNER_RESPONSE') continue;
    const model = obj.model || 'unknown';
    if (!byModel[model]) {
      byModel[model] = {
        provider: 'antigravity',
        model_id: model,
        turns: 0,
        input_tokens: 0,
        output_tokens: 0,
        cache_read_tokens: 0,
        // Agy transcript logs do not emit cache_write_tokens; keep null instead of inventing 0.
        cache_write_tokens: null,
        cache_missed_input_tokens: null,
        cache_hit_rate: null,
      };
    }
    const bucket = byModel[model];
    bucket.turns += 1;
    bucket.input_tokens += Number(obj.input_tokens) || 0;
    bucket.output_tokens += Number(obj.output_tokens) || 0;
    bucket.cache_read_tokens += Number(obj.cache_read_tokens) || 0;
  }
  for (const bucket of Object.values(byModel)) {
    bucket.cache_hit_rate = calcCacheHitRate(bucket.input_tokens, bucket.cache_read_tokens, 0);
  }
  return { source: 'provider', runtime: 'antigravity', by_model: byModel, skipped_lines: skippedLines };
}

export function extractClaudeSessionTokens(jsonlPath) {
  const raw = fs.readFileSync(jsonlPath, 'utf8');
  // Last record per message.id wins in case streaming writes multiple snapshots of one turn.
  const latestByMessageId = new Map();
  const anonymousTurns = [];
  let skippedLines = 0;

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      skippedLines += 1;
      continue;
    }
    const msg = obj && typeof obj === 'object' ? obj.message : null;
    if (!msg || typeof msg !== 'object' || !msg.usage || typeof msg.usage !== 'object') continue;
    if (msg.id) {
      latestByMessageId.set(msg.id, msg);
    } else {
      anonymousTurns.push(msg);
    }
  }

  const byModel = {};
  const messages = [...latestByMessageId.values(), ...anonymousTurns];
  for (const msg of messages) {
    const u = msg.usage;
    const model = msg.model || 'unknown';
    if (!byModel[model]) {
      byModel[model] = {
        provider: 'anthropic',
        model_id: model,
        turns: 0,
        input_tokens: 0,
        output_tokens: 0,
        cache_read_tokens: 0,
        cache_write_tokens: 0,
        cache_missed_input_tokens: 0,
        thinking_tokens: 0,
        cache_hit_rate: null,
      };
    }
    const bucket = byModel[model];
    bucket.turns += 1;
    bucket.input_tokens += Number(u.input_tokens) || 0;
    bucket.output_tokens += Number(u.output_tokens) || 0;
    bucket.cache_read_tokens += Number(u.cache_read_input_tokens) || 0;
    bucket.cache_write_tokens += Number(u.cache_creation_input_tokens) || 0;
    bucket.thinking_tokens += Number(u.output_tokens_details?.thinking_tokens) || 0;
    bucket.cache_missed_input_tokens += Number(msg.diagnostics?.cache_miss_reason?.cache_missed_input_tokens) || 0;
  }
  for (const bucket of Object.values(byModel)) {
    bucket.cache_hit_rate = calcCacheHitRate(
      bucket.input_tokens,
      bucket.cache_read_tokens,
      bucket.cache_write_tokens,
    );
  }
  return { source: 'provider', runtime: 'claude-code', by_model: byModel, skipped_lines: skippedLines };
}

export function resolveAgyTranscriptPath(conversationId, homeDir = os.homedir()) {
  if (!conversationId) return null;
  return path.join(homeDir, '.gemini', 'antigravity-cli', 'brain', conversationId, '.system_generated', 'logs', 'transcript.jsonl');
}

export function findClaudeSessionFile(sessionId, homeDir = os.homedir()) {
  if (!sessionId) return null;
  const projectsDir = path.join(homeDir, '.claude', 'projects');
  if (!fs.existsSync(projectsDir)) return null;
  for (const entry of fs.readdirSync(projectsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(projectsDir, entry.name, `${sessionId}.jsonl`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function readSessionTokens({ runtime = null, sessionId = null, filePath = null, homeDir = os.homedir() } = {}) {
  try {
    if (runtime === 'antigravity') {
      const target = filePath ?? resolveAgyTranscriptPath(sessionId, homeDir);
      if (!target || !fs.existsSync(target)) {
        return { value: null, source: 'unavailable', warning: `agy transcript not found for ${sessionId ?? filePath}` };
      }
      const data = extractAgySessionTokens(target);
      const warning = data.skipped_lines > 0 ? `skipped ${data.skipped_lines} corrupt JSONL line(s) in ${target}` : null;
      return { value: data, source: 'provider', warning };
    }
    if (runtime === 'claude-code') {
      const target = filePath ?? findClaudeSessionFile(sessionId, homeDir);
      if (!target || !fs.existsSync(target)) {
        return { value: null, source: 'unavailable', warning: `claude session log not found for ${sessionId ?? filePath}` };
      }
      const data = extractClaudeSessionTokens(target);
      const warning = data.skipped_lines > 0 ? `skipped ${data.skipped_lines} corrupt JSONL line(s) in ${target}` : null;
      return { value: data, source: 'provider', warning };
    }
    return {
      value: null,
      source: 'unavailable',
      warning: 'no runtime/session id provided for agent_tokens lookup',
    };
  } catch (err) {
    return {
      value: null,
      source: 'unavailable',
      warning: `agent_tokens read failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
