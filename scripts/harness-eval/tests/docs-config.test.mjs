import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG_PATH, DEFAULT_PROFILE_PATH, loadHarnessToml } from '../phoenix-bridge.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const BRIDGE_BIN = path.resolve(TEST_DIR, '../phoenix-bridge.mjs');
const HARNESS_SECTIONS = 'workers|concurrency|grill|retries|review|factory|memory|report|guards|eval|boundaries';
const HARNESS_KEY_RE = new RegExp(`(?<![.\\w])(${HARNESS_SECTIONS})\\.([a-z_]+)\\b(?![.\\w])`, 'g');
const FILE_EXTENSIONS = new Set(['md', 'toml', 'json', 'mjs', 'sh', 'yml', 'yaml']);

function walkMd(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMd(full));
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

// The skills ship as a plugin, so a consumer has only the list of keys they use.
const SKILLS_DIR = path.join(REPO_ROOT, 'plugin/skills');
const SKILL_KEYS = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/harness-manifest.json'), 'utf8'),
).skillKeys ?? [];

function collectHarnessDocs() {
  return [path.join(REPO_ROOT, 'docs/agents'), SKILLS_DIR].flatMap(walkMd);
}

function collectActiveLimitSources(profile) {
  const docsFiles = walkMd(path.join(REPO_ROOT, 'docs/agents')).filter((file) => {
    const rel = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
    return !rel.startsWith('docs/agents/addons/') && rel !== 'docs/agents/eval.md';
  });
  const active = [...docsFiles];
  if (profile.addons?.light_mem) {
    for (const rel of ['docs/agents/addons/light-mem.md', 'docs/agents/addons/light-mem-supervisor.md']) {
      const full = path.join(REPO_ROOT, rel);
      if (fs.existsSync(full)) active.push(full);
    }
  }
  if (profile.addons?.run_eval) {
    for (const rel of ['docs/agents/addons/run-eval.md', 'docs/agents/eval.md']) {
      const full = path.join(REPO_ROOT, rel);
      if (fs.existsSync(full)) active.push(full);
    }
    active.push(BRIDGE_BIN);
  }
  if (profile.addons?.factory) {
    const full = path.join(REPO_ROOT, 'docs/agents/addons/factory-flow.md');
    if (fs.existsSync(full)) active.push(full);
  }
  return active;
}

describe('harness.toml references and relative markdown links (retro #8)', () => {
  it('every key in docs/agents/harness.toml has a canonical section.key reference', () => {
    const mdFiles = collectHarnessDocs();
    const corpus = [...[...mdFiles, BRIDGE_BIN].map((file) => fs.readFileSync(file, 'utf8')), ...SKILL_KEYS].join('\n');
    const parsedToml = loadHarnessToml(DEFAULT_CONFIG_PATH);
    const missingKeys = [];
    for (const [section, values] of Object.entries(parsedToml)) {
      for (const key of Object.keys(values)) {
        const canonical = `${section}.${key}`;
        if (!corpus.includes(canonical)) missingKeys.push(canonical);
      }
    }
    assert.deepEqual(missingKeys, [], `unreferenced harness.toml keys: ${missingKeys.join(', ')}`);
  });

  it('every section.key referenced by core and active add-ons exists in docs/agents/harness.toml', () => {
    const profile = loadHarnessToml(DEFAULT_PROFILE_PATH);
    const parsedToml = loadHarnessToml(DEFAULT_CONFIG_PATH);
    const missing = new Set();
    const sources = collectActiveLimitSources(profile).map((file) => fs.readFileSync(file, 'utf8'));
    for (const text of [...sources, SKILL_KEYS.join('\n')]) {
      for (const [, section, key] of text.matchAll(HARNESS_KEY_RE)) {
        if (FILE_EXTENSIONS.has(key)) continue;
        if (parsedToml[section]?.[key] === undefined) {
          missing.add(`${section}.${key}`);
        }
      }
    }
    const list = [...missing].sort();
    const manifestPath = path.join(REPO_ROOT, 'docs/agents/harness-manifest.json');
    const version = fs.existsSync(manifestPath)
      ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')).version
      : undefined;
    const versionRef = version ? ` (v${version})` : '';
    assert.deepEqual(
      list,
      [],
      `missing harness.toml key(s): ${list.join(', ')} — copy missing defaults from docs/agents/harness.toml.jinja in pnm1133/agent-harness${versionRef}`,
    );
  });

  it('worker models are "<agent>/<model>", and the second spec reviewer does not share a builder model', () => {
    const { workers = {}, review = {} } = loadHarnessToml(DEFAULT_CONFIG_PATH);
    for (const [role, value] of Object.entries(workers)) {
      assert.match(value, /^$|^[a-z0-9-]+(\/\S+)?$/, `workers.${role} must be "", "<agent>" or "<agent>/<model>"`);
    }
    assert.ok([1, 2].includes(review.spec_reviewers), 'review.spec_reviewers must be 1 or 2');
    const model = (value) => value?.split('/').slice(1).join('/').toLowerCase();
    const second = model(workers.second_spec_reviewer);
    if (review.spec_reviewers === 2 && second) {
      for (const role of ['builder', 'fe_dev']) {
        assert.notEqual(second, model(workers[role] || workers.default), `workers.second_spec_reviewer uses the model of workers.${role}`);
      }
    }
  });

  it('all relative markdown links in harness docs resolve to existing files', () => {
    const brokenLinks = [];
    for (const file of collectHarnessDocs()) {
      const text = fs.readFileSync(file, 'utf8');
      for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
        let target = match[1].trim();
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        target = target.split('#')[0];
        if (!target) continue;
        const resolved = path.resolve(path.dirname(file), target);
        if (!fs.existsSync(resolved)) {
          brokenLinks.push(`${path.relative(REPO_ROOT, file)} -> ${match[1]}`);
        }
      }
    }
    assert.deepEqual(brokenLinks, [], `broken relative links: ${brokenLinks.join(', ')}`);
  });
});
