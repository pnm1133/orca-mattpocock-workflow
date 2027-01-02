/**
 * 工单行、悬停卡与头像相关的样式。从 task-panel-styles 拆出来，避免面板样式文件过长；
 * 颜色都走宿主主题变量。
 */
import type { CSSProperties } from 'react'

import { COLORS } from './task-panel-styles.ts'

/** 标签与父子装饰用的中性小徽标，不和主内容抢注意力。 */
export const LABEL_BADGE_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  borderRadius: 4,
  padding: '0 5px',
  color: COLORS.secondary,
  background: 'rgba(128, 128, 128, 0.12)',
  fontSize: 11,
  lineHeight: '17px',
  whiteSpace: 'nowrap',
}

/** 头像：16px 圆形裁切，行内不挤占标题与状态的位置。 */
export const AVATAR_STYLE: CSSProperties = {
  display: 'inline-block',
  width: 16,
  height: 16,
  borderRadius: '50%',
  objectFit: 'cover',
  flex: 'none',
  verticalAlign: 'middle',
}

/** 首字母色块的兜底样式：底色由登录名决定，文字固定白色。 */
export const AVATAR_FALLBACK_STYLE: CSSProperties = {
  color: '#fff',
  fontSize: 9,
  fontWeight: 600,
  lineHeight: '16px',
  textAlign: 'center',
  textTransform: 'uppercase',
  userSelect: 'none',
}

/** 首字母色块的固定配色：都够深，白字在深浅两套主题下都可读。 */
export const AVATAR_COLORS: readonly string[] = [
  '#0550ae',
  '#116329',
  '#6639ba',
  '#a40e6b',
  '#953800',
  '#424a53',
]

/**
 * 折叠按钮：真正的原生按钮，放在卡片左侧的独立槽位里。
 * 尺寸固定，折叠与展开只换箭头，不让标题左右跳动。
 */
export const COLLAPSE_BUTTON_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 'none',
  width: 18,
  height: 20,
  padding: 0,
  border: 'none',
  borderRadius: 4,
  background: 'transparent',
  color: COLORS.secondary,
  cursor: 'pointer',
  font: 'inherit',
  fontSize: 10,
  lineHeight: '20px',
}

/** 叶子行占住折叠按钮的位置，让同层的标题左缘对齐。 */
export const COLLAPSE_SPACER_STYLE: CSSProperties = {
  width: 18,
  height: 20,
  flex: 'none',
}

/** 父子模式的行内容：折叠槽位 + 行按钮，整体仍是卡片的一列。 */
export const CARD_MAIN_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 4,
  minWidth: 0,
}

/** 父级不在列表时的徽标：沿用标签徽标，但允许省略长引用。 */
export const PARENT_BADGE_STYLE: CSSProperties = {
  ...LABEL_BADGE_STYLE,
  display: 'inline-block',
  boxSizing: 'border-box',
  maxWidth: 'min(26ch, 100%)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
}

/** 悬停卡：固定定位在行的上方或下方；内容可能超过视口高度时自身滚动。 */
export const HOVER_CARD_STYLE: CSSProperties = {
  position: 'fixed',
  zIndex: 30,
  boxSizing: 'border-box',
  width: 360,
  maxWidth: 'calc(100vw - 16px)',
  maxHeight: 'calc(100vh - 16px)',
  overflowY: 'auto',
  padding: '10px 12px 9px',
  border: `1px solid ${COLORS.border}`,
  borderRadius: 8,
  background: COLORS.surfaceRaised,
  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
  color: COLORS.text,
  cursor: 'default',
}

/** 卡片头部：编号、状态与分类一排；窄面板里允许换行。 */
export const HOVER_CARD_HEADER_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 6,
  marginBottom: 6,
}

/** 编号保持等宽数字，和列表里的徽标读法一致。 */
export const HOVER_CARD_REF_STYLE: CSSProperties = {
  color: COLORS.tertiary,
  fontSize: 12,
  fontWeight: 500,
  fontVariantNumeric: 'tabular-nums',
  overflowWrap: 'anywhere',
}

/** 标题最多两行；完整标题仍在行内，不在这里抢高度。 */
export const HOVER_CARD_TITLE_STYLE: CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  marginBottom: 8,
  fontWeight: 600,
  lineHeight: '1.45',
  overflowWrap: 'anywhere',
}

/** 正文摘要：最多四行；详情里的完整正文仍按 Markdown 渲染。 */
export const HOVER_CARD_EXCERPT_STYLE: CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 4,
  overflow: 'hidden',
  marginBottom: 8,
  color: COLORS.secondary,
  fontSize: 12,
  lineHeight: '18px',
  overflowWrap: 'anywhere',
}

/** 元信息两列：左列是固定标签，右列是值，多行之间对齐。 */
export const HOVER_CARD_GRID_STYLE: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  columnGap: 8,
  rowGap: 4,
  alignItems: 'start',
  fontSize: 12,
  lineHeight: '18px',
}

/** 左侧字段名：弱化成辅助色，不参与正文阅读。 */
export const HOVER_CARD_LABEL_STYLE: CSSProperties = {
  color: COLORS.tertiary,
  fontSize: 11,
  lineHeight: '18px',
  whiteSpace: 'nowrap',
}

/** 右侧字段值：允许长路径与登录名在任意位置折行。 */
export const HOVER_CARD_VALUE_STYLE: CSSProperties = {
  color: COLORS.secondary,
  minWidth: 0,
  overflowWrap: 'anywhere',
}

/** 标签区：全部标签一次展开，不再折成 `+N`。 */
export const HOVER_CARD_LABELS_STYLE: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
  minWidth: 0,
}

/** 人员区：多个人按行内流换行，每个头像与名字锁成一组。 */
export const HOVER_CARD_PEOPLE_STYLE: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '2px 8px',
  minWidth: 0,
}

/** 一个人：头像、展示名与登录名。 */
export const HOVER_CARD_PERSON_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  minWidth: 0,
}

/** 人员展示名：卡片里不再截断成 12ch。 */
export const HOVER_CARD_PERSON_NAME_STYLE: CSSProperties = {
  color: COLORS.secondary,
  overflowWrap: 'anywhere',
}

/** 登录名：只在有展示名时补充，避免和名字重复。 */
export const HOVER_CARD_LOGIN_STYLE: CSSProperties = {
  color: COLORS.tertiary,
  fontSize: 11,
}

/** 底部提示：和内容用一条细分隔线隔开。 */
export const HOVER_CARD_FOOTER_STYLE: CSSProperties = {
  marginTop: 8,
  paddingTop: 6,
  borderTop: `1px solid ${COLORS.border}`,
  color: COLORS.tertiary,
  fontSize: 11,
  lineHeight: '16px',
}

/** Action group: the wrapper of one header and its compact rows. */
export const GROUP_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

/** Action group header: small caps-free label plus count, quieter than a row title. */
export const GROUP_HEADER_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  gap: 6,
  margin: 0,
  padding: '6px 2px 0',
  color: COLORS.secondary,
  fontSize: 12,
  fontWeight: 600,
  lineHeight: '16px',
}

/** The count next to a group name. */
export const GROUP_COUNT_STYLE: CSSProperties = {
  color: COLORS.tertiary,
  fontWeight: 400,
  fontVariantNumeric: 'tabular-nums',
}

/** The rows of one group. */
export const GROUP_ROWS_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

/** Compact row: the card with less padding so more tickets fit in the sidebar. */
export const COMPACT_ROW_STYLE: CSSProperties = {
  padding: '5px 8px 6px',
}

/** The next-step line under a compact title. */
export const NEXT_STEP_STYLE: CSSProperties = {
  color: COLORS.secondary,
  fontSize: 12,
  lineHeight: '16px',
  minWidth: 0,
  overflowWrap: 'anywhere',
}

/** Next-step line and pull request button share one wrapping line. */
export const COMPACT_META_STYLE: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: 8,
  rowGap: 2,
  minWidth: 0,
}

/** Command and Relationships buttons side by side, top-aligned with the title. */
export const COMPACT_ACTIONS_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  flex: 'none',
}
