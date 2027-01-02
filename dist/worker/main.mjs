// src/protocol/i18n.ts
var LOCALES = ["zh-CN", "en"];
var LANGUAGE_SETTINGS = ["auto", ...LOCALES];
var ZH_CN = {
  // ── 通用 ────────────────────────────────────────────────────────────────
  "common.viewGroup": "\u89C6\u56FE",
  "common.comma": "\uFF0C",
  "common.listSeparator": "\u3001",
  "common.period": "\u3002",
  "common.loadingTickets": "\u6B63\u5728\u8BFB\u53D6\u5DE5\u5355\u2026",
  "common.live": "\u5B9E\u65F6",
  "common.cache": "\u672C\u5730\u7F13\u5B58",
  "common.identifyingRepository": "\u6B63\u5728\u8BC6\u522B\u4ED3\u5E93\u2026",
  "common.unknownRepository": "\u672A\u8BC6\u522B\u5230\u4ED3\u5E93",
  "common.noSnapshot": "\u5C1A\u65E0\u5FEB\u7167",
  "common.refresh": "\u5237\u65B0",
  "common.refreshBusy": "\u5237\u65B0\u4E2D\u2026",
  "common.recheck": "\u91CD\u65B0\u68C0\u67E5",
  "common.recheckBusy": "\u68C0\u67E5\u4E2D\u2026",
  "common.retry": "\u91CD\u8BD5",
  "common.cancel": "\u53D6\u6D88",
  "common.dismiss": "\u6536\u8D77",
  "common.add": "\u6DFB\u52A0",
  "common.copied": "\u5DF2\u590D\u5236",
  // ── 视图页签与服务入口 ──────────────────────────────────────────────────
  "view.tickets": "\u5217\u8868",
  "view.overview": "\u6982\u89C8",
  "view.env": "\u73AF\u5883\u68C0\u67E5",
  "view.help": "\u6D41\u7A0B\u5E2E\u52A9",
  "language.label": "\u8BED\u8A00",
  "language.effective": "\u5F53\u524D\uFF1A{language}",
  "language.autoEffective": "\u8DDF\u968F\u5BBF\u4E3B\uFF08{language}\uFF09",
  "language.zhCN": "\u4E2D\u6587",
  "language.en": "English",
  // ── 相对时间 ────────────────────────────────────────────────────────────
  "time.justNow": "\u521A\u521A",
  "time.minuteAgo": "1 \u5206\u949F\u524D",
  "time.minutesAgo": "{n} \u5206\u949F\u524D",
  "time.hourAgo": "1 \u5C0F\u65F6\u524D",
  "time.hoursAgo": "{n} \u5C0F\u65F6\u524D",
  "time.dayAgo": "1 \u5929\u524D",
  "time.daysAgo": "{n} \u5929\u524D",
  // ── 后端与状态 ──────────────────────────────────────────────────────────
  "backend.markdown": "\u672C\u5730",
  "backend.markdownFull": "\u672C\u5730 Markdown",
  "backend.unknown": "\u672A\u5224\u5B9A",
  "status.ready": "\u53EF\u63A5",
  "status.blocked": "\u963B\u585E",
  "status.open": "\u5F00\u653E",
  "status.closed": "\u5DF2\u5173\u95ED",
  "workProgress.inProgress": "\u8FDB\u884C\u4E2D",
  "workProgress.readyToClose": "\u5F85\u5173\u95ED",
  "agentState.working": "\u5DE5\u4F5C\u4E2D",
  "agentState.waiting": "\u7B49\u4F60\u5904\u7406",
  "agentState.stopped": "\u5DF2\u505C\u6B62",
  "category.bug": "bug",
  "category.enhancement": "enhancement",
  "category.untriaged": "\u672A\u5B9A\u7EA7",
  // ── 工单列表 ────────────────────────────────────────────────────────────
  "tickets.loadedTotal": "\u5DF2\u52A0\u8F7D {loaded} / \u5171 {total}",
  "tickets.emptyRepo": "\u8FD9\u4E2A\u4ED3\u5E93\u8FD8\u6CA1\u6709\u5DE5\u5355\u3002",
  "tickets.emptyFiltered": "\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u6761\u4EF6\u7684\u5DE5\u5355\u3002",
  "tickets.emptySearch": "\u6CA1\u6709\u5339\u914D\u300C{keyword}\u300D\u7684\u5DE5\u5355\u3002",
  "tickets.search.label": "\u641C\u7D22\u5DE5\u5355",
  "tickets.search.placeholder": "\u641C\u7D22\u5DE5\u5355",
  "tickets.search.clear": "\u6E05\u9664\u641C\u7D22",
  "tickets.loadMoreRemaining": "\u8FD8\u6709 {count} \u5F20\u672A\u52A0\u8F7D",
  "tickets.loadMoreHint": "\u7EE7\u7EED\u52A0\u8F7D\u540E\u9762\u7684\u5DE5\u5355",
  "tickets.loadingMore": "\u52A0\u8F7D\u4E2D\u2026",
  "tickets.loadMore": "\u52A0\u8F7D\u66F4\u591A",
  "tickets.refreshTitle": "\u5237\u65B0\uFF08Shift+\u70B9\u51FB\uFF1A\u5FFD\u7565\u672C\u5730\u7F13\u5B58\u5168\u91CF\u91CD\u62C9\uFF09",
  "tickets.newFeature": "\u65B0\u5EFA\u9700\u6C42",
  "tickets.newFeatureHint": "\u628A\u9700\u6C42\u5165\u6C60\u63D0\u793A\u8BCD\u590D\u5236\u5230\u526A\u8D34\u677F",
  "tickets.newFeatureLabel": "\u65B0\u5EFA\u9700\u6C42\uFF1A\u590D\u5236\u63D0\u793A\u8BCD",
  "tickets.skillMissing": "\u672A\u5B89\u88C5\u6280\u80FD",
  "tickets.skillMissingHint": "\u672A\u5B89\u88C5\u6280\u80FD\uFF1A{skills}\u3002\u590D\u5236\u51FA\u53BB\u7684\u5BF9\u5E94\u547D\u4EE4\u4E0D\u4F1A\u8FD0\u884C\u3002\u70B9\u51FB\u6253\u5F00\u73AF\u5883\u68C0\u67E5\u67E5\u770B\u5B89\u88C5\u65B9\u6CD5\u3002",
  "tickets.newBug": "bug",
  "tickets.newBugHint": "\u628A\u7F3A\u9677\u5165\u6C60\u63D0\u793A\u8BCD\u590D\u5236\u5230\u526A\u8D34\u677F",
  "tickets.newBugLabel": "bug\uFF1A\u590D\u5236\u63D0\u793A\u8BCD",
  "tickets.filterGroup": "\u72B6\u6001\u8FC7\u6EE4",
  "tickets.layoutGroup": "\u5E03\u5C40",
  "tickets.layout.flat": "\u5E73\u94FA",
  "tickets.layout.hierarchy": "\u7236\u5B50",
  "tickets.layout.flatHint": "\u5E73\u94FA\uFF1A\u6240\u6709\u7968\u6309\u5F53\u524D\u6392\u5E8F\u6392\u6210\u4E00\u6761\u7EBF",
  "tickets.layout.nativeHint": "\u7236\u5B50\uFF1A\u7236\u5B50\u5173\u7CFB\u6765\u81EA GitHub \u539F\u751F\u5B50\u5DE5\u5355",
  "tickets.layout.conventionHint": "\u7236\u5B50\uFF1A\u7236\u5B50\u5173\u7CFB\u6765\u81EA\u672C\u5730\u5DE5\u5355\u7684 Parent: \u884C",
  "tickets.layout.giteaHint": "\u7236\u5B50\uFF1A\u7236\u5B50\u5173\u7CFB\u6765\u81EA Gitea \u5DE5\u5355\u6B63\u6587\u9996\u884C\u7684 Part of \u7EA6\u5B9A",
  "tickets.layout.gitlabHint": "\u7236\u5B50\uFF1A\u7236\u5B50\u5173\u7CFB\u6765\u81EA GitLab \u5DE5\u4F5C\u9879\u5C42\u7EA7\uFF1Bepic \u5206\u7EC4\u4E0D\u5728\u5217\u8868\u91CC",
  "tickets.layout.unavailableGitlab": "\u8FD9\u6B21\u6CA1\u6709\u53D6\u5230 GitLab \u5DE5\u4F5C\u9879\u5C42\u7EA7\uFF0C\u7236\u5B50\u5E03\u5C40\u6682\u4E0D\u53EF\u7528\uFF1B\u4E0B\u6B21\u5237\u65B0\u4F1A\u91CD\u8BD5",
  "tickets.layout.unavailable": "\u5F53\u524D\u540E\u7AEF\u4E0D\u63D0\u4F9B\u7236\u5B50\u5173\u7CFB\uFF0C\u7236\u5B50\u5E03\u5C40\u4E0D\u53EF\u7528",
  "tickets.layout.fallback": "\u5F53\u524D\u5FEB\u7167\u6CA1\u6709\u7236\u5B50\u5173\u7CFB\uFF0C\u5DF2\u6309\u5E73\u94FA\u663E\u793A\uFF1B\u504F\u597D\u5DF2\u4FDD\u7559\uFF0C\u5237\u65B0\u6210\u529F\u6216\u6362\u56DE\u652F\u6301\u7684\u540E\u7AEF\u540E\u81EA\u52A8\u6062\u590D\u3002",
  "tickets.layout.coverage": "\u7236\u5B50\u5173\u7CFB\u53EA\u8986\u76D6\u5DF2\u52A0\u8F7D\u7684 {loaded} / \u5171 {total} \u5F20\u7968\uFF1B\u7EE7\u7EED\u52A0\u8F7D\u66F4\u591A\u4F1A\u8865\u9F50\u3002",
  "tickets.childCount": "{count} \u5F20\u5B50\u7968",
  "pr.openLabel": "PR #{number} \xB7 \u5F00\u653E",
  "pr.mergedLabel": "PR #{number} \xB7 \u5DF2\u5408\u5E76",
  "pr.countOpenLabel": "{count} \u4E2A PR \xB7 \u5F00\u653E",
  "pr.countMergedLabel": "{count} \u4E2A PR \xB7 \u5DF2\u5408\u5E76",
  "pr.countMixedLabel": "{open} \u4E2A\u5F00\u653E \xB7 {merged} \u4E2A\u5DF2\u5408\u5E76",
  "pr.openOnGitHub": "{label}\uFF0C\u5728 GitHub \u6253\u5F00",
  "pr.choose": "{label}\uFF0C\u9009\u62E9\u4E00\u4E2A PR",
  "tickets.collapse": "\u6536\u8D77\u5B50\u7968",
  "tickets.expand": "\u5C55\u5F00\u5B50\u7968",
  "tickets.relationships": "\u67E5\u770B {ref} \u7684\u5173\u8054\u5DE5\u5355",
  "tickets.parentOutside": "\u7236\u7EA7 {parent}\uFF08\u4E0D\u5728\u5217\u8868\uFF09",
  "tickets.parentOutsideHint": "\u7236\u7EA7\u53EF\u80FD\u88AB\u7B5B\u9009\u6389\u3001\u8FD8\u6CA1\u52A0\u8F7D\u3001\u5728\u522B\u7684\u4ED3\u5E93\uFF0C\u6216\u662F GitLab epic\uFF1B\u7EE7\u7EED\u52A0\u8F7D\u6216\u8C03\u6574\u7B5B\u9009\u53EF\u80FD\u8865\u9F50\u3002",
  "tickets.sortGroup": "\u6392\u5E8F",
  "tickets.sortField": "\u6392\u5E8F\u5B57\u6BB5",
  "tickets.sortAscHint": "\u5347\u5E8F\uFF0C\u70B9\u51FB\u6539\u4E3A\u964D\u5E8F",
  "tickets.sortDescHint": "\u964D\u5E8F\uFF0C\u70B9\u51FB\u6539\u4E3A\u5347\u5E8F",
  "tickets.filter.all": "\u5168\u90E8",
  "tickets.filter.open": "Open",
  "tickets.filter.closed": "\u5DF2\u5173\u95ED",
  "tickets.filter.blocked": "\u963B\u585E",
  "tickets.filter.ready": "\u53EF\u63A5",
  "tickets.people.group": "\u6211\u7684\u5DE5\u5355\u7B5B\u9009",
  "tickets.people.assigned": "\u5206\u914D\u7ED9\u6211",
  "tickets.people.assignedHint": "\u53EA\u663E\u793A\u5206\u914D\u7ED9\u6211\u7684\u5DE5\u5355\uFF1B\u6570\u5B57\u6309\u5F53\u524D\u72B6\u6001\u7B5B\u9009\u7EDF\u8BA1",
  "tickets.people.created": "\u6211\u521B\u5EFA\u7684",
  "tickets.people.createdHint": "\u53EA\u663E\u793A\u6211\u521B\u5EFA\u7684\u5DE5\u5355\uFF1B\u6570\u5B57\u6309\u5F53\u524D\u72B6\u6001\u7B5B\u9009\u7EDF\u8BA1",
  "tickets.people.clear": "\u6E05\u9664",
  "tickets.people.viewer": "@{login}",
  "tickets.people.viewerHint": "\u4EBA\u5458\u7B5B\u9009\u6309\u5F53\u524D\u767B\u5F55\u7528\u6237 @{login} \u5339\u914D",
  "tickets.sort.status": "\u72B6\u6001",
  "tickets.sort.updated": "\u66F4\u65B0",
  "tickets.sort.created": "\u521B\u5EFA",
  "tickets.sort.number": "\u7F16\u53F7",
  "tickets.sort.title": "\u6807\u9898",
  "tickets.row.trigger": "\u884C\u5185\u663E\u793A",
  "tickets.row.author": "\u521B\u5EFA\u4EBA",
  "tickets.row.createdAt": "\u521B\u5EFA\u65F6\u95F4",
  "tickets.row.updatedAt": "\u66F4\u65B0\u65F6\u95F4",
  "tickets.row.assignees": "\u5206\u914D\u4EBA",
  "tickets.row.created": "\u521B\u5EFA {age}",
  "tickets.row.updated": "\u66F4\u65B0 {age}",
  "tickets.row.timeSeparator": " \xB7 ",
  "tickets.row.assigneesLabel": "\u5206\u914D\u4EBA\uFF1A{names}",
  "tickets.row.assigneesSeparator": ", ",
  "tickets.hover.labels": "\u6807\u7B7E",
  "tickets.hover.created": "\u521B\u5EFA",
  "tickets.hover.updated": "\u66F4\u65B0",
  "tickets.hover.commentsLabel": "\u8BC4\u8BBA",
  "tickets.hover.blockedLabel": "\u963B\u585E",
  "tickets.hover.blocked": "{count} \u4E2A\u672A\u5173\u95ED\u963B\u585E",
  "tickets.hover.blockedRefs": "{count} \u4E2A\u672A\u5173\u95ED\u963B\u585E\uFF1A{refs}",
  "tickets.hover.parentLabel": "\u7236\u7EA7",
  "tickets.hover.parentOutside": "{parent}\uFF08\u4E0D\u5728\u5217\u8868\uFF09",
  "tickets.hover.openHint": "\u70B9\u51FB\u6253\u5F00\u8BE6\u60C5",
  "tickets.refCopyLabel": "\u590D\u5236\u5DE5\u5355\u94FE\u63A5 {ref}",
  "tickets.refCopyHint": "\u590D\u5236\u5DE5\u5355\u94FE\u63A5\uFF1A{url}",
  "tickets.refCopiedNotice": "\u5DF2\u590D\u5236\u5DE5\u5355\u94FE\u63A5 {ref}\u3002",
  // ── 概览 ────────────────────────────────────────────────────────────────
  "overview.loadedTickets": "\u5DF2\u52A0\u8F7D {loaded} / \u5171 {total} \u5F20",
  "overview.noTicketsLoaded": "\u672A\u8BFB\u53D6\u5230\u5DE5\u5355",
  "overview.section.flow": "\u6D41\u91CF",
  "overview.opened30": "\u8FD1 30 \u5929\u65B0\u5F00",
  "overview.closed30": "\u8FD1 30 \u5929\u5173\u95ED",
  "overview.netFlow": "\u51C0\u6D41\u5165",
  "overview.count": "{n} \u5F20",
  "overview.underestimate": "\u53EF\u80FD\u4F4E\u4F30",
  "overview.overestimate": "\u53EF\u80FD\u9AD8\u4F30",
  "overview.section.age": "\u65F6\u6548",
  "overview.ageCaption": "\u5F00\u653E\u7968\u8DDD\u4E0A\u6B21\u66F4\u65B0",
  "overview.section.composition": "\u6784\u6210",
  "overview.statusDistribution": "\u72B6\u6001\u5206\u5E03",
  "overview.categoryDistribution": "\u5206\u7C7B\u5206\u5E03",
  "overview.section.attention": "\u5173\u6CE8\u6E05\u5355",
  "overview.attentionCount": "{n} \u5F20",
  "overview.attentionEmpty": "\u6CA1\u6709\u9700\u8981\u7279\u522B\u5173\u6CE8\u7684\u7968\u3002",
  "overview.metricUnavailable": "\u4E0D\u53EF\u7528",
  "overview.sampleNote": "\u6837\u672C {loaded}/{total}",
  "overview.pressure": "\u538B\u529B\u603B\u89C8",
  "overview.pressureTierHint": "\u6574\u4F53\u6863\u4F4D\u53D6\u4E09\u4E2A\u7EF4\u5EA6\u91CC\u6700\u91CD\u7684\u4E00\u6863",
  "overview.pressureNote": "\u6574\u4F53\u6863\u4F4D\u53D6\u4E09\u4E2A\u7EF4\u5EA6\u91CC\u6700\u91CD\u7684\u4E00\u6863",
  "overview.pressureCoverage": "\uFF1B\u6309\u5DF2\u52A0\u8F7D\u7684 {loaded} / \u5171 {total} \u5F20\u5224\u5B9A\u3002",
  "overview.provisional": "\u6682\u4F30",
  "overview.dimensionHint": "\u770B{basis}",
  "overview.tierMeterLabel": "{name}\uFF1A{tier}",
  "overview.metric.backlog": "\u5F00\u653E\u79EF\u538B",
  "overview.metric.ready": "\u53EF\u63A5\u5BB9\u91CF",
  "overview.metric.triage": "\u5F85 triage",
  "overview.metric.blockedRatio": "\u963B\u585E\u5360\u6BD4",
  "overview.metric.chain": "\u6700\u957F\u963B\u585E\u94FE",
  "overview.metric.stalled": "\u505C\u6EDE\u7968",
  "overview.metric.stale": "\u9648\u65E7\u7968",
  "overview.metric.oldest": "\u6700\u4E45\u672A\u52A8",
  "overview.unit.layers": "{n} \u5C42",
  "overview.unit.days": "{n} \u5929",
  // ── 压力档位与维度 ──────────────────────────────────────────────────────
  "pressure.tier.light": "\u8F7B\u677E",
  "pressure.tier.normal": "\u6B63\u5E38",
  "pressure.tier.tight": "\u5403\u7D27",
  "pressure.dimension.scale": "\u89C4\u6A21",
  "pressure.dimension.blocking": "\u963B\u585E",
  "pressure.dimension.freshness": "\u65F6\u6548",
  "pressure.basis.scale": "\u5F00\u653E\u79EF\u538B\u4E0E\u8FD1 30 \u5929\u51C0\u6D41\u5165",
  "pressure.basis.blocking": "\u963B\u585E\u7968\u5360\u5F00\u653E\u7968\u7684\u6BD4\u4F8B",
  "pressure.basis.freshness": "\u9648\u65E7\u7387\u4E0E\u505C\u6EDE\u7968",
  "pressure.gap.no-timestamps": "\u540E\u7AEF\u4E0D\u63D0\u4F9B\u5DE5\u5355\u65F6\u95F4\uFF0C\u65F6\u6548\u4E0E\u6D41\u91CF\u6307\u6807\u4E0D\u53EF\u7528\u3002",
  "pressure.gap.no-closed-time": "\u540E\u7AEF\u4E0D\u63D0\u4F9B\u5173\u95ED\u65F6\u95F4\uFF0C\u5173\u95ED\u901F\u5EA6\u4E0E\u51C0\u6D41\u5165\u4E0D\u53EF\u7528\u3002",
  "pressure.gap.no-dependency-edges": "\u540E\u7AEF\u4E0D\u63D0\u4F9B\u963B\u585E\u4F9D\u8D56\u8FB9\uFF0C\u6700\u957F\u963B\u585E\u94FE\u4E0D\u53EF\u7528\u3002",
  "pressure.facts.none": "\u6682\u65E0\u53EF\u5224\u5B9A\u7684\u6307\u6807\u3002",
  "pressure.signal.backlog": "\u5F00\u653E\u79EF\u538B {n} \u5F20",
  "pressure.signal.netFlow": "\u8FD1 30 \u5929\u51C0\u6D41\u5165 {sign}{n} \u5F20",
  "pressure.signal.blockedRatio": "\u963B\u585E\u5360\u6BD4 {percent}",
  "pressure.signal.staleRatio": "\u9648\u65E7\u7387 {percent}",
  "pressure.signal.stalled": "\u505C\u6EDE\u7968 {n} \u5F20",
  "pressure.gapNote.no-timestamps": "\u7F3A\u65F6\u95F4\u6570\u636E",
  "pressure.gapNote.no-closed-time": "\u7F3A\u5173\u95ED\u65F6\u95F4",
  "pressure.gapNote.no-dependency-edges": "\u7F3A\u4F9D\u8D56\u8FB9",
  "attention.untriagedBug": "\u7F3A\u9677\u8FD8\u6CA1\u5B9A\u6027",
  "attention.stale": "\u9648\u65E7 {n} \u5929\u672A\u66F4\u65B0",
  "attention.mostBlocking": "\u88AB {n} \u5F20\u672A\u5173\u95ED\u7968\u6321\u4F4F",
  "attention.oldestStalled": "\u505C\u6EDE {n} \u5929\u6CA1\u4EBA\u7BA1",
  // ── 构成与图表 ──────────────────────────────────────────────────────────
  "distribution.ready": "\u53EF\u63A5",
  "distribution.blocked": "\u963B\u585E",
  "distribution.open": "\u5176\u4ED6\u5F00\u653E",
  "distribution.closed": "\u5DF2\u5173\u95ED",
  "distribution.bug": "bug",
  "distribution.enhancement": "enhancement",
  "distribution.untriaged": "\u672A\u5B9A\u7EA7",
  "chart.opened": "\u65B0\u5F00",
  "chart.closed": "\u5173\u95ED",
  "chart.thisWeek": "\u672C\u5468",
  "chart.readoutOpened": "\u65B0\u5F00",
  "chart.readoutClosed": "\u5173\u95ED",
  "chart.flowSummary": "{range}\uFF1A\u65B0\u5F00 {opened} \u5F20{closed}",
  "chart.flowSummaryClosed": "\uFF0C\u5173\u95ED {n} \u5F20",
  "chart.ageTooltip": "{label}\uFF1A{count} \u5F20",
  "chart.segmentSummaryItem": "{label} {count}\uFF08{percent}\uFF09",
  "chart.segmentTitle": "{title}\uFF1A{summary}",
  "chart.segmentTooltip": "{label}\uFF1A{count} \u5F20\uFF08{percent}\uFF09",
  "age.week": "7 \u5929\u5185",
  "age.fortnight": "8\u201314 \u5929",
  "age.month": "15\u201330 \u5929",
  "age.older": "\u8D85\u8FC7 30 \u5929",
  // ── 环境检查 ────────────────────────────────────────────────────────────
  "env.summary": "\u73AF\u5883\u68C0\u67E5 {passed}/{total}",
  "env.checkedAt": "\u68C0\u67E5\u4E8E {time}",
  "env.loading": "\u6B63\u5728\u68C0\u67E5\u73AF\u5883\u2026",
  "env.noWorkspace": "\u5F53\u524D\u4F1A\u8BDD\u6CA1\u6709\u5DE5\u4F5C\u533A\u76EE\u5F55\uFF0C\u65E0\u6CD5\u68C0\u67E5\u73AF\u5883\u3002\u8BF7\u5728\u6253\u5F00\u7684\u5DE5\u4F5C\u533A\u91CC\u91CD\u65B0\u6253\u5F00\u9762\u677F\u3002",
  "env.title.home": "\u7528\u6237\u4E3B\u76EE\u5F55\u53EF\u89E3\u6790",
  "env.title.backend": "\u5DF2\u9009\u62E9\u5DE5\u5355\u540E\u7AEF",
  "env.title.backendWith": "\u5DF2\u9009\u62E9\u5DE5\u5355\u540E\u7AEF\uFF08{backend}\uFF09",
  "env.title.cli.github": "GitHub CLI (gh) \u5DF2\u5B89\u88C5",
  "env.title.cli.gitlab": "GitLab CLI (glab) \u5DF2\u5B89\u88C5",
  "env.title.cli.gitea": "Gitea CLI (tea) \u5DF2\u5B89\u88C5",
  "env.title.cliFallback": "\u547D\u4EE4\u884C\u5DE5\u5177\u5DF2\u5B89\u88C5",
  "env.title.auth.github": "gh \u5DF2\u767B\u5F55",
  "env.title.auth.gitlab": "glab \u5DF2\u767B\u5F55\u8FDC\u7AEF\u5B9E\u4F8B",
  "env.title.auth.gitea": "tea \u5DF2\u767B\u5F55\u8FDC\u7AEF\u5B9E\u4F8B",
  "env.title.authFallback": "\u547D\u4EE4\u884C\u5DE5\u5177\u5DF2\u767B\u5F55",
  "env.title.repository.github": "GitHub \u4ED3\u5E93\u53EF\u8FBE",
  "env.title.repository.gitlab": "GitLab \u4ED3\u5E93\u53EF\u8FBE",
  "env.title.repository.gitea": "Gitea \u4ED3\u5E93\u53EF\u8FBE",
  "env.title.repositoryFallback": "\u4ED3\u5E93\u53EF\u8FBE",
  "env.title.orca": "Orca \u547D\u4EE4\u884C\u53EF\u7528",
  "env.title.workspace": "\u5DE5\u4F5C\u533A\u5DF2\u521D\u59CB\u5316",
  "env.title.localIssues": "\u672C\u5730\u5DE5\u5355\u76EE\u5F55\u53EF\u7528",
  "env.title.plugin": "\u63D2\u4EF6 {plugin} \u5DF2\u5B89\u88C5",
  "env.detail.commandMissing": "\u672A\u627E\u5230 {command} \u53EF\u6267\u884C\u6587\u4EF6",
  "env.detail.loggedIn": "\u5DF2\u767B\u5F55",
  "env.detail.loggedInHost": "\u5DF2\u767B\u5F55 {host}",
  "env.detail.notLoggedInHost": "\u672A\u767B\u5F55 {host}",
  "env.detail.loginInvalid": "\u672A\u767B\u5F55\u6216\u4EE4\u724C\u5DF2\u5931\u6548",
  "env.detail.loginUnknown": "\u65E0\u6CD5\u786E\u8BA4\u767B\u5F55\u72B6\u6001",
  "env.detail.tokenInvalid": "\u4EE4\u724C\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55",
  "env.detail.noRemote": "\u6CA1\u6709\u53EF\u6838\u5BF9\u7684 {backend} \u8FDC\u7AEF",
  "env.detail.notGithub": "\u5F53\u524D\u8FDC\u7AEF\u4E0D\u662F GitHub \u4ED3\u5E93",
  "env.detail.notGitlab": "\u5F53\u524D\u8FDC\u7AEF\u4E0D\u662F GitLab \u9879\u76EE",
  "env.detail.notGitea": "\u5F53\u524D\u8FDC\u7AEF\u4E0D\u662F Gitea \u4ED3\u5E93\uFF08\u9700\u8981 owner/repo \u4E24\u6BB5\u8DEF\u5F84\uFF09",
  "env.detail.repositoryAccessible": "\u53EF\u8BBF\u95EE {repository}",
  "env.detail.repositoryAccessibleAs": "\u8D26\u53F7 {account} \u53EF\u8BBF\u95EE {repository}",
  "env.detail.repositoryNoAccount": "\u8BD5\u8FC7\u7684\u8D26\u53F7\u90FD\u65E0\u6CD5\u8BBF\u95EE {repository}\uFF08\u6216\u4ED3\u5E93\u4E0D\u5B58\u5728\uFF09\uFF1A{accounts}",
  "env.detail.repositoryDenied": "\u65E0\u6743\u8BBF\u95EE {repository}",
  "env.detail.repositoryMissing": "\u4ED3\u5E93\u4E0D\u5B58\u5728\uFF1A{repository}",
  "env.detail.repositoryNotFound": "\u4ED3\u5E93\u4E0D\u5B58\u5728\uFF0C\u6216\u5F53\u524D\u8D26\u53F7\u65E0\u6743\u8BBF\u95EE",
  "env.detail.projectNotFound": "\u9879\u76EE\u4E0D\u5B58\u5728\uFF0C\u6216\u5F53\u524D\u8D26\u53F7\u65E0\u6743\u8BBF\u95EE",
  "env.detail.forbidden": "\u6CA1\u6709\u8BBF\u95EE\u6743\u9650",
  "env.detail.forbiddenOrMissing": "\u6CA1\u6709\u8BBF\u95EE\u6743\u9650\u6216\u4ED3\u5E93\u4E0D\u5B58\u5728",
  "env.detail.giteaHttp": "Gitea \u8FD4\u56DE HTTP {status}",
  "env.detail.network": "\u7F51\u7EDC\u4E0D\u53EF\u8FBE\u6216\u8BF7\u6C42\u8D85\u65F6",
  "env.detail.homeUnresolved": "\u65E0\u6CD5\u89E3\u6790\u7528\u6237\u4E3B\u76EE\u5F55",
  "env.detail.orcaTimeout": "Orca \u547D\u4EE4\u884C\u63A2\u6D4B\u8D85\u65F6",
  "env.detail.orcaMissing": "\u672A\u627E\u5230 Orca \u547D\u4EE4\u884C",
  "env.detail.orcaFailed": "Orca \u547D\u4EE4\u884C\u63A2\u6D4B\u5931\u8D25",
  "env.detail.backendWithHost": "{basis}\uFF08{host}\uFF09",
  "env.detail.backendTimeout": "\u540E\u7AEF\u5224\u5B9A\u8D85\u65F6",
  "env.detail.backendUnavailable": "\u65E0\u6CD5\u5224\u5B9A\u5DE5\u5355\u540E\u7AEF",
  "env.detail.teaNotLoggedIn": "tea \u672A\u767B\u5F55 {host}",
  "env.detail.teaRequired": "\u672A\u627E\u5230 tea\uFF0C\u8FDC\u7AEF {host} \u9700\u8981 tea \u624D\u80FD\u8BC6\u522B\u4E3A Gitea",
  "env.detail.fileExists": "{path} \u5B58\u5728",
  "env.detail.fileMissing": "\u672A\u627E\u5230 {path}",
  "env.detail.cliFailed": "\u547D\u4EE4\u884C\u68C0\u67E5\u5931\u8D25",
  "env.detail.authFailed": "\u767B\u5F55\u68C0\u67E5\u5931\u8D25",
  "env.detail.repositoryFailed": "\u4ED3\u5E93\u68C0\u67E5\u5931\u8D25",
  "env.detail.timeout": "\u63A2\u6D4B\u8D85\u65F6",
  "env.detail.pluginVersions": "{installs}",
  "env.detail.pluginFromSkills": "\u672A\u88C5\u63D2\u4EF6\uFF1B\u6280\u80FD\u76EE\u5F55\u91CC\u5DF2\u6709\u5168\u90E8\u5FC5\u9700\u6280\u80FD",
  "env.detail.pluginNotEnabled": "Claude Code \u4E0E Codex \u91CC\u90FD\u6CA1\u6709\u542F\u7528\u8FD9\u4E2A\u63D2\u4EF6",
  "env.detail.pluginSkillsMissing": "\u672A\u88C5\u63D2\u4EF6\uFF1B\u6280\u80FD\u76EE\u5F55\u91CC\u7F3A\u5C11\u6280\u80FD\uFF1A{skills}",
  "env.detail.pluginMissingSkills": "{installs} \u7684\u63D2\u4EF6\u7F3A\u5C11\u6280\u80FD\uFF1A{skills}",
  "env.detail.pluginFailed": "\u63D2\u4EF6\u63A2\u6D4B\u5931\u8D25",
  "env.detail.localFound": "\u627E\u5230 {n} \u5F20\u672C\u5730\u5DE5\u5355\uFF1A{files}",
  "env.detail.localFoundMore": "\u627E\u5230 {n} \u5F20\u672C\u5730\u5DE5\u5355\uFF1A{files} \u7B49",
  "env.detail.localNoScratch": "\u5DE5\u4F5C\u533A\u91CC\u6CA1\u6709 .scratch \u76EE\u5F55",
  "env.detail.localNoFiles": ".scratch \u4E0B\u6CA1\u6709\u5DE5\u5355\u6587\u4EF6\uFF0C\u5DE5\u5355\u5E94\u653E\u5728 .scratch/<feature>/issues/ \u4E0B",
  "env.detail.localUnparsable": "\u5DE5\u5355\u6587\u4EF6\u7F3A\u5C11\u53EF\u89E3\u6790\u7684 Status: \u884C\uFF1A{files}",
  "env.detail.localUnparsableMore": "\u5DE5\u5355\u6587\u4EF6\u7F3A\u5C11\u53EF\u89E3\u6790\u7684 Status: \u884C\uFF1A{files} \u7B49 {n} \u4E2A",
  "env.detail.localFailed": "\u672C\u5730\u5DE5\u5355\u76EE\u5F55\u63A2\u6D4B\u5931\u8D25",
  "env.detail.skipped": "\u672A\u6267\u884C\u68C0\u67E5",
  "env.detail.noResult": "\u63A2\u6D4B\u6CA1\u6709\u8FD4\u56DE\u7ED3\u679C",
  "env.status.pass": "\u901A\u8FC7",
  "env.status.fail": "\u5931\u8D25",
  "env.status.skipped": "\u8DF3\u8FC7",
  "env.blockedBecause": "\u56E0\u4E3A\u300C{title}\u300D\u672A\u901A\u8FC7",
  "env.jumpTo": "\u8DF3\u5230\u300C{title}\u300D",
  "env.capabilities": "\u80FD\u529B\u8BCA\u65AD \xB7 present {present} / missing {missing}",
  "env.capability.impact": "\u5F71\u54CD\uFF1A{impact}",
  "env.capability.fix": "\u8865\u6CD5\uFF1A{fix}",
  "env.category.hostService": "\u5BBF\u4E3B\u670D\u52A1",
  "env.category.uiExtension": "\u754C\u9762\u6269\u5C55\u70B9",
  "env.state.present": "\u53EF\u7528",
  "env.state.missing": "\u7F3A\u5931",
  "env.cap.cli.gh": "GitHub CLI (gh) \u5DF2\u5B89\u88C5",
  "env.cap.cli.gh.impact": "\u8BFB\u4E0D\u5230 GitHub \u4ED3\u5E93\u7684\u5DE5\u5355\uFF0C\u5217\u8868\u4E0E\u8BE6\u60C5\u90FD\u4E0D\u53EF\u7528\u3002",
  "env.cap.cli.gh.fix": "\u5B89\u88C5 gh\uFF1Abrew install gh",
  "env.cap.cli.ghAuth": "gh \u5DF2\u767B\u5F55",
  "env.cap.cli.ghAuth.impact": "gh \u6CA1\u767B\u5F55\u65F6\u8BFB\u4E0D\u5230\u8FDC\u7AEF\u5DE5\u5355\u3002",
  "env.cap.cli.ghAuth.fix": "\u8FD0\u884C gh auth login",
  "env.cap.cli.glab": "GitLab CLI (glab) \u5DF2\u5B89\u88C5",
  "env.cap.cli.glab.impact": "\u8BFB\u4E0D\u5230 GitLab \u4ED3\u5E93\u7684\u5DE5\u5355\u3002",
  "env.cap.cli.glab.fix": "\u5B89\u88C5 glab\uFF1Abrew install glab",
  "env.cap.cli.glabAuth": "glab \u5DF2\u767B\u5F55\u8FDC\u7AEF\u5B9E\u4F8B",
  "env.cap.cli.glabAuth.impact": "glab \u6CA1\u767B\u5F55\u65F6\u8BFB\u4E0D\u5230\u8FDC\u7AEF\u5DE5\u5355\u3002",
  "env.cap.cli.glabAuth.fix": "\u8FD0\u884C glab auth login\uFF1B\u81EA\u5EFA\u5B9E\u4F8B\u8981\u5728\u767B\u5F55\u65F6\u586B\u5B9E\u4F8B\u5730\u5740",
  "env.cap.cli.tea": "Gitea CLI (tea) \u5DF2\u5B89\u88C5",
  "env.cap.cli.tea.impact": "\u8BFB\u4E0D\u5230 Gitea \u4ED3\u5E93\u7684\u5DE5\u5355\u3002",
  "env.cap.cli.tea.fix": "\u5B89\u88C5 tea\uFF1Abrew install tea",
  "env.cap.cli.teaAuth": "tea \u5DF2\u767B\u5F55\u8FDC\u7AEF\u5B9E\u4F8B",
  "env.cap.cli.teaAuth.impact": "tea \u6CA1\u767B\u5F55\u65F6\u8BFB\u4E0D\u5230\u8FDC\u7AEF\u5DE5\u5355\u3002",
  "env.cap.cli.teaAuth.fix": "\u8FD0\u884C tea login add",
  "env.cap.remote": "\u8FDC\u7AEF\u5730\u5740\u53EF\u89E3\u6790",
  "env.cap.remote.impact": "\u8BA4\u4E0D\u51FA\u4ED3\u5E93\u7528\u54EA\u4E2A\u540E\u7AEF\uFF0C\u5217\u8868\u8BFB\u4E0D\u5230\u5DE5\u5355\u3002",
  "env.cap.remote.fix": "\u6838\u5BF9 origin \u6307\u5411\u7684\u8FDC\u7AEF\u5730\u5740\uFF1Agit remote -v",
  "env.cap.workspace": "\u5DE5\u4F5C\u533A\u53EF\u521D\u59CB\u5316",
  "env.cap.workspace.impact": "\u5DE5\u4F5C\u533A\u6CA1\u6309\u63D2\u4EF6\u8981\u6C42\u521D\u59CB\u5316\uFF0C\u672C\u5730\u5DE5\u5355\u76EE\u5F55\u4E0E\u6280\u80FD\u90FD\u4E0D\u53EF\u7528\u3002",
  "env.cap.workspace.fix": "\u8BA9 agent \u8FD0\u884C setup-matt-pocock-skills \u521D\u59CB\u5316\u5F53\u524D\u5DE5\u4F5C\u533A",
  "env.cap.localIssues": "\u672C\u5730\u5DE5\u5355\u76EE\u5F55\u53EF\u8BFB",
  "env.cap.localIssues.impact": "\u672C\u5730 Markdown \u540E\u7AEF\u8BFB\u4E0D\u5230 .scratch \u91CC\u7684\u5DE5\u5355\u3002",
  "env.cap.localIssues.fix": "\u6309 docs/local-issues.md \u7684\u7EA6\u5B9A\u653E\u597D\u5DE5\u5355\u6587\u4EF6",
  "env.cap.panelBridge": "\u9762\u677F\u6865",
  "env.cap.panelBridge.impact": "\u9762\u677F\u53D1\u4E0D\u51FA\u8BF7\u6C42\uFF0C\u5DE5\u5355\u5217\u8868\u4E0E\u73AF\u5883\u68C0\u67E5\u90FD\u6253\u4E0D\u5F00\u3002",
  "env.cap.panelBridge.fix": "\u5347\u7EA7\u5BBF\u4E3B\u5230\u63D0\u4F9B\u63D2\u4EF6\u6865\u7684\u7248\u672C\u540E\u91CD\u542F\u9762\u677F",
  "env.cap.clipboard": "\u526A\u8D34\u677F",
  "env.cap.clipboard.impact": "\u9762\u677F\u5185\u4E00\u952E\u590D\u5236\u53EF\u80FD\u88AB\u5BBF\u4E3B\u7B56\u7565\u62D2\u7EDD\uFF0C\u4F1A\u81EA\u52A8\u5C1D\u8BD5\u517C\u5BB9\u5199\u5165\uFF0C\u4ECD\u5931\u8D25\u65F6\u53EA\u80FD\u7528\u624B\u52A8\u590D\u5236\u533A\u3002",
  "env.cap.clipboard.fix": "\u70B9\u63D0\u793A\u8BCD\u6309\u94AE\uFF1B\u5199\u5165\u5931\u8D25\u65F6\u9762\u677F\u4F1A\u81EA\u52A8\u5C55\u5F00\u624B\u52A8\u590D\u5236\u533A\uFF0C\u6309 \u2318C \u590D\u5236",
  "env.cap.worker": "worker \u53EF\u8FBE",
  "env.cap.worker.impact": "\u9762\u677F\u53D1\u4E0D\u51FA\u4E1A\u52A1\u8BF7\u6C42\uFF0C\u5DE5\u5355\u5217\u8868\u4E0E\u73AF\u5883\u68C0\u67E5\u90FD\u6253\u4E0D\u5F00\u3002",
  "env.cap.worker.fix": "\u786E\u8BA4\u63D2\u4EF6\u7684 worker \u5DF2\u542F\u52A8\uFF1A\u67E5\u770B\u5BBF\u4E3B\u65E5\u5FD7\u91CC\u7684\u63D2\u4EF6\u542F\u52A8\u62A5\u9519",
  "env.cap.skill": "\u6280\u80FD {skill} \u5DF2\u5B89\u88C5",
  "env.cap.skill.impact": "\u76F8\u5173\u7684\u624B\u52BF\u4E0E\u63D0\u793A\u8BCD\u5728\u4F1A\u8BDD\u91CC\u4E0D\u53EF\u7528\u3002",
  "env.cap.skill.fix": "\u70B9\u4E0B\u9762\u7684\u300C\u5B89\u88C5\u5165\u6C60\u6280\u80FD\u300D",
  "env.cap.plugin": "mattpocock-skills \u63D2\u4EF6\u5DF2\u5B89\u88C5",
  "env.cap.plugin.impact": "\u5DE5\u5355\u4E0A\u7684\u6280\u80FD\u624B\u52BF\u5728\u4F1A\u8BDD\u91CC\u4E0D\u4F1A\u52A0\u8F7D\u3002",
  "env.cap.plugin.fix": "\u6309\u4E0A\u9762\u5BF9\u5E94\u68C0\u67E5\u9879\u7ED9\u51FA\u7684\u547D\u4EE4\u5B89\u88C5\u63D2\u4EF6",
  // ── 环境检查：快照库 ────────────────────────────────────────────────────
  "env.cache.title": "\u672C\u5730\u5FEB\u7167\u5E93",
  "env.cache.loading": "\u6B63\u5728\u8BFB\u53D6\u672C\u5730\u5FEB\u7167\u5E93\u2026",
  "env.cache.entriesUnknown": "\u6761\u76EE\u6570\u672A\u77E5",
  "env.cache.entries": "\u6309\u4ED3\u5E93\u8BA1\uFF1A{n} \u4EFD\u7F13\u5B58",
  "env.cache.writtenUnknown": "\u5199\u5165\u65F6\u95F4\u672A\u77E5",
  "env.cache.neverWritten": "\u8FD8\u6CA1\u6709\u5199\u5165\u8BB0\u5F55",
  "env.cache.lastWritten": "\u6700\u8FD1\u5199\u5165\uFF1A{time}",
  "env.cache.clear": "\u6E05\u9664\u672C\u5730\u5FEB\u7167\u5E93",
  "env.cache.clearing": "\u6E05\u9664\u4E2D\u2026",
  "env.cache.cleared": "\u5DF2\u6E05\u9664 {n} \u6761\u672C\u5730\u5FEB\u7167\u3002",
  "env.cache.failed": "\u672C\u5730\u5FEB\u7167\u5E93\u64CD\u4F5C\u5931\u8D25\uFF1A{detail}",
  "env.cache.unknownError": "\u672A\u77E5\u9519\u8BEF",
  // ── 环境检查：解决方式 ──────────────────────────────────────────────────
  "env.remedy.installCli.named": "\u5B89\u88C5 {cli}\uFF1A\u547D\u4EE4\u5728\u672C\u673A\u7EC8\u7AEF\u8FD0\u884C\uFF0C\u88C5\u597D\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.installCli.unnamed": "\u5B89\u88C5\u540E\u7AEF\u5BF9\u5E94\u7684\u547D\u4EE4\u884C\u5DE5\u5177\uFF08gh / glab / tea\uFF09\uFF0C\u88C5\u597D\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.installCli.link": "{cli} \u5B89\u88C5\u8BF4\u660E",
  "env.remedy.installOrca.summary": "\u5B89\u88C5 Orca\uFF0C\u6216\u628A ORCA_CLI_COMMAND \u6307\u5230 Orca \u81EA\u5E26\u7684\u547D\u4EE4\u884C\uFF1B\u6539\u597D\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.installOrca.link": "Orca \u4E0B\u8F7D\u4E0E\u6587\u6863",
  "env.remedy.loginCli.named": "\u767B\u5F55 {cli}\uFF1B\u81EA\u5EFA\u5B9E\u4F8B\u8981\u5728\u767B\u5F55\u65F6\u586B\u5B9E\u4F8B\u5730\u5740\uFF0C\u767B\u5F55\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.loginCli.unnamed": "\u767B\u5F55\u540E\u7AEF\u5BF9\u5E94\u7684\u547D\u4EE4\u884C\u5DE5\u5177\uFF08gh / glab / tea\uFF09\uFF0C\u767B\u5F55\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.installPlugin.summary": "\u5728\u4F60\u7528\u7684 agent \u91CC\u88C5\u4E00\u6B21 {plugin} \u63D2\u4EF6\uFF0C\u5168\u90E8\u6280\u80FD\u968F\u5B83\u4E00\u8D77\u88C5\u597D\uFF1B\u5DF2\u88C5\u4F46\u7F3A\u6280\u80FD\u65F6\u6539\u4E3A\u66F4\u65B0\u63D2\u4EF6\u3002\u5B8C\u6210\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.installPlugin.link": "mattpocock/skills \u4ED3\u5E93",
  "env.remedy.initWorkspace.summary": "\u8BA9 agent \u8FD0\u884C {skill}\uFF0C\u628A\u5DE5\u4F5C\u533A\u6309\u9762\u677F\u8981\u6C42\u521D\u59CB\u5316\u3002",
  "env.remedy.initWorkspace.prompt": "\u521D\u59CB\u5316\u5F53\u524D\u5DE5\u4F5C\u533A\u3002\u73AF\u5883\u68C0\u67E5\u9879\u300C{title}\u300D\u672A\u901A\u8FC7\uFF1A{detail}\u3002",
  "env.remedy.initWorkspace.promptTail": "\u6309\u6280\u80FD\u5B8C\u6210\u521D\u59CB\u5316\u540E\u544A\u8BC9\u6211\uFF0C\u6211\u518D\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.placeLocalIssues.summary": "\u628A\u5DE5\u5355\u653E\u8FDB\u5DE5\u4F5C\u533A\u7684 .scratch/<feature>/issues/\uFF0C\u6BCF\u4E2A\u6587\u4EF6\u5F00\u5934\u5199 Status: \u884C\uFF1B\u7EA6\u5B9A\u89C1 docs/local-issues.md\u3002",
  "env.remedy.placeLocalIssues.prompt": "\u73AF\u5883\u68C0\u67E5\u9879\u300C{title}\u300D\u672A\u901A\u8FC7\uFF1A{detail}\u3002\u6309 docs/local-issues.md \u7684\u7EA6\u5B9A\uFF0C\u5728\u5F53\u524D\u5DE5\u4F5C\u533A\u7684 .scratch/<feature>/issues/ \u4E0B\u8865\u4E0A\u672C\u5730\u5DE5\u5355\u6587\u4EF6\uFF08\u6587\u4EF6\u540D\u4EE5\u7F16\u53F7\u5F00\u5934\uFF0C\u5F00\u5934\u5199 # \u6807\u9898 \u4E0E Status: \u884C\uFF09\u3002\u653E\u597D\u540E\u544A\u8BC9\u6211\uFF0C\u6211\u518D\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.checkRepositoryAccess.summary": "\u6838\u5BF9\u5F53\u524D\u8D26\u53F7\u5BF9 {repository} \u7684\u8BBF\u95EE\u6743\u9650\uFF1B\u547D\u4EE4\u53EA\u8BFB\uFF0C\u4E0D\u4F1A\u6539\u52A8\u4ED3\u5E93\u3002",
  "env.remedy.remoteRepository": "\u8FDC\u7AEF\u4ED3\u5E93",
  "env.remedy.checkRemoteAddress.summary": "\u6838\u5BF9 origin \u6307\u5411\u7684\u4ED3\u5E93\u5730\u5740\uFF1B\u8FDC\u7AEF\u5199\u9519\u65F6\u5148\u6539\u6B63\uFF0C\u518D\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.loginOtherAccount.summary": "\u767B\u5F55\u4E00\u4E2A\u80FD\u8BBF\u95EE {repository} \u7684\u8D26\u53F7\uFF0C\u518D\u91CD\u65B0\u68C0\u67E5\uFF1Borigin \u5730\u5740\u5199\u9519\u65F6\u5148\u6539\u6B63\u3002",
  "env.remedy.checkNetwork.summary": "\u7F51\u7EDC\u4E0D\u53EF\u8FBE\uFF1A\u68C0\u67E5\u4EE3\u7406\u4E0E\u7F51\u7EDC\u8BBE\u7F6E\uFF0C\u786E\u8BA4\u80FD\u8BBF\u95EE\u4EE3\u7801\u6258\u7BA1\u670D\u52A1\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.checkHome.summary": "\u5BBF\u4E3B\u8FDB\u7A0B\u6CA1\u6709\u53EF\u7528\u7684\u7528\u6237\u4E3B\u76EE\u5F55\u3002\u5728\u542F\u52A8 Orca \u7684\u7EC8\u7AEF\u6216\u670D\u52A1\u914D\u7F6E\u91CC\u8BBE\u7F6E HOME\uFF0C\u7136\u540E\u91CD\u542F Orca\uFF1B\u547D\u4EE4\u53EA\u6838\u5BF9\u5F53\u524D\u73AF\u5883\u3002",
  "env.remedy.hostLogs": "Orca \u7684\u63D2\u4EF6\u65E5\u5FD7\u76EE\u5F55",
  "env.remedy.checkLogs.summary": "\u63A2\u6D4B\u6CA1\u6709\u8FD4\u56DE\u7ED3\u679C\u3002\u5BBF\u4E3B\u65E5\u5FD7\u5728 {logs} \u4E0B\uFF0C\u6700\u65B0\u4E00\u4EFD\u5C31\u662F\u672C\u6B21\u542F\u52A8\u7684\u62A5\u544A\u3002",
  "env.remedy.fixBackend.summary": "\u4FEE\u597D\u540E\u7AEF\u9009\u62E9\uFF1A\u6838\u5BF9 origin \u8FDC\u7AEF\uFF0C\u6216\u8865\u4E0A glab / tea \u7684\u5B89\u88C5\u4E0E\u767B\u5F55\u3002",
  "env.remedy.fixBackend.prompt": "\u73AF\u5883\u68C0\u67E5\u9879\u300C{title}\u300D\u672A\u901A\u8FC7\uFF1A{detail}\u3002\u68C0\u67E5\u5F53\u524D\u4ED3\u5E93\u7684 origin \u8FDC\u7AEF\uFF1AGitHub \u4ED3\u5E93\u8981\u6307\u5411 github.com\uFF1BGitLab \u81EA\u5EFA\u5B9E\u4F8B\u9700\u8981\u5B89\u88C5\u5E76\u767B\u5F55 glab\uFF1BGitea \u5B9E\u4F8B\u9700\u8981\u5B89\u88C5\u5E76\u767B\u5F55 tea\u3002\u4FEE\u597D\u540E\u544A\u8BC9\u6211\uFF0C\u6211\u518D\u91CD\u65B0\u68C0\u67E5\u3002",
  "env.remedy.retry.summary": "\u91CD\u65B0\u68C0\u67E5\u4E00\u6B21\uFF0C\u786E\u8BA4\u662F\u5426\u4E3A\u5076\u53D1\u5931\u8D25\uFF1B\u4ECD\u7136\u5931\u8D25\u65F6\u770B {logs} \u4E0B\u6700\u65B0\u7684\u542F\u52A8\u62A5\u544A\u3002",
  "env.remedy.copyCommand": "\u590D\u5236\u547D\u4EE4",
  "env.remedy.commandNoun": "\u547D\u4EE4",
  "env.remedy.copied": "\u5DF2\u590D\u5236",
  "env.remedy.copyFailed": "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9{noun}\u3002",
  "env.remedy.copyPrompt": "\u590D\u5236\u63D0\u793A\u8BCD",
  "env.remedy.copyPromptAria": "\u590D\u5236\u63D0\u793A\u8BCD",
  "env.remedy.manualPrompt": "\u624B\u52A8\u590D\u5236",
  "env.remedy.manualPromptAria": "\u624B\u52A8\u590D\u5236\u63D0\u793A\u8BCD",
  "env.remedy.installing": "\u5B89\u88C5\u4E2D\u2026",
  "env.remedy.install": "\u5B89\u88C5\u5165\u6C60\u6280\u80FD",
  "env.remedy.installFailed": "\u5B89\u88C5\u5931\u8D25\uFF1A{detail}",
  "env.remedy.installSummary": "\u5DF2\u5B89\u88C5 {count} \u4E2A\u6280\u80FD\u3002",
  "env.remedy.installSummaryPartial": "\u5DF2\u5B89\u88C5 {installed} \u4E2A\u6280\u80FD\uFF0C{failed} \u4E2A\u6587\u4EF6\u5199\u5165\u5931\u8D25\u3002",
  "env.remedy.installFailureItem": "{file}\uFF1A{reason}",
  "env.remedy.installKept": "\u4FDD\u7559\u4E86 {count} \u4E2A\u5185\u5BB9\u4E0D\u540C\u7684\u6280\u80FD\u76EE\u5F55\uFF1A{folders}\u3002\u70B9\u5BF9\u5E94\u76EE\u5F55\u7684\u300C\u66F4\u65B0\u300D\u53EF\u6362\u6210\u63D2\u4EF6\u7248\u672C\u3002",
  "env.remedy.installManaged": "\u8DF3\u8FC7\u4E86 {count} \u4E2A\u7531\u5176\u4ED6\u5DE5\u5177\u7BA1\u7406\u7684\u6280\u80FD\u76EE\u5F55\uFF1A{folders}\u3002",
  "env.remedy.unknownReason": "\u672A\u77E5\u539F\u56E0",
  "env.skills.title": "\u5165\u6C60\u6280\u80FD",
  "env.skills.noFolders": "\u672A\u627E\u5230\u5DF2\u5B58\u5728\u7684 agent \u6280\u80FD\u76EE\u5F55\uFF1B\u5B89\u88C5\u53EA\u5199\u5DF2\u5B58\u5728\u7684\u76EE\u5F55\u3002",
  "env.skills.state.missing": "\u7F3A\u5931",
  "env.skills.state.current": "\u5DF2\u662F\u6700\u65B0",
  "env.skills.state.different": "\u4E0E\u63D2\u4EF6\u7248\u672C\u4E0D\u540C",
  "env.skills.state.managed": "\u7531\u5176\u4ED6\u5DE5\u5177\u7BA1\u7406",
  "env.skills.stateHint.different": "\u6587\u4EF6\u5185\u5BB9\u4E0E\u63D2\u4EF6\u7248\u672C\u4E0D\u540C\uFF0C\u53EF\u80FD\u662F\u65E7\u7248\u672C\u6216\u7528\u6237\u4FEE\u6539\u8FC7\uFF1B\u70B9\u300C\u66F4\u65B0\u300D\u53EF\u6362\u6210\u63D2\u4EF6\u7248\u672C\u3002",
  "env.skills.stateHint.managed": "\u6280\u80FD\u6216\u5176\u76EE\u5F55\u662F\u7B26\u53F7\u94FE\u63A5\uFF0C\u9762\u677F\u4E0D\u4F1A\u6539\u52A8\u5B83\u3002",
  "env.skills.update": "\u66F4\u65B0",
  "env.skills.updating": "\u66F4\u65B0\u4E2D\u2026",
  "env.skills.update.confirmTitle": "\u66FF\u6362 {folder} \u4E2D\u7684\u4E24\u4E2A\u6280\u80FD\u6587\u4EF6\uFF1F",
  "env.skills.update.confirmBody": "\u5C06\u7528\u63D2\u4EF6\u7248\u672C\u66FF\u6362 {folder} \u4E2D\u7684 agents/openai.yaml \u4E0E SKILL.md\uFF1B\u76EE\u5F55\u91CC\u7684\u5176\u4ED6\u6587\u4EF6\u4FDD\u6301\u4E0D\u53D8\u3002",
  "env.skills.update.confirm": "\u66FF\u6362",
  "env.skills.update.summary": "\u5DF2\u66F4\u65B0 {folder}\u3002",
  "env.skills.update.changed": "{folder} \u5728\u68C0\u67E5\u540E\u5DF2\u53D1\u751F\u53D8\u5316\uFF0C\u672A\u66FF\u6362\u6587\u4EF6\u3002",
  "env.skills.update.failedSummary": "\u66F4\u65B0 {folder} \u5931\u8D25\uFF1A{failed} \u4E2A\u6587\u4EF6\u65E0\u6CD5\u5199\u5165\u3002",
  "env.skills.update.failed": "\u66F4\u65B0\u5931\u8D25\uFF1A{detail}",
  "env.skills.remove": "\u79FB\u9664",
  "env.skills.removing": "\u79FB\u9664\u4E2D\u2026",
  "env.skills.remove.confirmTitle": "\u5220\u9664 {folder} \u4E2D\u7684\u4E24\u4E2A\u6280\u80FD\u6587\u4EF6\uFF1F",
  "env.skills.remove.confirmBody": "\u5C06\u5220\u9664 {folder} \u4E2D\u7684 SKILL.md \u4E0E agents/openai.yaml\uFF0C\u5E76\u5728\u4E3A\u7A7A\u65F6\u79FB\u9664 agents \u4E0E\u6280\u80FD\u76EE\u5F55\uFF1B\u76EE\u5F55\u91CC\u7684\u5176\u4ED6\u6587\u4EF6\u4FDD\u6301\u4E0D\u53D8\u3002",
  "env.skills.remove.confirm": "\u5220\u9664",
  "env.skills.remove.summary": "\u5DF2\u4ECE {folder} \u79FB\u9664\u6280\u80FD\u3002",
  "env.skills.remove.changed": "{folder} \u5728\u68C0\u67E5\u540E\u5DF2\u53D1\u751F\u53D8\u5316\uFF0C\u672A\u5220\u9664\u6587\u4EF6\u3002",
  "env.skills.remove.failedSummary": "\u79FB\u9664 {folder} \u5931\u8D25\uFF1A{failed} \u9879\u65E0\u6CD5\u5220\u9664\u3002",
  "env.skills.remove.failed": "\u79FB\u9664\u5931\u8D25\uFF1A{detail}",
  // ── 工单详情 ────────────────────────────────────────────────────────────
  "detail.loading": "\u6B63\u5728\u8BFB\u53D6\u5DE5\u5355\u8BE6\u60C5\u2026",
  "relationships.title": "\u5173\u8054\u5DE5\u5355",
  "relationships.start": "\u8D77\u70B9",
  "relationships.loading": "\u6B63\u5728\u52A0\u8F7D\u5173\u8054\u5DE5\u5355\u2026",
  "relationships.failed": "\u65E0\u6CD5\u52A0\u8F7D\u5173\u8054\u5DE5\u5355\u3002",
  "relationships.gone": "\u8D77\u59CB\u5DE5\u5355\u5DF2\u4E0D\u53EF\u7528\u3002",
  "relationships.partial": "\u6570\u636E\u4E0D\u5B8C\u6574\uFF0C\u53EF\u80FD\u7F3A\u5C11\u6574\u4E2A\u5206\u652F\u3002",
  "relationships.empty": "\u6CA1\u6709\u5173\u8054\u5DE5\u5355\u3002",
  "relationships.pending": "\u6B63\u5728\u89E3\u6790\u963B\u585E\u5173\u7CFB\u2026",
  "relationships.unknown": "\u90E8\u5206\u963B\u585E\u5DE5\u5355\u7684\u8EAB\u4EFD\u672A\u77E5\u3002",
  "relationships.count": "\u672A\u5173\u95ED\u7684\u963B\u585E\u5DE5\u5355",
  "relationships.unavailable": "\u4E0D\u53EF\u7528",
  "relationships.parent": "\u7236\u5DE5\u5355",
  "relationships.children": "\u5B50\u5DE5\u5355",
  "relationships.blocks": "\u963B\u585E",
  "relationships.blockedBy": "\u88AB\u963B\u585E\u4E8E",
  "relationships.loaded": "\u4EC5\u663E\u793A\u5DF2\u52A0\u8F7D\u7684\u5DE5\u5355\u3002",
  "relationships.complete": "\u5173\u8054\u5DE5\u5355\u5DF2\u52A0\u8F7D\u3002",
  "detail.back": "\u8FD4\u56DE\u5217\u8868",
  "detail.backHint": "\u8FD4\u56DE\u5217\u8868\uFF08Esc\uFF09",
  "detail.backTo": "\u8FD4\u56DE {ref}",
  "detail.backToTitle": "\u8FD4\u56DE {ref}\uFF08Esc\uFF09",
  "detail.blockers.title": "\u963B\u585E\u9879",
  "detail.blockers.expand": "\u5C55\u5F00\u67E5\u770B\u963B\u585E\u9879",
  "detail.blockers.collapse": "\u6536\u8D77\u963B\u585E\u9879",
  "detail.blockers.unloaded": "\u672A\u52A0\u8F7D",
  "detail.blockers.unloadedTitle": "\u8FD9\u5F20\u963B\u585E\u7968\u4E0D\u5728\u5F53\u524D\u5217\u8868\u5FEB\u7167\u91CC",
  "detail.blockers.hint": "{hint}\uFF1B{action}",
  "detail.blockers.openTitle": "\u6253\u5F00 {ref}\uFF1A{title}",
  "detail.blockers.toggle": "{label}\uFF1A{hint}",
  "detail.openInBrowser": "\u6253\u5F00 {url}\uFF08\u9ED8\u8BA4 Orca\uFF0CShift+Cmd/Ctrl \u5916\u90E8\u6D4F\u89C8\u5668\uFF09",
  "detail.createdAt": "\u521B\u5EFA\u4E8E {time}",
  "detail.updatedAt": "\u66F4\u65B0\u4E8E {time}",
  "detail.commentCount": "{n} \u6761\u8BC4\u8BBA",
  "detail.loadFailed": "\u8BFB\u53D6\u5DE5\u5355\u8BE6\u60C5\u5931\u8D25\u3002",
  "detail.refresh": "\u5237\u65B0\u5DE5\u5355",
  "detail.refreshing": "\u6B63\u5728\u5237\u65B0\u5DE5\u5355\u2026",
  "detail.refreshFailed": "\u5237\u65B0\u5931\u8D25\uFF1A{detail}",
  "detail.close": "\u5173\u95ED\u5DE5\u5355",
  "detail.reopen": "\u91CD\u65B0\u6253\u5F00",
  "detail.copyLink": "\u590D\u5236\u94FE\u63A5",
  "detail.copyLinkWithUrl": "\u590D\u5236\u94FE\u63A5 {url}",
  "detail.copiedLinkNotice": "\u5DF2\u590D\u5236\u94FE\u63A5\u5730\u5740\u3002",
  "detail.linkLabel": "\u5DE5\u5355\u94FE\u63A5",
  "detail.labels": "\u6807\u7B7E",
  "detail.addLabels": "\u6DFB\u52A0\u6807\u7B7E",
  "detail.removeLabel": "\u79FB\u9664\u6807\u7B7E {value}",
  "detail.noLabels": "\u65E0\u6807\u7B7E",
  "detail.searchLabels": "\u641C\u7D22\u6216\u8F93\u5165\u6807\u7B7E",
  "detail.assignees": "\u5206\u914D\u4EBA",
  "detail.addAssignees": "\u6DFB\u52A0\u5206\u914D\u4EBA",
  "detail.removeAssignee": "\u79FB\u9664\u5206\u914D\u4EBA {value}",
  "detail.unassigned": "\u672A\u5206\u914D",
  "detail.searchAssignees": "\u641C\u7D22\u6216\u8F93\u5165\u7528\u6237\u540D",
  "detail.assignSelf": "\u5206\u914D\u7ED9\u6211",
  "detail.unsupported": "\u5F53\u524D\u540E\u7AEF\uFF08{backend}\uFF09\u4E0D\u652F\u6301{actions}\u3002",
  "detail.unsupported.labels": "\u4FEE\u6539\u6807\u7B7E",
  "detail.unsupported.assignees": "\u4FEE\u6539\u5206\u914D\u4EBA",
  "detail.unsupported.state": "\u5173\u95ED\u6216\u91CD\u5F00",
  "detail.unsupported.link": "\u63D0\u4F9B\u94FE\u63A5\u5730\u5740",
  "detail.body": "\u6B63\u6587",
  "detail.noBody": "\u8FD9\u5F20\u5DE5\u5355\u6CA1\u6709\u6B63\u6587\u3002",
  "detail.comments": "\u8BC4\u8BBA\uFF08{n}\uFF09",
  "detail.noComments": "\u8FD8\u6CA1\u6709\u8BC4\u8BBA\u3002",
  "detail.commentBy": "{author}\u7684\u8BC4\u8BBA",
  "detail.unnamed": "\u672A\u7F72\u540D",
  "detail.verb.created": "\u521B\u5EFA\u4E8E",
  "detail.verb.commented": "\u8BC4\u8BBA\u4E8E",
  "detail.authorBadge": "\u4F5C\u8005",
  "detail.more": "\u66F4\u591A\u64CD\u4F5C",
  "detail.delete.menu": "\u5220\u9664\u5DE5\u5355\u2026",
  "detail.delete.title": "\u6C38\u4E45\u5220\u9664 {ref}\uFF1F",
  "detail.delete.body": "\u300C{title}\u300D\u548C\u5B83\u7684\u5168\u90E8\u8BC4\u8BBA\u4F1A\u4ECE {backend} \u4E0A\u5220\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002",
  "detail.delete.confirmPrefix": "\u8F93\u5165 ",
  "detail.delete.confirmSuffix": " \u786E\u8BA4\uFF1A",
  "detail.delete.deleting": "\u6B63\u5728\u5220\u9664\u2026",
  "detail.delete.confirm": "\u6C38\u4E45\u5220\u9664",
  "detail.combobox.aria": "\u8981\u6DFB\u52A0\u7684{name}",
  "detail.combobox.suggestions": "\u5019\u9009",
  "detail.combobox.loading": "\u6B63\u5728\u8BFB\u53D6\u5019\u9009\u2026",
  "detail.combobox.unavailable": "{reason}\u53EF\u4EE5\u76F4\u63A5\u8F93\u5165\u540E\u56DE\u8F66\u6DFB\u52A0\u3002",
  "detail.combobox.noMore": "\u6CA1\u6709\u66F4\u591A\u5019\u9009\u3002",
  "detail.combobox.noMatch": "\u6CA1\u6709\u5339\u914D\u7684\u5019\u9009\uFF0C\u56DE\u8F66\u6DFB\u52A0\u201C{query}\u201D\u3002",
  "detail.optionsFailed": "\u8BFB\u53D6\u5019\u9009\u5931\u8D25\uFF1A{detail}",
  // ── 头像与作者 ──────────────────────────────────────────────────────────
  "avatar.role.creator": "\u521B\u5EFA\u4EBA",
  "avatar.role.commenter": "\u8BC4\u8BBA\u4F5C\u8005",
  "avatar.role.assignee": "\u5206\u914D\u4EBA",
  "avatar.role.candidate": "\u53EF\u5206\u914D\u7528\u6237",
  "avatar.unnamed": "\u672A\u7F72\u540D",
  "avatar.label": "{role}\uFF1A{name}",
  "author.title": "{name}\uFF08@{login}\uFF09",
  // ── 行动分组 ───────────────────────────────────────────────────────────
  "actionGroup.needsYou": "\u5F85\u4F60\u5904\u7406",
  "actionGroup.inProgress": "\u8FDB\u884C\u4E2D",
  "actionGroup.ready": "\u53EF\u63A5",
  "actionGroup.blocked": "\u963B\u585E",
  "actionGroup.closed": "\u5DF2\u5173\u95ED",
  "actionGroup.label": "{group}\uFF0C{count} \u5F20",
  "nextStep.blocked": "\u88AB {n} \u5F20\u5DE5\u5355\u963B\u585E",
  "nextStep.reviewMerge": "\u5BA1\u67E5\u5E76\u5408\u5E76 PR #{n}",
  "nextStep.mergedClose": "PR #{n} \u5DF2\u5408\u5E76\uFF0C\u8BF7\u5173\u95ED\u5DE5\u5355",
  "nextStep.draftPr": "\u8349\u7A3F PR #{n}",
  "nextStep.worktree": "\u6B63\u5728 worktree \u4E2D\u8FDB\u884C",
  "nextStep.wontfix": "\u6309 wontfix \u5173\u95ED",
  "nextStep.byHand": "\u9700\u4EBA\u5DE5\u5B9E\u73B0",
  "nextStep.triage": "\u5148 triage \u8FD9\u5F20\u5DE5\u5355",
  "nextStep.wayfinder": "\u7528 wayfinder \u505A\u51B3\u7B56",
  "nextStep.needsInfo": "\u7B49\u5F85\u8865\u5145\u4FE1\u606F",
  "nextStep.readyForAgent": "\u53EF\u4EA4\u7ED9 agent",
  // ── 技能动作与 worktree ─────────────────────────────────────────────────
  "skill.action.closed": "\u5DF2\u5173\u95ED",
  "skill.action.blocked": "\u963B\u585E {n}",
  "skill.action.wontfix": "wontfix",
  "skill.action.readyForHuman": "\u9700\u4EBA\u5DE5\u5B9E\u73B0",
  "skill.hint.closed": "\u5DE5\u5355\u5DF2\u5173\u95ED\uFF0C\u4E0D\u518D\u5F00\u5DE5",
  "skill.hint.blocked": "\u8FD8\u6709\u672A\u5173\u95ED\u7684\u963B\u585E\u5DE5\u5355\uFF0C\u4F9D\u8D56\u89E3\u5F00\u540E\u624D\u5F00\u5DE5",
  "skill.hint.wontfix": "\u5DF2\u6807\u8BB0 wontfix\uFF0C\u4E0D\u518D\u5904\u7406",
  "skill.hint.readyForHuman": "\u5DF2\u6807\u8BB0 ready-for-human\uFF0C\u7531\u4EBA\u5DE5\u5B9E\u73B0",
  "skill.hint.needsTriage": "\u5E26 needs-triage\uFF0C\u5148\u6309 triage \u72B6\u6001\u673A\u5B9A\u6027\u5E76\u8865\u6807\u7B7E",
  "skill.hint.needsInfo": "\u5E26 needs-info\uFF0C\u5148\u8FFD\u95EE\u7F3A\u5931\u4FE1\u606F",
  "skill.hint.bug": "\u5E26 ready-for-agent \u4E14\u5206\u7C7B\u4E3A bug\uFF0C\u5148\u5EFA\u7ACB\u590D\u73B0\u56DE\u8DEF\u518D\u5B9A\u4F4D\u6839\u56E0",
  "skill.hint.readyForAgent": "\u5E26 ready-for-agent\uFF0C\u6309\u89C4\u683C\u5B9E\u73B0",
  "skill.hint.implementSpec": "\u5E26 ready-for-agent \u4E14\u6709\u5B50\u5DE5\u5355\uFF0C\u7528 implement-spec \u5B9E\u73B0\u6574\u4EFD\u89C4\u683C",
  "skill.hint.wayfinder": "\u5E26 wayfinder \u6807\u7B7E\uFF1A\u8FD9\u662F\u51B3\u7B56\u7968\uFF0C\u4E0D\u8D70 triage\uFF0C\u7528 wayfinder \u5904\u7406",
  "skill.hint.untriaged": "\u6CA1\u6709 triage \u72B6\u6001\u6807\u7B7E\uFF0C\u5148\u6309\u72B6\u6001\u673A\u5206\u7C7B",
  "skill.badge.aria": "{label}\uFF1A{hint}",
  "skill.badge.copiedHint": "{hint}\uFF1B\u63D0\u793A\u8BCD\u5DF2\u590D\u5236",
  "worktree.reason.closed": "\u5DE5\u5355\u5DF2\u5173\u95ED",
  "worktree.reason.blocked": "\u8FD8\u6709\u672A\u5173\u95ED\u7684\u963B\u585E\u7968",
  "worktree.reason.blockedCount": "\u8FD8\u6709 {n} \u5F20\u672A\u5173\u95ED\u7684\u963B\u585E\u7968",
  "worktree.reason.localOnly": "\u672C\u5730\u5DE5\u5355\u6CA1\u6709\u8FDC\u7AEF\u94FE\u63A5\uFF0C\u65E0\u6CD5\u6302\u5230 worktree",
  "worktree.action": "\u5EFA worktree",
  "worktree.actionCompact": "worktree",
  "worktree.busy": "\u521B\u5EFA\u4E2D\u2026",
  "worktree.busyHint": "\u6B63\u5728\u521B\u5EFA worktree\uFF0C\u8BF7\u7A0D\u5019",
  "worktree.hint": "\u4E3A\u8FD9\u5F20\u5DE5\u5355\u521B\u5EFA Orca worktree",
  "worktree.aria": "{action}\uFF1A{hint}",
  "worktree.notice.created": "\u5DF2\u521B\u5EFA worktree\uFF0COrca \u5DF2\u5207\u5230\u65B0\u5DE5\u4F5C\u533A\u3002",
  "worktree.notice.existing": "\u8FD9\u5F20\u7968\u5DF2\u7ECF\u6709 worktree\uFF08\u5DF2\u5B58\u5728\uFF09\uFF0C\u6CA1\u6709\u91CD\u590D\u521B\u5EFA\u3002",
  "worktree.branch": "\u5206\u652F",
  "worktree.path": "\u8DEF\u5F84",
  "worktree.reference": "\u5DE5\u5355",
  "worktree.copyPath": "\u590D\u5236\u8DEF\u5F84",
  "worktree.copiedPath": "\u5DF2\u590D\u5236\u8DEF\u5F84",
  "worktree.copyFailed": "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u4E2D\u8DEF\u5F84\u3002",
  "worktree.openEnvCheck": "\u67E5\u770B\u73AF\u5883\u68C0\u67E5",
  // ── 提示词复制 ──────────────────────────────────────────────────────────
  "copy.copied": "\u63D0\u793A\u8BCD\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F\uFF0C\u7C98\u8D34\u5230\u4F1A\u8BDD\u91CC\u5373\u53EF\u4F7F\u7528\u3002",
  "copy.manualHint": "\u4E0B\u9762\u7684\u6587\u672C\u6846\u5DF2\u5168\u9009\uFF0C\u6309 \u2318C \u590D\u5236\u3002",
  "copy.manualNotice": "{reason}\u4E0B\u9762\u7684\u6587\u672C\u6846\u5DF2\u5168\u9009\uFF0C\u6309 \u2318C \u590D\u5236\u3002",
  "copy.clipboardUnavailable": "\u590D\u5236\u5931\u8D25\uFF1A\u5F53\u524D\u73AF\u5883\u4E0D\u5141\u8BB8\u5199\u5165\u526A\u8D34\u677F\u3002",
  "copy.fieldAria": "\u63D0\u793A\u8BCD\uFF0C\u624B\u52A8\u590D\u5236",
  // ── 错误 ────────────────────────────────────────────────────────────────
  "error.gh-missing": "\u672A\u627E\u5230 gh \u547D\u4EE4\uFF0C\u8BF7\u5148\u5B89\u88C5 GitHub CLI\uFF08https://cli.github.com\uFF09\u3002",
  "error.gh-unauthenticated": "gh \u672A\u767B\u5F55\uFF0C\u8BF7\u8FD0\u884C gh auth login \u540E\u91CD\u8BD5\u3002",
  "error.glab-missing": "\u672A\u627E\u5230 glab \u547D\u4EE4\uFF0C\u8BF7\u5148\u5B89\u88C5 GitLab CLI\uFF08https://gitlab.com/gitlab-org/cli\uFF09\u3002",
  "error.glab-unauthenticated": "glab \u672A\u767B\u5F55\u6216\u4EE4\u724C\u5DF2\u5931\u6548\uFF0C\u8BF7\u8FD0\u884C glab auth login \u540E\u91CD\u8BD5\u3002",
  "error.tea-missing": "\u672A\u627E\u5230 tea \u547D\u4EE4\uFF0C\u8BF7\u5148\u5B89\u88C5 Gitea CLI\uFF08https://gitea.com/gitea/tea\uFF09\u3002",
  "error.tea-unauthenticated": "tea \u672A\u767B\u5F55\u8BE5\u5B9E\u4F8B\u6216\u4EE4\u724C\u5DF2\u5931\u6548\uFF0C\u8BF7\u8FD0\u884C tea login add \u540E\u91CD\u8BD5\u3002",
  "error.markdown-read-failed": "\u8BFB\u53D6 .scratch \u91CC\u7684\u5DE5\u5355\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u8BFB\u53D6\u6743\u9650\u3002",
  "error.ticket-not-found": "\u627E\u4E0D\u5230\u8FD9\u5F20\u5DE5\u5355\uFF0C\u5B83\u53EF\u80FD\u5DF2\u88AB\u5220\u9664\u3002",
  "error.orca-missing": "\u672A\u627E\u5230 Orca \u547D\u4EE4\u884C\uFF0C\u8BF7\u5148\u5728\u73AF\u5883\u68C0\u67E5\u91CC\u786E\u8BA4\u5B89\u88C5\u6216\u8BBE\u7F6E ORCA_CLI_COMMAND\u3002",
  "error.retryLater": "{reason}\uFF08{seconds} \u79D2\u540E\u53EF\u91CD\u8BD5\uFF09",
  "error.unknownMethod": "\u672A\u77E5\u65B9\u6CD5\uFF1A{method}",
  "error.missingParams": "\u7F3A\u5C11\u53C2\u6570\uFF1A{params}\u3002",
  "error.badPatch": "patch \u5F62\u72B6\u4E0D\u6B63\u786E\uFF1A\u9700\u8981\u81F3\u5C11\u4E00\u9879\u5DF2\u77E5\u5C5E\u6027\u3002",
  "error.unexpected.envCheck": "\u73AF\u5883\u68C0\u67E5\u65F6\u53D1\u751F\u672A\u9884\u671F\u7684\u9519\u8BEF\u3002",
  "error.unexpected.readTickets": "\u8BFB\u53D6\u5DE5\u5355\u65F6\u53D1\u751F\u672A\u9884\u671F\u7684\u9519\u8BEF\u3002",
  "error.unexpected.ticket": "\u5904\u7406\u5DE5\u5355\u65F6\u53D1\u751F\u672A\u9884\u671F\u7684\u9519\u8BEF\u3002",
  "error.unexpected.worktree": "\u521B\u5EFA worktree \u65F6\u53D1\u751F\u672A\u9884\u671F\u7684\u9519\u8BEF\u3002",
  "error.unsupported": "\u5F53\u524D\u540E\u7AEF\uFF08{backend}\uFF09\u4E0D\u652F\u6301{action}\u3002",
  "error.action.readDetail": "\u8BFB\u53D6\u5DE5\u5355\u8BE6\u60C5",
  "error.action.updateTicket": "\u4FEE\u6539\u5DE5\u5355\u5C5E\u6027",
  "error.action.readOptions": "\u8BFB\u53D6\u6807\u7B7E\u4E0E\u5206\u914D\u4EBA\u5019\u9009",
  "error.action.deleteTicket": "\u5220\u9664\u5DE5\u5355",
  "error.action.createWorktree": "\u4E3A\u5DE5\u5355\u521B\u5EFA worktree",
  "error.deleteConfirm": "\u5220\u9664\u5DE5\u5355\u9700\u8981\u786E\u8BA4\u8BCD {word}\u3002",
  "error.deleteDenied": "\u6CA1\u6709\u5220\u9664\u8FD9\u5F20\u5DE5\u5355\u7684\u6743\u9650\uFF08{backend}\uFF09\u3002",
  "error.deleteDenied.github": "\u6CA1\u6709\u5220\u9664\u8FD9\u5F20\u5DE5\u5355\u7684\u6743\u9650\uFF1A\u9700\u8981 GitHub \u4ED3\u5E93\u7BA1\u7406\u5458\uFF08ADMIN\uFF09\u3002",
  "error.deleteDenied.gitlab": "\u6CA1\u6709\u5220\u9664\u8FD9\u5F20\u5DE5\u5355\u7684\u6743\u9650\uFF1A\u9700\u8981 GitLab \u9879\u76EE Owner \u6216\u5B9E\u4F8B\u7BA1\u7406\u5458\u3002",
  "error.deleteDenied.gitea": "\u6CA1\u6709\u5220\u9664\u8FD9\u5F20\u5DE5\u5355\u7684\u6743\u9650\uFF1A\u9700\u8981 Gitea \u4ED3\u5E93\u7BA1\u7406\u5458\u3002",
  "error.noTicketNumber": "\u5DE5\u5355\u7F3A\u5C11\u6570\u5B57\u7F16\u53F7\uFF0C\u65E0\u6CD5\u5B9A\u4F4D\u3002",
  "error.notLocalRef": "\u627E\u4E0D\u5230\u8FD9\u5F20\u672C\u5730\u5DE5\u5355\uFF1A\u5F15\u7528\u4E0D\u662F .scratch \u4E0B\u7684\u5DE5\u5355\u8DEF\u5F84\u3002",
  "error.refreshCooling": "\u5237\u65B0\u5DF2\u6682\u505C\uFF1A\u8FDE\u7EED\u5931\u8D25\u540E\u6B63\u5728\u9000\u907F\uFF0C\u7A0D\u540E\u4F1A\u81EA\u52A8\u6062\u590D\uFF0C\u663E\u793A\u7684\u662F\u672C\u5730\u7F13\u5B58\u3002",
  "error.noFullSnapshot": "\u5168\u91CF\u5237\u65B0\u6CA1\u6709\u8FD4\u56DE\u6574\u4EFD\u5FEB\u7167\u3002",
  "error.cacheCleared": "\u52A0\u8F7D\u66F4\u591A\u65F6\u7F13\u5B58\u88AB\u6E05\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u5DE5\u5355\u3002",
  "error.cacheConfirm": "\u6E05\u7A7A\u672C\u5730\u5FEB\u7167\u5E93\u9700\u8981\u786E\u8BA4\u8BCD\u3002",
  "error.cacheDisabled": "\u672A\u542F\u7528\u672C\u5730\u5FEB\u7167\u5E93",
  "error.cacheInTemp": "\u7CFB\u7EDF\u4E34\u65F6\u76EE\u5F55",
  "error.avatarUrl": "\u5934\u50CF\u5730\u5740\u4E0D\u662F http(s) \u7EDD\u5BF9\u5730\u5740\u3002",
  "error.avatarHttp": "\u8BFB\u53D6\u5934\u50CF\u5931\u8D25\uFF1AHTTP {status}",
  "error.avatarNotImage": "\u8FDC\u7AEF\u8FD4\u56DE\u7684\u4E0D\u662F\u56FE\u7247\u3002",
  "error.avatarTooLarge": "\u5934\u50CF\u6587\u4EF6\u8FC7\u5927\u6216\u8BFB\u53D6\u5931\u8D25\u3002",
  "error.avatarFailed": "\u8BFB\u53D6\u5934\u50CF\u5931\u8D25\u3002",
  "error.linkParams": "\u7F3A\u5C11\u94FE\u63A5\u5730\u5740\u4E0E\u6253\u5F00\u65B9\u5F0F\u3002",
  "error.linkDestination": "\u6253\u5F00\u65B9\u5F0F\u53EA\u80FD\u662F orca \u6216 external\u3002",
  "error.linkHttpOnly": "\u53EA\u80FD\u6253\u5F00 http(s) \u94FE\u63A5\u3002",
  "error.linkHttpOrMailto": "\u53EA\u80FD\u6253\u5F00 http(s) \u6216 mailto \u94FE\u63A5\u3002",
  "error.linkTabResult": "Orca \u8FD4\u56DE\u7684\u6D4F\u89C8\u5668\u6807\u7B7E\u9875\u521B\u5EFA\u7ED3\u679C\u683C\u5F0F\u4E0D\u6B63\u786E\u3002",
  "error.linkOrcaFailed": "\u5728 Orca \u4E2D\u6253\u5F00\u94FE\u63A5\u5931\u8D25\uFF1A{detail}",
  "error.linkExternalFailed": "\u5728\u5916\u90E8\u6D4F\u89C8\u5668\u4E2D\u6253\u5F00\u94FE\u63A5\u5931\u8D25\uFF1A{detail}",
  "error.workspaceUnknown": "\u8BA4\u4E0D\u5230\u5F53\u524D\u5DE5\u4F5C\u533A\u3002",
  "error.workspaceNotInOrca": "Orca \u91CC\u6CA1\u6709\u8FD9\u4E2A\u5DE5\u4F5C\u533A\uFF1A{path}",
  "error.workspaceAmbiguous": "\u65E0\u6CD5\u786E\u5B9A\u5F53\u524D\u5DE5\u4F5C\u533A\u3002\u8BF7\u5728\u9762\u677F\u9876\u90E8\u70B9\u300C\u4F7F\u7528\u300D\u9009\u62E9\u4E00\u4E2A\u5DE5\u4F5C\u533A\u540E\u91CD\u8BD5\u3002",
  "error.workspaceNone": "\u6CA1\u6709\u53EF\u7528\u7684\u5DE5\u4F5C\u533A\u3002\u8BF7\u5148\u5728 Orca \u91CC\u6253\u5F00\u4E00\u4E2A\u4ED3\u5E93\u540E\u91CD\u8BD5\u3002",
  "error.skillSourceMissing": "\u63D2\u4EF6\u76EE\u5F55\u91CC\u627E\u4E0D\u5230 skills \u6E90\u6587\u4EF6",
  "error.skillWriteSymlink": "\u62D2\u7EDD\u901A\u8FC7\u7B26\u53F7\u94FE\u63A5\u5199\u5165\u6280\u80FD\u6587\u4EF6",
  "error.skillSkippedAfterFailure": "\u56E0\u4E3A {file} \u5199\u5165\u5931\u8D25\uFF0C\u672A\u5199\u5165\u6B64\u6587\u4EF6",
  "error.skillDeleteSkippedAfterFailure": "\u56E0\u4E3A {file} \u5220\u9664\u5931\u8D25\uFF0C\u672A\u5220\u9664\u6B64\u6587\u4EF6",
  "error.worktreeNoUrl": "\u5DE5\u5355\u6CA1\u6709\u8FDC\u7AEF\u94FE\u63A5\uFF0C\u65E0\u6CD5\u6302\u5230 worktree\uFF08{backend}\uFF09\u3002",
  "error.worktreeLocalTicket": "\u672C\u5730\u5DE5\u5355\u6CA1\u6709\u8FDC\u7AEF\u94FE\u63A5\uFF0C\u65E0\u6CD5\u6302\u5230 worktree\u3002",
  "error.worktreeNoNumber": "\u5DE5\u5355\u6CA1\u6709\u7F16\u53F7\uFF0C\u65E0\u6CD5\u63A8\u5BFC\u5206\u652F\u540D\u3002",
  "error.worktreeNoRepo": "\u65E0\u6CD5\u8BC6\u522B\u5F53\u524D\u5DE5\u4F5C\u533A\u6240\u5C5E\u7684\u4ED3\u5E93\uFF0COrca \u6CA1\u6709\u8FD4\u56DE\u4ED3\u5E93 id\u3002",
  "error.worktreeBadResult": "Orca \u8FD4\u56DE\u7684 worktree \u521B\u5EFA\u7ED3\u679C\u683C\u5F0F\u4E0D\u6B63\u786E\u3002",
  "error.worktreeBadList": "\u65E0\u6CD5\u89E3\u6790 Orca \u7684 worktree \u5217\u8868\u8F93\u51FA\u3002",
  "error.worktreeBadLink": "\u521B\u5EFA worktree \u5931\u8D25\uFF1A\u8BE5\u5DE5\u5355\u94FE\u63A5\u4E0D\u53D7 Orca \u652F\u6301\uFF0Cworktree \u672A\u521B\u5EFA\u3002\u8BF7\u6362\u7528 Orca \u80FD\u8BC6\u522B\u7684\u5DE5\u5355\u94FE\u63A5\uFF0C\u6216\u7A0D\u540E\u91CD\u8BD5\u3002",
  "error.worktreeTimeout": "\u521B\u5EFA worktree \u8D85\u65F6\uFF1A{detail}",
  "error.worktreeFailed": "\u521B\u5EFA worktree \u5931\u8D25\uFF1A{detail}",
  "error.command.notFound": "\u627E\u4E0D\u5230\u53EF\u6267\u884C\u6587\u4EF6\uFF1A{command}",
  "error.command.startFailed": "{command} \u542F\u52A8\u5931\u8D25",
  "error.command.timeout": "{command} \u8D85\u65F6\uFF08{seconds} \u79D2\uFF09",
  "error.command.killed": "{command} \u88AB\u4FE1\u53F7\u7EC8\u6B62",
  "error.command.exitCode": "{command} \u9000\u51FA\u7801 {code}",
  "error.gitMissing": "\u672A\u627E\u5230 git \u547D\u4EE4\uFF0C\u65E0\u6CD5\u8BC6\u522B\u4ED3\u5E93\u3002",
  "error.gitRemoteFailed": "\u8BFB\u53D6 git \u8FDC\u7AEF\u5931\u8D25\u3002",
  "error.gitRemoteFailedWith": "\u8BFB\u53D6 git \u8FDC\u7AEF\u5931\u8D25\uFF1A{detail}",
  "error.gitRemoteNoRepository": "\u8BFB\u53D6 git \u8FDC\u7AEF\u5931\u8D25\uFF0C\u65E0\u6CD5\u8BC6\u522B {backend} \u4ED3\u5E93\u3002",
  "error.originNotBackend": "\u5F53\u524D\u4ED3\u5E93\u7684 origin \u4E0D\u662F\u53EF\u8BC6\u522B\u7684 {backend} \u8FDC\u7AEF\u3002",
  "error.remoteNoOwnerName": "{backend} \u8FDC\u7AEF\u5730\u5740\u65E0\u6CD5\u8BC6\u522B owner/name\u3002",
  "error.repositoryNotVisible": "GitHub \u4E0A\u627E\u4E0D\u5230\u8FD9\u4E2A\u4ED3\u5E93\uFF0C\u6216\u5F53\u524D\u8D26\u53F7\u6CA1\u6709\u8BBF\u95EE\u6743\u9650\u3002",
  "error.readFailed": "\u8BFB\u53D6 {backend} \u5DE5\u5355\u5931\u8D25\u3002",
  "error.readFailedWith": "\u8BFB\u53D6 {backend} \u5DE5\u5355\u5931\u8D25\uFF1A{detail}",
  "error.giteaHttp": "{action}\u5931\u8D25\uFF1AGitea \u8FD4\u56DE HTTP {status}\u3002",
  "error.gitea.readPermission": "\u8BFB\u53D6 Gitea \u4ED3\u5E93\u6743\u9650",
  "error.gitea.deleteTicket": "\u5220\u9664 Gitea \u5DE5\u5355",
  "error.gitea.readDetail": "\u8BFB\u53D6 Gitea \u5DE5\u5355\u8BE6\u60C5",
  "error.gitea.readComments": "\u8BFB\u53D6 Gitea \u5DE5\u5355\u8BC4\u8BBA",
  "error.gitea.readUser": "\u8BFB\u53D6 Gitea \u5F53\u524D\u7528\u6237",
  "error.gitea.readLabels": "\u8BFB\u53D6 Gitea \u6807\u7B7E",
  "error.gitea.readAssignees": "\u8BFB\u53D6 Gitea \u53EF\u5206\u914D\u7528\u6237",
  "error.gitea.readTickets": "\u8BFB\u53D6 Gitea \u5DE5\u5355",
  "error.gitea.readDependencies": "\u8BFB\u53D6 Gitea \u5DE5\u5355\u4F9D\u8D56",
  "error.tooManyComments": "Gitea \u5DE5\u5355\u8BC4\u8BBA\u8D85\u8FC7 {pages} \u9875\uFF0C\u65E0\u6CD5\u53D6\u5168\u3002",
  "error.commentsNoCursor": "GitHub \u8BC4\u8BBA\u5206\u9875\u7F3A\u5C11\u6E38\u6807\uFF0C\u5DF2\u505C\u6B62\u8BFB\u53D6\u3002",
  "error.commentsStuckCursor": "GitHub \u8BC4\u8BBA\u5206\u9875\u6E38\u6807\u6CA1\u6709\u524D\u8FDB\uFF0C\u5DF2\u505C\u6B62\u8BFB\u53D6\u3002",
  "error.badSince": "\u589E\u91CF\u7A97\u53E3\u7684\u8D77\u70B9\u4E0D\u662F\u6709\u6548\u65F6\u95F4\u6233\u3002",
  "error.notJson": "{source} \u8FD4\u56DE\u7684\u4E0D\u662F\u6709\u6548 JSON\u3002",
  "error.fieldNotJson": "{source} \u8FD4\u56DE\u7684{field}\u4E0D\u662F\u6709\u6548 JSON\u3002",
  "error.badTickets": "\u5DE5\u5355\u6570\u636E\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A{reason}",
  "error.badDetail": "\u5DE5\u5355\u8BE6\u60C5\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A{reason}",
  "error.badOptions": "\u8865\u5168\u5019\u9009\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A{reason}",
  "error.badPermission": "\u5220\u9664\u6743\u9650\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A{reason}",
  "error.reason.notObject": "{field}\u4E0D\u662F\u5BF9\u8C61",
  "error.reason.notArray": "{field}\u4E0D\u662F\u6570\u7EC4",
  "error.reason.notText": "{field}\u4E0D\u662F\u975E\u7A7A\u5B57\u7B26\u4E32",
  "error.reason.notBoolean": "{field}\u4E0D\u662F\u5E03\u5C14\u503C",
  "error.reason.notCount": "{field}\u4E0D\u662F\u975E\u8D1F\u6574\u6570",
  "error.reason.notPositive": "{field}\u4E0D\u662F\u6B63\u6574\u6570",
  "error.reason.invalid": "{field}\u4E0D\u5408\u6CD5",
  "error.reason.missing": "{field}\u7F3A\u5C11 {name}",
  "error.reason.notState": "{field}\u4E0D\u662F {open} \u6216 {closed}",
  "error.reason.blockedQuery": "\u963B\u585E\u8BA1\u6570\u67E5\u8BE2\u5931\u8D25\uFF1A{detail}",
  "error.reason.hierarchyQuery": "\u5DE5\u4F5C\u9879\u5C42\u7EA7\u67E5\u8BE2\u5931\u8D25\uFF1A{detail}",
  "error.reason.unknownGraphql": "\u672A\u77E5 GraphQL \u9519\u8BEF",
  "error.field.ticketAt": "\u7B2C {n} \u5F20\u7968",
  "error.field.numberAt": "\u7B2C {n} \u5F20\u7968\u7684\u7F16\u53F7",
  "error.field.ofTicket": "\u7B2C {n} \u5F20\u7968\u7684{field}",
  "error.field.title": "\u6807\u9898",
  "error.field.state": "\u72B6\u6001",
  "error.field.number": "\u7F16\u53F7",
  "error.field.createdAt": "\u521B\u5EFA\u65F6\u95F4",
  "error.field.updatedAt": "\u66F4\u65B0\u65F6\u95F4",
  "error.field.closedAt": "\u5173\u95ED\u65F6\u95F4",
  "error.field.tickets": "\u5DE5\u5355\u5217\u8868",
  "error.field.links": "\u5DE5\u5355\u94FE\u63A5",
  "error.field.dependencies": "\u5DE5\u5355\u4F9D\u8D56",
  "error.field.detail": "\u5DE5\u5355\u8BE6\u60C5",
  "error.field.comments": "\u8BC4\u8BBA\u5217\u8868",
  "error.field.labels": "\u6807\u7B7E\u5217\u8868",
  "error.field.assignees": "\u53EF\u5206\u914D\u7528\u6237\u5217\u8868",
  "error.field.repository": "\u4ED3\u5E93",
  "error.field.repositoryPermission": "\u4ED3\u5E93\u6743\u9650",
  "error.field.projectPermission": "\u9879\u76EE\u6743\u9650",
  "error.field.currentUser": "\u5F53\u524D\u7528\u6237",
  "error.field.ghOutput": "gh \u8F93\u51FA",
  "error.field.blockedCounts": "\u963B\u585E\u8BA1\u6570\u54CD\u5E94",
  "error.field.blockedNode": "\u963B\u585E\u8BA1\u6570\u8282\u70B9",
  "error.field.blockedNumber": "\u963B\u585E\u8BA1\u6570\u91CC\u7684\u5DE5\u5355\u7F16\u53F7",
  "error.field.hierarchy": "\u5DE5\u4F5C\u9879\u5C42\u7EA7\u54CD\u5E94",
  "error.viewEnvCheck": "\u67E5\u770B\u73AF\u5883\u68C0\u67E5",
  "error.noWorkspaceTickets": "\u5F53\u524D\u4F1A\u8BDD\u6CA1\u6709\u5DE5\u4F5C\u533A\u76EE\u5F55\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u5DE5\u5355\u3002",
  "error.staleData": "\u6570\u636E\u53EF\u80FD\u4E0D\u662F\u6700\u65B0\u7684",
  "error.bridgeUnavailable": "Orca \u63D2\u4EF6\u6865\u4E0D\u53EF\u7528",
  "error.badResponse": "worker \u8FD4\u56DE\u7684\u54CD\u5E94\u683C\u5F0F\u4E0D\u6B63\u786E\u3002",
  "error.requestFailedUnknown": "\u8BF7\u6C42 worker \u5931\u8D25\uFF1A\u672A\u77E5\u9519\u8BEF",
  "error.requestFailed": "\u8BF7\u6C42 worker \u5931\u8D25\uFF1A{message}{suffix}",
  "error.requestCodeSuffix": "\uFF08{code}\uFF09",
  // ── 工作区候选 ──────────────────────────────────────────────────────────
  "workspace.pickerTitle": "\u8BA4\u4E0D\u5230\u5F53\u524D\u5DE5\u4F5C\u533A\uFF0C\u70B9\u300C\u4F7F\u7528\u300D\u9009\u4E00\u4E2A\u4ED3\u5E93\u76EE\u5F55\uFF1A",
  "workspace.use": "\u4F7F\u7528",
  "workspace.useAria": "\u4F7F\u7528 {label}",
  // ── 流程帮助与流程定义 ──────────────────────────────────────────────────
  "help.back": "\u2190 \u8FD4\u56DE",
  "help.title": "\u6D41\u7A0B\u5E2E\u52A9",
  "help.intro": "\u5165\u6C60\u53EA\u5EFA\u7968\u3001\u4E0D\u5904\u7406\uFF1B\u5904\u7406\u4ECE\u7968\u51FA\u53D1\uFF0C\u6BCF\u4E00\u6B65\u90FD\u5728\u547D\u4EE4\u4E4B\u95F4\u505C\u4E0B\uFF0C\u7B49\u4F60\u53D1\u4E0B\u4E00\u6761\u547D\u4EE4\u3002",
  "help.tabsAria": "\u573A\u666F",
  "help.legend.plugin": "matt- \u63D2\u4EF6\u547D\u4EE4",
  "help.legend.matt": "matt \u6280\u80FD",
  "help.legend.stop": "agent \u505C\u4E0B\uFF0C\u7B49\u4F60\u53D1\u4E0B\u4E00\u6761\u547D\u4EE4",
  // ── 手动技能 ──────────────────────────────────────────────────────────
  "manualSkill.title": "\u624B\u52A8\u6280\u80FD\uFF08\u4E0D\u81EA\u52A8\u63A8\u8350\uFF09",
  "manualSkill.help.intro": "\u9762\u677F\u53EA\u5728\u80FD\u4ECE\u6807\u7B7E\u6216\u9636\u6BB5\u63A8\u5BFC\u65F6\u63A8\u8350\u6280\u80FD\u3002\u4E0B\u9762\u8FD9\u4E9B\u53D6\u51B3\u4E8E\u5F53\u524D\u95EE\u9898\uFF0C\u7531\u4F60\u51B3\u5B9A\u4F55\u65F6\u89E6\u53D1\uFF1B\u5728\u5DE5\u5355\u884C\u6216\u5DE5\u5355\u8BE6\u60C5\u5934\u90E8\u7684\u300C\u624B\u52A8\u6280\u80FD\u300D\u83DC\u5355\u91CC\u9009\u4E00\u9879\uFF0C\u628A\u624B\u52BF\u548C\u5DE5\u5355\u5F15\u7528\uFF08wait-what \u8FD8\u4F1A\u5E26\u4E00\u53E5\u8BF7\u5B83\u8BFB\u5DE5\u5355\u7684\u8BDD\uFF09\u590D\u5236\u5230\u526A\u8D34\u677F\uFF0C\u518D\u7C98\u5230\u4F60\u8981\u7528\u7684\u4F1A\u8BDD\u91CC\u3002",
  "manualSkill.research": "\u9700\u8981\u5916\u90E8\u4F9D\u636E\uFF08\u5B98\u65B9\u6587\u6863\u3001API \u884C\u4E3A\u3001\u540C\u7C7B\u5B9E\u73B0\uFF09\u624D\u80FD\u51B3\u5B9A\u505A\u6CD5\u65F6\uFF0C\u5148\u67E5\u8BC1\u5E76\u628A\u5E26\u51FA\u5904\u7684\u7ED3\u8BBA\u6574\u7406\u6210\u4ED3\u5E93\u91CC\u7684 Markdown\u3002",
  "manualSkill.codebaseDesign": "\u5B9E\u73B0\u524D\u8981\u5B9A\u6A21\u5757\u843D\u70B9\u3001\u63A5\u53E3\u5F62\u72B6\u6216 seam \u65F6\uFF0C\u5148\u7528\u6DF1\u6A21\u5757\u8BCD\u6C47\u628A\u8BBE\u8BA1\u8BB2\u6E05\u695A\uFF0C\u518D\u52A8\u624B\u3002",
  "manualSkill.prototype": "\u72B6\u6001\u6A21\u578B\u3001\u4E1A\u52A1\u903B\u8F91\u6216\u4EA4\u4E92\u5916\u89C2\u5728\u7EB8\u4E0A\u5B9A\u4E0D\u4E0B\u6765\u65F6\uFF0C\u5148\u5199\u4E00\u4E2A\u53EF\u4E22\u5F03\u7684\u539F\u578B\uFF0C\u7528\u4E00\u4E2A\u80FD\u8FD0\u884C\u6216\u80FD\u770B\u89C1\u7684\u7B54\u6848\u518D\u8BA8\u8BBA\u3002",
  "manualSkill.waitWhat": "\u770B\u4E0D\u61C2\u8FD9\u5F20\u5DE5\u5355\uFF08\u6BD4\u5982 AI \u5199\u7684\uFF09\u65F6\uFF0C\u8BA9 agent \u8BFB\u5B8C\u5B83\uFF0C\u7528\u66F4\u76F4\u767D\u7684\u8BDD\u8BB2\u7ED9\u4F60\u542C\u3002",
  "manualSkill.waitWhat.request": "\u9605\u8BFB\u5DE5\u5355 {ref} \u5E76\u8BB2\u89E3\u5B83",
  "manualSkill.copy": "\u590D\u5236\u5230\u526A\u8D34\u677F\uFF1A{prompt}",
  "manualSkill.copiedTitle": "\u5DF2\u590D\u5236\uFF1A{prompt}",
  "manualSkill.label": "\u624B\u52A8\u6280\u80FD",
  "manualSkill.menuHint": "\u6309\u5F53\u524D\u95EE\u9898\u9009\u62E9",
  "manualSkill.triggerHint": "\u9762\u677F\u4E0D\u81EA\u52A8\u63A8\u8350\uFF1B\u6309\u5F53\u524D\u95EE\u9898\u9009\u62E9\u8981\u590D\u5236\u7684\u6280\u80FD\u624B\u52BF",
  "flow.command.intakeBug.summary": "\u628A\u7F3A\u9677\u62A5\u544A\u5199\u6210\u539F\u59CB\u5DE5\u5355",
  "flow.command.intakeFeature.summary": "\u628A\u9700\u6C42\u5199\u6210\u539F\u59CB\u5DE5\u5355",
  "flow.command.triage.summary": "\u5B9A\u6027\u539F\u59CB\u5DE5\u5355",
  "flow.command.toSpec.summary": "\u5199\u6210\u89C4\u683C",
  "flow.command.toTickets.summary": "\u62C6\u6210\u53EF\u63A5\u7684\u5DE5\u5355",
  "flow.command.grillWithDocs.summary": "\u8BBF\u8C08\u9700\u6C42",
  "flow.command.wayfinder.summary": "\u753B\u51B3\u7B56\u5730\u56FE",
  "flow.command.diagnosingBugs.summary": "\u8BCA\u65AD\u5E76\u4FEE\u590D\u6839\u56E0\u672A\u660E\u7684\u7F3A\u9677",
  "flow.command.implement.summary": "\u6309\u89C4\u683C\u5B9E\u73B0",
  "flow.command.implementSpec.summary": "\u5B9E\u73B0\u5E26\u5B50\u5DE5\u5355\u7684\u6574\u4EFD\u89C4\u683C",
  "flow.command.codeReview.summary": "\u4E24\u8F74\u8BC4\u5BA1\u6539\u52A8",
  "flow.command.pr.summary": "\u5199 PR \u6B63\u6587",
  "flow.command.retro.summary": "\u56DE\u987E\u8FD9\u6B21\u4F1A\u8BDD\uFF0C\u5EFA\u8BAE\u8865\u54EA\u4E9B\u68C0\u67E5\u3001\u89C4\u8303\u4E0E\u8BF4\u660E",
  "flow.command.intakeBug.description": "\u628A\u7F3A\u9677\u62A5\u544A\u5199\u6210\u539F\u59CB\u5DE5\u5355\uFF1B\u53EA\u5165\u6C60\uFF0C\u4E0D\u5904\u7406\u3002",
  "flow.command.intakeFeature.description": "\u628A\u9700\u6C42\u5199\u6210\u539F\u59CB\u5DE5\u5355\uFF1B\u53EA\u5165\u6C60\uFF0C\u4E0D\u5904\u7406\u3002",
  "intake.bug.slot1": "\u73B0\u8C61\uFF1A",
  "intake.bug.slot2": "\u590D\u73B0\u6B65\u9AA4\uFF1A",
  "intake.bug.slot3": "\u9884\u671F\u884C\u4E3A\uFF1A",
  "intake.feature.slot1": "\u9700\u6C42\uFF08\u4E00\u53E5\u8BDD\uFF09\uFF1A",
  "flow.diagram.intake-triage.title": "\u5165\u6C60\u4E0E triage",
  "flow.diagram.intake-triage.summary": "\u539F\u59CB\u62A5\u544A\u5148\u53D8\u6210\u6C60\u91CC\u7684\u7968\uFF0C\u518D\u7531 triage \u5B9A\u6027\u3002",
  "flow.diagram.feature-chain.title": "\u9700\u6C42\u94FE",
  "flow.diagram.feature-chain.summary": "\u9700\u6C42\u5148\u5165\u6C60\uFF0C\u518D\u6309\u60C5\u51B5\u8D70\u5B9A\u6027\u3001\u8BBF\u8C08\u6216\u753B\u56FE\uFF1B\u4E4B\u540E\u5199\u89C4\u683C\u3001\u62C6\u7968\u3001\u5B9E\u73B0\uFF0C\u6700\u540E\u7528 retro \u56DE\u987E\u3002",
  "flow.diagram.bug-chain.title": "\u7F3A\u9677\u94FE",
  "flow.diagram.bug-chain.summary": "\u7F3A\u9677\u5148\u7ECF triage \u5B9A\u6027\uFF1B\u6839\u56E0\u8FD8\u4E0D\u6E05\u695A\u65F6\u7528 diagnosing-bugs \u67E5\u660E\u5E76\u4FEE\u590D\uFF0C\u6839\u56E0\u5DF2\u7ECF\u6E05\u695A\u65F6\u76F4\u63A5\u7528 implement \u4FEE\u590D\u3002\u6700\u540E\u7528 retro \u56DE\u987E\u3002",
  "flow.diagram.choose-interview.title": "\u8BBF\u8C08\u8FD8\u662F\u753B\u56FE",
  "flow.diagram.choose-interview.summary": "\u9700\u6C42\u9700\u8981\u8BA8\u8BBA\u65F6\uFF0C\u6309\u4E00\u4E2A\u4F1A\u8BDD\u88C5\u4E0D\u88C5\u5F97\u4E0B\u6765\u9009\u3002",
  "flow.node.defect": "\u7F3A\u9677",
  "flow.node.feature": "\u9700\u6C42",
  "flow.node.triage": "\u5B9A\u6027",
  "flow.node.feature-chain.intakeFeature": "\u4E00\u53E5\u8BDD\u9700\u6C42",
  "flow.node.feature-chain.triage": "\u9ED8\u8BA4",
  "flow.node.feature-chain.toSpec": "\u8BA8\u8BBA\u5DF2\u6E05\u695A",
  "flow.node.feature-chain.grillWithDocs": "\u9700\u6C42\u8FD8\u6A21\u7CCA",
  "flow.node.feature-chain.wayfinder": "\u4E00\u4E2A\u4F1A\u8BDD\u88C5\u4E0D\u4E0B",
  "flow.node.feature-chain.toSpecAfter": "\u8D70\u5B8C\u4E4B\u540E",
  "flow.node.feature-chain.implementSpec": "\u5E26\u5B50\u5DE5\u5355\u7684\u89C4\u683C",
  "flow.node.feature-chain.implement": "\u5355\u5F20\u5DE5\u5355",
  "flow.node.bug-chain.intakeBug": "\u4E09\u884C\u69FD\u4F4D",
  "flow.node.bug-chain.diagnose": "\u6839\u56E0\u8FD8\u4E0D\u6E05\u695A",
  "flow.node.bug-chain.implement": "\u6839\u56E0\u5DF2\u7ECF\u6E05\u695A",
  "flow.node.choose-interview.state": "\u9700\u6C42\u9700\u8981\u8BA8\u8BBA",
  "flow.node.choose-interview.grill": "\u4E00\u4E2A\u4F1A\u8BDD\u88C5\u5F97\u4E0B",
  "flow.node.choose-interview.wayfinder": "\u4E00\u4E2A\u4F1A\u8BDD\u88C5\u4E0D\u4E0B",
  "flow.diagram.after-implement.title": "\u5B9E\u73B0\u4E4B\u540E",
  "flow.diagram.after-implement.summary": "implement \u4E0E implement-spec \u5DF2\u81EA\u5E26 code-review\uFF1B\u53EA\u6709\u9700\u8981\u5355\u72EC\u590D\u67E5\u65F6\u624D\u8FD0\u884C code-review\uFF0CPR \u6B63\u6587\u8FD8\u6CA1\u5199\u65F6\u518D\u7528 pr\uFF0C\u5408\u5E76\u540E\u5173\u7968\uFF0C\u6700\u540E\u7528 retro \u56DE\u987E\u3002",
  "flow.node.after-implement.done": "\u5B9E\u73B0\u5B8C\u6210",
  "flow.node.after-implement.reviewed": "\u5DF2\u542B\u8BC4\u5BA1",
  "flow.node.after-implement.reviewedBy": "implement \u4E0E implement-spec",
  "flow.node.after-implement.codeReview": "\u53EF\u9009\uFF1A\u5355\u72EC\u8FD0\u884C",
  "flow.node.after-implement.pr": "PR \u6B63\u6587\u8FD8\u6CA1\u5199\u65F6",
  "flow.node.after-implement.merged": "\u5DF2\u5408\u5E76\u3001\u7968\u5DF2\u5173\u95ED",
  "flow.node.retro": "\u6E05\u7A7A\u4F1A\u8BDD\u4E4B\u524D\uFF0C\u5728\u540C\u4E00\u4F1A\u8BDD\u91CC\u8FD0\u884C"
};
var EN = {
  "common.viewGroup": "View",
  "common.comma": ", ",
  "common.listSeparator": ", ",
  "common.period": ".",
  "common.loadingTickets": "Loading tickets\u2026",
  "common.live": "Live",
  "common.cache": "Local cache",
  "common.identifyingRepository": "Identifying repository\u2026",
  "common.unknownRepository": "No repository identified",
  "common.noSnapshot": "No snapshot yet",
  "common.refresh": "Refresh",
  "common.refreshBusy": "Refreshing\u2026",
  "common.recheck": "Check again",
  "common.recheckBusy": "Checking\u2026",
  "common.retry": "Retry",
  "common.cancel": "Cancel",
  "common.dismiss": "Dismiss",
  "common.add": "Add",
  "common.copied": "Copied",
  "view.tickets": "Tickets",
  "view.overview": "Overview",
  "view.env": "Environment",
  "view.help": "Workflow help",
  "language.label": "Language",
  "language.effective": "Current: {language}",
  "language.autoEffective": "Follow host ({language})",
  "language.zhCN": "\u4E2D\u6587",
  "language.en": "English",
  "time.justNow": "just now",
  "time.minuteAgo": "1 minute ago",
  "time.minutesAgo": "{n} minutes ago",
  "time.hourAgo": "1 hour ago",
  "time.hoursAgo": "{n} hours ago",
  "time.dayAgo": "1 day ago",
  "time.daysAgo": "{n} days ago",
  "backend.markdown": "Local",
  "backend.markdownFull": "Local Markdown",
  "backend.unknown": "Not determined",
  "status.ready": "Ready",
  "status.blocked": "Blocked",
  "status.open": "Open",
  "status.closed": "Closed",
  "workProgress.inProgress": "In progress",
  "workProgress.readyToClose": "Ready to close",
  "agentState.working": "Working",
  "agentState.waiting": "Waiting for you",
  "agentState.stopped": "Stopped",
  "category.bug": "bug",
  "category.enhancement": "enhancement",
  "category.untriaged": "Untriaged",
  "tickets.loadedTotal": "Loaded {loaded} of {total}",
  "tickets.emptyRepo": "No tickets in this repository yet.",
  "tickets.emptyFiltered": "No tickets match the current filter.",
  "tickets.emptySearch": "No tickets match \u201C{keyword}\u201D.",
  "tickets.search.label": "Search tickets",
  "tickets.search.placeholder": "Search tickets",
  "tickets.search.clear": "Clear search",
  "tickets.loadMoreRemaining": "{count} more not loaded",
  "tickets.loadMoreHint": "Load more tickets",
  "tickets.loadingMore": "Loading\u2026",
  "tickets.loadMore": "Load more",
  "tickets.refreshTitle": "Refresh (Shift+click: refetch all, ignoring the local store)",
  "tickets.newFeature": "New feature",
  "tickets.newFeatureHint": "Copy the feature intake prompt to the clipboard",
  "tickets.newFeatureLabel": "New feature: copy prompt",
  "tickets.skillMissing": "Skill missing",
  "tickets.skillMissingHint": "Not installed: {skills}. The command copied for it will not run. Open the environment check to see how to install it.",
  "tickets.newBug": "bug",
  "tickets.newBugHint": "Copy the bug intake prompt to the clipboard",
  "tickets.newBugLabel": "bug: copy prompt",
  "tickets.filterGroup": "Status filter",
  "tickets.layoutGroup": "Layout",
  "tickets.layout.flat": "Flat",
  "tickets.layout.hierarchy": "Hierarchy",
  "tickets.layout.flatHint": "Flat: every ticket follows the current sort in one list",
  "tickets.layout.nativeHint": "Hierarchy: relationships come from GitHub sub-issues",
  "tickets.layout.conventionHint": "Hierarchy: relationships come from the Parent: line in local tickets",
  "tickets.layout.giteaHint": "Hierarchy: relationships come from the first-line Part of convention in Gitea issue bodies",
  "tickets.layout.gitlabHint": "Hierarchy: relationships come from GitLab work item hierarchy; epic groups are not in the list",
  "tickets.layout.unavailableGitlab": "This refresh could not read the GitLab work item hierarchy, so hierarchy layout is unavailable; the next refresh retries",
  "tickets.layout.unavailable": "This backend does not provide parent-child relationships, so hierarchy layout is unavailable",
  "tickets.layout.fallback": "This snapshot has no parent-child relationships, so the list is flat. Your preference is kept and returns when a refresh succeeds or you switch back to a capable backend.",
  "tickets.layout.coverage": "Parent-child relationships cover only the {loaded} loaded of {total} tickets; load more to fill the rest.",
  "tickets.childCount": "{count} sub-tickets",
  "pr.openLabel": "PR #{number} \xB7 Open",
  "pr.mergedLabel": "PR #{number} \xB7 Merged",
  "pr.countOpenLabel": "{count} PRs \xB7 Open",
  "pr.countMergedLabel": "{count} PRs \xB7 Merged",
  "pr.countMixedLabel": "{open} open \xB7 {merged} merged",
  "pr.openOnGitHub": "{label}, open on GitHub",
  "pr.choose": "{label}, choose a pull request",
  "tickets.collapse": "Collapse sub-tickets",
  "tickets.expand": "Expand sub-tickets",
  "tickets.relationships": "Relationships of {ref}",
  "tickets.parentOutside": "Parent {parent} (not in list)",
  "tickets.parentOutsideHint": "The parent may be filtered out, not loaded yet, in another repository, or a GitLab epic; loading more or changing the filter may fill it in.",
  "tickets.sortGroup": "Sort",
  "tickets.sortField": "Sort field",
  "tickets.sortAscHint": "Ascending; click for descending",
  "tickets.sortDescHint": "Descending; click for ascending",
  "tickets.filter.all": "All",
  "tickets.filter.open": "Open",
  "tickets.filter.closed": "Closed",
  "tickets.filter.blocked": "Blocked",
  "tickets.filter.ready": "Ready",
  "tickets.people.group": "My ticket filters",
  "tickets.people.assigned": "Assigned to me",
  "tickets.people.assignedHint": "Show only tickets assigned to me; counts follow the status filter",
  "tickets.people.created": "Created by me",
  "tickets.people.createdHint": "Show only tickets I created; counts follow the status filter",
  "tickets.people.clear": "Clear",
  "tickets.people.viewer": "@{login}",
  "tickets.people.viewerHint": "People filters match the current login @{login}",
  "tickets.sort.status": "Status",
  "tickets.sort.updated": "Updated",
  "tickets.sort.created": "Created",
  "tickets.sort.number": "Number",
  "tickets.sort.title": "Title",
  "tickets.row.trigger": "Row details",
  "tickets.row.author": "Author",
  "tickets.row.createdAt": "Created time",
  "tickets.row.updatedAt": "Updated time",
  "tickets.row.assignees": "Assignees",
  "tickets.row.created": "Created {age}",
  "tickets.row.updated": "Updated {age}",
  "tickets.row.timeSeparator": " \xB7 ",
  "tickets.row.assigneesLabel": "Assignees: {names}",
  "tickets.row.assigneesSeparator": ", ",
  "tickets.hover.labels": "Labels",
  "tickets.hover.created": "Created",
  "tickets.hover.updated": "Updated",
  "tickets.hover.commentsLabel": "Comments",
  "tickets.hover.blockedLabel": "Blocked",
  "tickets.hover.blocked": "{count} open blockers",
  "tickets.hover.blockedRefs": "{count} open blockers: {refs}",
  "tickets.hover.parentLabel": "Parent",
  "tickets.hover.parentOutside": "{parent} (not in list)",
  "tickets.hover.openHint": "Click to open details",
  "tickets.refCopyLabel": "Copy link to {ref}",
  "tickets.refCopyHint": "Copy link: {url}",
  "tickets.refCopiedNotice": "Copied ticket link {ref}.",
  "overview.loadedTickets": "Loaded {loaded} of {total}",
  "overview.noTicketsLoaded": "No tickets loaded",
  "overview.section.flow": "Flow",
  "overview.opened30": "Opened in 30 days",
  "overview.closed30": "Closed in 30 days",
  "overview.netFlow": "Net flow",
  "overview.count": "{n}",
  "overview.underestimate": "may be underestimated",
  "overview.overestimate": "may be overestimated",
  "overview.section.age": "Freshness",
  "overview.ageCaption": "Open tickets since last update",
  "overview.section.composition": "Composition",
  "overview.statusDistribution": "Status distribution",
  "overview.categoryDistribution": "Category distribution",
  "overview.section.attention": "Attention",
  "overview.attentionCount": "{n}",
  "overview.attentionEmpty": "Nothing needs special attention.",
  "overview.metricUnavailable": "N/A",
  "overview.sampleNote": "Sample {loaded}/{total}",
  "overview.pressure": "Pressure",
  "overview.pressureTierHint": "Overall tier is the heaviest of the three dimensions",
  "overview.pressureNote": "Overall tier is the heaviest of the three dimensions",
  "overview.pressureCoverage": "; judged on {loaded} of {total} loaded tickets.",
  "overview.provisional": "Provisional",
  "overview.dimensionHint": "Based on {basis}",
  "overview.tierMeterLabel": "{name}: {tier}",
  "overview.metric.backlog": "Open backlog",
  "overview.metric.ready": "Ready capacity",
  "overview.metric.triage": "Needs triage",
  "overview.metric.blockedRatio": "Blocked share",
  "overview.metric.chain": "Longest blocker chain",
  "overview.metric.stalled": "Stalled",
  "overview.metric.stale": "Stale",
  "overview.metric.oldest": "Oldest update",
  "overview.unit.layers": "{n} levels",
  "overview.unit.days": "{n} days",
  "pressure.tier.light": "Light",
  "pressure.tier.normal": "Normal",
  "pressure.tier.tight": "Tight",
  "pressure.dimension.scale": "Scale",
  "pressure.dimension.blocking": "Blocking",
  "pressure.dimension.freshness": "Freshness",
  "pressure.basis.scale": "open backlog and 30-day net flow",
  "pressure.basis.blocking": "share of open tickets that are blocked",
  "pressure.basis.freshness": "stale rate and stalled tickets",
  "pressure.gap.no-timestamps": "The backend provides no ticket timestamps; freshness and flow metrics are unavailable.",
  "pressure.gap.no-closed-time": "The backend provides no close time; close rate and net flow are unavailable.",
  "pressure.gap.no-dependency-edges": "The backend provides no blocking edges; the longest blocker chain is unavailable.",
  "pressure.facts.none": "No metric can be judged yet.",
  "pressure.signal.backlog": "Open backlog: {n}",
  "pressure.signal.netFlow": "30-day net flow: {sign}{n}",
  "pressure.signal.blockedRatio": "Blocked share: {percent}",
  "pressure.signal.staleRatio": "Stale rate: {percent}",
  "pressure.signal.stalled": "Stalled: {n}",
  "pressure.gapNote.no-timestamps": "no timestamp data",
  "pressure.gapNote.no-closed-time": "no close time",
  "pressure.gapNote.no-dependency-edges": "no dependency edges",
  "attention.untriagedBug": "Bug not classified yet",
  "attention.stale": "Stale: no update for {n} days",
  "attention.mostBlocking": "Blocked by {n} open tickets",
  "attention.oldestStalled": "Stalled: no activity for {n} days",
  "distribution.ready": "Ready",
  "distribution.blocked": "Blocked",
  "distribution.open": "Other open",
  "distribution.closed": "Closed",
  "distribution.bug": "bug",
  "distribution.enhancement": "enhancement",
  "distribution.untriaged": "Untriaged",
  "chart.opened": "Opened",
  "chart.closed": "Closed",
  "chart.thisWeek": "This week",
  "chart.readoutOpened": "opened",
  "chart.readoutClosed": "closed",
  "chart.flowSummary": "{range}: {opened} opened{closed}",
  "chart.flowSummaryClosed": ", {n} closed",
  "chart.ageTooltip": "{label}: {count}",
  "chart.segmentSummaryItem": "{label} {count} ({percent})",
  "chart.segmentTitle": "{title}: {summary}",
  "chart.segmentTooltip": "{label}: {count} ({percent})",
  "age.week": "Within 7 days",
  "age.fortnight": "8\u201314 days",
  "age.month": "15\u201330 days",
  "age.older": "Over 30 days",
  "env.summary": "Environment check {passed}/{total}",
  "env.checkedAt": "Checked {time}",
  "env.loading": "Checking environment\u2026",
  "env.noWorkspace": "This session has no workspace folder, so the environment cannot be checked. Reopen the panel inside a workspace.",
  "env.title.home": "Home directory resolves",
  "env.title.backend": "Ticket backend selected",
  "env.title.backendWith": "Ticket backend selected ({backend})",
  "env.title.cli.github": "GitHub CLI (gh) installed",
  "env.title.cli.gitlab": "GitLab CLI (glab) installed",
  "env.title.cli.gitea": "Gitea CLI (tea) installed",
  "env.title.cliFallback": "Command-line tool installed",
  "env.title.auth.github": "gh signed in",
  "env.title.auth.gitlab": "glab signed in to the remote instance",
  "env.title.auth.gitea": "tea signed in to the remote instance",
  "env.title.authFallback": "Command-line tool signed in",
  "env.title.repository.github": "GitHub repository reachable",
  "env.title.repository.gitlab": "GitLab repository reachable",
  "env.title.repository.gitea": "Gitea repository reachable",
  "env.title.repositoryFallback": "Repository reachable",
  "env.title.orca": "Orca command line available",
  "env.title.workspace": "Workspace initialized",
  "env.title.localIssues": "Local issues directory available",
  "env.title.plugin": "Plugin {plugin} installed",
  "env.detail.commandMissing": "{command} executable not found",
  "env.detail.loggedIn": "Signed in",
  "env.detail.loggedInHost": "Signed in to {host}",
  "env.detail.notLoggedInHost": "Not signed in to {host}",
  "env.detail.loginInvalid": "Not signed in, or the token is no longer valid",
  "env.detail.loginUnknown": "Could not confirm the sign-in status",
  "env.detail.tokenInvalid": "The token is no longer valid; sign in again",
  "env.detail.noRemote": "No {backend} remote to check",
  "env.detail.notGithub": "The current remote is not a GitHub repository",
  "env.detail.notGitlab": "The current remote is not a GitLab project",
  "env.detail.notGitea": "The current remote is not a Gitea repository (an owner/repo path is required)",
  "env.detail.repositoryAccessible": "Can access {repository}",
  "env.detail.repositoryAccessibleAs": "Can access {repository} as {account}",
  "env.detail.repositoryNoAccount": "No signed-in account can access {repository}, or it does not exist. Tried: {accounts}",
  "env.detail.repositoryDenied": "No access to {repository}",
  "env.detail.repositoryMissing": "Repository does not exist: {repository}",
  "env.detail.repositoryNotFound": "The repository does not exist, or this account cannot access it",
  "env.detail.projectNotFound": "The project does not exist, or this account cannot access it",
  "env.detail.forbidden": "Access denied",
  "env.detail.forbiddenOrMissing": "Access denied, or the repository does not exist",
  "env.detail.giteaHttp": "Gitea returned HTTP {status}",
  "env.detail.network": "Network unreachable, or the request timed out",
  "env.detail.homeUnresolved": "Could not resolve the home directory",
  "env.detail.orcaTimeout": "Checking the Orca CLI timed out",
  "env.detail.orcaMissing": "Orca CLI not found",
  "env.detail.orcaFailed": "Checking the Orca CLI failed",
  "env.detail.backendWithHost": "{basis} ({host})",
  "env.detail.backendTimeout": "Detecting the backend timed out",
  "env.detail.backendUnavailable": "Could not determine the ticket backend",
  "env.detail.teaNotLoggedIn": "tea is not signed in to {host}",
  "env.detail.teaRequired": "tea not found; it is needed to recognize the remote {host} as Gitea",
  "env.detail.fileExists": "{path} exists",
  "env.detail.fileMissing": "{path} not found",
  "env.detail.cliFailed": "Checking the CLI failed",
  "env.detail.authFailed": "Checking the sign-in failed",
  "env.detail.repositoryFailed": "Checking the repository failed",
  "env.detail.timeout": "The check timed out",
  "env.detail.pluginVersions": "{installs}",
  "env.detail.pluginFromSkills": "Plugin not installed; the skill directories already have every required skill",
  "env.detail.pluginNotEnabled": "The plugin is not enabled in Claude Code or Codex",
  "env.detail.pluginSkillsMissing": "Plugin not installed; the skill directories are missing skills: {skills}",
  "env.detail.pluginMissingSkills": "The plugin in {installs} is missing skills: {skills}",
  "env.detail.pluginFailed": "Checking the plugin failed",
  "env.detail.localFound": "Local ticket files found ({n}): {files}",
  "env.detail.localFoundMore": "Local ticket files found ({n}), including {files}",
  "env.detail.localNoScratch": "The workspace has no .scratch directory",
  "env.detail.localNoFiles": "No ticket files under .scratch; put tickets in .scratch/<feature>/issues/",
  "env.detail.localUnparsable": "Ticket files without a readable Status: line: {files}",
  "env.detail.localUnparsableMore": "Ticket files without a readable Status: line ({n}), including {files}",
  "env.detail.localFailed": "Checking the local ticket directory failed",
  "env.detail.skipped": "Not checked",
  "env.detail.noResult": "The check returned no result",
  "env.status.pass": "Pass",
  "env.status.fail": "Fail",
  "env.status.skipped": "Skipped",
  "env.blockedBecause": "Blocked by \u201C{title}\u201D",
  "env.jumpTo": "Go to \u201C{title}\u201D",
  "env.capabilities": "Capabilities \xB7 present {present} / missing {missing}",
  "env.capability.impact": "Impact: {impact}",
  "env.capability.fix": "Fix: {fix}",
  "env.category.hostService": "Host services",
  "env.category.uiExtension": "UI extension points",
  "env.state.present": "Available",
  "env.state.missing": "Missing",
  "env.cap.cli.gh": "GitHub CLI (gh) installed",
  "env.cap.cli.gh.impact": "GitHub tickets cannot be read; lists and details are unavailable.",
  "env.cap.cli.gh.fix": "Install gh: brew install gh",
  "env.cap.cli.ghAuth": "gh signed in",
  "env.cap.cli.ghAuth.impact": "Remote tickets cannot be read while gh is signed out.",
  "env.cap.cli.ghAuth.fix": "Run gh auth login",
  "env.cap.cli.glab": "GitLab CLI (glab) installed",
  "env.cap.cli.glab.impact": "GitLab tickets cannot be read.",
  "env.cap.cli.glab.fix": "Install glab: brew install glab",
  "env.cap.cli.glabAuth": "glab signed in to the remote instance",
  "env.cap.cli.glabAuth.impact": "Remote tickets cannot be read while glab is signed out.",
  "env.cap.cli.glabAuth.fix": "Run glab auth login; enter the instance address when signing in to a self-hosted instance",
  "env.cap.cli.tea": "Gitea CLI (tea) installed",
  "env.cap.cli.tea.impact": "Gitea tickets cannot be read.",
  "env.cap.cli.tea.fix": "Install tea: brew install tea",
  "env.cap.cli.teaAuth": "tea signed in to the remote instance",
  "env.cap.cli.teaAuth.impact": "Remote tickets cannot be read while tea is signed out.",
  "env.cap.cli.teaAuth.fix": "Run tea login add",
  "env.cap.remote": "Remote address resolves",
  "env.cap.remote.impact": "The ticket backend cannot be determined, so tickets cannot be read.",
  "env.cap.remote.fix": "Check the origin remote: git remote -v",
  "env.cap.workspace": "Workspace can be initialized",
  "env.cap.workspace.impact": "The workspace is not initialized for this plugin; local issues and skills are unavailable.",
  "env.cap.workspace.fix": "Have the agent run setup-matt-pocock-skills for the current workspace",
  "env.cap.localIssues": "Local issues directory readable",
  "env.cap.localIssues.impact": "The local Markdown backend cannot read tickets under .scratch.",
  "env.cap.localIssues.fix": "Place ticket files as described in docs/local-issues.md",
  "env.cap.panelBridge": "Panel bridge",
  "env.cap.panelBridge.impact": "The panel cannot send requests; tickets and the environment check cannot open.",
  "env.cap.panelBridge.fix": "Upgrade the host to a version with the plugin bridge, then reopen the panel",
  "env.cap.clipboard": "Clipboard",
  "env.cap.clipboard.impact": "One-click copy may be refused by host policy; a compatible write is attempted, and manual copy remains when that fails.",
  "env.cap.clipboard.fix": "Use the prompt button; if the write fails the panel opens a manual copy area, then press \u2318C",
  "env.cap.worker": "Worker reachable",
  "env.cap.worker.impact": "The panel cannot send business requests; tickets and the environment check cannot open.",
  "env.cap.worker.fix": "Confirm the plugin worker started: check the plugin startup error in the host log",
  "env.cap.skill": "Skill {skill} installed",
  "env.cap.skill.impact": "The related gestures and prompts are unavailable in sessions.",
  "env.cap.skill.fix": 'Click "Install intake skills" below',
  "env.cap.plugin": "mattpocock-skills plugin installed",
  "env.cap.plugin.impact": "Skill commands copied from tickets do not load in sessions.",
  "env.cap.plugin.fix": "Install the plugin with the command in its check above",
  "env.cache.title": "Local snapshot cache",
  "env.cache.loading": "Reading the local snapshot cache\u2026",
  "env.cache.entriesUnknown": "Entry count unknown",
  "env.cache.entries": "Per repository: {n} caches",
  "env.cache.writtenUnknown": "Write time unknown",
  "env.cache.neverWritten": "No writes yet",
  "env.cache.lastWritten": "Last written: {time}",
  "env.cache.clear": "Clear local snapshot cache",
  "env.cache.clearing": "Clearing\u2026",
  "env.cache.cleared": "Cleared {n} local snapshots.",
  "env.cache.failed": "Local snapshot cache operation failed: {detail}",
  "env.cache.unknownError": "Unknown error",
  "env.remedy.installCli.named": "Install {cli}: run the command in a local terminal, then check again.",
  "env.remedy.installCli.unnamed": "Install the command-line tool for the backend (gh / glab / tea), then check again.",
  "env.remedy.installCli.link": "{cli} installation guide",
  "env.remedy.installOrca.summary": "Install Orca, or point ORCA_CLI_COMMAND at the command line bundled with Orca; then check again.",
  "env.remedy.installOrca.link": "Orca downloads and docs",
  "env.remedy.loginCli.named": "Sign in to {cli}; enter the instance address for a self-hosted instance, then check again.",
  "env.remedy.loginCli.unnamed": "Sign in to the command-line tool for the backend (gh / glab / tea), then check again.",
  "env.remedy.installPlugin.summary": "Install the {plugin} plugin once in the agent you use; it brings every skill. If it is installed but skills are missing, update it instead. Then check again.",
  "env.remedy.installPlugin.link": "mattpocock/skills repository",
  "env.remedy.initWorkspace.summary": "Have the agent run {skill} to initialize the workspace as the panel expects.",
  "env.remedy.initWorkspace.prompt": "Initialize the current workspace. Environment check \u201C{title}\u201D failed: {detail}.",
  "env.remedy.initWorkspace.promptTail": "Tell me when the skill has finished, and I will check again.",
  "env.remedy.placeLocalIssues.summary": "Put tickets under the workspace\u2019s .scratch/<feature>/issues/, with a Status: line at the top of each file; see docs/local-issues.md.",
  "env.remedy.placeLocalIssues.prompt": "Environment check \u201C{title}\u201D failed: {detail}. Following docs/local-issues.md, add the local ticket files under the current workspace\u2019s .scratch/<feature>/issues/ (file names start with the number, and each file starts with a # title and a Status: line). Tell me when they are in place, and I will check again.",
  "env.remedy.checkRepositoryAccess.summary": "Check this account\u2019s access to {repository}; the command is read-only and does not change the repository.",
  "env.remedy.remoteRepository": "the remote repository",
  "env.remedy.checkRemoteAddress.summary": "Check the repository address origin points at; fix a wrong remote, then check again.",
  "env.remedy.loginOtherAccount.summary": "Sign in with an account that can access {repository}, then check again. If the origin address is wrong, fix it first.",
  "env.remedy.checkNetwork.summary": "Network unreachable: check proxy and network settings, confirm the code host is reachable, then check again.",
  "env.remedy.checkHome.summary": "The host process has no usable home directory. Set HOME in the terminal or service configuration that starts Orca, then restart Orca; the command only inspects the current environment.",
  "env.remedy.hostLogs": "Orca\u2019s plugin log directory",
  "env.remedy.checkLogs.summary": "The probe returned no result. Host logs are under {logs}; the newest one is this startup\u2019s report.",
  "env.remedy.fixBackend.summary": "Fix the backend choice: check the origin remote, or install and sign in to glab / tea.",
  "env.remedy.fixBackend.prompt": "Environment check \u201C{title}\u201D failed: {detail}. Check the current repository\u2019s origin remote: GitHub repositories must point at github.com; self-hosted GitLab instances need glab installed and signed in; Gitea instances need tea installed and signed in. Tell me when it is fixed, and I will check again.",
  "env.remedy.retry.summary": "Check once more in case the failure was transient; if it persists, read the newest startup report under {logs}.",
  "env.remedy.copyCommand": "Copy command",
  "env.remedy.commandNoun": "command",
  "env.remedy.copied": "Copied",
  "env.remedy.copyFailed": "Copy failed; select the {noun} manually.",
  "env.remedy.copyPrompt": "Copy prompt",
  "env.remedy.copyPromptAria": "Copy prompt",
  "env.remedy.manualPrompt": "Copy manually",
  "env.remedy.manualPromptAria": "Copy prompt manually",
  "env.remedy.installing": "Installing\u2026",
  "env.remedy.install": "Install intake skills",
  "env.remedy.installFailed": "Installation failed: {detail}",
  "env.remedy.installSummary": "Installed {count} skills.",
  "env.remedy.installSummaryPartial": "Installed {installed} skills; {failed} files could not be written.",
  "env.remedy.installFailureItem": "{file}: {reason}",
  "env.remedy.installKept": "Kept {count} skill folders that differ from the plugin version: {folders}. Use Update on a folder to replace it with the plugin version.",
  "env.remedy.installManaged": "Left {count} skill folders managed by another tool alone: {folders}.",
  "env.remedy.unknownReason": "Unknown reason",
  "env.skills.title": "Intake skills",
  "env.skills.noFolders": "No existing agent skill folders were found. Install only writes into folders that already exist.",
  "env.skills.state.missing": "Missing",
  "env.skills.state.current": "Current",
  "env.skills.state.different": "Different",
  "env.skills.state.managed": "Managed by another tool",
  "env.skills.stateHint.different": "Does not match the plugin version; it may be an older version or edited by you. Use Update to replace it with the plugin version.",
  "env.skills.stateHint.managed": "The skill or its folder is a symbolic link; the panel leaves it alone.",
  "env.skills.update": "Update",
  "env.skills.updating": "Updating\u2026",
  "env.skills.update.confirmTitle": "Replace the two skill files in {folder}?",
  "env.skills.update.confirmBody": "This replaces agents/openai.yaml and SKILL.md in {folder} with the plugin version. Other files in the folder stay as they are.",
  "env.skills.update.confirm": "Replace",
  "env.skills.update.summary": "Updated {folder}.",
  "env.skills.update.changed": "The skill in {folder} changed after it was checked, so it was not replaced.",
  "env.skills.update.failedSummary": "Could not update {folder}: {failed} files could not be written.",
  "env.skills.update.failed": "Update failed: {detail}",
  "env.skills.remove": "Remove",
  "env.skills.removing": "Removing\u2026",
  "env.skills.remove.confirmTitle": "Remove the two skill files in {folder}?",
  "env.skills.remove.confirmBody": "This deletes SKILL.md and agents/openai.yaml in {folder}, and removes empty agents and skill folders. Other files in the folder stay as they are.",
  "env.skills.remove.confirm": "Remove",
  "env.skills.remove.summary": "Removed skill from {folder}.",
  "env.skills.remove.changed": "The skill in {folder} changed after it was checked, so no files were deleted.",
  "env.skills.remove.failedSummary": "Could not remove {folder}: {failed} items could not be removed.",
  "env.skills.remove.failed": "Remove failed: {detail}",
  "detail.loading": "Loading ticket details\u2026",
  "relationships.title": "Relationships",
  "relationships.start": "Start",
  "relationships.loading": "Loading relationships\u2026",
  "relationships.failed": "Could not load relationships.",
  "relationships.gone": "The starting ticket is no longer available.",
  "relationships.partial": "Partial results. Entire branches may be missing.",
  "relationships.empty": "No related tickets.",
  "relationships.pending": "Resolving blockers\u2026",
  "relationships.unknown": "Some blocker identities are unavailable.",
  "relationships.count": "Open blockers",
  "relationships.unavailable": "Unavailable",
  "relationships.parent": "Parent",
  "relationships.children": "Children",
  "relationships.blocks": "Blocks",
  "relationships.blockedBy": "Blocked by",
  "relationships.loaded": "Loaded tickets only.",
  "relationships.complete": "Relationships loaded.",
  "detail.back": "Back to list",
  "detail.backHint": "Back to list (Esc)",
  "detail.backTo": "Back to {ref}",
  "detail.backToTitle": "Back to {ref} (Esc)",
  "detail.blockers.title": "Blocking tickets",
  "detail.blockers.expand": "Show blocking tickets",
  "detail.blockers.collapse": "Hide blocking tickets",
  "detail.blockers.unloaded": "Not loaded",
  "detail.blockers.unloadedTitle": "This blocking ticket is outside the current list snapshot",
  "detail.blockers.hint": "{hint}; {action}",
  "detail.blockers.openTitle": "Open {ref}: {title}",
  "detail.blockers.toggle": "{label}: {hint}",
  "detail.openInBrowser": "Open {url} (Orca by default, Shift+Cmd/Ctrl for external browser)",
  "detail.createdAt": "Created {time}",
  "detail.updatedAt": "Updated {time}",
  "detail.commentCount": "{n} comments",
  "detail.loadFailed": "Failed to load ticket details.",
  "detail.refresh": "Refresh ticket",
  "detail.refreshing": "Refreshing ticket\u2026",
  "detail.refreshFailed": "Refresh failed: {detail}",
  "detail.close": "Close ticket",
  "detail.reopen": "Reopen",
  "detail.copyLink": "Copy link",
  "detail.copyLinkWithUrl": "Copy link {url}",
  "detail.copiedLinkNotice": "Link copied.",
  "detail.linkLabel": "Ticket link",
  "detail.labels": "Labels",
  "detail.addLabels": "Add labels",
  "detail.removeLabel": "Remove label {value}",
  "detail.noLabels": "No labels",
  "detail.searchLabels": "Search or type a label",
  "detail.assignees": "Assignees",
  "detail.addAssignees": "Add assignees",
  "detail.removeAssignee": "Remove assignee {value}",
  "detail.unassigned": "Unassigned",
  "detail.searchAssignees": "Search or type a username",
  "detail.assignSelf": "Assign to me",
  "detail.unsupported": "The current backend ({backend}) does not support {actions}.",
  "detail.unsupported.labels": "editing labels",
  "detail.unsupported.assignees": "editing assignees",
  "detail.unsupported.state": "closing or reopening",
  "detail.unsupported.link": "providing a link",
  "detail.body": "Body",
  "detail.noBody": "This ticket has no body.",
  "detail.comments": "Comments ({n})",
  "detail.noComments": "No comments yet.",
  "detail.commentBy": "{author}'s comment",
  "detail.unnamed": "Unnamed",
  "detail.verb.created": "created",
  "detail.verb.commented": "commented",
  "detail.authorBadge": "Author",
  "detail.more": "More actions",
  "detail.delete.menu": "Delete ticket\u2026",
  "detail.delete.title": "Permanently delete {ref}?",
  "detail.delete.body": "\u201C{title}\u201D and all its comments will be deleted from {backend}; this cannot be undone.",
  "detail.delete.confirmPrefix": "Type ",
  "detail.delete.confirmSuffix": " to confirm:",
  "detail.delete.deleting": "Deleting\u2026",
  "detail.delete.confirm": "Delete permanently",
  "detail.combobox.aria": "Add {name}",
  "detail.combobox.suggestions": "Suggestions",
  "detail.combobox.loading": "Loading suggestions\u2026",
  "detail.combobox.unavailable": "{reason} You can type a value and press Enter to add it.",
  "detail.combobox.noMore": "No more suggestions.",
  "detail.combobox.noMatch": "No matching suggestions; press Enter to add \u201C{query}\u201D.",
  "detail.optionsFailed": "Failed to load suggestions: {detail}",
  "avatar.role.creator": "Creator",
  "avatar.role.commenter": "Commenter",
  "avatar.role.assignee": "Assignee",
  "avatar.role.candidate": "Assignable user",
  "avatar.unnamed": "Unnamed",
  "avatar.label": "{role}: {name}",
  "author.title": "{name} (@{login})",
  "actionGroup.needsYou": "Needs you",
  "actionGroup.inProgress": "In progress",
  "actionGroup.ready": "Ready",
  "actionGroup.blocked": "Blocked",
  "actionGroup.closed": "Closed",
  "actionGroup.label": "{group}, {count} tickets",
  "nextStep.blocked": "Blocked by {n}",
  "nextStep.reviewMerge": "Review and merge PR #{n}",
  "nextStep.mergedClose": "PR #{n} merged, close the ticket",
  "nextStep.draftPr": "Draft PR #{n}",
  "nextStep.worktree": "Work in a worktree",
  "nextStep.wontfix": "Close as won't fix",
  "nextStep.byHand": "Do this by hand",
  "nextStep.triage": "Triage this ticket",
  "nextStep.wayfinder": "Decide this with wayfinder",
  "nextStep.needsInfo": "Waiting for details",
  "nextStep.readyForAgent": "Ready for an agent",
  "skill.action.closed": "Closed",
  "skill.action.blocked": "Blocked {n}",
  "skill.action.wontfix": "wontfix",
  "skill.action.readyForHuman": "Needs a human",
  "skill.hint.closed": "The ticket is closed; no work starts.",
  "skill.hint.blocked": "Open blockers remain; work starts after they clear.",
  "skill.hint.wontfix": "Marked wontfix; no further work.",
  "skill.hint.readyForHuman": "Marked ready-for-human; a person implements it.",
  "skill.hint.needsTriage": "Carries needs-triage; classify it with the triage state machine first.",
  "skill.hint.needsInfo": "Carries needs-info; ask for the missing information first.",
  "skill.hint.bug": "Ready-for-agent and classified as bug; build a reproduction before locating the root cause.",
  "skill.hint.readyForAgent": "Carries ready-for-agent; implement to spec.",
  "skill.hint.implementSpec": "Carries ready-for-agent and has sub-issues; implement the whole spec with implement-spec.",
  "skill.hint.wayfinder": "Carries a wayfinder label: a decision ticket that skips triage. Work it with wayfinder.",
  "skill.hint.untriaged": "No triage status label; classify it with the state machine first.",
  "skill.badge.aria": "{label}: {hint}",
  "skill.badge.copiedHint": "{hint}; prompt copied",
  "worktree.reason.closed": "The ticket is closed",
  "worktree.reason.blocked": "Open blockers remain",
  "worktree.reason.blockedCount": "{n} open blockers remain",
  "worktree.reason.localOnly": "Local tickets have no remote link, so they cannot back a worktree",
  "worktree.action": "Create worktree",
  "worktree.actionCompact": "worktree",
  "worktree.busy": "Creating\u2026",
  "worktree.busyHint": "Creating a worktree; please wait",
  "worktree.hint": "Create an Orca worktree for this ticket",
  "worktree.aria": "{action}: {hint}",
  "worktree.notice.created": "Worktree created; Orca switched to the new workspace.",
  "worktree.notice.existing": "This ticket already has a worktree; nothing was created.",
  "worktree.branch": "Branch",
  "worktree.path": "Path",
  "worktree.reference": "Ticket",
  "worktree.copyPath": "Copy path",
  "worktree.copiedPath": "Path copied",
  "worktree.copyFailed": "Copy failed; select the path manually.",
  "worktree.openEnvCheck": "View environment check",
  "copy.copied": "Prompt copied to the clipboard; paste it into a session.",
  "copy.manualHint": "The text below is selected; press \u2318C to copy.",
  "copy.manualNotice": "{reason} The text below is selected; press \u2318C to copy.",
  "copy.clipboardUnavailable": "Copy failed: this environment does not allow writing to the clipboard.",
  "copy.fieldAria": "Prompt, copy manually",
  "error.gh-missing": "gh was not found. Install GitHub CLI first (https://cli.github.com).",
  "error.gh-unauthenticated": "gh is not signed in. Run gh auth login and try again.",
  "error.glab-missing": "glab was not found. Install GitLab CLI first (https://gitlab.com/gitlab-org/cli).",
  "error.glab-unauthenticated": "glab is not signed in or its token expired. Run glab auth login and try again.",
  "error.tea-missing": "tea was not found. Install Gitea CLI first (https://gitea.com/gitea/tea).",
  "error.tea-unauthenticated": "tea is not signed in to this instance or its token expired. Run tea login add and try again.",
  "error.markdown-read-failed": "Failed to read tickets under .scratch. Check file read permissions.",
  "error.ticket-not-found": "This ticket was not found; it may have been deleted.",
  "error.orca-missing": "Orca command line not found. Confirm the installation or set ORCA_CLI_COMMAND in the environment check.",
  "error.retryLater": "{reason} (retry in {seconds}s)",
  "error.unknownMethod": "Unknown method: {method}",
  "error.missingParams": "Missing parameters: {params}.",
  "error.badPatch": "Invalid patch: at least one known property is required.",
  "error.unexpected.envCheck": "An unexpected error occurred during the environment check.",
  "error.unexpected.readTickets": "An unexpected error occurred while reading tickets.",
  "error.unexpected.ticket": "An unexpected error occurred while handling the ticket.",
  "error.unexpected.worktree": "An unexpected error occurred while creating the worktree.",
  "error.unsupported": "The current backend ({backend}) does not support {action}.",
  "error.action.readDetail": "reading ticket details",
  "error.action.updateTicket": "editing ticket properties",
  "error.action.readOptions": "reading label and assignee suggestions",
  "error.action.deleteTicket": "deleting tickets",
  "error.action.createWorktree": "creating a worktree for a ticket",
  "error.deleteConfirm": "Deleting a ticket requires the confirmation word {word}.",
  "error.deleteDenied": "You do not have permission to delete this ticket ({backend}).",
  "error.deleteDenied.github": "You do not have permission to delete this ticket: a GitHub repository admin (ADMIN) is required.",
  "error.deleteDenied.gitlab": "You do not have permission to delete this ticket: a GitLab project Owner or instance admin is required.",
  "error.deleteDenied.gitea": "You do not have permission to delete this ticket: a Gitea repository admin is required.",
  "error.noTicketNumber": "The ticket has no number, so it cannot be located.",
  "error.notLocalRef": "Local ticket not found: the reference is not a ticket path under .scratch.",
  "error.refreshCooling": "Refresh is paused after repeated failures and will resume automatically. Showing the local cache.",
  "error.noFullSnapshot": "The full refresh did not return a complete snapshot.",
  "error.cacheCleared": "The cache was cleared while loading more. Reload the tickets.",
  "error.cacheConfirm": "Clearing the local snapshot cache requires the confirmation word.",
  "error.cacheDisabled": "The local snapshot cache is not enabled",
  "error.cacheInTemp": "System temporary directory",
  "error.avatarUrl": "The avatar address is not an absolute http(s) URL.",
  "error.avatarHttp": "Failed to load the avatar: HTTP {status}",
  "error.avatarNotImage": "The remote did not return an image.",
  "error.avatarTooLarge": "The avatar is too large or could not be read.",
  "error.avatarFailed": "Failed to load the avatar.",
  "error.linkParams": "The link address and how to open it are missing.",
  "error.linkDestination": "A link can only be opened with orca or external.",
  "error.linkHttpOnly": "Only http(s) links can be opened.",
  "error.linkHttpOrMailto": "Only http(s) or mailto links can be opened.",
  "error.linkTabResult": "Orca returned a malformed result for the new browser tab.",
  "error.linkOrcaFailed": "Failed to open the link in Orca: {detail}",
  "error.linkExternalFailed": "Failed to open the link in the external browser: {detail}",
  "error.workspaceUnknown": "Could not identify the current workspace.",
  "error.workspaceNotInOrca": "Orca has no such workspace: {path}",
  "error.workspaceAmbiguous": "Could not determine the current workspace. Click \u201CUse\u201D at the top of the panel to pick one, then retry.",
  "error.workspaceNone": "No workspace is available. Open a repository in Orca first, then retry.",
  "error.skillSourceMissing": "The skill source files were not found in the plugin directory",
  "error.skillWriteSymlink": "Refused to write a skill file through a symbolic link",
  "error.skillSkippedAfterFailure": "Not written because writing {file} failed",
  "error.skillDeleteSkippedAfterFailure": "Not deleted because deleting {file} failed",
  "error.worktreeNoUrl": "The ticket has no remote link, so it cannot be attached to a worktree ({backend}).",
  "error.worktreeLocalTicket": "Local tickets have no remote link, so they cannot be attached to a worktree.",
  "error.worktreeNoNumber": "The ticket has no number, so a branch name cannot be derived.",
  "error.worktreeNoRepo": "Could not identify the repository of the current workspace: Orca returned no repository id.",
  "error.worktreeBadResult": "Orca returned a malformed result for the new worktree.",
  "error.worktreeBadList": "Could not parse the worktree list from Orca.",
  "error.worktreeBadLink": "Failed to create the worktree: Orca does not support this ticket link, so no worktree was created. Use a ticket link Orca recognizes, or retry later.",
  "error.worktreeTimeout": "Creating the worktree timed out: {detail}",
  "error.worktreeFailed": "Failed to create the worktree: {detail}",
  "error.command.notFound": "Executable not found: {command}",
  "error.command.startFailed": "{command} failed to start",
  "error.command.timeout": "{command} timed out ({seconds}s)",
  "error.command.killed": "{command} was terminated by a signal",
  "error.command.exitCode": "{command} exited with code {code}",
  "error.gitMissing": "git was not found, so the repository cannot be identified.",
  "error.gitRemoteFailed": "Failed to read the git remotes.",
  "error.gitRemoteFailedWith": "Failed to read the git remotes: {detail}",
  "error.gitRemoteNoRepository": "Failed to read the git remotes, so the {backend} repository cannot be identified.",
  "error.originNotBackend": "The origin of the current repository is not a recognizable {backend} remote.",
  "error.remoteNoOwnerName": "Could not find owner/name in the {backend} remote address.",
  "error.repositoryNotVisible": "The repository was not found on GitHub, or this account cannot access it.",
  "error.readFailed": "Failed to read {backend} tickets.",
  "error.readFailedWith": "Failed to read {backend} tickets: {detail}",
  "error.giteaHttp": "{action} failed: Gitea returned HTTP {status}.",
  "error.gitea.readPermission": "Reading Gitea repository permissions",
  "error.gitea.deleteTicket": "Deleting the Gitea ticket",
  "error.gitea.readDetail": "Reading Gitea ticket details",
  "error.gitea.readComments": "Reading Gitea ticket comments",
  "error.gitea.readUser": "Reading the current Gitea user",
  "error.gitea.readLabels": "Reading Gitea labels",
  "error.gitea.readAssignees": "Reading assignable Gitea users",
  "error.gitea.readTickets": "Reading Gitea tickets",
  "error.gitea.readDependencies": "Reading Gitea ticket dependencies",
  "error.tooManyComments": "The Gitea ticket has more than {pages} pages of comments, so they cannot all be loaded.",
  "error.commentsNoCursor": "GitHub comment paging returned no cursor; reading stopped.",
  "error.commentsStuckCursor": "The GitHub comment paging cursor did not advance; reading stopped.",
  "error.badSince": "The start of the incremental window is not a valid timestamp.",
  "error.notJson": "{source} did not return valid JSON.",
  "error.fieldNotJson": "{source} returned invalid JSON for the {field}.",
  "error.badTickets": "Malformed ticket data: {reason}",
  "error.badDetail": "Malformed ticket details: {reason}",
  "error.badOptions": "Malformed suggestions: {reason}",
  "error.badPermission": "Malformed delete permission: {reason}",
  "error.reason.notObject": "{field} is not an object",
  "error.reason.notArray": "{field} is not an array",
  "error.reason.notText": "{field} is not a non-empty string",
  "error.reason.notBoolean": "{field} is not a boolean",
  "error.reason.notCount": "{field} is not a non-negative integer",
  "error.reason.notPositive": "{field} is not a positive integer",
  "error.reason.invalid": "{field} is invalid",
  "error.reason.missing": "{field} is missing {name}",
  "error.reason.notState": "{field} is neither {open} nor {closed}",
  "error.reason.blockedQuery": "the blocker count query failed: {detail}",
  "error.reason.hierarchyQuery": "the work item hierarchy query failed: {detail}",
  "error.reason.unknownGraphql": "unknown GraphQL error",
  "error.field.ticketAt": "ticket {n} in the list",
  "error.field.numberAt": "number of ticket {n} in the list",
  "error.field.ofTicket": "{field} of ticket #{n}",
  "error.field.title": "title",
  "error.field.state": "state",
  "error.field.number": "number",
  "error.field.createdAt": "creation time",
  "error.field.updatedAt": "update time",
  "error.field.closedAt": "close time",
  "error.field.tickets": "ticket list",
  "error.field.links": "ticket link list",
  "error.field.dependencies": "ticket dependency list",
  "error.field.detail": "ticket detail",
  "error.field.comments": "comment list",
  "error.field.labels": "label list",
  "error.field.assignees": "assignable user list",
  "error.field.repository": "repository",
  "error.field.repositoryPermission": "repository permission",
  "error.field.projectPermission": "project permission",
  "error.field.currentUser": "current user",
  "error.field.ghOutput": "gh output",
  "error.field.blockedCounts": "blocker count response",
  "error.field.blockedNode": "blocker count node",
  "error.field.blockedNumber": "ticket number in the blocker counts",
  "error.field.hierarchy": "work item hierarchy response",
  "error.viewEnvCheck": "View environment check",
  "error.noWorkspaceTickets": "This session has no workspace folder, so tickets cannot be read.",
  "error.staleData": "Data may be out of date",
  "error.bridgeUnavailable": "Orca plugin bridge unavailable",
  "error.badResponse": "The worker returned a malformed response.",
  "error.requestFailedUnknown": "Worker request failed: unknown error",
  "error.requestFailed": "Worker request failed: {message}{suffix}",
  "error.requestCodeSuffix": " ({code})",
  "workspace.pickerTitle": "Could not identify the current workspace; click \u201CUse\u201D to pick a repository folder:",
  "workspace.use": "Use",
  "workspace.useAria": "Use {label}",
  "help.back": "\u2190 Back",
  "help.title": "Workflow help",
  "help.intro": "Intake only files tickets. Work starts from a ticket and stops between commands, waiting for your next command.",
  "help.tabsAria": "Scenarios",
  "help.legend.plugin": "matt- plugin commands",
  "help.legend.matt": "matt skills",
  "help.legend.stop": "The agent stops and waits for your next command",
  // ── Manual skills ──────────────────────────────────────────────────────
  "manualSkill.title": "Manual skills (not auto-recommended)",
  "manualSkill.help.intro": 'The panel only recommends skills it can derive from labels or phases. The ones below depend on the question at hand; you decide when to reach for them. Pick one from the "Manual skills" menu in a row or in the ticket detail header: the gesture plus ticket reference (for wait-what, inside a short request to read the ticket) is copied to the clipboard for you to paste into whichever session you are using.',
  "manualSkill.research": "When the decision needs outside evidence (official docs, API behavior, a comparable implementation), research first and keep the cited findings as Markdown in the repo.",
  "manualSkill.codebaseDesign": "When module placement, interface shape or a seam has to be settled before implementing, design it with the deep-module vocabulary first.",
  "manualSkill.prototype": "When a state model, business logic or UI cannot be settled on paper, build a throwaway prototype for an answer you can run or see.",
  "manualSkill.waitWhat": "When a ticket is hard to understand (an AI-written one, say), have the agent read it and explain it in plainer words.",
  "manualSkill.waitWhat.request": "Read ticket {ref} and explain it",
  "manualSkill.copy": "Copy to clipboard: {prompt}",
  "manualSkill.copiedTitle": "Copied: {prompt}",
  "manualSkill.label": "Manual skills",
  "manualSkill.menuHint": "Pick by the question",
  "manualSkill.triggerHint": "Not auto-recommended; pick the skill gesture to copy",
  "flow.command.intakeBug.summary": "Write bug reports as raw tickets",
  "flow.command.intakeFeature.summary": "Write feature requests as raw tickets",
  "flow.command.triage.summary": "Classify raw tickets",
  "flow.command.toSpec.summary": "Write the spec",
  "flow.command.toTickets.summary": "Split into ready tickets",
  "flow.command.grillWithDocs.summary": "Interview the requirement",
  "flow.command.wayfinder.summary": "Draw the decision map",
  "flow.command.diagnosingBugs.summary": "Diagnose and fix bugs with an unclear cause",
  "flow.command.implement.summary": "Implement to spec",
  "flow.command.implementSpec.summary": "Implement a whole spec and its sub-issues",
  "flow.command.codeReview.summary": "Review the change on two axes",
  "flow.command.pr.summary": "Write the PR body",
  "flow.command.retro.summary": "Look back at the session and suggest better checks, standards and agent instructions",
  "flow.command.intakeBug.description": "Write bug reports as raw tickets; intake only.",
  "flow.command.intakeFeature.description": "Write feature requests as raw tickets; intake only.",
  "intake.bug.slot1": "Symptom:",
  "intake.bug.slot2": "Reproduction steps:",
  "intake.bug.slot3": "Expected behavior:",
  "intake.feature.slot1": "Feature (one line):",
  "flow.diagram.intake-triage.title": "Intake and triage",
  "flow.diagram.intake-triage.summary": "A raw report becomes a ticket, then triage classifies it.",
  "flow.diagram.feature-chain.title": "Feature chain",
  "flow.diagram.feature-chain.summary": "A feature enters intake, then goes through triage, interview or mapping as needed; then spec, split and implement. End with retro.",
  "flow.diagram.bug-chain.title": "Bug chain",
  "flow.diagram.bug-chain.summary": "Every bug goes through triage first; use diagnosing-bugs to diagnose and fix when the cause is not clear, or implement when it is clear. End with retro.",
  "flow.diagram.choose-interview.title": "Interview or map",
  "flow.diagram.choose-interview.summary": "When a requirement needs discussion, choose by whether it fits in one session.",
  "flow.node.defect": "Bug",
  "flow.node.feature": "Feature",
  "flow.node.triage": "Classify",
  "flow.node.feature-chain.intakeFeature": "One-line feature",
  "flow.node.feature-chain.triage": "Default",
  "flow.node.feature-chain.toSpec": "Already clear",
  "flow.node.feature-chain.grillWithDocs": "Still vague",
  "flow.node.feature-chain.wayfinder": "Too big for one session",
  "flow.node.feature-chain.toSpecAfter": "After the detour",
  "flow.node.feature-chain.implementSpec": "Spec with sub-issues",
  "flow.node.feature-chain.implement": "One ticket",
  "flow.node.bug-chain.intakeBug": "Three-line prompt",
  "flow.node.bug-chain.diagnose": "Cause not clear",
  "flow.node.bug-chain.implement": "Cause clear",
  "flow.node.choose-interview.state": "Requirement needs discussion",
  "flow.node.choose-interview.grill": "Fits in one session",
  "flow.node.choose-interview.wayfinder": "Too big for one session",
  "flow.diagram.after-implement.title": "After implementation",
  "flow.diagram.after-implement.summary": "implement and implement-spec already run code-review; run code-review alone only when you want a separate check, use pr if the PR body is not written yet, and merge to close the ticket. End with retro.",
  "flow.node.after-implement.done": "Implementation done",
  "flow.node.after-implement.reviewed": "Already reviewed",
  "flow.node.after-implement.reviewedBy": "implement, implement-spec",
  "flow.node.after-implement.codeReview": "Optional, run alone",
  "flow.node.after-implement.pr": "If the PR body is not written yet",
  "flow.node.after-implement.merged": "Merged, ticket closed",
  "flow.node.retro": "In the same session, before you clear it"
};
var MESSAGES = {
  "zh-CN": ZH_CN,
  en: EN
};

// src/protocol/message.ts
var PLACEHOLDER = /\{([A-Za-z0-9_.-]+)\}/g;
function formatMessage(template, params) {
  if (params === void 0) return template;
  return template.replace(PLACEHOLDER, (match, rawName) => {
    if (!Object.prototype.hasOwnProperty.call(params, rawName)) return match;
    const value = params[rawName];
    if (value === void 0) return match;
    if (typeof value === "number" && !Number.isFinite(value)) return match;
    return String(value);
  });
}
function renderText(text, messages) {
  if (typeof text === "string") return text;
  if (!("params" in text)) return messages[text.id];
  const values = text.params;
  const params = {};
  for (const [name, value] of Object.entries(values)) {
    params[name] = typeof value === "number" ? value : renderValue(value, messages);
  }
  return formatMessage(messages[text.id], params);
}
function renderValue(value, messages) {
  return isList(value) ? value.join(messages["common.listSeparator"]) : renderText(value, messages);
}
function isList(value) {
  return Array.isArray(value);
}

// src/core/tracker-error.ts
function diagnosticText(text) {
  return renderText(text, MESSAGES["zh-CN"]);
}
function errorBody(code, text) {
  return typeof text === "string" ? { code, message: text } : { code, message: diagnosticText(text), detail: text };
}
var TrackerError = class extends Error {
  code;
  /** 可翻译的失败原因；只有原文诊断时缺省。 */
  detail;
  /**
   * @param code - 客户端可据以给出操作提示的错误码。
   * @param message - 面向用户的失败原因。
   * @param options - 原始错误，保留调用链。
   */
  constructor(code, message, options) {
    super(diagnosticText(message), options);
    this.detail = typeof message === "string" ? void 0 : message;
    this.name = "TrackerError";
    this.code = code;
  }
};
var NETWORK_FAILURE = /dial tcp|no such host|i\/o timeout|timeout|network is unreachable|connection refused|connection reset|TLS handshake|proxyconnect|unexpected EOF/i;
var CommandError = class extends Error {
  kind;
  stderr;
  stdout;
  exitCode;
  /** 可翻译的失败原因；只有原文诊断时缺省。 */
  detail;
  /**
   * @param kind - 找不到可执行文件、超时或进程非零退出。
   * @param message - 诊断信息。
   * @param stderr - 进程的标准错误；`not-found` 时为空串。
   * @param exitCode - 退出码；被信号终止或未启动时为 null。
   * @param stdout - 进程的标准输出；带 `--json` 的 CLI 会把错误信封写在这里。
   */
  constructor(kind, message, stderr = "", exitCode = null, stdout = "") {
    super(diagnosticText(message));
    this.detail = typeof message === "string" ? void 0 : message;
    this.name = "CommandError";
    this.kind = kind;
    this.stderr = stderr;
    this.stdout = stdout;
    this.exitCode = exitCode;
  }
};
function isNetworkFailure(stderr) {
  return NETWORK_FAILURE.test(stderr);
}
function isCommandNotFound(error) {
  return error instanceof CommandError && error.kind === "not-found";
}
function commandFailureDetail(error) {
  const text = error.stderr.trim();
  if (text.length === 0) return error.detail ?? error.message;
  const firstLine = text.split("\n")[0] ?? text;
  return firstLine.length > 200 ? `${firstLine.slice(0, 200)}\u2026` : firstLine;
}

// src/adapters/fs/env-files.ts
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
function createNodeEnvFiles() {
  return {
    homeDirectory() {
      try {
        const home = homedir();
        return home.length > 0 ? home : void 0;
      } catch {
        return void 0;
      }
    },
    async isFile(path) {
      try {
        return (await stat(path)).isFile();
      } catch {
        return false;
      }
    }
  };
}

// src/adapters/fs/snapshot-store.ts
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import {
  access,
  appendFile,
  chmod,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat as stat2,
  writeFile
} from "node:fs/promises";
import { homedir as homedir2, tmpdir } from "node:os";
import { join } from "node:path";

// src/core/json.ts
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// src/core/worktree.ts
var WORKTREE_CREATE_TIMEOUT_MS = 12e4;
var WORKTREE_SLUG_LIMIT = 40;
function worktreeSlug(title) {
  const collapsed = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").slice(0, WORKTREE_SLUG_LIMIT);
  return collapsed.replace(/^-+|-+$/g, "");
}
function worktreeBranchName(number, title, category) {
  const kind = category === "bug" ? "bugfix" : "feat";
  const slug = worktreeSlug(title);
  return slug.length === 0 ? `${kind}/${String(number)}` : `${kind}/${String(number)}-${slug}`;
}
function worktreeDisplayName(title) {
  return title.replace(/\s+/g, " ").trim();
}
var PUBLIC_REFERENCE_HOSTS = {
  "github.com": "github",
  "gitlab.com": "gitlab",
  "codeberg.org": "gitea",
  "bitbucket.org": "bitbucket",
  "dev.azure.com": "azure-devops",
  "linear.app": "linear"
};
function isOrcaReferenceUrl(reference, kind) {
  if (kind === "markdown") return false;
  let url;
  try {
    url = new URL(reference.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:" || url.username.length > 0 || url.password.length > 0) {
    return false;
  }
  const host = stripWww(url.hostname);
  const pathname = url.pathname.replace(/\/+$/, "");
  return routeProvider(host, pathname) === kind;
}
function stripWww(host) {
  const bare = host.startsWith("www.") ? host.slice(4) : host;
  return PUBLIC_REFERENCE_HOSTS[bare] === void 0 ? host : bare;
}
function routeProvider(host, pathname) {
  const known = PUBLIC_REFERENCE_HOSTS[host];
  const gitlab = /^(\/.+)\/-\/(merge_requests|issues)\/(\d+)(?:\/.*)?$/.exec(pathname);
  if (gitlab !== null && host !== "github.com" && host !== "linear.app") {
    if (!isPositiveNumber(gitlab[3])) return null;
    return known === void 0 || known === "gitlab" ? "gitlab" : null;
  }
  const git = /^(\/[^/]+\/[^/]+)\/(pull|pulls|issues)\/(\d+)(?:\/.*)?$/.exec(pathname);
  if (git === null || host === "linear.app" || host === "gitlab.com") return null;
  if (!isPositiveNumber(git[3])) return null;
  const provider = host === "github.com" || git[2] === "pull" ? "github" : host === "codeberg.org" || git[2] === "pulls" ? "gitea" : null;
  if (provider === null) return null;
  if (git[2] === "pulls" && provider !== "gitea" || git[2] === "pull" && provider !== "github") {
    return null;
  }
  return known === void 0 || known === provider ? provider : null;
}
function isPositiveNumber(raw) {
  if (raw === void 0) return false;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0;
}
function worktreeComment(ticketRef, title, reference) {
  const comment = `${ticketRef} ${worktreeDisplayName(title)}`;
  const url = reference?.trim() ?? "";
  return url.length === 0 ? comment : `${comment}
${url}`;
}
function planWorktree(input) {
  const branch = worktreeBranchName(input.number, input.title, input.category);
  const attachable = isOrcaReferenceUrl(input.reference, input.kind);
  return {
    name: branch,
    branch,
    reference: attachable ? input.reference : null,
    comment: worktreeComment(
      `#${String(input.number)}`,
      input.title,
      attachable ? null : input.reference
    )
  };
}
function worktreeCreateArgs(plan) {
  return [
    "worktree",
    "create",
    "--name",
    plan.name,
    "--branch",
    plan.branch,
    ...plan.reference === null ? [] : ["--reference", plan.reference],
    "--comment",
    plan.comment,
    "--activate",
    "--json"
  ];
}
function worktreeCurrentArgs() {
  return ["worktree", "current", "--json"];
}
function worktreeListArgs(repoId) {
  return ["worktree", "list", "--repo", `id:${repoId}`, "--json"];
}
function normalizeBranch(branch) {
  return branch.startsWith("refs/heads/") ? branch.slice("refs/heads/".length) : branch;
}
function parseWorktreeListOutput(stdout) {
  const payload = parseJson(stdout);
  if (payload === void 0) return void 0;
  const result = resultOf(payload);
  const list = result["worktrees"];
  if (!Array.isArray(list)) return void 0;
  const records = [];
  for (const entry of list) {
    const record = readWorktree(entry);
    if (record !== void 0) records.push(record);
  }
  return records;
}
function parseWorktreeCurrentOutput(stdout) {
  const payload = parseJson(stdout);
  if (payload === void 0) return void 0;
  const record = readWorktree(resultOf(payload)["worktree"]);
  if (record === void 0 || record.repoId === null) return void 0;
  return {
    id: record.id,
    path: record.path,
    branch: record.branch,
    displayName: record.displayName,
    repoId: record.repoId
  };
}
function parseWorktreeCreateOutput(stdout) {
  const payload = parseJson(stdout);
  if (payload === void 0) return void 0;
  return readWorktree(resultOf(payload)["worktree"]);
}
function findWorktreeByBranch(records, branch) {
  const target = normalizeBranch(branch);
  return records.find((record) => normalizeBranch(record.branch) === target);
}
function resultOf(payload) {
  return isRecord(payload["result"]) ? payload["result"] : payload;
}
function parseJson(stdout) {
  try {
    const value = JSON.parse(stdout);
    return isRecord(value) ? value : void 0;
  } catch {
    return void 0;
  }
}
function readWorktree(value) {
  if (!isRecord(value)) return void 0;
  const id = value["id"];
  const path = value["path"];
  const branch = value["branch"];
  if (typeof id !== "string" || typeof path !== "string" || typeof branch !== "string") {
    return void 0;
  }
  const displayName = value["displayName"];
  const repoId = value["repoId"];
  return {
    id,
    path,
    branch,
    displayName: typeof displayName === "string" ? displayName : "",
    repoId: typeof repoId === "string" ? repoId : null
  };
}

// src/core/repository-scope.ts
var WORKTREE_PREFIX = "worktree ";
function parseWorktreeRoots(stdout) {
  const roots = [];
  for (const raw of stdout.split("\n")) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (!line.startsWith(WORKTREE_PREFIX)) continue;
    const root = line.slice(WORKTREE_PREFIX.length);
    if (root.length === 0 || roots.includes(root)) continue;
    roots.push(root);
  }
  return roots;
}
var BRANCH_PREFIX = "branch ";
function parseWorktreeBranches(stdout) {
  const branches = [];
  for (const raw of stdout.split("\n")) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (!line.startsWith(BRANCH_PREFIX)) continue;
    const branch = normalizeBranch(line.slice(BRANCH_PREFIX.length));
    if (branch.length === 0 || branches.includes(branch)) continue;
    branches.push(branch);
  }
  return branches;
}
async function pickExistingRoot(roots, exists) {
  for (const root of roots) {
    if (await exists(root)) return root;
  }
  return void 0;
}
function scopedKeysOf(scopeRoot, workspaceRoot) {
  return scopeRoot === workspaceRoot ? [scopeRoot] : [scopeRoot, workspaceRoot];
}
function storeKeyOf(kind, scopeRoot, workspaceRoot) {
  return kind === "markdown" ? workspaceRoot : scopeRoot;
}

// src/core/snapshot-store.ts
var SNAPSHOT_STORE_VERSION = 6;
var BACKENDS = ["github", "gitlab", "gitea", "markdown"];
var HIERARCHIES = ["native", "convention", "none"];
function serializeSnapshotStoreMeta(meta) {
  return JSON.stringify({
    version: meta.version,
    storeRevision: meta.storeRevision,
    scopeRoot: meta.scopeRoot,
    workspaceRoot: meta.workspaceRoot,
    backend: meta.backend,
    repository: meta.repository,
    repositoryKey: meta.repositoryKey,
    repositoryHost: meta.repositoryHost,
    fetchedAt: meta.fetchedAt,
    viewer: meta.viewer,
    total: meta.total,
    ...meta.nextCursor === void 0 ? {} : { nextCursor: meta.nextCursor },
    hierarchy: meta.hierarchy,
    revision: meta.revision,
    ticketRefs: meta.ticketRefs,
    tombstones: meta.tombstones,
    ...meta.metrics === void 0 ? {} : { metrics: meta.metrics }
  });
}
function parseSnapshotStoreMeta(raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return void 0;
  }
  return readMeta(payload);
}
function serializeSnapshotTicket(ticket) {
  return JSON.stringify(ticket);
}
function parseSnapshotTicket(raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return void 0;
  }
  return readTicket(payload);
}
function readMeta(value) {
  if (!isRecord(value)) return void 0;
  if (value.version !== SNAPSHOT_STORE_VERSION) return void 0;
  const storeRevision = readCount(value.storeRevision);
  const workspaceRoot = readString(value.workspaceRoot);
  const scopeRoot = readString(value.scopeRoot);
  const repository = readString(value.repository);
  const repositoryKey2 = readString(value.repositoryKey);
  const fetchedAt = readNumber(value.fetchedAt);
  const total = readNumber(value.total);
  if (storeRevision === void 0 || workspaceRoot === void 0 || scopeRoot === void 0 || repository === void 0 || repositoryKey2 === void 0 || fetchedAt === void 0 || total === void 0) {
    return void 0;
  }
  const backend = value.backend;
  if (typeof backend !== "string" || !BACKENDS.includes(backend)) return void 0;
  const repositoryHost = value.repositoryHost;
  if (repositoryHost !== null && typeof repositoryHost !== "string") return void 0;
  const viewer = value.viewer;
  if (viewer !== null && typeof viewer !== "string") return void 0;
  if (typeof viewer === "string" && viewer.length === 0) return void 0;
  const nextCursor = value.nextCursor;
  if (nextCursor !== void 0 && (typeof nextCursor !== "string" || nextCursor.length === 0)) {
    return void 0;
  }
  const hierarchy = value.hierarchy;
  if (typeof hierarchy !== "string" || !HIERARCHIES.includes(hierarchy)) {
    return void 0;
  }
  const revision = readSourceRevision(value.revision);
  if (revision === void 0) return void 0;
  const ticketRefs = readStringArray(value.ticketRefs);
  const tombstones = readStringArray(value.tombstones);
  if (ticketRefs === void 0 || tombstones === void 0) return void 0;
  const metrics = readMetrics(value.metrics);
  return {
    version: SNAPSHOT_STORE_VERSION,
    storeRevision,
    scopeRoot,
    workspaceRoot,
    backend,
    repository,
    repositoryKey: repositoryKey2,
    repositoryHost: repositoryHost ?? null,
    fetchedAt,
    viewer,
    total,
    ...nextCursor === void 0 ? {} : { nextCursor },
    hierarchy,
    revision,
    ticketRefs,
    tombstones,
    ...metrics === void 0 ? {} : { metrics }
  };
}
function readMetrics(value) {
  if (!isRecord(value)) return void 0;
  const counts = ["openBacklog", "readyCapacity", "blockedRatio", "needsTriage", "stalled"];
  for (const key of counts) {
    if (typeof value[key] !== "number") return void 0;
  }
  const metricKeys = [
    "staleCount",
    "staleRatio",
    "oldestUpdateDays",
    "longestBlockerChain",
    "openedLast30Days",
    "closedLast30Days",
    "netFlow"
  ];
  const metrics = {};
  for (const key of metricKeys) {
    const metric = readMetricValue(value[key]);
    if (metric === void 0) return void 0;
    metrics[key] = metric;
  }
  const coverage = value.coverage;
  if (!isRecord(coverage) || typeof coverage.truncated !== "boolean") return void 0;
  const pressure = readPressure(value.pressure);
  if (pressure === void 0) return void 0;
  const attention = readAttention(value.attention);
  if (attention === void 0) return void 0;
  return {
    openBacklog: value.openBacklog,
    readyCapacity: value.readyCapacity,
    blockedRatio: value.blockedRatio,
    needsTriage: value.needsTriage,
    stalled: value.stalled,
    staleCount: metrics.staleCount,
    staleRatio: metrics.staleRatio,
    oldestUpdateDays: metrics.oldestUpdateDays,
    longestBlockerChain: metrics.longestBlockerChain,
    openedLast30Days: metrics.openedLast30Days,
    closedLast30Days: metrics.closedLast30Days,
    netFlow: metrics.netFlow,
    coverage: { truncated: coverage.truncated },
    pressure,
    attention
  };
}
var GAPS = ["no-timestamps", "no-closed-time", "no-dependency-edges"];
function readMetricValue(value) {
  if (!isRecord(value)) return void 0;
  const metric = value.value;
  if (metric !== null && typeof metric !== "number") return void 0;
  const gap = value.gap;
  if (gap !== null && (typeof gap !== "string" || !GAPS.includes(gap))) {
    return void 0;
  }
  return { value: metric, gap };
}
var TIERS = ["light", "normal", "tight"];
var DIMENSIONS = ["scale", "blocking", "freshness"];
var PRESSURE_METRICS = [
  "backlog",
  "netFlow",
  "blockedRatio",
  "staleRatio",
  "stalled"
];
function readPressure(value) {
  if (!isRecord(value)) return void 0;
  const tier = readTier(value.tier);
  if (tier === void 0 || !Array.isArray(value.dimensions)) return void 0;
  const dimensions = [];
  for (const item of value.dimensions) {
    const dimension = readPressureDimension(item);
    if (dimension === void 0) return void 0;
    dimensions.push(dimension);
  }
  return { tier, dimensions };
}
function readTier(value) {
  if (typeof value !== "string" || !TIERS.includes(value)) return void 0;
  return value;
}
function readPressureDimension(value) {
  if (!isRecord(value)) return void 0;
  const dimension = value.dimension;
  if (typeof dimension !== "string" || !DIMENSIONS.includes(dimension)) {
    return void 0;
  }
  const tier = value.tier === null ? null : readTier(value.tier);
  if (tier === void 0) return void 0;
  if (!Array.isArray(value.signals) || !Array.isArray(value.triggers) || !Array.isArray(value.gaps)) {
    return void 0;
  }
  if (typeof value.provisional !== "boolean") return void 0;
  const signals = value.signals.map(readSignal);
  if (signals.some((signal) => signal === void 0)) return void 0;
  const triggers = value.triggers.map(readPressureMetric);
  if (triggers.some((trigger) => trigger === void 0)) return void 0;
  const gaps = value.gaps.map(readGap);
  if (gaps.some((gap) => gap === void 0)) return void 0;
  return {
    dimension,
    tier,
    signals,
    triggers,
    gaps,
    provisional: value.provisional
  };
}
function readSignal(value) {
  if (!isRecord(value) || typeof value.value !== "number") return void 0;
  const metric = readPressureMetric(value.metric);
  return metric === void 0 ? void 0 : { metric, value: value.value };
}
function readPressureMetric(value) {
  if (typeof value !== "string" || !PRESSURE_METRICS.includes(value)) {
    return void 0;
  }
  return value;
}
function readGap(value) {
  if (typeof value !== "string" || !GAPS.includes(value)) return void 0;
  return value;
}
var ATTENTION_REASONS = [
  "untriaged-bug",
  "stale",
  "most-blocking",
  "oldest-stalled"
];
function readAttention(value) {
  if (!Array.isArray(value)) return void 0;
  const items = [];
  for (const item of value) {
    if (!isRecord(item)) return void 0;
    const ref = readString(item.ref);
    const title = readString(item.title);
    const reason = item.reason;
    if (ref === void 0 || title === void 0 || typeof reason !== "string" || !ATTENTION_REASONS.includes(reason)) {
      return void 0;
    }
    const evidence = item.evidence;
    if (evidence !== null && typeof evidence !== "number") return void 0;
    items.push({ ref, title, reason, evidence });
  }
  return items;
}
function readSourceRevision(value) {
  if (value === null) return null;
  if (!isRecord(value)) return void 0;
  const id = readString(value.id);
  const total = readCount(value.total);
  if (id === void 0 || total === void 0) return void 0;
  return { id, total };
}
function readTicket(value) {
  if (!isRecord(value)) return void 0;
  const ref = readString(value.ref);
  const title = readString(value.title);
  const createdAt = readString(value.createdAt);
  const updatedAt = readString(value.updatedAt);
  const state = readState(value.state);
  const openBlockers = readNumber(value.openBlockers);
  if (ref === void 0 || title === void 0 || createdAt === void 0 || updatedAt === void 0 || state === void 0 || openBlockers === void 0) {
    return void 0;
  }
  const number = value.number;
  if (number !== null && (typeof number !== "number" || !Number.isInteger(number))) return void 0;
  const labels = readStringArray(value.labels);
  if (labels === void 0) return void 0;
  const author = readAuthor(value.author);
  if (author === void 0) return void 0;
  const assignees = readAuthorArray(value.assignees);
  if (assignees === void 0) return void 0;
  const closedAt = value.closedAt;
  if (closedAt !== void 0 && typeof closedAt !== "string") return void 0;
  const parent = value.parent;
  if (parent !== void 0 && (typeof parent !== "string" || parent.length === 0)) return void 0;
  const subIssueCount = typeof value.subIssueCount === "number" && Number.isInteger(value.subIssueCount) && value.subIssueCount >= 0 ? value.subIssueCount : void 0;
  const url = value.url;
  if (url !== void 0 && (typeof url !== "string" || url.length === 0)) return void 0;
  const excerpt = typeof value.excerpt === "string" && value.excerpt.length > 0 ? value.excerpt : void 0;
  const commentCount = typeof value.commentCount === "number" && Number.isInteger(value.commentCount) && value.commentCount >= 0 ? value.commentCount : void 0;
  const linkedPullRequests = readLinkedPullRequests(value.linkedPullRequests);
  const base = {
    ref,
    number: number ?? null,
    title,
    state,
    labels,
    author,
    assignees,
    createdAt,
    updatedAt,
    openBlockers,
    ...closedAt === void 0 ? {} : { closedAt },
    ...parent === void 0 ? {} : { parent },
    ...subIssueCount === void 0 ? {} : { subIssueCount },
    ...url === void 0 ? {} : { url },
    ...excerpt === void 0 ? {} : { excerpt },
    ...commentCount === void 0 ? {} : { commentCount },
    ...linkedPullRequests === void 0 ? {} : { linkedPullRequests }
  };
  const blockedBy = value.blockedBy;
  if (blockedBy === void 0) return base;
  const refs = readStringArray(blockedBy);
  if (refs === void 0) return void 0;
  return { ...base, blockedBy: refs };
}
function readLinkedPullRequests(value) {
  if (!Array.isArray(value)) return void 0;
  const pullRequests = [];
  for (const item of value) {
    if (!isRecord(item)) return void 0;
    const number = readCount(item.number);
    const url = readString(item.url);
    const state = item.state;
    if (number === void 0 || url === void 0 || state !== "open" && state !== "merged") {
      return void 0;
    }
    const draft = typeof item.draft === "boolean" ? { draft: item.draft } : {};
    pullRequests.push({ number, url, state, ...draft });
  }
  return pullRequests.length === 0 ? void 0 : pullRequests;
}
function readAuthor(value) {
  if (value === null || value === void 0) return null;
  if (!isRecord(value)) return void 0;
  const login = readString(value.login);
  if (login === void 0) return void 0;
  const displayName = value.displayName;
  if (displayName !== null && typeof displayName !== "string") return void 0;
  const avatarUrl = value.avatarUrl;
  if (avatarUrl !== null && avatarUrl !== void 0 && typeof avatarUrl !== "string") {
    return void 0;
  }
  return {
    login,
    displayName: displayName ?? null,
    avatarUrl: avatarUrl ?? null
  };
}
function readAuthorArray(value) {
  if (!Array.isArray(value)) return void 0;
  const authors = [];
  for (const item of value) {
    const author = readAuthor(item);
    if (author === null || author === void 0) return void 0;
    authors.push(author);
  }
  return authors;
}
function readState(value) {
  if (value === "open" || value === "closed") return value;
  return void 0;
}
function readString(value) {
  if (typeof value !== "string" || value.length === 0) return void 0;
  return value;
}
function readNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return void 0;
  return value;
}
function readCount(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return void 0;
  return value;
}
function readStringArray(value) {
  if (!Array.isArray(value)) return void 0;
  const items = [];
  for (const item of value) {
    if (typeof item !== "string") return void 0;
    items.push(item);
  }
  return items;
}

// src/adapters/fs/snapshot-store.ts
var SNAPSHOT_STORE_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
var SNAPSHOT_STORE_MAX_ENTRIES = 20;
var SNAPSHOT_STORE_CHANGE_LOG_LIMIT = 512;
var DIRECTORY_NAME = "orca-mattpocock-workflow-dev";
var META_FILE = "meta.json";
var TICKETS_DIRECTORY = "tickets";
var CHANGE_LOG_FILE = "changes.jsonl";
function createNodeSnapshotStore(deps = {}) {
  const home = resolveHome(deps);
  const fallbackRoot = join(resolveTmp(deps), `${DIRECTORY_NAME}-cache`);
  const preferredRoot = deps.root ?? (home === void 0 ? fallbackRoot : join(home, `.${DIRECTORY_NAME}`, "cache"));
  const preferredDisplay = deps.root ?? (home === void 0 ? { id: "error.cacheInTemp" } : `~/.${DIRECTORY_NAME}/cache`);
  let root = preferredRoot;
  let display = preferredDisplay;
  let checked = false;
  const resolveRoot = async () => {
    if (checked) return root;
    checked = true;
    if (await isWritable(preferredRoot)) {
      root = preferredRoot;
      display = preferredDisplay;
      return root;
    }
    root = fallbackRoot;
    display = { id: "error.cacheInTemp" };
    return root;
  };
  return {
    ...entryOperations(resolveRoot, deps.onCommitStage),
    ...ticketOperations(resolveRoot, deps.onCommitStage),
    revision: async (key) => (await readMetaAt(await resolveRoot(), key))?.storeRevision,
    changesSince: async (key, fromRevision) => readChangesSince(await resolveRoot(), key, fromRevision),
    location: () => display
  };
}
function entryOperations(resolveRoot, onCommitStage) {
  const list = async () => {
    const root = await resolveRoot();
    return (await scanEntryDirectories(root)).flatMap(
      (scanned) => scanned.entry === void 0 ? [] : [scanned.entry]
    );
  };
  return {
    read: async (key) => {
      const root = await resolveRoot();
      return readEntryAt(root, key);
    },
    async write(entry) {
      const root = await resolveRoot();
      const key = storeKeyOf(entry.backend, entry.scopeRoot, entry.workspaceRoot);
      const previous = await readEntryAt(root, key);
      const previousByRef = new Map(
        (previous?.tickets ?? []).map((ticket) => [ticket.ref, ticket])
      );
      const nextRefs = new Set(entry.tickets.map((ticket) => ticket.ref));
      const changed = entry.tickets.filter((ticket) => {
        const old = previousByRef.get(ticket.ref);
        return old === void 0 || serializeSnapshotTicket(old) !== serializeSnapshotTicket(ticket);
      });
      const removed = (previous?.tickets ?? []).flatMap(
        (ticket) => nextRefs.has(ticket.ref) ? [] : [ticket.ref]
      );
      return commitEntry(
        root,
        key,
        entry,
        {
          tickets: changed,
          removed,
          ...entry.metrics === void 0 ? {} : { metrics: entry.metrics }
        },
        onCommitStage
      );
    },
    async remove(key) {
      const root = await resolveRoot();
      await rm(directoryFor(root, key), { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
      await rm(legacyFileFor(root, key), { force: true });
    },
    list,
    async clear() {
      const root = await resolveRoot();
      let names;
      try {
        names = await readdir(root);
      } catch {
        return 0;
      }
      let removed = 0;
      for (const name of names) {
        if (!isEntryDirectory(name) && !isLegacyFile(name)) continue;
        await rm(join(root, name), { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
        removed += 1;
      }
      return removed;
    },
    async prune(now) {
      const root = await resolveRoot();
      const kept = [];
      let removed = 0;
      for (const scanned of await scanEntryDirectories(root)) {
        if (scanned.entry === void 0) {
          await rm(scanned.path, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
          removed += 1;
          continue;
        }
        const entry = scanned.entry;
        const key = storeKeyOf(entry.backend, entry.scopeRoot, entry.workspaceRoot);
        const gone = await isDirectoryGone(key);
        if (gone === true || gone === void 0 && now - entry.fetchedAt > SNAPSHOT_STORE_TTL_MS) {
          await rm(scanned.path, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
          removed += 1;
          continue;
        }
        kept.push(entry);
      }
      removed += await removeLegacyFiles(root);
      if (kept.length > SNAPSHOT_STORE_MAX_ENTRIES) {
        kept.sort((left, right) => left.fetchedAt - right.fetchedAt);
        for (const entry of kept.slice(0, kept.length - SNAPSHOT_STORE_MAX_ENTRIES)) {
          await rm(
            directoryFor(root, storeKeyOf(entry.backend, entry.scopeRoot, entry.workspaceRoot)),
            { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }
          );
          removed += 1;
        }
      }
      return removed;
    }
  };
}
function ticketOperations(resolveRoot, onCommitStage) {
  return {
    async patchTicket(key, ref, patch) {
      const root = await resolveRoot();
      const entry = await readEntryAt(root, key);
      if (entry === void 0) return false;
      const index = entry.tickets.findIndex((ticket) => ticket.ref === ref);
      if (index < 0) return false;
      const current = entry.tickets[index];
      if (current === void 0) return false;
      const updated = {
        ...current,
        ...patch.labels === void 0 ? {} : { labels: patch.labels },
        ...patch.state === void 0 ? {} : { state: patch.state }
      };
      const tickets = [...entry.tickets];
      tickets[index] = updated;
      await commitEntry(
        root,
        key,
        { ...entry, tickets },
        { tickets: [updated], removed: [] },
        onCommitStage
      );
      return true;
    },
    async removeTicket(key, ref) {
      const root = await resolveRoot();
      const entry = await readEntryAt(root, key);
      if (entry === void 0) return false;
      const tickets = entry.tickets.filter((ticket) => ticket.ref !== ref);
      if (tickets.length === entry.tickets.length) return false;
      await commitEntry(
        root,
        key,
        { ...entry, tickets },
        { tickets: [], removed: [ref] },
        onCommitStage
      );
      return true;
    }
  };
}
async function commitEntry(root, key, entry, change, onCommitStage) {
  const directory = directoryFor(root, key);
  const ticketsDirectory = join(directory, TICKETS_DIRECTORY);
  await mkdir(ticketsDirectory, { recursive: true, mode: 448 });
  const previousMeta = await readMetaAt(root, key);
  const previousRevision = previousMeta?.storeRevision ?? 0;
  const revision = previousRevision + 1;
  for (const ticket of change.tickets) {
    await writeFileAtomic(
      join(ticketsDirectory, `${hashOf(ticket.ref)}.json`),
      serializeSnapshotTicket(ticket)
    );
  }
  await onCommitStage?.("tickets");
  await appendChangeRecord(directory, previousRevision, {
    revision,
    upserts: change.tickets.map((ticket) => ticket.ref),
    removed: change.removed
  });
  await onCommitStage?.("log");
  const ticketRefs = entry.tickets.map((ticket) => ticket.ref);
  const currentRefs = new Set(ticketRefs);
  const tombstones = [
    .../* @__PURE__ */ new Set([
      ...(previousMeta?.tombstones ?? []).filter((ref) => !currentRefs.has(ref)),
      ...change.removed
    ])
  ];
  const meta = {
    version: entry.version,
    storeRevision: revision,
    scopeRoot: entry.scopeRoot,
    workspaceRoot: entry.workspaceRoot,
    backend: entry.backend,
    repository: entry.repository,
    repositoryKey: entry.repositoryKey,
    repositoryHost: entry.repositoryHost,
    fetchedAt: entry.fetchedAt,
    viewer: entry.viewer,
    total: entry.total,
    ...entry.nextCursor === void 0 ? {} : { nextCursor: entry.nextCursor },
    hierarchy: entry.hierarchy,
    revision: entry.revision,
    ticketRefs,
    tombstones,
    ...change.metrics === void 0 ? {} : { metrics: change.metrics }
  };
  await onCommitStage?.("meta");
  await writeFileAtomic(join(directory, META_FILE), serializeSnapshotStoreMeta(meta));
  await removeOrphanTicketFiles(ticketsDirectory, currentRefs);
  await pruneChangeLog(directory);
  return revision;
}
async function readEntryAt(root, key) {
  return readEntryFromDirectory(directoryFor(root, key));
}
async function readEntryFromDirectory(directory) {
  const meta = await readMetaFromDirectory(directory);
  if (meta === void 0) return void 0;
  const tickets = [];
  for (const ref of meta.ticketRefs) {
    try {
      const raw = await readFile(join(directory, TICKETS_DIRECTORY, `${hashOf(ref)}.json`), "utf8");
      const ticket = parseSnapshotTicket(raw);
      if (ticket === void 0 || ticket.ref !== ref) return void 0;
      tickets.push(ticket);
    } catch {
      return void 0;
    }
  }
  return {
    version: meta.version,
    scopeRoot: meta.scopeRoot,
    workspaceRoot: meta.workspaceRoot,
    backend: meta.backend,
    repository: meta.repository,
    repositoryKey: meta.repositoryKey,
    repositoryHost: meta.repositoryHost,
    fetchedAt: meta.fetchedAt,
    viewer: meta.viewer,
    loaded: tickets.length,
    total: meta.total,
    ...meta.nextCursor === void 0 ? {} : { nextCursor: meta.nextCursor },
    tickets,
    hierarchy: meta.hierarchy,
    revision: meta.revision,
    storeRevision: meta.storeRevision,
    ...meta.metrics === void 0 ? {} : { metrics: meta.metrics }
  };
}
async function readMetaAt(root, key) {
  return readMetaFromDirectory(directoryFor(root, key));
}
async function readMetaFromDirectory(directory) {
  try {
    return parseSnapshotStoreMeta(await readFile(join(directory, META_FILE), "utf8"));
  } catch {
    return void 0;
  }
}
async function readChangesSince(root, key, fromRevision) {
  if (!Number.isInteger(fromRevision) || fromRevision < 0) return void 0;
  const directory = directoryFor(root, key);
  const meta = await readMetaFromDirectory(directory);
  if (meta === void 0) return void 0;
  if (fromRevision > meta.storeRevision) return void 0;
  const log = await readChangeRecords(directory, false);
  if (log === void 0) return void 0;
  const committed = log.records.filter((record) => record.revision <= meta.storeRevision);
  if (fromRevision === meta.storeRevision) {
    return { fromRevision, revision: meta.storeRevision, tickets: [], removed: [] };
  }
  const oldest = committed[0]?.revision;
  if (oldest === void 0 || fromRevision < oldest - 1) return void 0;
  const final = /* @__PURE__ */ new Map();
  for (const record of committed) {
    if (record.revision <= fromRevision) continue;
    for (const ref of record.upserts) final.set(ref, "upsert");
    for (const ref of record.removed) final.set(ref, "removed");
  }
  if (final.size === 0) {
    return { fromRevision, revision: meta.storeRevision, tickets: [], removed: [] };
  }
  const changedRefs = new Set(
    [...final].flatMap(([ref, state]) => state === "upsert" ? [ref] : [])
  );
  const tickets = [];
  for (const ref of meta.ticketRefs) {
    if (!changedRefs.has(ref)) continue;
    const ticket = await readTicketFile(directory, ref);
    if (ticket === void 0) return void 0;
    tickets.push(ticket);
  }
  const removed = [...final].flatMap(([ref, state]) => state === "removed" ? [ref] : []);
  return { fromRevision, revision: meta.storeRevision, tickets, removed };
}
async function readTicketFile(directory, ref) {
  try {
    const raw = await readFile(join(directory, TICKETS_DIRECTORY, `${hashOf(ref)}.json`), "utf8");
    const ticket = parseSnapshotTicket(raw);
    return ticket?.ref === ref ? ticket : void 0;
  } catch {
    return void 0;
  }
}
async function appendChangeRecord(directory, committedRevision, record) {
  const path = join(directory, CHANGE_LOG_FILE);
  const existing = await readChangeRecords(directory, true);
  const committed = (existing?.records ?? []).filter((item) => item.revision <= committedRevision);
  if (existing === void 0 || !existing.clean || committed.length !== existing.records.length) {
    await writeFileAtomic(path, serializeChangeRecords(committed));
  }
  await appendFile(path, `${JSON.stringify(record)}
`, { mode: 384 });
  await chmod(path, 384);
}
async function readChangeRecords(directory, tolerant) {
  let raw;
  try {
    raw = await readFile(join(directory, CHANGE_LOG_FILE), "utf8");
  } catch {
    return { records: [], clean: true };
  }
  const records = [];
  let clean = true;
  for (const line of raw.split("\n")) {
    if (line.length === 0) continue;
    const record = parseChangeRecord(line);
    if (record === void 0) {
      if (!tolerant) return void 0;
      clean = false;
      continue;
    }
    records.push(record);
  }
  return { records, clean };
}
function parseChangeRecord(line) {
  let payload;
  try {
    payload = JSON.parse(line);
  } catch {
    return void 0;
  }
  if (typeof payload !== "object" || payload === null) return void 0;
  const value = payload;
  const revision = value.revision;
  if (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0) return void 0;
  const upserts = readStringList(value.upserts);
  const removed = readStringList(value.removed);
  if (upserts === void 0 || removed === void 0) return void 0;
  return { revision, upserts, removed };
}
function readStringList(value) {
  if (!Array.isArray(value)) return void 0;
  const items = [];
  for (const item of value) {
    if (typeof item !== "string") return void 0;
    items.push(item);
  }
  return items;
}
function serializeChangeRecords(records) {
  return records.map((record) => `${JSON.stringify(record)}
`).join("");
}
async function pruneChangeLog(directory) {
  const log = await readChangeRecords(directory, true);
  if (log === void 0 || log.records.length <= SNAPSHOT_STORE_CHANGE_LOG_LIMIT) return;
  await writeFileAtomic(
    join(directory, CHANGE_LOG_FILE),
    serializeChangeRecords(
      log.records.slice(log.records.length - SNAPSHOT_STORE_CHANGE_LOG_LIMIT)
    )
  );
}
async function removeOrphanTicketFiles(ticketsDirectory, refs) {
  let names;
  try {
    names = await readdir(ticketsDirectory);
  } catch {
    return;
  }
  const expected = new Set([...refs].map((ref) => `${hashOf(ref)}.json`));
  for (const name of names) {
    if (expected.has(name)) continue;
    await rm(join(ticketsDirectory, name), { force: true });
  }
}
function directoryFor(root, key) {
  return join(root, `${hashOf(key)}.dir`);
}
function legacyFileFor(root, key) {
  return join(root, `${hashOf(key)}.json`);
}
function isEntryDirectory(name) {
  return name.endsWith(".dir");
}
function isLegacyFile(name) {
  return name.endsWith(".json");
}
async function scanEntryDirectories(root) {
  let names;
  try {
    names = await readdir(root);
  } catch {
    return [];
  }
  const scanned = [];
  for (const name of names) {
    if (!isEntryDirectory(name)) continue;
    const path = join(root, name);
    scanned.push({ path, entry: await readEntryFromDirectory(path) });
  }
  return scanned;
}
async function removeLegacyFiles(root) {
  let names;
  try {
    names = await readdir(root);
  } catch {
    return 0;
  }
  let removed = 0;
  for (const name of names) {
    if (!isLegacyFile(name)) continue;
    await rm(join(root, name), { force: true });
    removed += 1;
  }
  return removed;
}
var temporaryCounter = 0;
async function writeFileAtomic(target, content) {
  temporaryCounter += 1;
  const temporary = `${target}.${String(process.pid)}.${String(temporaryCounter)}.tmp`;
  try {
    await writeFile(temporary, content, { mode: 384 });
    await rename(temporary, target);
    await chmod(target, 384);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => void 0);
    throw error;
  }
}
async function isDirectoryGone(key) {
  try {
    await stat2(key);
    return void 0;
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return true;
    return false;
  }
}
function hashOf(key) {
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}
async function isWritable(path) {
  try {
    await mkdir(path, { recursive: true, mode: 448 });
    await access(path, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
function resolveHome(deps) {
  if (deps.home !== void 0) return deps.home.length > 0 ? deps.home : void 0;
  try {
    const home = homedir2();
    return home.length > 0 ? home : void 0;
  } catch {
    return void 0;
  }
}
function resolveTmp(deps) {
  if (deps.tmp !== void 0 && deps.tmp.length > 0) return deps.tmp;
  try {
    return tmpdir();
  } catch {
    return ".";
  }
}

// src/core/remote.ts
var REMOTE_LINE = /^(\S+)\s+(\S+)\s+\((?:fetch|push)\)$/;
var SCP_LIKE = /^[^@\s/]+@([^:/\s]+):(.+)$/;
var SCHEME = /^(?:ssh|git|https?):\/\/(?:[^@/\s]+@)?([^:/\s]+)(?::\d+)?\/(.+)$/;
var HOST = /^[A-Za-z0-9.-]+$/;
var REPOSITORY_SEGMENT = /^[A-Za-z0-9_.-]+$/;
function parseRemotes(output) {
  const seen = /* @__PURE__ */ new Set();
  const remotes = [];
  for (const rawLine of output.split("\n")) {
    const match = REMOTE_LINE.exec(rawLine.trim());
    if (match === null) continue;
    const name = match[1];
    const url = match[2];
    if (name === void 0 || url === void 0) continue;
    const key = `${name}\0${url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    remotes.push({ name, url });
  }
  return remotes;
}
function pickRemote(remotes) {
  return remotes.find((remote) => remote.name === "origin") ?? remotes[0];
}
function parseRemoteUrl(url) {
  const cleaned = url.trim().replace(/\/+$/, "").replace(/\.git$/, "");
  const scp = SCP_LIKE.exec(cleaned);
  if (scp !== null) return buildAddress(scp[1], scp[2]);
  const scheme = SCHEME.exec(cleaned);
  if (scheme !== null) return buildAddress(scheme[1], scheme[2]);
  return void 0;
}
function pickRemoteAddress(remotes) {
  const remote = pickRemote(remotes);
  return remote === void 0 ? void 0 : parseRemoteUrl(remote.url);
}
function normalizeHost(host) {
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}
function repositorySlug(remote) {
  if (remote === void 0) return void 0;
  const segments = remote.path.split("/");
  if (segments.length !== 2) return void 0;
  const [owner, name] = segments;
  if (owner === void 0 || name === void 0) return void 0;
  if (!REPOSITORY_SEGMENT.test(owner) || !REPOSITORY_SEGMENT.test(name)) return void 0;
  return `${owner}/${name}`;
}
function buildAddress(host, path) {
  if (host === void 0 || path === void 0) return void 0;
  const normalizedHost = normalizeHost(host);
  if (normalizedHost.length === 0 || !HOST.test(normalizedHost)) return void 0;
  const segments = path.split("/");
  if (segments.length === 0) return void 0;
  for (const segment of segments) {
    if (segment.length === 0) return void 0;
  }
  return { host: normalizedHost, path: segments.join("/") };
}

// src/core/backend.ts
var LOGGED_IN = /^\s*[✓✔]\s+Logged in to\s+(\S+)/i;
var GITHUB_HOST = "github.com";
var GITLAB_HOST = "gitlab.com";
function parseLoggedInHosts(output) {
  const hosts = [];
  const seen = /* @__PURE__ */ new Set();
  for (const line of output.split("\n")) {
    const match = LOGGED_IN.exec(line);
    if (match === null) continue;
    const host = match[1];
    if (host === void 0) continue;
    const normalized = normalizeHost(host);
    if (normalized.length === 0 || seen.has(normalized)) continue;
    seen.add(normalized);
    hosts.push(normalized);
  }
  return hosts;
}
function parseTeaLoginHosts(output) {
  let payload;
  try {
    payload = JSON.parse(output);
  } catch {
    return [];
  }
  if (!Array.isArray(payload)) return [];
  const hosts = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of payload) {
    if (!isRecord(value)) continue;
    const host = loginHost(value);
    if (host === void 0 || seen.has(host)) continue;
    seen.add(host);
    hosts.push(host);
  }
  return hosts;
}
function loginHost(login) {
  const url = "url" in login ? login.url : void 0;
  if (typeof url === "string" && url.length > 0) {
    const host = hostnameOf(url);
    if (host !== void 0) return host;
  }
  const sshHost = "ssh_host" in login ? login.ssh_host : void 0;
  if (typeof sshHost === "string" && sshHost.length > 0) {
    const host = normalizeHost(sshHost);
    if (host.length > 0) return host;
  }
  return void 0;
}
function hostnameOf(url) {
  try {
    const host = normalizeHost(new URL(url).hostname);
    return host.length > 0 ? host : void 0;
  } catch {
    return void 0;
  }
}
function chooseBackend(address, glabHosts, teaHosts = []) {
  if (address === void 0) return { kind: "markdown", source: "no-remote" };
  const host = normalizeHost(address.host);
  if (host === GITHUB_HOST) return { kind: "github", source: "remote" };
  if (host === GITLAB_HOST) return { kind: "gitlab", source: "remote" };
  if (glabHosts.some((candidate) => normalizeHost(candidate) === host)) {
    return { kind: "gitlab", source: "glab-auth" };
  }
  if (teaHosts.some((candidate) => normalizeHost(candidate) === host)) {
    return { kind: "gitea", source: "tea-auth" };
  }
  return { kind: "markdown", source: "unsupported-remote" };
}

// src/adapters/github/accounts.ts
var ACCOUNT_LINE = /(Logged in|log in) to (\S+) account (\S+)/i;
var ACTIVE_LINE = /Active account:\s*true/i;
var ACCESS_DENIED = /HTTP 40[34]|could not resolve to a repository|repository not found|resource not accessible|SAML enforcement|OAuth App access restrictions/i;
var AUTH_REJECTED = /HTTP 401|bad credentials|requires authentication/i;
var RATE_LIMIT = /rate limit|HTTP 429|abuse detection/i;
function isRepositoryAccessFailure(stderr) {
  return !RATE_LIMIT.test(stderr) && !isNetworkFailure(stderr) && ACCESS_DENIED.test(stderr);
}
function parseGithubLogins(output) {
  const logins = [];
  let current;
  for (const line of output.split("\n")) {
    const match = ACCOUNT_LINE.exec(line);
    if (match !== null) {
      current = void 0;
      const [, verb, host, login] = match;
      if (host !== GITHUB_HOST || login === void 0) continue;
      current = { login, loggedIn: verb?.toLowerCase() === "logged in", active: false };
      logins.push(current);
    } else if (current !== void 0 && ACTIVE_LINE.test(line)) {
      current.active = true;
    }
  }
  return logins;
}
function createGithubAccounts(deps) {
  const states = /* @__PURE__ */ new Map();
  const stateOf = (repository) => {
    const key = repository.toLowerCase();
    let state = states.get(key);
    if (state === void 0) {
      state = { choice: void 0, tried: [], resolving: void 0 };
      states.set(key, state);
    }
    return state;
  };
  async function runAs(choice, args, options) {
    if (choice === void 0) return await deps.run("gh", args, options);
    try {
      return await deps.run("gh", args, { ...options, env: { ...options?.env, GH_TOKEN: choice.token } });
    } catch (error) {
      throw withoutToken(error, choice.token);
    }
  }
  async function sees(choice, repository, options) {
    try {
      await runAs(choice, ["api", `repos/${repository}`], options);
      return true;
    } catch (error) {
      if (isSwitchable(error, true)) return false;
      throw error;
    }
  }
  async function listLogins(options) {
    try {
      const output = await deps.run("gh", ["auth", "status", "--hostname", GITHUB_HOST], options);
      return parseGithubLogins(`${output.stdout}
${output.stderr}`);
    } catch (error) {
      return error instanceof CommandError ? parseGithubLogins(`${error.stdout}
${error.stderr}`) : [];
    }
  }
  async function tokenOf(login, options) {
    try {
      const output = await deps.run("gh", ["auth", "token", "--hostname", GITHUB_HOST, "--user", login], options);
      return output.stdout.trim() || void 0;
    } catch {
      return void 0;
    }
  }
  async function resolve2(state, repository, options) {
    if (await sees(void 0, repository, options)) {
      state.choice = void 0;
      state.tried = [];
      return;
    }
    const logins = await listLogins(options);
    const others = logins.filter((entry) => entry.loggedIn && !entry.active);
    const tried = [];
    for (const { login } of others) {
      const token = await tokenOf(login, options);
      if (token === void 0) continue;
      tried.push(login);
      if (await sees({ login, token }, repository, options)) {
        state.choice = { login, token };
        state.tried = [];
        return;
      }
    }
    state.choice = void 0;
    const active = logins.find((entry) => entry.active);
    const supported = others.length === 0 || tried.length > 0;
    state.tried = active !== void 0 && supported ? [active.login, ...tried] : [];
  }
  return {
    runnerFor(repository) {
      return async (command, args, options) => {
        if (command !== "gh" || deps.env["GH_TOKEN"] || deps.env["GITHUB_TOKEN"]) {
          return await deps.run(command, args, options);
        }
        const state = stateOf(repository);
        const used = state.choice;
        try {
          return await runAs(used, args, options);
        } catch (error) {
          if (!isSwitchable(error, used !== void 0)) throw error;
          if (state.choice === used) {
            state.resolving ??= resolve2(state, repository, options).finally(() => {
              state.resolving = void 0;
            });
            await state.resolving;
          }
          if (state.choice?.token === used?.token) throw error;
          return await runAs(state.choice, args, options);
        }
      };
    },
    forget(repository) {
      states.delete(repository.toLowerCase());
    },
    lookup(repository) {
      const state = states.get(repository.toLowerCase());
      return { account: state?.choice?.login, tried: state?.tried ?? [] };
    }
  };
}
function isSwitchable(error, includeRejectedLogin) {
  if (!(error instanceof CommandError) || error.kind !== "failed") return false;
  return isRepositoryAccessFailure(error.stderr) || includeRejectedLogin && AUTH_REJECTED.test(error.stderr);
}
function withoutToken(error, token) {
  if (!(error instanceof CommandError)) return error;
  if (!error.stderr.includes(token) && !error.stdout.includes(token)) return error;
  return new CommandError(
    error.kind,
    error.detail ?? error.message.replaceAll(token, "***"),
    error.stderr.replaceAll(token, "***"),
    error.exitCode,
    error.stdout.replaceAll(token, "***")
  );
}

// src/core/author.ts
function readLogin(value, field) {
  if (!isRecord(value)) return null;
  return readText(value[field]);
}
function readAuthor2(value, fields2, avatarBaseUrl2) {
  if (!isRecord(value)) return null;
  const login = readLogin(value, fields2.login);
  if (login === null) return null;
  return {
    login,
    displayName: readText(value[fields2.displayName]),
    avatarUrl: normalizeAvatarUrl(value[fields2.avatarUrl], avatarBaseUrl2)
  };
}
function readAuthors(value, fields2, avatarBaseUrl2) {
  if (!Array.isArray(value)) return [];
  const authors = [];
  for (const entry of value) {
    const author = readAuthor2(entry, fields2, avatarBaseUrl2);
    if (author !== null) authors.push(author);
  }
  return authors;
}
function normalizeAvatarUrl(value, baseUrl) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  let url;
  try {
    url = baseUrl === void 0 ? new URL(trimmed) : new URL(trimmed, baseUrl);
  } catch {
    return null;
  }
  return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
}
function readText(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length === 0 ? null : text;
}

// src/core/excerpt.ts
var EXCERPT_LIMIT = 240;
function plainExcerpt(text, limit = EXCERPT_LIMIT) {
  const max = Math.max(1, Math.trunc(limit));
  const cleaned = text.replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1").replace(/^\s{0,3}```.*$/gm, "").replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/^\s{0,3}>\s?/gm, "").replace(/^\s{0,3}(?:[-*+]|\d{1,9}[.)])\s+/gm, "").replace(/^\s*\[[ xX]\]\s*/gm, "").replace(/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/gm, "").replace(/`+/g, "").replace(/\s+/g, " ").trim();
  if (cleaned.length === 0) return void 0;
  const points = [...cleaned];
  if (points.length <= max) return cleaned;
  return `${points.slice(0, max - 1).join("")}\u2026`;
}

// src/core/malformed.ts
function named(name) {
  return { id: `error.field.${name}` };
}
function ticketField(number, field) {
  return { id: "error.field.ofTicket", params: { n: number, field } };
}
function problem(kind, field) {
  return { id: `error.reason.${kind}`, params: { field } };
}
function missing(field, name) {
  return { id: "error.reason.missing", params: { field, name } };
}

// src/core/ticket-detail.ts
function diffSets(current, target) {
  const currentSet = new Set(current);
  const targetSet = new Set(target);
  return {
    add: target.filter((value) => !currentSet.has(value)),
    remove: current.filter((value) => !targetSet.has(value))
  };
}
function resolveTargetSet(current, requested, self = null) {
  const target = requested === void 0 ? [...current] : [...requested];
  if (self !== null && !target.includes(self)) target.push(self);
  return target;
}
function planSetChange(current, requested, self = null) {
  return diffSets(current, resolveTargetSet(current, requested, self));
}
function isEmptyDiff(diff) {
  return diff.add.length === 0 && diff.remove.length === 0;
}
function normalizeLabelColor(value) {
  if (typeof value !== "string") return null;
  const hex = value.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(hex) ? `#${hex.toLowerCase()}` : null;
}
function dedupeBy(items, key) {
  const seen = /* @__PURE__ */ new Set();
  const unique = [];
  for (const item of items) {
    const value = key(item);
    if (seen.has(value)) continue;
    seen.add(value);
    unique.push(item);
  }
  return unique;
}
function readOptionalString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function readRequiredString(value, field) {
  if (typeof value !== "string" || value.length === 0) throw invalidDetail(problem("notText", field));
  return value;
}
function readNameList(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry === "string" && entry.length > 0) return [entry];
    if (isRecord(entry)) {
      const name = readOptionalString(entry.name);
      if (name !== null) return [name];
    }
    return [];
  });
}
function requireTicketNumber(reference) {
  if (reference.number === null) {
    throw new TrackerError("ticket-not-found", { id: "error.noTicketNumber" });
  }
  return reference.number;
}
function invalidDetail(reason) {
  return new TrackerError("fetch-failed", { id: "error.badDetail", params: { reason } });
}
function sortCommentsByTime(comments) {
  return [...comments].sort(
    (left, right) => (left.createdAt ?? "") < (right.createdAt ?? "") ? -1 : (left.createdAt ?? "") > (right.createdAt ?? "") ? 1 : 0
  );
}

// src/adapters/gitea/parse.ts
var GITEA_AUTHOR_FIELDS = {
  login: "login",
  displayName: "full_name",
  avatarUrl: "avatar_url"
};
var PART_OF_LINE = /^part of #(\d+)$/i;
var STATUS_LINE = /^HTTP\/\S+\s+(\d{3})/m;
var TOTAL_LINE = /^x-total-count:\s*(\d+)\s*$/im;
function parseApiResponse(stdout, stderr) {
  return { status: readStatus(stderr), total: readTotal(stderr), body: stdout };
}
function parseIssuesPage(body, avatarBaseUrl2) {
  const payload = parseJson2(body);
  if (!Array.isArray(payload)) throw invalid(problem("notArray", named("tickets")));
  const issues = [];
  for (const [index, value] of payload.entries()) {
    if (isRecord(value) && isRecord(value.pull_request)) continue;
    issues.push(parseIssue(value, index, avatarBaseUrl2));
  }
  return issues;
}
function parseDependencies(body) {
  const payload = parseJson2(body);
  if (!Array.isArray(payload)) throw invalid(problem("notArray", named("dependencies")));
  let open = 0;
  const refs = [];
  for (const dependency of payload) {
    if (!isRecord(dependency)) continue;
    const number = dependency.number;
    if (typeof number === "number" && Number.isInteger(number) && number > 0) refs.push(number);
    if (dependency.state === "closed") continue;
    open += 1;
  }
  return { received: payload.length, open, refs };
}
function readStatus(stderr) {
  const match = STATUS_LINE.exec(stderr);
  if (match === null) return 200;
  const status = Number.parseInt(match[1] ?? "", 10);
  return Number.isInteger(status) ? status : 200;
}
function readTotal(stderr) {
  const match = TOTAL_LINE.exec(stderr);
  if (match === null) return void 0;
  const total = Number.parseInt(match[1] ?? "", 10);
  return Number.isInteger(total) ? total : void 0;
}
function parseIssue(value, index, avatarBaseUrl2) {
  if (!isRecord(value)) throw invalid(problem("notObject", { id: "error.field.ticketAt", params: { n: index + 1 } }));
  const number = value.number;
  if (typeof number !== "number" || !Number.isInteger(number) || number <= 0) {
    throw invalid(problem("invalid", { id: "error.field.numberAt", params: { n: index + 1 } }));
  }
  const title = readString2(value.title, ticketField(number, named("title")));
  const state = readState2(value.state, number);
  const closedAt = readClosedAt(value.closed_at, number);
  const url = readOptionalString(value.html_url);
  const body = typeof value.body === "string" ? value.body : "";
  const parent = readParent(body, number);
  const excerpt = plainExcerpt(giteaExcerptBody(body));
  const commentCount = readNonNegativeCount(value.comments);
  return {
    ticket: {
      ref: `#${String(number)}`,
      number,
      title,
      state,
      labels: readLabels(value.labels),
      author: readAuthor2(value.user, GITEA_AUTHOR_FIELDS, avatarBaseUrl2),
      assignees: readAuthors(value.assignees, GITEA_AUTHOR_FIELDS, avatarBaseUrl2),
      createdAt: readString2(value.created_at, ticketField(number, named("createdAt"))),
      updatedAt: readString2(value.updated_at, ticketField(number, named("updatedAt"))),
      openBlockers: 0,
      blockedBy: [],
      ...closedAt === void 0 ? {} : { closedAt },
      ...url === null ? {} : { url },
      ...parent === void 0 ? {} : { parent },
      ...excerpt === void 0 ? {} : { excerpt },
      ...commentCount === void 0 ? {} : { commentCount }
    },
    body
  };
}
function readNonNegativeCount(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return void 0;
  return value;
}
function giteaExcerptBody(body) {
  return body.replace(/^\s*Part of #\d+\s*(?:\r?\n|$)/i, "").replace(/^\s*Blocked by:\s*[^\n]*(?:\r?\n|$)/i, "");
}
function readParent(body, number) {
  const first = body.split(/\r?\n/).find((line) => line.trim().length > 0);
  if (first === void 0) return void 0;
  const match = PART_OF_LINE.exec(first.trim());
  if (match === null) return void 0;
  const parent = Number(match[1]);
  if (!Number.isSafeInteger(parent) || parent <= 0 || parent === number) return void 0;
  return `#${String(parent)}`;
}
function readState2(value, number) {
  if (value === "open") return "open";
  if (value === "closed") return "closed";
  throw invalid(problem("invalid", ticketField(number, named("state"))));
}
function readLabels(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((label) => {
    if (typeof label === "string" && label.length > 0) return [label];
    if (isRecord(label) && typeof label.name === "string" && label.name.length > 0) {
      return [label.name];
    }
    return [];
  });
}
function readString2(value, field) {
  if (typeof value !== "string" || value.length === 0) {
    throw invalid(problem("notText", field));
  }
  return value;
}
function readClosedAt(value, number) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string" || value.length === 0) {
    throw invalid(problem("invalid", ticketField(number, named("closedAt"))));
  }
  return value;
}
function parseJson2(body) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.notJson", params: { source: "Gitea" } }, { cause: error });
  }
}
function parseCurrentLogin(body) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return null;
  }
  return readLogin(payload, "login");
}
function invalid(reason) {
  return new TrackerError("fetch-failed", { id: "error.badTickets", params: { reason } });
}

// src/adapters/gitea/env.ts
var NOT_FOUND = /HTTP 404|404 Not Found|Not Found|repository not found/i;
var FORBIDDEN = /HTTP 403|403 Forbidden|Forbidden|permission denied/i;
var TEA_MISSING = { id: "env.detail.commandMissing", params: { command: "tea" } };
var AUTH_FAILURE = /tea login add|not logged in|no token|token.*(?:expired|invalid)|authentication failed|bad credentials|HTTP 401|Unauthorized/i;
function createGiteaEnvProbe(deps) {
  return {
    kind: "gitea",
    async cli(workspaceRoot) {
      try {
        const output = await deps.run("tea", ["--version"], { cwd: workspaceRoot });
        return { status: "pass", detail: output.executable ?? "tea" };
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: TEA_MISSING, reason: "cli-missing" };
        }
        return { status: "pass", detail: "tea" };
      }
    },
    async auth(workspaceRoot, remote) {
      if (remote === void 0) {
        return { status: "fail", detail: { id: "env.detail.noRemote", params: { backend: "Gitea" } }, reason: "cli-unauthenticated" };
      }
      const host = normalizeHost(remote.host);
      let output;
      try {
        const result = await deps.run("tea", ["logins", "list", "--output", "json"], {
          cwd: workspaceRoot
        });
        output = result.stdout;
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: TEA_MISSING, reason: "cli-missing" };
        }
        return { status: "fail", detail: { id: "env.detail.notLoggedInHost", params: { host } }, reason: "cli-unauthenticated" };
      }
      if (!parseTeaLoginHosts(output).includes(host)) {
        return { status: "fail", detail: { id: "env.detail.notLoggedInHost", params: { host } }, reason: "cli-unauthenticated" };
      }
      return { status: "pass", detail: { id: "env.detail.loggedInHost", params: { host } } };
    },
    async repository(workspaceRoot, remote) {
      const repository = repositorySlug(remote);
      if (repository === void 0) {
        return {
          status: "fail",
          detail: { id: "env.detail.notGitea" },
          reason: "repository-forbidden"
        };
      }
      try {
        const output = await deps.run("tea", ["api", "--include", `/repos/${repository}`], {
          cwd: workspaceRoot
        });
        return repositoryResponse(parseApiResponse(output.stdout, output.stderr), repository);
      } catch (error) {
        return repositoryFailure(error);
      }
    }
  };
}
function repositoryResponse(response, repository) {
  if (response.status < 400) return { status: "pass", detail: { id: "env.detail.repositoryAccessible", params: { repository } } };
  if (response.status === 401) {
    return { status: "fail", detail: { id: "env.detail.tokenInvalid" }, reason: "cli-unauthenticated" };
  }
  if (response.status === 403) {
    return { status: "fail", detail: { id: "env.detail.repositoryDenied", params: { repository } }, reason: "repository-forbidden" };
  }
  if (response.status === 404) {
    return { status: "fail", detail: { id: "env.detail.repositoryMissing", params: { repository } }, reason: "repository-not-found" };
  }
  return {
    status: "fail",
    detail: { id: "env.detail.giteaHttp", params: { status: response.status } },
    reason: "repository-forbidden"
  };
}
function repositoryFailure(error) {
  if (isCommandNotFound(error)) {
    return { status: "fail", detail: TEA_MISSING, reason: "cli-missing" };
  }
  if (error instanceof CommandError) {
    if (isNetworkFailure(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.network" }, reason: "repository-network" };
    }
    if (AUTH_FAILURE.test(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.tokenInvalid" }, reason: "cli-unauthenticated" };
    }
    if (NOT_FOUND.test(error.stderr)) {
      return {
        status: "fail",
        detail: { id: "env.detail.repositoryNotFound" },
        reason: "repository-not-found"
      };
    }
    if (FORBIDDEN.test(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.forbidden" }, reason: "repository-forbidden" };
    }
  }
  return { status: "fail", detail: { id: "env.detail.forbiddenOrMissing" }, reason: "repository-forbidden" };
}

// src/adapters/github/env.ts
var AUTH_FAILURE2 = /gh auth login|not logged in|authentication failed|bad credentials|HTTP 401|requires authentication|token.*(?:expired|invalid)/i;
var NOT_FOUND2 = /HTTP 404|Not Found|could not resolve to a repository|repository not found/i;
function createGithubEnvProbe(deps) {
  let activeLogin;
  const remember = (output) => {
    activeLogin = parseGithubLogins(output).find((entry) => entry.active && entry.loggedIn)?.login;
  };
  return {
    kind: "github",
    async cli(workspaceRoot) {
      try {
        const output = await deps.run("gh", ["--version"], { cwd: workspaceRoot });
        return { status: "pass", detail: output.executable ?? "gh" };
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "gh" } }, reason: "cli-missing" };
        }
        return { status: "pass", detail: "gh" };
      }
    },
    async auth(workspaceRoot, remote) {
      const host = normalizeHost(remote?.host ?? GITHUB_HOST);
      try {
        const output = await deps.run("gh", ["auth", "status"], { cwd: workspaceRoot });
        remember(`${output.stdout}
${output.stderr}`);
        const hosts = parseLoggedInHosts(`${output.stdout}
${output.stderr}`);
        if (hosts.length === 0 || hosts.includes(host)) {
          return { status: "pass", detail: { id: "env.detail.loggedIn" } };
        }
        return { status: "fail", detail: { id: "env.detail.notLoggedInHost", params: { host } }, reason: "cli-unauthenticated" };
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "gh" } }, reason: "cli-missing" };
        }
        remember(error instanceof CommandError ? `${error.stdout}
${error.stderr}` : "");
        const hosts = error instanceof CommandError ? parseLoggedInHosts(error.stderr) : [];
        if (hosts.includes(host)) return { status: "pass", detail: { id: "env.detail.loggedIn" } };
        if (error instanceof CommandError && AUTH_FAILURE2.test(error.stderr)) {
          return { status: "fail", detail: { id: "env.detail.loginInvalid" }, reason: "cli-unauthenticated" };
        }
        return { status: "fail", detail: { id: "env.detail.loginUnknown" }, reason: "cli-unauthenticated" };
      }
    },
    async repository(workspaceRoot, remote) {
      const repository = repositorySlug(remote);
      if (repository === void 0) {
        return {
          status: "fail",
          detail: { id: "env.detail.notGithub" },
          reason: "repository-forbidden"
        };
      }
      deps.accounts?.forget(repository);
      const run = deps.accounts?.runnerFor(repository) ?? deps.run;
      try {
        await run("gh", ["api", `repos/${repository}`], { cwd: workspaceRoot });
        const account = deps.accounts?.lookup(repository).account ?? activeLogin;
        return {
          status: "pass",
          detail: account === void 0 ? { id: "env.detail.repositoryAccessible", params: { repository } } : { id: "env.detail.repositoryAccessibleAs", params: { repository, account } }
        };
      } catch (error) {
        const tried = deps.accounts?.lookup(repository).tried ?? [];
        if (tried.length > 0 && error instanceof CommandError && isRepositoryAccessFailure(error.stderr)) {
          return {
            status: "fail",
            detail: { id: "env.detail.repositoryNoAccount", params: { repository, accounts: tried.join(", ") } },
            reason: "repository-no-account"
          };
        }
        return repositoryFailure2(error);
      }
    }
  };
}
function repositoryFailure2(error) {
  if (isCommandNotFound(error)) {
    return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "gh" } }, reason: "cli-missing" };
  }
  if (error instanceof CommandError) {
    if (isNetworkFailure(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.network" }, reason: "repository-network" };
    }
    if (NOT_FOUND2.test(error.stderr)) {
      return {
        status: "fail",
        detail: { id: "env.detail.repositoryNotFound" },
        reason: "repository-not-found"
      };
    }
    if (AUTH_FAILURE2.test(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.tokenInvalid" }, reason: "cli-unauthenticated" };
    }
  }
  return { status: "fail", detail: { id: "env.detail.forbiddenOrMissing" }, reason: "repository-forbidden" };
}

// src/adapters/gitlab/parse.ts
var GITLAB_AUTHOR_FIELDS = {
  login: "username",
  displayName: "name",
  avatarUrl: "avatar_url"
};
function parseIssuesPage2(output) {
  const payload = parseJson3(output);
  if (!Array.isArray(payload)) throw invalid2(problem("notArray", named("tickets")));
  return payload.map((value, index) => parseIssue2(value, index));
}
function hasNativeBlockingLinks(output) {
  const payload = parseJson3(output);
  if (!Array.isArray(payload)) throw invalid2(problem("notArray", named("links")));
  return payload.some(
    (link) => isRecord(link) && typeof link.link_type === "string" && (link.link_type === "is_blocked_by" || link.link_type === "blocks")
  );
}
function parseNativeBlockers(output) {
  const payload = parseJson3(output);
  const links = Array.isArray(payload) ? payload : readLinksField(payload);
  if (links === void 0) throw invalid2(problem("notArray", named("links")));
  let open = 0;
  const refs = [];
  for (const link of links) {
    if (!isRecord(link)) continue;
    if (link.link_type !== "is_blocked_by") continue;
    const iid = link.iid;
    if (typeof iid === "number" && Number.isInteger(iid) && iid > 0) refs.push(iid);
    if (link.state === "closed") continue;
    open += 1;
  }
  return { open, refs };
}
function parseBlockedByCounts(output) {
  const payload = parseJson3(output);
  if (!isRecord(payload)) throw invalid2(problem("notObject", named("blockedCounts")));
  const errors = payload.errors;
  if (Array.isArray(errors) && errors.length > 0) {
    const first = errors[0];
    const message = isRecord(first) && typeof first.message === "string" ? first.message : { id: "error.reason.unknownGraphql" };
    throw invalid2({ id: "error.reason.blockedQuery", params: { detail: message } });
  }
  const data = payload.data;
  if (!isRecord(data)) throw invalid2(missing(named("blockedCounts"), "data"));
  const project = data.project;
  if (!isRecord(project)) throw invalid2(missing(named("blockedCounts"), "project"));
  const issues = project.issues;
  if (!isRecord(issues)) throw invalid2(missing(named("blockedCounts"), "project.issues"));
  const nodes = issues.nodes;
  if (!Array.isArray(nodes)) throw invalid2(problem("notArray", "project.issues.nodes"));
  const counts = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    if (!isRecord(node)) throw invalid2(problem("notObject", named("blockedNode")));
    const iid = readIid(node.iid);
    const count = node.blockedByCount;
    if (count === void 0 || count === null) continue;
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
      throw invalid2(problem("notCount", ticketField(iid, "blockedByCount")));
    }
    counts.set(iid, count);
  }
  return counts;
}
function parseWorkItemHierarchy(output) {
  const payload = parseJson3(output);
  if (!isRecord(payload)) throw invalid2(problem("notObject", named("hierarchy")));
  const errors = payload.errors;
  if (Array.isArray(errors) && errors.length > 0) {
    const first = errors[0];
    const message = isRecord(first) && typeof first.message === "string" ? first.message : { id: "error.reason.unknownGraphql" };
    throw invalid2({ id: "error.reason.hierarchyQuery", params: { detail: message } });
  }
  const data = payload.data;
  if (!isRecord(data)) throw invalid2(missing(named("hierarchy"), "data"));
  const project = data.project;
  if (!isRecord(project)) throw invalid2(missing(named("hierarchy"), "project"));
  const workItems = project.workItems;
  if (!isRecord(workItems)) throw invalid2(missing(named("hierarchy"), "project.workItems"));
  const nodes = workItems.nodes;
  if (!Array.isArray(nodes)) throw invalid2(problem("notArray", "project.workItems.nodes"));
  const parents = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    if (!isRecord(node)) continue;
    const iid = lenientIid(node.iid);
    if (iid === void 0) continue;
    const parent = readParentNode(node.widgets);
    if (parent === void 0) continue;
    const parentIid = lenientIid(parent.iid);
    if (parentIid === void 0) continue;
    const type = parent.workItemType;
    const typeName = isRecord(type) && typeof type.name === "string" ? type.name.toLowerCase() : "";
    if (typeName === "issue" || typeName === "task") {
      parents.set(iid, `#${String(parentIid)}`);
    } else if (typeName === "epic") {
      parents.set(iid, `&${String(parentIid)}`);
    }
  }
  return parents;
}
function readParentNode(value) {
  if (!Array.isArray(value)) return void 0;
  for (const widget of value) {
    if (!isRecord(widget) || !Object.hasOwn(widget, "parent")) continue;
    const parent = widget.parent;
    if (isRecord(parent)) return parent;
  }
  return void 0;
}
function lenientIid(value) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const iid = Number.parseInt(value, 10);
    if (Number.isInteger(iid) && iid > 0) return iid;
  }
  return void 0;
}
function encodeProjectPath(path) {
  return encodeURIComponent(path);
}
function parseIssue2(value, index) {
  if (!isRecord(value)) throw invalid2(problem("notObject", { id: "error.field.ticketAt", params: { n: index + 1 } }));
  const iid = value.iid;
  if (typeof iid !== "number" || !Number.isInteger(iid) || iid <= 0) {
    throw invalid2(problem("invalid", { id: "error.field.numberAt", params: { n: index + 1 } }));
  }
  const title = readString3(value.title, ticketField(iid, named("title")));
  const state = readState3(value.state, iid);
  const closedAt = readClosedAt2(value.closed_at, iid);
  const url = readOptionalString(value.web_url);
  const description = typeof value.description === "string" ? value.description : "";
  const excerpt = plainExcerpt(stripLeadingBlockedBy(description));
  const commentCount = readNonNegativeCount2(value.user_notes_count);
  return {
    ticket: {
      ref: `#${String(iid)}`,
      number: iid,
      title,
      state,
      labels: readLabels2(value.labels),
      author: readAuthor2(value.author, GITLAB_AUTHOR_FIELDS),
      assignees: readAuthors(value.assignees, GITLAB_AUTHOR_FIELDS),
      createdAt: readString3(value.created_at, ticketField(iid, named("createdAt"))),
      updatedAt: readString3(value.updated_at, ticketField(iid, named("updatedAt"))),
      openBlockers: 0,
      blockedBy: [],
      ...closedAt === void 0 ? {} : { closedAt },
      ...url === null ? {} : { url },
      ...excerpt === void 0 ? {} : { excerpt },
      ...commentCount === void 0 ? {} : { commentCount }
    },
    description,
    hasBlockingIssuesCount: Object.hasOwn(value, "blocking_issues_count")
  };
}
function readNonNegativeCount2(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return void 0;
  return value;
}
function stripLeadingBlockedBy(text) {
  return text.replace(/^\s*Blocked by:\s*[^\n]*(?:\r?\n|$)/i, "");
}
function readState3(value, iid) {
  if (value === "opened") return "open";
  if (value === "closed") return "closed";
  throw invalid2(problem("invalid", ticketField(iid, named("state"))));
}
function readLabels2(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((label) => {
    if (typeof label === "string" && label.length > 0) return [label];
    if (isRecord(label) && typeof label.name === "string" && label.name.length > 0) {
      return [label.name];
    }
    return [];
  });
}
function readIid(value) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const iid = Number.parseInt(value, 10);
    if (Number.isInteger(iid) && iid > 0) return iid;
  }
  throw invalid2(problem("invalid", named("blockedNumber")));
}
function readString3(value, field) {
  if (typeof value !== "string" || value.length === 0) {
    throw invalid2(problem("notText", field));
  }
  return value;
}
function readClosedAt2(value, iid) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string" || value.length === 0) {
    throw invalid2(problem("invalid", ticketField(iid, named("closedAt"))));
  }
  return value;
}
function parseJson3(output) {
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.notJson", params: { source: "GitLab" } }, { cause: error });
  }
}
function parseCurrentUsername(output) {
  let payload;
  try {
    payload = JSON.parse(output);
  } catch {
    return null;
  }
  return readLogin(payload, "username");
}
function readLinksField(payload) {
  if (!isRecord(payload)) return void 0;
  return Array.isArray(payload.links) ? payload.links : void 0;
}
function invalid2(reason) {
  return new TrackerError("fetch-failed", { id: "error.badTickets", params: { reason } });
}

// src/adapters/gitlab/env.ts
var AUTH_FAILURE3 = /glab auth login|not logged in|no token|token.*(?:expired|invalid)|HTTP 401/i;
var NOT_FOUND3 = /HTTP 404|404 Not Found|Project Not Found|project not found/i;
function createGitlabEnvProbe(deps) {
  return {
    kind: "gitlab",
    async cli(workspaceRoot) {
      try {
        const output = await deps.run("glab", ["--version"], { cwd: workspaceRoot });
        return { status: "pass", detail: output.executable ?? "glab" };
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "glab" } }, reason: "cli-missing" };
        }
        return { status: "pass", detail: "glab" };
      }
    },
    async auth(workspaceRoot, remote) {
      if (remote === void 0) {
        return { status: "fail", detail: { id: "env.detail.noRemote", params: { backend: "GitLab" } }, reason: "cli-unauthenticated" };
      }
      const host = normalizeHost(remote.host);
      let output;
      try {
        const result = await deps.run("glab", ["auth", "status"], { cwd: workspaceRoot });
        output = `${result.stdout}
${result.stderr}`;
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "glab" } }, reason: "cli-missing" };
        }
        output = error instanceof CommandError ? error.stderr : "";
      }
      const hosts = parseLoggedInHosts(output);
      if (!hosts.includes(host)) {
        return { status: "fail", detail: { id: "env.detail.notLoggedInHost", params: { host } }, reason: "cli-unauthenticated" };
      }
      return { status: "pass", detail: { id: "env.detail.loggedInHost", params: { host } } };
    },
    async repository(workspaceRoot, remote) {
      if (remote === void 0) {
        return {
          status: "fail",
          detail: { id: "env.detail.notGitlab" },
          reason: "repository-forbidden"
        };
      }
      try {
        const endpoint2 = `projects/${encodeProjectPath(remote.path)}`;
        await deps.run("glab", ["api", endpoint2], { cwd: workspaceRoot });
        return { status: "pass", detail: { id: "env.detail.repositoryAccessible", params: { repository: remote.path } } };
      } catch (error) {
        return repositoryFailure3(error);
      }
    }
  };
}
function repositoryFailure3(error) {
  if (isCommandNotFound(error)) {
    return { status: "fail", detail: { id: "env.detail.commandMissing", params: { command: "glab" } }, reason: "cli-missing" };
  }
  if (error instanceof CommandError) {
    if (isNetworkFailure(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.network" }, reason: "repository-network" };
    }
    if (NOT_FOUND3.test(error.stderr)) {
      return {
        status: "fail",
        detail: { id: "env.detail.projectNotFound" },
        reason: "repository-not-found"
      };
    }
    if (AUTH_FAILURE3.test(error.stderr)) {
      return { status: "fail", detail: { id: "env.detail.tokenInvalid" }, reason: "cli-unauthenticated" };
    }
  }
  return { status: "fail", detail: { id: "env.detail.forbiddenOrMissing" }, reason: "repository-forbidden" };
}

// src/core/markdown.ts
var HEADING = /^#\s+(.+?)\s*$/;
var COMMENTS_HEADING = /^##\s+Comments\b/i;
var STATUS = /^\s*Status:\s*(.+?)\s*$/i;
var BLOCKED_BY = /^\s*Blocked by:\s*(.*?)\s*$/i;
var PARENT = /^\s*Parent:\s*(.*?)\s*$/i;
var FILE_NUMBER = /^(\d+)(?:-|\.md$)/;
var REFERENCE = /\d+/g;
function parseMarkdownTickets(files) {
  const byFeature = /* @__PURE__ */ new Map();
  for (const file of files) {
    const number = fileNumber(file.name);
    if (number === void 0) continue;
    const numbers = byFeature.get(file.feature) ?? /* @__PURE__ */ new Map();
    numbers.set(number, file);
    byFeature.set(file.feature, numbers);
  }
  return files.map((file) => {
    const siblings = byFeature.get(file.feature);
    const blockers = blockersOf(file, siblings);
    const parent = parentOf(file, siblings);
    const detail = parseMarkdownDetail(file.content, titleOf(file));
    const excerpt = plainExcerpt(excerptBody(detail.body));
    return {
      ref: file.path,
      number: null,
      title: titleOf(file),
      state: markdownState(file.content),
      labels: markdownLabels(file.content),
      author: null,
      assignees: [],
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
      openBlockers: blockers.openBlockers,
      blockedBy: blockers.blockedBy,
      commentCount: detail.comments.length,
      ...parent === void 0 ? {} : { parent },
      ...excerpt === void 0 ? {} : { excerpt }
    };
  });
}
function workspaceName(workspaceRoot) {
  const trimmed = workspaceRoot.replace(/[\\/]+$/, "");
  if (trimmed.length === 0) return workspaceRoot;
  const separator = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (separator === -1) return trimmed;
  return trimmed.slice(separator + 1);
}
function titleFromFileName(name) {
  const withoutExtension = name.replace(/\.md$/i, "");
  const withoutNumber = withoutExtension.replace(/^\d+-/, "");
  return withoutNumber.length > 0 ? withoutNumber : withoutExtension;
}
function markdownLabels(content) {
  const status = parseTicketStatus(content);
  return status === void 0 ? [] : [status];
}
function markdownState(content) {
  return parseTicketStatus(content) === "resolved" ? "closed" : "open";
}
function titleOf(file) {
  const heading = firstHeading(file.content);
  return heading ?? titleFromFileName(file.name);
}
function firstHeading(content) {
  for (const line of content.split("\n")) {
    const match = HEADING.exec(line.trimEnd());
    if (match !== null) return match[1];
  }
  return void 0;
}
function parseTicketStatus(content) {
  for (const line of preambleOf(content).split("\n")) {
    const match = STATUS.exec(line);
    if (match === null) continue;
    const value = match[1]?.trim().split(/\s+/)[0]?.toLowerCase();
    if (value !== void 0 && value.length > 0) return value;
  }
  return void 0;
}
function blockersOf(file, siblings) {
  const empty = { openBlockers: 0, blockedBy: [] };
  if (siblings === void 0) return empty;
  const line = blockedByLine(file.content);
  if (line === void 0) return empty;
  let openBlockers = 0;
  const blockedBy = [];
  const seen = /* @__PURE__ */ new Set();
  for (const reference of referencedNumbers(line)) {
    if (seen.has(reference)) continue;
    seen.add(reference);
    const blocker = siblings.get(reference);
    if (blocker === void 0 || parseTicketStatus(blocker.content) !== "resolved")
      openBlockers += 1;
    if (blocker !== void 0) blockedBy.push(blocker.path);
  }
  return { openBlockers, blockedBy };
}
function blockedByLine(content) {
  for (const line of preambleOf(content).split("\n")) {
    const match = BLOCKED_BY.exec(line);
    if (match !== null) return match[1] ?? "";
  }
  return void 0;
}
function parentOf(file, siblings) {
  if (siblings === void 0) return void 0;
  const line = parentLine(file.content);
  if (line === void 0) return void 0;
  const [reference] = referencedNumbers(line);
  if (reference === void 0 || reference === fileNumber(file.name)) return void 0;
  return siblings.get(reference)?.path;
}
function parentLine(content) {
  for (const line of preambleOf(content).split("\n")) {
    const match = PARENT.exec(line);
    if (match !== null) return match[1] ?? "";
  }
  return void 0;
}
function preambleOf(content) {
  const heading = /^##\s+Comments\b/im.exec(content);
  return heading === null ? content : content.slice(0, heading.index);
}
function excerptBody(body) {
  const lines = body.split("\n");
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (line.trim().length === 0 || STATUS.test(line) || BLOCKED_BY.test(line) || PARENT.test(line)) {
      index += 1;
      continue;
    }
    break;
  }
  return lines.slice(index).join("\n");
}
function referencedNumbers(line) {
  const numbers = [];
  for (const match of line.matchAll(REFERENCE)) {
    const value = Number.parseInt(match[0], 10);
    if (Number.isInteger(value)) numbers.push(value);
  }
  return numbers;
}
function fileNumber(name) {
  const match = FILE_NUMBER.exec(name);
  if (match === null) return void 0;
  const value = Number.parseInt(match[1] ?? "", 10);
  return Number.isInteger(value) ? value : void 0;
}
function parseMarkdownDetail(content, fallbackTitle) {
  const lines = content.split("\n");
  const headingIndex = lines.findIndex((line) => HEADING.test(line.trimEnd()));
  const commentsIndex = lines.findIndex((line) => COMMENTS_HEADING.test(line.trimEnd()));
  const heading = headingIndex === -1 ? void 0 : HEADING.exec(lines[headingIndex]?.trimEnd() ?? "");
  const bodyStart = headingIndex === -1 ? 0 : headingIndex + 1;
  const bodyEnd = commentsIndex === -1 ? lines.length : commentsIndex;
  return {
    title: heading?.[1] ?? fallbackTitle,
    body: lines.slice(bodyStart, bodyEnd).join("\n").trim(),
    comments: commentsIndex === -1 ? [] : lines.slice(commentsIndex + 1).join("\n").split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter((paragraph) => paragraph.length > 0)
  };
}

// src/adapters/markdown/files.ts
import { readFile as readFile2, readdir as readdir2, stat as stat3 } from "node:fs/promises";
function joinPath(base, ...segments) {
  return [base.replace(/[\\/]+$/, ""), ...segments].join("/");
}
function createNodeWorkspaceFiles() {
  return {
    async listDirectory(path) {
      try {
        const entries = await readdir2(path, { withFileTypes: true });
        return entries.map((entry) => ({
          name: entry.name,
          kind: entry.isDirectory() ? "directory" : "file"
        }));
      } catch (error) {
        if (isMissingFile(error)) return void 0;
        throw error;
      }
    },
    async readTextFile(path) {
      return readFile2(path, "utf8");
    },
    async statFile(path) {
      const info = await stat3(path);
      return {
        // 部分文件系统拿不到 birthtime，退回 mtime 比显示 1970 年更诚实。
        createdAt: info.birthtimeMs > 0 ? info.birthtimeMs : info.mtimeMs,
        updatedAt: info.mtimeMs
      };
    }
  };
}
async function readLocalTicketFiles(files, workspaceRoot) {
  const scratch = joinPath(workspaceRoot, ".scratch");
  const features = await files.listDirectory(scratch);
  if (features === void 0) return void 0;
  const tickets = [];
  for (const feature of sortEntries(features)) {
    if (feature.kind !== "directory") continue;
    const issuesDirectory = joinPath(scratch, feature.name, "issues");
    const entries = await files.listDirectory(issuesDirectory);
    if (entries === void 0) continue;
    for (const entry of sortEntries(entries)) {
      if (entry.kind !== "file" || !entry.name.endsWith(".md")) continue;
      const path = joinPath(issuesDirectory, entry.name);
      const [content, timestamps] = await Promise.all([
        files.readTextFile(path),
        files.statFile(path)
      ]);
      tickets.push({
        path: `.scratch/${feature.name}/issues/${entry.name}`,
        feature: feature.name,
        name: entry.name,
        content,
        createdAt: new Date(timestamps.createdAt).toISOString(),
        updatedAt: new Date(timestamps.updatedAt).toISOString()
      });
    }
  }
  return tickets;
}
function sortEntries(entries) {
  return [...entries].sort(
    (left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  );
}
async function readChangedTicketFiles(files, workspaceRoot, since) {
  const scratch = joinPath(workspaceRoot, ".scratch");
  const features = await files.listDirectory(scratch);
  if (features === void 0) return void 0;
  const changed = [];
  const context = [];
  for (const feature of sortEntries(features)) {
    if (feature.kind !== "directory") continue;
    const issuesDirectory = joinPath(scratch, feature.name, "issues");
    const entries = await files.listDirectory(issuesDirectory);
    if (entries === void 0) continue;
    const candidates = sortEntries(entries).filter(
      (entry) => entry.kind === "file" && entry.name.endsWith(".md")
    );
    if (candidates.length === 0) continue;
    const moved = [];
    const untouched = [];
    for (const entry of candidates) {
      const path = joinPath(issuesDirectory, entry.name);
      const timestamps = await files.statFile(path);
      if (timestamps.updatedAt > since) {
        moved.push(await readTicketFile2(files, feature.name, entry.name, path, timestamps));
      } else {
        untouched.push({ entry, timestamps });
      }
    }
    if (moved.length === 0) continue;
    changed.push(...moved);
    for (const sibling of referencedSiblings(moved, untouched, feature.name)) {
      const path = joinPath(issuesDirectory, sibling.entry.name);
      context.push(
        await readTicketFile2(files, feature.name, sibling.entry.name, path, sibling.timestamps)
      );
    }
  }
  return { changed, context };
}
function referencedSiblings(moved, untouched, feature) {
  const movedPaths = new Set(moved.map((file) => file.path));
  const placeholders = untouched.map(({ entry }) => ({
    path: `.scratch/${feature}/issues/${entry.name}`,
    feature,
    name: entry.name,
    content: "",
    createdAt: "",
    updatedAt: ""
  }));
  const probe = parseMarkdownTickets([...moved, ...placeholders]);
  const referenced = /* @__PURE__ */ new Set();
  for (const ticket of probe) {
    if (!movedPaths.has(ticket.ref)) continue;
    for (const ref of ticket.blockedBy ?? []) referenced.add(ref);
    if (ticket.parent !== void 0) referenced.add(ticket.parent);
  }
  return untouched.filter(({ entry }) => referenced.has(`.scratch/${feature}/issues/${entry.name}`));
}
async function readTicketFile2(files, feature, name, path, timestamps) {
  const content = await files.readTextFile(path);
  return {
    path: `.scratch/${feature}/issues/${name}`,
    feature,
    name,
    content,
    createdAt: new Date(timestamps.createdAt).toISOString(),
    updatedAt: new Date(timestamps.updatedAt).toISOString()
  };
}
function isMissingFile(error) {
  return typeof error === "object" && error !== null && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR");
}

// src/adapters/markdown/env.ts
function createLocalIssuesProbe(deps) {
  return async (workspaceRoot) => {
    const tickets = await readLocalTicketFiles(deps.files, workspaceRoot);
    if (tickets === void 0) return { status: "no-scratch" };
    if (tickets.length === 0) return { status: "no-files" };
    const unparsable = tickets.filter((ticket) => parseTicketStatus(ticket.content) === void 0).map((ticket) => ticket.path);
    if (unparsable.length > 0) return { status: "unparsable", files: unparsable };
    return { status: "found", files: tickets.map((ticket) => ticket.path) };
  };
}

// src/protocol/env-check.ts
var MATT_PLUGIN = "mattpocock-skills";
var PANEL_SKILLS = {
  setup: "setup-matt-pocock-skills",
  grillWithDocs: "grill-with-docs",
  toSpec: "to-spec",
  toTickets: "to-tickets",
  triage: "triage",
  diagnosingBugs: "diagnosing-bugs",
  wayfinder: "wayfinder",
  implement: "implement",
  implementSpec: "implement-spec",
  codeReview: "code-review",
  pr: "pr",
  retro: "retro",
  research: "research",
  codebaseDesign: "codebase-design",
  prototype: "prototype",
  waitWhat: "wait-what"
};
var REQUIRED_SKILLS = [
  PANEL_SKILLS.setup,
  PANEL_SKILLS.grillWithDocs,
  PANEL_SKILLS.toSpec,
  PANEL_SKILLS.toTickets,
  PANEL_SKILLS.triage,
  PANEL_SKILLS.wayfinder,
  PANEL_SKILLS.diagnosingBugs,
  PANEL_SKILLS.implement,
  PANEL_SKILLS.implementSpec,
  PANEL_SKILLS.codeReview,
  PANEL_SKILLS.research,
  PANEL_SKILLS.codebaseDesign,
  PANEL_SKILLS.prototype,
  PANEL_SKILLS.waitWhat
];
var SKILL_ACTION_SKILLS = {
  implement: PANEL_SKILLS.implement,
  "implement-spec": PANEL_SKILLS.implementSpec,
  diagnose: PANEL_SKILLS.diagnosingBugs,
  triage: PANEL_SKILLS.triage,
  wayfinder: PANEL_SKILLS.wayfinder
};

// src/protocol/labels.ts
var TRACKER_LABELS = {
  /** 规格完整、可以直接交给 agent 的票。 */
  readyForAgent: "ready-for-agent",
  /** 还没定性，需要维护者先评估。 */
  needsTriage: "needs-triage",
  /** 还在等报告人补信息。 */
  needsInfo: "needs-info",
  /** 需要人工实现，不交给 agent。 */
  readyForHuman: "ready-for-human",
  /** 已经决定不做。 */
  wontfix: "wontfix",
  /** 缺陷分类。 */
  bug: "bug",
  /** 需求分类。 */
  enhancement: "enhancement"
};
var WAYFINDER_LABEL_PREFIX = "wayfinder:";
var TRIAGE_LABELS = [
  TRACKER_LABELS.needsTriage,
  TRACKER_LABELS.needsInfo,
  TRACKER_LABELS.readyForAgent,
  TRACKER_LABELS.readyForHuman,
  TRACKER_LABELS.wontfix
];

// src/protocol/log-events.ts
var LOG_EVENTS = {
  /** 一次工单拉取或阻塞补齐；`stage` 区分列表与补齐两段耗时。 */
  snapshot: "tracker.snapshot",
  /** 一次工单详情读取或变更提交。 */
  ticket: "tracker.ticket",
  /** 一次环境检查。 */
  envCheck: "env.check"
};
var SNAPSHOT_STAGES = {
  list: "list",
  blockers: "blockers"
};
var TICKET_ACTIONS = {
  get: "get",
  update: "update",
  options: "options",
  delete: "delete",
  worktree: "worktree"
};

// src/protocol/tracker.ts
var RPC_METHODS = {
  /** 读缓存；没有缓存时拉取一次。阻塞信息可能尚未定稿。 */
  snapshotGet: "snapshot.get",
  /** 忽略缓存，强制拉取。 */
  snapshotRefresh: "snapshot.refresh",
  /** 按快照给出的游标取下一段工单，追加到已加载的列表；没有更多时原样返回。 */
  snapshotLoadMore: "snapshot.loadMore",
  /** 补齐原生阻塞信息；快照已定稿时直接返回缓存。同一工作区的进行中请求会复用。 */
  snapshotResolveBlockers: "snapshot.resolveBlockers",
  /** 读取本地快照库的信息；带确认词时可以清空它。 */
  snapshotCache: "snapshot.cache",
  /** 重新跑一次环境检查；同一工作区的进行中请求会复用。 */
  envCheck: "env.check",
  /** 读取单张工单详情；只在打开详情时请求，不进入列表快照。 */
  ticketGet: "ticket.get",
  ticketRelationships: "ticket.relationships",
  /** 应用一次工单变更；成功后界面重新读取详情并刷新列表快照。 */
  ticketUpdate: "ticket.update",
  /** 读取仓库的标签与可分配用户，供详情里添加标签、分配人时补全。 */
  ticketOptions: "ticket.options",
  /** 永久删除一张工单；必须带 `confirm: 'delete'`，宿主再按权限拒绝或执行。 */
  ticketDelete: "ticket.delete",
  /** 为一张能开工的远端工单创建 Orca 托管的 worktree；同分支已存在时返回既有工作区。 */
  ticketWorktree: "ticket.worktree"
};
var AVATAR_READ_METHOD = "avatar.read";
var SNAPSHOT_CLEAR_CONFIRMATION = "clear-cache";
var TICKET_DELETE_CONFIRMATION = "delete";
var ERROR_CODES = {
  ghMissing: "gh-missing",
  ghUnauthenticated: "gh-unauthenticated",
  glabMissing: "glab-missing",
  glabUnauthenticated: "glab-unauthenticated",
  teaMissing: "tea-missing",
  teaUnauthenticated: "tea-unauthenticated",
  markdownReadFailed: "markdown-read-failed",
  fetchFailed: "fetch-failed",
  /** 编号不存在或工单已被删除。 */
  ticketNotFound: "ticket-not-found",
  /** 当前后端不提供所请求的详情或写能力。 */
  capabilityUnsupported: "capability-unsupported",
  /** 机器上找不到可用的 Orca 命令行；环境检查里能定位到具体解决方式。 */
  orcaMissing: "orca-missing",
  /** Orca 命令行存在，但创建 worktree 失败；消息里带命令行的诊断。 */
  worktreeCreateFailed: "worktree-create-failed",
  invalidParams: "invalid-params",
  unknownMethod: "unknown-method",
  invalidRequest: "invalid-request",
  internal: "internal"
};
var ERROR_BACKENDS = {
  [ERROR_CODES.ghMissing]: "github",
  [ERROR_CODES.ghUnauthenticated]: "github",
  [ERROR_CODES.glabMissing]: "gitlab",
  [ERROR_CODES.glabUnauthenticated]: "gitlab",
  [ERROR_CODES.teaMissing]: "gitea",
  [ERROR_CODES.teaUnauthenticated]: "gitea"
};
var ENV_ISSUE_ERROR_CODES = [
  ...Object.keys(ERROR_BACKENDS),
  ERROR_CODES.orcaMissing
];

// src/worker/agent-plugins.ts
import { readdir as readdir4, readFile as readFile3, stat as stat5 } from "node:fs/promises";
import { homedir as homedir4 } from "node:os";
import { basename, join as join3 } from "node:path";

// src/worker/skill-catalog.ts
import { readdir as readdir3, stat as stat4 } from "node:fs/promises";
import { homedir as homedir3 } from "node:os";
import { join as join2 } from "node:path";
var PROVIDER_SKILL_DIRECTORIES = [
  ".claude/skills",
  ".codex/skills",
  ".agents/skills"
];
var REPO_SKILL_DIRECTORY = ".agents/skills";
function createSkillCatalog() {
  return {
    async locate(workspaceRoot, name) {
      return await findSkillFile(skillDirectories(workspaceRoot), name);
    }
  };
}
function providerSkillDirectories(home) {
  return PROVIDER_SKILL_DIRECTORIES.map((directory) => join2(home, directory));
}
function skillDirectories(workspaceRoot) {
  const home = resolveHome2();
  const directories = home === void 0 ? [] : [...providerSkillDirectories(home)];
  return [...directories, join2(workspaceRoot, REPO_SKILL_DIRECTORY)];
}
async function listSkillNames(directories) {
  const names = /* @__PURE__ */ new Set();
  for (const directory of directories) {
    for (const name of await skillNamesIn(directory)) names.add(name);
  }
  return [...names];
}
async function findSkillFile(directories, name) {
  for (const directory of directories) {
    const path = join2(directory, name, "SKILL.md");
    if (await isFile(path)) return path;
  }
  return void 0;
}
async function skillNamesIn(directory) {
  let entries;
  try {
    entries = await readdir3(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  const names = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (await isFile(join2(directory, entry.name, "SKILL.md"))) names.push(entry.name);
  }
  return names;
}
async function isFile(path) {
  try {
    return (await stat4(path)).isFile();
  } catch {
    return false;
  }
}
function resolveHome2() {
  try {
    const home = homedir3();
    return home.length > 0 ? home : void 0;
  } catch {
    return void 0;
  }
}

// src/worker/agent-plugins.ts
function createAgentPluginCatalog(home = homedir4()) {
  return {
    async find(workspaceRoot, name) {
      const found = await Promise.all([
        findClaudePlugin(home, workspaceRoot, name),
        findCodexPlugin(home, name)
      ]);
      return found.filter((plugin) => plugin !== void 0);
    }
  };
}
async function findClaudePlugin(home, workspaceRoot, name) {
  const [installed, ...settings] = await Promise.all([
    readJson(join3(home, ".claude/plugins/installed_plugins.json")),
    readJson(join3(home, ".claude/settings.json")),
    readJson(join3(workspaceRoot, ".claude/settings.json")),
    readJson(join3(workspaceRoot, ".claude/settings.local.json"))
  ]);
  for (const [id, entries] of Object.entries(asRecord(asRecord(installed)["plugins"]))) {
    if (pluginName(id) !== name || !Array.isArray(entries)) continue;
    const enabled = settings.map((file) => asRecord(asRecord(file)["enabledPlugins"])[id]).findLast((value) => value !== void 0);
    if (enabled === false) continue;
    for (const entry of entries.map(asRecord)) {
      const root = entry["installPath"];
      const version = entry["version"];
      const visible = entry["scope"] === "user" || entry["projectPath"] === workspaceRoot;
      if (!visible || typeof root !== "string" || !await isDirectory(root)) continue;
      return {
        agent: "claude",
        version: typeof version === "string" ? version : basename(root),
        skills: await pluginSkills(root)
      };
    }
  }
  return void 0;
}
async function findCodexPlugin(home, name) {
  const config = await readText2(join3(home, ".codex/config.toml"));
  for (const id of enabledCodexPlugins(config ?? "")) {
    if (pluginName(id) !== name) continue;
    const cache = join3(home, ".codex/plugins/cache", id.slice(name.length + 1), name);
    const version = (await directoriesIn(cache)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).at(-1);
    if (version === void 0) continue;
    return { agent: "codex", version, skills: await pluginSkills(join3(cache, version)) };
  }
  return void 0;
}
function enabledCodexPlugins(toml) {
  const states = /* @__PURE__ */ new Map();
  let current;
  for (const line of toml.split("\n")) {
    const header = /^\s*\[(.+)\]\s*(?:#.*)?$/.exec(line)?.[1];
    if (header !== void 0) {
      current = /^\s*plugins\s*\.\s*["']([^"']+)["']\s*$/.exec(header)?.[1];
      if (current !== void 0) states.set(current, true);
      continue;
    }
    const enabled = /^\s*enabled\s*=\s*(true|false)\b/.exec(line)?.[1];
    if (current !== void 0 && enabled !== void 0) states.set(current, enabled === "true");
  }
  return [...states].filter(([, enabled]) => enabled).map(([id]) => id);
}
async function pluginSkills(root) {
  const declared = asRecord(await readJson(join3(root, ".claude-plugin/plugin.json")))["skills"];
  const paths = (Array.isArray(declared) ? declared : [declared ?? "skills"]).filter(
    (path) => typeof path === "string"
  );
  const names = await Promise.all(
    paths.map(async (path) => {
      const directory = join3(root, path);
      return await isFile2(join3(directory, "SKILL.md")) ? [basename(directory)] : await listSkillNames([directory]);
    })
  );
  return [...new Set(names.flat())];
}
function pluginName(id) {
  return id.split("@")[0] ?? id;
}
function asRecord(value) {
  return typeof value === "object" && value !== null ? value : {};
}
async function readText2(path) {
  try {
    return await readFile3(path, "utf8");
  } catch {
    return void 0;
  }
}
async function readJson(path) {
  try {
    return JSON.parse(await readText2(path) ?? "null");
  } catch {
    return void 0;
  }
}
async function directoriesIn(path) {
  let entries;
  try {
    entries = await readdir4(path, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}
async function isDirectory(path) {
  try {
    return (await stat5(path)).isDirectory();
  } catch {
    return false;
  }
}
async function isFile2(path) {
  try {
    return (await stat5(path)).isFile();
  } catch {
    return false;
  }
}

// src/worker/agent-state.ts
import { realpath } from "node:fs/promises";

// src/worker/timer.ts
function createTimer() {
  return {
    timeout(callback, delay) {
      const handle = setTimeout(callback, delay);
      handle.unref();
      return () => {
        clearTimeout(handle);
      };
    }
  };
}

// src/worker/agent-state.ts
var WORKSPACE_STATUS_TIMEOUT_MS = 2e3;
var EMPTY_AGENT_STATE_INPUTS = {
  workspaces: [],
  repoPaths: /* @__PURE__ */ new Set()
};
async function canonicalPath(path) {
  try {
    return await realpath(path);
  } catch {
    return path;
  }
}
function createWorkspaceStatusReader(host, options = {}) {
  const timer = options.timer ?? createTimer();
  const timeoutMs = options.timeoutMs ?? WORKSPACE_STATUS_TIMEOUT_MS;
  const canonicalize = options.canonicalize ?? canonicalPath;
  return async (repoPathsInput) => {
    if (!host.has("workspace.list")) return EMPTY_AGENT_STATE_INPUTS;
    const controller = new AbortController();
    return await new Promise((resolve2) => {
      let settled = false;
      let cancel = () => void 0;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        cancel();
        resolve2(value);
      };
      cancel = timer.timeout(() => {
        controller.abort();
        finish(EMPTY_AGENT_STATE_INPUTS);
      }, timeoutMs);
      void readAgentStateInputs(host, repoPathsInput, canonicalize, controller.signal).then(
        (inputs) => {
          finish(inputs);
        },
        () => {
          finish(EMPTY_AGENT_STATE_INPUTS);
        }
      );
    });
  };
}
async function readAgentStateInputs(host, repoPathsInput, canonicalize, signal) {
  const raw = await host.call("workspace.list", { includeStatus: true }, { signal });
  if (signal.aborted || !isRecord(raw)) return EMPTY_AGENT_STATE_INPUTS;
  const entries = raw["workspaces"];
  if (!Array.isArray(entries)) return EMPTY_AGENT_STATE_INPUTS;
  const parsed = [];
  for (const entry of entries) {
    const workspace = parseWorkspace(entry);
    if (workspace !== void 0) parsed.push(workspace);
  }
  if (parsed.length === 0) return EMPTY_AGENT_STATE_INPUTS;
  const rawRepoPaths = await repoPathsInput;
  if (signal.aborted || rawRepoPaths.size === 0) return EMPTY_AGENT_STATE_INPUTS;
  const [workspaces, resolvedRepoPaths] = await Promise.all([
    Promise.all(
      parsed.map(async (workspace) => ({
        ...workspace,
        path: await canonicalize(workspace.path)
      }))
    ),
    Promise.all([...rawRepoPaths].map((path) => canonicalize(path)))
  ]);
  if (signal.aborted) return EMPTY_AGENT_STATE_INPUTS;
  return { workspaces, repoPaths: new Set(resolvedRepoPaths) };
}
function parseWorkspace(value) {
  if (!isRecord(value)) return void 0;
  const path = value["path"];
  if (typeof path !== "string" || path.length === 0) return void 0;
  const hostId = value["hostId"];
  if (typeof hostId === "string" && hostId !== "local") return void 0;
  const rawBranch = value["branch"];
  const branch = typeof rawBranch === "string" ? rawBranch : null;
  const rawStatus = value["status"];
  if (!isRecord(rawStatus)) return { path, branch };
  const state = rawStatus["state"];
  if (typeof state !== "string") return { path, branch };
  const rawTime = rawStatus["lastActivityAt"];
  const lastActivityAt = typeof rawTime === "number" && Number.isFinite(rawTime) ? rawTime : null;
  return { path, branch, status: { state, lastActivityAt } };
}

// src/worker/avatar-service.ts
var DEFAULT_TIMEOUT_MS = 8e3;
var DEFAULT_MAX_BYTES = 1024 * 1024;
function createAvatarService(deps = {}) {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = deps.maxBytes ?? DEFAULT_MAX_BYTES;
  return {
    async read(params, signal) {
      const url = readAvatarUrl(params);
      if (url === null) {
        return failure(ERROR_CODES.invalidParams, { id: "error.avatarUrl" });
      }
      return await loadAvatar(fetchImpl, url, timeoutMs, maxBytes, signal);
    }
  };
}
function readAvatarUrl(params) {
  if (!isRecord(params)) return null;
  const value = params["url"];
  if (typeof value !== "string") return null;
  const normalized = normalizeAvatarUrl(value);
  if (normalized === null) return null;
  const url = new URL(normalized);
  if (url.username.length > 0 || url.password.length > 0) return null;
  return url.toString();
}
async function loadAvatar(fetchImpl, url, timeoutMs, maxBytes, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  const abort = () => {
    controller.abort();
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { accept: "image/*" }
    });
    if (!response.ok) return failure(ERROR_CODES.fetchFailed, { id: "error.avatarHttp", params: { status: response.status } });
    const mime = readImageMime(response.headers.get("content-type"));
    if (mime === null) return failure(ERROR_CODES.fetchFailed, { id: "error.avatarNotImage" });
    const bytes = await readBody(response, maxBytes);
    if (bytes === null) return failure(ERROR_CODES.fetchFailed, { id: "error.avatarTooLarge" });
    return {
      ok: true,
      result: { dataUrl: `data:${mime};base64,${bytes.toString("base64")}` }
    };
  } catch {
    return failure(ERROR_CODES.fetchFailed, { id: "error.avatarFailed" });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
function readImageMime(header) {
  if (header === null) return null;
  const mime = header.split(";")[0]?.trim().toLowerCase() ?? "";
  return /^image\/[a-z0-9.+-]+$/.test(mime) ? mime : null;
}
async function readBody(response, maxBytes) {
  const body = response.body;
  if (body === null) return null;
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === void 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
function failure(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/core/blocked-by.ts
var BLOCKED_BY2 = /^\s*Blocked by:\s*(.*)$/im;
var REFERENCE2 = /#?(\d+)/g;
function descriptionBlockerNumbers(description) {
  const line = BLOCKED_BY2.exec(preambleOf2(description));
  if (line === null) return [];
  const seen = /* @__PURE__ */ new Set();
  const numbers = [];
  for (const match of (line[1] ?? "").matchAll(REFERENCE2)) {
    const number = Number.parseInt(match[1] ?? "", 10);
    if (!Number.isInteger(number) || seen.has(number)) continue;
    seen.add(number);
    numbers.push(number);
  }
  return numbers;
}
function countOpenBlockers(blockers, states) {
  let count = 0;
  for (const blocker of blockers) {
    if (states.get(blocker) !== "closed") count += 1;
  }
  return count;
}
function statesByNumber(issues) {
  const states = /* @__PURE__ */ new Map();
  for (const { ticket } of issues) if (ticket.number !== null) states.set(ticket.number, ticket.state);
  return states;
}
function hasDescriptionBlockers(description) {
  return BLOCKED_BY2.test(preambleOf2(description));
}
function countDescriptionBlockers(description, states) {
  return countOpenBlockers(descriptionBlockerNumbers(description), states);
}
function remoteBlockerRefs(numbers) {
  return numbers.map((number) => `#${String(number)}`);
}
function resolveOpenBlockers(input) {
  if (input.ticket.state !== "open" || input.ticket.number === null) {
    return { openBlockers: 0, blockedBy: [] };
  }
  const native = input.nativeBlockers;
  if (native !== void 0 && (native.open > 0 || native.refs.length > 0)) {
    return {
      openBlockers: native.open > 0 ? native.open : countDescriptionBlockers(input.text, input.states),
      blockedBy: remoteBlockerRefs(native.refs)
    };
  }
  const numbers = descriptionBlockerNumbers(input.text);
  return {
    openBlockers: countOpenBlockers(numbers, input.states),
    blockedBy: remoteBlockerRefs(numbers)
  };
}
function preambleOf2(description) {
  const heading = /^##\s+Comments\b/im.exec(description);
  return heading === null ? description : description.slice(0, heading.index);
}

// src/core/concurrency.ts
async function mapWithConcurrency(items, limit, worker) {
  const runners = Math.min(Math.max(1, Math.trunc(limit)), items.length);
  const results = /* @__PURE__ */ new Map();
  const errors = [];
  let next = 0;
  const run = async () => {
    while (errors.length === 0) {
      const index = next;
      next += 1;
      const item = items[index];
      if (index >= items.length || item === void 0) return;
      try {
        results.set(index, await worker(item));
      } catch (error) {
        errors.push(error instanceof Error ? error : new Error(String(error)));
      }
    }
  };
  await Promise.all(Array.from({ length: runners }, run));
  const failure7 = errors[0];
  if (failure7 !== void 0) throw failure7;
  return items.map((_, index) => {
    const result = results.get(index);
    if (result === void 0) throw new Error("Concurrent mapping returned no result");
    return result;
  });
}

// src/adapters/gitea/shared.ts
var SEGMENT = /^[A-Za-z0-9_.-]+$/;
var AUTH_FAILURE4 = /tea login add|not logged in|no token|token.*(?:expired|invalid)|authentication failed|bad credentials|HTTP 401|HTTP 403|Unauthorized|Forbidden/i;
async function readRepository(run, workspaceRoot) {
  let output;
  try {
    output = (await run("git", ["remote", "-v"], { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.gitRemoteNoRepository", params: { backend: "Gitea" } }, {
      cause: error
    });
  }
  const remotes = parseRemotes(output);
  const address = pickRemoteAddress(remotes);
  if (address === void 0) {
    throw new TrackerError("fetch-failed", { id: "error.originNotBackend", params: { backend: "Gitea" } });
  }
  const segments = address.path.split("/");
  const owner = segments[0];
  const name = segments[1];
  if (segments.length !== 2 || owner === void 0 || name === void 0) {
    throw new TrackerError("fetch-failed", { id: "error.remoteNoOwnerName", params: { backend: "Gitea" } });
  }
  if (!SEGMENT.test(owner) || !SEGMENT.test(name)) {
    throw new TrackerError("fetch-failed", { id: "error.remoteNoOwnerName", params: { backend: "Gitea" } });
  }
  return {
    owner,
    name,
    avatarBaseUrl: avatarBaseUrl(pickRemote(remotes)?.url, address.host)
  };
}
function avatarBaseUrl(remoteUrl, host) {
  if (remoteUrl !== void 0) {
    try {
      const url = new URL(remoteUrl.trim());
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch {
    }
  }
  return `https://${host}`;
}
async function callGiteaApi(run, workspaceRoot, endpoint2, method) {
  try {
    const args = method === void 0 ? ["api", "--include", endpoint2] : ["api", "--include", "--method", method, endpoint2];
    const output = await run("tea", args, { cwd: workspaceRoot });
    return parseApiResponse(output.stdout, output.stderr);
  } catch (error) {
    throw mapTeaError(error);
  }
}
function ensureSuccess(response, action) {
  if (response.status < 400) return;
  if (response.status === 401 || response.status === 403) {
    throw new TrackerError(
      "tea-unauthenticated",
      { id: "error.tea-unauthenticated" }
    );
  }
  throw new TrackerError(
    "fetch-failed",
    { id: "error.giteaHttp", params: { action, status: response.status } }
  );
}
async function callTea(run, workspaceRoot, args) {
  try {
    return (await run("tea", args, { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw mapTeaError(error);
  }
}
function mapTeaError(error) {
  if (error instanceof CommandError) {
    if (error.kind === "not-found") {
      return new TrackerError(
        "tea-missing",
        { id: "error.tea-missing" },
        { cause: error }
      );
    }
    if (AUTH_FAILURE4.test(error.stderr)) {
      return new TrackerError(
        "tea-unauthenticated",
        { id: "error.tea-unauthenticated" },
        { cause: error }
      );
    }
    return new TrackerError("fetch-failed", { id: "error.readFailedWith", params: { backend: "Gitea", detail: commandFailureDetail(error) } }, {
      cause: error
    });
  }
  return new TrackerError("fetch-failed", { id: "error.readFailed", params: { backend: "Gitea" } }, { cause: error });
}

// src/adapters/gitea/delete.ts
async function readGiteaDeletePermission(deps, workspaceRoot) {
  const repository = await readRepository(deps.run, workspaceRoot);
  const response = await callGiteaApi(
    deps.run,
    workspaceRoot,
    `/repos/${repository.owner}/${repository.name}`
  );
  ensureSuccess(response, { id: "error.gitea.readPermission" });
  const payload = parseJson4(response.body, named("repositoryPermission"));
  if (!isRecord(payload)) throw invalidPermission(problem("notObject", named("repositoryPermission")));
  return isRecord(payload.permissions) && payload.permissions.admin === true;
}
async function deleteGiteaTicket(deps, workspaceRoot, reference) {
  const number = requireTicketNumber(reference);
  const repository = await readRepository(deps.run, workspaceRoot);
  const response = await callGiteaApi(
    deps.run,
    workspaceRoot,
    `/repos/${repository.owner}/${repository.name}/issues/${String(number)}`,
    "DELETE"
  );
  if (response.status >= 200 && response.status < 300) return;
  if (response.status === 404) {
    throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" });
  }
  if (response.status === 403) {
    throw new TrackerError("fetch-failed", { id: "error.deleteDenied.gitea" });
  }
  ensureSuccess(response, { id: "error.gitea.deleteTicket" });
}
function parseJson4(body, field) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "Gitea", field } }, {
      cause: error
    });
  }
}
function invalidPermission(reason) {
  return new TrackerError("fetch-failed", { id: "error.badPermission", params: { reason } });
}

// src/adapters/gitea/detail.ts
var MAX_PAGES = 200;
async function readGiteaDetail(deps, workspaceRoot, reference) {
  const number = requireTicketNumber(reference);
  const repository = await readRepository(deps.run, workspaceRoot);
  const issue = await readIssue(deps, workspaceRoot, repository, number);
  const comments = await readComments(deps, workspaceRoot, repository, number);
  return {
    ref: reference.ref,
    number,
    title: issue.title,
    state: issue.state,
    author: issue.author,
    body: issue.body,
    labels: issue.labels,
    assignees: issue.assignees,
    comments,
    url: issue.url,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt
  };
}
async function applyGiteaChanges(deps, workspaceRoot, reference, patch) {
  const number = requireTicketNumber(reference);
  const repository = await readRepository(deps.run, workspaceRoot);
  const current = await readIssue(deps, workspaceRoot, repository, number);
  if (patch.labels !== void 0) {
    const diff = planSetChange(current.labels, patch.labels);
    if (!isEmptyDiff(diff)) {
      await callTea(deps.run, workspaceRoot, [
        "issues",
        "edit",
        String(number),
        ...diff.add.length === 0 ? [] : ["--add-labels", diff.add.join(",")],
        ...diff.remove.length === 0 ? [] : ["--remove-labels", diff.remove.join(",")]
      ]);
    }
  }
  if (patch.assignees !== void 0 || patch.assignSelf === true) {
    const self = patch.assignSelf === true ? await readCurrentLogin(deps.run, workspaceRoot) : null;
    const currentLogins = current.assignees.map((user) => user.login);
    const diff = planSetChange(currentLogins, patch.assignees, self);
    if (diff.remove.length > 0) {
      await callTea(deps.run, workspaceRoot, [
        "issues",
        "edit",
        String(number),
        "--remove-assignees",
        diff.remove.join(",")
      ]);
    }
    if (diff.add.length > 0) {
      await callTea(deps.run, workspaceRoot, [
        "issues",
        "edit",
        String(number),
        "--add-assignees",
        diff.add.join(",")
      ]);
    }
  }
  if (patch.state !== void 0 && patch.state !== current.state) {
    await callTea(deps.run, workspaceRoot, [
      "issues",
      patch.state === "closed" ? "close" : "reopen",
      String(number)
    ]);
  }
}
async function readIssue(deps, workspaceRoot, repository, number) {
  const response = await callGiteaApi(
    deps.run,
    workspaceRoot,
    `/repos/${repository.owner}/${repository.name}/issues/${String(number)}`
  );
  ensureDetailSuccess(response, { id: "error.gitea.readDetail" });
  return parseIssue3(response.body, repository.avatarBaseUrl);
}
async function readComments(deps, workspaceRoot, repository, number) {
  const seen = /* @__PURE__ */ new Set();
  const comments = [];
  let total;
  let complete = false;
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const endpoint2 = `/repos/${repository.owner}/${repository.name}/issues/${String(number)}/comments?page=${String(page)}&limit=${String(deps.pageSize)}`;
    const response = await callGiteaApi(deps.run, workspaceRoot, endpoint2);
    ensureDetailSuccess(response, { id: "error.gitea.readComments" });
    total ??= response.total;
    const parsed = parseCommentsPage(response.body, repository.avatarBaseUrl);
    let added = 0;
    for (const entry of parsed.comments) {
      if (seen.has(entry.key)) continue;
      seen.add(entry.key);
      added += 1;
      if (entry.comment !== null) comments.push(entry.comment);
    }
    if (added === 0) {
      complete = true;
      break;
    }
    if (total !== void 0 && seen.size >= total) {
      complete = true;
      break;
    }
    if (total === void 0 && parsed.received < deps.pageSize) {
      complete = true;
      break;
    }
  }
  if (!complete) {
    throw new TrackerError(
      "fetch-failed",
      { id: "error.tooManyComments", params: { pages: MAX_PAGES } }
    );
  }
  return sortCommentsByTime(comments);
}
async function readCurrentLogin(run, workspaceRoot) {
  const response = await callGiteaApi(run, workspaceRoot, "/user");
  ensureDetailSuccess(response, { id: "error.gitea.readUser" });
  const login = parseCurrentLogin(response.body);
  if (login === null) throw invalidDetail(missing(named("currentUser"), "login"));
  return login;
}
function ensureDetailSuccess(response, action) {
  if (response.status === 404) {
    throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" });
  }
  ensureSuccess(response, action);
}
function parseIssue3(body, avatarBaseUrl2) {
  const payload = parseJson5(body);
  if (!isRecord(payload)) throw invalidDetail(problem("notObject", named("detail")));
  return {
    title: readRequiredString(payload.title, named("title")),
    state: readState4(payload.state),
    author: readAuthor2(payload.user, GITEA_AUTHOR_FIELDS, avatarBaseUrl2),
    body: typeof payload.body === "string" ? payload.body : "",
    labels: readNameList(payload.labels),
    assignees: readAuthors(payload.assignees, GITEA_AUTHOR_FIELDS, avatarBaseUrl2),
    url: readOptionalString(payload.html_url),
    createdAt: readRequiredString(payload.created_at, named("createdAt")),
    updatedAt: readRequiredString(payload.updated_at, named("updatedAt"))
  };
}
function parseCommentsPage(body, avatarBaseUrl2) {
  const payload = parseJson5(body);
  if (!Array.isArray(payload)) throw invalidDetail(problem("notArray", named("comments")));
  const comments = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    const text = typeof entry.body === "string" ? entry.body : "";
    const comment = {
      author: readAuthor2(entry.user, GITEA_AUTHOR_FIELDS, avatarBaseUrl2),
      body: text,
      createdAt: readOptionalString(entry.created_at)
    };
    comments.push({
      key: commentKey(entry.id, comment),
      comment: text.length === 0 ? null : comment
    });
  }
  return { received: payload.length, comments };
}
function commentKey(id, comment) {
  if (typeof id === "number" && Number.isInteger(id)) return `id:${String(id)}`;
  return ["body", comment.createdAt ?? "", comment.author?.login ?? "", comment.body].join("\0");
}
function readState4(value) {
  if (value === "open") return "open";
  if (value === "closed") return "closed";
  throw invalidDetail({ id: "error.reason.notState", params: { field: named("state"), open: "open", closed: "closed" } });
}
function parseJson5(body) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.notJson", params: { source: "Gitea" } }, { cause: error });
  }
}

// src/adapters/gitea/options.ts
var LABEL_PAGE_SIZE = 50;
var MAX_PAGES2 = 200;
async function readGiteaOptions(deps, workspaceRoot) {
  const repository = await readRepository(deps.run, workspaceRoot);
  return {
    labels: await readLabels3(deps, workspaceRoot, repository),
    assignees: await readAssignees(deps, workspaceRoot, repository)
  };
}
async function readLabels3(deps, workspaceRoot, repository) {
  const labels = [];
  let total;
  for (let page = 1; page <= MAX_PAGES2; page += 1) {
    const endpoint2 = `/repos/${repository.owner}/${repository.name}/labels?limit=${String(LABEL_PAGE_SIZE)}&page=${String(page)}`;
    const response = await callGiteaApi(deps.run, workspaceRoot, endpoint2);
    ensureSuccess(response, { id: "error.gitea.readLabels" });
    const parsed = parseLabels(response.body);
    labels.push(...parsed);
    total ??= response.total;
    if (total !== void 0) {
      if (labels.length >= total) break;
    } else if (parsed.length < LABEL_PAGE_SIZE) {
      break;
    }
    if (parsed.length === 0) break;
  }
  return dedupeBy(labels, (label) => label.name);
}
async function readAssignees(deps, workspaceRoot, repository) {
  const response = await callGiteaApi(
    deps.run,
    workspaceRoot,
    `/repos/${repository.owner}/${repository.name}/assignees`
  );
  ensureSuccess(response, { id: "error.gitea.readAssignees" });
  const payload = parseJson6(response.body, named("assignees"));
  if (!Array.isArray(payload)) throw invalidOptions(problem("notArray", named("assignees")));
  const assignees = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    const username = readOptionalString(entry.login);
    if (username === null) continue;
    assignees.push({ username, name: readOptionalString(entry.full_name) });
  }
  return dedupeBy(assignees, (assignee) => assignee.username);
}
function parseLabels(body) {
  const payload = parseJson6(body, named("labels"));
  if (!Array.isArray(payload)) throw invalidOptions(problem("notArray", named("labels")));
  const labels = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    const name = readOptionalString(entry.name);
    if (name === null) continue;
    labels.push({
      name,
      color: normalizeLabelColor(entry.color),
      description: readOptionalString(entry.description)
    });
  }
  return labels;
}
function parseJson6(body, field) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "Gitea", field } }, {
      cause: error
    });
  }
}
function invalidOptions(reason) {
  return new TrackerError("fetch-failed", { id: "error.badOptions", params: { reason } });
}

// src/adapters/gitea/tracker.ts
var DEFAULT_PAGE_SIZE = 50;
var DEFAULT_CONCURRENCY = 8;
var MAX_PAGES3 = 200;
function createGiteaTracker(deps) {
  const pageSize = normalizePositive(deps.pageSize ?? DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZE);
  const concurrency = normalizePositive(
    deps.concurrency ?? DEFAULT_CONCURRENCY,
    DEFAULT_CONCURRENCY
  );
  const detailDeps = { run: deps.run, pageSize };
  return {
    async fetchSnapshot(workspaceRoot) {
      const repository = await readRepository(deps.run, workspaceRoot);
      const viewer = readCurrentViewer(deps, workspaceRoot);
      const repositoryUpdatedAt = readRepositoryUpdatedAt(deps, workspaceRoot, repository);
      const issues = await readIssues(deps, workspaceRoot, repository, pageSize);
      const states = statesByNumber(issues.items);
      const tickets = issues.items.map((issue) => ({
        ...issue.ticket,
        ...resolveOpenBlockers({
          ticket: issue.ticket,
          nativeBlockers: void 0,
          text: issue.body,
          states
        })
      }));
      return {
        repository: `${repository.owner}/${repository.name}`,
        fetchedAt: deps.now(),
        loaded: tickets.length,
        total: Math.max(issues.total ?? tickets.length, tickets.length),
        tickets,
        viewer: await viewer,
        // Gitea 没有原生子工单；父级来自子票正文首行的 `Part of #<n>` 约定。
        hierarchy: "convention",
        revision: sourceRevision(
          issues.total,
          issues.items[0]?.ticket.updatedAt,
          await repositoryUpdatedAt
        )
      };
    },
    async fetchChanges(workspaceRoot, since) {
      return readGiteaChanges(deps, workspaceRoot, pageSize, since);
    },
    async resolveBlockers(workspaceRoot, targets) {
      const open = targets.filter(
        (target) => target.number !== null
      );
      if (open.length === 0) return { open: /* @__PURE__ */ new Map(), blockedBy: /* @__PURE__ */ new Map() };
      const repository = await readRepository(deps.run, workspaceRoot);
      try {
        const counts = await mapWithConcurrency(open, concurrency, async (target) => ({
          ref: target.ref,
          blockedBy: await readDependencies(
            deps,
            workspaceRoot,
            repository,
            target.number,
            pageSize
          )
        }));
        const native = /* @__PURE__ */ new Map();
        const blockedBy = /* @__PURE__ */ new Map();
        for (const entry of counts) {
          native.set(entry.ref, entry.blockedBy.open);
          if (entry.blockedBy.refs.length > 0) {
            blockedBy.set(entry.ref, remoteBlockerRefs(entry.blockedBy.refs));
          }
        }
        return { open: native, blockedBy };
      } catch (error) {
        if (error instanceof DependenciesUnavailable) {
          return { open: /* @__PURE__ */ new Map(), blockedBy: /* @__PURE__ */ new Map() };
        }
        throw error;
      }
    },
    fetchDetail: (workspaceRoot, reference) => readGiteaDetail(detailDeps, workspaceRoot, reference),
    updateTicket: (workspaceRoot, reference, patch) => applyGiteaChanges(detailDeps, workspaceRoot, reference, patch),
    fetchOptions: (workspaceRoot) => readGiteaOptions(deps, workspaceRoot),
    canDeleteTickets: (workspaceRoot) => readGiteaDeletePermission(deps, workspaceRoot),
    deleteTicket: (workspaceRoot, reference) => deleteGiteaTicket(deps, workspaceRoot, reference)
  };
}
async function readGiteaChanges(deps, workspaceRoot, pageSize, since) {
  if (!Number.isFinite(since)) {
    throw new TrackerError("fetch-failed", { id: "error.badSince" });
  }
  const repository = await readRepository(deps.run, workspaceRoot);
  const viewer = readCurrentViewer(deps, workspaceRoot);
  const repositoryUpdatedAt = readRepositoryUpdatedAt(deps, workspaceRoot, repository);
  const [issues, count] = await Promise.all([
    readIssues(deps, workspaceRoot, repository, pageSize, since),
    readGiteaCount(deps, workspaceRoot, repository)
  ]);
  const states = statesByNumber(issues.items);
  const resolvedTickets = issues.items.map((issue) => ({
    ...issue.ticket,
    ...resolveOpenBlockers({
      ticket: issue.ticket,
      nativeBlockers: void 0,
      text: issue.body,
      states
    })
  }));
  const login = await viewer;
  return {
    tickets: resolvedTickets,
    truncated: issues.truncated,
    // 变更查询的 X-Total-Count 是过滤后的条数；仓库总数只认计数查询。
    ...count === null ? {} : { total: count.total },
    ...login === null ? {} : { viewer: login },
    hierarchy: "convention",
    revision: sourceRevision(
      count?.total,
      issues.items[0]?.ticket.updatedAt ?? count?.latest,
      await repositoryUpdatedAt
    )
  };
}
async function readGiteaCount(deps, workspaceRoot, repository) {
  try {
    const response = await callGiteaApi(deps.run, workspaceRoot, countEndpoint(repository));
    if (response.status >= 400) return null;
    const total = response.total;
    if (total === void 0) return null;
    const latest = parseIssuesPage(response.body, repository.avatarBaseUrl)[0]?.ticket.updatedAt;
    return latest === void 0 ? { total } : { total, latest };
  } catch {
    return null;
  }
}
function sourceRevision(total, latest, repositoryUpdatedAt) {
  if (total === void 0) return null;
  if (total === 0) return { id: "0:", total };
  if (latest === void 0) return null;
  const id = repositoryUpdatedAt === void 0 ? `${String(total)}:${latest}` : `${repositoryUpdatedAt}:${String(total)}:${latest}`;
  return { id, total };
}
async function readRepositoryUpdatedAt(deps, workspaceRoot, repository) {
  try {
    const response = await callGiteaApi(
      deps.run,
      workspaceRoot,
      `/repos/${repository.owner}/${repository.name}`
    );
    if (response.status >= 400) return void 0;
    const payload = JSON.parse(response.body);
    if (!isRecord(payload)) return void 0;
    const updatedAt = payload.updated_at;
    return typeof updatedAt === "string" && updatedAt.length > 0 ? updatedAt : void 0;
  } catch {
    return void 0;
  }
}
async function readCurrentViewer(deps, workspaceRoot) {
  try {
    const response = await callGiteaApi(deps.run, workspaceRoot, "/user");
    return parseCurrentLogin(response.body);
  } catch {
    return null;
  }
}
async function readIssues(deps, workspaceRoot, repository, pageSize, since) {
  const items = [];
  let total;
  let truncated = false;
  for (let page = 1; page <= MAX_PAGES3; page += 1) {
    const response = await callGiteaApi(
      deps.run,
      workspaceRoot,
      issuesEndpoint(repository, pageSize, page, since)
    );
    ensureSuccess(response, { id: "error.gitea.readTickets" });
    const parsed = parseIssuesPage(response.body, repository.avatarBaseUrl);
    items.push(...parsed);
    total ??= response.total;
    if (total !== void 0 && items.length >= total) break;
    if (parsed.length === 0) break;
    if (page === MAX_PAGES3) truncated = true;
  }
  sortByUpdatedDesc(items);
  return { items, total, truncated };
}
function sortByUpdatedDesc(items) {
  items.sort(
    (left, right) => updatedAtMillis(right) - updatedAtMillis(left) || left.ticket.ref.localeCompare(right.ticket.ref)
  );
}
function updatedAtMillis(issue) {
  const parsed = Date.parse(issue.ticket.updatedAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}
async function readDependencies(deps, workspaceRoot, repository, index, pageSize) {
  let open = 0;
  let received = 0;
  let total;
  const refs = [];
  for (let page = 1; page <= MAX_PAGES3; page += 1) {
    const response = await callGiteaApi(
      deps.run,
      workspaceRoot,
      dependenciesEndpoint(repository, index, pageSize, page)
    );
    if (response.status === 404) throw new DependenciesUnavailable();
    ensureSuccess(response, { id: "error.gitea.readDependencies" });
    const parsed = parseDependencies(response.body);
    open += parsed.open;
    received += parsed.received;
    refs.push(...parsed.refs);
    total ??= response.total;
    if (total !== void 0 && received >= total) break;
    if (parsed.received === 0) break;
  }
  return { open, refs };
}
var DependenciesUnavailable = class extends Error {
};
function countEndpoint(repository) {
  return `/repos/${repository.owner}/${repository.name}/issues?state=all&type=issues&page=1&limit=1`;
}
function issuesEndpoint(repository, pageSize, page, since) {
  const window = since === void 0 ? "" : `&since=${new Date(since).toISOString()}`;
  return `/repos/${repository.owner}/${repository.name}/issues?state=all&type=issues&page=${String(page)}&limit=${String(pageSize)}${window}`;
}
function dependenciesEndpoint(repository, index, pageSize, page) {
  return `/repos/${repository.owner}/${repository.name}/issues/${String(index)}/dependencies?page=${String(page)}&limit=${String(pageSize)}`;
}
function normalizePositive(value, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(1, Math.trunc(value));
}

// src/adapters/git-remote.ts
async function readRemoteAddress(run, cwd) {
  const { stdout } = await run("git", ["remote", "-v"], { cwd });
  const remote = pickRemote(parseRemotes(stdout));
  if (!remote) return void 0;
  const address = parseRemoteUrl(remote.url);
  if (!address || address.host === GITHUB_HOST || address.host === GITLAB_HOST) return address;
  if (remote.url.includes("://") && !remote.url.startsWith("ssh://")) return address;
  try {
    const config = await run("ssh", ["-G", "--", address.host], { cwd, timeoutMs: 3e3 });
    const hostname = /^hostname[ \t]+(\S+)/im.exec(config.stdout)?.[1];
    if (hostname?.toLowerCase() === GITHUB_HOST) return { ...address, host: GITHUB_HOST };
  } catch {
  }
  return address;
}

// src/adapters/github/shared.ts
var SEGMENT2 = /^[A-Za-z0-9_.-]+$/;
async function readRepository2(run, workspaceRoot) {
  const address = await readRemoteAddress(run, workspaceRoot).catch((error) => {
    throw mapGitError(error);
  });
  if (address?.host !== GITHUB_HOST) {
    throw new TrackerError("fetch-failed", { id: "error.originNotBackend", params: { backend: "GitHub" } });
  }
  const segments = address.path.split("/");
  const owner = segments[0];
  const name = segments[1];
  if (segments.length !== 2 || owner === void 0 || name === void 0) {
    throw new TrackerError("fetch-failed", { id: "error.remoteNoOwnerName", params: { backend: "GitHub" } });
  }
  if (!SEGMENT2.test(owner) || !SEGMENT2.test(name)) {
    throw new TrackerError("fetch-failed", { id: "error.remoteNoOwnerName", params: { backend: "GitHub" } });
  }
  return { owner, name };
}
async function openRepository(deps, workspaceRoot) {
  const repository = await readRepository2(deps.run, workspaceRoot);
  return { repository, run: deps.accounts?.runnerFor(repositoryLabel(repository)) ?? deps.run };
}
async function callGh(run, workspaceRoot, args) {
  try {
    return (await run("gh", args, { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw mapGhError(error);
  }
}
function repositoryLabel(repository) {
  return `${repository.owner}/${repository.name}`;
}
function mapGitError(error) {
  if (error instanceof CommandError) {
    if (error.kind === "not-found") {
      return new TrackerError("fetch-failed", { id: "error.gitMissing" }, { cause: error });
    }
    return new TrackerError("fetch-failed", { id: "error.gitRemoteFailedWith", params: { detail: commandFailureDetail(error) } }, {
      cause: error
    });
  }
  return new TrackerError("fetch-failed", { id: "error.gitRemoteFailed" }, { cause: error });
}
function mapGhError(error) {
  if (error instanceof CommandError) {
    if (error.kind === "not-found") {
      return new TrackerError(
        "gh-missing",
        { id: "error.gh-missing" },
        { cause: error }
      );
    }
    if (isAuthenticationFailure(error.stderr)) {
      return new TrackerError("gh-unauthenticated", { id: "error.gh-unauthenticated" }, {
        cause: error
      });
    }
    return new TrackerError("fetch-failed", { id: "error.readFailedWith", params: { backend: "GitHub", detail: commandFailureDetail(error) } }, {
      cause: error
    });
  }
  return new TrackerError("fetch-failed", { id: "error.readFailed", params: { backend: "GitHub" } }, { cause: error });
}
function isAuthenticationFailure(stderr) {
  return /gh auth login|not logged in|authentication failed|bad credentials|HTTP 401|requires authentication/i.test(
    stderr
  );
}

// src/adapters/github/delete.ts
var NOT_FOUND4 = /Could not resolve to an Issue|HTTP 404|404 Not Found|Not Found/i;
var NO_PERMISSION = /HTTP 403|Forbidden|Must have admin rights|permission denied/i;
async function readGithubDeletePermission(deps, workspaceRoot) {
  const { repository, run } = await openRepository(deps, workspaceRoot);
  const output = await callGh(run, workspaceRoot, [
    "repo",
    "view",
    repositoryLabel(repository),
    "--json",
    "viewerPermission"
  ]);
  let payload;
  try {
    payload = JSON.parse(output);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "GitHub", field: named("repositoryPermission") } }, {
      cause: error
    });
  }
  if (!isRecord(payload)) throw new TrackerError("fetch-failed", { id: "error.badPermission", params: { reason: problem("notObject", named("repositoryPermission")) } });
  return payload.viewerPermission === "ADMIN";
}
async function deleteGithubTicket(deps, workspaceRoot, reference) {
  const number = requireTicketNumber(reference);
  const { repository, run } = await openRepository(deps, workspaceRoot);
  try {
    await callGh(run, workspaceRoot, [
      "issue",
      "delete",
      String(number),
      "--repo",
      repositoryLabel(repository),
      "--yes"
    ]);
  } catch (error) {
    throw mapDeleteError(error);
  }
}
function mapDeleteError(error) {
  const stderr = commandStderr(error);
  if (NOT_FOUND4.test(stderr)) {
    return new TrackerError("ticket-not-found", { id: "error.ticket-not-found" }, {
      cause: error
    });
  }
  if (NO_PERMISSION.test(stderr)) {
    return new TrackerError(
      "fetch-failed",
      { id: "error.deleteDenied.github" },
      { cause: error }
    );
  }
  return error;
}
function commandStderr(error) {
  return error instanceof TrackerError && error.cause instanceof CommandError ? error.cause.stderr : "";
}

// src/adapters/github/graphql.ts
var GITHUB_USER_FIELDS = "login avatarUrl ... on User { name }";
var GITHUB_LINKED_PULL_REQUEST_FIELDS = "closedByPullRequestsReferences(first: 10) { nodes { number url state isDraft } }";
var AUTHOR_FIELDS = {
  login: "login",
  displayName: "name",
  avatarUrl: "avatarUrl"
};
function parseIssueGraphql(output) {
  const payload = parseJson7(output, { id: "error.notJson", params: { source: "gh" } });
  const repository = readRepository3(payload);
  const repositoryName = readRepositoryName(repository);
  const issues = readIssues2(repository);
  const nodes = issues.nodes;
  if (!Array.isArray(nodes)) throw invalid3(problem("notArray", "issues.nodes"));
  const tickets = nodes.map((node, index) => parseIssueNode(node, index, repositoryName));
  const total = issues.totalCount;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) {
    throw invalid3(problem("notCount", "issues.totalCount"));
  }
  const nextCursor = readNextCursor(issues);
  const viewer = readViewer(payload);
  const revision = readLatestRevision(repository) ?? revisionOf(total, nodes);
  return nextCursor === void 0 ? { total, tickets, viewer, revision } : { total, tickets, viewer, revision, nextCursor };
}
function parseIssueChangesGraphql(output) {
  const payload = parseJson7(output, { id: "error.notJson", params: { source: "gh" } });
  const repository = readRepository3(payload);
  const repositoryName = readRepositoryName(repository);
  const issues = readIssues2(repository);
  const nodes = issues.nodes;
  if (!Array.isArray(nodes)) throw invalid3(problem("notArray", "issues.nodes"));
  const tickets = nodes.map((node, index) => parseIssueNode(node, index, repositoryName));
  const total = readRepositoryTotal(repository);
  const linked = readLinkedPage(repository.linked);
  return {
    tickets,
    truncated: readHasNextPage(issues),
    viewer: readViewer(payload),
    revision: readLatestRevision(repository),
    ...total === void 0 ? {} : { total },
    ...linked === void 0 ? {} : { linked }
  };
}
function parseLinkedGraphql(output) {
  const payload = parseJson7(output, { id: "error.notJson", params: { source: "gh" } });
  const linked = readLinkedPage(readRepository3(payload).linked);
  if (linked === void 0) throw invalid3(missing(named("repository"), "issues"));
  return linked;
}
function readLinkedPage(value) {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return void 0;
  const links = [];
  const openBlockers = [];
  for (const node of value.nodes) {
    if (!isRecord(node) || typeof node.number !== "number") continue;
    const ref = `#${String(node.number)}`;
    links.push([ref, readLinkedPullRequests2(node.closedByPullRequestsReferences)]);
    openBlockers.push([ref, readOpenBlockers(node.issueDependenciesSummary)]);
  }
  const nextCursor = readNextCursor(value);
  return { links, openBlockers, ...nextCursor === void 0 ? {} : { nextCursor } };
}
function readLatestRevision(repository) {
  const latest = repository.latest;
  if (!isRecord(latest)) return null;
  const total = latest.totalCount;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return null;
  const nodes = latest.nodes;
  if (!Array.isArray(nodes)) return null;
  return revisionOf(total, nodes);
}
function revisionOf(total, nodes) {
  if (total === 0) return { id: "0:", total };
  const first = nodes[0];
  if (!isRecord(first)) return null;
  const updatedAt = first.updatedAt;
  if (typeof updatedAt !== "string" || updatedAt.length === 0) return null;
  return { id: `${String(total)}:${updatedAt}`, total };
}
function readNextCursor(issues) {
  const pageInfo = issues.pageInfo;
  if (!isRecord(pageInfo)) throw invalid3(missing(named("repository"), "issues.pageInfo"));
  const hasNextPage = pageInfo.hasNextPage;
  if (typeof hasNextPage !== "boolean") {
    throw invalid3(problem("notBoolean", "issues.pageInfo.hasNextPage"));
  }
  if (!hasNextPage) return void 0;
  const endCursor = pageInfo.endCursor;
  if (typeof endCursor !== "string" || endCursor.length === 0) {
    throw invalid3(problem("notText", "issues.pageInfo.endCursor"));
  }
  return endCursor;
}
function readHasNextPage(issues) {
  const pageInfo = issues.pageInfo;
  if (!isRecord(pageInfo)) return true;
  const hasNextPage = pageInfo.hasNextPage;
  if (typeof hasNextPage !== "boolean") {
    throw invalid3(problem("notBoolean", "issues.pageInfo.hasNextPage"));
  }
  return hasNextPage;
}
function readRepositoryTotal(repository) {
  const totals = repository.repositoryTotal;
  if (!isRecord(totals)) return void 0;
  const total = totals.totalCount;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return void 0;
  return total;
}
function parseIssueNode(value, index, repository) {
  if (!isRecord(value)) throw invalid3(problem("notObject", { id: "error.field.ticketAt", params: { n: index + 1 } }));
  const number = value.number;
  if (typeof number !== "number" || !Number.isInteger(number) || number <= 0) {
    throw invalid3(problem("invalid", { id: "error.field.numberAt", params: { n: index + 1 } }));
  }
  const title = readString4(value.title, ticketField(number, named("title")));
  const state = readState5(value.state, number);
  const closedAt = readClosedAt3(value.closedAt, number);
  const parent = readParent2(value.parent, repository);
  const subIssueCount = readSubIssueCount(value.subIssuesSummary);
  const url = readOptionalString(value.url);
  const bodyText = typeof value.bodyText === "string" ? value.bodyText : void 0;
  const excerpt = bodyText === void 0 ? void 0 : plainExcerpt(bodyText);
  const commentCount = readCommentTotal(value.comments);
  const linkedPullRequests = readLinkedPullRequests2(value.closedByPullRequestsReferences);
  return {
    ref: `#${String(number)}`,
    number,
    title,
    state,
    ...state === "closed" && value.stateReason === "COMPLETED" && value.viewerCanLabel === true ? { canCleanCompletedLabels: true } : {},
    labels: readLabels4(value.labels),
    author: readAuthor2(value.author, AUTHOR_FIELDS),
    assignees: readUserNodes(value.assignees),
    createdAt: readString4(value.createdAt, ticketField(number, named("createdAt"))),
    updatedAt: readString4(value.updatedAt, ticketField(number, named("updatedAt"))),
    openBlockers: readOpenBlockers(value.issueDependenciesSummary),
    ...closedAt === void 0 ? {} : { closedAt },
    ...parent === void 0 ? {} : { parent },
    ...subIssueCount === void 0 ? {} : { subIssueCount },
    ...url === null ? {} : { url },
    ...excerpt === void 0 ? {} : { excerpt },
    ...commentCount === void 0 ? {} : { commentCount },
    ...linkedPullRequests.length === 0 ? {} : { linkedPullRequests }
  };
}
function readLinkedPullRequests2(value) {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return [];
  const pullRequests = [];
  for (const node of value.nodes) {
    if (!isRecord(node)) continue;
    const { number, url } = node;
    const state = node.state === "OPEN" ? "open" : node.state === "MERGED" ? "merged" : void 0;
    if (typeof number !== "number" || typeof url !== "string" || state === void 0) continue;
    const draft = typeof node.isDraft === "boolean" ? { draft: node.isDraft } : {};
    pullRequests.push({ number, url, state, ...draft });
  }
  return pullRequests;
}
function readRepositoryName(repository) {
  const name = repository.nameWithOwner;
  return typeof name === "string" && name.length > 0 ? name : void 0;
}
function readParent2(value, repository) {
  if (repository === void 0 || !isRecord(value)) return void 0;
  const number = value.number;
  if (typeof number !== "number" || !Number.isInteger(number) || number <= 0) return void 0;
  const parentRepository = value.repository;
  if (!isRecord(parentRepository)) return void 0;
  const nameWithOwner = parentRepository.nameWithOwner;
  if (typeof nameWithOwner !== "string" || nameWithOwner.length === 0) return void 0;
  return nameWithOwner === repository ? `#${String(number)}` : `${nameWithOwner}#${String(number)}`;
}
function readRepository3(payload) {
  if (!isRecord(payload)) throw invalid3(problem("notObject", named("ghOutput")));
  const data = payload.data;
  if (!isRecord(data)) throw invalid3(missing(named("ghOutput"), "data"));
  const repository = data.repository;
  if (!isRecord(repository)) {
    throw new TrackerError("fetch-failed", { id: "error.repositoryNotVisible" });
  }
  return repository;
}
function readViewer(payload) {
  if (!isRecord(payload)) return null;
  const data = payload.data;
  if (!isRecord(data)) return null;
  return readLogin(data.viewer, "login");
}
function readIssues2(repository) {
  const issues = repository.issues;
  if (!isRecord(issues)) throw invalid3(missing(named("repository"), "issues"));
  return issues;
}
function readState5(value, number) {
  const normalized = typeof value === "string" ? value.toLowerCase() : value;
  if (normalized === "open") return "open";
  if (normalized === "closed") return "closed";
  throw invalid3(problem("invalid", ticketField(number, named("state"))));
}
function readLabels4(value) {
  if (!isRecord(value)) return [];
  const nodes = value.nodes;
  if (!Array.isArray(nodes)) return [];
  const labels = [];
  for (const node of nodes) {
    if (!isRecord(node)) continue;
    const name = node.name;
    if (typeof name === "string" && name.length > 0) labels.push(name);
  }
  return labels;
}
function readOpenBlockers(value) {
  if (value === void 0 || value === null) return 0;
  if (!isRecord(value)) throw invalid3(problem("notObject", "issueDependenciesSummary"));
  const blockedBy = value.blockedBy;
  if (blockedBy === void 0 || blockedBy === null) return 0;
  if (typeof blockedBy !== "number" || !Number.isFinite(blockedBy) || blockedBy < 0) {
    throw invalid3(problem("notCount", "issueDependenciesSummary.blockedBy"));
  }
  return blockedBy;
}
function readSubIssueCount(value) {
  if (!isRecord(value)) return void 0;
  const total = value.total;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return void 0;
  return total;
}
function readCommentTotal(value) {
  if (!isRecord(value)) return void 0;
  const total = value.totalCount;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return void 0;
  return total;
}
function readString4(value, field) {
  if (typeof value !== "string" || value.length === 0) {
    throw invalid3(problem("notText", field));
  }
  return value;
}
function readClosedAt3(value, number) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string" || value.length === 0) {
    throw invalid3(problem("invalid", ticketField(number, named("closedAt"))));
  }
  return value;
}
function parseJson7(output, message) {
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new TrackerError("fetch-failed", message, { cause: error });
  }
}
function invalid3(reason) {
  return new TrackerError("fetch-failed", { id: "error.badTickets", params: { reason } });
}
function parseIssueCore(output) {
  return readIssueCore(readIssuePayload(parseJson7(output, { id: "error.notJson", params: { source: "gh" } })));
}
function parseIssueDetailPage(output) {
  const issue = readIssuePayload(parseJson7(output, { id: "error.notJson", params: { source: "gh" } }));
  const pageInfo = readCommentPageInfo(issue.comments);
  const linkedPullRequests = readLinkedPullRequests2(issue.closedByPullRequestsReferences);
  return {
    ...readIssueCore(issue),
    ...linkedPullRequests.length === 0 ? {} : { linkedPullRequests },
    comments: readCommentNodes(issue.comments),
    hasNextPage: pageInfo.hasNextPage,
    endCursor: pageInfo.endCursor
  };
}
function readIssuePayload(payload) {
  if (!isRecord(payload)) throw invalidDetail(problem("notObject", named("ghOutput")));
  const data = payload.data;
  if (!isRecord(data)) throw invalidDetail(missing(named("ghOutput"), "data"));
  const repository = data.repository;
  if (!isRecord(repository)) {
    throw new TrackerError("fetch-failed", { id: "error.repositoryNotVisible" });
  }
  const issue = repository.issue;
  if (issue === null || issue === void 0) {
    throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" });
  }
  if (!isRecord(issue)) throw invalidDetail(problem("notObject", named("detail")));
  return issue;
}
function readIssueCore(issue) {
  const number = readPositiveInteger(issue.number);
  return {
    number,
    title: readRequiredString(issue.title, named("title")),
    body: typeof issue.body === "string" ? issue.body : "",
    state: readState5(issue.state, number),
    labels: readLabels4(issue.labels),
    author: readAuthor2(issue.author, AUTHOR_FIELDS),
    assignees: readUserNodes(issue.assignees),
    url: readOptionalString(issue.url),
    createdAt: readRequiredString(issue.createdAt, named("createdAt")),
    updatedAt: readRequiredString(issue.updatedAt, named("updatedAt"))
  };
}
function readUserNodes(value) {
  if (!isRecord(value)) return [];
  return readAuthors(value.nodes, AUTHOR_FIELDS);
}
function readCommentNodes(value) {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return [];
  const comments = [];
  for (const node of value.nodes) {
    if (!isRecord(node)) continue;
    const body = typeof node.body === "string" ? node.body : "";
    if (body.length === 0) continue;
    comments.push({
      author: readAuthor2(node.author, AUTHOR_FIELDS),
      body,
      createdAt: readOptionalString(node.createdAt)
    });
  }
  return sortCommentsByTime(comments);
}
function readCommentPageInfo(value) {
  if (!isRecord(value)) throw invalidDetail(missing(named("detail"), "comments"));
  const pageInfo = value.pageInfo;
  if (!isRecord(pageInfo)) throw invalidDetail(missing(named("comments"), "pageInfo"));
  const hasNextPage = pageInfo.hasNextPage;
  if (typeof hasNextPage !== "boolean") {
    throw invalidDetail(problem("notBoolean", "comments.pageInfo.hasNextPage"));
  }
  return { hasNextPage, endCursor: readOptionalString(pageInfo.endCursor) };
}
function readPositiveInteger(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw invalidDetail(problem("notPositive", named("number")));
  }
  return value;
}

// src/adapters/github/detail.ts
var COMMENT_PAGE_SIZE = 100;
var NOT_FOUND5 = /Could not resolve to an Issue/i;
var ISSUE_CORE_FIELDS = `number
        title
        body
        state
        url
        createdAt
        updatedAt
        labels(first: 50) { nodes { name } }
        author { ${GITHUB_USER_FIELDS} }
        assignees(first: 20) { nodes { ${GITHUB_USER_FIELDS} } }`;
var DETAIL_QUERY = `query ($owner: String!, $name: String!, $number: Int!, $comments: Int!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) {
      ${ISSUE_CORE_FIELDS}
      ${GITHUB_LINKED_PULL_REQUEST_FIELDS}
      comments(first: $comments, after: $cursor) {
        pageInfo { hasNextPage endCursor }
        nodes { body createdAt author { ${GITHUB_USER_FIELDS} } }
      }
    }
  }
}`;
var CURRENT_QUERY = `query ($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) {
      ${ISSUE_CORE_FIELDS}
    }
  }
}`;
async function readGithubDetail(deps, workspaceRoot, reference) {
  const { repository, run } = await openRepository(deps, workspaceRoot);
  return readDetailWithRepository(run, workspaceRoot, repository, reference);
}
async function readDetailWithRepository(run, workspaceRoot, repository, reference) {
  const number = requireTicketNumber(reference);
  const first = parseIssueDetailPage(
    await callGhDetail(run, workspaceRoot, detailArgs(repository, number, null))
  );
  const comments = [...first.comments];
  let cursor = first.endCursor;
  let hasNextPage = first.hasNextPage;
  while (hasNextPage) {
    if (cursor === null) {
      throw new TrackerError("fetch-failed", { id: "error.commentsNoCursor" });
    }
    const next = parseIssueDetailPage(
      await callGhDetail(run, workspaceRoot, detailArgs(repository, number, cursor))
    );
    comments.push(...next.comments);
    if (next.hasNextPage && next.endCursor === cursor) {
      throw new TrackerError("fetch-failed", { id: "error.commentsStuckCursor" });
    }
    cursor = next.endCursor;
    hasNextPage = next.hasNextPage;
  }
  return { ...detailOf(first, reference), comments: sortCommentsByTime(comments) };
}
async function applyGithubChanges(deps, workspaceRoot, reference, patch) {
  const number = requireTicketNumber(reference);
  const { repository, run } = await openRepository(deps, workspaceRoot);
  const repoArgs = ["--repo", repositoryLabel(repository)];
  const current = await readCurrentValues(run, workspaceRoot, repository, reference);
  if (patch.labels !== void 0) {
    const diff = planSetChange(current.labels, patch.labels);
    await editIssue(run, workspaceRoot, number, repoArgs, [
      ...diff.add.flatMap((label) => ["--add-label", label]),
      ...diff.remove.flatMap((label) => ["--remove-label", label])
    ]);
  }
  const assignees = assigneeChange(
    current.assignees.map((user) => user.login),
    patch
  );
  if (!isEmptyDiff(assignees)) {
    await editIssue(run, workspaceRoot, number, repoArgs, [
      ...assignees.add.flatMap((login) => ["--add-assignee", login]),
      ...assignees.remove.flatMap((login) => ["--remove-assignee", login])
    ]);
  }
  if (patch.state !== void 0 && patch.state !== current.state) {
    const command = patch.state === "closed" ? "close" : "reopen";
    await callGhDetail(run, workspaceRoot, ["issue", command, String(number), ...repoArgs]);
  }
}
async function readCurrentValues(run, workspaceRoot, repository, reference) {
  const number = requireTicketNumber(reference);
  const args = [
    "api",
    "graphql",
    "-f",
    `query=${CURRENT_QUERY}`,
    "-f",
    `owner=${repository.owner}`,
    "-f",
    `name=${repository.name}`,
    "-F",
    `number=${String(number)}`
  ];
  return parseIssueCore(await callGhDetail(run, workspaceRoot, args));
}
function detailArgs(repository, number, cursor) {
  const args = [
    "api",
    "graphql",
    "-f",
    `query=${DETAIL_QUERY}`,
    "-f",
    `owner=${repository.owner}`,
    "-f",
    `name=${repository.name}`,
    "-F",
    `number=${String(number)}`,
    "-F",
    `comments=${String(COMMENT_PAGE_SIZE)}`
  ];
  return cursor === null ? args : [...args, "-f", `cursor=${cursor}`];
}
function detailOf(page, reference) {
  return {
    ref: reference.ref,
    number: page.number,
    title: page.title,
    state: page.state,
    author: page.author,
    body: page.body,
    labels: page.labels,
    assignees: page.assignees,
    comments: [],
    url: page.url,
    ...page.linkedPullRequests === void 0 ? {} : { linkedPullRequests: page.linkedPullRequests },
    createdAt: page.createdAt,
    updatedAt: page.updatedAt
  };
}
function assigneeChange(current, patch) {
  if (patch.assignees === void 0 && patch.assignSelf !== true) {
    return { add: [], remove: [] };
  }
  return planSetChange(current, patch.assignees, patch.assignSelf === true ? "@me" : null);
}
async function editIssue(run, workspaceRoot, number, repoArgs, flags) {
  if (flags.length === 0) return;
  await callGhDetail(run, workspaceRoot, ["issue", "edit", String(number), ...flags, ...repoArgs]);
}
async function callGhDetail(run, workspaceRoot, args) {
  try {
    return await callGh(run, workspaceRoot, args);
  } catch (error) {
    if (error instanceof TrackerError && error.cause instanceof CommandError && NOT_FOUND5.test(error.cause.stderr)) {
      throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" }, {
        cause: error
      });
    }
    throw error;
  }
}

// src/adapters/github/relationships.ts
var fields = "number title state repository { nameWithOwner }";
var connections = ["subIssues", "blockedBy", "blocking"];
function endpoint(value, repo) {
  if (!isRecord(value) || !isRecord(value.repository)) return;
  const name = value.repository.nameWithOwner;
  const n = value.number;
  if (typeof name !== "string" || !/^[\w.-]+\/[\w.-]+$/.test(name) || typeof n !== "number" || !Number.isInteger(n) || n <= 0 || n > 2147483647) return;
  const local = name.toLowerCase() === repo.toLowerCase();
  const ref = (local ? "" : name.toLowerCase()) + "#" + n;
  const node = typeof value.title === "string" && (value.state === "OPEN" || value.state === "CLOSED") ? { ref, title: value.title, state: value.state === "OPEN" ? "open" : "closed" } : void 0;
  return { ref, local, n, node };
}
async function readRelationships(deps, root, start) {
  const { repository, run } = await openRepository(deps, root);
  const repo = repositoryLabel(repository);
  const startRef = "#" + start;
  const nodes = /* @__PURE__ */ new Map();
  const edges = /* @__PURE__ */ new Map();
  const reasons = /* @__PURE__ */ new Set();
  const unresolved = /* @__PURE__ */ new Set();
  const queue = [start];
  const seen = new Set(queue);
  function link(current, field, value) {
    const target = endpoint(value, repo);
    if (!target) {
      reasons.add("unavailable");
      return;
    }
    const incoming = field === "parent" || field === "blockedBy";
    const kind = field === "parent" || field === "subIssues" ? "parent" : "blocks";
    const from = incoming ? target.ref : current;
    const to = incoming ? current : target.ref;
    edges.set([kind, from, to].join(" "), { kind, from, to });
    if (!target.local || !target.node) {
      reasons.add(target.local ? "unavailable" : "external");
      unresolved.add(target.ref);
    } else if (!seen.has(target.n)) {
      seen.add(target.n);
      nodes.set(target.ref, target.node);
      queue.push(target.n);
    }
  }
  async function expand(number) {
    const ref = "#" + number;
    const cursors = /* @__PURE__ */ new Map();
    for (const key of connections) cursors.set(key, /* @__PURE__ */ new Set());
    let first = true;
    while (cursors.size) {
      const query = buildQuery(first, cursors);
      const args = [
        "api",
        "graphql",
        "-f",
        "query=" + query,
        "-f",
        "owner=" + repository.owner,
        "-f",
        "name=" + repository.name,
        "-F",
        "number=" + number
      ];
      const { issue, failure: failure7 } = await readPage(run, root, args, reasons);
      const node = endpoint(issue, repo)?.node;
      if (!issue || !node || node.ref !== ref) {
        if (first && number === start) throw failure7 ?? mapGhError(void 0);
        reasons.add(first ? "unavailable" : "truncated");
        return;
      }
      nodes.set(ref, node);
      if (first && issue.parent !== null) link(ref, "parent", issue.parent);
      first = false;
      for (const [key, history] of cursors) {
        const page = isRecord(issue[key]) ? issue[key] : void 0;
        if (Array.isArray(page?.nodes)) {
          for (const value of page.nodes) link(ref, key, value);
        } else reasons.add("truncated");
        const info = isRecord(page?.pageInfo) ? page.pageInfo : void 0;
        const cursor = info?.endCursor;
        if (info?.hasNextPage === true && typeof cursor === "string" && cursor && !history.has(cursor)) {
          history.add(cursor);
        } else {
          if (info?.hasNextPage !== false) reasons.add("truncated");
          cursors.delete(key);
        }
      }
    }
  }
  for (let i = 0; i < queue.length; ) {
    const batch = queue.slice(i, i + 4);
    i += batch.length;
    await Promise.all(batch.map(expand));
  }
  return {
    startRef,
    nodes: [...nodes.values()],
    edges: [...edges.values()],
    unresolvedRefs: [...unresolved].filter((ref) => !nodes.has(ref)),
    coverage: { status: reasons.size ? "partial" : "complete", reasons: [...reasons] }
  };
}
function buildQuery(first, cursors) {
  const selection = Array.from(cursors, ([key, history]) => {
    const cursor = history.size ? Array.from(history).at(-1) : void 0;
    const after = cursor ? ", after:" + JSON.stringify(cursor) : "";
    return `${key}(first:100${after}) { nodes { ${fields} } pageInfo { hasNextPage endCursor } }`;
  });
  return `query($owner:String!, $name:String!, $number:Int!) {
    repository(owner:$owner, name:$name) { issue(number:$number) {
      ${fields} ${first ? "parent { " + fields + " }" : ""} ${selection.join(" ")}
    } }
  }`;
}
function reasonFor(message) {
  if (/rate[_ -]?limit|HTTP 429/i.test(message)) return "rate-limited";
  if (/forbidden|denied|unauth|not accessible|HTTP 40[13]|bad credentials/i.test(message)) return "denied";
  if (/not[_ -]?found/i.test(message)) return "unavailable";
  return "truncated";
}
async function readPage(run, root, args, reasons) {
  let raw;
  let failure7;
  try {
    raw = (await run("gh", args, { cwd: root })).stdout;
  } catch (error) {
    failure7 = mapGhError(error);
    raw = error instanceof CommandError ? error.stdout : "";
    if (error instanceof CommandError && error.stderr) reasons.add(reasonFor(error.stderr));
    else reasons.add("truncated");
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return { issue: void 0, failure: failure7 ?? mapGhError(void 0) };
  }
  const errors = isRecord(body) && Array.isArray(body.errors) ? body.errors : [];
  const codes = errors.map((error) => reasonFor(JSON.stringify(error)));
  for (const code of codes) reasons.add(code);
  const data = isRecord(body) ? body.data : void 0;
  const repo = isRecord(data) ? data.repository : void 0;
  const issue = isRecord(repo) ? repo.issue : void 0;
  if (issue === null && (!failure7 && !codes.length || codes.length && codes.every((code) => code === "unavailable"))) {
    failure7 = new TrackerError("ticket-not-found", { id: "error.ticket-not-found" });
  }
  return { issue: isRecord(issue) ? issue : void 0, failure: failure7 };
}

// src/adapters/github/options.ts
async function readGithubOptions(deps, workspaceRoot) {
  const { repository, run } = await openRepository(deps, workspaceRoot);
  const repo = repositoryLabel(repository);
  const [labelsOutput, assigneesOutput] = await Promise.all([
    callGh(run, workspaceRoot, [
      "label",
      "list",
      "--repo",
      repo,
      "--json",
      "name,color,description",
      "--limit",
      "1000"
    ]),
    callGh(run, workspaceRoot, ["api", `repos/${repo}/assignees`, "--paginate", "--slurp"])
  ]);
  return {
    labels: parseLabels2(labelsOutput),
    assignees: parseAssignees(assigneesOutput)
  };
}
function parseLabels2(output) {
  const payload = parseJson8(output, named("labels"));
  if (!Array.isArray(payload)) throw invalidOptions2(problem("notArray", named("labels")));
  const labels = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    const name = readOptionalString(entry.name);
    if (name === null) continue;
    labels.push({
      name,
      color: normalizeLabelColor(entry.color),
      description: readOptionalString(entry.description)
    });
  }
  return dedupeBy(labels, (label) => label.name);
}
function parseAssignees(output) {
  const payload = parseJson8(output, named("assignees"));
  if (!Array.isArray(payload)) throw invalidOptions2(problem("notArray", named("assignees")));
  const users = payload.flatMap(
    (page) => Array.isArray(page) ? page : []
  );
  const assignees = [];
  for (const entry of users) {
    if (!isRecord(entry)) continue;
    const username = readOptionalString(entry.login);
    if (username === null) continue;
    assignees.push({ username, name: null });
  }
  return dedupeBy(assignees, (assignee) => assignee.username);
}
function parseJson8(output, field) {
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "GitHub", field } }, {
      cause: error
    });
  }
}
function invalidOptions2(reason) {
  return new TrackerError("fetch-failed", { id: "error.badOptions", params: { reason } });
}

// src/adapters/github/tracker.ts
var DEFAULT_LIMIT = 100;
var ISSUE_NODES = `nodes {
        number
        title
        bodyText
        state
        stateReason
        viewerCanLabel
        url
        createdAt
        updatedAt
        closedAt
        comments { totalCount }
        labels(first: 50) { nodes { name } }
        author { ${GITHUB_USER_FIELDS} }
        assignees(first: 10) { nodes { ${GITHUB_USER_FIELDS} } }
        issueDependenciesSummary { blockedBy }
        subIssuesSummary { total }
        parent { number repository { nameWithOwner } }
        ${GITHUB_LINKED_PULL_REQUEST_FIELDS}
      }`;
var ISSUE_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $after: String) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    nameWithOwner
    latest: issues(first: 1, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes { updatedAt }
    }
    issues(first: $limit, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      ${ISSUE_NODES}
    }
  }
}`;
var LINKED_SELECTION = `pageInfo { hasNextPage endCursor }
      nodes { number issueDependenciesSummary { blockedBy } ${GITHUB_LINKED_PULL_REQUEST_FIELDS} }`;
var LINKED_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $after: String!) {
  repository(owner: $owner, name: $name) {
    linked: issues(first: $limit, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      ${LINKED_SELECTION}
    }
  }
}`;
var CHANGES_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $since: DateTime!) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    nameWithOwner
    repositoryTotal: issues(first: 1) { totalCount }
    latest: issues(first: 1, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes { updatedAt }
    }
    issues(first: $limit, orderBy: { field: UPDATED_AT, direction: DESC }, filterBy: { since: $since }) {
      pageInfo { hasNextPage }
      ${ISSUE_NODES}
    }
    linked: issues(first: $limit, orderBy: { field: UPDATED_AT, direction: DESC }) {
      ${LINKED_SELECTION}
    }
  }
}`;
function createGithubTracker(deps) {
  const cleanup = createLabelCleanup();
  const limit = normalizeLimit(deps.limit ?? DEFAULT_LIMIT);
  return {
    async fetchSnapshot(workspaceRoot, page) {
      const { repository, run } = await openRepository(deps, workspaceRoot);
      const tickets = await readTickets(run, workspaceRoot, repository, limit, page?.cursor);
      const nextCursor = tickets.nextCursor;
      return {
        repository: repositoryLabel(repository),
        fetchedAt: deps.now(),
        loaded: tickets.tickets.length,
        total: tickets.total,
        tickets: await cleanup(run, workspaceRoot, repository, tickets.tickets),
        viewer: tickets.viewer,
        // GitHub 的子工单是原生父子关系。
        hierarchy: "native",
        revision: tickets.revision,
        // 还有下一页时给出游标；这份快照只覆盖到这一页。
        ...nextCursor === void 0 ? {} : { nextCursor }
      };
    },
    async fetchChanges(workspaceRoot, since, loaded = 0) {
      const { repository, run } = await openRepository(deps, workspaceRoot);
      const changes = await readChanges(run, workspaceRoot, repository, limit, since);
      const reread = changes.linked === void 0 || changes.truncated ? void 0 : await readLinkedPages(
        run,
        workspaceRoot,
        repository,
        limit,
        changes.linked,
        loaded + changes.tickets.length
      );
      return {
        ...reread,
        tickets: await cleanup(run, workspaceRoot, repository, changes.tickets),
        truncated: changes.truncated,
        viewer: changes.viewer,
        hierarchy: "native",
        revision: changes.revision,
        ...changes.total === void 0 ? {} : { total: changes.total }
      };
    },
    fetchDetail: (workspaceRoot, reference) => readGithubDetail(deps, workspaceRoot, reference),
    fetchRelationships: (root, number) => readRelationships(deps, root, number),
    updateTicket: (workspaceRoot, reference, patch) => applyGithubChanges(deps, workspaceRoot, reference, patch),
    fetchOptions: (workspaceRoot) => readGithubOptions(deps, workspaceRoot),
    canDeleteTickets: (workspaceRoot) => readGithubDeletePermission(deps, workspaceRoot),
    deleteTicket: (workspaceRoot, reference) => deleteGithubTicket(deps, workspaceRoot, reference)
  };
}
async function readTickets(run, workspaceRoot, repository, limit, cursor) {
  const args = [
    "api",
    "graphql",
    "-f",
    `query=${ISSUE_QUERY}`,
    "-f",
    `owner=${repository.owner}`,
    "-f",
    `name=${repository.name}`,
    "-F",
    `limit=${String(limit)}`,
    ...cursor === void 0 ? [] : ["-f", `after=${cursor}`]
  ];
  return parseIssueGraphql(await callGh(run, workspaceRoot, args));
}
async function readChanges(run, workspaceRoot, repository, limit, since) {
  if (!Number.isFinite(since)) {
    throw new TrackerError("fetch-failed", { id: "error.badSince" });
  }
  const args = [
    "api",
    "graphql",
    "-f",
    `query=${CHANGES_QUERY}`,
    "-f",
    `owner=${repository.owner}`,
    "-f",
    `name=${repository.name}`,
    "-F",
    `limit=${String(limit)}`,
    "-f",
    `since=${new Date(since).toISOString()}`
  ];
  return parseIssueChangesGraphql(await callGh(run, workspaceRoot, args));
}
async function readLinkedPages(run, workspaceRoot, repository, limit, first, wanted) {
  const links = new Map(first.links);
  const openBlockers = new Map(first.openBlockers);
  let cursor = first.nextCursor;
  while (cursor !== void 0 && links.size < wanted) {
    const page = parseLinkedGraphql(
      await callGh(run, workspaceRoot, [
        "api",
        "graphql",
        "-f",
        `query=${LINKED_QUERY}`,
        "-f",
        `owner=${repository.owner}`,
        "-f",
        `name=${repository.name}`,
        "-F",
        `limit=${String(limit)}`,
        "-f",
        `after=${cursor}`
      ])
    );
    for (const [ref, pullRequests] of page.links) links.set(ref, pullRequests);
    for (const [ref, count] of page.openBlockers) openBlockers.set(ref, count);
    cursor = page.nextCursor === cursor ? void 0 : page.nextCursor;
  }
  return { linkedPullRequests: links, openBlockers };
}
function normalizeLimit(limit) {
  if (!Number.isFinite(limit)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(Math.trunc(limit), DEFAULT_LIMIT));
}
function createLabelCleanup() {
  const pending = /* @__PURE__ */ new Map();
  const active = new Set(TRIAGE_LABELS.filter((label) => label !== TRACKER_LABELS.wontfix));
  return async (run, root, repository, rows) => {
    const repo = repositoryLabel(repository);
    const tickets = [];
    const jobs = [];
    for (const { canCleanCompletedLabels, ...ticket } of rows) {
      const index = tickets.push(ticket) - 1;
      const number = ticket.number;
      if (!canCleanCompletedLabels || number === null || ticket.labels.includes(TRACKER_LABELS.wontfix)) continue;
      const remove2 = ticket.labels.filter((label) => active.has(label));
      if (remove2.length === 0) continue;
      jobs.push(async () => {
        const key = JSON.stringify([repo, number, ticket.updatedAt, remove2]);
        let edit = pending.get(key);
        if (!edit) {
          edit = editIssue(
            run,
            root,
            number,
            ["--repo", repo],
            remove2.flatMap((label) => ["--remove-label", label])
          ).finally(() => pending.delete(key));
          pending.set(key, edit);
        }
        try {
          await edit;
          tickets[index] = { ...ticket, labels: ticket.labels.filter((label) => !active.has(label)) };
        } catch {
        }
      });
    }
    for (let i = 0; i < jobs.length; i += 4) {
      await Promise.all(jobs.slice(i, i + 4).map((job) => job()));
    }
    return tickets;
  };
}

// src/adapters/gitlab/shared.ts
async function readProjectAddress(run, workspaceRoot) {
  let output;
  try {
    output = (await run("git", ["remote", "-v"], { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.gitRemoteNoRepository", params: { backend: "GitLab" } }, {
      cause: error
    });
  }
  const address = pickRemoteAddress(parseRemotes(output));
  if (address === void 0) {
    throw new TrackerError("fetch-failed", { id: "error.originNotBackend", params: { backend: "GitLab" } });
  }
  return { path: address.path, host: address.host };
}
async function readProjectPath(run, workspaceRoot) {
  return (await readProjectAddress(run, workspaceRoot)).path;
}
async function callGlabApi(run, workspaceRoot, endpoint2) {
  return callGlab(run, workspaceRoot, ["api", endpoint2]);
}
async function callGlab(run, workspaceRoot, args) {
  try {
    return (await run("glab", args, { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw mapGlabError(error);
  }
}
function projectEndpoint(project) {
  return `projects/${encodeProjectPath(project)}`;
}
function mapGlabError(error) {
  if (error instanceof CommandError) {
    if (error.kind === "not-found") {
      return new TrackerError(
        "glab-missing",
        { id: "error.glab-missing" },
        { cause: error }
      );
    }
    if (isAuthenticationFailure2(error.stderr)) {
      return new TrackerError(
        "glab-unauthenticated",
        { id: "error.glab-unauthenticated" },
        { cause: error }
      );
    }
    return new TrackerError(
      "fetch-failed",
      { id: "error.readFailedWith", params: { backend: "GitLab", detail: commandFailureDetail(error) } },
      {
        cause: error
      }
    );
  }
  return new TrackerError("fetch-failed", { id: "error.readFailed", params: { backend: "GitLab" } }, { cause: error });
}
function isAuthenticationFailure2(stderr) {
  return /glab auth login|not logged in|no token|token.*(?:expired|invalid)|authentication failed|bad credentials|HTTP 401|Unauthorized/i.test(
    stderr
  );
}

// src/adapters/gitlab/delete.ts
var OWNER_ACCESS_LEVEL = 50;
var NOT_FOUND6 = /404 Not Found|404 page not found|Not Found/i;
var NO_PERMISSION2 = /HTTP 403|403 Forbidden|Forbidden|permission|not allowed/i;
async function readGitlabDeletePermission(deps, workspaceRoot) {
  const project = await readProjectPath(deps.run, workspaceRoot);
  const payload = parseJson9(
    await callGlabApi(deps.run, workspaceRoot, projectEndpoint(project)),
    named("projectPermission")
  );
  if (!isRecord(payload)) throw invalidPermission2(problem("notObject", named("projectPermission")));
  const highest = highestAccessLevel(payload.permissions);
  if (highest !== null && highest >= OWNER_ACCESS_LEVEL) return true;
  const user = parseJson9(await callGlabApi(deps.run, workspaceRoot, "user"), named("currentUser"));
  return isRecord(user) && user.is_admin === true;
}
async function deleteGitlabTicket(deps, workspaceRoot, reference) {
  const iid = requireTicketNumber(reference);
  const project = await readProjectPath(deps.run, workspaceRoot);
  const endpoint2 = `${projectEndpoint(project)}/issues/${String(iid)}`;
  try {
    await callGlab(deps.run, workspaceRoot, ["api", "--method", "DELETE", endpoint2]);
  } catch (error) {
    throw mapDeleteError2(error);
  }
}
function highestAccessLevel(permissions) {
  if (!isRecord(permissions)) return null;
  const project = accessLevel(permissions.project_access);
  const group = accessLevel(permissions.group_access);
  if (project === null) return group;
  if (group === null) return project;
  return Math.max(project, group);
}
function accessLevel(value) {
  if (!isRecord(value)) return null;
  const level = value.access_level;
  return typeof level === "number" && Number.isFinite(level) ? level : null;
}
function mapDeleteError2(error) {
  const stderr = commandStderr2(error);
  if (NOT_FOUND6.test(stderr)) {
    return new TrackerError("ticket-not-found", { id: "error.ticket-not-found" }, {
      cause: error
    });
  }
  if (NO_PERMISSION2.test(stderr)) {
    return new TrackerError(
      "fetch-failed",
      { id: "error.deleteDenied.gitlab" },
      { cause: error }
    );
  }
  return error;
}
function commandStderr2(error) {
  return error instanceof TrackerError && error.cause instanceof CommandError ? error.cause.stderr : "";
}
function parseJson9(body, field) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "GitLab", field } }, {
      cause: error
    });
  }
}
function invalidPermission2(reason) {
  return new TrackerError("fetch-failed", { id: "error.badPermission", params: { reason } });
}

// src/adapters/gitlab/uploads.ts
import { Buffer as Buffer2 } from "node:buffer";
var MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
var MAX_TOTAL_UPLOAD_BYTES = 12 * 1024 * 1024;
var IMAGE_TOKEN = /!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))*)\)/g;
function createUploadInliner(deps) {
  const maxBytes = deps.maxBytes ?? MAX_UPLOAD_BYTES;
  const maxTotalBytes = deps.maxTotalBytes ?? MAX_TOTAL_UPLOAD_BYTES;
  const outcomes = /* @__PURE__ */ new Map();
  const base = readInstanceBase(deps.instanceUrl);
  let usedBytes = 0;
  async function fetchOutcome(ref) {
    const fallbackUrl = uploadUrl(deps.instanceUrl, deps.project, ref);
    try {
      const output = await deps.run("glab", ["api", uploadEndpoint(deps.project, ref)], {
        cwd: deps.workspaceRoot
      });
      const bytes = output.stdout;
      if (bytes.byteLength > maxBytes) return { dataUrl: null, fallbackUrl };
      const mime = imageMime(bytes);
      if (mime === null) return { dataUrl: null, fallbackUrl };
      if (usedBytes + bytes.byteLength > maxTotalBytes) return { dataUrl: null, fallbackUrl };
      usedBytes += bytes.byteLength;
      return {
        dataUrl: `data:${mime};base64,${Buffer2.from(bytes).toString("base64")}`,
        fallbackUrl
      };
    } catch {
      return { dataUrl: null, fallbackUrl };
    }
  }
  async function replacementFor(token, alt, raw) {
    const ref = base === null ? null : resolveUpload(raw, base, deps.project);
    if (ref === null) return token;
    const key = `${ref.secret}\0${ref.filename}`;
    let outcome = outcomes.get(key);
    if (outcome === void 0) {
      outcome = await fetchOutcome(ref);
      outcomes.set(key, outcome);
    }
    if (outcome.dataUrl !== null) return `![${alt}](${outcome.dataUrl})`;
    const label = alt.trim().length === 0 ? ref.filename : alt;
    return `[${label}](${outcome.fallbackUrl})`;
  }
  async function inlineLine(line) {
    const matches = [...line.matchAll(IMAGE_TOKEN)];
    if (matches.length === 0) return line;
    const parts = [];
    let cursor = 0;
    for (const match of matches) {
      const index = match.index ?? 0;
      const token = match[0];
      const alt = match[1] ?? "";
      const raw = (match[2] ?? "").trim();
      parts.push(line.slice(cursor, index), await replacementFor(token, alt, raw));
      cursor = index + token.length;
    }
    parts.push(line.slice(cursor));
    return parts.join("");
  }
  return {
    async inline(markdown) {
      const lines = markdown.split("\n");
      const out = [];
      let inFence = false;
      for (const line of lines) {
        if (/^\s*```/.test(line)) {
          inFence = !inFence;
          out.push(line);
          continue;
        }
        out.push(inFence ? line : await inlineLine(line));
      }
      return out.join("\n");
    }
  };
}
function readInstanceBase(instanceUrl) {
  let url;
  try {
    url = new URL(instanceUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  return { origin: url.origin, path: url.pathname.replace(/\/+$/, "") };
}
function resolveUpload(raw, base, project) {
  const relative2 = /^\/uploads\/([^/?#]+)\/([^/?#]+)$/.exec(raw);
  if (relative2 !== null) return readRef(relative2[1], relative2[2]);
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username !== "" || url.password !== "") return null;
  if (url.origin !== base.origin) return null;
  if (url.search !== "" || url.hash !== "") return null;
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  const prefix = `${base.path}/${project}/uploads/`;
  if (!pathname.startsWith(prefix)) return null;
  const segments = pathname.slice(prefix.length).split("/");
  if (segments.length !== 2) return null;
  return readRef(segments[0], segments[1]);
}
function readRef(secret, filename) {
  if (!isSafeSegment(secret) || !isSafeSegment(filename)) return null;
  return { secret, filename };
}
function isSafeSegment(value) {
  if (value === void 0 || value.length === 0) return false;
  if (value === "." || value === "..") return false;
  return !/[/\\?#\s]/.test(value);
}
function uploadEndpoint(project, ref) {
  return `${projectEndpoint(project)}/uploads/${encodeURIComponent(ref.secret)}/${encodeURIComponent(ref.filename)}`;
}
function uploadUrl(instanceUrl, project, ref) {
  const base = instanceUrl.replace(/\/+$/, "");
  const path = project.split("/").map(encodeURIComponent).join("/");
  return `${base}/${path}/uploads/${encodeURIComponent(ref.secret)}/${encodeURIComponent(ref.filename)}`;
}
function imageMime(bytes) {
  if (hasSignature(bytes, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
  if (hasSignature(bytes, [255, 216, 255])) return "image/jpeg";
  if (hasSignature(bytes, [71, 73, 70, 56])) return "image/gif";
  if (hasAscii(bytes, 0, "RIFF") && hasAscii(bytes, 8, "WEBP")) return "image/webp";
  if (hasSignature(bytes, [66, 77])) return "image/bmp";
  return null;
}
function hasSignature(bytes, signature) {
  if (bytes.byteLength < signature.length) return false;
  return signature.every((value, index) => bytes[index] === value);
}
function hasAscii(bytes, offset, text) {
  if (bytes.byteLength < offset + text.length) return false;
  for (let index = 0; index < text.length; index += 1) {
    if (bytes[offset + index] !== text.charCodeAt(index)) return false;
  }
  return true;
}

// src/adapters/gitlab/detail.ts
var NOT_FOUND7 = /404 Not Found|404 page not found|Not Found/i;
async function readGitlabDetail(deps, workspaceRoot, reference) {
  const iid = requireTicketNumber(reference);
  const address = await readProjectAddress(deps.run, workspaceRoot);
  const issue = await readIssue2(deps, workspaceRoot, address.path, iid);
  const comments = await readNotes(deps, workspaceRoot, address.path, iid);
  const inliner = deps.runBinary === void 0 ? null : createUploadInliner({
    run: deps.runBinary,
    workspaceRoot,
    instanceUrl: instanceBaseUrl(issue.url, address.host, address.path),
    project: address.path
  });
  return {
    ref: reference.ref,
    number: iid,
    title: issue.title,
    state: issue.state,
    author: issue.author,
    body: inliner === null ? issue.body : await inliner.inline(issue.body),
    labels: issue.labels,
    assignees: issue.assignees,
    comments: inliner === null ? comments : await inlineComments(inliner, comments),
    url: issue.url,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt
  };
}
async function inlineComments(inliner, comments) {
  const out = [];
  for (const comment of comments) {
    out.push({ ...comment, body: await inliner.inline(comment.body) });
  }
  return out;
}
function instanceBaseUrl(url, host, project) {
  if (url !== null) {
    try {
      const parsed = new URL(url);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.username === "" && parsed.password === "") {
        const marker = `/${project}/`;
        const index = parsed.pathname.indexOf(marker);
        const prefix = index < 0 ? "" : parsed.pathname.slice(0, index);
        return `${parsed.origin}${prefix}`;
      }
    } catch {
    }
  }
  return `https://${host}`;
}
async function applyGitlabChanges(deps, workspaceRoot, reference, patch) {
  const iid = requireTicketNumber(reference);
  const project = await readProjectPath(deps.run, workspaceRoot);
  const current = await readIssue2(deps, workspaceRoot, project, iid);
  if (patch.labels !== void 0) {
    const diff = planSetChange(current.labels, patch.labels);
    if (!isEmptyDiff(diff)) {
      await callGlab(deps.run, workspaceRoot, [
        "issue",
        "update",
        String(iid),
        ...diff.add.length === 0 ? [] : ["--label", diff.add.join(",")],
        ...diff.remove.length === 0 ? [] : ["--unlabel", diff.remove.join(",")]
      ]);
    }
  }
  if (patch.assignees !== void 0 || patch.assignSelf === true) {
    const self = patch.assignSelf === true ? await readCurrentUsername(deps.run, workspaceRoot) : null;
    await updateAssignees(deps, workspaceRoot, iid, current.assignees, patch, self);
  }
  if (patch.state !== void 0 && patch.state !== current.state) {
    await callGlab(deps.run, workspaceRoot, [
      "issue",
      patch.state === "closed" ? "close" : "reopen",
      String(iid)
    ]);
  }
}
async function updateAssignees(deps, workspaceRoot, iid, currentUsers, patch, self) {
  const current = currentUsers.map((user) => user.login);
  const target = resolveTargetSet(current, patch.assignees, self);
  const assigneeArgs = target.length > 0 ? ["--assignee", target.join(",")] : current.flatMap((username) => ["--assignee", `!${username}`]);
  if (assigneeArgs.length === 0) return;
  await callGlab(deps.run, workspaceRoot, ["issue", "update", String(iid), ...assigneeArgs]);
}
async function readIssue2(deps, workspaceRoot, project, iid) {
  const endpoint2 = `${projectEndpoint(project)}/issues/${String(iid)}`;
  return parseIssue4(await callGlabForDetail(deps.run, workspaceRoot, endpoint2));
}
async function readNotes(deps, workspaceRoot, project, iid) {
  const comments = [];
  for (let page = 1; ; page += 1) {
    const endpoint2 = `${projectEndpoint(project)}/issues/${String(iid)}/notes?per_page=${String(deps.pageSize)}&page=${String(page)}`;
    const parsed = parseNotesPage(await callGlabForDetail(deps.run, workspaceRoot, endpoint2));
    comments.push(...parsed.comments);
    if (parsed.received < deps.pageSize) break;
  }
  return sortCommentsByTime(comments);
}
async function readCurrentUsername(run, workspaceRoot) {
  const username = parseCurrentUsername(await callGlabApi(run, workspaceRoot, "user"));
  if (username === null) throw invalidDetail(missing(named("currentUser"), "username"));
  return username;
}
async function callGlabForDetail(run, workspaceRoot, endpoint2) {
  try {
    return await callGlabApi(run, workspaceRoot, endpoint2);
  } catch (error) {
    if (error instanceof TrackerError && error.cause instanceof CommandError && NOT_FOUND7.test(error.cause.stderr)) {
      throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" }, {
        cause: error
      });
    }
    throw error;
  }
}
function parseIssue4(output) {
  const payload = parseJson10(output);
  if (!isRecord(payload)) throw invalidDetail(problem("notObject", named("detail")));
  return {
    title: readRequiredString(payload.title, named("title")),
    state: readState6(payload.state),
    author: readAuthor2(payload.author, GITLAB_AUTHOR_FIELDS),
    body: typeof payload.description === "string" ? payload.description : "",
    labels: readNameList(payload.labels),
    assignees: readAuthors(payload.assignees, GITLAB_AUTHOR_FIELDS),
    url: readOptionalString(payload.web_url),
    createdAt: readRequiredString(payload.created_at, named("createdAt")),
    updatedAt: readRequiredString(payload.updated_at, named("updatedAt"))
  };
}
function parseNotesPage(output) {
  const payload = parseJson10(output);
  if (!Array.isArray(payload)) throw invalidDetail(problem("notArray", named("comments")));
  const comments = [];
  for (const note of payload) {
    if (!isRecord(note)) continue;
    if (note.system === true) continue;
    const body = typeof note.body === "string" ? note.body : "";
    if (body.length === 0) continue;
    comments.push({
      author: readAuthor2(note.author, GITLAB_AUTHOR_FIELDS),
      body,
      createdAt: readOptionalString(note.created_at)
    });
  }
  return { comments, received: payload.length };
}
function readState6(value) {
  if (value === "opened") return "open";
  if (value === "closed") return "closed";
  throw invalidDetail({ id: "error.reason.notState", params: { field: named("state"), open: "opened", closed: "closed" } });
}
function parseJson10(output) {
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.notJson", params: { source: "GitLab" } }, { cause: error });
  }
}

// src/adapters/gitlab/options.ts
async function readGitlabOptions(deps, workspaceRoot) {
  const project = await readProjectPath(deps.run, workspaceRoot);
  const base = projectEndpoint(project);
  return {
    labels: await readPages(deps, workspaceRoot, `${base}/labels`, parseLabels3),
    assignees: await readPages(deps, workspaceRoot, `${base}/members/all`, parseMembers)
  };
}
async function readPages(deps, workspaceRoot, endpoint2, parse) {
  const items = [];
  for (let page = 1; ; page += 1) {
    const url = `${endpoint2}?per_page=${String(deps.pageSize)}&page=${String(page)}`;
    const parsed = parse(await callGlabApi(deps.run, workspaceRoot, url));
    items.push(...parsed.items);
    if (parsed.received < deps.pageSize) return items;
  }
}
function parseLabels3(body) {
  const payload = parseJson11(body, named("labels"));
  if (!Array.isArray(payload)) throw invalidOptions3(problem("notArray", named("labels")));
  const labels = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    const name = readOptionalString(entry.name);
    if (name === null) continue;
    labels.push({
      name,
      color: normalizeLabelColor(entry.color),
      description: readOptionalString(entry.description)
    });
  }
  return { items: dedupeBy(labels, (label) => label.name), received: payload.length };
}
function parseMembers(body) {
  const payload = parseJson11(body, named("assignees"));
  if (!Array.isArray(payload)) throw invalidOptions3(problem("notArray", named("assignees")));
  const assignees = [];
  for (const entry of payload) {
    if (!isRecord(entry)) continue;
    if (entry.state !== void 0 && entry.state !== "active") continue;
    const username = readOptionalString(entry.username);
    if (username === null) continue;
    assignees.push({ username, name: readOptionalString(entry.name) });
  }
  return { items: dedupeBy(assignees, (assignee) => assignee.username), received: payload.length };
}
function parseJson11(body, field) {
  try {
    return JSON.parse(body);
  } catch (error) {
    throw new TrackerError("fetch-failed", { id: "error.fieldNotJson", params: { source: "GitLab", field } }, {
      cause: error
    });
  }
}
function invalidOptions3(reason) {
  return new TrackerError("fetch-failed", { id: "error.badOptions", params: { reason } });
}

// src/adapters/gitlab/tracker.ts
var DEFAULT_PAGE_SIZE2 = 100;
var DEFAULT_INCREMENTAL_PAGE_LIMIT = 5;
var BLOCKER_COUNT_BATCH = 100;
var HIERARCHY_BATCH = 100;
var DEFAULT_CONCURRENCY2 = 8;
function createGitlabTracker(deps) {
  const pageSize = normalizePositive2(deps.pageSize ?? DEFAULT_PAGE_SIZE2, DEFAULT_PAGE_SIZE2);
  const incrementalPageLimit = normalizePositive2(
    deps.incrementalPageLimit ?? DEFAULT_INCREMENTAL_PAGE_LIMIT,
    DEFAULT_INCREMENTAL_PAGE_LIMIT
  );
  const concurrency = normalizePositive2(
    deps.concurrency ?? DEFAULT_CONCURRENCY2,
    DEFAULT_CONCURRENCY2
  );
  const blockerCapability = deps.blockerCapability ?? /* @__PURE__ */ new Map();
  const detailDeps = {
    run: deps.run,
    runBinary: deps.runBinary,
    pageSize
  };
  const hints = /* @__PURE__ */ new Map();
  return {
    async fetchSnapshot(workspaceRoot) {
      const project = await readProjectAddress(deps.run, workspaceRoot);
      const viewer = readCurrentViewer2(deps, workspaceRoot);
      const revision = readGitlabRevision(deps, workspaceRoot, project.path);
      const issues = await readIssues3(deps, workspaceRoot, project.path, pageSize);
      const states = statesByNumber(issues);
      hints.set(workspaceRoot, blockerHint(project, issues));
      const workItems = await readWorkItemHierarchy(deps, workspaceRoot, project.path, issues);
      const tickets = issues.map(
        (issue) => withParent(withOpenBlockers(issue, states), parentOf2(issue, workItems.parents))
      );
      return {
        repository: project.path,
        fetchedAt: deps.now(),
        loaded: tickets.length,
        total: tickets.length,
        tickets,
        viewer: await viewer,
        hierarchy: workItems.hierarchy,
        revision: await revision
      };
    },
    async fetchChanges(workspaceRoot, since) {
      if (!Number.isFinite(since)) {
        throw new TrackerError("fetch-failed", { id: "error.badSince" });
      }
      const project = await readProjectAddress(deps.run, workspaceRoot);
      const revision = await readGitlabRevision(deps, workspaceRoot, project.path);
      const viewer = readCurrentViewer2(deps, workspaceRoot);
      const listing = { pageSize, pageLimit: incrementalPageLimit };
      const { issues, truncated } = await readChangedIssues(
        deps,
        workspaceRoot,
        project.path,
        listing,
        new Date(since).toISOString()
      );
      const workItems = await readWorkItemHierarchy(deps, workspaceRoot, project.path, issues);
      const login = await viewer;
      const states = statesByNumber(issues);
      return {
        tickets: issues.map(
          (issue) => withParent(withOpenBlockers(issue, states), parentOf2(issue, workItems.parents))
        ),
        truncated,
        // 身份查询失败时省略，宿主沿用基准数据里的身份。
        ...login === null ? {} : { viewer: login },
        hierarchy: workItems.hierarchy,
        // 变更列表的 total 不是权威总数；版本里的 count 才是。
        revision
      };
    },
    async resolveBlockers(workspaceRoot, targets) {
      const open = targets.filter(
        (target) => target.number !== null
      );
      if (open.length === 0) return emptyResolution();
      const hint = hints.get(workspaceRoot) ?? {
        project: await readProjectAddress(deps.run, workspaceRoot),
        listSupportsNative: false,
        probeTarget: null
      };
      const supported = await ensureNativeBlockingSupport(
        deps,
        blockerCapability,
        workspaceRoot,
        hint,
        open
      );
      if (!supported) return emptyResolution();
      const counts = await readBlockedByCounts(deps, workspaceRoot, hint.project.path, open);
      const native = /* @__PURE__ */ new Map();
      for (const target of open) {
        const count = counts.get(target.number);
        if (count !== void 0) native.set(target.ref, count);
      }
      const blockedBy = await readBlockedByRefs(
        deps,
        workspaceRoot,
        hint.project.path,
        open,
        native,
        concurrency
      );
      return { open: native, blockedBy };
    },
    fetchDetail: (workspaceRoot, reference) => readGitlabDetail(detailDeps, workspaceRoot, reference),
    updateTicket: (workspaceRoot, reference, patch) => applyGitlabChanges(detailDeps, workspaceRoot, reference, patch),
    fetchOptions: (workspaceRoot) => readGitlabOptions(detailDeps, workspaceRoot),
    canDeleteTickets: (workspaceRoot) => readGitlabDeletePermission(deps, workspaceRoot),
    deleteTicket: (workspaceRoot, reference) => deleteGitlabTicket(deps, workspaceRoot, reference)
  };
}
function emptyResolution() {
  return { open: /* @__PURE__ */ new Map(), blockedBy: /* @__PURE__ */ new Map() };
}
function blockerHint(project, issues) {
  const open = issues.filter(
    (issue) => issue.ticket.state === "open" && issue.ticket.number !== null
  );
  const described = open.find((issue) => hasDescriptionBlockers(issue.description));
  return {
    project,
    listSupportsNative: open.some((issue) => issue.hasBlockingIssuesCount),
    probeTarget: (described ?? open[0])?.ticket.number ?? null
  };
}
async function readWorkItemHierarchy(deps, workspaceRoot, project, issues) {
  const numbers = issues.flatMap(
    (issue) => issue.ticket.number === null ? [] : [issue.ticket.number]
  );
  if (numbers.length === 0) return { parents: /* @__PURE__ */ new Map(), hierarchy: "native" };
  const parents = /* @__PURE__ */ new Map();
  try {
    for (let start = 0; start < numbers.length; start += HIERARCHY_BATCH) {
      const batch = numbers.slice(start, start + HIERARCHY_BATCH);
      const iids = batch.map((number) => `"${String(number)}"`).join(", ");
      const query = `query ($project: ID!) { project(fullPath: $project) { workItems(iids: [${iids}], first: ${String(batch.length)}) { nodes { iid workItemType { name } widgets { ... on WorkItemWidgetHierarchy { parent { iid workItemType { name } } } } } } } }`;
      const output = (await deps.run(
        "glab",
        ["api", "graphql", "-f", `query=${query}`, "-f", `project=${project}`],
        { cwd: workspaceRoot }
      )).stdout;
      for (const [iid, parent] of parseWorkItemHierarchy(output)) parents.set(iid, parent);
    }
  } catch {
    return { parents: /* @__PURE__ */ new Map(), hierarchy: "none" };
  }
  return { parents, hierarchy: "native" };
}
async function readGitlabRevision(deps, workspaceRoot, project) {
  const query = "query ($project: ID!) { project(fullPath: $project) { updatedAt issues { count } } }";
  try {
    const output = (await deps.run(
      "glab",
      ["api", "graphql", "-f", `query=${query}`, "-f", `project=${project}`],
      { cwd: workspaceRoot }
    )).stdout;
    const payload = JSON.parse(output);
    if (!isRecord(payload)) return null;
    const data = payload.data;
    if (!isRecord(data)) return null;
    const found = data.project;
    if (!isRecord(found)) return null;
    const updatedAt = found.updatedAt;
    if (typeof updatedAt !== "string" || updatedAt.length === 0) return null;
    const issues = found.issues;
    if (!isRecord(issues)) return null;
    const count = issues.count;
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return null;
    return { id: `${String(count)}:${updatedAt}`, total: count };
  } catch {
    return null;
  }
}
async function readCurrentViewer2(deps, workspaceRoot) {
  try {
    return parseCurrentUsername(await callGlabApi(deps.run, workspaceRoot, "user"));
  } catch {
    return null;
  }
}
function parentOf2(issue, parents) {
  if (issue.ticket.number === null) return void 0;
  return parents.get(issue.ticket.number);
}
function withParent(ticket, parent) {
  return parent === void 0 ? ticket : { ...ticket, parent };
}
async function readIssues3(deps, workspaceRoot, project, pageSize) {
  const issues = [];
  for (let page = 1; ; page += 1) {
    const parsed = await readIssuesPage(deps, workspaceRoot, project, pageSize, page);
    issues.push(...parsed);
    if (parsed.length < pageSize) return issues;
  }
}
async function readChangedIssues(deps, workspaceRoot, project, listing, updatedAfter) {
  const issues = [];
  for (let page = 1; page <= listing.pageLimit; page += 1) {
    const parsed = await readIssuesPage(
      deps,
      workspaceRoot,
      project,
      listing.pageSize,
      page,
      updatedAfter
    );
    issues.push(...parsed);
    if (parsed.length < listing.pageSize) return { issues, truncated: false };
  }
  const probe = await readIssuesPage(
    deps,
    workspaceRoot,
    project,
    listing.pageSize,
    listing.pageLimit + 1,
    updatedAfter
  );
  return { issues, truncated: probe.length > 0 };
}
async function readIssuesPage(deps, workspaceRoot, project, pageSize, page, updatedAfter) {
  const endpoint2 = issuesEndpoint2(project, pageSize, page, updatedAfter);
  let output;
  try {
    output = (await deps.run("glab", ["api", endpoint2], { cwd: workspaceRoot })).stdout;
  } catch (error) {
    throw mapGlabError(error);
  }
  return parseIssuesPage2(output);
}
async function ensureNativeBlockingSupport(deps, blockerCapability, workspaceRoot, hint, open) {
  const host = hint.project.host;
  const cached = blockerCapability.get(host);
  if (cached !== void 0) return cached;
  if (hint.listSupportsNative) {
    const supported = Promise.resolve(true);
    blockerCapability.set(host, supported);
    return supported;
  }
  const target = hint.probeTarget ?? open[0]?.number ?? null;
  const pending = probeNativeBlockingSupport(deps, workspaceRoot, hint.project.path, target);
  blockerCapability.set(host, pending);
  return pending;
}
async function probeNativeBlockingSupport(deps, workspaceRoot, project, target) {
  if (target === null) return false;
  try {
    const endpoint2 = `${projectEndpoint(project)}/issues/${String(target)}/links`;
    const output = (await deps.run("glab", ["api", endpoint2], { cwd: workspaceRoot })).stdout;
    return hasNativeBlockingLinks(output);
  } catch {
    return false;
  }
}
async function readBlockedByCounts(deps, workspaceRoot, project, open) {
  const counts = /* @__PURE__ */ new Map();
  for (let start = 0; start < open.length; start += BLOCKER_COUNT_BATCH) {
    const batch = open.slice(start, start + BLOCKER_COUNT_BATCH);
    const iids = batch.map((target) => `"${String(target.number)}"`).join(", ");
    const query = `query ($project: ID!) { project(fullPath: $project) { issues(iids: [${iids}], first: ${String(batch.length)}) { nodes { iid blockedByCount } } } }`;
    const output = (await deps.run(
      "glab",
      ["api", "graphql", "-f", `query=${query}`, "-f", `project=${project}`],
      { cwd: workspaceRoot }
    )).stdout;
    for (const [iid, count] of parseBlockedByCounts(output)) counts.set(iid, count);
  }
  return counts;
}
async function readBlockedByRefs(deps, workspaceRoot, project, open, counts, concurrency) {
  const blocked2 = open.filter((target) => (counts.get(target.ref) ?? 0) > 0);
  if (blocked2.length === 0) return /* @__PURE__ */ new Map();
  const refs = await mapWithConcurrency(blocked2, concurrency, async (target) => {
    const endpoint2 = `${projectEndpoint(project)}/issues/${String(target.number)}/links`;
    try {
      const output = (await deps.run("glab", ["api", endpoint2], { cwd: workspaceRoot })).stdout;
      return [target.ref, remoteBlockerRefs(parseNativeBlockers(output).refs)];
    } catch {
      return [target.ref, []];
    }
  });
  return new Map(refs.filter(([, value]) => value.length > 0));
}
function withOpenBlockers(issue, states) {
  const resolved2 = resolveOpenBlockers({
    ticket: issue.ticket,
    nativeBlockers: void 0,
    text: issue.description,
    states
  });
  return {
    ...issue.ticket,
    openBlockers: resolved2.openBlockers,
    blockedBy: resolved2.blockedBy
  };
}
function issuesEndpoint2(project, pageSize, page, updatedAfter) {
  const query = ["state=all"];
  if (updatedAfter !== void 0) {
    query.push("order_by=updated_at", "sort=asc", `updated_after=${updatedAfter}`);
  } else {
    query.push("order_by=updated_at", "sort=desc");
  }
  query.push(`per_page=${String(pageSize)}`, `page=${String(page)}`);
  return `${projectEndpoint(project)}/issues?${query.join("&")}`;
}
function normalizePositive2(value, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(1, Math.trunc(value));
}

// src/adapters/markdown/detail.ts
var LOCAL_REF = /^\.scratch\/([^/]+)\/issues\/([^/]+\.md)$/i;
function isLocalRef(ref) {
  const match = LOCAL_REF.exec(ref);
  if (match === null) return false;
  const feature = match[1] ?? "";
  return feature !== "." && feature !== "..";
}
async function readMarkdownDetail(deps, workspaceRoot, reference) {
  const relative2 = reference.ref;
  if (!isLocalRef(relative2)) {
    throw new TrackerError(
      "ticket-not-found",
      { id: "error.notLocalRef" }
    );
  }
  const path = joinPath(workspaceRoot, relative2);
  const { content, timestamps } = await readTicketFile3(deps.files, path);
  const name = relative2.slice(relative2.lastIndexOf("/") + 1);
  const parsed = parseMarkdownDetail(content, titleFromFileName(name));
  return {
    ref: relative2,
    number: null,
    title: parsed.title,
    state: markdownState(content),
    author: null,
    body: parsed.body,
    labels: markdownLabels(content),
    assignees: [],
    comments: parsed.comments.map((body) => ({
      author: null,
      body,
      createdAt: null
    })),
    url: null,
    createdAt: new Date(timestamps.createdAt).toISOString(),
    updatedAt: new Date(timestamps.updatedAt).toISOString()
  };
}
async function readTicketFile3(files, path) {
  try {
    const [content, timestamps] = await Promise.all([
      files.readTextFile(path),
      files.statFile(path)
    ]);
    return { content, timestamps };
  } catch (error) {
    if (isMissingFile(error)) {
      throw new TrackerError("ticket-not-found", { id: "error.ticket-not-found" }, {
        cause: error
      });
    }
    throw new TrackerError("markdown-read-failed", { id: "error.markdown-read-failed" }, {
      cause: error
    });
  }
}

// src/adapters/markdown/tracker.ts
function createMarkdownTracker(deps) {
  return {
    async fetchSnapshot(workspaceRoot) {
      let tickets;
      try {
        tickets = await readLocalTicketFiles(deps.files, workspaceRoot) ?? [];
      } catch (error) {
        throw new TrackerError(
          "markdown-read-failed",
          { id: "error.markdown-read-failed" },
          { cause: error }
        );
      }
      const parsed = parseMarkdownTickets(tickets);
      return {
        repository: workspaceName(workspaceRoot),
        fetchedAt: deps.now(),
        loaded: parsed.length,
        total: parsed.length,
        tickets: parsed,
        // 本地 Markdown 没有远端用户，人员筛选整行不出现。
        viewer: null,
        // 本地工单用 `Parent:` 行建立父子关系，属于正文约定。
        hierarchy: "convention",
        // 本地 Markdown 没有远端版本，刷新永远走全量（本地扫描，代价可控）。
        revision: null
      };
    },
    async fetchChanges(workspaceRoot, since) {
      let files;
      try {
        files = await readChangedTicketFiles(deps.files, workspaceRoot, since);
      } catch (error) {
        throw new TrackerError(
          "markdown-read-failed",
          { id: "error.markdown-read-failed" },
          { cause: error }
        );
      }
      if (files === void 0) {
        return { tickets: [], truncated: false, hierarchy: "convention", revision: null };
      }
      const parsed = parseMarkdownTickets([...files.changed, ...files.context]);
      const moved = new Set(files.changed.map((file) => file.path));
      return {
        tickets: parsed.filter((ticket) => moved.has(ticket.ref)),
        // 本地目录扫描没有上限，一次就能看全。
        truncated: false,
        hierarchy: "convention",
        revision: null
      };
    },
    // 本地 Markdown 只提供只读详情：没有链接、分配人与任何写操作。
    fetchDetail: (workspaceRoot, reference) => readMarkdownDetail(deps, workspaceRoot, reference)
  };
}

// src/worker/backend-resolver.ts
function createBackendResolver(deps) {
  const files = deps.files ?? createNodeWorkspaceFiles();
  const blockerCapability = /* @__PURE__ */ new Map();
  if (deps.cache === false) {
    return (workspaceRoot) => resolveBackend(deps, files, blockerCapability, workspaceRoot);
  }
  const cache = /* @__PURE__ */ new Map();
  const scope = deps.scope;
  return async (workspaceRoot) => {
    const key = scope === void 0 ? workspaceRoot : await scope(workspaceRoot);
    const cached = cache.get(key);
    if (cached !== void 0) return cached;
    const pending = resolveBackend(deps, files, blockerCapability, workspaceRoot);
    cache.set(key, pending);
    void pending.catch(() => {
      cache.delete(key);
    });
    return pending;
  };
}
async function resolveBackend(deps, files, blockerCapability, workspaceRoot) {
  const address = await readAddress(deps.run, workspaceRoot);
  if (address !== void 0) {
    const glab = address.host === GITHUB_HOST ? void 0 : await readGlabAuth(deps.run, workspaceRoot);
    if (glab !== void 0 && !glab.installed && address.host === GITLAB_HOST) {
      throw new TrackerError(
        "glab-missing",
        { id: "error.glab-missing" }
      );
    }
    const glabHosts = glab?.hosts ?? [];
    const direct = chooseBackend(address, glabHosts);
    if (direct.kind !== "markdown") return resolved2(direct);
    const tea = await readTeaLogins(deps.run, workspaceRoot);
    const choice = chooseBackend(address, glabHosts, tea.hosts);
    if (choice.source === "unsupported-remote") {
      return resolved2(choice, giteaCandidate(address.host, tea));
    }
    return resolved2(choice);
  }
  return {
    kind: "markdown",
    tracker: createMarkdownTracker({ files, now: deps.now }),
    choice: { kind: "markdown", source: "no-remote" },
    address: void 0
  };
  function resolved2(choice, candidate) {
    const base = {
      kind: choice.kind,
      choice,
      address,
      tracker: createTracker(choice.kind, deps, files, blockerCapability)
    };
    return candidate === void 0 ? base : { ...base, candidate };
  }
}
function giteaCandidate(host, tea) {
  return tea.installed ? {
    kind: "gitea",
    reason: "cli-unauthenticated",
    detail: { id: "env.detail.teaNotLoggedIn", params: { host } }
  } : {
    kind: "gitea",
    reason: "cli-missing",
    detail: { id: "env.detail.teaRequired", params: { host } }
  };
}
function createTracker(kind, deps, files, blockerCapability) {
  switch (kind) {
    case "github":
      return createGithubTracker({ run: deps.run, accounts: deps.githubAccounts, now: deps.now });
    case "gitlab":
      return createGitlabTracker({
        run: deps.run,
        runBinary: deps.runBinary,
        now: deps.now,
        blockerCapability
      });
    case "gitea":
      return createGiteaTracker({ run: deps.run, now: deps.now });
    case "markdown":
      return createMarkdownTracker({ files, now: deps.now });
  }
}
async function readAddress(run, workspaceRoot) {
  try {
    return await readRemoteAddress(run, workspaceRoot);
  } catch {
    return void 0;
  }
}
async function readGlabAuth(run, workspaceRoot) {
  try {
    const output = await run("glab", ["auth", "status"], { cwd: workspaceRoot });
    return {
      installed: true,
      hosts: parseLoggedInHosts(`${output.stdout}
${output.stderr}`)
    };
  } catch (error) {
    if (error instanceof CommandError) {
      if (error.kind === "not-found") return { installed: false, hosts: [] };
      return { installed: true, hosts: parseLoggedInHosts(error.stderr) };
    }
    return { installed: true, hosts: [] };
  }
}
async function readTeaLogins(run, workspaceRoot) {
  try {
    const output = await run("tea", ["logins", "list", "--output", "json"], {
      cwd: workspaceRoot
    });
    return { installed: true, hosts: parseTeaLoginHosts(output.stdout) };
  } catch (error) {
    if (isCommandNotFound(error)) return { installed: false, hosts: [] };
    return { installed: true, hosts: [] };
  }
}

// src/worker/env-check-service.ts
import { join as join6 } from "node:path";

// src/core/env-check.ts
function hostedBackend(backend) {
  return backend.status === "pass" && backend.choice.kind !== "markdown" ? backend.choice.kind : void 0;
}
function shouldCheckLocalIssues(backend) {
  return hostedBackend(backend) === void 0;
}
function buildEnvCheckItems(facts) {
  const items = [];
  const remedyFacts = { pluginMissing: facts.plugin?.status === "fail" };
  const place = (id, subject, outcome, prereq) => {
    const placed = placeItem(id, subject, outcome, prereq, remedyFacts);
    items.push(placed.item);
    return placed;
  };
  const home = place("home", null, facts.home, null);
  const candidate = facts.backend.status === "fail" ? facts.backend.backend ?? null : null;
  const backend = place("backend", candidate, toProbeOutcome(facts.backend), null);
  place("orca", null, facts.orca, null);
  const hosted = hostedBackend(facts.backend);
  if (hosted !== void 0) {
    const cli = place("cli", hosted, facts.cli, backend);
    const auth = place("auth", hosted, facts.auth, cli);
    place("repository", hosted, facts.repository, auth);
  } else if (facts.backend.status !== "pass") {
    const cli = place("cli", candidate, void 0, backend);
    const auth = place("auth", candidate, void 0, cli);
    place("repository", candidate, void 0, auth);
  }
  place("workspace", null, facts.workspace, null);
  if (shouldCheckLocalIssues(facts.backend)) {
    const localIssues = facts.localIssues === void 0 ? void 0 : localIssuesOutcome(facts.localIssues);
    place("local-issues", null, localIssues, null);
  }
  place("plugin", MATT_PLUGIN, facts.plugin, home);
  return items;
}
var LISTED_PATHS = 5;
function localIssuesOutcome(fact) {
  switch (fact.status) {
    case "found":
      return {
        status: "pass",
        detail: foundDetail(fact.files)
      };
    case "no-scratch":
      return {
        status: "fail",
        detail: { id: "env.detail.localNoScratch" },
        reason: "local-issues-missing"
      };
    case "no-files":
      return {
        status: "fail",
        detail: { id: "env.detail.localNoFiles" },
        reason: "local-issues-empty"
      };
    case "unparsable":
      return {
        status: "fail",
        detail: unparsableDetail(fact.files),
        reason: "local-issues-invalid"
      };
    case "probe-failed":
      return { status: "fail", detail: { id: "env.detail.localFailed" }, reason: "probe-failed" };
  }
}
function foundDetail(files) {
  const params = { n: files.length, files: files.slice(0, LISTED_PATHS) };
  return files.length > LISTED_PATHS ? { id: "env.detail.localFoundMore", params } : { id: "env.detail.localFound", params };
}
function unparsableDetail(files) {
  const shown = files.slice(0, LISTED_PATHS);
  return files.length > LISTED_PATHS ? { id: "env.detail.localUnparsableMore", params: { n: files.length, files: shown } } : { id: "env.detail.localUnparsable", params: { files: shown } };
}
function placeItem(id, subject, outcome, prereq, remedyFacts) {
  const self = { id, subject };
  if (prereq !== null && prereq.item.status !== "pass") {
    const blockedBy = prereq.rootCause ?? refOf(prereq.item);
    return {
      item: {
        ...self,
        status: "skipped",
        detail: { id: "env.detail.skipped" },
        remedy: null,
        blockedBy
      },
      rootCause: blockedBy
    };
  }
  if (outcome === void 0) {
    return {
      item: {
        ...self,
        status: "fail",
        detail: { id: "env.detail.noResult" },
        remedy: { code: "check-logs", subject: null },
        blockedBy: null
      },
      rootCause: self
    };
  }
  if (outcome.status === "pass") {
    return {
      item: {
        ...self,
        status: "pass",
        detail: outcome.detail,
        remedy: null,
        blockedBy: null
      },
      rootCause: null
    };
  }
  return {
    item: {
      ...self,
      status: "fail",
      detail: outcome.detail,
      remedy: remedyFor(self, outcome, remedyFacts),
      blockedBy: null
    },
    rootCause: self
  };
}
function remedyFor(item, outcome, remedyFacts) {
  const subject = outcome.backend ?? item.subject;
  switch (outcome.reason) {
    case "cli-missing":
      return { code: "install-cli", subject };
    case "orca-cli-missing":
      return { code: "install-orca", subject: null };
    case "cli-unauthenticated":
      return { code: "login-cli", subject };
    case "plugin-missing":
      return { code: "install-plugin", subject: item.subject };
    case "workspace-uninitialized":
      return remedyFacts.pluginMissing ? { code: "install-plugin", subject: MATT_PLUGIN } : { code: "init-workspace", subject: null };
    case "repository-forbidden":
      return { code: "check-repository-access", subject: null };
    case "repository-not-found":
      return { code: "check-remote-address", subject: null };
    case "repository-no-account":
      return { code: "login-other-account", subject: null };
    case "repository-network":
      return { code: "check-network", subject: null };
    case "local-issues-missing":
    case "local-issues-empty":
    case "local-issues-invalid":
      return { code: "place-local-issues", subject: null };
    case "timeout":
    case "probe-failed":
      return { code: "retry", subject: null };
    case "home-unresolved":
      return { code: "check-home", subject: null };
    case "backend-unavailable":
      return { code: "fix-backend", subject: null };
  }
}
function toProbeOutcome(outcome) {
  return outcome.status === "pass" ? { status: "pass", detail: outcome.detail } : {
    status: "fail",
    detail: outcome.detail,
    reason: outcome.reason,
    ...outcome.backend === void 0 ? {} : { backend: outcome.backend }
  };
}
function refOf(item) {
  return { id: item.id, subject: item.subject };
}

// src/core/orca-cli.ts
var ORCA_VERSION_TIMEOUT_MS = 5e3;
function orcaCliCandidates(env, platform) {
  const candidates = [];
  const configured = env.ORCA_CLI_COMMAND?.trim();
  if (configured !== void 0 && configured.length > 0) candidates.push(configured);
  const devRepo = env.ORCA_DEV_REPO_ROOT?.trim();
  if (devRepo !== void 0 && devRepo.length > 0) {
    candidates.push("orca-dev");
  }
  const names = platform === "linux" ? ["orca-ide", "orca"] : ["orca"];
  candidates.push(...names);
  const fallbacks = platform === "linux" ? ["/opt/homebrew/bin/orca-ide", "/usr/local/bin/orca-ide"] : ["/opt/homebrew/bin/orca", "/usr/local/bin/orca"];
  candidates.push(...fallbacks);
  return [...new Set(candidates)];
}
function parseOrcaVersion(stdout) {
  const line = stdout.split("\n").map((entry) => entry.trim()).find((entry) => entry.length > 0);
  if (line === void 0) return void 0;
  return /\d+\.\d+\.\d+/.test(line) ? line : void 0;
}

// src/worker/orca-cli.ts
async function resolveOrcaCli(run, options = {}) {
  const candidates = options.candidates ?? orcaCliCandidates(process.env, process.platform);
  for (const command of candidates) {
    try {
      const output = await run(command, ["--version"], {
        ...options.cwd === void 0 ? {} : { cwd: options.cwd },
        timeoutMs: ORCA_VERSION_TIMEOUT_MS
      });
      const version = parseOrcaVersion(output.stdout);
      if (version === void 0) continue;
      return {
        command,
        ...output.executable === void 0 ? {} : { executable: output.executable },
        version
      };
    } catch {
    }
  }
  return void 0;
}

// src/worker/subprocess-runner.ts
import { spawn } from "node:child_process";
import { access as access2, stat as stat6 } from "node:fs/promises";
import { constants as constants2 } from "node:fs";
import { delimiter, extname, join as join4 } from "node:path";
var STDOUT_LIMIT_BYTES = 8 * 1024 * 1024;
var STDERR_LIMIT_BYTES = 256 * 1024;
var COMMAND_TIMEOUT_MS = 3e4;
var TERMINATION_GRACE_MS = 5e3;
var EXECUTABLE_FALLBACKS = {
  gh: ["/opt/homebrew/bin/gh", "/usr/local/bin/gh"],
  glab: ["/opt/homebrew/bin/glab", "/usr/local/bin/glab"],
  tea: ["/opt/homebrew/bin/tea", "/usr/local/bin/tea"]
};
var QUIET_CLI_ENV = {
  GLAB_SEND_TELEMETRY: "false",
  GLAB_CHECK_UPDATE: "false"
};
function createCommandRunner() {
  const run = createByteRunner();
  return async (command, args, options) => {
    const output = await run(command, args, options);
    return {
      stdout: output.stdout.toString("utf8"),
      stderr: output.stderr,
      ...output.executable === void 0 ? {} : { executable: output.executable }
    };
  };
}
function createBinaryCommandRunner() {
  const run = createByteRunner();
  return async (command, args, options) => {
    const output = await run(command, args, options);
    return {
      stdout: output.stdout,
      stderr: output.stderr,
      ...output.executable === void 0 ? {} : { executable: output.executable }
    };
  };
}
function createByteRunner() {
  return async (command, args, options) => {
    const executable = await resolveExecutable(command);
    const cwd = options?.cwd ?? process.cwd();
    const timeoutMs = options?.timeoutMs ?? COMMAND_TIMEOUT_MS;
    return await runCommand(executable, command, args, cwd, timeoutMs, options?.env);
  };
}
async function resolveExecutable(command) {
  for (const candidate of candidatesOf(command)) {
    const resolved2 = await lookup(candidate);
    if (resolved2 !== void 0) return resolved2;
  }
  throw new CommandError("not-found", { id: "error.command.notFound", params: { command } }, "", null);
}
function candidatesOf(command) {
  if (isCommandPath(command)) return [command];
  return [command, ...EXECUTABLE_FALLBACKS[command] ?? []];
}
async function lookup(candidate) {
  const executable = process.platform === "win32" && extname(candidate) === "" ? `${candidate}.exe` : candidate;
  if (isCommandPath(executable)) {
    return await isExecutable(executable) ? executable : void 0;
  }
  for (const directory of pathDirectories()) {
    const full = join4(directory, executable);
    if (await isExecutable(full)) return full;
  }
  return void 0;
}
function isCommandPath(command) {
  return command.includes("/") || process.platform === "win32" && command.includes("\\");
}
function pathDirectories() {
  const raw = process.env["PATH"] ?? "";
  return raw.split(delimiter).filter((entry) => entry.length > 0);
}
async function isExecutable(path) {
  try {
    if (!(await stat6(path)).isFile()) return false;
    await access2(path, constants2.X_OK);
    return true;
  } catch {
    return false;
  }
}
function runCommand(executable, command, args, cwd, timeoutMs, extraEnv) {
  return new Promise((resolve2, reject) => {
    const child = spawn(executable, [...args], {
      cwd,
      env: { ...process.env, ...QUIET_CLI_ENV, ...extraEnv },
      stdio: ["ignore", "pipe", "pipe"],
      shell: false
    });
    const stdout = new OutputCollector(STDOUT_LIMIT_BYTES);
    const stderr = new OutputCollector(STDERR_LIMIT_BYTES);
    let timedOut = false;
    child.stdout?.on("data", (chunk) => {
      stdout.push(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr.push(chunk);
    });
    const timeout = setTimeout(() => {
      timedOut = true;
      terminate(child);
    }, timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timeout);
      if (error.code === "ENOENT") {
        reject(new CommandError("not-found", { id: "error.command.notFound", params: { command } }, "", null));
        return;
      }
      reject(new CommandError("failed", { id: "error.command.startFailed", params: { command } }, error.message, null));
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      const collected = {
        stdout: stdout.bytes(),
        stderr: stderr.text(),
        exitCode: code
      };
      if (timedOut) {
        reject(
          new CommandError(
            "timeout",
            { id: "error.command.timeout", params: { command, seconds: Math.round(timeoutMs / 1e3) } },
            collected.stderr,
            collected.exitCode,
            collected.stdout.toString("utf8")
          )
        );
        return;
      }
      if (collected.exitCode !== 0) {
        reject(
          new CommandError(
            "failed",
            collected.exitCode === null ? { id: "error.command.killed", params: { command } } : { id: "error.command.exitCode", params: { command, code: collected.exitCode } },
            collected.stderr,
            collected.exitCode,
            collected.stdout.toString("utf8")
          )
        );
        return;
      }
      resolve2({
        stdout: collected.stdout,
        stderr: collected.stderr,
        executable
      });
    });
  });
}
function terminate(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  const grace = setTimeout(() => {
    child.kill("SIGKILL");
  }, TERMINATION_GRACE_MS);
  grace.unref();
  child.on("close", () => {
    clearTimeout(grace);
  });
}
var OutputCollector = class {
  chunks = [];
  limit;
  size = 0;
  constructor(limit) {
    this.limit = limit;
  }
  push(chunk) {
    if (this.size >= this.limit) return;
    const room = this.limit - this.size;
    const slice = chunk.length > room ? chunk.subarray(0, room) : chunk;
    this.chunks.push(slice);
    this.size += slice.length;
  }
  text() {
    return this.bytes().toString("utf8");
  }
  bytes() {
    return Buffer.concat(this.chunks);
  }
};

// src/worker/skill-installer.ts
import { createHash as createHash2, randomBytes } from "node:crypto";
import { constants as constants3, copyFile, lstat, mkdir as mkdir2, readFile as readFile4, rename as rename2, rmdir, stat as stat7, unlink, writeFile as writeFile2 } from "node:fs/promises";
import { homedir as homedir5 } from "node:os";
import { dirname, isAbsolute, join as join5, relative, resolve, sep } from "node:path";

// src/protocol/flow.ts
var FLOW_COMMANDS = {
  intakeBug: {
    name: "matt-bug",
    owner: "plugin",
    summaryKey: "flow.command.intakeBug.summary"
  },
  intakeFeature: {
    name: "matt-feature",
    owner: "plugin",
    summaryKey: "flow.command.intakeFeature.summary"
  },
  triage: { name: PANEL_SKILLS.triage, owner: "matt", summaryKey: "flow.command.triage.summary" },
  toSpec: { name: PANEL_SKILLS.toSpec, owner: "matt", summaryKey: "flow.command.toSpec.summary" },
  toTickets: {
    name: PANEL_SKILLS.toTickets,
    owner: "matt",
    summaryKey: "flow.command.toTickets.summary"
  },
  grillWithDocs: {
    name: PANEL_SKILLS.grillWithDocs,
    owner: "matt",
    summaryKey: "flow.command.grillWithDocs.summary"
  },
  wayfinder: {
    name: PANEL_SKILLS.wayfinder,
    owner: "matt",
    summaryKey: "flow.command.wayfinder.summary"
  },
  diagnosingBugs: {
    name: PANEL_SKILLS.diagnosingBugs,
    owner: "matt",
    summaryKey: "flow.command.diagnosingBugs.summary"
  },
  implement: {
    name: PANEL_SKILLS.implement,
    owner: "matt",
    summaryKey: "flow.command.implement.summary"
  },
  implementSpec: {
    name: PANEL_SKILLS.implementSpec,
    owner: "matt",
    summaryKey: "flow.command.implementSpec.summary"
  },
  codeReview: {
    name: PANEL_SKILLS.codeReview,
    owner: "matt",
    summaryKey: "flow.command.codeReview.summary"
  },
  pr: {
    name: PANEL_SKILLS.pr,
    owner: "matt",
    summaryKey: "flow.command.pr.summary"
  },
  retro: {
    name: PANEL_SKILLS.retro,
    owner: "matt",
    summaryKey: "flow.command.retro.summary"
  }
};
var STOPPING_COMMAND_NODE = {
  command: null,
  state: null,
  noteKey: null,
  stops: true
};
var RETRO_ROW = {
  nodes: [{ command: "retro", state: null, noteKey: "flow.node.retro", stops: false }]
};
var FLOW_DIAGRAMS = [
  {
    id: "intake-triage",
    titleKey: "flow.diagram.intake-triage.title",
    summaryKey: "flow.diagram.intake-triage.summary",
    rows: [
      {
        nodes: [
          { ...STOPPING_COMMAND_NODE, command: "intakeBug", noteKey: "flow.node.defect" },
          { ...STOPPING_COMMAND_NODE, command: "intakeFeature", noteKey: "flow.node.feature" }
        ]
      },
      {
        nodes: [
          {
            command: null,
            state: { label: TRACKER_LABELS.needsTriage },
            noteKey: null,
            stops: false
          }
        ]
      },
      { nodes: [{ ...STOPPING_COMMAND_NODE, command: "triage", noteKey: "flow.node.triage" }] },
      {
        nodes: [
          {
            command: null,
            state: { label: TRACKER_LABELS.readyForAgent },
            noteKey: null,
            stops: false
          },
          {
            command: null,
            state: { label: TRACKER_LABELS.readyForHuman },
            noteKey: null,
            stops: false
          },
          {
            command: null,
            state: { label: TRACKER_LABELS.needsInfo },
            noteKey: null,
            stops: false
          },
          {
            command: null,
            state: { label: TRACKER_LABELS.wontfix },
            noteKey: null,
            stops: false
          }
        ]
      }
    ]
  },
  {
    id: "feature-chain",
    titleKey: "flow.diagram.feature-chain.title",
    summaryKey: "flow.diagram.feature-chain.summary",
    rows: [
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "intakeFeature",
            noteKey: "flow.node.feature-chain.intakeFeature"
          }
        ]
      },
      {
        nodes: [
          {
            command: null,
            state: { label: TRACKER_LABELS.needsTriage },
            noteKey: null,
            stops: false
          }
        ]
      },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "triage",
            noteKey: "flow.node.feature-chain.triage"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "toSpec",
            noteKey: "flow.node.feature-chain.toSpec"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "grillWithDocs",
            noteKey: "flow.node.feature-chain.grillWithDocs"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "wayfinder",
            noteKey: "flow.node.feature-chain.wayfinder"
          }
        ]
      },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "toSpec",
            noteKey: "flow.node.feature-chain.toSpecAfter"
          }
        ]
      },
      { nodes: [{ ...STOPPING_COMMAND_NODE, command: "toTickets", noteKey: null }] },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "implementSpec",
            noteKey: "flow.node.feature-chain.implementSpec"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "implement",
            noteKey: "flow.node.feature-chain.implement"
          }
        ]
      },
      RETRO_ROW
    ]
  },
  {
    id: "bug-chain",
    titleKey: "flow.diagram.bug-chain.title",
    summaryKey: "flow.diagram.bug-chain.summary",
    rows: [
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "intakeBug",
            noteKey: "flow.node.bug-chain.intakeBug"
          }
        ]
      },
      {
        nodes: [
          {
            command: null,
            state: { label: TRACKER_LABELS.needsTriage },
            noteKey: null,
            stops: false
          }
        ]
      },
      { nodes: [{ ...STOPPING_COMMAND_NODE, command: "triage", noteKey: null }] },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "diagnosingBugs",
            noteKey: "flow.node.bug-chain.diagnose"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "implement",
            noteKey: "flow.node.bug-chain.implement"
          }
        ]
      },
      RETRO_ROW
    ]
  },
  {
    id: "choose-interview",
    titleKey: "flow.diagram.choose-interview.title",
    summaryKey: "flow.diagram.choose-interview.summary",
    rows: [
      {
        nodes: [
          {
            command: null,
            state: { key: "flow.node.choose-interview.state" },
            noteKey: null,
            stops: false
          }
        ]
      },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "grillWithDocs",
            noteKey: "flow.node.choose-interview.grill"
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "wayfinder",
            noteKey: "flow.node.choose-interview.wayfinder"
          }
        ]
      },
      { nodes: [{ ...STOPPING_COMMAND_NODE, command: "toSpec", noteKey: null }] }
    ]
  },
  {
    id: "after-implement",
    titleKey: "flow.diagram.after-implement.title",
    summaryKey: "flow.diagram.after-implement.summary",
    rows: [
      {
        nodes: [
          {
            command: null,
            state: { key: "flow.node.after-implement.done" },
            noteKey: null,
            stops: false
          }
        ]
      },
      {
        nodes: [
          {
            command: null,
            state: { key: "flow.node.after-implement.reviewed" },
            noteKey: "flow.node.after-implement.reviewedBy",
            stops: false
          },
          {
            ...STOPPING_COMMAND_NODE,
            command: "codeReview",
            noteKey: "flow.node.after-implement.codeReview"
          }
        ]
      },
      {
        nodes: [
          {
            ...STOPPING_COMMAND_NODE,
            command: "pr",
            noteKey: "flow.node.after-implement.pr"
          }
        ]
      },
      {
        nodes: [
          {
            command: null,
            state: { key: "flow.node.after-implement.merged" },
            noteKey: null,
            stops: false
          }
        ]
      },
      RETRO_ROW
    ]
  }
];
var MANUAL_SKILLS = {
  research: { name: PANEL_SKILLS.research },
  codebaseDesign: { name: PANEL_SKILLS.codebaseDesign },
  prototype: { name: PANEL_SKILLS.prototype },
  waitWhat: { name: PANEL_SKILLS.waitWhat }
};

// src/worker/workflow-skills.ts
var EN2 = MESSAGES["en"];
var WORKFLOW_SKILL_FILES = ["agents/openai.yaml", "SKILL.md"];

// src/worker/skill-installer.ts
var POOL_SKILL_NAMES = [FLOW_COMMANDS.intakeBug.name, FLOW_COMMANDS.intakeFeature.name];
async function inspectSkillSnapshot(sourceDirectory, skill, targetDirectory, home) {
  if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) return { state: "managed" };
  let existingCount = 0;
  let currentCount = 0;
  const hash = createHash2("sha256");
  for (const relFile of WORKFLOW_SKILL_FILES) {
    const outcome = await inspectSingleFile(
      relFile,
      join5(sourceDirectory, skill, relFile),
      join5(targetDirectory, skill, relFile)
    );
    if (outcome.status === "managed") return { state: "managed" };
    if (outcome.status !== "missing") existingCount += 1;
    if (outcome.status === "current") currentCount += 1;
    hash.update(outcome.piece);
  }
  if (existingCount === 0) return { state: "missing" };
  if (currentCount === WORKFLOW_SKILL_FILES.length) return { state: "current" };
  return { state: "different", digest: hash.digest("hex") };
}
async function inspectSkillState(sourceDirectory, skill, targetDirectory, home) {
  return (await inspectSkillSnapshot(sourceDirectory, skill, targetDirectory, home)).state;
}
async function inspectPoolSkills(options = {}) {
  const { home, targets, source } = await resolveInstallContext(options);
  return source === void 0 ? [] : await inspectEntries(source, targets, home);
}
async function installPoolSkills(options = {}) {
  const { home, targets, source } = await resolveInstallContext(options);
  const installed = [];
  const kept = [];
  const managed = [];
  const failed = [];
  if (source === void 0) {
    for (const directory of targets) {
      for (const skill of POOL_SKILL_NAMES) {
        for (const relFile of WORKFLOW_SKILL_FILES) {
          failed.push({
            skill,
            directory,
            file: join5(directory, skill, relFile),
            reason: { id: "error.skillSourceMissing" }
          });
        }
      }
    }
    return { targets, installed, kept, managed, failed, states: [] };
  }
  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const state = await inspectSkillState(source, skill, directory, home);
      if (state === "managed") managed.push({ skill, directory });
      else if (state === "current") installed.push({ skill, directory });
      else if (state === "different") kept.push({ skill, directory });
      else {
        const failures = await writeSkillFiles(source, skill, directory, home);
        if (failures.length > 0) failed.push(...failures);
        else installed.push({ skill, directory });
      }
    }
  }
  const states = await inspectEntries(source, targets, home);
  return { targets, installed, kept, managed, failed, states };
}
async function updatePoolSkill(request, options = {}) {
  const { home, targets, source } = await resolveInstallContext(options);
  if (source === void 0) {
    const failed2 = WORKFLOW_SKILL_FILES.map((relFile) => ({
      skill: request.skill,
      directory: request.directory,
      file: join5(request.directory, request.skill, relFile),
      reason: { id: "error.skillSourceMissing" }
    }));
    return skillActionResult(request, "failed", [], failed2);
  }
  const matchedDirectory = matchPoolTarget(request.skill, request.directory, targets);
  if (matchedDirectory === void 0) {
    return skillActionResult(request, "not-different", () => inspectEntries(source, targets, home));
  }
  const snapshot = await inspectSkillSnapshot(source, request.skill, matchedDirectory, home);
  if (snapshot.state !== "different") {
    return skillActionResult(request, "not-different", () => inspectEntries(source, targets, home));
  }
  if (request.digest.length === 0 || snapshot.digest !== request.digest) {
    return skillActionResult(request, "changed", () => inspectEntries(source, targets, home));
  }
  const failed = await replaceSkillFiles(source, request.skill, matchedDirectory, home);
  return skillActionResult(
    request,
    failed.length > 0 ? "failed" : "updated",
    () => inspectEntries(source, targets, home),
    failed
  );
}
async function removePoolSkill(request, options = {}) {
  const { home, targets, source } = await resolveInstallContext(options);
  if (source === void 0) {
    const failed2 = WORKFLOW_SKILL_DELETE_FILES.map((relFile) => ({
      skill: request.skill,
      directory: request.directory,
      file: join5(request.directory, request.skill, relFile),
      reason: { id: "error.skillSourceMissing" }
    }));
    return skillActionResult(request, "failed", [], failed2);
  }
  const matchedDirectory = matchPoolTarget(request.skill, request.directory, targets);
  if (matchedDirectory === void 0 || request.state !== "current" && request.state !== "different") {
    return skillActionResult(request, "not-removable", () => inspectEntries(source, targets, home));
  }
  const snapshot = await inspectSkillSnapshot(source, request.skill, matchedDirectory, home);
  if (snapshot.state === "missing" || snapshot.state === "managed" || snapshot.state !== request.state || request.state === "different" && (typeof request.digest !== "string" || request.digest.length === 0 || snapshot.digest !== request.digest)) {
    return skillActionResult(request, "changed", () => inspectEntries(source, targets, home));
  }
  const failed = await deleteSkillFiles(request.skill, matchedDirectory, home);
  return skillActionResult(
    request,
    failed.length > 0 ? "failed" : "removed",
    () => inspectEntries(source, targets, home),
    failed
  );
}
async function skillActionResult(request, status, states, failed = []) {
  return {
    skill: request.skill,
    directory: request.directory,
    status,
    failed,
    states: typeof states === "function" ? await states() : states
  };
}
function matchPoolTarget(skill, directory, targets) {
  return isPoolSkillName(skill) ? targets.find((dir) => resolve(dir) === resolve(directory)) : void 0;
}
function isPoolSkillName(name) {
  return POOL_SKILL_NAMES.includes(name);
}
async function resolveInstallContext(options) {
  const home = resolveHome3(options.home);
  const targets = options.targets === void 0 ? await existingProviderDirectories(home) : options.targets;
  const source = options.source ?? await locatePluginSkillsDirectory();
  return { home, targets, source };
}
async function inspectEntries(source, targets, home) {
  const entries = [];
  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const snapshot = await inspectSkillSnapshot(source, skill, directory, home);
      entries.push({
        skill,
        directory,
        folder: join5(directory, skill),
        state: snapshot.state,
        ...snapshot.digest === void 0 ? {} : { digest: snapshot.digest }
      });
    }
  }
  return entries;
}
async function inspectSingleFile(relFile, sourceFile, targetFile) {
  let info;
  try {
    info = await lstat(targetFile);
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      return { status: "missing", piece: Buffer.from(`missing:${relFile}\0`) };
    }
    return {
      status: "different",
      piece: Buffer.from(`lstat-error:${relFile}:${String(code ?? "")}\0`)
    };
  }
  if (info.isSymbolicLink()) return { status: "managed" };
  if (!info.isFile()) {
    return {
      status: "different",
      piece: Buffer.from(
        `other:${relFile}:${String(info.mode)}:${String(info.size)}:${String(info.ctimeMs)}\0`
      )
    };
  }
  let actual;
  try {
    actual = await readFile4(targetFile);
  } catch {
    return {
      status: "different",
      piece: Buffer.from(
        `unreadable:${relFile}:${String(info.mode)}:${String(info.size)}:${String(info.mtimeMs)}:${String(info.ctimeMs)}\0`
      )
    };
  }
  const piece = Buffer.concat([
    Buffer.from(`file:${relFile}:${String(actual.byteLength)}\0`),
    actual
  ]);
  try {
    const expected = await readFile4(sourceFile);
    return { status: expected.equals(actual) ? "current" : "different", piece };
  } catch {
    return { status: "different", piece };
  }
}
async function hasSymbolicLinkInSkill(targetDirectory, skill, home) {
  const paths = /* @__PURE__ */ new Set();
  if (home !== void 0 && home.length > 0) {
    const resolvedHome = resolve(home);
    const rel = relative(resolvedHome, resolve(targetDirectory));
    if (rel.length > 0 && !rel.startsWith("..") && !isAbsolute(rel)) {
      let current = resolvedHome;
      for (const part of rel.split(sep)) {
        current = join5(current, part);
        paths.add(current);
      }
    }
  }
  const folder = join5(targetDirectory, skill);
  paths.add(targetDirectory);
  paths.add(folder);
  for (const relFile of WORKFLOW_SKILL_FILES) {
    let current = folder;
    for (const part of relFile.split("/")) {
      current = join5(current, part);
      paths.add(current);
    }
  }
  for (const path of paths) {
    if (await isSymbolicLink(path)) return true;
  }
  return false;
}
async function writeSkillFiles(sourceDirectory, skill, targetDirectory, home) {
  const folder = join5(targetDirectory, skill);
  for (let index = 0; index < WORKFLOW_SKILL_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_FILES[index];
    try {
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return reportFailedAndSkipped(skill, targetDirectory, index, { id: "error.skillWriteSymlink" });
      }
      await ensureSkillDirectories(folder, relFile);
      await copyFile(join5(sourceDirectory, skill, relFile), join5(folder, relFile), constants3.COPYFILE_EXCL);
    } catch (error) {
      return reportFailedAndSkipped(
        skill,
        targetDirectory,
        index,
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  return [];
}
async function replaceSkillFiles(sourceDirectory, skill, targetDirectory, home) {
  const folder = join5(targetDirectory, skill);
  for (let index = 0; index < WORKFLOW_SKILL_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_FILES[index];
    let tempFile;
    try {
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return reportFailedAndSkipped(skill, targetDirectory, index, {
          id: "error.skillWriteSymlink"
        });
      }
      await ensureSkillDirectories(folder, relFile);
      const destFile = join5(folder, relFile);
      const content = await readFile4(join5(sourceDirectory, skill, relFile));
      const parts = relFile.split("/");
      tempFile = join5(
        dirname(destFile),
        `.${parts[parts.length - 1]}.${String(process.pid)}.${randomBytes(6).toString("hex")}.tmp`
      );
      await writeFile2(tempFile, content, { flag: "wx" });
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        await unlink(tempFile).catch(() => void 0);
        tempFile = void 0;
        return reportFailedAndSkipped(skill, targetDirectory, index, {
          id: "error.skillWriteSymlink"
        });
      }
      await rename2(tempFile, destFile);
      tempFile = void 0;
    } catch (error) {
      if (tempFile !== void 0) {
        await unlink(tempFile).catch(() => void 0);
      }
      return reportFailedAndSkipped(
        skill,
        targetDirectory,
        index,
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  return [];
}
async function ensureSkillDirectories(folder, relFile) {
  await ensureDirectory(folder);
  const parts = relFile.split("/");
  let current = folder;
  for (let i = 0; i < parts.length - 1; i += 1) {
    current = join5(current, parts[i]);
    await ensureDirectory(current);
  }
}
var WORKFLOW_SKILL_DELETE_FILES = [...WORKFLOW_SKILL_FILES].reverse();
async function deleteSkillFiles(skill, targetDirectory, home) {
  const folder = join5(targetDirectory, skill);
  for (let index = 0; index < WORKFLOW_SKILL_DELETE_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_DELETE_FILES[index];
    const targetFile = join5(folder, relFile);
    try {
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return await reportDeleteFailedAndSkipped(skill, targetDirectory, index, {
          id: "error.skillWriteSymlink"
        });
      }
      await unlink(targetFile);
    } catch (error) {
      const code = error.code;
      if (code === "ENOENT" || code === "ENOTDIR") continue;
      return await reportDeleteFailedAndSkipped(
        skill,
        targetDirectory,
        index,
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  const failures = [];
  const agentsFailure = await removeEmptyDirectory(
    requestSkillFolderFailure(skill, targetDirectory, join5(folder, "agents"))
  );
  if (agentsFailure !== void 0) failures.push(agentsFailure);
  const folderFailure = await removeEmptyDirectory(
    requestSkillFolderFailure(skill, targetDirectory, folder)
  );
  if (folderFailure !== void 0) failures.push(folderFailure);
  return failures;
}
function requestSkillFolderFailure(skill, directory, path) {
  return { skill, directory, path };
}
async function reportDeleteFailedAndSkipped(skill, directory, failedIndex, reason) {
  const failedRel = WORKFLOW_SKILL_DELETE_FILES[failedIndex];
  const failures = [
    {
      skill,
      directory,
      file: join5(directory, skill, failedRel),
      reason
    }
  ];
  for (let i = failedIndex + 1; i < WORKFLOW_SKILL_DELETE_FILES.length; i += 1) {
    const relFile = WORKFLOW_SKILL_DELETE_FILES[i];
    const filePath = join5(directory, skill, relFile);
    if (await pathExists(filePath)) {
      failures.push({
        skill,
        directory,
        file: filePath,
        reason: { id: "error.skillDeleteSkippedAfterFailure", params: { file: failedRel } }
      });
    }
  }
  return failures;
}
async function removeEmptyDirectory(target) {
  try {
    await rmdir(target.path);
    return void 0;
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT" || code === "ENOTDIR" || code === "ENOTEMPTY" || code === "EEXIST") {
      return void 0;
    }
    return {
      skill: target.skill,
      directory: target.directory,
      file: target.path,
      reason: error instanceof Error ? error.message : String(error)
    };
  }
}
async function pathExists(path) {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}
function reportFailedAndSkipped(skill, directory, failedIndex, reason) {
  const failedRel = WORKFLOW_SKILL_FILES[failedIndex];
  return WORKFLOW_SKILL_FILES.slice(failedIndex).map((relFile, offset) => ({
    skill,
    directory,
    file: join5(directory, skill, relFile),
    reason: offset === 0 ? reason : { id: "error.skillSkippedAfterFailure", params: { file: failedRel } }
  }));
}
async function ensureDirectory(path) {
  try {
    await mkdir2(path);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (!(await lstat(path)).isDirectory()) throw error;
  }
}
function resolveHome3(homeOverride) {
  if (homeOverride !== void 0) return homeOverride.length > 0 ? homeOverride : void 0;
  try {
    const home = homedir5();
    return home.length > 0 ? home : void 0;
  } catch {
    return void 0;
  }
}
async function existingProviderDirectories(home) {
  if (home === void 0) return [];
  const existing = [];
  for (const directory of providerSkillDirectories(home)) {
    if (await isDirectoryOrLink(directory)) existing.push(directory);
  }
  return existing;
}
async function isDirectoryOrLink(path) {
  try {
    const info = await lstat(path);
    return info.isDirectory() || info.isSymbolicLink();
  } catch {
    return false;
  }
}
async function isSymbolicLink(path) {
  try {
    return (await lstat(path)).isSymbolicLink();
  } catch {
    return false;
  }
}
async function isFile3(path) {
  try {
    return (await stat7(path)).isFile();
  } catch {
    return false;
  }
}
async function locatePluginSkillsDirectory() {
  let current = resolve(import.meta.dirname);
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = join5(current, "skills");
    const hasAllFiles = await Promise.all(
      WORKFLOW_SKILL_FILES.map((file) => isFile3(join5(candidate, POOL_SKILL_NAMES[0], file)))
    );
    if (hasAllFiles.every(Boolean)) return candidate;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return void 0;
}

// src/worker/env-check-service.ts
var TRACKER_DOC = "docs/agents/issue-tracker.md";
var ENV_CHECK_CACHE_TTL_MS = 10 * 60 * 1e3;
var ENV_CHECK_BACKOFF_BASE_MS = 8e3;
var ENV_CHECK_BACKOFF_MAX_MS = 5 * 60 * 1e3;
var ORCA_CAPABILITY_IDS = {
  /** gh 是否安装。 */
  cliGh: "cli.gh",
  /** gh 是否登录了某个实例。 */
  cliGhAuth: "cli.gh.auth",
  /** glab 是否安装。 */
  cliGlab: "cli.glab",
  /** glab 是否登录了某个实例。 */
  cliGlabAuth: "cli.glab.auth",
  /** tea 是否安装。 */
  cliTea: "cli.tea",
  /** tea 是否登录了某个实例。 */
  cliTeaAuth: "cli.tea.auth",
  /** 仓库有没有远端。 */
  remote: "remote",
  /** 工作区有没有初始化。 */
  workspace: "workspace",
  /** 本地工单目录能不能读。 */
  localIssues: "local-issues",
  /** matt 技能插件装没装。 */
  plugin: "plugin"
};
var AGENT_LABELS = {
  claude: "Claude Code",
  codex: "Codex"
};
function createEnvCheckService(deps) {
  const pending = /* @__PURE__ */ new Map();
  const cached = /* @__PURE__ */ new Map();
  const failures = /* @__PURE__ */ new Map();
  return {
    handle(method, params) {
      if (method !== RPC_METHODS.envCheck) {
        return Promise.resolve(failure2(ERROR_CODES.unknownMethod, { id: "error.unknownMethod", params: { method } }));
      }
      const workspaceRoot = readWorkspaceRoot(params);
      if (workspaceRoot === void 0) {
        return Promise.resolve(
          failure2(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: "workspaceRoot" } })
        );
      }
      const force = readForce(params);
      const running = pending.get(workspaceRoot);
      if (running !== void 0) return running;
      const task = cachedOrRunCheck(deps, workspaceRoot, force, cached, failures);
      pending.set(workspaceRoot, task);
      void task.then(
        () => {
          pending.delete(workspaceRoot);
        },
        () => {
          pending.delete(workspaceRoot);
        }
      );
      return task;
    }
  };
}
async function cachedOrRunCheck(deps, workspaceRoot, force, cached, failures) {
  const key = await envCacheKey(deps, workspaceRoot);
  const now = deps.now();
  if (!force) {
    const hit = cached.get(key);
    if (hit !== void 0 && now - hit.storedAt < ENV_CHECK_CACHE_TTL_MS) {
      const installedSkills = await readInstalledSkills(deps, safeHomeDirectory(deps.files));
      return { ok: true, result: { ...hit.report, installedSkills } };
    }
    const blocked2 = failures.get(key);
    if (blocked2 !== void 0 && now < blocked2.nextAt) {
      return blockedFailure(blocked2, now);
    }
  }
  const result = await runCheck(deps, workspaceRoot);
  if (result.ok) {
    failures.delete(key);
    if (reportPassed(result.result)) {
      cached.set(key, { report: result.result, storedAt: now });
    } else {
      cached.delete(key);
    }
    return result;
  }
  cached.delete(key);
  const previous = failures.get(key);
  const count = (previous?.count ?? 0) + 1;
  const delay = Math.min(
    ENV_CHECK_BACKOFF_BASE_MS * 2 ** Math.min(count - 1, 16),
    ENV_CHECK_BACKOFF_MAX_MS
  );
  failures.set(key, { count, nextAt: now + delay, error: result.error });
  return result;
}
function blockedFailure(blocked2, now) {
  const seconds = Math.max(1, Math.ceil((blocked2.nextAt - now) / 1e3));
  return failure2(blocked2.error.code, { id: "error.retryLater", params: { reason: blocked2.error.detail ?? blocked2.error.message, seconds } });
}
function reportPassed(report) {
  return report.items.every((item) => item.status === "pass");
}
async function envCacheKey(deps, workspaceRoot) {
  try {
    const output = (await deps.run("git", ["remote", "-v"], { cwd: workspaceRoot })).stdout;
    const address = pickRemoteAddress(parseRemotes(output));
    return address === void 0 ? `${workspaceRoot}\0no-remote` : `${workspaceRoot}\0${address.host}/${address.path}`;
  } catch {
    return `${workspaceRoot}\0unknown`;
  }
}
async function runCheck(deps, workspaceRoot) {
  const startedAt = deps.now();
  try {
    const collected = await collectFacts(deps, workspaceRoot);
    const items = buildEnvCheckItems(collected.facts);
    const report = {
      checkedAt: startedAt,
      backend: collected.facts.backend.status === "pass" ? collected.facts.backend.choice.kind : null,
      repository: collected.repository,
      items,
      capabilities: collected.capabilities,
      installedSkills: collected.installedSkills
    };
    logSummary(deps, report, startedAt);
    return { ok: true, result: report };
  } catch {
    deps.log("warn", LOG_EVENTS.envCheck, {
      result: "error",
      durationMs: Math.max(0, deps.now() - startedAt)
    });
    return failure2(ERROR_CODES.internal, { id: "error.unexpected.envCheck" });
  }
}
async function collectFacts(deps, workspaceRoot) {
  const home = deps.files.homeDirectory();
  const homeOutcome = home === void 0 ? { status: "fail", detail: { id: "env.detail.homeUnresolved" }, reason: "home-unresolved" } : { status: "pass", detail: home };
  const [backend, workspace, plugin, tools, orca, installedSkills] = await Promise.all([
    probeBackend(deps, workspaceRoot),
    probeWorkspace(deps.files, workspaceRoot),
    home === void 0 ? Promise.resolve(void 0) : probePlugin(deps, workspaceRoot),
    probeTools(deps),
    probeOrcaCli(deps),
    readInstalledSkills(deps, home)
  ]);
  const [commands, localIssues] = await Promise.all([
    probeCommands(deps, workspaceRoot, backend),
    shouldCheckLocalIssues(backend.outcome) ? probeLocalIssues(deps, workspaceRoot) : Promise.resolve(void 0)
  ]);
  const decided = backend.outcome.status === "pass" ? backend.outcome.choice.kind : null;
  const facts = {
    home: homeOutcome,
    backend: backend.outcome,
    workspace,
    localIssues,
    orca,
    cli: commands.cli,
    auth: commands.auth,
    repository: commands.repository,
    plugin
  };
  return {
    facts,
    repository: decided === null || decided === "markdown" ? null : backend.remote?.path ?? null,
    capabilities: await buildCapabilities(
      deps,
      workspaceRoot,
      backend,
      tools,
      plugin,
      localIssues,
      workspace
    ),
    installedSkills
  };
}
async function readInstalledSkills(deps, home) {
  try {
    if (deps.inspectSkills !== void 0) return await deps.inspectSkills();
    if (home === void 0) return [];
    return await inspectPoolSkills({ home });
  } catch {
    return [];
  }
}
function safeHomeDirectory(files) {
  try {
    return files.homeDirectory();
  } catch {
    return void 0;
  }
}
async function probeOrcaCli(deps) {
  try {
    const result = await deps.deadline(resolveOrcaCli(deps.run));
    if (!result.ok) {
      return { status: "fail", detail: { id: "env.detail.orcaTimeout" }, reason: "timeout" };
    }
    if (result.value === void 0) {
      return { status: "fail", detail: { id: "env.detail.orcaMissing" }, reason: "orca-cli-missing" };
    }
    return { status: "pass", detail: result.value.executable ?? result.value.command };
  } catch {
    return { status: "fail", detail: { id: "env.detail.orcaFailed" }, reason: "probe-failed" };
  }
}
async function probeLocalIssues(deps, workspaceRoot) {
  try {
    const result = await deps.deadline(deps.localIssues(workspaceRoot));
    return result.ok ? result.value : { status: "probe-failed" };
  } catch {
    return { status: "probe-failed" };
  }
}
var ERROR_DETAILS = {
  [ERROR_CODES.ghMissing]: { id: "error.gh-missing" },
  [ERROR_CODES.ghUnauthenticated]: { id: "error.gh-unauthenticated" },
  [ERROR_CODES.glabMissing]: { id: "error.glab-missing" },
  [ERROR_CODES.glabUnauthenticated]: { id: "error.glab-unauthenticated" },
  [ERROR_CODES.teaMissing]: { id: "error.tea-missing" },
  [ERROR_CODES.teaUnauthenticated]: { id: "error.tea-unauthenticated" }
};
async function probeBackend(deps, workspaceRoot) {
  try {
    const result = await deps.deadline(deps.resolve(workspaceRoot));
    if (!result.ok) {
      return {
        outcome: { status: "fail", detail: { id: "env.detail.backendTimeout" }, reason: "timeout" },
        remote: void 0
      };
    }
    const resolved2 = result.value;
    if (resolved2.choice.kind === "markdown" && resolved2.candidate !== void 0) {
      return {
        outcome: {
          status: "fail",
          detail: resolved2.candidate.detail,
          reason: resolved2.candidate.reason,
          backend: resolved2.candidate.kind
        },
        remote: resolved2.address
      };
    }
    return {
      outcome: {
        status: "pass",
        choice: resolved2.choice,
        detail: backendDetail(resolved2.choice, resolved2.address)
      },
      remote: resolved2.address
    };
  } catch (error) {
    if (error instanceof TrackerError) {
      const backend = ERROR_BACKENDS[error.code];
      const detail = ERROR_DETAILS[error.code];
      if (backend !== void 0 && detail !== void 0) {
        return {
          outcome: {
            status: "fail",
            detail,
            reason: error.code.endsWith("-unauthenticated") ? "cli-unauthenticated" : "cli-missing",
            backend
          },
          remote: void 0
        };
      }
    }
    return {
      outcome: { status: "fail", detail: { id: "env.detail.backendUnavailable" }, reason: "backend-unavailable" },
      remote: void 0
    };
  }
}
function backendDetail(choice, address) {
  const basis = `${choice.source}:${choice.kind}`;
  return address === void 0 ? basis : { id: "env.detail.backendWithHost", params: { basis, host: address.host } };
}
async function probeWorkspace(files, workspaceRoot) {
  const exists = await files.isFile(join6(workspaceRoot, TRACKER_DOC));
  return exists ? { status: "pass", detail: { id: "env.detail.fileExists", params: { path: TRACKER_DOC } } } : { status: "fail", detail: { id: "env.detail.fileMissing", params: { path: TRACKER_DOC } }, reason: "workspace-uninitialized" };
}
async function probeCommands(deps, workspaceRoot, backend) {
  const none = { cli: void 0, auth: void 0, repository: void 0 };
  const outcome = backend.outcome;
  if (outcome.status !== "pass") return none;
  if (outcome.choice.kind === "markdown") return none;
  const probe = probeFor(deps, outcome.choice.kind);
  const remote = backend.remote;
  const cli = await guarded(deps, probe.cli(workspaceRoot), { id: "env.detail.cliFailed" });
  if (cli.status !== "pass") return { cli, auth: void 0, repository: void 0 };
  const auth = await guarded(deps, probe.auth(workspaceRoot, remote), { id: "env.detail.authFailed" });
  if (auth.status !== "pass") return { cli, auth, repository: void 0 };
  const repository = await guarded(deps, probe.repository(workspaceRoot, remote), { id: "env.detail.repositoryFailed" });
  return { cli, auth, repository };
}
function probeFor(deps, kind) {
  switch (kind) {
    case "github":
      return deps.github;
    case "gitlab":
      return deps.gitlab;
    case "gitea":
      return deps.gitea;
  }
}
async function guarded(deps, task, failureDetail) {
  try {
    const result = await deps.deadline(task);
    return result.ok ? result.value : { status: "fail", detail: { id: "env.detail.timeout" }, reason: "timeout" };
  } catch {
    return { status: "fail", detail: failureDetail, reason: "probe-failed" };
  }
}
async function probePlugin(deps, workspaceRoot) {
  try {
    const plugins = await deps.plugins.find(workspaceRoot, MATT_PLUGIN);
    const provided = new Set(plugins.flatMap((plugin) => plugin.skills));
    const located = await Promise.all(
      REQUIRED_SKILLS.map(
        async (name) => provided.has(name) || await deps.skills.locate(workspaceRoot, name) !== void 0
      )
    );
    const missing2 = REQUIRED_SKILLS.filter((_name, index) => located[index] !== true);
    const installs = plugins.map((plugin) => `${AGENT_LABELS[plugin.agent]} ${plugin.version}`);
    if (missing2.length === 0) {
      return {
        status: "pass",
        detail: plugins.length === 0 ? { id: "env.detail.pluginFromSkills" } : { id: "env.detail.pluginVersions", params: { installs } }
      };
    }
    return {
      status: "fail",
      detail: plugins.length === 0 ? missing2.length === REQUIRED_SKILLS.length ? { id: "env.detail.pluginNotEnabled" } : { id: "env.detail.pluginSkillsMissing", params: { skills: missing2 } } : { id: "env.detail.pluginMissingSkills", params: { installs, skills: missing2 } },
      reason: "plugin-missing"
    };
  } catch {
    return { status: "fail", detail: { id: "env.detail.pluginFailed" }, reason: "probe-failed" };
  }
}
async function probeTools(deps) {
  const [gh, glab, tea] = await Promise.all([
    probeTool(deps, "gh"),
    probeTool(deps, "glab"),
    probeTool(deps, "tea")
  ]);
  return [gh, glab, tea];
}
async function probeTool(deps, name) {
  try {
    await (deps.resolveExecutable ?? resolveExecutable)(name);
  } catch {
    return { installed: false, loggedIn: false };
  }
  try {
    const hosts = await deps.deadline(readLoggedInHosts(deps.run, name));
    return { installed: true, loggedIn: hosts.ok && hosts.value.length > 0 };
  } catch {
    return { installed: true, loggedIn: false };
  }
}
async function readLoggedInHosts(run, name) {
  if (name === "tea") {
    const output2 = await run("tea", ["logins", "list", "--output", "json"]);
    return parseTeaLoginHosts(output2.stdout);
  }
  const output = await run(name, ["auth", "status"]);
  return parseLoggedInHosts(`${output.stdout}
${output.stderr}`);
}
async function buildCapabilities(deps, workspaceRoot, backend, tools, plugin, localIssues, workspace) {
  const poolSkills = await Promise.all(
    [FLOW_COMMANDS.intakeBug.name, FLOW_COMMANDS.intakeFeature.name].map(
      async (name) => ({
        id: `skill.${name}`,
        category: "host-service",
        status: await deps.skills.locate(workspaceRoot, name) === void 0 ? "missing" : "present"
      })
    )
  );
  const cli = tools.map(
    (tool, index) => ({
      id: index === 0 ? ORCA_CAPABILITY_IDS.cliGh : index === 1 ? ORCA_CAPABILITY_IDS.cliGlab : ORCA_CAPABILITY_IDS.cliTea,
      category: "host-service",
      status: tool.installed ? "present" : "missing"
    })
  );
  const auth = tools.map(
    (tool, index) => ({
      id: index === 0 ? ORCA_CAPABILITY_IDS.cliGhAuth : index === 1 ? ORCA_CAPABILITY_IDS.cliGlabAuth : ORCA_CAPABILITY_IDS.cliTeaAuth,
      category: "host-service",
      status: tool.loggedIn ? "present" : "missing"
    })
  );
  return [
    ...cli,
    ...auth,
    {
      id: ORCA_CAPABILITY_IDS.remote,
      category: "host-service",
      status: backend.remote === void 0 ? "missing" : "present"
    },
    {
      id: ORCA_CAPABILITY_IDS.workspace,
      category: "host-service",
      status: workspace.status === "pass" ? "present" : "missing"
    },
    {
      id: ORCA_CAPABILITY_IDS.localIssues,
      category: "host-service",
      status: localIssues?.status === "found" ? "present" : "missing"
    },
    ...poolSkills,
    {
      id: ORCA_CAPABILITY_IDS.plugin,
      category: "host-service",
      status: plugin?.status === "pass" ? "present" : "missing"
    }
  ];
}
function logSummary(deps, report, startedAt) {
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  for (const item of report.items) {
    if (item.status === "pass") passed += 1;
    else if (item.status === "fail") failed += 1;
    else skipped += 1;
  }
  deps.log("info", LOG_EVENTS.envCheck, {
    result: "ok",
    backend: report.backend,
    durationMs: Math.max(0, deps.now() - startedAt),
    passed,
    failed,
    skipped
  });
}
function readWorkspaceRoot(params) {
  if (typeof params !== "object" || params === null) return void 0;
  if (!("workspaceRoot" in params)) return void 0;
  const root = params.workspaceRoot;
  return typeof root === "string" && root.length > 0 ? root : void 0;
}
function readForce(params) {
  return typeof params === "object" && params !== null && "force" in params && params.force === true;
}
function failure2(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/worker/link-open-service.ts
var LINK_OPEN_TIMEOUT_MS = 15e3;
var MAX_URL_LENGTH = 8192;
var UNSAFE_URL_CHARS = /[\u0000-\u001f\u007f-\u009f\s]/;
function createLinkOpenService(deps) {
  return {
    handle(input) {
      return openLink(deps, input);
    }
  };
}
async function openLink(deps, input) {
  if (!isRecord(input)) {
    return failure3(ERROR_CODES.invalidParams, { id: "error.linkParams" });
  }
  const destination = input["destination"];
  if (destination !== "orca" && destination !== "external") {
    return failure3(ERROR_CODES.invalidParams, { id: "error.linkDestination" });
  }
  const url = normalizeUrl(input["url"], destination);
  if (url === void 0) {
    return failure3(
      ERROR_CODES.invalidParams,
      destination === "orca" ? { id: "error.linkHttpOnly" } : { id: "error.linkHttpOrMailto" }
    );
  }
  return destination === "orca" ? await openInOrca(deps, url) : await openExternal(deps, url);
}
function normalizeUrl(raw, destination) {
  if (typeof raw !== "string") return void 0;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_URL_LENGTH) return void 0;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return void 0;
  }
  if (destination === "external" && UNSAFE_URL_CHARS.test(parsed.href)) return void 0;
  if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  if (destination === "external" && parsed.protocol === "mailto:") return parsed.href;
  return void 0;
}
async function openInOrca(deps, url) {
  const workspaceRoot = await deps.getWorkspaceRoot().catch(() => null);
  const cli = await resolveOrcaCli(deps.run, {
    ...deps.candidates === void 0 ? {} : { candidates: deps.candidates() },
    ...workspaceRoot === null ? {} : { cwd: workspaceRoot }
  });
  if (cli === void 0) {
    return failure3(
      ERROR_CODES.orcaMissing,
      { id: "error.orca-missing" }
    );
  }
  const args = [
    "tab",
    "create",
    "--url",
    url,
    ...workspaceRoot === null ? [] : ["--worktree", `path:${workspaceRoot}`],
    "--focus",
    "--json"
  ];
  try {
    const output = await deps.run(cli.command, args, {
      ...workspaceRoot === null ? {} : { cwd: workspaceRoot },
      timeoutMs: LINK_OPEN_TIMEOUT_MS
    });
    if (!tabCreated(output.stdout)) {
      return failure3(ERROR_CODES.internal, { id: "error.linkTabResult" });
    }
    return { ok: true, result: { opened: true, destination: "orca" } };
  } catch (error) {
    return failure3(ERROR_CODES.internal, { id: "error.linkOrcaFailed", params: { detail: cliFailureDetail(error) } });
  }
}
async function openExternal(deps, url) {
  const platform = deps.platform ?? process.platform;
  const [command, args] = externalOpenCommand(url, platform);
  try {
    await deps.run(command, args, { timeoutMs: LINK_OPEN_TIMEOUT_MS });
    return { ok: true, result: { opened: true, destination: "external" } };
  } catch (error) {
    return failure3(ERROR_CODES.internal, { id: "error.linkExternalFailed", params: { detail: cliFailureDetail(error) } });
  }
}
function externalOpenCommand(url, platform) {
  if (platform === "darwin") return ["open", [url]];
  if (platform === "win32") return ["rundll32.exe", ["url.dll,FileProtocolHandler", url]];
  return ["xdg-open", [url]];
}
function tabCreated(stdout) {
  try {
    const value = JSON.parse(stdout);
    if (!isRecord(value) || value["ok"] !== true) return false;
    const result = value["result"];
    return isRecord(result) && typeof result["browserPageId"] === "string" && result["browserPageId"].length > 0;
  } catch {
    return false;
  }
}
function cliFailureDetail(error) {
  if (error instanceof CommandError) {
    const envelope = parseErrorEnvelope(error.stdout);
    return envelope ?? commandFailureDetail(error);
  }
  return error instanceof Error ? error.message : String(error);
}
function parseErrorEnvelope(stdout) {
  try {
    const value = JSON.parse(stdout);
    if (!isRecord(value) || !isRecord(value["error"])) return void 0;
    const message = value["error"]["message"];
    if (typeof message !== "string" || message.length === 0) return void 0;
    const code = value["error"]["code"];
    const text = typeof code === "string" && code.length > 0 ? `${code}: ${message}` : message;
    return text.length > 200 ? `${text.slice(0, 200)}\u2026` : text;
  } catch {
    return void 0;
  }
}
function failure3(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/worker/log.ts
function createLog(orca) {
  return (level, event, fields2) => {
    try {
      orca.log(`[mattwf] ${level} ${event} ${JSON.stringify(fields2)}`);
    } catch {
      console.error("[mattwf] failed to write a log entry", event);
    }
  };
}

// src/worker/probe-deadline.ts
var ENV_PROBE_TIMEOUT_MS = 1e4;
function createProbeDeadline(timer, timeoutMs) {
  return async (task) => {
    let settled = false;
    let dispose = () => void 0;
    const timeout = new Promise((resolve2) => {
      dispose = timer.timeout(() => {
        if (settled) return;
        settled = true;
        resolve2({ ok: false });
      }, timeoutMs);
    });
    const finished = task.then(
      (value) => ({ ok: true, value }),
      (error) => {
        throw error instanceof Error ? error : new Error(String(error));
      }
    );
    try {
      return await Promise.race([finished, timeout]);
    } finally {
      settled = true;
      dispose();
    }
  };
}

// src/worker/repository-scope.ts
import { stat as stat8 } from "node:fs/promises";
import { normalize } from "node:path";
function createRepositoryScopeResolver(deps) {
  const exists = deps.exists ?? directoryExists;
  const cache = /* @__PURE__ */ new Map();
  return (workspaceRoot) => {
    const cached = cache.get(workspaceRoot);
    if (cached !== void 0) return cached;
    const resolving = resolveScope(deps, exists, workspaceRoot);
    const pending = resolving.then((root) => root ?? workspaceRoot);
    cache.set(workspaceRoot, pending);
    void resolving.then((root) => {
      if (root === void 0 && cache.get(workspaceRoot) === pending) {
        cache.delete(workspaceRoot);
      }
    });
    return pending;
  };
}
async function resolveScope(deps, exists, workspaceRoot) {
  try {
    const output = await deps.run("git", ["worktree", "list", "--porcelain"], {
      cwd: workspaceRoot
    });
    return await pickExistingRoot(parseWorktreeRoots(output.stdout).map(normalize), exists);
  } catch {
    return void 0;
  }
}
async function directoryExists(path) {
  try {
    await stat8(path);
    return true;
  } catch (error) {
    return error.code !== "ENOENT";
  }
}

// src/protocol/link-open.ts
var LINK_OPEN_METHOD = "link.open";

// src/protocol/skill-command.ts
var SKILL_COMMAND_STYLES = ["claude", "omp", "codex"];
var DEFAULT_SKILL_COMMAND_STYLE = "claude";
var SKILL_COMMAND_SETTING_KEY = "skillCommand";
var SKILL_COMMAND_SETTING_VALUES = ["auto", ...SKILL_COMMAND_STYLES];
var SKILL_COMMAND_METHOD = "skill.command";

// src/worker/rpc-params.ts
function readWorkspaceRoot2(params) {
  if (typeof params !== "object" || params === null) return void 0;
  if (!("workspaceRoot" in params)) return void 0;
  const root = params.workspaceRoot;
  return typeof root === "string" && root.length > 0 ? root : void 0;
}
function readTicketParams(params) {
  const workspaceRoot = readWorkspaceRoot2(params);
  if (workspaceRoot === void 0 || typeof params !== "object" || params === null) return void 0;
  if (!("ref" in params)) return void 0;
  const ref = params.ref;
  if (typeof ref !== "string" || ref.length === 0) return void 0;
  if (!("number" in params)) return void 0;
  const number = params.number;
  if (number !== null && !(typeof number === "number" && Number.isInteger(number) && number > 0)) {
    return void 0;
  }
  return { workspaceRoot, ref, number };
}

// src/worker/rpc-bridge.ts
var WORKSPACE_CANDIDATES_EVENT = "workspace.candidates";
var reportedCandidates;
function resetWorkspaceCandidatesReport() {
  reportedCandidates = void 0;
}
var SNAPSHOT_REFRESHED_EVENT = "snapshot.refreshed";
var SKILL_INSTALL_REQUEST = "skills.install";
var SKILL_UPDATE_REQUEST = "skills.update";
var SKILL_REMOVE_REQUEST = "skills.remove";
var OPEN_WORKSPACE_REQUEST = "workspace.open";
var WORKSPACE_CURRENT_REQUEST = "workspace.current";
function registerRpcHandlers(orca, deps) {
  for (const method of Object.values(RPC_METHODS)) {
    orca.panels.handle(method, async (input) => {
      const prepared = await prepareParams(deps, orca, method, input);
      if (!prepared.ok) return prepared.result;
      return dispatch(deps, method, prepared.params);
    });
  }
  orca.panels.handle(OPEN_WORKSPACE_REQUEST, async (input) => {
    const path = isRecord(input) && typeof input["path"] === "string" ? input["path"] : void 0;
    const target = await resolveWorkspaceTarget(orca, deps, path);
    if (target === void 0) {
      return {
        ok: false,
        error: errorBody(
          ERROR_CODES.invalidParams,
          path === void 0 ? { id: "error.workspaceUnknown" } : { id: "error.workspaceNotInOrca", params: { path } }
        )
      };
    }
    await orca.host.call("workspace.open", { workspaceId: target.id });
    await deps.workspace.prefer(target.path);
    return { ok: true, result: { opened: true, path: target.path } };
  });
  orca.panels.handle(LINK_OPEN_METHOD, (input) => deps.linkOpen.handle(input));
  orca.panels.handle(SKILL_INSTALL_REQUEST, async () => {
    try {
      return { ok: true, result: await installPoolSkills() };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: ERROR_CODES.internal,
          message: error instanceof Error ? error.message : String(error)
        }
      };
    }
  });
  orca.panels.handle(SKILL_UPDATE_REQUEST, async (input) => {
    const parsed = readSkillUpdateParams(input);
    if (parsed === void 0) {
      return {
        ok: false,
        error: errorBody(ERROR_CODES.invalidParams, {
          id: "error.missingParams",
          params: { params: "skill, directory, digest" }
        })
      };
    }
    try {
      const result = await (deps.updateSkill ?? updatePoolSkill)(parsed);
      return { ok: true, result };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: ERROR_CODES.internal,
          message: error instanceof Error ? error.message : String(error)
        }
      };
    }
  });
  orca.panels.handle(SKILL_REMOVE_REQUEST, async (input) => {
    const parsed = readSkillRemoveParams(input);
    if (parsed === void 0) {
      return {
        ok: false,
        error: errorBody(ERROR_CODES.invalidParams, {
          id: "error.missingParams",
          params: { params: "skill, directory, state" }
        })
      };
    }
    try {
      const result = await (deps.removeSkill ?? removePoolSkill)(parsed);
      return { ok: true, result };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: ERROR_CODES.internal,
          message: error instanceof Error ? error.message : String(error)
        }
      };
    }
  });
  orca.panels.handle(
    AVATAR_READ_METHOD,
    (input, context) => deps.avatar.read(input, context.signal)
  );
  orca.panels.handle(SKILL_COMMAND_METHOD, async (input) => {
    try {
      return { ok: true, result: await deps.skillCommand.resolve(readWorkspaceRoot2(input)) };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: ERROR_CODES.internal,
          message: error instanceof Error ? error.message : String(error)
        }
      };
    }
  });
  orca.panels.handle(WORKSPACE_CURRENT_REQUEST, async () => {
    deps.workspace.invalidate();
    const resolution = await deps.workspace.resolve();
    if (resolution.status === "resolved") {
      return {
        ok: true,
        result: { root: resolution.root, contextKey: resolution.contextKey, candidates: [] }
      };
    }
    reportWorkspaceFailure(orca, resolution, deps.log);
    return {
      ok: true,
      result: {
        root: null,
        contextKey: resolution.contextKey,
        candidates: panelCandidates(resolution.candidates)
      }
    };
  });
}
function dispatch(deps, method, params) {
  if (method === RPC_METHODS.envCheck) return deps.envCheck.handle(method, params);
  if (method === RPC_METHODS.snapshotCache) return deps.snapshot.cache(params);
  if (method === RPC_METHODS.ticketWorktree) return deps.worktree.handle(method, params);
  if (method === RPC_METHODS.ticketGet || method === RPC_METHODS.ticketRelationships || method === RPC_METHODS.ticketUpdate || method === RPC_METHODS.ticketOptions || method === RPC_METHODS.ticketDelete) {
    return deps.ticket.handle(method, params);
  }
  return deps.snapshot.handle(method, params);
}
async function prepareParams(deps, orca, method, input) {
  const explicit = readWorkspaceRoot2(input);
  if (explicit !== void 0) {
    await deps.workspace.prefer(explicit);
    resetWorkspaceCandidatesReport();
    return { ok: true, params: input };
  }
  if (method === RPC_METHODS.snapshotRefresh) deps.workspace.invalidate();
  const resolution = await deps.workspace.resolve();
  if (resolution.status === "resolved") {
    resetWorkspaceCandidatesReport();
    const base = isRecord(input) ? input : {};
    return { ok: true, params: { ...base, workspaceRoot: resolution.root } };
  }
  reportWorkspaceFailure(orca, resolution, deps.log);
  return {
    ok: false,
    result: {
      ok: false,
      error: errorBody(ERROR_CODES.invalidParams, workspaceFailureMessage(resolution))
    }
  };
}
function reportWorkspaceFailure(orca, resolution, log) {
  const ids = resolution.candidates.map((candidate) => candidate.id).sort().join("");
  const key = `${resolution.contextKey}\0${resolution.status}\0${ids}`;
  if (key === reportedCandidates) return;
  reportedCandidates = key;
  postWorkspaceCandidates(orca, resolution);
  log("warn", LOG_EVENTS.snapshot, {
    result: "error",
    reason: resolution.status,
    candidates: resolution.candidates.length
  });
}
function workspaceFailureMessage(resolution) {
  if (resolution.candidates.length > 0) {
    return { id: "error.workspaceAmbiguous" };
  }
  return { id: "error.workspaceNone" };
}
function panelCandidates(candidates) {
  return candidates.map((candidate) => ({
    id: candidate.id,
    name: candidate.name,
    path: candidate.path,
    branch: candidate.branch ?? "",
    project: candidate.project ?? "",
    kind: candidate.kind
  }));
}
function postWorkspaceCandidates(orca, resolution) {
  const payload = {
    contextKey: resolution.contextKey,
    candidates: panelCandidates(resolution.candidates)
  };
  orca.panels.post(WORKSPACE_CANDIDATES_EVENT, payload);
}
async function resolveWorkspaceTarget(orca, deps, path) {
  if (path !== void 0) {
    const list = await orca.host.call("workspace.list").catch(() => null);
    if (!isRecord(list) || !Array.isArray(list["workspaces"])) return void 0;
    for (const entry of list["workspaces"]) {
      if (!isRecord(entry) || entry["path"] !== path) continue;
      const id = entry["id"];
      if (typeof id === "string") return { id, path };
    }
    return void 0;
  }
  const resolution = await deps.workspace.resolve();
  if (resolution.status !== "resolved") return void 0;
  return { id: resolution.candidate.id, path: resolution.root };
}
function readSkillUpdateParams(input) {
  if (!isRecord(input)) return void 0;
  const skill = input["skill"];
  const directory = input["directory"];
  const digest = input["digest"];
  if (typeof skill !== "string" || skill.length === 0) return void 0;
  if (typeof directory !== "string" || directory.length === 0) return void 0;
  if (typeof digest !== "string") return void 0;
  return { skill, directory, digest };
}
function readSkillRemoveParams(input) {
  if (!isRecord(input)) return void 0;
  const skill = input["skill"];
  const directory = input["directory"];
  const state = input["state"];
  const digest = input["digest"];
  if (typeof skill !== "string" || skill.length === 0) return void 0;
  if (typeof directory !== "string" || directory.length === 0) return void 0;
  if (state !== "current" && state !== "different") return void 0;
  if (state === "different" && typeof digest !== "string") return void 0;
  return {
    skill,
    directory,
    state,
    ...typeof digest === "string" ? { digest } : {}
  };
}

// src/core/skill-command.ts
var AGENT_KIND_STYLE = {
  claude: "claude",
  openclaude: "claude",
  opencode: "claude",
  opencode2: "claude",
  zcode: "claude",
  grok: "claude",
  codex: "codex",
  omp: "omp",
  pi: "omp"
};
function resolveSkillCommand(inputs) {
  const setting = toSkillCommandStyle(inputs.setting);
  if (setting !== null) return { style: setting, source: "setting" };
  if (inputs.detected !== null) return { style: inputs.detected, source: "detected" };
  if (inputs.remembered !== null) return { style: inputs.remembered, source: "remembered" };
  return { style: DEFAULT_SKILL_COMMAND_STYLE, source: "default" };
}
function styleForAgents(agents) {
  const known = agents.filter((agent) => AGENT_KIND_STYLE[agent.kind] !== void 0);
  if (known.length === 0) return null;
  const live = known.filter((agent) => agent.state !== "done");
  const pool = live.length > 0 ? live : known;
  const styles = new Set(pool.map((agent) => AGENT_KIND_STYLE[agent.kind]));
  if (styles.size !== 1) return null;
  const [style] = styles;
  return style ?? null;
}
function toSkillCommandStyle(value) {
  if (value === null || value === void 0) return null;
  return SKILL_COMMAND_STYLES.find((style) => style === value) ?? null;
}

// src/worker/skill-command-service.ts
var SKILL_COMMAND_STORAGE_KEY = "skillCommand.style";
function createSkillCommandService(host) {
  return {
    async resolve(workspaceRoot) {
      const setting = await readOrNull(() => host.getSetting(SKILL_COMMAND_SETTING_KEY));
      const detected = await detect(host);
      const remembered = toSkillCommandStyle(await readOrNull(() => host.readRemembered()));
      const resolution = resolveSkillCommand({ setting, detected, remembered });
      if (resolution.source === "detected") {
        await write(() => host.writeRemembered(resolution.style));
      }
      const plugins = resolution.style === "codex" ? await readOrNull(() => host.codexPlugins()) ?? [] : [];
      const base = {
        ...resolution,
        ...plugins.length > 0 ? { plugins } : {}
      };
      if (workspaceRoot === void 0) return base;
      const commands = ["intakeFeature", "intakeBug"];
      const missingIntakeSkills = [];
      for (const command of commands) {
        const name = FLOW_COMMANDS[command].name;
        if (await readOrNull(() => host.hasSkill(workspaceRoot, name)) === false) {
          missingIntakeSkills.push(name);
        }
      }
      return missingIntakeSkills.length > 0 ? { ...base, missingIntakeSkills } : base;
    }
  };
}
async function detect(host) {
  const agents = await readOrNull(() => host.listAgents());
  if (agents === null) return null;
  return styleForAgents(agents);
}
async function readOrNull(read) {
  try {
    return await read();
  } catch {
    return null;
  }
}
async function write(writeStep) {
  try {
    await writeStep();
  } catch {
  }
}

// src/core/blockers.ts
function mergeNativeBlockers(tickets, native) {
  return tickets.map((ticket) => {
    if (ticket.state !== "open") return ticket;
    const count = native.open.get(ticket.ref);
    const blockedBy = native.blockedBy.get(ticket.ref);
    if ((count === void 0 || count <= 0) && (blockedBy === void 0 || blockedBy.length === 0)) {
      return ticket;
    }
    return {
      ...ticket,
      ...count === void 0 || count <= 0 ? {} : { openBlockers: count },
      ...blockedBy === void 0 || blockedBy.length === 0 ? {} : { blockedBy }
    };
  });
}
var NO_NATIVE_BLOCKERS = { open: /* @__PURE__ */ new Map(), blockedBy: /* @__PURE__ */ new Map() };
function recountBlockers(tickets) {
  const states = new Map(tickets.map((ticket) => [ticket.ref, ticket.state]));
  return tickets.map((ticket) => {
    if (ticket.state !== "open" || ticket.blockedBy === void 0 || ticket.blockedBy.length === 0) {
      return ticket;
    }
    return { ...ticket, openBlockers: countOpenBlockers(ticket.blockedBy, states) };
  });
}
function refsBlockedBy(native, changed, loaded) {
  const refs = /* @__PURE__ */ new Set();
  for (const [ref, blockers] of native.blockedBy) {
    if (blockers.some((blocker) => changed.has(blocker))) refs.add(ref);
  }
  for (const [ref, count] of native.open) {
    const blockers = native.blockedBy.get(ref);
    if (count > 0 && (blockers === void 0 || blockers.some((blocker) => !loaded.has(blocker)))) {
      refs.add(ref);
    }
  }
  return [...refs];
}
function replaceNativeBlockers(previous, read, fresh) {
  const combine = (before, after) => new Map([...[...before].filter(([ref]) => !read.has(ref)), ...after]);
  return {
    open: combine(previous.open, fresh.open),
    blockedBy: combine(previous.blockedBy, fresh.blockedBy)
  };
}

// src/core/classify.ts
function categorize(labels, names) {
  if (labels.includes(names.bug)) return "bug";
  if (labels.includes(names.enhancement)) return "enhancement";
  return null;
}
function isWayfinderTicket(labels) {
  return labels.some((label) => label.startsWith(WAYFINDER_LABEL_PREFIX));
}
function classify(ticket, names) {
  if (ticket.state === "closed") return "closed";
  if (ticket.openBlockers > 0) return "blocked";
  if (ticket.labels.includes(names.readyForAgent)) return "ready";
  return "open";
}
function classifyTickets(tickets, names) {
  return tickets.map((ticket) => ({
    ...ticket,
    category: categorize(ticket.labels, names),
    status: classify(ticket, names)
  }));
}

// src/core/merge.ts
function mergeTickets(base, changes) {
  const positions = /* @__PURE__ */ new Map();
  const merged = [];
  for (const ticket of base) {
    if (!positions.has(ticket.ref)) positions.set(ticket.ref, merged.length);
    merged.push(ticket);
  }
  for (const change of changes) {
    const at = positions.get(change.ref);
    if (at === void 0) {
      positions.set(change.ref, merged.length);
      merged.push(change);
      continue;
    }
    const existing = merged[at];
    if (existing !== void 0 && isNewer(change, existing)) merged[at] = change;
  }
  return merged;
}
function withLinkedPullRequests(tickets, links) {
  if (links === void 0) return tickets;
  return tickets.map((ticket) => {
    const current = links.get(ticket.ref);
    if (current === void 0) return ticket;
    const { linkedPullRequests: _previous, ...rest } = ticket;
    return current.length === 0 ? rest : { ...rest, linkedPullRequests: current };
  });
}
function withOpenBlockerCounts(tickets, counts) {
  if (counts === void 0) return tickets;
  return tickets.map((ticket) => {
    const openBlockers = counts.get(ticket.ref);
    return openBlockers === void 0 ? ticket : { ...ticket, openBlockers };
  });
}
function isNewer(candidate, current) {
  const left = timestamp(candidate.updatedAt);
  const right = timestamp(current.updatedAt);
  if (left === void 0 || right === void 0) return candidate.updatedAt >= current.updatedAt;
  return left >= right;
}
function timestamp(value) {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? void 0 : parsed;
}

// src/core/skill-action.ts
function decideSkillAction(ticket, names, options) {
  const status = classify(ticket, names);
  if (status === "closed") return blocked("closed");
  if (status === "blocked") return blocked("blocked");
  if (ticket.labels.includes(names.wontfix)) return blocked("wontfix");
  if (ticket.labels.includes(names.readyForHuman)) return blocked("ready-for-human");
  if (ticket.labels.includes(names.needsTriage)) {
    return { skillAction: "triage", skillActionReason: "needs-triage" };
  }
  if (ticket.labels.includes(names.needsInfo)) {
    return { skillAction: "triage", skillActionReason: "needs-info" };
  }
  if (status === "ready") {
    if (categorize(ticket.labels, names) === "bug") {
      return { skillAction: "diagnose", skillActionReason: "bug" };
    }
    const hasSubIssues = options?.hasSubIssues === true || (ticket.subIssueCount ?? 0) > 0;
    return {
      skillAction: hasSubIssues ? "implement-spec" : "implement",
      skillActionReason: "ready-for-agent"
    };
  }
  if (isWayfinderTicket(ticket.labels)) {
    return { skillAction: "wayfinder", skillActionReason: "wayfinder" };
  }
  return { skillAction: "triage", skillActionReason: "untriaged" };
}
function withSkillActions(tickets, names) {
  const parentsWithChildren = /* @__PURE__ */ new Set();
  for (const ticket of tickets) {
    if (ticket.parent !== void 0 && ticket.parent !== ticket.ref) {
      parentsWithChildren.add(ticket.parent);
    }
  }
  return tickets.map((ticket) => ({
    ...ticket,
    ...decideSkillAction(ticket, names, { hasSubIssues: parentsWithChildren.has(ticket.ref) })
  }));
}
function blocked(reason) {
  return { skillAction: "none", skillActionReason: reason };
}

// src/core/work-progress.ts
function isOpenDraft(pullRequest) {
  return pullRequest.state === "open" && pullRequest.draft !== false;
}
var BRANCH_PATTERNS = [
  /^(?:bugfix|feat)\/(\d+)(?:-.+)?$/,
  /^.+\/issue-(\d+)(?:-.+)?$/,
  /^(?:.+\/)?ticket-(\d+)(?:-.+)?$/
];
function branchNamesTicket(branch, number) {
  const digits = String(number);
  return BRANCH_PATTERNS.some((pattern) => pattern.exec(branch)?.[1] === digits);
}
function workProgressOf(ticket, branches) {
  if (ticket.status === "closed") return void 0;
  const pullRequests = ticket.linkedPullRequests ?? [];
  const hasDraft = pullRequests.some(isOpenDraft);
  if (hasDraft && ticket.status !== "blocked") return "in-progress";
  if (!hasDraft && pullRequests.length > 0) return "ready-to-close";
  const { number } = ticket;
  if (number !== null) {
    for (const branch of branches) if (branchNamesTicket(branch, number)) return "in-progress";
  }
  return void 0;
}
function workProgressMap(tickets, branches) {
  const map = {};
  for (const ticket of tickets) {
    const progress = workProgressOf(ticket, branches);
    if (progress !== void 0) map[ticket.ref] = progress;
  }
  return map;
}

// src/core/agent-state.ts
var STATE_RANK = {
  stopped: 1,
  working: 2,
  waiting: 3
};
function mapOrcaWorkspaceState(raw) {
  switch (raw) {
    case "working":
      return "working";
    case "permission":
      return "waiting";
    case "done":
    case "active":
    case "inactive":
      return "stopped";
    default:
      return void 0;
  }
}
function normalizeWorktreePath(path, caseInsensitive = false) {
  const slashed = (caseInsensitive ? path.replaceAll("\\", "/") : path).replace(/\/+/g, "/");
  const trimmed = slashed.length > 1 && !(caseInsensitive && /^[a-z]:\/$/i.test(slashed)) ? slashed.replace(/\/+$/, "") : slashed;
  return caseInsensitive ? trimmed.toLowerCase() : trimmed;
}
function isBetter(candidate, current) {
  const diff = STATE_RANK[candidate.state] - STATE_RANK[current.state];
  if (diff !== 0) return diff > 0;
  if (candidate.lastActivityAt === null) return false;
  return current.lastActivityAt === null || candidate.lastActivityAt > current.lastActivityAt;
}
function agentStateMap(tickets, workProgress, workspaces, repoWorktreePaths, options = {}) {
  const caseInsensitive = options.caseInsensitivePaths === true;
  const repoPaths = /* @__PURE__ */ new Set();
  for (const path of repoWorktreePaths) {
    repoPaths.add(normalizeWorktreePath(path, caseInsensitive));
  }
  if (repoPaths.size === 0) return {};
  const candidates = [];
  for (const workspace of workspaces) {
    if (!repoPaths.has(normalizeWorktreePath(workspace.path, caseInsensitive))) continue;
    if (workspace.branch === null) continue;
    const branch = normalizeBranch(workspace.branch);
    if (branch.length === 0) continue;
    if (workspace.status === void 0) continue;
    const state = mapOrcaWorkspaceState(workspace.status.state);
    if (state === void 0) continue;
    const rawTime = workspace.status.lastActivityAt;
    const lastActivityAt = typeof rawTime === "number" && Number.isFinite(rawTime) ? rawTime : null;
    candidates.push({ branch, state, lastActivityAt });
  }
  if (candidates.length === 0) return {};
  const map = {};
  for (const ticket of tickets) {
    if (workProgress[ticket.ref] !== "in-progress") continue;
    if (ticket.number === null) continue;
    let best;
    for (const candidate of candidates) {
      if (!branchNamesTicket(candidate.branch, ticket.number)) continue;
      const entry = {
        state: candidate.state,
        lastActivityAt: candidate.lastActivityAt
      };
      if (best === void 0 || isBetter(entry, best)) best = entry;
    }
    if (best !== void 0) map[ticket.ref] = best;
  }
  return map;
}

// src/worker/refresh-guard.ts
function createRefreshGuard(options = {}) {
  const baseMs = options.baseMs ?? 5e3;
  const maxMs = options.maxMs ?? 3e5;
  const states = /* @__PURE__ */ new Map();
  function stateOf(key) {
    let state = states.get(key);
    if (state === void 0) {
      state = { failuresSinceSuccess: 0, coolingUntil: 0 };
      states.set(key, state);
    }
    return state;
  }
  return {
    blockedUntil(key, at) {
      const state = states.get(key);
      if (state === void 0 || state.coolingUntil <= at) return null;
      return state.coolingUntil;
    },
    noteSuccess(key) {
      const state = stateOf(key);
      state.failuresSinceSuccess = 0;
      state.coolingUntil = 0;
    },
    noteFailure(key, at) {
      const state = stateOf(key);
      state.failuresSinceSuccess += 1;
      const backoffMs = Math.min(
        baseMs * 2 ** Math.min(state.failuresSinceSuccess - 1, 16),
        maxMs
      );
      state.coolingUntil = at + backoffMs;
      return state.coolingUntil;
    },
    view(key) {
      const state = states.get(key);
      return state === void 0 ? { failuresSinceSuccess: 0, coolingUntil: 0 } : { ...state };
    }
  };
}

// src/core/metrics.ts
var PRESSURE_THRESHOLDS = {
  /** 开放积压低于 10 张算轻松。 */
  backlogLightUnder: 10,
  /** 开放积压达到 30 张算吃紧。 */
  backlogTightFrom: 30,
  /** 近 30 天净流入 0 或更少算轻松。 */
  netFlowLightMax: 0,
  /** 近 30 天净流入达到 6 张算吃紧。 */
  netFlowTightFrom: 6,
  /** 阻塞占比低于 15% 算轻松。 */
  blockedRatioLightUnder: 0.15,
  /** 阻塞占比高于 35% 算吃紧。 */
  blockedRatioTightOver: 0.35,
  /** 陈旧率低于 20% 算轻松。 */
  staleRatioLightUnder: 0.2,
  /** 陈旧率高于 40% 算吃紧。 */
  staleRatioTightOver: 0.4,
  /** 停滞票 3 张及以下算轻松。 */
  stalledLightMax: 3,
  /** 停滞票达到 11 张算吃紧。 */
  stalledTightFrom: 11,
  /** 陈旧与流量指标的观察窗口（天），同时用于“陈旧票”的判定。 */
  windowDays: 30
};
var DAY_MS = 864e5;
var MAX_ATTENTION = 5;
function computeMetrics(input) {
  const { tickets, now } = input;
  const windowMs = PRESSURE_THRESHOLDS.windowDays * DAY_MS;
  const open = tickets.filter((ticket) => ticket.state === "open");
  const closed = tickets.filter((ticket) => ticket.state === "closed");
  const openBacklog = open.length;
  const readyCapacity = open.filter((ticket) => ticket.status === "ready").length;
  const blocked2 = open.filter((ticket) => ticket.status === "blocked").length;
  const blockedRatio = openBacklog === 0 ? 0 : blocked2 / openBacklog;
  const needsTriage = open.filter(
    (ticket) => ticket.category === null && !isWayfinderTicket(ticket.labels)
  ).length;
  const stalled = open.filter((ticket) => ticket.status === "open").length;
  const staleTickets = input.timestamps ? open.filter((ticket) => olderThan(ticket.createdAt, now, windowMs)) : [];
  const staleCount = input.timestamps ? available(staleTickets.length) : unavailable("no-timestamps");
  const staleRatio = input.timestamps ? available(openBacklog === 0 ? 0 : staleTickets.length / openBacklog) : unavailable("no-timestamps");
  const oldestUpdateDays = input.timestamps ? available(oldestUpdateDaysOf(open, now)) : unavailable("no-timestamps");
  const openedLast30Days = input.timestamps ? available(countCreatedWithin(tickets, now, windowMs)) : unavailable("no-timestamps");
  const closedLast30Days = closedWithin(closed, input.timestamps, now, windowMs);
  const netFlow = flowOf(openedLast30Days, closedLast30Days);
  const longestBlockerChain = hasBlockerEdges(tickets) ? available(longestChain(open)) : unavailable("no-dependency-edges");
  const coverage = {
    // 已加载数与总数直接用快照字段，指标里只记样本是否被后端上限截断。
    truncated: input.total > tickets.length
  };
  const pressure = pressureOf({
    openBacklog,
    blockedRatio,
    netFlow,
    staleRatio,
    stalled,
    blockersFinalized: input.blockersFinalized
  });
  return {
    openBacklog,
    readyCapacity,
    blockedRatio,
    needsTriage,
    stalled,
    staleCount,
    staleRatio,
    oldestUpdateDays,
    longestBlockerChain,
    openedLast30Days,
    closedLast30Days,
    netFlow,
    coverage,
    pressure,
    attention: attentionOf(input, open, windowMs)
  };
}
function pressureOf(input) {
  const scale = scaleDimension(input.openBacklog, input.netFlow);
  const blocking = blockingDimension(input.blockedRatio, input.blockersFinalized);
  const freshness = freshnessDimension(input.staleRatio, input.stalled);
  const dimensions = [scale, blocking, freshness];
  const tiers = dimensions.flatMap((dimension) => dimension.tier === null ? [] : [dimension.tier]);
  return { tier: worstTier(tiers), dimensions };
}
function scaleDimension(openBacklog, netFlow) {
  const metrics = [
    { metric: "backlog", value: openBacklog, tier: tierByBacklog(openBacklog) }
  ];
  const gaps = [];
  if (netFlow.value === null) {
    gaps.push(netFlow.gap ?? "no-closed-time");
  } else {
    metrics.push({ metric: "netFlow", value: netFlow.value, tier: tierByNetFlow(netFlow.value) });
  }
  return dimensionReport("scale", metrics, gaps);
}
function blockingDimension(blockedRatio, blockersFinalized) {
  return dimensionReport(
    "blocking",
    [
      {
        metric: "blockedRatio",
        value: blockedRatio,
        tier: tierByRatio(
          blockedRatio,
          PRESSURE_THRESHOLDS.blockedRatioLightUnder,
          PRESSURE_THRESHOLDS.blockedRatioTightOver
        )
      }
    ],
    [],
    !blockersFinalized
  );
}
function freshnessDimension(staleRatio, stalled) {
  const stale = staleRatio.value;
  if (stale === null) {
    return {
      dimension: "freshness",
      tier: null,
      signals: [{ metric: "stalled", value: stalled }],
      triggers: [],
      gaps: [staleRatio.gap ?? "no-timestamps"],
      provisional: false
    };
  }
  return dimensionReport(
    "freshness",
    [
      {
        metric: "stalled",
        value: stalled,
        tier: tierByStalled(stalled)
      },
      {
        metric: "staleRatio",
        value: stale,
        tier: tierByRatio(
          stale,
          PRESSURE_THRESHOLDS.staleRatioLightUnder,
          PRESSURE_THRESHOLDS.staleRatioTightOver
        )
      }
    ],
    []
  );
}
function dimensionReport(dimension, metrics, gaps, provisional = false) {
  const tier = worstTier(metrics.map((metric) => metric.tier));
  return {
    dimension,
    tier,
    signals: metrics.map((metric) => ({ metric: metric.metric, value: metric.value })),
    // 轻松档意味着所有可用指标都在轻松范围，没有需要点名的触发项。
    triggers: tier === "light" ? [] : metrics.filter((metric) => metric.tier === tier).map((m) => m.metric),
    gaps,
    provisional
  };
}
function tierByBacklog(backlog) {
  if (backlog < PRESSURE_THRESHOLDS.backlogLightUnder) return "light";
  if (backlog < PRESSURE_THRESHOLDS.backlogTightFrom) return "normal";
  return "tight";
}
function tierByNetFlow(netFlow) {
  if (netFlow <= PRESSURE_THRESHOLDS.netFlowLightMax) return "light";
  if (netFlow < PRESSURE_THRESHOLDS.netFlowTightFrom) return "normal";
  return "tight";
}
function tierByRatio(value, lightUnder, tightOver) {
  if (value < lightUnder) return "light";
  if (value > tightOver) return "tight";
  return "normal";
}
function tierByStalled(stalled) {
  if (stalled <= PRESSURE_THRESHOLDS.stalledLightMax) return "light";
  if (stalled < PRESSURE_THRESHOLDS.stalledTightFrom) return "normal";
  return "tight";
}
var TIER_RANK = { light: 0, normal: 1, tight: 2 };
function worstTier(tiers) {
  let worst = "light";
  for (const tier of tiers) {
    if (TIER_RANK[tier] > TIER_RANK[worst]) worst = tier;
  }
  return worst;
}
function available(value) {
  return { value, gap: null };
}
function unavailable(gap) {
  return { value: null, gap };
}
function closedWithin(closed, timestamps, now, windowMs) {
  if (!timestamps) return unavailable("no-timestamps");
  let count = 0;
  for (const ticket of closed) {
    const closedAt = timestampOf(ticket.closedAt);
    if (closedAt === null) return unavailable("no-closed-time");
    if (now - closedAt <= windowMs) count += 1;
  }
  return available(count);
}
function flowOf(opened, closed) {
  if (opened.value !== null && closed.value !== null) {
    return available(opened.value - closed.value);
  }
  return unavailable(opened.gap ?? closed.gap ?? "no-closed-time");
}
function countCreatedWithin(tickets, now, windowMs) {
  let count = 0;
  for (const ticket of tickets) {
    const created = timestampOf(ticket.createdAt);
    if (created !== null && now - created <= windowMs) count += 1;
  }
  return count;
}
function oldestUpdateDaysOf(tickets, now) {
  let oldest = 0;
  for (const ticket of tickets) {
    const updated = timestampOf(ticket.updatedAt);
    if (updated !== null) oldest = Math.max(oldest, daysBetween(now, updated));
  }
  return oldest;
}
function daysBetween(now, timestamp2) {
  return Math.max(0, Math.floor((now - timestamp2) / DAY_MS));
}
function timestampOf(value) {
  if (value === void 0) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}
function olderThan(value, now, windowMs) {
  const timestamp2 = timestampOf(value);
  return timestamp2 !== null && now - timestamp2 > windowMs;
}
function hasBlockerEdges(tickets) {
  return tickets.every((ticket) => ticket.blockedBy !== void 0);
}
function longestChain(open) {
  const byRef = new Map(open.map((ticket) => [ticket.ref, ticket]));
  const memo = /* @__PURE__ */ new Map();
  const depthOf = (ref, visiting) => {
    const cached = memo.get(ref);
    if (cached !== void 0) return cached;
    if (visiting.has(ref)) return 0;
    const ticket = byRef.get(ref);
    if (ticket === void 0) return 0;
    visiting.add(ref);
    let deepest = 0;
    for (const blockerRef of ticket.blockedBy ?? []) {
      if (!byRef.has(blockerRef)) continue;
      deepest = Math.max(deepest, depthOf(blockerRef, visiting));
    }
    visiting.delete(ref);
    const depth = deepest + 1;
    memo.set(ref, depth);
    return depth;
  };
  let longest = 0;
  for (const ticket of open) {
    const depth = depthOf(ticket.ref, /* @__PURE__ */ new Set());
    if (depth > 1) longest = Math.max(longest, depth);
  }
  return longest;
}
function attentionOf(input, open, windowMs) {
  const { now } = input;
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (ticket, reason, evidence) => {
    if (items.length >= MAX_ATTENTION || seen.has(ticket.ref)) return;
    seen.add(ticket.ref);
    items.push({ ref: ticket.ref, title: ticket.title, reason, evidence });
  };
  const untriagedBugs = open.filter(
    (ticket) => ticket.category === "bug" && !ticket.labels.includes(input.labels.readyForAgent)
  ).sort(compareCreatedAsc);
  for (const ticket of untriagedBugs) push(ticket, "untriaged-bug", null);
  if (input.timestamps) {
    const stale = open.filter((ticket) => olderThan(ticket.updatedAt, now, windowMs)).sort(byUpdatedAsc);
    for (const ticket of stale) {
      push(ticket, "stale", daysBetween(now, timestampOf(ticket.updatedAt) ?? now));
    }
  }
  const blocking = open.filter((ticket) => ticket.openBlockers > 0).sort((left, right) => right.openBlockers - left.openBlockers || compareCreatedAsc(left, right));
  for (const ticket of blocking) {
    push(ticket, "most-blocking", ticket.openBlockers);
  }
  if (input.timestamps) {
    const stalled = open.filter((ticket) => ticket.status === "open").sort(compareCreatedAsc);
    for (const ticket of stalled) {
      push(ticket, "oldest-stalled", daysBetween(now, timestampOf(ticket.createdAt) ?? now));
    }
  }
  return items;
}
function byUpdatedAsc(left, right) {
  return (timestampOf(left.updatedAt) ?? 0) - (timestampOf(right.updatedAt) ?? 0);
}
function compareCreatedAsc(left, right) {
  return (timestampOf(left.createdAt) ?? 0) - (timestampOf(right.createdAt) ?? 0);
}

// src/worker/snapshot-library.ts
async function readStored(deps, key) {
  if (deps.store === void 0) return void 0;
  try {
    return await deps.store.read(key);
  } catch {
    return void 0;
  }
}
async function readStoredFor(deps, scopeRoot, workspaceRoot) {
  const keys = scopedKeysOf(scopeRoot, workspaceRoot);
  for (const key of keys) {
    const entry = await readStored(deps, key);
    if (entry === void 0) continue;
    if (!belongsToWorkspace(entry.backend, entry.workspaceRoot, workspaceRoot)) continue;
    return { key, entry };
  }
  return void 0;
}
function belongsToWorkspace(backend, entryWorkspaceRoot, workspaceRoot) {
  return backend !== "markdown" || entryWorkspaceRoot === workspaceRoot;
}
async function removeStored(deps, key) {
  if (deps.store === void 0) return;
  try {
    await deps.store.remove(key);
  } catch {
  }
}
async function writeStored(deps, scopeRoot, workspaceRoot, resolved2, raw, metrics) {
  const store = deps.store;
  if (store === void 0) return void 0;
  const entry = {
    version: SNAPSHOT_STORE_VERSION,
    scopeRoot,
    workspaceRoot,
    backend: resolved2.kind,
    repository: raw.repository,
    repositoryKey: repositoryKey(resolved2.kind, resolved2.address),
    repositoryHost: resolved2.kind === "markdown" ? null : resolved2.address?.host ?? null,
    fetchedAt: raw.fetchedAt,
    viewer: raw.viewer,
    total: raw.total,
    ...raw.nextCursor === void 0 ? {} : { nextCursor: raw.nextCursor },
    tickets: raw.tickets,
    hierarchy: raw.hierarchy,
    revision: raw.revision,
    metrics
  };
  try {
    return await store.write(entry);
  } catch (error) {
    deps.log("warn", LOG_EVENTS.snapshot, {
      result: "error",
      backend: resolved2.kind,
      stage: SNAPSHOT_STAGES.list,
      code: ERROR_CODES.internal,
      ...error instanceof Error ? { reason: error.message } : {}
    });
    return void 0;
  }
}
function buildStoredSnapshot(deps, stored, state) {
  const raw = rawOf(stored);
  const tickets = withSkillActions(classifyTickets(raw.tickets, deps.labels), deps.labels);
  const metrics = stored.metrics ?? metricsOf(deps, stored.backend, raw, tickets, false);
  return {
    backend: stored.backend,
    repository: raw.repository,
    repositoryHost: stored.repositoryHost,
    fetchedAt: raw.fetchedAt,
    viewer: raw.viewer,
    loaded: tickets.length,
    total: raw.total,
    hasMore: raw.nextCursor !== void 0,
    hierarchy: stored.hierarchy,
    blockersFinalized: false,
    metrics,
    source: "cache",
    stale: state.stale,
    refreshError: state.refreshError,
    revision: stored.revision?.id ?? null,
    storeRevision: stored.storeRevision,
    tickets: ticketSnapshotsOf(tickets)
  };
}
function ticketSnapshotsOf(tickets) {
  return tickets.map((ticket) => ({
    ref: ticket.ref,
    number: ticket.number,
    title: ticket.title,
    state: ticket.state,
    category: ticket.category,
    status: ticket.status,
    labels: ticket.labels,
    author: ticket.author,
    assignees: ticket.assignees,
    skillAction: ticket.skillAction,
    skillActionReason: ticket.skillActionReason,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    openBlockers: ticket.openBlockers,
    ...ticket.closedAt === void 0 ? {} : { closedAt: ticket.closedAt },
    ...ticket.blockedBy === void 0 ? {} : { blockedBy: ticket.blockedBy },
    ...ticket.parent === void 0 ? {} : { parent: ticket.parent },
    ...ticket.excerpt === void 0 ? {} : { excerpt: ticket.excerpt },
    ...ticket.commentCount === void 0 ? {} : { commentCount: ticket.commentCount },
    ...ticket.url === void 0 ? {} : { url: ticket.url },
    ...ticket.linkedPullRequests === void 0 ? {} : { linkedPullRequests: ticket.linkedPullRequests }
  }));
}
function storedEntry(stored, resolved2, snapshot) {
  return {
    kind: stored.backend,
    scopeRoot: stored.scopeRoot,
    workspaceRoot: stored.workspaceRoot,
    repositoryKey: stored.repositoryKey,
    repositoryHost: stored.repositoryHost,
    raw: rawOf(stored),
    snapshot,
    resolver: resolved2?.tracker.resolveBlockers ?? null,
    // 从库里恢复时不知道上次增量只补了哪些票：按全部开放票补齐。
    blockerTargets: null,
    native: NO_NATIVE_BLOCKERS,
    blockersFailed: false,
    pending: null
  };
}
async function cacheInfo(deps, cache, params) {
  const store = deps.store;
  if (store === void 0) {
    return {
      ok: true,
      result: { location: { id: "error.cacheDisabled" }, entries: 0, lastWrittenAt: null, cleared: 0 }
    };
  }
  if (!isClearRequest(params)) {
    const entries = await store.list();
    return {
      ok: true,
      result: {
        location: store.location(),
        entries: entries.length,
        lastWrittenAt: latestWrite(entries),
        cleared: 0
      }
    };
  }
  if (readConfirm(params) !== SNAPSHOT_CLEAR_CONFIRMATION) {
    return {
      ok: false,
      error: errorBody(ERROR_CODES.invalidParams, { id: "error.cacheConfirm" })
    };
  }
  const cleared = await store.clear();
  cache.clear();
  return {
    ok: true,
    result: { location: store.location(), entries: 0, lastWrittenAt: null, cleared }
  };
}
function metricsOf(deps, kind, raw, tickets, blockersFinalized) {
  return computeMetrics({
    tickets,
    total: raw.total,
    now: raw.fetchedAt,
    timestamps: kind !== "markdown",
    blockersFinalized,
    labels: deps.labels
  });
}
function repositoryKey(kind, address) {
  if (address === void 0) return kind;
  return `${kind}@${address.host}/${address.path}`;
}
function rawOf(stored) {
  return {
    repository: stored.repository,
    fetchedAt: stored.fetchedAt,
    loaded: stored.tickets.length,
    total: stored.total,
    tickets: stored.tickets,
    viewer: stored.viewer,
    hierarchy: stored.hierarchy,
    revision: stored.revision,
    ...stored.nextCursor === void 0 ? {} : { nextCursor: stored.nextCursor }
  };
}
function isClearRequest(params) {
  return isRecord(params) && params.clear === true;
}
function readConfirm(params) {
  if (!isRecord(params)) return void 0;
  return typeof params.confirm === "string" ? params.confirm : void 0;
}
function latestWrite(entries) {
  let latest = null;
  for (const entry of entries) {
    if (latest === null || entry.fetchedAt > latest) latest = entry.fetchedAt;
  }
  return latest;
}

// src/worker/snapshot-service.ts
var INCREMENTAL_OVERLAP_MS = 6e4;
function createSnapshotService(deps) {
  const cache = /* @__PURE__ */ new Map();
  const loading = /* @__PURE__ */ new Map();
  const paging = /* @__PURE__ */ new Map();
  const refreshing = /* @__PURE__ */ new Map();
  const guard = createRefreshGuard();
  async function route(method, params, target) {
    if (method === RPC_METHODS.snapshotGet) {
      return getSnapshot(deps, cache, loading, target);
    }
    if (method === RPC_METHODS.snapshotResolveBlockers) {
      return resolveBlockers(deps, cache, loading, target);
    }
    if (method === RPC_METHODS.snapshotLoadMore) {
      return loadMore(deps, cache, loading, paging, target, guard);
    }
    const request = readRefreshRequest(params);
    const flightKey = refreshKey(target, request);
    const running = refreshing.get(flightKey);
    if (running !== void 0) return running;
    const task = refreshSnapshot(deps, cache, target, request, guard);
    refreshing.set(flightKey, task);
    const clear = () => {
      if (refreshing.get(flightKey) === task) refreshing.delete(flightKey);
    };
    void task.then(clear, clear);
    return task;
  }
  return {
    async handle(method, params) {
      if (!isSnapshotMethod(method)) {
        return failure4(ERROR_CODES.unknownMethod, { id: "error.unknownMethod", params: { method } });
      }
      const workspaceRoot = readWorkspaceRoot2(params);
      if (workspaceRoot === void 0) {
        return failure4(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: "workspaceRoot" } });
      }
      const target = { scopeRoot: await scopeOf(deps, workspaceRoot), workspaceRoot };
      const result = await route(method, params, target);
      if (!result.ok) return result;
      return { ok: true, result: await withWorkProgress(deps, cachedWorkspace(cache, target), target, result.result) };
    },
    cache(params) {
      if (readWorkspaceRoot2(params) === void 0) {
        return Promise.resolve({
          ok: false,
          error: errorBody(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: "workspaceRoot" } })
        });
      }
      return cacheInfo(deps, cache, params);
    }
  };
}
async function withWorkProgress(deps, entry, target, result) {
  const tickets = entry?.snapshot.tickets ?? ticketsOf(result);
  const worktreesPromise = worktreesFor(deps, target);
  const agentInputsPromise = agentStateInputsFor(
    deps,
    worktreesPromise.then((worktrees2) => worktrees2.paths)
  );
  const [worktrees, agentInputs] = await Promise.all([worktreesPromise, agentInputsPromise]);
  const workProgress = workProgressMap(tickets, worktrees.branches);
  const agentState = agentStateMap(
    tickets,
    workProgress,
    agentInputs.workspaces,
    agentInputs.repoPaths,
    { caseInsensitivePaths: process.platform === "win32" }
  );
  if (!("kind" in result)) return { ...result, workProgress, agentState };
  if (result.kind === "snapshot") {
    return { kind: "snapshot", snapshot: { ...result.snapshot, workProgress, agentState } };
  }
  return { ...result, workProgress, agentState };
}
function ticketsOf(result) {
  if (!("kind" in result)) return result.tickets;
  return result.kind === "snapshot" ? result.snapshot.tickets : [];
}
var EMPTY_WORKTREES = { branches: /* @__PURE__ */ new Set(), paths: /* @__PURE__ */ new Set() };
async function worktreesFor(deps, target) {
  try {
    if (deps.worktrees !== void 0) return await deps.worktrees(target.workspaceRoot);
    if (deps.branches !== void 0) {
      return { branches: await deps.branches(target.workspaceRoot), paths: /* @__PURE__ */ new Set() };
    }
    return EMPTY_WORKTREES;
  } catch {
    return EMPTY_WORKTREES;
  }
}
async function agentStateInputsFor(deps, repoPaths) {
  if (deps.workspaces === void 0) return EMPTY_AGENT_STATE_INPUTS;
  try {
    return await deps.workspaces(repoPaths);
  } catch {
    return EMPTY_AGENT_STATE_INPUTS;
  }
}
function isSnapshotMethod(method) {
  return method === RPC_METHODS.snapshotGet || method === RPC_METHODS.snapshotRefresh || method === RPC_METHODS.snapshotLoadMore || method === RPC_METHODS.snapshotResolveBlockers;
}
async function scopeOf(deps, workspaceRoot) {
  try {
    return await deps.scope(workspaceRoot);
  } catch {
    return workspaceRoot;
  }
}
function memoryKeyOf(target, kind) {
  return storeKeyOf(kind, target.scopeRoot, target.workspaceRoot);
}
function cachedWorkspace(cache, target) {
  for (const key of scopedKeysOf(target.scopeRoot, target.workspaceRoot)) {
    const entry = cache.get(key);
    if (entry === void 0) continue;
    if (!belongsToWorkspace(entry.kind, entry.workspaceRoot, target.workspaceRoot)) continue;
    return entry;
  }
  return void 0;
}
function getSnapshot(deps, cache, loading, target) {
  const cached = cachedWorkspace(cache, target);
  if (cached !== void 0) return Promise.resolve({ ok: true, result: cached.snapshot });
  return loadWorkspace(deps, cache, loading, target);
}
function loadWorkspace(deps, cache, loading, target) {
  const shared = singleFlight(loading, target.scopeRoot, () => readWorkspace(deps, cache, target));
  return shared.then(async (result) => {
    const cached = cachedWorkspace(cache, target);
    if (cached !== void 0) return { ok: true, result: cached.snapshot };
    if (result.ok && result.result.backend === "markdown") {
      return await readWorkspace(deps, cache, target);
    }
    return result;
  });
}
function singleFlight(flights, key, start) {
  const running = flights.get(key);
  if (running !== void 0) return running;
  const task = start();
  flights.set(key, task);
  void task.then(
    () => {
      flights.delete(key);
    },
    () => {
      flights.delete(key);
    }
  );
  return task;
}
async function readWorkspace(deps, cache, target) {
  const hit = await readStoredFor(deps, target.scopeRoot, target.workspaceRoot);
  if (hit !== void 0) {
    const served = await serveStored(deps, cache, target, hit);
    if (served !== void 0) return served;
  }
  return fetchAndCache(deps, cache, target);
}
async function serveStored(deps, cache, target, hit) {
  const stored = hit.entry;
  if (stored.tickets.length > stored.total) {
    await removeStored(deps, hit.key);
    return void 0;
  }
  let resolved2;
  try {
    resolved2 = await deps.resolve(target.workspaceRoot);
  } catch (error) {
    const mapped = mapError(error);
    const snapshot2 = buildStoredSnapshot(deps, stored, {
      stale: true,
      refreshError: mapped
    });
    cache.set(hit.key, storedEntry(stored, null, snapshot2));
    return { ok: true, result: snapshot2 };
  }
  if (repositoryKey(resolved2.kind, resolved2.address) !== stored.repositoryKey) {
    await removeStored(deps, hit.key);
    return void 0;
  }
  const snapshot = buildStoredSnapshot(deps, stored, { stale: true, refreshError: null });
  cache.set(hit.key, storedEntry(stored, resolved2, snapshot));
  return { ok: true, result: snapshot };
}
function readRefreshRequest(params) {
  const full = isRecord(params) && params.full === true;
  const rawStoreRevision = isRecord(params) ? params.storeRevision : void 0;
  const storeRevision = typeof rawStoreRevision === "number" && Number.isInteger(rawStoreRevision) && rawStoreRevision >= 0 ? rawStoreRevision : void 0;
  return { full, storeRevision };
}
function refreshKey(target, request) {
  return [
    target.scopeRoot,
    target.workspaceRoot,
    request.full ? "full" : "incremental",
    request.storeRevision ?? "none"
  ].join("\0");
}
async function refreshSnapshot(deps, cache, target, request, guard) {
  const startedAt = deps.now();
  if (!request.full) {
    const cooling = coolingReject(deps, cache, target, guard, startedAt);
    if (cooling !== null) return cooling;
  }
  const failWith = async (mapped) => {
    guard.noteFailure(target.workspaceRoot, startedAt);
    return asFull(await keepOldSnapshot(deps, cache, target, mapped, startedAt));
  };
  let resolved2;
  try {
    resolved2 = await deps.resolve(target.workspaceRoot);
  } catch (error) {
    return await failWith(mapError(error));
  }
  const hit = await readStoredFor(deps, target.scopeRoot, target.workspaceRoot);
  const base = hit?.entry.repositoryKey === repositoryKey(resolved2.kind, resolved2.address) ? hit.entry : void 0;
  const tracker = resolved2.tracker;
  const extendable = base === void 0 || base.nextCursor !== void 0 || base.total <= base.tickets.length;
  if (base !== void 0 && !request.full && extendable && tracker.fetchChanges !== void 0 && !needsUrlBackfill(resolved2, base)) {
    const merged = await mergeIncremental(
      deps,
      cache,
      target,
      resolved2,
      base,
      request,
      startedAt,
      guard
    );
    if (merged !== void 0) return merged;
  }
  try {
    const raw = withViewerFallback(await tracker.fetchSnapshot(target.workspaceRoot), base?.viewer);
    if (base !== void 0 && !request.retried && await writtenSince(deps, target, base)) {
      return await refreshSnapshot(deps, cache, target, { ...request, retried: true }, guard);
    }
    if (base !== void 0 && !ticketsDiffer(base, raw)) {
      return await respondUnchanged(
        deps,
        cache,
        target,
        resolved2,
        base,
        raw,
        request.storeRevision,
        startedAt,
        guard
      );
    }
    const previous = cachedWorkspace(cache, target)?.snapshot;
    const published = await publish(deps, cache, target, resolved2, raw, startedAt, "full");
    if (!published.ok) {
      guard.noteFailure(target.workspaceRoot, deps.now());
      return asFull(published);
    }
    guard.noteSuccess(target.workspaceRoot);
    return await shapeRefresh(
      deps,
      target,
      resolved2,
      published.result,
      request.storeRevision,
      previous
    );
  } catch (error) {
    return await failWith(mapError(error));
  }
}
async function writtenSince(deps, target, base) {
  const current = await readStoredFor(deps, target.scopeRoot, target.workspaceRoot);
  return current !== void 0 && current.entry.storeRevision !== base.storeRevision;
}
function coolingReject(deps, cache, target, guard, startedAt) {
  const coolingUntil = guard.blockedUntil(target.workspaceRoot, startedAt);
  if (coolingUntil === null) return null;
  return keepOldSnapshot(
    deps,
    cache,
    target,
    errorBody(ERROR_CODES.fetchFailed, { id: "error.refreshCooling" }),
    startedAt
  ).then(asFull);
}
function asFull(result) {
  if (!result.ok) return result;
  return { ok: true, result: { kind: "snapshot", snapshot: result.result } };
}
function needsUrlBackfill(resolved2, base) {
  if (resolved2.kind === "markdown") return false;
  return base.tickets.some((ticket) => ticket.url === void 0);
}
async function mergeIncremental(deps, cache, target, resolved2, base, request, startedAt, guard) {
  const tracker = resolved2.tracker;
  if (tracker.fetchChanges === void 0) return void 0;
  let changes;
  try {
    changes = await tracker.fetchChanges(
      target.workspaceRoot,
      base.fetchedAt - INCREMENTAL_OVERLAP_MS,
      base.tickets.length
    );
  } catch (error) {
    guard.noteFailure(target.workspaceRoot, startedAt);
    return asFull(await keepOldSnapshot(deps, cache, target, mapError(error), startedAt));
  }
  if (!request.retried && await writtenSince(deps, target, base)) {
    return refreshSnapshot(deps, cache, target, { ...request, retried: true }, guard);
  }
  if (changes.revision === null) {
    logIncrementalFallback(deps, resolved2.kind, "invalid-revision", startedAt);
    return void 0;
  }
  if (changes.truncated) {
    logIncrementalFallback(deps, resolved2.kind, "truncated", startedAt);
    return void 0;
  }
  if (changes.hierarchy !== base.hierarchy) {
    logIncrementalFallback(deps, resolved2.kind, "hierarchy", startedAt);
    return void 0;
  }
  const total = changes.revision.total;
  if (changes.total !== void 0 && changes.total !== total) {
    logIncrementalFallback(deps, resolved2.kind, "invalid-total", startedAt);
    return void 0;
  }
  if (total !== base.total) {
    logIncrementalFallback(deps, resolved2.kind, "total", startedAt);
    return void 0;
  }
  const merged = recountBlockers(
    withOpenBlockerCounts(
      withLinkedPullRequests(
        mergeTickets(base.tickets, changes.tickets),
        changes.linkedPullRequests
      ),
      changes.openBlockers
    )
  );
  if (merged.length > total) {
    logIncrementalFallback(deps, resolved2.kind, "drift", startedAt);
    return void 0;
  }
  const nextCursor = base.nextCursor;
  const raw = {
    repository: base.repository,
    fetchedAt: deps.now(),
    loaded: merged.length,
    total,
    tickets: merged,
    // 增量没查身份时沿用基准数据里的；查了但没识别出来则按 null 记。
    viewer: changes.viewer === void 0 ? base.viewer : changes.viewer,
    hierarchy: changes.hierarchy,
    revision: changes.revision,
    // 游标仍指向已加载窗口之后的第一张；窗口大小由已加载数表达。
    ...nextCursor === void 0 ? {} : { nextCursor }
  };
  if (!ticketsDiffer(base, raw)) {
    return await respondUnchanged(
      deps,
      cache,
      target,
      resolved2,
      base,
      raw,
      request.storeRevision,
      startedAt,
      guard
    );
  }
  const cachedBefore = cachedWorkspace(cache, target);
  const previouslyUnfinalized = cachedBefore === void 0 || !cachedBefore.snapshot.blockersFinalized;
  const native = cachedBefore?.repositoryKey === base.repositoryKey ? cachedBefore.native : NO_NATIVE_BLOCKERS;
  const closedBefore = new Set(
    base.tickets.filter((ticket) => ticket.state === "closed").map((ticket) => ticket.ref)
  );
  const reopened = changes.tickets.some(
    (ticket) => ticket.state === "open" && closedBefore.has(ticket.ref)
  );
  const changedRefs = changes.tickets.map((ticket) => ticket.ref);
  const rereadRefs = [
    ...changedRefs,
    ...refsBlockedBy(native, new Set(changedRefs), new Set(merged.map((ticket) => ticket.ref))),
    ...cachedBefore?.blockersFailed === true ? cachedBefore.blockerTargets ?? [] : []
  ];
  const published = await publish(
    deps,
    cache,
    target,
    resolved2,
    raw,
    startedAt,
    "incremental",
    previouslyUnfinalized || reopened || changes.tickets.length === 0 ? void 0 : rereadRefs,
    { native }
  );
  if (!published.ok) {
    guard.noteFailure(target.workspaceRoot, deps.now());
    return asFull(published);
  }
  guard.noteSuccess(target.workspaceRoot);
  return await shapeRefresh(
    deps,
    target,
    resolved2,
    published.result,
    request.storeRevision,
    cachedBefore?.snapshot
  );
}
async function respondUnchanged(deps, cache, target, resolved2, base, raw, storeRevision, startedAt, guard) {
  const before = cachedWorkspace(cache, target);
  const failedBefore = before?.repositoryKey === base.repositoryKey && before.blockersFailed ? before : void 0;
  if (storeRevision !== void 0 && storeRevision === base.storeRevision && failedBefore === void 0) {
    const revision = raw.revision?.id ?? base.revision?.id ?? null;
    const checkedAt = deps.now();
    const cached = cachedWorkspace(cache, target);
    if (cached !== void 0 && cached.repositoryKey === base.repositoryKey) {
      cached.snapshot = {
        ...cached.snapshot,
        source: "live",
        stale: false,
        refreshError: null,
        fetchedAt: checkedAt,
        revision
      };
    } else {
      const published2 = await publish(deps, cache, target, resolved2, raw, startedAt, "full", void 0, {
        skipWrite: true,
        versionFallback: base.storeRevision
      });
      if (!published2.ok) {
        guard.noteFailure(target.workspaceRoot, deps.now());
        return asFull(published2);
      }
    }
    guard.noteSuccess(target.workspaceRoot);
    return {
      ok: true,
      result: {
        kind: "not-modified",
        revision,
        storeRevision: base.storeRevision,
        fetchedAt: checkedAt
      }
    };
  }
  const published = await publish(
    deps,
    cache,
    target,
    resolved2,
    raw,
    startedAt,
    "full",
    failedBefore?.blockerTargets ?? void 0,
    {
      skipWrite: true,
      versionFallback: base.storeRevision,
      ...failedBefore === void 0 ? {} : { native: failedBefore.native }
    }
  );
  if (!published.ok) {
    guard.noteFailure(target.workspaceRoot, deps.now());
    return asFull(published);
  }
  guard.noteSuccess(target.workspaceRoot);
  return await shapeRefresh(deps, target, resolved2, published.result, storeRevision, before?.snapshot);
}
async function shapeRefresh(deps, target, resolved2, snapshot, storeRevision, previous) {
  const delta = await deltaSince(deps, target, resolved2, snapshot, storeRevision, previous);
  if (delta === void 0) {
    return { ok: true, result: { kind: "snapshot", snapshot } };
  }
  return { ok: true, result: delta };
}
function ticketsDiffer(base, raw) {
  if (base.total !== raw.total || base.viewer !== raw.viewer || base.hierarchy !== raw.hierarchy || base.nextCursor !== raw.nextCursor) {
    return true;
  }
  return JSON.stringify(base.tickets) !== JSON.stringify(raw.tickets);
}
function logIncrementalFallback(deps, backend, reason, startedAt) {
  deps.log("warn", LOG_EVENTS.snapshot, {
    result: "fallback",
    backend,
    stage: SNAPSHOT_STAGES.list,
    reason,
    durationMs: Math.max(0, deps.now() - startedAt)
  });
}
async function deltaSince(deps, target, resolved2, snapshot, baseline, previous) {
  if (baseline === void 0 || deps.store === void 0) return void 0;
  if (baseline >= snapshot.storeRevision) return void 0;
  const key = storeKeyOf(resolved2.kind, target.scopeRoot, target.workspaceRoot);
  let changes;
  try {
    changes = await deps.store.changesSince(key, baseline);
  } catch {
    return void 0;
  }
  if (changes === void 0 || changes.revision !== snapshot.storeRevision) return void 0;
  const byRef = new Map(snapshot.tickets.map((ticket) => [ticket.ref, ticket]));
  const changedRefs = new Set(changes.tickets.map((ticket) => ticket.ref));
  if (previous !== void 0 && previous.storeRevision === baseline) {
    const previousActions = new Map(
      previous.tickets.map((ticket) => [ticket.ref, ticket.skillAction])
    );
    for (const ticket of snapshot.tickets) {
      if (previousActions.get(ticket.ref) !== ticket.skillAction) {
        changedRefs.add(ticket.ref);
      }
    }
  } else {
    if ((changes.removed.length > 0 || changes.tickets.length > 0) && snapshot.tickets.some((ticket) => ticket.skillAction === "implement")) {
      return void 0;
    }
    for (const ticket of changes.tickets) {
      if (ticket.parent !== void 0 && byRef.get(ticket.parent)?.skillAction === "implement-spec") {
        changedRefs.add(ticket.parent);
      }
    }
  }
  const changed = [...changedRefs].flatMap((ref) => {
    const ticket = byRef.get(ref);
    return ticket === void 0 ? [] : [ticket];
  });
  return {
    kind: "delta",
    backend: snapshot.backend,
    repository: snapshot.repository,
    repositoryHost: snapshot.repositoryHost,
    revision: snapshot.revision,
    storeRevision: snapshot.storeRevision,
    fetchedAt: snapshot.fetchedAt,
    viewer: snapshot.viewer,
    loaded: snapshot.loaded,
    total: snapshot.total,
    hasMore: snapshot.hasMore,
    hierarchy: snapshot.hierarchy,
    metrics: snapshot.metrics,
    blockersFinalized: snapshot.blockersFinalized,
    source: snapshot.source,
    stale: snapshot.stale,
    refreshError: snapshot.refreshError,
    changed,
    removed: changes.removed
  };
}
function loadMore(deps, cache, loading, paging, target, guard) {
  return singleFlight(
    paging,
    target.workspaceRoot,
    () => appendPage(deps, cache, loading, target, guard)
  );
}
async function appendPage(deps, cache, loading, target, guard) {
  const startedAt = deps.now();
  let entry = cachedWorkspace(cache, target);
  if (entry === void 0) {
    const loaded = await loadWorkspace(deps, cache, loading, target);
    if (!loaded.ok) return loaded;
    entry = cachedWorkspace(cache, target);
    if (entry === void 0) return loaded;
  }
  const cursor = entry.raw.nextCursor;
  if (cursor === void 0) return { ok: true, result: entry.snapshot };
  let resolved2;
  try {
    resolved2 = await deps.resolve(target.workspaceRoot);
  } catch (error) {
    return await keepOldSnapshot(deps, cache, target, mapError(error), startedAt);
  }
  if (repositoryKey(resolved2.kind, resolved2.address) !== entry.repositoryKey) {
    const refreshed = await refreshSnapshot(
      deps,
      cache,
      target,
      { full: true, storeRevision: void 0 },
      guard
    );
    if (!refreshed.ok) return refreshed;
    if (refreshed.result.kind !== "snapshot") {
      return failure4(ERROR_CODES.internal, { id: "error.noFullSnapshot" });
    }
    return { ok: true, result: refreshed.result.snapshot };
  }
  let page;
  try {
    page = await resolved2.tracker.fetchSnapshot(target.workspaceRoot, { cursor });
  } catch (error) {
    return await keepOldSnapshot(deps, cache, target, mapError(error), startedAt);
  }
  const key = storeKeyOf(entry.kind, entry.scopeRoot, entry.workspaceRoot);
  if (cache.get(key) !== entry) {
    const current = cache.get(key);
    if (current === void 0) {
      return failure4(ERROR_CODES.internal, { id: "error.cacheCleared" });
    }
    return { ok: true, result: current.snapshot };
  }
  const merged = mergeTickets(entry.raw.tickets, page.tickets);
  const nextCursor = page.nextCursor === cursor ? void 0 : page.nextCursor;
  const raw = {
    repository: entry.raw.repository,
    fetchedAt: deps.now(),
    loaded: merged.length,
    total: page.total,
    tickets: merged,
    // 扩窗响应没带身份时沿用当前已知身份，不因为翻页把筛选行清掉。
    viewer: withViewerFallback(page, entry.raw.viewer).viewer,
    // 父子能力属于整份快照；追加一页不改变它的来源。
    hierarchy: entry.raw.hierarchy,
    // 扩窗后仍是同一份列表；响应带版本时以它为准，否则沿用当前版本。
    revision: page.revision ?? entry.raw.revision,
    ...nextCursor === void 0 ? {} : { nextCursor }
  };
  return await publish(deps, cache, target, resolved2, raw, startedAt, "more");
}
function withViewerFallback(raw, previous) {
  if (raw.viewer !== null || previous === null || previous === void 0) return raw;
  return { ...raw, viewer: previous };
}
async function fetchAndCache(deps, cache, target) {
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(target.workspaceRoot);
    kind = resolved2.kind;
    const raw = await resolved2.tracker.fetchSnapshot(target.workspaceRoot);
    return await publish(deps, cache, target, resolved2, raw, startedAt, "full");
  } catch (error) {
    const mapped = mapError(error);
    deps.log("warn", LOG_EVENTS.snapshot, {
      result: "error",
      ...kind === void 0 ? {} : { backend: kind },
      stage: SNAPSHOT_STAGES.list,
      code: mapped.code,
      durationMs: Math.max(0, deps.now() - startedAt)
    });
    return { ok: false, error: mapped };
  }
}
async function publish(deps, cache, target, resolved2, raw, startedAt, mode, blockerTargets, options) {
  const native = options?.native ?? NO_NATIVE_BLOCKERS;
  const tickets = withSkillActions(
    classifyTickets(mergeNativeBlockers(raw.tickets, native), deps.labels),
    deps.labels
  );
  const resolver = resolved2.tracker.resolveBlockers ?? null;
  const repositoryHost = resolved2.kind === "markdown" ? null : resolved2.address?.host ?? null;
  const scope = blockerTargets === void 0 ? null : new Set(blockerTargets);
  const pendingBlockerRefs = tickets.filter((ticket) => ticket.state === "open" && (scope === null || scope.has(ticket.ref))).map((ticket) => ticket.ref);
  const finalized = resolver === null || pendingBlockerRefs.length === 0;
  const metrics = metricsOf(deps, resolved2.kind, raw, tickets, finalized);
  const storeRevision = options?.skipWrite === true ? options.versionFallback ?? 0 : await writeStored(
    deps,
    target.scopeRoot,
    target.workspaceRoot,
    resolved2,
    raw,
    metrics
  ) ?? 0;
  const snapshot = buildSnapshot(
    resolved2.kind,
    repositoryHost,
    raw,
    tickets,
    finalized,
    metrics,
    "live",
    false,
    null,
    storeRevision
  );
  cache.set(memoryKeyOf(target, resolved2.kind), {
    kind: resolved2.kind,
    scopeRoot: target.scopeRoot,
    workspaceRoot: target.workspaceRoot,
    repositoryKey: repositoryKey(resolved2.kind, resolved2.address),
    repositoryHost,
    raw,
    snapshot,
    resolver,
    blockerTargets: pendingBlockerRefs,
    native,
    blockersFailed: false,
    pending: null
  });
  if (options?.skipWrite !== true) {
    deps.log("info", LOG_EVENTS.snapshot, {
      result: "ok",
      backend: resolved2.kind,
      stage: SNAPSHOT_STAGES.list,
      durationMs: Math.max(0, deps.now() - startedAt),
      repository: snapshot.repository,
      loaded: snapshot.loaded,
      total: snapshot.total,
      mode
    });
  }
  return { ok: true, result: snapshot };
}
async function keepOldSnapshot(deps, cache, target, mapped, startedAt) {
  const refreshError = mapped;
  const cached = cachedWorkspace(cache, target);
  if (cached !== void 0) {
    const snapshot2 = { ...cached.snapshot, stale: true, refreshError };
    cached.snapshot = snapshot2;
    deps.log("warn", LOG_EVENTS.snapshot, {
      result: "error",
      backend: cached.kind,
      stage: SNAPSHOT_STAGES.list,
      code: mapped.code,
      durationMs: Math.max(0, deps.now() - startedAt)
    });
    return { ok: true, result: snapshot2 };
  }
  const hit = await readStoredFor(deps, target.scopeRoot, target.workspaceRoot);
  if (hit === void 0) return { ok: false, error: mapped };
  const snapshot = buildStoredSnapshot(deps, hit.entry, { stale: true, refreshError });
  cache.set(hit.key, storedEntry(hit.entry, null, snapshot));
  deps.log("warn", LOG_EVENTS.snapshot, {
    result: "error",
    backend: hit.entry.backend,
    stage: SNAPSHOT_STAGES.list,
    code: mapped.code,
    durationMs: Math.max(0, deps.now() - startedAt)
  });
  return { ok: true, result: snapshot };
}
function resolveBlockers(deps, cache, loading, target) {
  const cached = cachedWorkspace(cache, target);
  if (cached !== void 0) return resolveCached(deps, cache, target, cached);
  return loadWorkspace(deps, cache, loading, target).then((result) => {
    if (!result.ok) return result;
    const entry = cachedWorkspace(cache, target);
    return entry === void 0 ? result : resolveCached(deps, cache, target, entry);
  });
}
function resolveCached(deps, cache, target, entry) {
  if (entry.snapshot.blockersFinalized || entry.resolver === null) {
    return Promise.resolve({ ok: true, result: entry.snapshot });
  }
  if (entry.pending !== null) return entry.pending;
  const task = finalize(deps, cache, target, entry, entry.resolver);
  entry.pending = task;
  return task;
}
async function finalize(deps, cache, target, entry, resolver) {
  const startedAt = deps.now();
  const wanted = entry.blockerTargets === null ? null : new Set(entry.blockerTargets);
  const targets = entry.snapshot.tickets.filter((ticket) => ticket.state === "open" && (wanted === null || wanted.has(ticket.ref))).map((ticket) => ({ ref: ticket.ref, number: ticket.number }));
  let settled;
  let native = entry.native;
  let failure7 = null;
  try {
    native = replaceNativeBlockers(
      entry.native,
      new Set(targets.map((ticket) => ticket.ref)),
      await resolver(target.workspaceRoot, targets)
    );
    const tickets = withSkillActions(
      classifyTickets(mergeNativeBlockers(entry.raw.tickets, native), deps.labels),
      deps.labels
    );
    const metrics = metricsOf(deps, entry.kind, entry.raw, tickets, true);
    settled = {
      ...buildSnapshot(
        entry.kind,
        entry.repositoryHost,
        entry.raw,
        tickets,
        true,
        metrics,
        entry.snapshot.source,
        entry.snapshot.stale,
        entry.snapshot.refreshError,
        entry.snapshot.storeRevision
      ),
      fetchedAt: entry.snapshot.fetchedAt,
      revision: entry.snapshot.revision
    };
  } catch (error) {
    failure7 = mapError(error);
    settled = { ...entry.snapshot, blockersFinalized: true };
  }
  const key = storeKeyOf(entry.kind, entry.scopeRoot, entry.workspaceRoot);
  const stale = cache.get(key) !== entry;
  if (!stale) {
    entry.snapshot = settled;
    entry.native = native;
    entry.blockersFailed = failure7 !== null;
    entry.pending = null;
  }
  deps.log(failure7 === null ? "info" : "warn", LOG_EVENTS.snapshot, {
    result: failure7 === null ? "ok" : "error",
    backend: entry.kind,
    stage: SNAPSHOT_STAGES.blockers,
    ...failure7 === null ? {} : { code: failure7.code },
    durationMs: Math.max(0, deps.now() - startedAt),
    ...stale ? { stale: true } : {}
  });
  return { ok: true, result: settled };
}
function buildSnapshot(kind, repositoryHost, raw, tickets, blockersFinalized, metrics, source, stale, refreshError, storeRevision) {
  return {
    backend: kind,
    repository: raw.repository,
    repositoryHost,
    fetchedAt: raw.fetchedAt,
    viewer: raw.viewer,
    loaded: tickets.length,
    total: raw.total,
    hasMore: raw.nextCursor !== void 0,
    hierarchy: raw.hierarchy,
    blockersFinalized,
    metrics,
    source,
    stale,
    refreshError,
    revision: raw.revision?.id ?? null,
    storeRevision,
    tickets: ticketSnapshotsOf(tickets)
  };
}
function mapError(error) {
  if (error instanceof TrackerError) {
    return errorBody(error.code, error.detail ?? error.message);
  }
  return errorBody(ERROR_CODES.internal, { id: "error.unexpected.readTickets" });
}
function failure4(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/protocol/backend.ts
var BACKEND_LABELS = {
  github: "GitHub",
  gitlab: "GitLab",
  gitea: "Gitea"
};
function backendName(backend) {
  return backend === "markdown" ? { id: "backend.markdown" } : BACKEND_LABELS[backend];
}

// src/worker/ticket-service.ts
var PATCH_KEYS = {
  labels: true,
  assignees: true,
  assignSelf: true,
  state: true
};
function createTicketService(deps) {
  return {
    handle(method, params) {
      if (method === RPC_METHODS.ticketGet) return getDetail(deps, params);
      if (method === RPC_METHODS.ticketRelationships) return relationships(deps, params);
      if (method === RPC_METHODS.ticketUpdate) return update(deps, params);
      if (method === RPC_METHODS.ticketOptions) return readOptions(deps, params);
      if (method === RPC_METHODS.ticketDelete) return remove(deps, params);
      return Promise.resolve(failure5(ERROR_CODES.unknownMethod, { id: "error.unknownMethod", params: { method } }));
    }
  };
}
async function relationships(deps, params) {
  const root = readWorkspaceRoot2(params);
  const ref = isRecord(params) ? params.ref : void 0;
  const number = typeof ref === "string" && /^#[1-9]\d*$/.test(ref) ? Number(ref.slice(1)) : 0;
  if (!root?.trim() || !number || number > 2147483647) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: ["workspaceRoot", "ref"] } });
  }
  try {
    const { kind, tracker } = await deps.resolve(root);
    if (!tracker.fetchRelationships) return unsupported(kind, { id: "error.action.readDetail" });
    return { ok: true, result: await tracker.fetchRelationships(root, number) };
  } catch (error) {
    return { ok: false, error: mapError2(error) };
  }
}
async function getDetail(deps, params) {
  const target = readTicketParams(params);
  if (target === void 0) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: ["workspaceRoot", "ref", "number"] } });
  }
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(target.workspaceRoot);
    kind = resolved2.kind;
    const fetchDetail = resolved2.tracker.fetchDetail;
    if (fetchDetail === void 0) {
      return unsupported(kind, { id: "error.action.readDetail" });
    }
    const [detail, canDelete] = await Promise.all([
      fetchDetail(target.workspaceRoot, referenceOf(target)),
      readCanDelete(resolved2.tracker, target.workspaceRoot)
    ]);
    logResult(deps, "info", kind, "get", startedAt);
    return { ok: true, result: withCapabilities(kind, resolved2.tracker, detail, canDelete) };
  } catch (error) {
    const mapped = mapError2(error);
    logResult(deps, "warn", kind, "get", startedAt, mapped.code);
    return { ok: false, error: mapped };
  }
}
async function update(deps, params) {
  const target = readTicketParams(params);
  if (target === void 0) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: ["workspaceRoot", "ref", "number"] } });
  }
  const patch = readPatch(readField(params, "patch"));
  if (patch === void 0) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.badPatch" });
  }
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(target.workspaceRoot);
    kind = resolved2.kind;
    const updateTicket = resolved2.tracker.updateTicket;
    if (updateTicket === void 0) {
      return unsupported(kind, { id: "error.action.updateTicket" });
    }
    const storeKey = await cacheKeyOf(deps, target.workspaceRoot, resolved2.kind);
    await updateTicket(target.workspaceRoot, referenceOf(target), patch);
    await syncCachedTicket(deps, storeKey, target.ref, patch);
    logResult(deps, "info", kind, "update", startedAt);
    return { ok: true, result: { applied: true } };
  } catch (error) {
    const mapped = mapError2(error);
    logResult(deps, "warn", kind, "update", startedAt, mapped.code);
    return { ok: false, error: mapped };
  }
}
async function readOptions(deps, params) {
  const workspaceRoot = readWorkspaceRoot2(params);
  if (workspaceRoot === void 0) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: "workspaceRoot" } });
  }
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(workspaceRoot);
    kind = resolved2.kind;
    const fetchOptions = resolved2.tracker.fetchOptions;
    if (fetchOptions === void 0) {
      return unsupported(kind, { id: "error.action.readOptions" });
    }
    const result = await fetchOptions(workspaceRoot);
    logResult(deps, "info", kind, "options", startedAt);
    return { ok: true, result };
  } catch (error) {
    const mapped = mapError2(error);
    logResult(deps, "warn", kind, "options", startedAt, mapped.code);
    return { ok: false, error: mapped };
  }
}
async function remove(deps, params) {
  const target = readTicketParams(params);
  if (target === void 0) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: ["workspaceRoot", "ref", "number"] } });
  }
  if (readField(params, "confirm") !== TICKET_DELETE_CONFIRMATION) {
    return failure5(ERROR_CODES.invalidParams, { id: "error.deleteConfirm", params: { word: TICKET_DELETE_CONFIRMATION } });
  }
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(target.workspaceRoot);
    kind = resolved2.kind;
    const deleteTicket = resolved2.tracker.deleteTicket;
    if (deleteTicket === void 0) {
      return unsupported(kind, { id: "error.action.deleteTicket" });
    }
    if (!await readCanDelete(resolved2.tracker, target.workspaceRoot)) {
      const code = ERROR_CODES.fetchFailed;
      logResult(deps, "warn", kind, "delete", startedAt, code);
      return failure5(code, { id: "error.deleteDenied", params: { backend: backendName(kind) } });
    }
    const storeKey = await cacheKeyOf(deps, target.workspaceRoot, resolved2.kind);
    await deleteTicket(target.workspaceRoot, referenceOf(target));
    await removeCachedTicket(deps, storeKey, target.ref);
    logResult(deps, "info", kind, "delete", startedAt);
    return { ok: true, result: { deleted: true } };
  } catch (error) {
    const mapped = mapError2(error);
    logResult(deps, "warn", kind, "delete", startedAt, mapped.code);
    return { ok: false, error: mapped };
  }
}
async function cacheKeyOf(deps, workspaceRoot, kind) {
  return storeKeyOf(kind, await deps.scope(workspaceRoot), workspaceRoot);
}
async function syncCachedTicket(deps, storeKey, ref, patch) {
  const store = deps.store;
  if (store === void 0) return;
  if (patch.labels === void 0 && patch.state === void 0) return;
  try {
    await store.patchTicket(storeKey, ref, {
      ...patch.labels === void 0 ? {} : { labels: patch.labels },
      ...patch.state === void 0 ? {} : { state: patch.state }
    });
  } catch {
  }
}
async function removeCachedTicket(deps, storeKey, ref) {
  const store = deps.store;
  if (store === void 0) return;
  try {
    await store.removeTicket(storeKey, ref);
  } catch {
  }
}
function withCapabilities(kind, tracker, detail, canDelete) {
  const writable = tracker.updateTicket !== void 0;
  const capabilities = {
    labels: writable,
    assignees: writable,
    state: writable,
    link: detail.url !== null,
    delete: canDelete
  };
  return { ...detail, backend: kind, capabilities };
}
async function readCanDelete(tracker, workspaceRoot) {
  if (tracker.canDeleteTickets === void 0 || tracker.deleteTicket === void 0) return false;
  try {
    return await tracker.canDeleteTickets(workspaceRoot);
  } catch {
    return false;
  }
}
function readPatch(value) {
  if (!isRecord(value)) return void 0;
  if (Object.keys(value).some((key) => !Object.hasOwn(PATCH_KEYS, key))) return void 0;
  const patch = {};
  if ("labels" in value) {
    const labels = readNames(value.labels);
    if (labels === void 0) return void 0;
    patch.labels = labels;
  }
  if ("assignees" in value) {
    const assignees = readNames(value.assignees);
    if (assignees === void 0) return void 0;
    patch.assignees = assignees;
  }
  if ("assignSelf" in value) {
    if (typeof value.assignSelf !== "boolean") return void 0;
    patch.assignSelf = value.assignSelf;
  }
  if ("state" in value) {
    const state = value.state;
    if (state !== "open" && state !== "closed") return void 0;
    patch.state = state;
  }
  return Object.keys(patch).length === 0 ? void 0 : patch;
}
function readNames(value) {
  if (!Array.isArray(value)) return void 0;
  const names = [];
  for (const entry of value) {
    if (typeof entry !== "string") return void 0;
    const trimmed = entry.trim();
    if (trimmed.length === 0) return void 0;
    if (!names.includes(trimmed)) names.push(trimmed);
  }
  return names;
}
function readField(params, key) {
  if (typeof params !== "object" || params === null) return void 0;
  return key in params ? params[key] : void 0;
}
function referenceOf(target) {
  return { ref: target.ref, number: target.number };
}
function unsupported(kind, action) {
  return failure5(
    ERROR_CODES.capabilityUnsupported,
    { id: "error.unsupported", params: { backend: backendName(kind), action } }
  );
}
function mapError2(error) {
  if (error instanceof TrackerError) {
    return errorBody(error.code, error.detail ?? error.message);
  }
  return errorBody(ERROR_CODES.internal, { id: "error.unexpected.ticket" });
}
function logResult(deps, level, kind, action, startedAt, code) {
  deps.log(level, LOG_EVENTS.ticket, {
    result: code === void 0 ? "ok" : "error",
    action: TICKET_ACTIONS[action],
    ...kind === void 0 ? {} : { backend: kind },
    ...code === void 0 ? {} : { code },
    durationMs: Math.max(0, deps.now() - startedAt)
  });
}
function failure5(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/worker/ticket-worktree-service.ts
function createTicketWorktreeService(deps) {
  return {
    handle(method, params) {
      if (method !== RPC_METHODS.ticketWorktree) {
        return Promise.resolve(failure6(ERROR_CODES.unknownMethod, { id: "error.unknownMethod", params: { method } }));
      }
      return createWorktree(deps, params);
    }
  };
}
async function createWorktree(deps, params) {
  const target = readTicketParams(params);
  if (target === void 0) {
    return failure6(ERROR_CODES.invalidParams, { id: "error.missingParams", params: { params: ["workspaceRoot", "ref", "number"] } });
  }
  const startedAt = deps.now();
  let kind;
  try {
    const resolved2 = await deps.resolve(target.workspaceRoot);
    kind = resolved2.kind;
    const fetchDetail = resolved2.tracker.fetchDetail;
    if (kind === "markdown" || fetchDetail === void 0) {
      return unsupported2(kind, { id: "error.action.createWorktree" });
    }
    const detail = await fetchDetail(target.workspaceRoot, referenceOf2(target));
    if (detail.url === null) {
      return failure6(
        ERROR_CODES.capabilityUnsupported,
        { id: "error.worktreeNoUrl", params: { backend: backendName(kind) } }
      );
    }
    if (detail.number === null) {
      return failure6(ERROR_CODES.capabilityUnsupported, { id: "error.worktreeNoNumber" });
    }
    const cli = await resolveOrcaCli(deps.run, {
      ...deps.candidates === void 0 ? {} : { candidates: deps.candidates() },
      cwd: target.workspaceRoot
    });
    if (cli === void 0) {
      const code = ERROR_CODES.orcaMissing;
      logResult2(deps, "warn", kind, "worktree", startedAt, code);
      return failure6(
        code,
        { id: "error.orca-missing" }
      );
    }
    const plan = planWorktree({
      kind,
      number: detail.number,
      title: detail.title,
      category: categorize(detail.labels, TRACKER_LABELS),
      reference: detail.url
    });
    const current = await readCurrentWorktree(deps, cli, target.workspaceRoot);
    if (current === void 0) {
      const code = ERROR_CODES.worktreeCreateFailed;
      logResult2(deps, "warn", kind, "worktree", startedAt, code);
      return failure6(code, { id: "error.worktreeNoRepo" });
    }
    const existing = await listExisting(deps, cli, target.workspaceRoot, current.repoId, plan.branch);
    if (existing !== void 0) {
      logResult2(deps, "info", kind, "worktree", startedAt);
      return { ok: true, result: worktreeResultOf(existing, detail.url, plan.name, false) };
    }
    const output = await deps.run(cli.command, worktreeCreateArgs(plan), {
      cwd: target.workspaceRoot,
      timeoutMs: WORKTREE_CREATE_TIMEOUT_MS
    });
    const created = parseWorktreeCreateOutput(output.stdout);
    if (created === void 0) {
      const code = ERROR_CODES.worktreeCreateFailed;
      logResult2(deps, "warn", kind, "worktree", startedAt, code);
      return failure6(code, { id: "error.worktreeBadResult" });
    }
    logResult2(deps, "info", kind, "worktree", startedAt);
    return { ok: true, result: worktreeResultOf(created, detail.url, plan.name, true) };
  } catch (error) {
    const mapped = mapError3(error);
    logResult2(deps, "warn", kind, "worktree", startedAt, mapped.code);
    return { ok: false, error: mapped };
  }
}
async function readCurrentWorktree(deps, cli, workspaceRoot) {
  const output = await deps.run(cli.command, worktreeCurrentArgs(), {
    cwd: workspaceRoot,
    timeoutMs: WORKTREE_CREATE_TIMEOUT_MS
  });
  return parseWorktreeCurrentOutput(output.stdout);
}
async function listExisting(deps, cli, workspaceRoot, repoId, branch) {
  const output = await deps.run(cli.command, worktreeListArgs(repoId), {
    cwd: workspaceRoot,
    timeoutMs: WORKTREE_CREATE_TIMEOUT_MS
  });
  const records = parseWorktreeListOutput(output.stdout);
  if (records === void 0) {
    throw new OrcaOutputError({ id: "error.worktreeBadList" });
  }
  return findWorktreeByBranch(records, branch);
}
function worktreeResultOf(record, reference, fallbackName, created) {
  return {
    id: record.id,
    path: record.path,
    branch: normalizeBranch(record.branch),
    name: record.displayName.length > 0 ? record.displayName : fallbackName,
    reference,
    created
  };
}
var UNSUPPORTED_REFERENCE = /Unsupported reference URL/i;
function commandDiagnostic(error) {
  const parsed = parseErrorEnvelope2(error.stdout);
  if (parsed !== void 0) return parsed;
  return commandFailureDetail(error);
}
function parseErrorEnvelope2(stdout) {
  try {
    const value = JSON.parse(stdout);
    if (!isRecord(value) || !isRecord(value["error"])) return void 0;
    const error = value["error"];
    const code = typeof error["code"] === "string" ? error["code"] : null;
    const message = typeof error["message"] === "string" ? error["message"] : null;
    if (message === null) return void 0;
    const text = code === null ? message : `${code}: ${message}`;
    return text.length > 200 ? `${text.slice(0, 200)}\u2026` : text;
  } catch {
    return void 0;
  }
}
var OrcaOutputError = class extends Error {
  detail;
  constructor(detail) {
    super(diagnosticText(detail));
    this.detail = detail;
    this.name = "OrcaOutputError";
  }
};
function referenceOf2(target) {
  return { ref: target.ref, number: target.number };
}
function unsupported2(kind, action) {
  if (kind === "markdown") {
    return failure6(
      ERROR_CODES.capabilityUnsupported,
      { id: "error.worktreeLocalTicket" }
    );
  }
  return failure6(
    ERROR_CODES.capabilityUnsupported,
    { id: "error.unsupported", params: { backend: backendName(kind), action } }
  );
}
function mapError3(error) {
  if (error instanceof TrackerError) {
    return errorBody(error.code, error.detail ?? error.message);
  }
  if (error instanceof CommandError) {
    if (error.kind === "not-found") {
      return errorBody(ERROR_CODES.orcaMissing, { id: "error.orca-missing" });
    }
    const detail = commandDiagnostic(error);
    if (error.kind !== "timeout" && UNSUPPORTED_REFERENCE.test(diagnosticText(detail))) {
      return errorBody(ERROR_CODES.worktreeCreateFailed, { id: "error.worktreeBadLink" });
    }
    return errorBody(ERROR_CODES.worktreeCreateFailed, {
      id: error.kind === "timeout" ? "error.worktreeTimeout" : "error.worktreeFailed",
      params: { detail }
    });
  }
  if (error instanceof OrcaOutputError) {
    return errorBody(ERROR_CODES.worktreeCreateFailed, error.detail);
  }
  return errorBody(ERROR_CODES.internal, { id: "error.unexpected.worktree" });
}
function logResult2(deps, level, kind, action, startedAt, code) {
  deps.log(level, LOG_EVENTS.ticket, {
    result: code === void 0 ? "ok" : "error",
    action: TICKET_ACTIONS[action],
    ...kind === void 0 ? {} : { backend: kind },
    ...code === void 0 ? {} : { code },
    durationMs: Math.max(0, deps.now() - startedAt)
  });
}
function failure6(code, message) {
  return { ok: false, error: errorBody(code, message) };
}

// src/worker/workspace-resolver.ts
import { homedir as homedir6 } from "node:os";
var PREFERENCE_KEY = "workspace-selection";
var PREFERENCE_VERSION = 1;
function createWorkspaceResolver(host, storage) {
  let cached;
  let preferred;
  let loadingPreference;
  const persistPreference = async (preference) => {
    if (storage === void 0) return;
    try {
      await storage.set(PREFERENCE_KEY, {
        version: PREFERENCE_VERSION,
        contextKey: preference.contextKey,
        path: preference.path
      });
    } catch {
    }
  };
  const ensurePreference = () => {
    if (storage === void 0) return Promise.resolve();
    loadingPreference ??= storage.get(PREFERENCE_KEY).then((raw) => {
      const stored = readStoredPreference(raw);
      if (stored !== void 0) preferred ??= stored;
    }).catch(() => {
    });
    return loadingPreference;
  };
  return {
    async resolve() {
      await ensurePreference();
      const context = await readContext(host);
      if (context === void 0) {
        cached = void 0;
        return { status: "unresolved", candidates: [], contextKey: "" };
      }
      const key = contextKeyOf(context);
      if (cached?.key === key) return cached.resolution;
      const resolution = await matchWorkspace(host, context, preferred);
      cached = { key, resolution };
      return resolution;
    },
    invalidate() {
      cached = void 0;
    },
    async prefer(path) {
      const context = await readContext(host);
      if (context === void 0) {
        cached = void 0;
        return;
      }
      const preference = { contextKey: contextKeyOf(context), path };
      if (preferred !== void 0 && preferred.contextKey === preference.contextKey && preferred.path === path) {
        return;
      }
      preferred = preference;
      cached = void 0;
      await persistPreference(preference);
    }
  };
}
function contextKeyOf(context) {
  if (context.workspaceId !== void 0) return `id\0${context.workspaceId}`;
  return `${context.displayName}\0${context.branch}`;
}
async function readContext(host) {
  try {
    const raw = await host.call("workspace.readContext");
    if (!isRecord(raw)) return void 0;
    const displayName = raw["displayName"];
    const branch = raw["branch"];
    if (typeof displayName !== "string" || typeof branch !== "string") return void 0;
    const terminals = raw["terminals"];
    const terminalTitles = Array.isArray(terminals) ? terminals.map(
      (terminal) => isRecord(terminal) && typeof terminal["title"] === "string" ? terminal["title"] : ""
    ).filter((title) => title.length > 0) : [];
    const workspaceId = raw["workspaceId"];
    return {
      ...typeof workspaceId === "string" && workspaceId.length > 0 ? { workspaceId } : {},
      displayName,
      branch,
      terminalTitles
    };
  } catch {
    return void 0;
  }
}
function readStoredPreference(value) {
  if (!isRecord(value)) return void 0;
  if (value["version"] !== PREFERENCE_VERSION) return void 0;
  const contextKey = value["contextKey"];
  const path = value["path"];
  if (typeof contextKey !== "string" || typeof path !== "string" || path.length === 0) {
    return void 0;
  }
  return { contextKey, path };
}
function matchByName(workspaces, displayName) {
  const exact = workspaces.filter((workspace) => workspace.name === displayName);
  if (exact.length > 0) return exact;
  const loose = workspaces.filter(
    (workspace) => workspace.name.trim().toLowerCase() === displayName.toLowerCase()
  );
  if (loose.length > 0) return loose;
  return workspaces.filter(
    (workspace) => workspace.project !== null && workspace.project.toLowerCase() === displayName.toLowerCase()
  );
}
function matchByTerminalTitle(workspaces, titles) {
  for (const title of titles) {
    const comparableTitle = comparablePath(title);
    const hits = [];
    for (const workspace of workspaces) {
      const length = Math.max(
        0,
        ...pathForms(workspace.path).filter((form) => containsPath(comparableTitle, form)).map((form) => form.length)
      );
      if (length > 0) hits.push({ workspace, length });
    }
    if (hits.length === 0) continue;
    const deepest = Math.max(...hits.map((hit) => hit.length));
    const best = hits.filter((hit) => hit.length === deepest);
    if (best.length === 1) return best[0]?.workspace;
  }
  return void 0;
}
function containsPath(title, path) {
  if (path.length === 0) return false;
  let from = 0;
  for (; ; ) {
    const index = title.indexOf(path, from);
    if (index < 0) return false;
    const before = index === 0 ? "" : title.charAt(index - 1);
    const after = title.charAt(index + path.length);
    const startsClean = before === "" || /[\s:'"(\[]/.test(before);
    const endsClean = after === "" || /[\s/:'")\]]/.test(after);
    if (startsClean && endsClean) return true;
    from = index + 1;
  }
}
function pathForms(path) {
  const home = comparablePath(homedir6());
  const comparable = comparablePath(path);
  const forms = [comparable];
  if (home.length > 0 && comparable.startsWith(`${home}/`)) {
    forms.push(`~${comparable.slice(home.length)}`);
  }
  return forms;
}
function comparablePath(path) {
  return process.platform === "win32" ? path.replaceAll("\\", "/").toLowerCase() : path;
}
async function matchWorkspace(host, context, preferred) {
  const key = contextKeyOf(context);
  const workspaces = await listWorkspaces(host);
  if (workspaces.length === 0) return { status: "unresolved", candidates: [], contextKey: key };
  if (context.workspaceId !== void 0) {
    const exact = workspaces.find((workspace) => workspace.id === context.workspaceId);
    if (exact !== void 0) return resolved(exact, key);
  }
  if (preferred !== void 0 && preferred.contextKey === key) {
    const chosen = workspaces.find((workspace) => workspace.path === preferred.path);
    if (chosen !== void 0) return resolved(chosen, key);
  }
  const displayName = context.displayName.trim();
  const branch = context.branch.trim();
  const nameIsClue = displayName.length > 0 && displayName !== branch;
  const byName = nameIsClue ? matchByName(workspaces, displayName) : [];
  if (byName.length === 1) {
    const candidate = byName[0];
    if (candidate !== void 0) return resolved(candidate, key);
  }
  const byBranch = branch.length > 0 ? workspaces.filter((workspace) => workspace.branch === branch) : [];
  const narrowed = byName.length > 1 ? byName.filter((workspace) => byBranch.includes(workspace)) : byBranch;
  if (narrowed.length > 1) {
    const byTerminal = matchByTerminalTitle(narrowed, context.terminalTitles);
    if (byTerminal !== void 0) return resolved(byTerminal, key);
  }
  if (narrowed.length === 1) {
    const candidate = narrowed[0];
    if (candidate !== void 0) return resolved(candidate, key);
  }
  if (narrowed.length === 0) {
    const candidates = byName.length > 1 ? byName : workspaces;
    return { status: "unresolved", candidates, contextKey: key };
  }
  return { status: "ambiguous", candidates: narrowed, contextKey: key };
}
function resolved(candidate, contextKey) {
  return { status: "resolved", root: candidate.path, candidate, contextKey };
}
async function listWorkspaces(host) {
  try {
    const raw = await host.call("workspace.list");
    if (!isRecord(raw)) return [];
    const workspaces = raw["workspaces"];
    if (!Array.isArray(workspaces)) return [];
    const candidates = [];
    for (const entry of workspaces) {
      const candidate = readCandidate(entry);
      if (candidate !== void 0) candidates.push(candidate);
    }
    return candidates;
  } catch {
    return [];
  }
}
function readCandidate(value) {
  if (!isRecord(value)) return void 0;
  const id = value["id"];
  const name = value["name"];
  const path = value["path"];
  const branch = value["branch"];
  const project = value["project"];
  const kind = value["kind"];
  if (typeof id !== "string" || typeof name !== "string" || typeof path !== "string") return void 0;
  return {
    id,
    name,
    path,
    branch: typeof branch === "string" ? branch : null,
    project: typeof project === "string" ? project : null,
    kind: kind === "folder" ? "folder" : "worktree"
  };
}

// src/worker/worktree-branches.ts
var GIT_TIMEOUT_MS = 5e3;
function createLocalWorktreeReader(deps) {
  return async (workspaceRoot) => {
    try {
      const { stdout } = await deps.run("git", ["worktree", "list", "--porcelain"], {
        cwd: workspaceRoot,
        timeoutMs: GIT_TIMEOUT_MS
      });
      return {
        branches: new Set(parseWorktreeBranches(stdout)),
        paths: new Set(parseWorktreeRoots(stdout))
      };
    } catch {
      return { branches: /* @__PURE__ */ new Set(), paths: /* @__PURE__ */ new Set() };
    }
  };
}

// src/worker/main.ts
var REFRESH_COMMAND_ID = "mattwf-dev.refresh";
var OPEN_WORKSPACE_COMMAND_ID = "mattwf-dev.open-workspace";
function activate(orca) {
  const log = createLog(orca);
  const run = createCommandRunner();
  const runBinary = createBinaryCommandRunner();
  const timer = createTimer();
  const now = () => Date.now();
  const files = createNodeWorkspaceFiles();
  const githubAccounts = createGithubAccounts({ run, env: process.env });
  const scope = createRepositoryScopeResolver({ run });
  const resolve2 = createBackendResolver({ run, runBinary, now, files, scope, githubAccounts });
  const resolveFresh = createBackendResolver({ run, runBinary, now, files, githubAccounts, cache: false });
  const store = createNodeSnapshotStore();
  void store.prune(now()).catch((error) => {
    log("warn", LOG_EVENTS.snapshot, {
      result: "error",
      reason: error instanceof Error ? error.message : String(error)
    });
  });
  const snapshot = createSnapshotService({
    resolve: resolve2,
    scope,
    now,
    labels: TRACKER_LABELS,
    log,
    store,
    worktrees: createLocalWorktreeReader({ run }),
    workspaces: createWorkspaceStatusReader(orca.host, { timer })
  });
  const ticket = createTicketService({ resolve: resolve2, scope, now, log, store });
  const worktree = createTicketWorktreeService({ resolve: resolve2, run, now, log });
  const avatar = createAvatarService();
  const skills = createSkillCatalog();
  const agentPlugins = createAgentPluginCatalog();
  const envCheck = createEnvCheckService({
    resolve: resolveFresh,
    github: createGithubEnvProbe({ run, accounts: githubAccounts }),
    gitlab: createGitlabEnvProbe({ run }),
    gitea: createGiteaEnvProbe({ run }),
    files: createNodeEnvFiles(),
    localIssues: createLocalIssuesProbe({ files }),
    skills,
    inspectSkills: () => inspectPoolSkills(),
    plugins: agentPlugins,
    run,
    now,
    deadline: createProbeDeadline(timer, ENV_PROBE_TIMEOUT_MS),
    log
  });
  const workspace = createWorkspaceResolver(orca.host, orca.storage);
  const linkOpen = createLinkOpenService({
    run,
    getWorkspaceRoot: async () => {
      const resolution = await workspace.resolve();
      return resolution.status === "resolved" ? resolution.root : null;
    }
  });
  const skillCommand = createSkillCommandService({
    hasSkill: async (workspaceRoot, name) => await skills.locate(workspaceRoot, name) !== void 0,
    codexPlugins: async () => {
      const found = await agentPlugins.find("", MATT_PLUGIN);
      return found.some(({ agent }) => agent === "codex") ? [MATT_PLUGIN] : [];
    },
    getSetting: async (key) => {
      const result = await orca.host.call("settings.get");
      const settings = isRecord(result) ? result["settings"] : void 0;
      const value = isRecord(settings) ? settings[key] : void 0;
      return typeof value === "string" ? value : null;
    },
    listAgents: async () => {
      if (!orca.grantedCapabilities.includes("agent:read")) return [];
      if (!orca.host.has("agents.list")) return [];
      const result = await orca.host.call("agents.list");
      const agents = isRecord(result) ? result["agents"] : void 0;
      if (!Array.isArray(agents)) return [];
      return agents.flatMap((agent) => {
        if (!isRecord(agent)) return [];
        const kind = agent["agent"];
        const state = agent["state"];
        if (typeof kind !== "string" || typeof state !== "string") return [];
        return [{ kind, state }];
      });
    },
    readRemembered: async () => {
      const result = await orca.host.call("storage.get", { key: SKILL_COMMAND_STORAGE_KEY });
      const value = isRecord(result) ? result["value"] : void 0;
      return typeof value === "string" ? value : null;
    },
    writeRemembered: async (style) => {
      await orca.host.call("storage.set", { key: SKILL_COMMAND_STORAGE_KEY, value: style });
    }
  });
  registerRpcHandlers(orca, {
    snapshot,
    ticket,
    worktree,
    envCheck,
    workspace,
    avatar,
    linkOpen,
    skillCommand,
    log
  });
  orca.commands.register(REFRESH_COMMAND_ID, async () => {
    workspace.invalidate();
    const result = await refreshWorkspace(orca, { snapshot, workspace, log });
    orca.panels.post(SNAPSHOT_REFRESHED_EVENT, { result });
    return result;
  });
  orca.commands.register(OPEN_WORKSPACE_COMMAND_ID, async () => {
    const resolution = await workspace.resolve();
    if (resolution.status !== "resolved") {
      reportWorkspaceFailure(orca, resolution, log);
      return "Could not identify the current workspace. Pick one at the top of the panel.";
    }
    await orca.host.call("workspace.open", { workspaceId: resolution.candidate.id });
    return `Opened ${resolution.candidate.path} in Orca`;
  });
  orca.events.on("workspace.changed", () => {
    workspace.invalidate();
  });
}
async function refreshWorkspace(orca, deps) {
  const resolution = await deps.workspace.resolve();
  if (resolution.status !== "resolved") {
    reportWorkspaceFailure(orca, resolution, deps.log);
    return {
      ok: false,
      error: errorBody(ERROR_CODES.invalidParams, workspaceFailureMessage(resolution))
    };
  }
  return await deps.snapshot.handle(RPC_METHODS.snapshotRefresh, {
    workspaceRoot: resolution.root,
    full: true
  });
}
export {
  activate as default,
  refreshWorkspace
};
