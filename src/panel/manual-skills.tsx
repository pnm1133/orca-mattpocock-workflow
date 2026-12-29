/**
 * 手动技能：面板不从标签或阶段推导，只在帮助页列出适用场景，
 * 并在开放工单的列表行与详情头部给出手势入口，由用户按当前问题自己决定是否触发。
 *
 * 菜单只把提示词（手势 + 工单引用，个别技能带一句请求）写进剪贴板，由用户粘到任意会话；面板不往会话输入框写字，
 * 也不替用户开新会话。复制失败时由视图底部的复制区给出可手选的文本。
 *
 * 技能名来自流程定义，场景文案在词典里；帮助页目录与两个菜单入口共用同一份数据，
 * 避免多处对「哪个技能、什么时候用」各写一套。
 */
import * as React from 'react'
import type { CSSProperties } from 'react'

import { MANUAL_SKILL_IDS, MANUAL_SKILLS, type ManualSkillId } from '../protocol/flow.ts'
import type { MessageId } from '../protocol/i18n.ts'
import { useMessages } from './i18n.ts'
import { CheckIcon, ChevronDownIcon, CopyIcon, SparklesIcon } from './icons.tsx'
import type { CopyResult } from './injection.ts'
import type { ManualSkillPrompts } from './prompts.ts'
import { COLORS, MONO_FONT } from './task-panel-styles.ts'

/** 每个手动技能适合的场景；帮助页目录与菜单悬停说明共用。 */
const HINT_KEYS: Readonly<Record<ManualSkillId, MessageId>> = {
  research: 'manualSkill.research',
  codebaseDesign: 'manualSkill.codebaseDesign',
  prototype: 'manualSkill.prototype',
  waitWhat: 'manualSkill.waitWhat',
}

const CARD_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  padding: '12px 14px',
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
}

const HEADING_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  margin: 0,
  fontSize: 13,
  fontWeight: 600,
  color: COLORS.text,
}

const INTRO_STYLE: CSSProperties = {
  margin: 0,
  color: COLORS.secondary,
  fontSize: 12,
  lineHeight: 1.6,
}

const LIST_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  margin: 0,
  padding: 0,
  listStyle: 'none',
}

const ITEM_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
}

const ITEM_SKILL_STYLE: CSSProperties = {
  fontFamily: MONO_FONT,
  fontSize: 12,
  color: COLORS.text,
}

const ITEM_HINT_STYLE: CSSProperties = {
  fontSize: 12,
  color: COLORS.secondary,
  lineHeight: 1.6,
}

/** 列表行里的手动技能入口：触发器与浮层共用定位上下文。 */
const MENU_WRAP_STYLE: CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
}

/** 触发器与自动技能徽标同一形状：22px 高、6px 圆角、12px 字，底色由 currentColor 调出。 */
const MENU_TRIGGER_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  boxSizing: 'border-box',
  borderWidth: 1,
  borderStyle: 'solid',
  borderRadius: 6,
  height: 22,
  padding: '0 8px 0 5px',
  color: COLORS.secondary,
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 500,
  fontFamily: 'inherit',
  lineHeight: '20px',
  whiteSpace: 'nowrap',
}

/** 展开时用与悬停一致的底色，让触发器与浮层连成一组。 */
const MENU_TRIGGER_OPEN_STYLE: CSSProperties = {
  borderColor: 'color-mix(in srgb, currentColor 55%, transparent)',
  background: 'color-mix(in srgb, currentColor 20%, transparent)',
  color: COLORS.text,
}

const MENU_CHEVRON_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  flex: 'none',
  transition: 'transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1)',
}

/** 浮层最大高度；与展开方向判断共用，避免向下展开后被滚动区裁掉。 */
const MENU_MAX_HEIGHT = 560

/** 浮层：贴着触发器展开；行靠近底边时改向上。 */
const MENU_PANEL_STYLE: CSSProperties = {
  position: 'absolute',
  right: 0,
  zIndex: 20,
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  width: 252,
  boxSizing: 'border-box',
  maxHeight: `min(80vh, ${String(MENU_MAX_HEIGHT)}px)`,
  overflowY: 'auto',
  overflowX: 'hidden',
  padding: 6,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  background: COLORS.surfaceRaised,
  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.18), 0 0 0 0.5px rgba(0, 0, 0, 0.06)',
}

/** 浮层顶部的短说明：为什么这些技能不在自动推荐里。 */
const MENU_HEADING_STYLE: CSSProperties = {
  margin: 0,
  padding: '2px 6px 2px',
  color: COLORS.tertiary,
  fontSize: 11,
  lineHeight: 1.4,
}

/** 菜单项：整行一次点击复制手势；边框与底色交给 `data-hover="action"` 的规则。 */
const MENU_ITEM_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: '100%',
  boxSizing: 'border-box',
  padding: '7px 9px',
  borderWidth: 1,
  borderStyle: 'solid',
  borderRadius: 8,
  color: COLORS.text,
  cursor: 'pointer',
  font: 'inherit',
  textAlign: 'left',
}

const MENU_ITEM_TEXT_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  flex: 1,
  minWidth: 0,
}

const MENU_SKILL_STYLE: CSSProperties = {
  fontFamily: MONO_FONT,
  fontSize: 12,
  fontWeight: 500,
  whiteSpace: 'nowrap',
}

const MENU_HINT_STYLE: CSSProperties = {
  color: COLORS.secondary,
  fontSize: 11,
  lineHeight: 1.45,
}

const MENU_ITEM_ICON_STYLE: CSSProperties = {
  display: 'inline-flex',
  flex: 'none',
  color: COLORS.tertiary,
}

/**
 * 帮助页上的手动技能目录：每个技能的手势与适用场景，说明为什么不在自动推荐里。
 * @returns 一张只读的目录卡片。
 */
export function ManualSkillsHelp(): React.ReactElement {
  const t = useMessages()
  return (
    <section data-testid="manual-skills-help" style={CARD_STYLE}>
      <h3 style={HEADING_STYLE}>
        <SparklesIcon />
        {t('manualSkill.title')}
      </h3>
      <p style={INTRO_STYLE}>{t('manualSkill.help.intro')}</p>
      <ul style={LIST_STYLE}>
        {MANUAL_SKILL_IDS.map((id) => (
          <li key={id} data-manual-skill={MANUAL_SKILLS[id].name} style={ITEM_STYLE}>
            <code style={ITEM_SKILL_STYLE}>/{MANUAL_SKILLS[id].name}</code>
            <span style={ITEM_HINT_STYLE}>{t(HINT_KEYS[id])}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 下方放不下且上方更宽时向上展开，避免被滚动区裁掉。 */
function menuOpensUp(rect: DOMRect): boolean {
  const needed = Math.min(window.innerHeight * 0.7, MENU_MAX_HEIGHT) + 8
  const below = window.innerHeight - rect.bottom
  return below < needed && rect.top > below
}

/** 菜单与面板之间的端口：拼提示词、写剪贴板。 */
export interface ManualSkillsPort {
  /** 按当前客户端写法拼出这张票的全部提示词；不会 reject。 */
  readonly load: (ref: string) => Promise<ManualSkillPrompts>
  /** 复制一段提示词；返回复制结果，菜单据此把该项标成已复制。 */
  readonly copy: (prompt: string) => Promise<CopyResult>
}

/** 手动技能菜单依赖。 */
export interface ManualSkillsMenuProps {
  readonly refText: string
  readonly port: ManualSkillsPort
}

/**
 * 开放工单的手动技能入口：触发器只占一行小字，浮层展开各手势与适用场景。
 * 点击任一项把提示词复制到剪贴板。写法在展开菜单时解析一次，
 * 悬停说明与复制出去的是同一段文本。
 * 触发器与浮层的点击都不冒泡，避免顺带打开工单详情。
 * @param props - 工单引用与提示词端口（拼提示词、写剪贴板）。
 * @returns 手动技能触发器与按需展开的浮层。
 */
export function ManualSkillsMenu(props: ManualSkillsMenuProps): React.ReactElement {
  const t = useMessages()
  // 一次展开对应一次解析。工单换了，上一张票的请求丢掉，菜单收起，换回来也不会重开。
  const [request, setRequest] = React.useState<{
    readonly ref: string
    readonly prompts: Promise<ManualSkillPrompts>
  } | null>(null)
  if (request !== null && request.ref !== props.refText) setRequest(null)
  const open = request !== null && request.ref === props.refText
  const prompts = useResolved(request?.prompts)
  const [up, setUp] = React.useState(false)
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const menuId = React.useId()
  const close = React.useCallback(() => {
    setRequest(null)
  }, [])
  useMenuDismiss(open, wrapRef, triggerRef, close)

  return (
    <div
      ref={wrapRef}
      data-testid="manual-skills-menu"
      onClick={(event) => {
        event.stopPropagation()
      }}
      style={MENU_WRAP_STYLE}
    >
      <button
        ref={triggerRef}
        type="button"
        data-testid="manual-skills-trigger"
        data-ref={props.refText}
        data-manual-skill-trigger=""
        data-hover="action"
        aria-label={t('manualSkill.label')}
        title={t('manualSkill.triggerHint')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) {
            close()
            return
          }
          const rect = triggerRef.current?.getBoundingClientRect()
          if (rect !== undefined) setUp(menuOpensUp(rect))
          setRequest({ ref: props.refText, prompts: props.port.load(props.refText) })
        }}
        style={{ ...MENU_TRIGGER_STYLE, ...(open ? MENU_TRIGGER_OPEN_STYLE : undefined) }}
      >
        <SparklesIcon />
        {t('manualSkill.label')}
        <span
          data-manual-skill-chevron=""
          style={{ ...MENU_CHEVRON_STYLE, transform: open ? 'rotate(180deg)' : undefined }}
        >
          <ChevronDownIcon />
        </span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={t('manualSkill.label')}
          data-manual-skill-menu=""
          data-side={up ? 'up' : 'down'}
          style={{
            ...MENU_PANEL_STYLE,
            ...(up ? { bottom: 'calc(100% + 6px)' } : { top: 'calc(100% + 6px)' }),
          }}
        >
          <p style={MENU_HEADING_STYLE}>{t('manualSkill.menuHint')}</p>
          {MANUAL_SKILL_IDS.map((id) => (
            <ManualSkillMenuItem
              key={id}
              id={id}
              refText={props.refText}
              prompt={prompts?.[id] ?? null}
              onPick={() => request.prompts.then((loaded) => props.port.copy(loaded[id]))}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** 请求落地前返回 null；换请求时丢掉上一次的结果。 */
function useResolved<T>(promise: Promise<T> | undefined): T | null {
  const [value, setValue] = React.useState<T | null>(null)
  React.useEffect(() => {
    let active = true
    setValue(null)
    void promise?.then((next) => {
      if (active) setValue(() => next)
    })
    return () => {
      active = false
    }
  }, [promise])
  return value
}

/** 浮层里的一项：整行一次点击复制提示词；复制后图标换成对勾，直到菜单收起。 */
function ManualSkillMenuItem(props: {
  readonly id: ManualSkillId
  readonly refText: string
  /** 将要复制的提示词；还没解析出来时为 null，悬停只给场景说明。 */
  readonly prompt: string | null
  readonly onPick: () => Promise<CopyResult>
}): React.ReactElement {
  const t = useMessages()
  const [copied, setCopied] = React.useState(false)
  const { prompt } = props
  const hint = t(HINT_KEYS[props.id])
  const title =
    prompt === null
      ? hint
      : copied
        ? t('manualSkill.copiedTitle', { prompt })
        : `${hint}${t('common.comma')}${t('manualSkill.copy', { prompt })}`

  return (
    <button
      type="button"
      role="menuitem"
      data-testid={`row-manual-skill-${MANUAL_SKILLS[props.id].name}`}
      data-ref={props.refText}
      data-manual-skill-item=""
      {...(copied ? { 'data-copied': 'true' } : {})}
      data-hover="action"
      title={title}
      aria-label={title}
      onClick={() => {
        void props.onPick().then((result) => {
          // 剪贴板被拒时视图底部的复制区给出手选文本，这里不标已复制。
          if (result.outcome === 'copied') setCopied(true)
        })
      }}
      style={MENU_ITEM_STYLE}
    >
      <span style={MENU_ITEM_TEXT_STYLE}>
        <span style={MENU_SKILL_STYLE}>/{MANUAL_SKILLS[props.id].name}</span>
        <span style={MENU_HINT_STYLE}>{hint}</span>
      </span>
      <span style={MENU_ITEM_ICON_STYLE}>{copied ? <CheckIcon /> : <CopyIcon />}</span>
    </button>
  )
}

/**
 * 点浮层外收起；Esc 收起并把焦点还给触发器。
 * 面板窗口失焦也收起：用户离开面板后可能换了客户端，展开时拼好的手势不能留着。
 */
function useMenuDismiss(
  open: boolean,
  wrapRef: React.RefObject<HTMLDivElement | null>,
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  close: () => void,
): void {
  React.useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event: PointerEvent): void => {
      if (wrapRef.current?.contains(event.target as Node) === true) return
      close()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      close()
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('blur', close)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('blur', close)
    }
  }, [open, wrapRef, triggerRef, close])
}
