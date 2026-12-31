/**
 * The panel's full-area loading state: a rotating icon with the loading text below it,
 * centered in the space its flex-column parent has left.
 *
 * It announces nothing by itself. A caller with its own live region passes that element as
 * the children and switches `active`, so the region stays mounted when loading ends.
 */
import * as React from 'react'

import { LoadingIcon } from './icons.tsx'
import { LOADING_STATE_STYLE } from './task-panel-styles.ts'

export function LoadingState(props: {
  /** The loading text, or the caller's own status element. */
  readonly children: React.ReactNode
  readonly testId?: string
  /** False leaves only the children, without icon or centering. */
  readonly active?: boolean
}): React.ReactElement {
  const active = props.active ?? true
  return (
    <div data-testid={props.testId} style={active ? LOADING_STATE_STYLE : undefined}>
      {active ? <LoadingIcon /> : null}
      {props.children}
    </div>
  )
}
