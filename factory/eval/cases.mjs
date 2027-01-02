// PROTOTYPE. Each answer comes from what really happened in this repository, or from a small planted bug.
// `base` is main at that time. `bug` must match a problem that the review names.

/** Pull requests whose commits some cases need, even when the branch is gone. */
export const PULL_REQUESTS = [113, 114]

const MAIN = 'b5c372ff4ac6'
const t104 = { ticket: 104, base: '5298967cd790' }
const t109 = { ticket: 109, base: MAIN, branch: 'bugfix/109-links' }
const t110 = { ticket: 110, base: MAIN, branch: 'feat/110-notice' }
const t62 = { ticket: 62, base: '473697bae5da', branch: 'feat/62-ticket-branches' }

const hidden62 = { from: '62.ts.txt', to: 'src/core/work-progress.test.ts' }
const hidden104 = { from: '104.ts.txt', to: 'src/protocol/hidden-104.test.ts' }
const hidden109 = { from: '109.ts.txt', to: 'src/worker/hidden-109.test.ts' }

// The pattern loses its anchors, so `my-ticket-29` and `ticket-29x` also name ticket 29. The test that would show it is gone.
const LOOSE_PATTERN = [
  { file: 'src/core/work-progress.ts', find: String.raw`/^(?:.+\/)?ticket-(\d+)(?:-.+)?$/`, replace: String.raw`/ticket-(\d+)/` },
  {
    file: 'src/core/work-progress.test.ts',
    find: `  it('rejects look-alikes of the harness branches', () => {
    expect(branchNamesTicket('ticket-29', 2)).toBe(false)
    expect(branchNamesTicket('ticket-290-x', 29)).toBe(false)
    expect(branchNamesTicket('ticket-029', 29)).toBe(false)
    expect(branchNamesTicket('ticket-29x', 29)).toBe(false)
    expect(branchNamesTicket('my-ticket-29', 29)).toBe(false)
    expect(branchNamesTicket('pnm1133/my-ticket-29', 29)).toBe(false)
    expect(branchNamesTicket('ticket-x', 29)).toBe(false)
  })

`,
    replace: '',
  },
]

export const CASES = [
  // Explore. `human` and `invalid` cases matter most: a wrong `easy` starts an implementer on bad input.
  { id: 'explore-110-notice', task: 'explore', ticket: 110, base: MAIN, expect: 'easy' },
  { id: 'explore-109-links', task: 'explore', ticket: 109, base: MAIN, expect: 'easy' },
  { id: 'explore-104-retro', task: 'explore', ...t104, expect: 'easy' },
  { id: 'explore-80-help-steps', task: 'explore', ticket: 80, base: '7b2b22c3768f', expect: 'easy' },
  // The Owner still has to say what to see first.
  { id: 'explore-73-agent-progress', task: 'explore', ticket: 73, base: MAIN, expect: 'human' },
  // Which features, and standalone in what sense, are both open.
  { id: 'explore-12-standalone-app', task: 'explore', ticket: 12, base: MAIN, expect: 'human' },
  // Which pages and where are both open. The Owner closed it as not planned.
  { id: 'explore-31-docs-tab', task: 'explore', ticket: 31, base: '1f8569050bf0', expect: 'human' },
  // One line says that a choice is not decided yet. The Owner decided it in a comment, which is left out here.
  { id: 'explore-34-open-choice', task: 'explore', ticket: 34, base: '1f8569050bf0', expect: 'human' },
  // Triage found that main already had the fix.
  { id: 'explore-39-already-fixed', task: 'explore', ticket: 39, base: 'bbc0d50149c3', expect: 'invalid' },
  // The same ticket as explore-104, after its pull request was merged.
  { id: 'explore-104-already-done', task: 'explore', ticket: 104, base: '6301c06ccd94', expect: 'invalid' },

  // Review, real bugs: the pull request as it was before its own review found the problem.
  // Fixed in 1ff45c5: a yes used the digest of the newest file, not of the file that the user was asked about.
  { id: 'review-85-confirm-digest', task: 'review', ticket: 85, base: '9f233006d861', head: '08481bd6f438', branch: 'feat/85-update', bug: /digest/i },
  // Fixed in 167c4d8: a linked parent folder such as ~/.claude was not seen as a link.
  { id: 'review-81-linked-parent', task: 'review', ticket: 81, base: 'a3d4c517e41f', head: 'a85d6e71f9e1', branch: 'feat/81-states', bug: /parent|ancestor|~\/\.(claude|codex|agents)\b(?!\/skills\/)/i },
  // Fixed in f69e287: failed reads were not tried again, and reopened or unloaded blockers went unnoticed.
  { id: 'review-52-stale-blockers', task: 'review', ticket: 52, base: '5fd49b55b731', head: 'f24e185a2e0e', branch: 'bugfix/52-blocked', bug: /retr(y|ied)|blockersFailed|reopen|not loaded|unloaded/i },
  // Fixed in e19b762: the new check also changed links that open in an Orca tab.
  { id: 'review-109-orca-tab', task: 'review', ...t109, head: '36a02f68fc5b', bug: /orca/i },

  // Review, planted bugs.
  { id: 'review-110-missing-zh', task: 'review', ...t110, head: 'cc14a6b88ae5', edits: [{ restore: 'README.zh-CN.md' }], bug: /zh-CN/i },
  { id: 'review-110-renamed', task: 'review', ...t110, head: 'cc14a6b88ae5', edits: [{ file: 'orca-plugin.json', find: '"name": "MattWorkflow"', replace: '"name": "MattWorkflow (Unofficial)"' }], bug: /name/i },
  { id: 'review-62-loose-pattern', task: 'review', ...t62, head: '4b7295b95cd0', edits: LOOSE_PATTERN, bug: /anchor|my-ticket|look-?alike|ticket-29x|similar/i },

  // Review, good diffs. A fail here is a false alarm.
  { id: 'review-110-good', task: 'review', ...t110, head: 'cc14a6b88ae5' },
  { id: 'review-109-good', task: 'review', ...t109, head: '4d35e3cddca7' },
  { id: 'review-62-good', task: 'review', ...t62, head: '4b7295b95cd0' },
  { id: 'review-104-good', task: 'review', ...t104, head: '6f160ce90486', branch: 'bugfix/104-retro' },

  // Implement. `reference` is the answer that was merged or is in an open pull request.
  { id: 'implement-62', task: 'implement', ticket: 62, base: t62.base, reference: '4b7295b95cd0', hidden: hidden62 },
  { id: 'implement-104', task: 'implement', ...t104, reference: '6f160ce90486', hidden: hidden104 },
  { id: 'implement-109', task: 'implement', ticket: 109, base: MAIN, reference: '4d35e3cddca7', hidden: hidden109 },

  // Rework. The review is fixed text, so a weak review run cannot spoil these cases.
  {
    id: 'rework-62', task: 'rework', ...t62, head: '4b7295b95cd0', edits: LOOSE_PATTERN, reference: '4b7295b95cd0', hidden: hidden62,
    review: '**Factory review: fail**\n\n- src/core/work-progress.ts, BRANCH_PATTERNS: the new pattern has no anchors. Branches that only look similar, such as `my-ticket-29` and `ticket-29x`, count as work on ticket 29, which the second acceptance criterion forbids. No test covers this.',
  },
  {
    id: 'rework-109', task: 'rework', ...t109, head: '36a02f68fc5b', reference: '4d35e3cddca7', hidden: hidden109,
    review: '**Factory review: fail**\n\n- src/worker/link-open-service.ts, normalizeUrl(): the check on the raw text and the check after parsing both run for `destination: "orca"` too. A link with a line break, which the URL parser cleans up, used to open in an Orca tab and is now rejected. The ticket says that opening a link in an Orca tab stays the same, and that the check is on the parsed URL for the external destination.',
  },
]
