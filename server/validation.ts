import { z } from 'zod'

export class PublicError extends Error {
  constructor(readonly status: number, message: string, readonly retryAfter = 0) {
    super(message)
  }
}

const segments = new Intl.Segmenter('zh', { granularity: 'grapheme' })
function field(length: number) {
  return z.string().refine(raw => !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Cf}]/u.test(raw.replaceAll('\u200d', '')))
    .transform(raw => raw.normalize('NFC').trim().replace(/\s+/gu, ' '))
    .refine(value => !value || /[^\p{M}\p{Cf}\s]/u.test(value))
    .refine(value => Array.from(segments.segment(value)).length <= length)
}

export const id = z.number().int().positive()
const numberParam = z.string().regex(/^[1-9]\d{0,15}$/).transform(Number).pipe(id)
export const pathId = numberParam
export const after = z.string().regex(/^(0|[1-9]\d{0,15})$/).transform(Number).pipe(z.number().int().nonnegative())
export const query = z.strictObject({
  limit: numberParam.pipe(z.number().max(100)).default(30),
  cursor: numberParam.optional(),
  ids: z.string().max(1699).transform(s => s.split(',')).pipe(z.array(numberParam).max(100)).optional(),
  q: field(80).default(''),
  region: field(16).default('')
})
export const draft = z.strictObject({
  clientId: z.string().regex(/^[\w-]{8,96}$/),
  text: field(80).refine(Boolean),
  nickname: field(16).optional().transform(s => s || '路人'),
  region: field(16).default('').refine(s => !s || /^[\p{L}\p{M} ·-]+$/u.test(s) && /\p{L}/u.test(s))
})
export const report = z.strictObject({id, reason: field(80).default('')})
export type Draft = z.infer<typeof draft>
export type Query = z.infer<typeof query>

export const fold = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[\s\p{Cf}\p{M}]/gu, '')

export function screen(input: Draft, mode: 'live'|'pre') {
  const value = fold(input.nickname + input.text)
  const compact = value.replace(/[\p{P}\p{S}]/gu, '')
  const privateData = /1[3-9]\d{9}|\d{17}[\dx]|\d{15,}|身份证号|家庭住址|开盒|人肉搜索/.test(compact)
    || /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(value)
  const abuse = /杀了[你他她]|弄死[你他她]|去死吧|上门[去来]?[砍杀]|一起[去来]?(网暴|骚扰|围攻|冲他|骂)|去[他她]家堵|屠杀|灭族|种族清洗|[族人]都该死|kill(?:you|him|her)|doxx/.test(compact)
  if (privateData || abuse) throw new PublicError(422, '请去掉个人信息、现实威胁或骚扰内容')
  const review = /https?:|www\.|@|电话|地址|联系我|加群|微信|举报他|仇恨|恐吓|歧视|暴力|杀|种族|集体抵制|\d{7,}/.test(value)
  return mode === 'pre' || review ? 'pending' : 'public'
}
