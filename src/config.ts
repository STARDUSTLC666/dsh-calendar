/**
 * 日历插件配置解析：provider 预设 + 手填 URL，全部在调用时惰性解析。
 * 配置缺失绝不阻止插件加载，只在工具 execute 时抛出带中文指引的错误。
 *
 * @module dsh-calendar/config
 */
import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs'

/** 支持的 provider 预设。 */
export type CalendarProvider = 'google' | 'icloud' | 'nextcloud' | 'custom'
export type CalendarAuthMethod = 'basic' | 'oauth'

/** 长期 OAuth 凭据；短期 access token 只保留在运行时内存中。 */
export interface CalendarOAuthCredentials {
  tokenUrl: string
  clientId: string
  clientSecret: string
  refreshToken: string
}

/** Model tool names accepted by the registration switch. */
export const CALENDAR_TOOL_NAMES = ['calendar_list', 'calendar_create', 'calendar_update', 'calendar_delete', 'calendar_search', 'calendar_health', 'calendar_find_time'] as const
export type CalendarToolName = typeof CALENDAR_TOOL_NAMES[number]

/** 插件配置：可在 profile 的 cordis.patch.yml 覆盖 calendar 行的整个 config。 */
export interface CalendarConfig {
  /** false: panel-only; otherwise unspecified tools stay enabled. Changes require plugin reload. */
  tools?: boolean | Partial<Record<CalendarToolName, boolean>>
  /** Optional collections sharing this connection's credentials; at most 20. */
  calendars?: Array<{ id: string; name?: string; url: string; readOnly?: boolean }>
  /** Explicit destination id for create/import when multiple collections are configured. */
  writeCalendar?: string
  /** Server-controlled policy; applies to tools, panel writes and ICS import. */
  readOnly?: boolean
  /** Enable private per-person connection files, using verified request/session identity. */
  perUser?: boolean
  /** Opt-in legacy owner access in per-user mode; default is to require a person. */
  allowOwnerFallback?: boolean
  connectionsDir?: string
  connectionDisabled?: boolean
  /** provider 预设；默认 custom。 */
  provider?: CalendarProvider
  /** 完整日历集合 URL；custom / icloud 必填，google / nextcloud 可由此手填覆盖预设。 */
  caldavUrl?: string
  /** Basic 认证账号；OAuth 不要求此字段。 */
  username?: string
  /** Basic 密码；支持 DSH_CALENDAR_PASSWORD。iCloud 请用应用专用密码；Google 不支持 Basic。 */
  password?: string
  /** File holding the Basic password, read on the server when a connection is built. Used when `password` is empty. */
  passwordFile?: string
  /** google 默认 oauth，其他 provider 默认 basic；Google 不允许 basic。 */
  authMethod?: CalendarAuthMethod
  /** OAuth 客户端 ID；也可用 DSH_CALENDAR_CLIENT_ID。 */
  clientId?: string
  /** OAuth 客户端密钥；推荐用 DSH_CALENDAR_CLIENT_SECRET。 */
  clientSecret?: string
  /** OAuth 离线授权的刷新令牌；推荐用 DSH_CALENDAR_REFRESH_TOKEN。 */
  refreshToken?: string
  /** OAuth 令牌端点；Google 自动使用官方端点，其他 provider 的 OAuth 必填。 */
  tokenUrl?: string
  /** google：日历 ID（通常是你的邮箱地址）。 */
  calendarId?: string
  /** nextcloud：主机，如 https://cloud.example.com。 */
  host?: string
  /** nextcloud：用户名。 */
  user?: string
  /** nextcloud：日历名。 */
  calendar?: string
  /**
   * HTTP 代理地址，如 http://127.0.0.1:7890。
   * 当前网络无法直连时可填本地代理客户端的端口；可直连时留空即可。
   * 插件只把本插件的请求路由到该代理，不影响其他插件。
   */
  proxyUrl?: string
}

/** 解析完成、可直接建客户端的配置。 */
export interface ResolvedConfig {
  provider: CalendarProvider
  caldavUrl: string
  username: string
  password: string
  oauth?: CalendarOAuthCredentials
  proxyUrl: string
}

/** 预设端点常量。 */
export const GOOGLE_CALDAV_PREFIX = 'https://apidata.googleusercontent.com/caldav/v2/'
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const ICLOUD_CALDAV_URL = 'https://caldav.icloud.com'
export const NEXTCLOUD_PATH = '/remote.php/dav/calendars/'

/** 配置错误：带中文指引，模型和用户都能读。 */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

export const CONNECTION_DISABLED_MESSAGE = '日历已断开连接，请在日历设置中重新连接。 / Calendar disconnected. Reconnect in Calendar settings.'

export const CALENDAR_PROVIDERS: readonly CalendarProvider[] = ['google', 'icloud', 'nextcloud', 'custom']

function nonEmpty(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

function normalizeProvider(value: unknown): CalendarProvider {
  if (value === undefined || value === null || value === '') return 'custom'
  if (typeof value === 'string' && (CALENDAR_PROVIDERS as readonly string[]).includes(value)) {
    return value as CalendarProvider
  }
  throw new ConfigError(
    'dsh-calendar 的 provider 取值不合法：只支持 google / icloud / nextcloud / custom。' +
    '请在 profile 的 cordis.patch.yml 覆盖 calendar 行的 provider 并重启。',
  )
}

/**
 * 解析配置为可用的 caldavUrl + 凭证。配置缺失抛出 ConfigError（中文指引）。
 * @param config - 插件 config（可能 undefined）。
 * @param env - 环境变量来源（测试可注入）。
 */
export function resolveConfig(config: CalendarConfig | undefined, env: NodeJS.ProcessEnv = process.env): ResolvedConfig {
  if (config?.connectionDisabled === true) throw new ConfigError(CONNECTION_DISABLED_MESSAGE)
  const provider = normalizeProvider(config?.provider)
  const credentials = resolveCredentials(config, env)
  const caldavUrl = buildCaldavUrl(config ?? {}, provider)
  if (credentials.oauth !== undefined) validateOAuthUrl(caldavUrl, 'caldavUrl')
  return { provider, caldavUrl, ...credentials, proxyUrl: nonEmpty(config?.proxyUrl) ?? '' }
}

/** Google 必须使用 OAuth；其他 provider 不会被环境中的 Google 凭据切换认证方式。 */
export function resolveAuthMethod(config: CalendarConfig | undefined): CalendarAuthMethod {
  const provider = normalizeProvider(config?.provider)
  const method = config?.authMethod ?? (provider === 'google' ? 'oauth' : 'basic')
  if (method !== 'basic' && method !== 'oauth') {
    throw new ConfigError('dsh-calendar 的 authMethod 只支持 basic / oauth。')
  }
  if (provider === 'google' && method !== 'oauth') {
    throw new ConfigError('Google CalDAV 仅支持 OAuth 2.0，不接受 Basic 或应用专用密码；请配置 clientId、clientSecret、refreshToken。')
  }
  return method
}

/** OAuth 凭据与 Bearer token 仅允许发往无 URL 内嵌凭据的 HTTPS 端点。 */
export function validateOAuthUrl(value: string, field: string): void {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && url.username === '' && url.password === '' && url.search === '' && url.hash === '') return
  } catch {
    // 不回显 URL，避免错误配置把凭据带入日志。
  }
  throw new ConfigError('dsh-calendar 的 OAuth ' + field + ' 必须是有效的 HTTPS 地址，且不能包含账号、密码、查询参数或片段。')
}

const maxPasswordFileBytes = 4096

function passwordFromFile(file: string | undefined): string | undefined {
  const path = nonEmpty(file)
  if (path === undefined) return undefined
  try {
    // Inspect and read the same open file, including when a secret mount rotates a symlink.
    const fd = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0))
    try {
      const stat = fstatSync(fd)
      if (!stat.isFile() || stat.size > maxPasswordFileBytes) return undefined
      const bytes = Buffer.alloc(maxPasswordFileBytes + 1)
      let length = 0
      while (length < bytes.length) {
        const count = readSync(fd, bytes, length, bytes.length - length, null)
        if (count === 0) break
        length += count
      }
      if (length > maxPasswordFileBytes) return undefined
      const password = bytes.toString('utf8', 0, length).replace(/[\r\n]+$/, '')
      return password.trim() ? password : undefined
    } finally {
      closeSync(fd)
    }
  } catch { return undefined }
}

export function resolveBasicPassword(config: CalendarConfig | undefined, env: NodeJS.ProcessEnv): string | undefined {
  return nonEmpty(config?.password) ?? passwordFromFile(config?.passwordFile) ?? nonEmpty(env.DSH_CALENDAR_PASSWORD)
}

/** 独立解析认证，供离线健康检查复用；不会发起网络请求或回显凭据。 */
export function resolveCredentials(
  config: CalendarConfig | undefined,
  env: NodeJS.ProcessEnv = process.env,
): Pick<ResolvedConfig, 'username' | 'password' | 'oauth'> {
  if (resolveAuthMethod(config) === 'oauth') {
    const clientId = nonEmpty(config?.clientId) ?? nonEmpty(env.DSH_CALENDAR_CLIENT_ID)
    const clientSecret = nonEmpty(config?.clientSecret) ?? nonEmpty(env.DSH_CALENDAR_CLIENT_SECRET)
    const refreshToken = nonEmpty(config?.refreshToken) ?? nonEmpty(env.DSH_CALENDAR_REFRESH_TOKEN)
    const tokenUrl = nonEmpty(config?.tokenUrl) ?? nonEmpty(env.DSH_CALENDAR_TOKEN_URL)
      ?? (config?.provider === 'google' ? GOOGLE_TOKEN_URL : undefined)
    const missing = [
      [clientId, 'clientId / DSH_CALENDAR_CLIENT_ID'],
      [clientSecret, 'clientSecret / DSH_CALENDAR_CLIENT_SECRET'],
      [refreshToken, 'refreshToken / DSH_CALENDAR_REFRESH_TOKEN'],
      [tokenUrl, 'tokenUrl / DSH_CALENDAR_TOKEN_URL'],
    ].filter(([value]) => value === undefined).map(([, field]) => field)
    if (clientId === undefined || clientSecret === undefined || refreshToken === undefined || tokenUrl === undefined) {
      throw new ConfigError('dsh-calendar 的 OAuth 凭据不完整：请配置 ' + missing.join('、') +
        '，然后重启。Google CalDAV 仅支持 OAuth 2.0，应用专用密码无法替代刷新令牌。')
    }
    validateOAuthUrl(tokenUrl, 'tokenUrl')
    return { username: nonEmpty(config?.username) ?? '', password: '', oauth: { tokenUrl, clientId, clientSecret, refreshToken } }
  }
  const username = nonEmpty(config?.username)
  const password = resolveBasicPassword(config, env)

  if (username === undefined) {
    throw new ConfigError(
      '日历账号未填写：请在日历的“连接设置”中填写“账号”（iCloud 使用 Apple ID 邮箱），然后重新测试连接。',
    )
  }
  if (password === undefined) {
    throw new ConfigError(
      '日历密码未填写：请在“连接设置”中填写“密码 / 应用专用密码”，然后重新测试连接。iCloud 需要应用专用密码。',
    )
  }

  return { username, password }
}

/** 依据 provider 预设或手填字段拼出日历集合 URL。 */
export function buildCaldavUrl(config: CalendarConfig, provider: CalendarProvider): string {
  const explicit = nonEmpty(config.caldavUrl)
  if (explicit !== undefined) return explicit

  if (provider === 'google') {
    const calendarId = nonEmpty(config.calendarId)
    if (calendarId === undefined) {
      throw new ConfigError(
        'dsh-calendar 的 provider=google 需要 calendarId（日历 ID，通常是你的邮箱地址）：' +
        '请在 profile 的 cordis.patch.yml 覆盖 calendar 行的 calendarId 并重启。',
      )
    }
    return GOOGLE_CALDAV_PREFIX + encodeURIComponent(calendarId) + '/events'
  }

  if (provider === 'nextcloud') {
    const host = nonEmpty(config.host)
    const user = nonEmpty(config.user)
    const calendar = nonEmpty(config.calendar)
    if (host === undefined || user === undefined || calendar === undefined) {
      throw new ConfigError(
        'dsh-calendar 的 provider=nextcloud 需要 host、user、calendar 三个字段：' +
        '请在 profile 的 cordis.patch.yml 覆盖 calendar 行并重启。',
      )
    }
    return trimTrailingSlash(host) + NEXTCLOUD_PATH + encodeURIComponent(user) + '/' + encodeURIComponent(calendar) + '/'
  }

  if (provider === 'icloud') {
    throw new ConfigError(
      'dsh-calendar 的 provider=icloud 需要日历集合 URL（caldavUrl）。请在日历的“连接设置”里点“发现日历”，选择日历后保存。',
    )
  }

  throw new ConfigError(
    'dsh-calendar 未配置 caldavUrl：provider=custom 时需提供完整日历集合 URL，' +
    '请在 profile 的 cordis.patch.yml 覆盖 calendar 行的 caldavUrl 并重启。',
  )
}
