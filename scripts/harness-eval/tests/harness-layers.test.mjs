import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadHarnessToml } from '../phoenix-bridge.mjs';

// ADR 0001: the core holds no project-specific words. Everything a repo changes
// lives in docs/agents/project.toml, the files it points at, and the add-ons.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PROFILE_PATH = path.join(REPO_ROOT, 'docs/agents/project.toml');
const MANIFEST_PATH = path.join(REPO_ROOT, 'docs/agents/harness-manifest.json');

const CORE_PREFIXES = [
  '.claude/agents/',
  'docs/agents/roles/',
];
const CORE_EXACT = new Set(['docs/agents/orchestration.md']);
const SHARED_ADDON_PREFIX = 'docs/agents/addons/';
const SHARED_EVAL_DOC = 'docs/agents/eval.md';

const SHARED_FORBIDDEN_WORDS = [
  ['repo name or owner', /feedback-loop|pnm1133/],
  ['ADR of one repo', /\bADR \d{3,4}\b|adr\/\d{3,4}/],
];

const PROJECT_WORDS = [
  ['repo name or owner', /feedback-loop|pnm1133/],
  ['project command', /\bmake (check|web-\w+|ci-local)\b|\b(cargo|npm|npx|gradlew|flutter|melos)\b/],
  ['project folder', /(?<![\w-])(core|cli|web|orch|target)\//],
  ['fixed base branch', /origin\/(main|master|develop)\b/],
  ['ADR of one repo', /\bADR \d{3,4}\b|adr\/\d{3,4}/],
  ['standards file of one repo', /CODING_STANDARDS/],
  ['tech stack', /\b(React|Vitest|Tailwind|shadcn|Rust|Flutter)\b/],
  ['memory add-on', /\blm\b|\blm-|Light mem|lightmem|\bLessons?\b|\bBraindumps?\b/],
  ['eval add-on', /phoenix|harness-eval/i],
];

const PROFILE_SECTIONS = new Set(['repo', 'commands', 'paths', 'docs', 'addons']);

const read = (file) => fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');
const manifestFiles = () => Object.keys(JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')).files ?? {});
const coreFiles = () =>
  manifestFiles().filter(
    (file) => file.endsWith('.md') && (CORE_EXACT.has(file) || CORE_PREFIXES.some((prefix) => file.startsWith(prefix))),
  );
// Only the agent-harness repo has these files. A consumer gets them as a plugin.
const skillFiles = () => {
  const dir = path.join(REPO_ROOT, 'plugin/skills');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => name.startsWith('supervise-')).map((name) => `plugin/skills/${name}/SKILL.md`);
};
const sharedAddonsAndEval = () =>
  manifestFiles().filter((file) => file.endsWith('.md') && (file.startsWith(SHARED_ADDON_PREFIX) || file === SHARED_EVAL_DOC));

describe('harness layers (ADR 0001)', () => {
  it('core files hold no project-specific words', () => {
    const hits = [];
    for (const file of [...coreFiles(), ...skillFiles()]) {
      read(file).split('\n').forEach((line, index) => {
        for (const [label, pattern] of PROJECT_WORDS) {
          const match = line.match(pattern);
          if (match) hits.push(`${file}:${index + 1} ${label}: "${match[0]}"`);
        }
      });
    }
    assert.deepEqual(hits, [], `move these to docs/agents/project.toml or an add-on:\n${hits.join('\n')}`);
  });

  it('shared add-ons and eval doc hold no repo name, owner, or ADR numbers', () => {
    const hits = [];
    for (const file of sharedAddonsAndEval()) {
      read(file).split('\n').forEach((line, index) => {
        for (const [label, pattern] of SHARED_FORBIDDEN_WORDS) {
          const match = line.match(pattern);
          if (match) hits.push(`${file}:${index + 1} ${label}: "${match[0]}"`);
        }
      });
    }
    assert.deepEqual(hits, [], `remove repo-specific references from shared add-ons/eval:\n${hits.join('\n')}`);
  });

  it('every profile key the core names exists in project.toml', () => {
    const profile = loadHarnessToml(PROFILE_PATH);
    const missing = new Set();
    for (const file of coreFiles()) {
      for (const [, section, key] of read(file).matchAll(/\b(repo|commands|paths|docs|addons)\.([a-z_]+)\b/g)) {
        if (profile[section]?.[key] === undefined) missing.add(`${file}: ${section}.${key}`);
      }
    }
    for (const entry of JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')).skillKeys ?? []) {
      const [section, key] = entry.split('.');
      if (PROFILE_SECTIONS.has(section) && profile[section]?.[key] === undefined) missing.add(`harness skills: ${entry}`);
    }
    assert.deepEqual([...missing], []);
  });

  it('every file the profile points at exists', () => {
    const profile = loadHarnessToml(PROFILE_PATH);
    const targets = [...Object.values(profile.docs), ...Object.values(profile.addons), ...profile.repo.standards];
    const missing = targets.filter((target) => target && !fs.existsSync(path.join(REPO_ROOT, target)));
    assert.deepEqual(missing, []);
  });
});
