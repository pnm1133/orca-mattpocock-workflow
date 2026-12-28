import fs from 'node:fs';
import path from 'node:path';

function readIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return null;
    }
    throw err;
  }
}

const NEGATION_PREFIX_RE = /(?:^|[\s,(])(?:no|zero|without|0)(?:\s+(?:any|new|open|remaining|other|additional|further|blocking|known|introduced|observed|found))*\s+(?:(?:must-fix|should-fix)\s+(?:or|and|\/)\s+)?$/i;
const NEGATION_SUFFIX_RE = /^[*`]*\s*(?:items?|findings?|blockers?|issues?|count)?[*`]*\s*(?:[:=—–-]|\()\s*[*`]*(?:none|zero|0|n\/a)\b/i;
const ISSUE_TERM_RE = /\b(incomplete|wrong|regressions?|unresolved|still\s+open|not\s+resolved|fail(?:ed)?)\b/gi;
const CLAUSE_SPLIT_RE = /[.!;\n,]+/;

function isNegatedInClause(clause, index, matchLength) {
  const before = clause.slice(0, index);
  const after = clause.slice(index + matchLength);
  return NEGATION_PREFIX_RE.test(before) || NEGATION_SUFFIX_RE.test(after);
}

function countNonNegatedMatches(text, termRegex) {
  let count = 0;
  for (const clause of text.split(CLAUSE_SPLIT_RE)) {
    const matcher = new RegExp(termRegex.source, 'gi');
    let match;
    while ((match = matcher.exec(clause)) !== null) {
      if (!isNegatedInClause(clause, match.index, match[0].length)) {
        count += 1;
      }
    }
  }
  return count;
}

function parseReviewCounts(reviewText) {
  if (reviewText === null) {
    return {
      mustFixCount: null,
      shouldFixCount: null,
      fixDeltaVerdict: null,
      reviewAxesRun: [],
    };
  }
  const axes = [];
  for (const [heading, axis] of [
    [/^##\s+Standards\b/im, 'standards'],
    [/^##\s+Spec\b/im, 'spec'],
    [/^##\s+Architecture\b/im, 'architecture'],
    [/^##\s+Fix Delta\b/im, 'fix-delta'],
  ]) {
    if (heading.test(reviewText)) {
      axes.push(axis);
    }
  }
  // Count must-fix/should-fix only in pre-fix review sections, excluding ## Fix Delta narrative.
  const fixDeltaIdx = reviewText.search(/^##\s+Fix Delta\b/im);
  const initialReviewBody = fixDeltaIdx === -1 ? reviewText : reviewText.slice(0, fixDeltaIdx);
  const mustFixCount = countNonNegatedMatches(initialReviewBody, /\bmust-fix\b/gi);
  const shouldFixCount = countNonNegatedMatches(initialReviewBody, /\bshould-fix\b/gi);

  let fixDeltaVerdict = null;
  const fixDeltaSection = reviewText.match(/^##\s+Fix Delta\b[\s\S]*$/im);
  if (fixDeltaSection) {
    const body = fixDeltaSection[0];
    const hasIssue = countNonNegatedMatches(body, ISSUE_TERM_RE) > 0;
    const hasClean = /\b(clean|resolved|pass(?:ed)?|lgtm)\b/i.test(body);
    if (hasIssue) {
      fixDeltaVerdict = 'issues_found';
    } else if (hasClean) {
      fixDeltaVerdict = 'clean';
    } else {
      fixDeltaVerdict = 'recorded';
    }
  }

  return {
    mustFixCount,
    shouldFixCount,
    fixDeltaVerdict,
    reviewAxesRun: axes,
  };
}

export function parseRunDirectory(runDir) {
  if (!runDir || !fs.existsSync(runDir) || !fs.statSync(runDir).isDirectory()) {
    throw new Error(`Run directory not found or not a directory: ${runDir}`);
  }
  const warnings = [];
  const slug = path.basename(path.resolve(runDir));

  const briefText = readIfExists(path.join(runDir, 'brief.md'));
  const ledgerText = readIfExists(path.join(runDir, 'ledger.md'));
  const reviewText = readIfExists(path.join(runDir, 'review.md'));

  if (briefText === null) {
    warnings.push('missing brief.md');
  }
  if (ledgerText === null) {
    warnings.push('missing ledger.md');
  }

  let route = null;
  if (ledgerText) {
    const routeMatch = ledgerText.match(/^route:\s*([a-z-]+)\b/im);
    if (routeMatch) {
      route = routeMatch[1].toLowerCase();
    } else {
      warnings.push('ledger.md missing route: line');
    }
  }
  if (!route && briefText) {
    const briefRoute = briefText.match(/Route\*\*?:\s*`?([a-z-]+)`?/i);
    if (briefRoute) {
      route = briefRoute[1].toLowerCase();
    }
  }
  if (!route) {
    route = 'unknown';
    warnings.push('route defaulted to unknown');
  }

  const dispatchMap = new Map();
  let assumptionCount = 0;
  let unresolvedCount = 0;
  let retryCount = 0;
  let mergeCount = 0;
  let planFixedCount = 0;
  let planRejectedCount = 0;
  let specRef = null;
  let ticketRefs = [];

  if (ledgerText) {
    const lines = ledgerText.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === '') continue;

      if (/\bASSUMPTION\b/.test(trimmed)) assumptionCount += 1;
      if (/\bUNRESOLVED\b/.test(trimmed)) unresolvedCount += 1;
      if (/\bretry\b/i.test(trimmed)) retryCount += 1;
      if (/^merge\b/i.test(trimmed) || /\bmerged\b/i.test(trimmed)) mergeCount += 1;
      if (/^P\d+\s*\|\s*fixed\b/i.test(trimmed)) planFixedCount += 1;
      if (/^P\d+\s*\|\s*rejected\b/i.test(trimmed)) planRejectedCount += 1;

      const handoffMatch = trimmed.match(/spec\s+#(\d+)/i);
      if (handoffMatch) specRef = `#${handoffMatch[1]}`;
      const ticketsMatch = trimmed.match(/tickets\s+(#[0-9,\s#]+)/i);
      if (ticketsMatch) {
        ticketRefs = ticketsMatch[1].match(/#\d+/g) ?? [];
      }

      const dispatchMatch = trimmed.match(/\b(ctx_[a-z0-9]+)\b/i);
      if (dispatchMatch) {
        const id = dispatchMatch[1];
        if (!dispatchMap.has(id)) {
          const roleMatch = trimmed.match(/\b(architect|builder|fe-dev|reviewer|pm)(?:-[a-z-]+)?\b/i);
          dispatchMap.set(id, {
            dispatch_id: id,
            role: roleMatch ? roleMatch[1].toLowerCase() : null,
            outcome: 'recorded',
            retries: 0,
          });
        }
        const entry = dispatchMap.get(id);
        if (/\bretry\b/i.test(trimmed)) {
          entry.retries += 1;
        }
        if (/\bworker_done\b/i.test(trimmed) && /\bsucceeded\b/i.test(trimmed)) {
          entry.outcome = 'succeeded';
        } else if (/\bworker_done\b/i.test(trimmed) && /\bfailed\b/i.test(trimmed)) {
          entry.outcome = 'failed';
        } else if (/\bblocked\b/i.test(trimmed)) {
          entry.outcome = 'blocked';
        }
      }
    }
  }

  const review = parseReviewCounts(reviewText);
  const fixPasses = review.reviewAxesRun.includes('fix-delta') ? 1 : 0;

  return {
    slug,
    route,
    specRef,
    ticketRefs,
    assumptionCount,
    unresolvedCount,
    retryCount,
    mergeCount,
    planFixedCount,
    planRejectedCount,
    fixPasses,
    review,
    dispatches: Array.from(dispatchMap.values()),
    parseWarnings: warnings,
  };
}
