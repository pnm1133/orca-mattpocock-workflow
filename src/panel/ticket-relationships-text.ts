import type { Translate } from './i18n.ts'
import type { projectRelationships } from './ticket-relationships.ts'

export function coverageText(
  t: Translate,
  graph: ReturnType<typeof projectRelationships>,
  local: boolean,
) {
  return [
    local && t('relationships.loaded'),
    graph.pending && t('relationships.pending'),
    graph.unknown && t('relationships.unknown'),
    graph.partial
      ? t('relationships.partial')
      : graph.edges.length
        ? t('relationships.complete')
        : t('relationships.empty'),
  ]
    .filter(Boolean)
    .join(' ')
}
