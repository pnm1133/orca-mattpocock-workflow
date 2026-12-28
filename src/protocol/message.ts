/**
 * 跨 RPC 传递的界面文案引用。
 *
 * worker、core 与 adapters 不知道面板的语言，因此错误原因与检查依据只送
 * 消息 id 与参数，由面板按当前语言翻译。消息 id 与参数的对应关系在类型上检查。
 */
import type { MessageId, MessageParams, Messages } from './i18n.ts'

/** 引用里的参数：文本参数还可以是列表（按语言的分隔符拼接）或另一条引用。 */
type RefParams<Params> = {
  readonly [Name in keyof Params]: Params[Name] extends string
    ? string | readonly string[] | MessageRef
    : Params[Name]
}

/** 一条待翻译的文案：消息 id 与它声明的参数。 */
export type MessageRef = {
  readonly [Id in MessageId]: Id extends keyof MessageParams
    ? { readonly id: Id; readonly params: RefParams<MessageParams[Id]> }
    : { readonly id: Id }
}[MessageId]

/** 可以直接显示的内容：不分语言的原文（路径、命令输出）或待翻译的引用。 */
export type DisplayText = string | MessageRef

/** 只匹配目录里约定的 `{name}` 占位符。 */
const PLACEHOLDER = /\{([A-Za-z0-9_.-]+)\}/g

/**
 * 把一条模板里的 `{name}` 换掉。
 * @param template - 目录里的原文。
 * @param params - 本次消息的参数；缺项保留占位符。
 * @returns 填好的文案。
 */
export function formatMessage(
  template: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  if (params === undefined) return template
  return template.replace(PLACEHOLDER, (match, rawName: string) => {
    if (!Object.prototype.hasOwnProperty.call(params, rawName)) return match
    const value = params[rawName]
    if (value === undefined) return match
    if (typeof value === 'number' && !Number.isFinite(value)) return match
    return String(value)
  })
}

/**
 * 把可显示内容渲染成某个语言的文案；引用里嵌套的引用一并翻译。
 * @param text - 原文或引用。
 * @param messages - 目标语言的目录。
 * @returns 填好的文案；原文原样返回。
 */
export function renderText(text: DisplayText, messages: Messages): string {
  if (typeof text === 'string') return text
  if (!('params' in text)) return messages[text.id]

  const values: Readonly<Record<string, number | readonly string[] | DisplayText>> = text.params
  const params: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(values)) {
    params[name] = typeof value === 'number' ? value : renderValue(value, messages)
  }
  return formatMessage(messages[text.id], params)
}

function renderValue(value: readonly string[] | DisplayText, messages: Messages): string {
  return isList(value) ? value.join(messages['common.listSeparator']) : renderText(value, messages)
}

function isList(value: readonly string[] | DisplayText): value is readonly string[] {
  return Array.isArray(value)
}
