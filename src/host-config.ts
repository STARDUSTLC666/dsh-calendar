/**
 * Harness 0.1.7 起，可编辑字段住在 profile 里，插件拿到的是「活引用」。
 *
 * 这一层只解决两件事：
 *   1. 用宿主的 schemastery 声明 entry 的 Config —— 字段标 `.volatile()`，
 *      设置面板改完立刻生效、不必重启；三个凭据标 `role('secret')`，
 *      于是它们永远不会经设置接口回到浏览器（只回「有没有」）。
 *   2. `liveConfig` 把活引用摊平成普通值：老宿主（0.1.6 及更早）直接给字面量，
 *      新宿主给 `{ get() }`，同一份业务代码两边都能读。
 *
 * @module dsh-calendar/host-config
 */
import z from '@deepseek-ai/schemastery'
import { CALENDAR_TOOL_NAMES, type CalendarConfig } from './config.js'

const calendarCollectionsSchema = z.array(z.object({id:z.string().required(),name:z.string(),url:z.string().required(),readOnly:z.boolean()})).min(1).max(20)
// The array factory supplies [] by default. An omitted optional collection
// list must keep the existing caldavUrl connection instead of selecting it.
calendarCollectionsSchema.meta.default = undefined

/**
 * entry 的 Config 形状。字段与 `CalendarSettingsSchema` 一一对应，但这里不给默认值：
 * 「没填」必须保持 undefined，否则表单默认值会盖掉 cordis.patch.yml 与 provider 预设。
 */
export const Config: z = z.object({
  // Registration controls are non-volatile: changing them reloads the plugin,
  // so a disabled tool leaves the host schema as well as its execute path.
  tools: z.union([z.boolean(), z.dict(z.boolean(), z.union(CALENDAR_TOOL_NAMES.map(name => z.const(name))))]),
  perUser: z.boolean(),
  allowOwnerFallback: z.boolean(),
  connectionsDir: z.string(),
  readOnly: z.boolean().volatile(),
  calendars: calendarCollectionsSchema.volatile(),
  writeCalendar: z.string().volatile(),
  connectionDisabled: z.boolean().volatile(),
  provider: z.string().volatile(),
  caldavUrl: z.string().volatile(),
  username: z.string().volatile(),
  password: z.string().role('secret').volatile(),
  // Only the operator can supply a local path. Keep it out of the host's live form.
  passwordFile: z.string().role('secret'),
  host: z.string().volatile(),
  user: z.string().volatile(),
  calendar: z.string().volatile(),
  calendarId: z.string().volatile(),
  authMethod: z.string().volatile(),
  clientId: z.string().volatile(),
  clientSecret: z.string().role('secret').volatile(),
  refreshToken: z.string().role('secret').volatile(),
  tokenUrl: z.string().volatile(),
  proxyUrl: z.string().volatile(),
  /** 老 settings.yaml 的 dsh-calendar 段是否已搬进 profile（只写一次）。 */
  legacySettingsImported: z.boolean().volatile(),
})

/** 活引用视图；同时接受老宿主与直接调用方给的普通值。 */
export function liveConfig(config: object): CalendarConfig {
  return new Proxy(config, {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target as object, key, receiver)
      return value !== null && typeof value === 'object' && typeof (value as { get?: unknown }).get === 'function'
        ? (value as { get(): unknown }).get()
        : value
    },
  }) as CalendarConfig
}
