#!/usr/bin/env node
// Installs the plugins pinned in docs/agents/harness-manifest.json for the agent CLIs on this machine.
// With `skills.source = "machine"` in docs/agents/project.toml it installs nothing: the skills come from the personal
// skill folders, which a tool such as CC Switch fills. It then only fixes the settings files and checks those folders.
// Usage: node scripts/harness-eval/install-plugins.mjs [--check] [--claude] [--agy] [--codex]   (default: every CLI found)
// Also turns off personal copies of the plugin skills for this repo, in .claude/settings.json and .agents/skills.json.
// --check installs nothing. It fails when a pinned plugin is missing or the harness skills have another version than this repo.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSkillSource } from './phoenix-bridge.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { version: harnessVersion, plugins = {}, agyHooks } = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/harness-manifest.json'), 'utf8'),
);

function run(cmd, args, cwd = REPO_ROOT) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`${cmd} exited with ${res.status ?? res.signal}`);
}

const INSTALLERS = {
  // Project scope: writes the pin to .claude/settings.json, downloads into this machine's Claude profile.
  claude(id, { repo, ref }) {
    run('claude', ['plugin', 'marketplace', 'add', `${repo}#${ref}`, '--scope', 'project']);
    // Claude compares version numbers, not commits, so an installed copy would hide a moved pin.
    spawnSync('claude', ['plugin', 'uninstall', id, '--scope', 'project'], { cwd: REPO_ROOT, stdio: 'ignore' });
    run('claude', ['plugin', 'install', id, '--scope', 'project']);
  },
  // agy installs for the whole machine and cannot clone a commit by URL, so check the commit out first.
  agy(id, { repo, ref, path: subdir = '.' }) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-plugin-'));
    const dir = path.join(tmp, id.split('@')[0]);
    try {
      run('git', ['clone', '--quiet', `https://github.com/${repo}.git`, dir]);
      run('git', ['-c', 'advice.detachedHead=false', 'checkout', '--quiet', ref], dir);
      run('agy', ['plugin', 'install', path.join(dir, subdir)]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  },
  // Codex installs for the whole CODEX_HOME and keeps the old ref when a marketplace is added again.
  codex(id, { repo, ref }) {
    const marketplace = id.split('@')[1];
    spawnSync('codex', ['plugin', 'remove', id], { stdio: 'ignore' });
    spawnSync('codex', ['plugin', 'marketplace', 'remove', marketplace], { stdio: 'ignore' });
    run('codex', ['plugin', 'marketplace', 'add', repo, '--ref', ref]);
    run('codex', ['plugin', 'add', id]);
  },
};

// Versions of an installed plugin, as each CLI lists them.
const INSTALLED_VERSIONS = {
  // Claude also lists the plugins installed for other projects, and those do not load the pin here.
  claude: (id) =>
    listJson('claude')
      .filter((p) => p.id === id && p.enabled !== false && (!p.projectPath || isThisRepo(p.projectPath)))
      .map((p) => p.version),
  agy: (id) => listJson('agy').filter((p) => p.name === id.split('@')[0] && p.enabled !== false).map((p) => p.version),
  codex: (id) => listJson('codex').installed.filter((p) => p.pluginId === id && p.enabled !== false).map((p) => p.version),
};

function isThisRepo(projectPath) {
  return fs.existsSync(projectPath) && fs.realpathSync(projectPath) === fs.realpathSync(REPO_ROOT);
}

function editJson(rel, change) {
  const full = path.join(REPO_ROOT, rel);
  const before = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  const data = before ? JSON.parse(before) : {};
  change(data);
  const after = `${JSON.stringify(data, null, 2)}\n`;
  if (after === before) return;
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, after);
  console.log(`Updated ${rel}`);
}

// Both settings match a skill by its bare name, so they never hide `<plugin>:<name>`.
// They would hide a skill of this project, so names the project uses itself stay visible.
function hidePersonalCopies() {
  const names = Object.values(plugins).flatMap((plugin) => plugin.skills ?? []).sort();
  const isOwn = (name) => ['.agents/skills', '.claude/skills'].some((dir) => fs.existsSync(path.join(REPO_ROOT, dir, name)));
  editJson('.claude/settings.json', (data) => {
    data.skillOverrides ??= {};
    for (const name of names) {
      if (!isOwn(name)) data.skillOverrides[name] = 'off';
      else if (data.skillOverrides[name] === 'off') delete data.skillOverrides[name];
    }
  });
  editJson('.agents/skills.json', (data) => {
    const others = (data.exclude ?? []).filter((name) => !names.includes(name));
    data.exclude = [...others, ...names.filter((name) => !isOwn(name))];
  });
}

// Keeps the project's own hook groups and restores the harness group.
function writeAgyHooks() {
  if (agyHooks) editJson('.agents/hooks.json', (data) => Object.assign(data, agyHooks));
}

// The opposite of hidePersonalCopies: the personal copies are the skills this repo uses, so the plugins go.
function usePersonalCopies() {
  const names = Object.values(plugins).flatMap((plugin) => plugin.skills ?? []);
  const dropKeys = (data, field, keys) => {
    if (!data[field]) return;
    for (const key of keys) delete data[field][key];
    if (Object.keys(data[field]).length === 0) delete data[field];
  };
  editJson('.claude/settings.json', (data) => {
    dropKeys(data, 'enabledPlugins', Object.keys(plugins));
    dropKeys(data, 'extraKnownMarketplaces', Object.keys(plugins).map((id) => id.split('@')[1]));
    dropKeys(data, 'skillOverrides', names.filter((name) => data.skillOverrides?.[name] === 'off'));
  });
  editJson('.agents/skills.json', (data) => {
    data.exclude = (data.exclude ?? []).filter((name) => !names.includes(name));
  });
}

const PERSONAL_SKILL_DIRS = {
  claude: path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'skills'),
  agy: path.join(os.homedir(), '.gemini/config/skills'),
  codex: path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills'),
};

function findPersonalProblems(cli) {
  const dir = PERSONAL_SKILL_DIRS[cli];
  const problems = [];
  for (const { repo, ref, skills = [], skillHashes = {} } of Object.values(plugins)) {
    const missing = [];
    const changed = [];
    for (const name of skills) {
      const file = path.join(dir, name, 'SKILL.md');
      if (!fs.existsSync(file)) missing.push(name);
      // Only the harness skills have hashes: they must match the harness docs in this repo.
      else if (skillHashes[name] && skillHashes[name] !== crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')) changed.push(name);
    }
    if (missing.length > 0) problems.push(`${cli}: ${dir} lacks ${missing.join(', ')} (from ${repo} at ${ref})`);
    if (changed.length > 0) problems.push(`${cli}: ${dir} has another version of ${changed.join(', ')} than this repo (needs ${repo} at ${ref})`);
  }
  return problems;
}

function checkPersonalCopies(targets) {
  const problems = targets.flatMap(findPersonalProblems);
  if (problems.length === 0) return;
  throw new Error(`${problems.join('\n')}\nUpdate these skills in the tool that manages your personal skills, such as CC Switch.\nThen restart the agent session.`);
}

function listJson(cli) {
  const res = spawnSync(cli, ['plugin', 'list', '--json'], { cwd: REPO_ROOT, encoding: 'utf8' });
  if (res.status !== 0) throw new Error(`${cli} plugin list failed: ${res.stderr || res.error?.message}`);
  return JSON.parse(res.stdout);
}

function findProblems(cli) {
  const problems = [];
  for (const [id, { ref }] of Object.entries(plugins)) {
    const versions = INSTALLED_VERSIONS[cli](id);
    if (versions.length === 0) problems.push(`${cli}: ${id} is not installed`);
    // Only the harness plugin has a version this repo knows. Other pins are commits, which no CLI reports.
    else if (ref === `v${harnessVersion}` && !versions.includes(harnessVersion)) {
      problems.push(`${cli}: ${id} is ${versions.join(', ')}, but this repo uses ${harnessVersion}`);
    }
  }
  return problems;
}

const checkOnly = process.argv.includes('--check');
const args = process.argv.slice(2).filter((arg) => arg !== '--check');
const unknown = args.filter((arg) => !Object.hasOwn(INSTALLERS, arg.replace(/^--/, '')));
if (unknown.length > 0) {
  console.error(`Unknown option(s): ${unknown.join(', ')}. Use --check, --claude, --agy, --codex.`);
  process.exit(2);
}
const asked = args.map((arg) => arg.replace(/^--/, ''));
const found = Object.keys(INSTALLERS).filter((cli) => !spawnSync(cli, ['--version'], { stdio: 'ignore' }).error);
const missing = asked.filter((cli) => !found.includes(cli));
const targets = asked.length > 0 ? asked : found;
if (missing.length > 0 || targets.length === 0) {
  console.error(`Not on PATH: ${(missing.length > 0 ? missing : Object.keys(INSTALLERS)).join(', ')}`);
  process.exit(1);
}

try {
  const fromMachine = loadSkillSource(path.join(REPO_ROOT, 'docs/agents/project.toml')) === 'machine';
  if (fromMachine) {
    if (!checkOnly) {
      usePersonalCopies();
      writeAgyHooks();
    }
    checkPersonalCopies(targets);
    console.log(`Personal skills match this repo: ${targets.join(', ')}`);
    process.exit(0);
  }
  if (checkOnly) {
    const problems = targets.flatMap(findProblems);
    if (problems.length > 0) {
      const flags = targets.map((cli) => `--${cli}`).join(' ');
      throw new Error(`${problems.join('\n')}\nRun: node scripts/harness-eval/install-plugins.mjs ${flags}\nThen restart the agent session.`);
    }
    console.log(`Plugins match this repo: ${targets.join(', ')}`);
    process.exit(0);
  }
  for (const cli of targets) {
    for (const [id, plugin] of Object.entries(plugins)) INSTALLERS[cli](id, plugin);
  }
  hidePersonalCopies();
  writeAgyHooks();
  console.log(`Done: ${targets.join(', ')}. Restart open agent sessions to load the skills.`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
