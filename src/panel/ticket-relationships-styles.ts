import type { CSSProperties } from 'react'

export const diagramStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  overflow: 'auto',
  padding: 10,
  overflowWrap: 'anywhere',
  color: 'var(--mwf-text)',
  lineHeight: 1.5,
}
/** Only while loading: as a column all the time, the heading margins would stop collapsing. */
export const diagramLoadingStyle: CSSProperties = {
  ...diagramStyle,
  display: 'flex',
  flexDirection: 'column',
}
export const cardStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  textAlign: 'left',
  color: 'inherit',
  font: 'inherit',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  padding: 9,
  borderRadius: 8,
  border: '1px solid var(--mwf-border-strong)',
  background: 'var(--mwf-surface)',
  margin: 0,
}
