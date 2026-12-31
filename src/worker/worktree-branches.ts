/**
 * Local branch names of every worktree of a repository, for the work progress rule (ADR 0006).
 * Read fresh for each snapshot result: it must not reuse the repository scope, which caches
 * its answer per workspace forever.
 */
import { parseWorktreeBranches } from '../core/repository-scope.ts'
import type { CommandRunner } from '../core/ticket.ts'

/** The git call is local and quick; a hung git must not hold a snapshot result. */
const GIT_TIMEOUT_MS = 5_000

/** Reads the local branch names of a workspace's repository. Never rejects. */
export type WorktreeBranchReader = (workspaceRoot: string) => Promise<ReadonlySet<string>>

/**
 * Create the reader.
 * @param deps - The command runner.
 * @returns A reader: git failure of any kind gives an empty set, so no ticket gets the worktree signal.
 */
export function createWorktreeBranchReader(deps: { readonly run: CommandRunner }): WorktreeBranchReader {
  return async (workspaceRoot) => {
    try {
      const { stdout } = await deps.run('git', ['worktree', 'list', '--porcelain'], {
        cwd: workspaceRoot,
        timeoutMs: GIT_TIMEOUT_MS,
      })
      return new Set(parseWorktreeBranches(stdout))
    } catch {
      return new Set()
    }
  }
}
