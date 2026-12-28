/**
 * 远端数据格式不对时的原因：哪个字段、哪里不合要求。
 * 三个后端的解析共用这一份写法；结果是消息引用，由面板翻译。
 */
import type { MessageId } from '../protocol/i18n.ts'
import type { MessageRef } from '../protocol/message.ts'

/** 出错的字段：接口里的字段路径，或 {@link named} 给出的可翻译名字。 */
type Field = string | MessageRef

/** 不带参数的字段名，对应目录里的 `error.field.*`。 */
type FieldName = Exclude<
  Extract<MessageId, `error.field.${string}`> extends `error.field.${infer Name}` ? Name : never,
  'ticketAt' | 'numberAt' | 'ofTicket'
>

/** 字段不合要求的方式，对应目录里的 `error.reason.*`。 */
type Problem =
  | 'notObject'
  | 'notArray'
  | 'notText'
  | 'notBoolean'
  | 'notCount'
  | 'notPositive'
  | 'invalid'

/** 有名字的字段，例如工单列表、标题。 */
export function named(name: FieldName): MessageRef {
  return { id: `error.field.${name}` }
}

/** 某张工单的一个字段；`number` 是工单编号。 */
export function ticketField(number: number, field: Field): MessageRef {
  return { id: 'error.field.ofTicket', params: { n: number, field } }
}

/** 字段的值不合要求。 */
export function problem(kind: Problem, field: Field): MessageRef {
  return { id: `error.reason.${kind}`, params: { field } }
}

/** 字段里缺了一个成员。 */
export function missing(field: Field, name: string): MessageRef {
  return { id: 'error.reason.missing', params: { field, name } }
}
