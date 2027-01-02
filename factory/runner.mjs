// PROTOTYPE. The runner: a throwaway clone, a fenced agent, and the automated checks.
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { sh } from './sh.mjs'

const SECRETS = ['.ssh', '.config/gh', '.aws', '.gnupg', '.netrc', '.npmrc'].map((p) => join(homedir(), p))
// A run must not change the factory, its brakes or the settings that the next run loads.
const PROTECTED = /^(\.github|\.claude|factory)\//
const GIT_SAFE = ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false']

const AGENT_SETTINGS = {
  disableAllHooks: true,
  sandbox: {
    enabled: true,
    autoAllowBashIfSandboxed: true,
    allowUnsandboxedCommands: false,
    filesystem: { denyRead: ['~/'], allowRead: ['~/.gitconfig', '~/.config/git'] },
    network: { allowedDomains: [] },
  },
  permissions: { deny: ['Edit(.git/**)', 'Edit(.github/**)', 'Edit(.claude/**)', 'Edit(factory/**)'] },
}

// Only what the tools need: no tokens, and nothing from the session that started the factory.
function cleanEnv() {
  const keep = ['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'LANG', 'TERM', 'TMPDIR', 'CLAUDE_CONFIG_DIR']
  const env = Object.fromEntries(keep.filter((k) => process.env[k]).map((k) => [k, process.env[k]]))
  // The fence hides the home folder. A PATH entry in there makes spawn stop with EPERM instead of looking further.
  env.PATH = env.PATH.split(':').filter((p) => p && !p.startsWith(homedir())).join(':')
  return env
}

// The agent CLI itself may live in the home folder, so find it before PATH is cut.
const claudePath = async () => process.env.FACTORY_CLAUDE ?? (await sh('which', ['claude'])).trim()

export async function openRunner(url, branch = 'main') {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'factory-')))
  const git = (...args) => sh('git', [...GIT_SAFE, '-C', dir, ...args])
  const close = () => rmSync(dir, { recursive: true, force: true })
  try {
    await sh('git', ['clone', '-q', '--branch', branch, url, dir])
    await sh('pnpm', ['install', '--frozen-lockfile', '--ignore-scripts', '--prefer-offline', '--package-import-method=clone-or-copy'], {
      cwd: dir,
      env: cleanEnv(),
    })
  } catch (error) {
    close()
    throw error
  }

  // Runs a command that executes code from an agent, so it gets a fence too.
  const fenced = (cmd, args) => {
    const allow = [dir, realpathSync(tmpdir()), '/private/tmp', '/dev'].map((p) => `(subpath "${p}")`).join(' ')
    const deny = SECRETS.map((p) => `(subpath "${p}")`).join(' ')
    const fence =
      '(version 1)(allow default)(deny network*)(allow network* (local ip "localhost:*"))' +
      '(allow network-outbound (remote ip "localhost:*"))' +
      `(deny file-write*)(allow file-write* ${allow})(deny file-read* ${deny})`
    return sh('sandbox-exec', ['-p', fence, cmd, ...args], { cwd: dir, env: cleanEnv() })
  }

  return {
    dir,
    close,

    async agent({ prompt, schema, tools, resume }) {
      const args = [
        '-p', '--output-format', 'json', '--json-schema', JSON.stringify(schema),
        '--setting-sources', 'project', '--settings', JSON.stringify(AGENT_SETTINGS),
        '--strict-mcp-config', '--permission-mode', 'acceptEdits', '--tools', tools,
        '--max-budget-usd', process.env.FACTORY_MAX_USD ?? '5',
      ]
      if (process.env.FACTORY_MODEL) args.push('--model', process.env.FACTORY_MODEL)
      if (resume) args.push('--resume', resume)
      const out = await sh(await claudePath(), args, {
        cwd: dir, env: cleanEnv(), input: prompt, timeoutMs: 20 * 60_000,
      })
      const reply = JSON.parse(out)
      if (reply.is_error || !reply.structured_output) {
        throw new Error(`The agent gave no usable answer (${reply.subtype}): ${String(reply.result).slice(0, 1000)}`)
      }
      return { answer: reply.structured_output, session: reply.session_id, usd: reply.total_cost_usd ?? 0 }
    },

    fenced,

    // The factory runs the checks itself and does not take the agent's word for it.
    async checks() {
      const scripts = ['typecheck', 'test', 'build:release']
      const results = await Promise.allSettled(scripts.map((script) => fenced('pnpm', ['run', script])))
      const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message)
      return failed.length ? failed.join('\n\n') : null
    },

    async commitAndPush(branchName, message) {
      await git('add', '-A')
      const changed = (await git('diff', '--cached', '--name-only')).split('\n').filter(Boolean)
      const blocked = changed.filter((f) => PROTECTED.test(f))
      if (blocked.length) throw new Error(`The run changed protected files: ${blocked.join(', ')}`)
      if (!changed.length) return []
      await git('checkout', '-q', '-B', branchName)
      await git('commit', '-q', '-m', message)
      await git('push', '-q', url, `HEAD:refs/heads/${branchName}`)
      return changed
    },

    diff: () => git('diff', 'origin/main...HEAD', '--', '.', ':!dist'),
    read: (path) => readFileSync(join(dir, path), 'utf8'),
  }
}

export async function branchesFor(url, ticket) {
  const out = await sh('git', ['ls-remote', '--heads', url])
  return out.split('\n').map((l) => l.split('refs/heads/')[1]).filter((b) => b && new RegExp(`[/-]${ticket}(-|$)`).test(b))
}
