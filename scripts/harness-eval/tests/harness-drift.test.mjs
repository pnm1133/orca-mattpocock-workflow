import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkManifestIntegrity, findAgyHookDrift } from '../integrity-check.mjs';
import { loadSkillSource } from '../phoenix-bridge.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const MANIFEST_REL = 'docs/agents/harness-manifest.json';

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function findDrift(repoRoot = REPO_ROOT) {
  const manifestPath = path.join(repoRoot, MANIFEST_REL);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const restoreCmd = `uvx 'copier>=9,<10' copy --defaults --overwrite --vcs-ref v${manifest.version} https://github.com/pnm1133/agent-harness .`;
  const restoreHint = `restore via \`${restoreCmd}\` (wanted changes to core files belong in the agent-harness repo)`;
  const issues = [];

  for (const [relPath, expectedSha] of Object.entries(manifest.files ?? {})) {
    const fullPath = path.join(repoRoot, relPath);
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch (err) {
      if (err.code === 'ENOENT') {
        issues.push(`${relPath}: missing core file — ${restoreHint}`);
        continue;
      }
      throw err;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      issues.push(`${relPath}: expected regular file, found ${stat.isSymbolicLink() ? 'symlink' : 'non-file'} — ${restoreHint}`);
      continue;
    }
    const actualSha = sha256File(fullPath);
    if (actualSha !== expectedSha) {
      issues.push(`${relPath}: modified core file — ${restoreHint}`);
    }
  }

  for (const [relPath, expectedTarget] of Object.entries(manifest.symlinks ?? {})) {
    const fullPath = path.join(repoRoot, relPath);
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch (err) {
      if (err.code === 'ENOENT') {
        issues.push(`${relPath}: missing core symlink — ${restoreHint}`);
        continue;
      }
      throw err;
    }
    if (!stat.isSymbolicLink()) {
      issues.push(`${relPath}: expected symlink -> ${expectedTarget}, found non-symlink — ${restoreHint}`);
      continue;
    }
    const actualTarget = fs.readlinkSync(fullPath);
    if (actualTarget !== expectedTarget) {
      issues.push(`${relPath}: symlink target changed (got "${actualTarget}", expected "${expectedTarget}") — ${restoreHint}`);
    }
  }

  for (const relPath of manifest.retired ?? []) {
    const fullPath = path.join(repoRoot, relPath);
    try {
      fs.lstatSync(fullPath);
      issues.push(`${relPath}: retired path still exists — remove with: rm ${relPath}`);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  if (loadSkillSource(path.join(repoRoot, 'docs/agents/project.toml')) === 'machine') {
    return [...issues, ...findAgyHookDrift(repoRoot, manifest), ...findPluginLeftovers(repoRoot, manifest.plugins ?? {})];
  }
  return [
    ...issues,
    ...findAgyHookDrift(repoRoot, manifest),
    ...findPluginDrift(repoRoot, manifest.plugins ?? {}),
    ...findVisibleCopies(repoRoot, manifest.plugins ?? {}),
  ];
}

function findPluginDrift(repoRoot, plugins) {
  const settingsRel = '.claude/settings.json';
  const settingsPath = path.join(repoRoot, settingsRel);
  const settings = fs.existsSync(settingsPath) ? JSON.parse(fs.readFileSync(settingsPath, 'utf8')) : {};
  const hint = 'run: node scripts/harness-eval/install-plugins.mjs --claude';
  const issues = [];
  for (const [id, { repo, ref }] of Object.entries(plugins)) {
    const source = settings.extraKnownMarketplaces?.[id.split('@')[1]]?.source;
    if (source?.repo !== repo || source?.ref !== ref) {
      issues.push(`${settingsRel}: plugin ${id} is not pinned to ${repo}#${ref} — ${hint}`);
    } else if (settings.enabledPlugins?.[id] !== true) {
      issues.push(`${settingsRel}: plugin ${id} is not enabled — ${hint}`);
    }
  }
  return issues;
}

// A personal copy of a plugin skill shows up twice and may have another version, so it is off in this repo.
function findVisibleCopies(repoRoot, plugins) {
  const readJson = (rel) => {
    const full = path.join(repoRoot, rel);
    return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : {};
  };
  const isOwn = (name) => ['.agents/skills', '.claude/skills'].some((dir) => fs.existsSync(path.join(repoRoot, dir, name)));
  const names = Object.values(plugins).flatMap((plugin) => plugin.skills ?? []).filter((name) => !isOwn(name)).sort();
  const overrides = readJson('.claude/settings.json').skillOverrides ?? {};
  const excluded = readJson('.agents/skills.json').exclude ?? [];
  const visible = {
    '.claude/settings.json': names.filter((name) => overrides[name] !== 'off'),
    '.agents/skills.json': names.filter((name) => !excluded.includes(name)),
  };
  return Object.entries(visible)
    .filter(([, list]) => list.length > 0)
    .map(([rel, list]) => `${rel}: personal copies of plugin skills are not turned off (${list.join(', ')}) — run: node scripts/harness-eval/install-plugins.mjs`);
}

// With `skills.source = "machine"`, a leftover pin shows a skill twice and a leftover "off" hides the only copy.
function findPluginLeftovers(repoRoot, plugins) {
  const readJson = (rel) => {
    const full = path.join(repoRoot, rel);
    return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : {};
  };
  const settings = readJson('.claude/settings.json');
  const excluded = readJson('.agents/skills.json').exclude ?? [];
  const names = Object.values(plugins).flatMap((plugin) => plugin.skills ?? []);
  const leftovers = [
    ...Object.keys(plugins)
      .filter((id) => settings.enabledPlugins?.[id] !== undefined || settings.extraKnownMarketplaces?.[id.split('@')[1]])
      .map((id) => `.claude/settings.json: plugin ${id} is still declared`),
    ...names.filter((name) => settings.skillOverrides?.[name] === 'off').map((name) => `.claude/settings.json: skill ${name} is turned off`),
    ...names.filter((name) => excluded.includes(name)).map((name) => `.agents/skills.json: skill ${name} is excluded`),
  ];
  return leftovers.map((issue) => `${issue}, but skills.source is "machine" — run: node scripts/harness-eval/install-plugins.mjs`);
}

describe('harness drift check', () => {
  it('vendored core files and symlinks match docs/agents/harness-manifest.json with no retired leftovers and pinned plugins declared', () => {
    const issues = findDrift(REPO_ROOT);
    assert.deepEqual(issues, [], `harness drift detected:\n${issues.join('\n')}`);
  });
});

// install-plugins.mjs reads project.toml with a helper from the scripts next to it.
function copyInstaller(repo) {
  const rel = 'scripts/harness-eval';
  fs.mkdirSync(path.join(repo, rel), { recursive: true });
  for (const name of ['install-plugins.mjs', 'phoenix-bridge.mjs', 'parse-run.mjs', 'token-extractor.mjs']) {
    fs.copyFileSync(path.join(REPO_ROOT, rel, name), path.join(repo, rel, name));
  }
}

it('install-plugins --check ignores Claude plugins installed for another project', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'install-plugins-check-'));
  try {
    const { version, plugins } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/harness-manifest.json'), 'utf8'));
    const repo = path.join(tmp, 'repo'); // no project.toml, so skills.source is "plugin" whatever this repo uses
    copyInstaller(repo);
    fs.mkdirSync(path.join(repo, 'docs/agents'), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, MANIFEST_REL), path.join(repo, MANIFEST_REL));
    const listFile = path.join(tmp, 'list.json');
    fs.writeFileSync(path.join(tmp, 'claude'), `#!/bin/sh\ncat "${listFile}"\n`, { mode: 0o755 });
    const check = (entry) => {
      const list = Object.keys(plugins).map((id) => ({ id, version, enabled: true, ...entry }));
      fs.writeFileSync(listFile, JSON.stringify(list));
      return spawnSync(process.execPath, [path.join(repo, 'scripts/harness-eval/install-plugins.mjs'), '--check', '--claude'], {
        encoding: 'utf8',
        env: { ...process.env, PATH: `${tmp}${path.delimiter}${process.env.PATH}` },
      });
    };

    const other = check({ scope: 'project', projectPath: path.join(tmp, 'other-project') });
    assert.equal(other.status, 1, other.stdout + other.stderr);
    for (const id of Object.keys(plugins)) assert.ok(other.stderr.includes(`${id} is not installed`), other.stderr);

    const here = check({ scope: 'project', projectPath: repo });
    assert.equal(here.status, 0, here.stdout + here.stderr);
    const user = check({ scope: 'user' });
    assert.equal(user.status, 0, user.stdout + user.stderr);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it('install-plugins hides personal copies of plugin skills and keeps project settings and project skills', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'install-plugins-hide-'));
  try {
    const repo = path.join(tmp, 'repo');
    const bin = path.join(tmp, 'bin');
    const write = (rel, text) => {
      fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
      fs.writeFileSync(path.join(repo, rel), text);
    };
    const read = (rel) => JSON.parse(fs.readFileSync(path.join(repo, rel), 'utf8'));
    const plugins = { 'demo@market': { repo: 'someone/demo', ref: 'a'.repeat(40), skills: ['alpha', 'beta', 'gamma'] } };
    const settings = {
      extraKnownMarketplaces: { market: { source: { source: 'github', repo: 'someone/demo', ref: 'a'.repeat(40) } } },
      enabledPlugins: { 'demo@market': true },
      skillOverrides: { other: 'name-only', gamma: 'off' },
    };
    write(MANIFEST_REL, JSON.stringify({ version: '1.0.0', plugins }));
    write('.claude/settings.json', JSON.stringify(settings));
    write('.agents/skills.json', JSON.stringify({ entries: [{ path: 'tools/skills' }], exclude: ['mine', 'gamma'] }));
    write('.agents/skills/gamma/SKILL.md', '# A project skill with the same name\n');
    copyInstaller(repo);
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    const before = findDrift(repo).join('\n');
    assert.match(before, /\.claude\/settings\.json: .*alpha, beta/);
    assert.match(before, /\.agents\/skills\.json: .*alpha, beta/);

    const res = spawnSync(process.execPath, [path.join(repo, 'scripts/harness-eval/install-plugins.mjs'), '--claude'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
    });
    assert.equal(res.status, 0, res.stdout + res.stderr);
    assert.deepEqual(read('.claude/settings.json').skillOverrides, { other: 'name-only', alpha: 'off', beta: 'off' });
    assert.deepEqual(read('.claude/settings.json').enabledPlugins, settings.enabledPlugins);
    assert.deepEqual(read('.agents/skills.json'), { entries: [{ path: 'tools/skills' }], exclude: ['mine', 'alpha', 'beta'] });
    assert.deepEqual(findDrift(repo), []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it('.agents/hooks.json may hold project hook groups, but the harness group must match the manifest', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-hooks-'));
  try {
    const repo = path.join(tmp, 'repo');
    const bin = path.join(tmp, 'bin');
    const write = (rel, data) => {
      fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
      fs.writeFileSync(path.join(repo, rel), typeof data === 'string' ? data : JSON.stringify(data));
    };
    const { agyHooks } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, MANIFEST_REL), 'utf8'));
    const own = { 'project-guard': { PreToolUse: [{ matcher: 'run_command', hooks: [{ type: 'command', command: 'true' }] }] } };
    const hooksRel = '.agents/hooks.json';
    write(MANIFEST_REL, { version: '1.0.0', agyHooks });
    copyInstaller(repo);
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    write(hooksRel, { ...own, ...agyHooks });
    assert.deepEqual(findDrift(repo), []);
    assert.deepEqual(checkManifestIntegrity(repo).issues, []);

    const weakened = structuredClone(agyHooks);
    weakened['harness-boundary-guard'].PreToolUse[0].matcher = 'write_file';
    for (const broken of [own, { ...own, ...weakened }]) {
      write(hooksRel, broken);
      assert.match(findDrift(repo).join('\n'), /\.agents\/hooks\.json: .*harness-boundary-guard/);
      assert.match(checkManifestIntegrity(repo).issues.join('\n'), /\.agents\/hooks\.json: .*harness-boundary-guard/);
    }
    fs.rmSync(path.join(repo, hooksRel));
    assert.match(findDrift(repo).join('\n'), /harness-boundary-guard/);

    write(hooksRel, { ...own, ...weakened });
    const res = spawnSync(process.execPath, [path.join(repo, 'scripts/harness-eval/install-plugins.mjs'), '--claude'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
    });
    assert.equal(res.status, 0, res.stdout + res.stderr);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(repo, hooksRel), 'utf8')), { ...own, ...agyHooks });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it('skills.source = "machine" uses the personal skill folders instead of the plugins', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'install-plugins-machine-'));
  try {
    const repo = path.join(tmp, 'repo');
    const bin = path.join(tmp, 'bin');
    const calls = path.join(tmp, 'calls');
    const write = (file, data) => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
    };
    const read = (rel) => JSON.parse(fs.readFileSync(path.join(repo, rel), 'utf8'));
    const alpha = '# Alpha\n';
    const plugins = {
      'demo@market': {
        repo: 'someone/demo',
        ref: 'v1.0.0',
        skills: ['alpha', 'beta'],
        skillHashes: { alpha: crypto.createHash('sha256').update(alpha).digest('hex') },
      },
    };
    write(path.join(repo, MANIFEST_REL), { version: '1.0.0', plugins });
    write(path.join(repo, 'docs/agents/project.toml'), '[skills]\nsource = "machine"\n');
    write(path.join(repo, '.claude/settings.json'), {
      permissions: { deny: ['Bash(x)'] },
      extraKnownMarketplaces: { market: { source: {} } },
      enabledPlugins: { 'demo@market': true, 'own@other': true },
      skillOverrides: { other: 'off', alpha: 'off', beta: 'off' },
    });
    write(path.join(repo, '.agents/skills.json'), { exclude: ['mine', 'alpha', 'beta'] });
    copyInstaller(repo);
    fs.mkdirSync(bin);
    for (const cli of ['claude', 'agy', 'codex']) fs.writeFileSync(path.join(bin, cli), `#!/bin/sh\necho "${cli} $*" >> "${calls}"\n`, { mode: 0o755 });

    const dirs = { claude: path.join(tmp, 'profile/skills'), agy: path.join(tmp, '.gemini/config/skills'), codex: path.join(tmp, 'codex/skills') };
    const install = (...args) => spawnSync(process.execPath, [path.join(repo, 'scripts/harness-eval/install-plugins.mjs'), ...args], {
      encoding: 'utf8',
      env: {
        ...process.env,
        HOME: tmp,
        CLAUDE_CONFIG_DIR: path.dirname(dirs.claude),
        CODEX_HOME: path.dirname(dirs.codex),
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
      },
    });
    for (const dir of Object.values(dirs)) {
      write(path.join(dir, 'alpha/SKILL.md'), alpha);
      write(path.join(dir, 'beta/SKILL.md'), '# Any version, it has no hash\n');
    }

    assert.equal(findDrift(repo).length, 5);
    const res = install();
    assert.equal(res.status, 0, res.stdout + res.stderr);
    assert.deepEqual(read('.claude/settings.json'), {
      permissions: { deny: ['Bash(x)'] },
      enabledPlugins: { 'own@other': true },
      skillOverrides: { other: 'off' },
    });
    assert.deepEqual(read('.agents/skills.json'), { exclude: ['mine'] });
    assert.deepEqual(findDrift(repo), []);
    assert.doesNotMatch(fs.readFileSync(calls, 'utf8'), /plugin/, 'must not install or remove a plugin');

    write(path.join(dirs.codex, 'alpha/SKILL.md'), '# Alpha of another release\n');
    fs.rmSync(path.join(dirs.agy, 'beta'), { recursive: true });
    const bad = install('--check');
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stderr, /codex: .* another version of alpha/);
    assert.match(bad.stderr, /agy: .* lacks beta/);
    assert.equal(install('--check', '--claude').status, 0);

    write(path.join(repo, 'docs/agents/project.toml'), '[skills]\nsource = "cloud"\n');
    assert.match(install('--check').stderr, /must be "plugin" or "machine"/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
