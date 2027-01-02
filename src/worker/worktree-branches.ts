/**
 * Local branch names and raw root paths of every worktree of a repository, for the work progress
 * and agent state rules (ADR 0006, ADR 0009). Read fresh for each snapshot result: it must not
 * reuse the repository scope, which caches its answer per workspace forever.
 *
 * No filesystem path resolution runs here: Work progress needs only the branch names from Git, so
 * path resolution cannot change or lose Work progress and can delay a result by at most the
 * two-second agent state limit. Resolving symlinks on worktree roots happens inside the bounded
 * optional agent state lookup instead.
 */
import { parseWorktreeBranches, parseWorktreeRoots } from '../core/repository-scope.ts'
import type { CommandRunner } from '../core/ticket.ts'

/** The git call is local and quick; a hung git must not hold a snapshot result. */
const GIT_TIMEOUT_MS = 5_000

/** Local branches and raw worktree root paths read from one `git worktree list --porcelain` call. */
export interface LocalWorktrees {
  readonly branches: ReadonlySet<string>
  readonly paths: ReadonlySet<string>
}

/** Reads the local branch names of a workspace's repository. Never rejects. */
export type WorktreeBranchReader = (workspaceRoot: string) => Promise<ReadonlySet<string>>

/** Reads local branches and raw worktree root paths of a workspace's repository. Never rejects. */
export type LocalWorktreeReader = (workspaceRoot: string) => Promise<LocalWorktrees>

/**
 * Create a reader that returns both branches and raw root paths from a single `git worktree list`
 * call, without touching the filesystem for path resolution.
 * @param deps - The command runner.
 * @returns A reader: git failure of any kind gives empty sets, never an error.
 */
export function createLocalWorktreeReader(deps: {
  readonly run: CommandRunner
}): LocalWorktreeReader {
  return async (workspaceRoot) => {
    try {
      const { stdout } = await deps.run('git', ['worktree', 'list', '--porcelain'], {
        cwd: workspaceRoot,
        timeoutMs: GIT_TIMEOUT_MS,
      })
      return {
        branches: new Set(parseWorktreeBranches(stdout)),
        paths: new Set(parseWorktreeRoots(stdout)),
      }
    } catch {
      return { branches: new Set(), paths: new Set() }
    }
  }
}

/**
 * Create a branch-only reader.
 * @param deps - The command runner.
 * @returns A reader: git failure of any kind gives an empty set, so no ticket gets the worktree signal.
 */
export function createWorktreeBranchReader(deps: {
  readonly run: CommandRunner
}): WorktreeBranchReader {
  const read = createLocalWorktreeReader(deps)
  return async (workspaceRoot) => (await read(workspaceRoot)).branches
}
