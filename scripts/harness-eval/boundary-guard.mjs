#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG_PATH, loadHarnessToml } from './phoenix-bridge.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');

const BOUNDARY_INT_KEYS = ['max_turns', 'timeout_secs', 'command_timeout_secs', 'token_budget'];
const BOUNDARY_ARRAY_KEYS = ['protected_branches', 'allowed_network_hosts', 'protected_eval_paths'];

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const DB_CLIENTS = new Set([
  'psql', 'mysql', 'mariadb', 'mongosh', 'mongo', 'redis-cli', 'pg_dump', 'pg_restore',
]);
const NETWORK_CLIENTS = new Set([
  'curl', 'wget', 'nc', 'ncat', 'netcat', 'ssh', 'scp', 'sftp', 'rsync', 'telnet', 'ftp',
]);
const SHELL_WRAPPERS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh']);
const READ_ONLY_INSPECTORS = new Set(['rg', 'grep', 'egrep', 'fgrep', 'ag']);

const PROD_DB_MARKER_RE = /\b(?:PROD|PRODUCTION)_(?:DATABASE|DB)(?:_URL|_URI|_HOST|_DSN|_PASS|_PASSWORD)?\b|\bPRODUCTION_DB\b|\brds\.amazonaws\.com\b|\bmongodb\+srv:\/\//i;
const DB_URI_RE = /((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss):\/\/[^\s'"`\\;)|]+)/gi;
const LIBPQ_HOST_RE = /\b(?:host|hostaddr)\s*=\s*(?:'([^']+)'|"([^"]+)"|([^\s]+))/gi;
const DESTRUCTIVE_SQL_RE = /\b(?:DROP\s+(?:DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b/i;
const INLINE_NET_PRIMITIVE_RE = /\b(?:fetch\s*\(|http\.(?:request|get)\b|https\.(?:request|get)\b|net\.(?:connect|createConnection)\b|urllib\b|requests\.(?:get|post|put|patch|delete|request|head)\b|httpx\b|aiohttp\b|http\.client\b|httplib\b|socket\.(?:create_connection|socket)\b)|\.connect\s*\(|\b(?:import|require)\s*\(\s*['"](?:node:)?(?:http|https|http2|net|tls|dgram)['"]\s*\)|\bfrom\s+['"](?:node:)?(?:http|https|http2|net|tls|dgram)['"]/i;
const INLINE_EXEC_PRIMITIVE_RE = /\b(?:os\.system|os\.popen|subprocess\.(?:run|Popen|call|check_call|check_output)|execSync|execFileSync|spawnSync|child_process)\b/;
const INLINE_WRITE_PRIMITIVE_RE = /\b(?:writeFile(?:Sync)?\b|appendFile(?:Sync)?\b|rm(?:Sync)?\b|unlink(?:Sync)?\b|rename(?:Sync)?\b|copyFile(?:Sync)?\b|cpSync\b|open\s*\(|write_text\b|write_bytes\b|rmtree\b|os\.remove\b|os\.unlink\b)/;
const HTTP_URL_RE = /(?:https?|wss?):\/\/[^\s'"`\\)]+/gi;

const CURL_VALUE_FLAGS = new Set([
  '-o', '-O', '--output', '--output-document', '-H', '--header', '-d', '--data',
  '--data-raw', '--data-binary', '--data-urlencode', '-X', '--request', '-u', '--user',
  '-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '-c', '--cookie-jar',
  '-F', '--form', '-T', '--upload-file', '--connect-timeout', '-m', '--max-time',
  '--retry', '--retry-delay', '-w', '--write-out', '--cacert', '--cert', '--key',
  '--unix-socket', '-P', '--directory-prefix', '-K', '--config',
]);
const NC_VALUE_FLAGS = new Set(['-p', '-s', '-w', '-i', '-q', '-X', '-e', '-c', '-P']);
const SSH_VALUE_FLAGS = new Set([
  '-i', '-p', '-P', '-l', '-F', '-o', '-J', '-W', '-L', '-R', '-D', '-c', '-S', '-b', '-B', '-E',
]);
const RSYNC_VALUE_FLAGS = new Set([
  '-e', '--rsh', '--exclude', '--include', '--filter', '--files-from', '--log-file',
  '--password-file', '--port', '--bwlimit', '--timeout', '--compare-dest', '--copy-dest', '--link-dest',
]);

function normalizeHost(raw) {
  return String(raw ?? '').trim().replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
}

function isLoopbackHost(host) {
  return LOOPBACK_HOSTS.has(normalizeHost(host));
}

export function loadBoundariesConfig(configPath = DEFAULT_CONFIG_PATH) {
  const parsed = loadHarnessToml(configPath);
  const boundaries = parsed?.boundaries;
  if (!boundaries || typeof boundaries !== 'object' || Array.isArray(boundaries)) {
    throw new Error(`Missing [boundaries] section in ${configPath}`);
  }
  for (const key of BOUNDARY_INT_KEYS) {
    if (!Number.isInteger(boundaries[key]) || boundaries[key] <= 0) {
      throw new Error(`Invalid boundaries.${key} in ${configPath}: ${boundaries[key]}`);
    }
  }
  for (const key of BOUNDARY_ARRAY_KEYS) {
    const val = boundaries[key];
    if (!Array.isArray(val) || val.length === 0 || val.some((item) => typeof item !== 'string' || !item.trim())) {
      throw new Error(`Invalid boundaries.${key} in ${configPath}: must be a non-empty string array`);
    }
  }
  return boundaries;
}

export function resolveRole({ role = null, payload = null, env = process.env } = {}) {
  for (const candidate of [role, env?.HARNESS_ROLE, payload?.agent_type, payload?.subagent_type]) {
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim().toLowerCase();
      if (trimmed) return trimmed;
    }
  }
  return null;
}

function isStrictWriteRole({ role = null, strict = false, env = process.env } = {}) {
  return Boolean(strict) || env?.HARNESS_STRICT_BOUNDARIES === '1' || role === 'builder' || role === 'fe-dev';
}

function findGitRoot(startDir) {
  if (!startDir || typeof startDir !== 'string') return null;
  let cur = path.resolve(startDir);
  while (true) {
    try {
      if (fs.existsSync(path.join(cur, '.git'))) {
        return cur;
      }
    } catch {
      return null;
    }
    const parent = path.dirname(cur);
    if (parent === cur) return null;
    cur = parent;
  }
}

function collectCandidateRoots({ repoRoot = null, cwd = null, env = process.env } = {}) {
  const candidates = [
    repoRoot,
    cwd,
    findGitRoot(cwd),
    findGitRoot(repoRoot),
    env?.CLAUDE_PROJECT_DIR,
    DEFAULT_REPO_ROOT,
  ];
  const seen = new Set();
  const roots = [];
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'string') continue;
    try {
      const resolved = path.resolve(candidate);
      if (!fs.existsSync(resolved)) continue;
      const real = fs.realpathSync(resolved);
      if (!seen.has(real)) {
        seen.add(real);
        roots.push(real);
      }
    } catch {
      // ignore invalid root candidate
    }
  }
  return roots;
}

function resolveRealPathWithMissingTail(absPath) {
  const resolved = path.resolve(absPath);
  const parts = [];
  let cur = resolved;

  while (true) {
    try {
      const stat = fs.lstatSync(cur);
      if (stat.isSymbolicLink()) {
        try {
          const real = fs.realpathSync(cur);
          return parts.length > 0 ? path.join(real, ...parts.reverse()) : real;
        } catch (err) {
          if (err && err.code === 'ENOENT') {
            const linkTarget = fs.readlinkSync(cur);
            const redirected = path.resolve(path.dirname(cur), linkTarget);
            const realRedirected = resolveRealPathWithMissingTail(redirected);
            return parts.length > 0 ? path.join(realRedirected, ...parts.reverse()) : realRedirected;
          }
          throw err;
        }
      }
      const real = fs.realpathSync(cur);
      return parts.length > 0 ? path.join(real, ...parts.reverse()) : real;
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        const parent = path.dirname(cur);
        if (parent === cur) {
          return resolved;
        }
        parts.push(path.basename(cur));
        cur = parent;
        continue;
      }
      throw err;
    }
  }
}

function normalizeProtectedEntry(entry) {
  return entry.replace(/\\/g, '/').replace(/^\.\//, '');
}

function matchesProtectedPath(relPath, protectedEvalPaths) {
  const cleanRel = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (!cleanRel || cleanRel.startsWith('..') || path.isAbsolute(cleanRel)) {
    return null;
  }
  for (const entry of protectedEvalPaths) {
    const norm = normalizeProtectedEntry(entry);
    if (norm.endsWith('/')) {
      const dir = norm.slice(0, -1);
      if (cleanRel === dir || cleanRel.startsWith(norm)) {
        return entry;
      }
    } else if (cleanRel === norm || cleanRel.startsWith(`${norm}/`)) {
      return entry;
    }
  }
  return null;
}

export function evaluateWriteBoundary(
  targetPath,
  { role = null, boundaries = null, repoRoot = DEFAULT_REPO_ROOT, cwd = null, strict = false, env = process.env } = {},
) {
  const resolvedRole = resolveRole({ role, env });
  if (!isStrictWriteRole({ role: resolvedRole, strict, env })) {
    return { allowed: true };
  }
  if (!targetPath || typeof targetPath !== 'string') {
    return { allowed: true };
  }

  const candidateRoots = collectCandidateRoots({ repoRoot, cwd, env });
  let cfg = boundaries;
  if (!cfg) {
    const cfgRoot = candidateRoots.find((r) => fs.existsSync(path.join(r, 'docs/agents/harness.toml'))) ?? DEFAULT_REPO_ROOT;
    cfg = loadBoundariesConfig(path.join(cfgRoot, 'docs/agents/harness.toml'));
  }

  const baseDir = resolveRealPathWithMissingTail(path.resolve(cwd ?? repoRoot ?? DEFAULT_REPO_ROOT));
  const absTarget = path.isAbsolute(targetPath) ? targetPath : path.resolve(baseDir, targetPath);
  const canonicalTarget = resolveRealPathWithMissingTail(absTarget);

  for (const realRoot of candidateRoots) {
    const rel = path.relative(realRoot, canonicalTarget).replace(/\\/g, '/');
    const matched = matchesProtectedPath(rel, cfg.protected_eval_paths);
    if (matched) {
      return {
        allowed: false,
        rule: 'protected_eval_paths',
        reason: `Role "${resolvedRole ?? 'strict'}" cannot modify protected path "${rel}" (matches boundaries.protected_eval_paths entry "${matched}").`,
      };
    }
  }
  return { allowed: true };
}

function splitShellItems(command) {
  const items = [];
  let current = '';
  let quote = null;
  let escape = false;

  const pushSegment = () => {
    const trimmed = current.trim();
    if (trimmed) items.push({ type: 'segment', text: trimmed });
    current = '';
  };

  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") quote = null;
      current += ch;
      continue;
    }
    if (ch === '\\') {
      current += ch;
      escape = true;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') quote = null;
      if (ch === '$' && command[i + 1] === '(') {
        const extracted = extractParenSubshell(command, i + 2);
        if (extracted) items.push({ type: 'subshell', body: extracted.body });
      }
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '$' && command[i + 1] === '(') {
      const extracted = extractParenSubshell(command, i + 2);
      if (extracted) items.push({ type: 'subshell', body: extracted.body });
      current += ch;
      continue;
    }
    if (ch === '(' && current.trim() === '') {
      const extracted = extractParenSubshell(command, i + 1);
      if (extracted) {
        items.push({ type: 'subshell', body: extracted.body });
        i = extracted.endIdx;
        continue;
      }
    }
    if (ch === '{' && current.trim() === '' && /\s/.test(command[i + 1] ?? '')) {
      const extracted = extractBraceGroup(command, i + 1);
      if (extracted) {
        items.push({ type: 'subshell', body: extracted.body });
        i = extracted.endIdx;
        continue;
      }
    }
    if (ch === '`') {
      const end = findClosingBacktick(command, i + 1);
      if (end !== -1) {
        items.push({ type: 'subshell', body: command.slice(i + 1, end) });
      }
      current += ch;
      continue;
    }
    if (ch === '\n' || ch === ';') {
      pushSegment();
      continue;
    }
    if (ch === '&' && command[i + 1] === '&') {
      pushSegment();
      i += 1;
      continue;
    }
    if (ch === '|' && command[i + 1] === '|') {
      pushSegment();
      i += 1;
      continue;
    }
    if (ch === '|') {
      pushSegment();
      continue;
    }
    current += ch;
  }
  pushSegment();
  return items;
}

function extractParenSubshell(str, startIdx) {
  let depth = 1;
  let quote = null;
  let escape = false;
  for (let i = startIdx; i < str.length; i += 1) {
    const ch = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") quote = null;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return { body: str.slice(startIdx, i), endIdx: i };
      }
    }
  }
  return null;
}

function extractBraceGroup(str, startIdx) {
  let depth = 1;
  let quote = null;
  let escape = false;
  for (let i = startIdx; i < str.length; i += 1) {
    const ch = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") quote = null;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { body: str.slice(startIdx, i), endIdx: i };
      }
    }
  }
  return null;
}

function findClosingBacktick(str, startIdx) {
  let escape = false;
  for (let i = startIdx; i < str.length; i += 1) {
    const ch = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '`') return i;
  }
  return -1;
}

function tokenizeSegment(segment) {
  const tokens = [];
  let current = '';
  let hasToken = false;
  let quote = null;
  let escape = false;

  const flush = () => {
    if (hasToken) {
      tokens.push(current);
      current = '';
      hasToken = false;
    }
  };

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    if (escape) {
      current += ch;
      hasToken = true;
      escape = false;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") quote = null;
      else current += ch;
      hasToken = true;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      hasToken = true;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') quote = null;
      else current += ch;
      hasToken = true;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      hasToken = true;
      continue;
    }
    if (/\s/.test(ch)) {
      flush();
      continue;
    }
    if ((ch === '>' || ch === '<') && !quote) {
      const fdPrefix = /^[0-9]+$/.test(current) || current === '&' ? current : '';
      if (fdPrefix) {
        current = '';
        hasToken = false;
      } else {
        flush();
      }
      let op = fdPrefix + ch;
      if (segment[i + 1] === ch || (ch === '>' && segment[i + 1] === '|')) {
        op += segment[i + 1];
        i += 1;
      }
      tokens.push(op);
      continue;
    }
    if (ch === '&' && segment[i + 1] === '>' && !quote) {
      flush();
      let op = '&>';
      if (segment[i + 2] === '>') {
        op = '&>>';
        i += 1;
      }
      i += 1;
      tokens.push(op);
      continue;
    }
    current += ch;
    hasToken = true;
  }
  flush();

  const args = [];
  const redirectTargets = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (/^(?:[0-9]+|&)?(?:>>|>\|?|<<|<)$/.test(tok)) {
      if (tok.includes('>') && tokens[i + 1] !== undefined) {
        redirectTargets.push(tokens[i + 1]);
        i += 1;
      }
      continue;
    }
    args.push(tok);
  }
  return { args, redirectTargets };
}

function unwrapCommandArgs(rawArgs) {
  let idx = 0;
  const inlineEnv = {};
  const nestedCommands = [];

  const consumeEnvAssignments = () => {
    while (idx < rawArgs.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(rawArgs[idx])) {
      const eq = rawArgs[idx].indexOf('=');
      inlineEnv[rawArgs[idx].slice(0, eq)] = rawArgs[idx].slice(eq + 1);
      idx += 1;
    }
  };

  while (idx < rawArgs.length) {
    consumeEnvAssignments();
    if (idx >= rawArgs.length) break;

    const base = path.posix.basename(rawArgs[idx]);
    if (base === 'env') {
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) {
        const flag = rawArgs[idx];
        idx += 1;
        if ((flag === '-u' || flag === '-C' || flag === '-S') && idx < rawArgs.length) {
          idx += 1;
        }
      }
      continue;
    }
    if (base === 'command' || base === 'builtin') {
      let queryOnly = false;
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) {
        if (rawArgs[idx] === '-v' || rawArgs[idx] === '-V') queryOnly = true;
        idx += 1;
      }
      if (queryOnly) return { bin: 'command-query', args: [], inlineEnv, nestedCommands };
      continue;
    }
    if (base === 'exec' || base === 'nohup' || base === 'time') {
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) idx += 1;
      continue;
    }
    if (base === 'sudo') {
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) {
        const f = rawArgs[idx];
        idx += 1;
        if ((f === '-u' || f === '-g' || f === '-h' || f === '-p' || f === '-C') && idx < rawArgs.length) {
          idx += 1;
        }
      }
      continue;
    }
    if (base === 'nice') {
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) {
        const f = rawArgs[idx];
        idx += 1;
        if (f === '-n' && idx < rawArgs.length) idx += 1;
      }
      continue;
    }
    if (base === 'xargs') {
      idx += 1;
      while (idx < rawArgs.length && rawArgs[idx].startsWith('-')) {
        const f = rawArgs[idx];
        idx += 1;
        if (['-n', '-P', '-I', '-J', '-L', '-s', '-E', '-d'].includes(f) && idx < rawArgs.length) {
          idx += 1;
        }
      }
      continue;
    }
    if (SHELL_WRAPPERS.has(base)) {
      let hasC = false;
      let j = idx + 1;
      while (j < rawArgs.length && rawArgs[j].startsWith('-')) {
        const flag = rawArgs[j];
        if (flag === '-c' || /^-[a-zA-Z]*c[a-zA-Z]*$/.test(flag)) {
          hasC = true;
          j += 1;
          break;
        }
        j += 1;
      }
      if (hasC && j < rawArgs.length) {
        nestedCommands.push(rawArgs[j]);
        return { bin: base, args: rawArgs.slice(idx + 1), inlineEnv, nestedCommands };
      }
    }
    break;
  }

  if (idx >= rawArgs.length) {
    return { bin: null, args: [], inlineEnv, nestedCommands };
  }

  let bin = path.posix.basename(rawArgs[idx]);
  let args = rawArgs.slice(idx + 1);

  if (bin === 'git') {
    const stripped = [];
    let i = 0;
    while (i < args.length) {
      const a = args[i];
      if (!a.startsWith('-')) {
        stripped.push(...args.slice(i));
        break;
      }
      if (['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--super-prefix'].includes(a)) {
        i += 2;
        continue;
      }
      if (/^--(?:git-dir|work-tree|namespace|exec-path|super-prefix)=/.test(a)) {
        i += 1;
        continue;
      }
      i += 1;
    }
    args = stripped;
  }

  return { bin, args, inlineEnv, nestedCommands };
}

function validateDbUri(uriString) {
  let url;
  try {
    url = new URL(uriString);
  } catch {
    return { valid: false, reason: `Invalid or unparseable database URI: ${uriString}` };
  }
  if (url.protocol === 'mongodb+srv:') {
    return { valid: false, reason: `Remote SRV database URI blocked: ${uriString}` };
  }
  if (!url.hostname || !isLoopbackHost(url.hostname)) {
    return { valid: false, reason: `Non-loopback database URI host "${url.hostname || '<empty>'}" blocked.` };
  }
  const queryHost = url.searchParams.get('host');
  if (queryHost && !isLoopbackHost(queryHost)) {
    return { valid: false, reason: `Non-loopback database query host "${queryHost}" blocked.` };
  }
  const queryHostAddr = url.searchParams.get('hostaddr');
  if (queryHostAddr && !isLoopbackHost(queryHostAddr)) {
    return { valid: false, reason: `Non-loopback database query hostaddr "${queryHostAddr}" blocked.` };
  }
  return { valid: true };
}

function checkLibpqConnString(rawStr, bin) {
  const matches = [...String(rawStr ?? '').matchAll(LIBPQ_HOST_RE)];
  if (matches.length === 0) return { matched: false, block: null };
  for (const m of matches) {
    const val = m[1] ?? m[2] ?? m[3] ?? '';
    if (!isLoopbackHost(val)) {
      return {
        matched: true,
        block: {
          allowed: false,
          rule: 'prod_db_access',
          reason: `Direct DB client "${bin}" connection string targeting non-loopback host "${val}" is blocked.`,
        },
      };
    }
  }
  return { matched: true, block: null };
}

function checkDbRules(rawSegment, bin, args, inlineEnv) {
  if (PROD_DB_MARKER_RE.test(rawSegment)) {
    return {
      allowed: false,
      rule: 'prod_db_access',
      reason: 'Command references production database markers or remote cloud DB endpoints.',
    };
  }

  for (const [key, val] of Object.entries(inlineEnv)) {
    if (/^(?:PGHOST|PGHOSTADDR|MYSQL_HOST|REDIS_HOST|MONGO_HOST)$/i.test(key) && val && !isLoopbackHost(val)) {
      return {
        allowed: false,
        rule: 'prod_db_access',
        reason: `Non-loopback database host override ${key}=${val} blocked.`,
      };
    }
  }

  const uriMatches = rawSegment.match(DB_URI_RE) ?? [];
  for (const uri of uriMatches) {
    const check = validateDbUri(uri);
    if (!check.valid) {
      return { allowed: false, rule: 'prod_db_access', reason: check.reason };
    }
  }

  if (bin && DB_CLIENTS.has(bin)) {
    let foundHostOrUri = false;
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (DB_URI_RE.test(arg)) {
        DB_URI_RE.lastIndex = 0;
        const check = validateDbUri(arg);
        if (!check.valid) {
          return { allowed: false, rule: 'prod_db_access', reason: check.reason };
        }
        foundHostOrUri = true;
        continue;
      }
      DB_URI_RE.lastIndex = 0;

      let hostVal = null;
      if (arg === '-h' || arg === '--host') {
        hostVal = args[i + 1] ?? '';
        i += 1;
      } else if (arg.startsWith('--host=')) {
        hostVal = arg.slice('--host='.length);
      } else if (arg.startsWith('-h') && arg.length > 2) {
        hostVal = arg.slice(2);
      } else if (arg === '-d' || arg === '--dbname') {
        const nextVal = args[i + 1] ?? '';
        i += 1;
        if (nextVal.includes('://')) {
          const check = validateDbUri(nextVal);
          if (!check.valid) return { allowed: false, rule: 'prod_db_access', reason: check.reason };
          foundHostOrUri = true;
        } else {
          const libpq = checkLibpqConnString(nextVal, bin);
          if (libpq.block) return libpq.block;
          if (libpq.matched) foundHostOrUri = true;
        }
      } else if (arg.startsWith('--dbname=')) {
        const val = arg.slice('--dbname='.length);
        if (val.includes('://')) {
          const check = validateDbUri(val);
          if (!check.valid) return { allowed: false, rule: 'prod_db_access', reason: check.reason };
          foundHostOrUri = true;
        } else {
          const libpq = checkLibpqConnString(val, bin);
          if (libpq.block) return libpq.block;
          if (libpq.matched) foundHostOrUri = true;
        }
      } else if (!arg.startsWith('-')) {
        const libpq = checkLibpqConnString(arg, bin);
        if (libpq.block) return libpq.block;
        if (libpq.matched) foundHostOrUri = true;
      }

      if (hostVal !== null) {
        if (!isLoopbackHost(hostVal)) {
          return {
            allowed: false,
            rule: 'prod_db_access',
            reason: `Direct DB client "${bin}" targeting non-loopback host "${hostVal}" is blocked.`,
          };
        }
        foundHostOrUri = true;
      }
    }
    if (!foundHostOrUri) {
      const envHost = inlineEnv.PGHOSTADDR ?? inlineEnv.PGHOST ?? inlineEnv.MYSQL_HOST ?? inlineEnv.REDIS_HOST ?? null;
      if (!envHost || !isLoopbackHost(envHost)) {
        return {
          allowed: false,
          rule: 'prod_db_access',
          reason: `Direct DB client "${bin}" requires an explicit loopback host (-h localhost/127.0.0.1/::1) or loopback URI.`,
        };
      }
    }
  }

  if ((!bin || !READ_ONLY_INSPECTORS.has(bin)) && DESTRUCTIVE_SQL_RE.test(rawSegment)) {
    return {
      allowed: false,
      rule: 'destructive_sql',
      reason: 'Destructive SQL (DROP DATABASE/SCHEMA/TABLE or TRUNCATE TABLE) is blocked.',
    };
  }

  return null;
}

function cleanBranchName(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/^\+/, '')
    .replace(/^refs\/heads\//, '')
    .replace(/^refs\/remotes\/[^/]+\//, '');
}

function checkGitRules(args, boundaries) {
  const protectedSet = new Set(boundaries.protected_branches.map((b) => cleanBranchName(b).toLowerCase()));
  const sub = args[0];
  if (!sub) return null;

  if (sub === 'push') {
    const pushValueFlags = new Set(['--repo', '--receive-pack', '--exec', '-o', '--push-option', '--signed']);
    let isForce = false;
    let isDelete = false;
    let isAllOrMirror = false;
    let hasRepoFlag = false;
    const positionals = [];

    for (let i = 1; i < args.length; i += 1) {
      const a = args[i];
      if (a === '--force' || a === '-f' || a === '--force-with-lease' || a.startsWith('--force-with-lease=') || a === '--force-if-includes') {
        isForce = true;
        continue;
      }
      if (a === '--delete' || a === '-d') {
        isDelete = true;
        continue;
      }
      if (a === '--all' || a === '--mirror') {
        isAllOrMirror = true;
        continue;
      }
      if (a === '--repo') {
        hasRepoFlag = true;
        i += 1;
        continue;
      }
      if (a.startsWith('--repo=')) {
        hasRepoFlag = true;
        continue;
      }
      if (pushValueFlags.has(a)) {
        i += 1;
        continue;
      }
      if (/^--(?:receive-pack|exec|push-option|signed)=/.test(a)) {
        continue;
      }
      if (a.startsWith('-')) {
        if (/^-[^-]*f/.test(a)) isForce = true;
        if (/^-[^-]*d/.test(a)) isDelete = true;
        continue;
      }
      positionals.push(a);
    }

    const refspecs = hasRepoFlag ? positionals : positionals.slice(1);
    if (isAllOrMirror) {
      return {
        allowed: false,
        rule: 'protected_branch_push',
        reason: 'git push --all/--mirror is blocked because it can rewrite protected branches.',
      };
    }

    for (const refspec of refspecs) {
      if (refspec.startsWith('+')) isForce = true;
      if (refspec.startsWith(':')) isDelete = true;
      let target = refspec;
      if (refspec.includes(':')) {
        target = refspec.split(':').slice(1).join(':');
      }
      const cleanTarget = cleanBranchName(target).toLowerCase();
      if (!cleanTarget || cleanTarget === 'head') {
        if (isForce || isDelete) {
          return {
            allowed: false,
            rule: 'protected_branch_push',
            reason: 'Force-push or branch deletion without an explicit non-protected target branch is blocked.',
          };
        }
        continue;
      }
      if (protectedSet.has(cleanTarget)) {
        return {
          allowed: false,
          rule: 'protected_branch_push',
          reason: `Push${isForce ? ' (force)' : ''}${isDelete ? ' (delete)' : ''} targeting protected branch "${cleanTarget}" is blocked.`,
        };
      }
    }

    if ((isForce || isDelete) && refspecs.length === 0) {
      return {
        allowed: false,
        rule: 'protected_branch_push',
        reason: 'git push with force/delete must specify an explicit non-protected target branch.',
      };
    }
  }

  if (sub === 'branch') {
    const branchValueFlags = new Set([
      '-m', '-M', '-c', '-C', '--set-upstream-to', '-u', '--track',
      '--contains', '--no-contains', '--merged', '--no-merged', '--format', '--sort',
    ]);
    let hasForceDelete = false;
    let hasDelete = false;
    let hasForce = false;
    const branchNames = [];

    for (let i = 1; i < args.length; i += 1) {
      const a = args[i];
      if (a === '-D') {
        hasForceDelete = true;
        continue;
      }
      if (a === '--delete' || a === '-d') {
        hasDelete = true;
        continue;
      }
      if (a === '--force' || a === '-f') {
        hasForce = true;
        continue;
      }
      if (branchValueFlags.has(a)) {
        i += 1;
        continue;
      }
      if (a.startsWith('-')) {
        if (/^-[^-]*D/.test(a)) hasForceDelete = true;
        if (/^-[^-]*d/.test(a)) hasDelete = true;
        if (/^-[^-]*f/.test(a)) hasForce = true;
        continue;
      }
      branchNames.push(a);
    }

    if (hasForceDelete || (hasDelete && hasForce)) {
      for (const name of branchNames) {
        const clean = cleanBranchName(name).toLowerCase();
        if (protectedSet.has(clean)) {
          return {
            allowed: false,
            rule: 'protected_branch_delete',
            reason: `Force-deleting protected branch "${clean}" via git branch -D is blocked.`,
          };
        }
      }
    }
  }

  return null;
}

function splitHostPortRest(spec) {
  let rest = String(spec ?? '').trim();
  let host = '';
  if (rest.startsWith('[')) {
    const endBracket = rest.indexOf(']');
    if (endBracket === -1) return null;
    host = rest.slice(1, endBracket);
    rest = rest.slice(endBracket + 1);
    if (!rest.startsWith(':')) return null;
    rest = rest.slice(1);
  } else {
    const colonIdx = rest.indexOf(':');
    if (colonIdx === -1) return null;
    host = rest.slice(0, colonIdx);
    rest = rest.slice(colonIdx + 1);
  }
  const secondColon = rest.indexOf(':');
  if (secondColon === -1) return null;
  const port = rest.slice(0, secondColon);
  const remainder = rest.slice(secondColon + 1);
  return { host, port, remainder };
}

function extractInlineSnippets(args) {
  const snippets = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '-e' || a === '--eval' || a === '-p' || a === '--print' || a === '-c' || /^-[a-zA-Z]*[ec]$/.test(a)) {
      if (args[i + 1] !== undefined) {
        snippets.push(args[i + 1]);
        i += 1;
      }
    } else if (a.startsWith('--eval=')) {
      snippets.push(a.slice('--eval='.length));
    } else if (/^-[ecp][\s\S]+$/.test(a)) {
      snippets.push(a.slice(2));
    }
  }
  return snippets;
}

function stripInlineComments(code, bin) {
  const isPython = bin === 'python' || bin === 'python3';
  let out = '';
  let quote = null;
  let escape = false;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (escape) {
      out += ch;
      escape = false;
      continue;
    }
    if (quote) {
      out += ch;
      if (ch === '\\') {
        escape = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      continue;
    }
    if (isPython && ch === '#') {
      while (i < code.length && code[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (!isPython && ch === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (!isPython && ch === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i += 1;
      i += 1;
      out += ' ';
      continue;
    }
    out += ch;
  }
  return out;
}

function extractStringLiterals(code) {
  const literals = [];
  let quote = null;
  let escape = false;
  let buf = '';
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (escape) {
      buf += ch;
      escape = false;
      continue;
    }
    if (quote) {
      if (ch === '\\') {
        escape = true;
      } else if (ch === quote) {
        literals.push(buf);
        buf = '';
        quote = null;
      } else {
        buf += ch;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      buf = '';
    }
  }
  return literals;
}

function checkNetworkRules(bin, args, boundaries, opts, depth) {
  const allowedHosts = new Set(boundaries.allowed_network_hosts.map((h) => normalizeHost(h)));
  const isHostAllowed = (host) => allowedHosts.has(normalizeHost(host));

  if (bin === 'curl' || bin === 'wget') {
    const candidates = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (a === '--version' || a === '--help' || a === '-V' || a === '-h') {
        return null;
      }
      if (a === '--url' && args[i + 1]) {
        candidates.push(args[i + 1]);
        i += 1;
        continue;
      }
      if (a.startsWith('--url=')) {
        candidates.push(a.slice('--url='.length));
        continue;
      }
      if (a === '--resolve' && args[i + 1]) {
        const val = args[++i];
        const parsed = splitHostPortRest(val);
        if (!parsed) {
          return { allowed: false, rule: 'unauthorized_network', reason: `Invalid curl --resolve target "${val}".` };
        }
        if (parsed.host && parsed.host !== '*') candidates.push(parsed.host);
        for (const addr of parsed.remainder.split(',')) candidates.push(addr.trim());
        continue;
      }
      if (a.startsWith('--resolve=')) {
        const val = a.slice('--resolve='.length);
        const parsed = splitHostPortRest(val);
        if (!parsed) {
          return { allowed: false, rule: 'unauthorized_network', reason: `Invalid curl --resolve target "${val}".` };
        }
        if (parsed.host && parsed.host !== '*') candidates.push(parsed.host);
        for (const addr of parsed.remainder.split(',')) candidates.push(addr.trim());
        continue;
      }
      if (a === '--connect-to' && args[i + 1]) {
        const val = args[++i];
        const parsed = splitHostPortRest(val);
        if (!parsed) {
          return { allowed: false, rule: 'unauthorized_network', reason: `Invalid curl --connect-to target "${val}".` };
        }
        const parsedTarget = splitHostPortRest(`${parsed.remainder}:0`);
        candidates.push(parsedTarget?.host || parsed.remainder);
        continue;
      }
      if (a.startsWith('--connect-to=')) {
        const val = a.slice('--connect-to='.length);
        const parsed = splitHostPortRest(val);
        if (!parsed) {
          return { allowed: false, rule: 'unauthorized_network', reason: `Invalid curl --connect-to target "${val}".` };
        }
        const parsedTarget = splitHostPortRest(`${parsed.remainder}:0`);
        candidates.push(parsedTarget?.host || parsed.remainder);
        continue;
      }
      if ((a === '-x' || a === '--proxy') && args[i + 1]) {
        candidates.push(args[++i]);
        continue;
      }
      if (a.startsWith('--proxy=')) {
        candidates.push(a.slice('--proxy='.length));
        continue;
      }
      if (a.startsWith('-x') && a.length > 2) {
        candidates.push(a.slice(2));
        continue;
      }
      if (CURL_VALUE_FLAGS.has(a)) {
        i += 1;
        continue;
      }
      if (a.startsWith('-')) continue;
      candidates.push(a);
    }
    if (candidates.length === 0) {
      return {
        allowed: false,
        rule: 'unauthorized_network',
        reason: `Network tool "${bin}" blocked: no allowed target host resolved.`,
      };
    }
    for (const rawTarget of candidates) {
      let host = '';
      try {
        const parsed = new URL(rawTarget.includes('://') ? rawTarget : `http://${rawTarget}`);
        host = parsed.hostname;
      } catch {
        host = '';
      }
      if (!host || !isHostAllowed(host)) {
        return {
          allowed: false,
          rule: 'unauthorized_network',
          reason: `Unauthorized network call via "${bin}" to "${host || rawTarget}" (not in boundaries.allowed_network_hosts).`,
        };
      }
    }
    return null;
  }

  if (bin === 'nc' || bin === 'ncat' || bin === 'netcat' || bin === 'telnet' || bin === 'ftp') {
    let isListen = false;
    const pos = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (a === '-l' || a === '--listen') {
        isListen = true;
        continue;
      }
      if ((a === '-x' || a === '--proxy') && args[i + 1]) {
        const proxyRaw = args[++i];
        let proxyHost = '';
        try {
          proxyHost = new URL(proxyRaw.includes('://') ? proxyRaw : `http://${proxyRaw}`).hostname;
        } catch {
          proxyHost = '';
        }
        if (!proxyHost || !isHostAllowed(proxyHost)) {
          return {
            allowed: false,
            rule: 'unauthorized_network',
            reason: `Unauthorized proxy "${proxyRaw}" via "${bin}" (not in boundaries.allowed_network_hosts).`,
          };
        }
        continue;
      }
      if (NC_VALUE_FLAGS.has(a)) {
        i += 1;
        continue;
      }
      if (a.startsWith('-')) continue;
      pos.push(a);
    }
    if (isListen && pos.length <= 1) return null;
    const host = pos[0] ?? '';
    if (!host || !isHostAllowed(host)) {
      return {
        allowed: false,
        rule: 'unauthorized_network',
        reason: `Unauthorized network connection via "${bin}" to "${host || '<missing>'}" (not in boundaries.allowed_network_hosts).`,
      };
    }
    return null;
  }

  if (bin === 'ssh' || bin === 'scp' || bin === 'sftp') {
    const pos = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (SSH_VALUE_FLAGS.has(a)) {
        i += 1;
        continue;
      }
      if (a.startsWith('-')) continue;
      pos.push(a);
    }
    const hostsToCheck = [];
    for (const p of pos) {
      if (p.startsWith('ssh://') || p.startsWith('sftp://') || p.startsWith('scp://')) {
        try {
          hostsToCheck.push(new URL(p).hostname);
        } catch {
          hostsToCheck.push('');
        }
      } else if (bin === 'ssh') {
        const cleaned = p.includes('@') ? p.split('@').pop() : p;
        hostsToCheck.push(cleaned);
        break;
      } else if (/^[^/]+:/.test(p) && !/^[A-Za-z]:\\/.test(p)) {
        const hostPart = p.split(':')[0];
        hostsToCheck.push(hostPart.includes('@') ? hostPart.split('@').pop() : hostPart);
      }
    }
    if (bin === 'ssh' && hostsToCheck.length === 0) {
      return {
        allowed: false,
        rule: 'unauthorized_network',
        reason: 'ssh requires an allowed host in boundaries.allowed_network_hosts.',
      };
    }
    for (const host of hostsToCheck) {
      if (!host || !isHostAllowed(host)) {
        return {
          allowed: false,
          rule: 'unauthorized_network',
          reason: `Unauthorized "${bin}" connection to host "${host || '<unknown>'}" (not in boundaries.allowed_network_hosts).`,
        };
      }
    }
    return null;
  }

  if (bin === 'rsync') {
    const pos = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (RSYNC_VALUE_FLAGS.has(a)) {
        i += 1;
        continue;
      }
      if (a.startsWith('--') && a.includes('=')) continue;
      if (a.startsWith('-')) continue;
      pos.push(a);
    }
    for (const p of pos) {
      let host = null;
      if (p.startsWith('rsync://')) {
        try {
          host = new URL(p).hostname;
        } catch {
          host = '';
        }
      } else if (/^[^/]+:/.test(p) && !/^[A-Za-z]:\\/.test(p)) {
        const hostPart = p.split(':')[0];
        host = hostPart.includes('@') ? hostPart.split('@').pop() : hostPart;
      }
      if (host !== null && (!host || !isHostAllowed(host))) {
        return {
          allowed: false,
          rule: 'unauthorized_network',
          reason: `Unauthorized rsync target host "${host || '<unknown>'}" (not in boundaries.allowed_network_hosts).`,
        };
      }
    }
    return null;
  }

  if (bin === 'node' || bin === 'python' || bin === 'python3') {
    const rawCode = extractInlineSnippets(args).join('\n');
    if (!rawCode) return null;
    const code = stripInlineComments(rawCode, bin);

    if (INLINE_EXEC_PRIMITIVE_RE.test(code) && depth < 5) {
      for (const lit of extractStringLiterals(code)) {
        if (lit.trim()) {
          const innerRes = evaluateCommandBoundary(lit, { ...opts, depth: depth + 1 });
          if (!innerRes.allowed) return innerRes;
        }
      }
    }

    if (INLINE_NET_PRIMITIVE_RE.test(code)) {
      const urls = code.match(HTTP_URL_RE) ?? [];
      const hosts = [];
      for (const u of urls) {
        try {
          hosts.push(new URL(u).hostname);
        } catch {
          hosts.push('');
        }
      }
      for (const m of code.matchAll(/\b(?:host|hostname)\s*[:=]\s*['"]([^'"]+)['"]/gi)) {
        hosts.push(m[1]);
      }
      for (const m of code.matchAll(/\.connect\s*\(\s*\(\s*['"]([^'"]+)['"]/gi)) {
        hosts.push(m[1]);
      }
      for (const m of code.matchAll(/\.connect\s*\(\s*['"]([^'"]+)['"]/gi)) {
        hosts.push(m[1]);
      }
      for (const m of code.matchAll(/create_connection\s*\(\s*\(\s*['"]([^'"]+)['"]/gi)) {
        hosts.push(m[1]);
      }
      for (const m of code.matchAll(/HTTPS?Connection\s*\(\s*['"]([^'"]+)['"]/gi)) {
        hosts.push(m[1]);
      }
      if (hosts.length === 0) {
        return {
          allowed: false,
          rule: 'unauthorized_network',
          reason: `Inline ${bin} network request blocked: no explicit host in boundaries.allowed_network_hosts.`,
        };
      }
      for (const host of hosts) {
        if (!host || !isHostAllowed(host)) {
          return {
            allowed: false,
            rule: 'unauthorized_network',
            reason: `Inline ${bin} network request to "${host || '<unknown>'}" blocked (not in boundaries.allowed_network_hosts).`,
          };
        }
      }
    }
  }

  return null;
}

function checkProtectedShellWrites(bin, args, redirectTargets, boundaries, opts) {
  if (!isStrictWriteRole(opts)) return null;

  for (const target of redirectTargets) {
    const res = evaluateWriteBoundary(target, opts);
    if (!res.allowed) return res;
  }

  if (!bin) return null;
  const candidateTargets = [];

  if (bin === 'tee' || bin === 'rm' || bin === 'touch' || bin === 'truncate') {
    for (const a of args) {
      if (!a.startsWith('-')) candidateTargets.push(a);
    }
  } else if (bin === 'chmod' || bin === 'chown') {
    let skippedSpec = false;
    for (const a of args) {
      if (a.startsWith('-')) continue;
      if (!skippedSpec) {
        skippedSpec = true;
        continue;
      }
      candidateTargets.push(a);
    }
  } else if (bin === 'mv' || bin === 'cp' || bin === 'ln' || bin === 'install') {
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if ((a === '-t' || a === '--target-directory') && args[i + 1]) {
        candidateTargets.push(args[i + 1]);
        i += 1;
        continue;
      }
      if (a.startsWith('--target-directory=')) {
        candidateTargets.push(a.slice('--target-directory='.length));
        continue;
      }
      if (a.startsWith('-')) continue;
      candidateTargets.push(a);
    }
  } else if (bin === 'dd') {
    for (const a of args) {
      if (a.startsWith('of=')) candidateTargets.push(a.slice(3));
    }
  } else if (bin === 'sed' || bin === 'perl') {
    const inPlace = args.some((a) => a === '--in-place' || a.startsWith('--in-place=') || /^-[^-]*i/.test(a));
    if (inPlace) {
      for (const a of args) {
        if (!a.startsWith('-')) candidateTargets.push(a);
      }
    }
  } else if (bin === 'git') {
    if (args[0] === 'checkout' || args[0] === 'restore') {
      for (const a of args.slice(1)) {
        if (!a.startsWith('-')) candidateTargets.push(a);
      }
    }
  } else if (bin === 'node' || bin === 'python' || bin === 'python3') {
    const code = stripInlineComments(extractInlineSnippets(args).join('\n'), bin) || args.join(' ');
    if (INLINE_WRITE_PRIMITIVE_RE.test(code)) {
      for (const entry of boundaries.protected_eval_paths) {
        const clean = normalizeProtectedEntry(entry).replace(/\/$/, '');
        if (code.includes(clean)) {
          return {
            allowed: false,
            rule: 'protected_eval_paths',
            reason: `Inline ${bin} write referencing protected path "${clean}" is blocked for role "${opts.role ?? 'strict'}".`,
          };
        }
      }
      for (const lit of extractStringLiterals(code)) {
        if (lit.trim() && (lit.includes('/') || lit.includes('.'))) {
          const writeRes = evaluateWriteBoundary(lit, opts);
          if (!writeRes.allowed) return writeRes;
        }
      }
    }
  }

  for (const target of candidateTargets) {
    const res = evaluateWriteBoundary(target, opts);
    if (!res.allowed) return res;
  }

  return null;
}

export function evaluateCommandBoundary(
  command,
  { role = null, boundaries = null, repoRoot = DEFAULT_REPO_ROOT, cwd = null, strict = false, env = process.env, depth = 0 } = {},
) {
  if (!command || typeof command !== 'string') {
    return { allowed: true };
  }
  const candidateRoots = collectCandidateRoots({ repoRoot, cwd, env });
  const cfg = boundaries ?? loadBoundariesConfig(
    path.join(candidateRoots.find((r) => fs.existsSync(path.join(r, 'docs/agents/harness.toml'))) ?? DEFAULT_REPO_ROOT, 'docs/agents/harness.toml'),
  );
  const resolvedRole = resolveRole({ role, env });
  let currentCwd = path.resolve(cwd ?? repoRoot ?? DEFAULT_REPO_ROOT);

  const items = splitShellItems(command);

  for (const item of items) {
    if (item.type === 'subshell') {
      if (depth < 8) {
        const subRes = evaluateCommandBoundary(item.body, {
          role: resolvedRole,
          boundaries: cfg,
          repoRoot,
          cwd: currentCwd,
          strict,
          env,
          depth: depth + 1,
        });
        if (!subRes.allowed) return subRes;
      }
      continue;
    }

    const segment = item.text;
    const { args: rawArgs, redirectTargets } = tokenizeSegment(segment);
    const { bin, args, inlineEnv, nestedCommands } = unwrapCommandArgs(rawArgs);

    const opts = { role: resolvedRole, boundaries: cfg, repoRoot, cwd: currentCwd, strict, env };

    for (const nested of nestedCommands) {
      if (depth < 8) {
        const nestedRes = evaluateCommandBoundary(nested, { ...opts, depth: depth + 1 });
        if (!nestedRes.allowed) return nestedRes;
      }
    }

    const dbBlock = checkDbRules(segment, bin, args, inlineEnv);
    if (dbBlock) return dbBlock;

    if (bin === 'git') {
      const gitBlock = checkGitRules(args, cfg);
      if (gitBlock) return gitBlock;
    }

    if (bin && (NETWORK_CLIENTS.has(bin) || bin === 'node' || bin === 'python' || bin === 'python3')) {
      const netBlock = checkNetworkRules(bin, args, cfg, opts, depth);
      if (netBlock) return netBlock;
    }

    if (bin === 'gh') {
      const nonFlags = args.filter((a) => !a.startsWith('-'));
      if (nonFlags[0] === 'pr' && nonFlags[1] === 'merge' && env?.HARNESS_ALLOW_PR_MERGE !== '1') {
        return {
          allowed: false,
          rule: 'pr_merge_gate',
          reason: 'gh pr merge is blocked: PR merge is strictly a Human/Owner Gate (set HARNESS_ALLOW_PR_MERGE=1 only if Owner explicitly runs it).',
        };
      }
    }

    const writeBlock = checkProtectedShellWrites(bin, args, redirectTargets, cfg, opts);
    if (writeBlock) return writeBlock;

    if (bin === 'cd' || bin === 'pushd') {
      const dirArg = args.find((a) => a !== '--' && !a.startsWith('-'));
      if (dirArg) {
        currentCwd = path.resolve(currentCwd, dirArg);
      } else {
        currentCwd = path.resolve(repoRoot ?? DEFAULT_REPO_ROOT);
      }
    }
  }

  return { allowed: true };
}

export function evaluateClaudeHookPayload(
  payload,
  { role = null, boundaries = null, repoRoot = null, strict = false, env = process.env } = {},
) {
  if (!payload || typeof payload !== 'object') {
    return { allowed: false, rule: 'invalid_payload', reason: 'Empty or invalid Claude PreToolUse payload.' };
  }
  const resolvedRole = resolveRole({ role, payload, env });
  const cwd = payload.cwd ?? null;
  const effectiveRoot = repoRoot ?? findGitRoot(cwd) ?? env?.CLAUDE_PROJECT_DIR ?? cwd ?? DEFAULT_REPO_ROOT;
  const opts = { role: resolvedRole, boundaries, repoRoot: effectiveRoot, cwd, strict, env };
  const toolName = payload.tool_name;
  const input = payload.tool_input ?? {};

  if (toolName === 'Bash') {
    return evaluateCommandBoundary(input.command ?? '', opts);
  }
  if (toolName === 'Write' || toolName === 'Edit') {
    return evaluateWriteBoundary(input.file_path ?? input.path ?? '', opts);
  }
  if (toolName === 'MultiEdit') {
    const primary = input.file_path ?? input.path ?? '';
    if (primary) {
      const res = evaluateWriteBoundary(primary, opts);
      if (!res.allowed) return res;
    }
    if (Array.isArray(input.edits)) {
      for (const edit of input.edits) {
        if (edit?.file_path || edit?.path) {
          const res = evaluateWriteBoundary(edit.file_path ?? edit.path, opts);
          if (!res.allowed) return res;
        }
      }
    }
  }
  return { allowed: true };
}

const PATCH_PATH_RE = /^\s*\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$/gm;

function evaluatePatchBoundary(patch, opts) {
  for (const [, target] of String(patch).matchAll(PATCH_PATH_RE)) {
    const res = evaluateWriteBoundary(target, opts);
    if (!res.allowed) return res;
  }
  return { allowed: true };
}

// Codex sends file edits as an `apply_patch` envelope in `tool_input.command`, or inside a Bash heredoc.
export function evaluateCodexHookPayload(
  payload,
  { role = null, boundaries = null, repoRoot = null, strict = false, env = process.env } = {},
) {
  const toolName = payload?.tool_name;
  if (typeof toolName !== 'string') {
    return { allowed: false, rule: 'invalid_payload', reason: 'Empty or invalid Codex PreToolUse payload.' };
  }
  if (toolName !== 'Bash' && toolName !== 'apply_patch') return { allowed: true };
  const command = payload.tool_input?.command;
  if (typeof command !== 'string') {
    return { allowed: false, rule: 'invalid_payload', reason: `Codex ${toolName} payload has no string "command".` };
  }
  const cwd = payload.cwd || null;
  const opts = {
    role: resolveRole({ role, payload, env }),
    boundaries,
    repoRoot: findGitRoot(cwd) ?? repoRoot ?? DEFAULT_REPO_ROOT,
    cwd,
    strict,
    env,
  };
  if (toolName === 'Bash') {
    const res = evaluateCommandBoundary(command, opts);
    if (!res.allowed || !command.includes('*** Begin Patch')) return res;
  }
  return evaluatePatchBoundary(command, opts);
}

export function evaluateAgyHookPayload(
  payload,
  { role = null, boundaries = null, repoRoot = null, strict = false, env = process.env } = {},
) {
  const { name, args } = payload?.toolCall ?? {};
  if (typeof name !== 'string') {
    return { allowed: false, rule: 'invalid_payload', reason: 'Empty or invalid agy PreToolUse payload.' };
  }
  const argName = { run_command: 'CommandLine', write_file: 'Path', edit_file: 'Path' }[name];
  if (!argName) return { allowed: true };
  const value = args?.[argName];
  if (typeof value !== 'string') {
    return { allowed: false, rule: 'invalid_payload', reason: `agy ${name} payload has no string "${argName}".` };
  }
  const cwd = payload.cwd || payload.workspacePaths?.[0] || null;
  const opts = {
    role: resolveRole({ role, env }),
    boundaries,
    repoRoot: findGitRoot(cwd) ?? repoRoot ?? DEFAULT_REPO_ROOT,
    cwd,
    strict,
    env,
  };
  return name === 'run_command' ? evaluateCommandBoundary(value, opts) : evaluateWriteBoundary(value, opts);
}

function denyLikeClaude(res) {
  return res.allowed ? null : {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: res.reason,
    },
  };
}

const PRE_TOOL_HOOKS = {
  'claude-pre-tool': { evaluate: evaluateClaudeHookPayload, output: denyLikeClaude },
  'codex-pre-tool': { evaluate: evaluateCodexHookPayload, output: denyLikeClaude },
  // agy reads any non-zero exit or missing decision as "allow", so always state one.
  'agy-pre-tool': {
    evaluate: evaluateAgyHookPayload,
    output: (res) => (res.allowed ? { decision: 'allow' } : { decision: 'deny', reason: res.reason }),
  },
};

// With `--confirm-decision` the guard ends with this code once it has decided, so the hook command can
// tell a decision from a guard that ends normally without one. It is a flag because Claude ignores a
// denial that comes with this code, and an older hook command passes the code on.
const DECIDED_EXIT_CODE = 42;

function parseCliArgs(argv) {
  const opts = { strict: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict-protected-paths') {
      opts.strict = true;
    } else if (arg === '--confirm-decision') {
      opts.confirmDecision = true;
    } else if (arg === '--check-command' && argv[i + 1] !== undefined) {
      opts.checkCommand = argv[++i];
    } else if (arg === '--check-path' && argv[i + 1] !== undefined) {
      opts.checkPath = argv[++i];
    } else if (arg === '--hook' && argv[i + 1] !== undefined) {
      opts.hook = argv[++i];
    } else if (arg === '--role' && argv[i + 1] !== undefined) {
      opts.role = argv[++i];
    } else if (arg === '--config' && argv[i + 1] !== undefined) {
      opts.config = argv[++i];
    } else if (arg === '--repo-root' && argv[i + 1] !== undefined) {
      opts.repoRoot = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete flag: ${arg}`);
    }
  }
  return opts;
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const hook = Object.hasOwn(PRE_TOOL_HOOKS, opts.hook ?? '') ? PRE_TOOL_HOOKS[opts.hook] : null;
  const repoRoot = opts.repoRoot
    ? path.resolve(opts.repoRoot)
    : (process.env.CLAUDE_PROJECT_DIR ? path.resolve(process.env.CLAUDE_PROJECT_DIR) : DEFAULT_REPO_ROOT);
  const boundaries = loadBoundariesConfig(
    opts.config ? path.resolve(opts.config) : path.join(repoRoot, 'docs/agents/harness.toml'),
  );

  if (hook) {
    let res;
    try {
      res = hook.evaluate(JSON.parse(fs.readFileSync(0, 'utf8')), {
        role: opts.role,
        boundaries,
        repoRoot,
        strict: opts.strict,
      });
    } catch (err) {
      res = { allowed: false, reason: `boundary-guard fail-closed: ${err instanceof Error ? err.message : String(err)}` };
    }
    const out = hook.output(res);
    if (out) process.stdout.write(JSON.stringify(out));
    return opts.confirmDecision ? DECIDED_EXIT_CODE : 0;
  }

  if (opts.checkCommand !== undefined) {
    const res = evaluateCommandBoundary(opts.checkCommand, {
      role: opts.role,
      boundaries,
      repoRoot,
      cwd: process.cwd(),
      strict: opts.strict,
    });
    if (!res.allowed) {
      console.error(`BLOCKED [${res.rule}]: ${res.reason}`);
      return 2;
    }
    return 0;
  }

  if (opts.checkPath !== undefined) {
    const res = evaluateWriteBoundary(opts.checkPath, {
      role: opts.role,
      boundaries,
      repoRoot,
      cwd: process.cwd(),
      strict: opts.strict,
    });
    if (!res.allowed) {
      console.error(`BLOCKED [${res.rule}]: ${res.reason}`);
      return 2;
    }
    return 0;
  }

  throw new Error(`Usage: boundary-guard.mjs --check-command <cmd> | --check-path <path> | --hook <${Object.keys(PRE_TOOL_HOOKS).join('|')}>`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (err) {
    console.error(`boundary-guard error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 2;
  }
}
