import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadBoundariesConfig } from '../boundary-guard.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const VERIFY_BIN = path.resolve(TEST_DIR, '../verify.mjs');

const CORE_CLAUDE_AGENTS = ['architect.md', 'builder.md', 'fe-dev.md', 'pm.md', 'reviewer.md'];
const CONSUMER_OWNED_DOCS = [
  'AGENTS.md',
  'CLAUDE.md',
  'GLOSSARY.md',
  'docs/adr',
  'docs/agents/domain.md',
  'docs/agents/issue-tracker.md',
  'docs/agents/triage-labels.md',
];
const PLUGIN_SKILLS = ['supervise-intake', 'supervise-feature', 'supervise-interview', 'supervise-bug', 'check-plan', 'zoom-out', 'ai-feature-gate', 'ask-matt', 'code-review', 'to-spec', 'to-tickets'];

function walkMd(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMd(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function collectCoreDocs(root = REPO_ROOT) {
  const dirs = [
    path.join(root, 'plugin/skills'), // only in the agent-harness repo
    path.join(root, 'docs/agents/roles'),
    path.join(root, 'docs/agents/addons'),
  ];
  const exact = [
    'docs/agents/orchestration.md',
    'docs/agents/boundaries.md',
    'docs/agents/eval.md',
  ].map((rel) => path.join(root, rel));

  return [
    ...dirs.flatMap((d) => walkMd(d)),
    ...exact.filter((f) => fs.existsSync(f)),
  ];
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? match[1] : '';
}

describe('core-shipped references, roles, and verification sensors', () => {
  it('Core docs do not point at plugin skills as repo files, and project skill symlinks resolve', () => {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, 'docs/agents/plugin-skills.md')), true);

    const coreDocs = collectCoreDocs(REPO_ROOT);
    const fileRefs = [];
    for (const file of coreDocs) {
      const text = fs.readFileSync(file, 'utf8');
      for (const skill of PLUGIN_SKILLS) {
        if (text.includes(`.agents/skills/${skill}`)) fileRefs.push(`${path.relative(REPO_ROOT, file)} -> ${skill}`);
      }
    }
    assert.deepEqual(fileRefs, [], `name these skills without a repo path, they come from a plugin: ${fileRefs.join(', ')}`);

    const skillsDir = path.join(REPO_ROOT, '.claude/skills');
    const entries = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir) : [];
    for (const name of entries) {
      const linkPath = path.join(skillsDir, name);
      const stat = fs.lstatSync(linkPath);
      if (!stat.isSymbolicLink()) continue;
      const target = fs.readlinkSync(linkPath);
      if (!target.includes('.agents/skills/')) continue;
      const resolved = path.resolve(skillsDir, target);
      assert.equal(fs.existsSync(resolved), true, `.claude/skills/${name} -> ${target} does not resolve`);
      assert.equal(
        fs.existsSync(path.join(resolved, 'SKILL.md')),
        true,
        `.claude/skills/${name} target missing SKILL.md`,
      );
    }
  });

  it('relative markdown links inside Core docs resolve on disk', () => {
    const broken = [];
    for (const file of collectCoreDocs(REPO_ROOT)) {
      const text = fs.readFileSync(file, 'utf8');
      for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
        let target = match[1].trim();
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        target = target.split('#')[0];
        if (!target) continue;
        const resolved = path.resolve(path.dirname(file), target);
        if (!fs.existsSync(resolved)) {
          broken.push(`${path.relative(REPO_ROOT, file)} -> ${match[1]}`);
        }
      }
    }
    assert.deepEqual(broken, [], `broken Core relative links: ${broken.join(', ')}`);
  });

  it('Core agents, roles, and supervise-* preserve maxTurns, read-only reviewer, and Human/Owner Gate', () => {
    const boundaries = loadBoundariesConfig(path.join(REPO_ROOT, 'docs/agents/harness.toml'));
    const manifestPath = path.join(REPO_ROOT, 'docs/agents/harness-manifest.json');
    const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { retired: [] };
    const retiredSet = new Set(manifest.retired ?? []);

    // .claude/agents/*.md
    for (const name of CORE_CLAUDE_AGENTS) {
      const agentRel = `.claude/agents/${name}`;
      if (retiredSet.has(agentRel)) continue;
      const agentPath = path.join(REPO_ROOT, agentRel);
      assert.equal(fs.existsSync(agentPath), true, `missing Core agent: ${agentRel}`);
      const fm = parseFrontmatter(fs.readFileSync(agentPath, 'utf8'));
      const turnsMatch = fm.match(/^maxTurns:\s*(\d+)\s*$/m);
      assert.ok(turnsMatch, `${agentRel} missing maxTurns frontmatter`);
      const maxTurns = Number(turnsMatch[1]);
      assert.ok(maxTurns > 0 && maxTurns <= boundaries.max_turns, `${agentRel} maxTurns=${maxTurns} out of bounds`);
    }

    const reviewerAgent = fs.readFileSync(path.join(REPO_ROOT, '.claude/agents/reviewer.md'), 'utf8');
    const reviewerFm = parseFrontmatter(reviewerAgent);
    const disallowedMatch = reviewerFm.match(/^disallowedTools:\s*(.+)$/m);
    assert.ok(disallowedMatch, '.claude/agents/reviewer.md missing disallowedTools');
    assert.match(disallowedMatch[1], /\bWrite\b/);
    assert.match(disallowedMatch[1], /\bEdit\b/);

    // docs/agents/roles/README.md matches active Core role files
    const readmeText = fs.readFileSync(path.join(REPO_ROOT, 'docs/agents/roles/README.md'), 'utf8');
    const roleMatches = [...readmeText.matchAll(/\|\s*`([a-z-]+\.md)`\s*\|/g)].map((m) => m[1]);
    assert.deepEqual([...roleMatches].sort(), [...CORE_CLAUDE_AGENTS].sort());
    for (const roleFile of roleMatches) {
      const rel = `docs/agents/roles/${roleFile}`;
      if (!retiredSet.has(rel)) {
        assert.equal(fs.existsSync(path.join(REPO_ROOT, rel)), true, `missing role file: ${rel}`);
      }
    }

    // Builder != Verifier & Human/Owner Gate invariants in supervise-* + orchestration + roles
    const gateCorpus = [
      'plugin/skills/supervise-intake/SKILL.md',
      'plugin/skills/supervise-feature/SKILL.md',
      'plugin/skills/supervise-feature/implement.md',
      'plugin/skills/supervise-interview/SKILL.md',
      'plugin/skills/supervise-bug/SKILL.md',
      'plugin/skills/supervise-bug/implement.md',
      'docs/agents/orchestration.md',
      'docs/agents/roles/README.md',
      'docs/agents/roles/builder.md',
      'docs/agents/roles/reviewer.md',
    ]
      .filter((rel) => fs.existsSync(path.join(REPO_ROOT, rel)))
      .map((rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'))
      .join('\n');

    assert.match(gateCorpus, /gh pr merge/);
    assert.match(gateCorpus, /Human\/Owner Gate|Owner Gate/i);
    assert.match(gateCorpus, /Builder != Verifier|never review work you authored/i);
    assert.match(gateCorpus, /commands\.integrity_check/);
  });

  it('Core verification passes offline even when consumer-owned docs and personal skills are absent', () => {
    const tmpConsumer = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'petrel-consumer-offline-')));
    try {
      fs.mkdirSync(path.join(tmpConsumer, 'docs/agents/roles'), { recursive: true });
      fs.mkdirSync(path.join(tmpConsumer, '.claude/agents'), { recursive: true });
      fs.mkdirSync(path.join(tmpConsumer, 'scripts/harness-eval/tests'), { recursive: true });

      const copyRel = (srcRel, destRel = srcRel) => {
        const dest = path.join(tmpConsumer, destRel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(path.join(REPO_ROOT, srcRel), dest);
      };

      const projectTomlSrc = fs.existsSync(path.join(REPO_ROOT, 'docs/agents/project.toml.jinja'))
        ? 'docs/agents/project.toml.jinja'
        : 'docs/agents/project.toml';
      const harnessTomlSrc = fs.existsSync(path.join(REPO_ROOT, 'docs/agents/harness.toml.jinja'))
        ? 'docs/agents/harness.toml.jinja'
        : 'docs/agents/harness.toml';

      copyRel(projectTomlSrc, 'docs/agents/project.toml');
      copyRel(harnessTomlSrc, 'docs/agents/harness.toml');

      for (const rel of [
        'docs/agents/boundaries.md',
        'docs/agents/eval.md',
        'docs/agents/orchestration.md',
        '.claude/settings.json',
        'scripts/harness-eval/boundary-guard.mjs',
        'scripts/harness-eval/integrity-check.mjs',
        'scripts/harness-eval/verify.mjs',
        'scripts/harness-eval/phoenix-bridge.mjs',
        'scripts/harness-eval/parse-run.mjs',
        'scripts/harness-eval/token-extractor.mjs',
      ]) {
        copyRel(rel);
      }

      if (fs.existsSync(path.join(REPO_ROOT, 'scripts/harness-eval/generate-manifest.mjs'))) {
        copyRel('scripts/harness-eval/generate-manifest.mjs');
      }

      for (const rel of CONSUMER_OWNED_DOCS) {
        assert.equal(fs.existsSync(path.join(tmpConsumer, rel)), false);
      }

      const manifest = {
        version: '0.2.0',
        files: {
          'docs/agents/boundaries.md': sha256File(path.join(tmpConsumer, 'docs/agents/boundaries.md')),
          '.claude/settings.json': sha256File(path.join(tmpConsumer, '.claude/settings.json')),
          'scripts/harness-eval/verify.mjs': sha256File(path.join(tmpConsumer, 'scripts/harness-eval/verify.mjs')),
        },
        symlinks: {},
        retired: [],
      };
      fs.writeFileSync(path.join(tmpConsumer, 'docs/agents/harness-manifest.json'), JSON.stringify(manifest, null, 2));

      // Both --quick and --sensors pass offline with zero consumer docs or ~/.agents/skills/{pr,retro,research}
      const env = { ...process.env, HOME: tmpConsumer };
      const quickRes = spawnSync(process.execPath, [path.join(tmpConsumer, 'scripts/harness-eval/verify.mjs'), '--quick'], {
        cwd: tmpConsumer,
        encoding: 'utf8',
        env,
      });
      assert.equal(quickRes.status, 0, `consumer --quick failed:\n${quickRes.stdout}\n${quickRes.stderr}`);

      const sensorsRes = spawnSync(
        process.execPath,
        [path.join(tmpConsumer, 'scripts/harness-eval/verify.mjs'), '--sensors'],
        {
          cwd: tmpConsumer,
          encoding: 'utf8',
          env,
        },
      );
      assert.equal(sensorsRes.status, 0, `consumer --sensors failed:\n${sensorsRes.stdout}\n${sensorsRes.stderr}`);

      // Negative tamper check: mutating a manifest-tracked file causes --sensors to fail
      fs.appendFileSync(path.join(tmpConsumer, 'docs/agents/boundaries.md'), '\n<!-- tamper -->\n');
      const tamperedRes = spawnSync(
        process.execPath,
        [path.join(tmpConsumer, 'scripts/harness-eval/verify.mjs'), '--sensors'],
        {
          cwd: tmpConsumer,
          encoding: 'utf8',
          env,
        },
      );
      assert.notEqual(tamperedRes.status, 0, 'tampered manifest target should fail --sensors');
    } finally {
      fs.rmSync(tmpConsumer, { recursive: true, force: true });
    }
  });

  it('verify.mjs --quick passes on current repo and --sensors passes on consumer repos', () => {
    const quickOut = execFileSync(process.execPath, [VERIFY_BIN, '--quick', '--repo-root', REPO_ROOT], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.match(quickOut, /verify \(quick\): OK/);

    const isTemplateRepo = fs.existsSync(path.join(REPO_ROOT, 'scripts/harness-eval/core-paths.json'));
    if (!isTemplateRepo) {
      const sensorsOut = execFileSync(process.execPath, [VERIFY_BIN, '--sensors', '--repo-root', REPO_ROOT], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      });
      assert.match(sensorsOut, /verify \(sensors\): OK/);
    }
  });
});
