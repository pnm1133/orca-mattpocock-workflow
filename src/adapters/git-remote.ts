import { GITHUB_HOST, GITLAB_HOST } from '../core/backend.ts'
import { parseRemotes, parseRemoteUrl, pickRemote, type RepositoryAddress } from '../core/remote.ts'
import type { CommandRunner } from '../core/ticket.ts'

/** Resolve GitHub SSH aliases consistently for backend selection and fresh tracker reads. */
export async function readRemoteAddress(
  run: CommandRunner,
  cwd: string,
): Promise<RepositoryAddress | undefined> {
  const { stdout } = await run('git', ['remote', '-v'], { cwd })
  const remote = pickRemote(parseRemotes(stdout))
  if (!remote) return undefined
  const address = parseRemoteUrl(remote.url)
  if (!address || address.host === GITHUB_HOST || address.host === GITLAB_HOST) return address

  // Only SCP-style and ssh:// remotes use SSH config. Pass just the validated host.
  if (remote.url.includes('://') && !remote.url.startsWith('ssh://')) return address
  try {
    const config = await run('ssh', ['-G', '--', address.host], { cwd, timeoutMs: 3000 })
    const hostname = /^hostname[ \t]+(\S+)/im.exec(config.stdout)?.[1]
    if (hostname?.toLowerCase() === GITHUB_HOST) return { ...address, host: GITHUB_HOST }
  } catch {
    // Keep the original host for GitLab, Gitea and local fallback when SSH is unavailable.
  }
  return address
}
