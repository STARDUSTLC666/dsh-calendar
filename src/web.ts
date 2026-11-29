/**
 * dsh-calendar 的网页端后端：给设置页里的日历面板提供数据与写操作。
 *
 * 与 dsh-email 的设置路由同一套安全模型，理由也一样：这个路由能读用户的
 * 全部日程、还能替用户改/删日程，而宿主 webserver 有可能绑定在 0.0.0.0。
 * 旧 loopback 兼容路由的四道门缺一不可（新的 /api 路由由宿主认证管线承载）——
 *   1. remoteAddress 必须是回环地址（局域网不可达）；
 *   2. Host 头必须是 localhost 名（挡 DNS rebinding：恶意域名解析到 127.0.0.1）；
 *   3. 写操作要求 application/json（跨源页面无法用简单请求绕过预检）+
 *      Origin/Sec-Fetch-Site 校验（挡 Origin: null 的沙箱 iframe）；
 *   4. 响应里永不回显凭证（服务对象只在闭包里，事件对象本来也不含密码）。
 *
 * 面板要的是「事件列表 + 增删改」，所以这一层不做自己的状态：每次请求都问
 * CalDAV 服务器要，服务器就是唯一真相。缓存的只有 service 实例（token 复用）。
 */
import { buildCaldavUrl, ConfigError, CONNECTION_DISABLED_MESSAGE, resolveBasicPassword, resolveConfig, type CalendarConfig } from './config.js'
import { CalendarSettingsSchema, SETTINGS_NAMESPACE, draftToConfig, validateSettingsValue, type CalendarSettingsValue } from './settings.js'
import { createConnectionService, connectionCollections } from './connections.js'
import { discoverICloud } from './icloud.js'
import { asRecord, assertIsoTime, assertTimeRange, isoNoMillis, optionalString, sortEvents } from './tools.js'
import type { CalendarEvent } from './ical.js'
import type { AvailabilityInput, AvailabilityResult } from './availability.js'
import { DRAFT_BODY_LIMIT, type DraftModel } from './quick-draft.js'

/** 面板与浏览器说话的同源路由。 */
export const SETTINGS_ROUTE = '/_dsh/dsh-calendar/settings'
export const DRAFT_ROUTE = '/_dsh/dsh-calendar/draft'

/** 回环主机名白名单；带端口会被拆掉，IPv6 字面量保留方括号。 */
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

/** Host 头裁决：undefined = 放行，否则给出拒绝原因。 */
export function hostVerdict(host: unknown): string | undefined {
  if (typeof host !== 'string' || host.trim() === '') return undefined
  const text = host.trim().toLowerCase()
  const name = text.startsWith('[') ? text.slice(0, text.indexOf(']') + 1) : text.split(':')[0]!
  return LOCAL_HOSTNAMES.has(name) ? undefined : `host "${host}" is not a localhost name`
}

/** 写操作裁决：undefined = 放行，否则给出状态码与原因。 */
export function postVerdict(headers: Record<string, unknown>): { status: number; message: string } | undefined {
  const contentType = String(headers['content-type'] ?? '')
  if (!contentType.toLowerCase().includes('application/json')) {
    return { status: 415, message: 'dsh-calendar settings route accepts application/json only' }
  }
  const origin = headers.origin
  if (typeof origin === 'string' && origin.trim() !== '') {
    let url: URL | undefined
    try {
      url = new URL(origin)
    } catch {
      url = undefined
    }
    if (url === undefined || !['http:', 'https:'].includes(url.protocol)
      || !LOCAL_HOSTNAMES.has(url.hostname.toLowerCase())) {
      return { status: 403, message: `origin "${origin}" is not allowed to write dsh-calendar events` }
    }
  }
  const site = headers['sec-fetch-site']
  if (typeof site === 'string' && site !== '' && site !== 'same-origin' && site !== 'none') {
    return { status: 403, message: `a ${site} request may not write dsh-calendar events` }
  }
  return undefined
}

/** 面板需要的服务面；测试里可以塞假的进来。 */
export interface CalendarServiceLike {
  availability?(input: AvailabilityInput, signal?: AbortSignal): Promise<AvailabilityResult>
  get?(uid: string, signal?: AbortSignal): Promise<CalendarEvent>
  list(start: string, end: string, options?: unknown, signal?: AbortSignal): Promise<CalendarEvent[]>
  create(fields: unknown, signal?: AbortSignal): Promise<CalendarEvent>
  update(uid: string, changes: unknown, signal?: AbortSignal, scope?: 'series'): Promise<CalendarEvent>
  delete(uid: string, signal?: AbortSignal, scope?: 'series'): Promise<{ uid: string; href: string }>
}

/** 面板用于读写 settings 命名空间的最小面（index.ts 在 settings 服务到位后接上）。 */
export interface CalendarSettingsFace {
  /** 'settings' = 宿主命名空间；'file' = 插件自己的兜底文件。 */
  kind?: 'settings' | 'file'
  read(): Record<string, unknown>
  descriptor(): { revision?: number; user?: Record<string, unknown> } | undefined
  replace(value: Record<string, unknown>, revision: number): Promise<void>
}

export function storedConnectionConfig(face?: CalendarSettingsFace): CalendarConfig {
  const stored = face?.read()
  const config = draftToConfig(stored)
  if (face?.kind === 'file' && typeof stored?.passwordFile === 'string' && stored.passwordFile.trim()) {
    config.passwordFile = stored.passwordFile
  }
  return config
}

function assertPersonPasswordDestination(current: CalendarConfig, next: CalendarConfig): void {
  if (!current.perUser || !current.passwordFile) return
  const provider = current.provider ?? 'custom'
  if (provider === (next.provider ?? 'custom') && (current.proxyUrl ?? '') === (next.proxyUrl ?? '')) {
    if (current.caldavUrl === next.caldavUrl && current.host === next.host) return
    try {
      const before = new URL(buildCaldavUrl(current, provider))
      const after = new URL(buildCaldavUrl(next, provider))
      if (['http:', 'https:'].includes(before.protocol) && before.origin === after.origin) return
    } catch { /* An incomplete endpoint cannot authorize a new destination. */ }
  }
  throw new ConfigError('此密码文件的服务商、服务器和代理须由管理员配置。 / Contact the administrator to change the provider, server or proxy for this password file.')
}

/**
 * 由一个「宿主 settings provider + 可选 scope」拼出面板要的读写面。
 *
 * 注册**不在这里**：宿主的 register 内部会 `ctx.effect(...)`，必须发生在插件加载的同步阶段；
 * 在请求处理里调用它会失败（此前就这样：看着「接上了」，真写的时候报 namespace is not registered）。
 */
export function settingsFaceOf(provider: any, scope: any, ns: string = SETTINGS_NAMESPACE): CalendarSettingsFace {
  const findRow = (): any => (typeof provider.describe === 'function' ? provider.describe() ?? [] : [])
    .find((row: any) => row !== undefined && row !== null && row.ns === ns)
  return {
    kind: 'settings',
    read: (): Record<string, unknown> => {
      if (scope !== undefined && scope !== null && typeof scope.get === 'function') {
        const value = scope.get()
        if (value !== undefined && value !== null) return value as Record<string, unknown>
      }
      const row = findRow()
      const value = row === undefined ? undefined : (row.value ?? row.user)
      return (value ?? {}) as Record<string, unknown>
    },
    descriptor: () => findRow(),
    replace: async (value: Record<string, unknown>, revision: number): Promise<void> => {
      await provider.replace(ns, value, revision)
    },
  }
}

/** 面板要读写的连接字段。空串 = 保持不变，null = 明确清除。 */
export const CONNECTION_KEYS = ['provider', 'caldavUrl', 'username', 'password', 'host', 'user', 'calendar', 'calendarId', 'authMethod', 'clientId', 'clientSecret', 'refreshToken', 'tokenUrl', 'proxyUrl'] as const

/**
 * Harness 0.1.7 宿主的读写面：真相就是本 entry 的配置，不再有独立命名空间文档。
 *
 * 三处与 {@link settingsFaceOf} 不同，都是被新接口逼出来的：
 *   - read 直接投影活配置（profile 里那一份），不必问 describe()；
 *   - 写用 `mutate` 的逐字段 set/unset：面板的「清空」要真的清掉，而 `replace`
 *     会把整段 live 字段重置成「下层继承值 + 本次提交」，顺手抹掉面板不认识的
 *     字段（例如一次性搬迁标记 legacySettingsImported），下次启动就会重搬一遍，
 *     用户明确删掉的凭据又回来了；
 *   - 宿主没有 mutate 时才退回 replace，并用 preserve() 把那些字段带上。
 * @param provider 宿主 settings 服务（0.1.7 形态）。
 * @param entryId 本实例在 profile 里的 entry id（表单就以它为 ns）。
 * @param read 读当前生效的连接字段（只带真的设过的键）。
 * @param preserve replace 退路上要一并写回的其它 live 字段。
 */
export function hostFormsFaceOf(
  provider: any,
  entryId: string,
  read: () => Record<string, unknown>,
  preserve?: () => Record<string, unknown>,
): CalendarSettingsFace {
  const findRow = (): any => (typeof provider.describe === 'function' ? provider.describe() ?? [] : [])
    .find((row: any) => row !== undefined && row !== null && row.ns === entryId)
  return {
    kind: 'settings',
    read,
    descriptor: () => findRow(),
    replace: async (value: Record<string, unknown>, revision: number): Promise<void> => {
      if (typeof provider.mutate === 'function') {
        const ops = [...CONNECTION_KEYS, ...(Object.hasOwn(value, 'connectionDisabled') ? ['connectionDisabled'] : [])].map(key => Object.hasOwn(value, key)
          ? { op: 'set' as const, path: [key as string], value: value[key as string] }
          : { op: 'unset' as const, path: [key as string] })
        await provider.mutate(entryId, ops, revision)
        return
      }
      await provider.replace(entryId, { ...value, ...(preserve?.() ?? {}) }, revision)
    },
  }
}

export interface CalendarSettingsBackendOptions {
  /** 静态配置，或一个 getter（面板保存后工具应当立刻用上新配置）。 */
  config?: CalendarConfig | null | (() => CalendarConfig)
  /** 测试用：替换真实 CalDAV 客户端（收到的是当前/拟议配置）。 */
  serviceFactory?: (config: CalendarConfig) => CalendarServiceLike
  /** 测试用：替换「保存前的连接测试」。 */
  probeFactory?: (config: CalendarConfig) => Promise<{ count: number; sample: string[] }>
  env?: NodeJS.ProcessEnv
  draftModel?: () => DraftModel | undefined
  settings?: CalendarSettingsFace
  /** 宿主 ctx：用来懒接入 settings 服务（不赌子 fiber 的时序）。 */
  ctx?: any
  /** settings 值变化时回调（index.ts 用它把新配置喂给工具层）。 */
  onSettings?: (value: Record<string, unknown>) => void
  /** 注册命名空间时的 base 层（来自 cordis.patch.yml 的配置）。 */
  settingsBase?: Partial<CalendarSettingsValue>
  /** 为什么没接上宿主 settings（面板要把它显示出来，而不是一句「不可用」）。 */
  settingsReason?: string
  /**
   * 表单在 describe() 里的 ns。老宿主是本插件的命名空间（`dsh-calendar`），
   * 0.1.7 起是 entry id（默认 `calendar`）—— 懒接入这条退路要靠它才认得出自己那一行。
   */
  settingsNs?: string
}

/** 把「已存值 + 草稿」合并成要落盘的一版：草稿里缺席的键保留原值。 */
export function mergeConnection(stored: Record<string, unknown>, draft: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of CONNECTION_KEYS) {
    const value = stored[key]
    if (typeof value === 'string' && value !== '') out[key] = value
  }
  for (const key of CONNECTION_KEYS) {
    if (!(key in draft)) continue
    const value = draft[key]
    if (value === null) { delete out[key]; continue }
    if (typeof value !== 'string') continue
    if (value === '') continue
    out[key] = value
  }
  return out
}

/**
 * 浏览器端后端：把面板的四个动作翻译成 CalDAV 调用。
 *
 * 配置缺失不抛错：面板需要它来渲染「还没配置」的引导态，所以 status 动作
 * 会回一个 configured:false，而不是让页面拿到 500。
 */
export class CalendarSettingsBackend {
  private cachedKey: string | undefined
  private cachedService: CalendarServiceLike | undefined
  private settings: CalendarSettingsFace | undefined

  constructor(private readonly options: CalendarSettingsBackendOptions = {}) {
    this.settings = options.settings
  }

  /** settings 服务到位后接上（传 undefined 摘掉）—— 面板据此从只读变成可保存。 */
  attachSettings(face: CalendarSettingsFace | undefined): void {
    this.settings = face
  }

  /**
   * 兜底接入：注册由 index.ts 在插件加载时同步完成（那里能拿到活动作用域）。
   * 这里只在「还没接上」时搭一次既有注册的车 —— 例如插件被重复 apply 时第二个实例，
   * 它没资格注册，但可以照常读写（值从 describe() 描述符来，写走 provider.replace）。
   */
  private ensureSettings(): void {
    if (this.settings !== undefined) return
    const ctx = this.options.ctx
    if (ctx === undefined || ctx === null) return
    let provider: any
    try { provider = typeof ctx.get === 'function' ? ctx.get('settings') : undefined } catch (error) { provider = undefined }
    if (provider === undefined || provider === null) {
      try { provider = ctx.settings } catch (error) { provider = undefined }
    }
    if (provider === undefined || provider === null || typeof provider.replace !== 'function') return
    // 只有描述符里真的出现了我们这一行，才说明接得上 —— 否则写也是白写。
    const ns = this.options.settingsNs ?? SETTINGS_NAMESPACE
    const known = (typeof provider.describe === 'function' ? provider.describe() ?? [] : []).some((row: any) => row !== undefined && row !== null && row.ns === ns)
    if (known !== true) return
    this.attachSettings(settingsFaceOf(provider, undefined, ns))
  }


  /**
   * 当前生效配置：patch 行配置（或 getter 现取的那份）+ 面板写进 settings 的字段。
   *
   * 面板自己也要合并一遍，而不是只依赖传入的 getter —— 否则「面板显示的连接」
   * 与「工具实际用的连接」就成了两份来源，保存成功却看到未配置的怪象。
   */
  private configOf(): CalendarConfig {
    this.ensureSettings()
    const source = this.options.config
    const base = (typeof source === 'function' ? source() : source) ?? {}
    return { ...base, ...storedConnectionConfig(this.settings) }
  }

  /** Internal getter shared with the authenticated import carrier. Never sent to the browser. */
  currentConfig(): CalendarConfig { return this.configOf() }

  /** 惰性解析配置；凭据/端点变化即重建（闭包内比较，不落盘不记日志）。 */
  private service(): CalendarServiceLike {
    const current = this.configOf()
    if (current.connectionDisabled === true) throw new ConfigError(CONNECTION_DISABLED_MESSAGE)
    if (this.options.serviceFactory !== undefined) return this.options.serviceFactory(current)
    const env = current.perUser ? {} : this.options.env ?? process.env
    const rows = connectionCollections(current)
    const resolved = (rows.length ? rows.map(row => row.url) : [current.caldavUrl]).map(caldavUrl => resolveConfig({ ...current, ...(caldavUrl ? { caldavUrl } : {}) }, env))
    const key = JSON.stringify({ current, resolved })
    if (this.cachedService === undefined || this.cachedKey !== key) {
      this.cachedService = createConnectionService(current, env) as unknown as CalendarServiceLike
      this.cachedKey = key
    }
    return this.cachedService
  }

  /**
   * 连接摘要：面板要的每一个非敏感字段都在这里，密钥只回「有没有」。
   * 未配置时 configured:false + reason（resolveConfig 的中文指引），面板据此渲染引导态。
   */
  connection(): Record<string, unknown> {
    const stored = ((this.settings?.read?.() ?? {}) as Record<string, unknown>)
    const effective = this.configOf()
    const descriptor = this.settings?.descriptor?.()
    let configured = false
    let reason: string | undefined
    let collections: ReturnType<typeof connectionCollections> = []
    try {
      const rows = connectionCollections(effective)
      collections = rows
      for (const caldavUrl of rows.length ? rows.map(row => row.url) : [effective.caldavUrl]) {
        resolveConfig({ ...effective, ...(caldavUrl ? { caldavUrl } : {}) }, effective.perUser ? {} : this.options.env ?? process.env)
      }
      configured = true
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error)
    }
    const text = (key: string): string => {
      const value = stored[key]
      if (typeof value === 'string' && value !== '') return value
      const resolved = (effective as Record<string, unknown>)[key]
      return typeof resolved === 'string' ? resolved : ''
    }
    const env = effective.perUser ? {} : this.options.env ?? process.env
    const hasCredential = (key: string, envKey: string): boolean =>
      text(key).trim() !== '' || (typeof env[envKey] === 'string' && env[envKey]!.trim() !== '')
    return {
      configured,
      disconnected: effective.connectionDisabled === true,
      ...(reason !== undefined ? { reason } : {}),
      readOnly: effective.readOnly === true,
      calendars: collections.map(row => ({ id: row.id, name: row.name ?? row.id, readOnly: !!effective.readOnly || !!row.readOnly })),
      settingsAvailable: this.settings !== undefined,
      ...(this.settings?.kind !== undefined ? { settingsKind: this.settings.kind } : {}),
      ...(this.options.settingsReason !== undefined ? { settingsReason: this.options.settingsReason } : {}),
      revision: descriptor?.revision ?? 0,
      provider: text('provider'),
      caldavUrl: text('caldavUrl'),
      username: text('username'),
      host: text('host'),
      user: text('user'),
      calendar: text('calendar'),
      calendarId: text('calendarId'),
      authMethod: text('authMethod'),
      clientId: text('clientId'),
      tokenUrl: text('tokenUrl'),
      proxyUrl: text('proxyUrl'),
      hasPassword: resolveBasicPassword(effective, env) !== undefined,
      hasClientSecret: hasCredential('clientSecret', 'DSH_CALENDAR_CLIENT_SECRET'),
      hasRefreshToken: hasCredential('refreshToken', 'DSH_CALENDAR_REFRESH_TOKEN'),
    }
  }

  /** 兼容旧动作名：status 就是连接摘要。 */
  status(): Record<string, unknown> {
    return this.connection()
  }

/**
 * 草稿 → 拟议配置：先与已存值合并（草稿缺席的键保留原值），再叠加到当前生效配置之上。
 * 连接测试和保存都走这条路，所以「测试通过」与「保存后能用」看到的是同一份配置。
 */
  private proposed(draft: Record<string, unknown>): { stored: Record<string, unknown>; config: CalendarConfig } {
    const storedValue = ((this.settings?.read?.() ?? {}) as Record<string, unknown>)
    // Policy/collection metadata is server-owned and never comes from form input.
    const policy = Object.fromEntries(['readOnly', 'calendars', 'writeCalendar', 'passwordFile'].filter(key => Object.hasOwn(storedValue, key)).map(key => [key, storedValue[key]]))
    const current = this.configOf()
    const stored = {
      ...policy,
      ...mergeConnection(storedValue, draft),
      ...(current.connectionDisabled !== undefined ? { connectionDisabled: false } : {}),
    }
    const config = { ...current, ...draftToConfig(stored as Partial<CalendarSettingsValue>) }
    // null is an explicit credential removal. configOf() may still expose the
    // previous live/profile value until replace() commits, so do not let the
    // pre-save probe silently reuse a secret the user is clearing.
    for (const key of CONNECTION_KEYS) if (draft[key] === null) delete (config as Record<string, unknown>)[key]
    assertPersonPasswordDestination(current, config)
    return { stored, config }
  }

  /** 真连一次：拿拟议配置列一下未来 30 天，能列出来就算通。 */
  private async probe(config: CalendarConfig): Promise<{ count: number; sample: string[] }> {
    if (this.options.probeFactory !== undefined) return await this.options.probeFactory(config)
    const service = this.options.serviceFactory !== undefined
      ? this.options.serviceFactory(config)
      : (createConnectionService(config, config.perUser ? {} : this.options.env ?? process.env) as unknown as CalendarServiceLike)
    const now = new Date()
    const events = await service.list(isoNoMillis(now.toISOString()), isoNoMillis(new Date(now.getTime() + 30 * 86400000).toISOString()), { expand: false, maxOccurrences: 5 })
    return { count: events.length, sample: events.slice(0, 3).map((event) => event.summary) }
  }

  private responseJson(res: any, status: number, payload: unknown): void {
    const text = JSON.stringify(payload)
    if (typeof res.writeHead === 'function') {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
    }
    if (typeof res.end === 'function') res.end(text)
  }

  /** 路由入口。GET = 读状态，POST = 动作（list/create/update/delete）。 */
  async handle(req: any, res: any, draft = false): Promise<void> {
    // 每次请求前试一次：settings 服务晚到、或上一个实例刚卸载，都能在这一刻补上。
    this.ensureSettings()
    const remote = String(req.socket?.remoteAddress ?? '')
    if (remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1') {
      this.responseJson(res, 403, { ok: false, error: { code: 'forbidden', message: 'dsh-calendar settings route is localhost-only' } })
      return
    }
    const headers = (req.headers ?? {}) as Record<string, unknown>
    const host = hostVerdict(headers.host)
    if (host !== undefined) {
      this.responseJson(res, 403, { ok: false, error: { code: 'forbidden', message: host } })
      return
    }
    if (req.method !== 'POST') {
      this.responseJson(res, draft ? 405 : 200, draft ? { ok: false } : { ok: true, value: this.status() })
      return
    }
    const post = postVerdict(headers)
    if (post !== undefined) {
      this.responseJson(res, post.status, {
        ok: false,
        error: { code: post.status === 415 ? 'unsupported-media-type' : 'forbidden', message: post.message },
      })
      return
    }
    const requestController = new AbortController()
    const disconnect = () => { if (!res.writableEnded) requestController.abort(new Error('空闲查询已取消')) }
    res.once?.('close', disconnect)
    try {
      const body = asRecord(await readJsonBody(req, draft ? DRAFT_BODY_LIMIT : undefined))
      const value = draft ? await this.dispatchDraft(body, requestController.signal)
        : await this.dispatch(body, requestController.signal)
      this.responseJson(res, 200, { ok: true, value })
    } catch (error) {
      if (res.destroyed) return
      const message = error instanceof Error ? error.message : String(error)
      this.responseJson(res, 400, { ok: false, error: { code: 'rejected', message } })
    } finally { res.off?.('close', disconnect) }
  }

  /** Internal authenticated carrier entry; authentication is enforced by transport.ts. */
  async fetchAuthenticated(request: Request, draft = false): Promise<Response> {
    const json = (status: number, value: unknown) => Response.json(value,{status,headers:{'cache-control':'no-store'}})
    if (request.method === 'GET' && !draft) return json(200,{ok:true,value:this.status()})
    if (request.method !== 'POST') return json(405,{ok:false,message:'Use POST'})
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415,{ok:false,message:'JSON required'})
    const origin = request.headers.get('origin'), site = request.headers.get('sec-fetch-site'), desktop = origin === 'dsh-app://app'
    if (site && !['same-origin','none'].includes(site) && !desktop) return json(403,{ok:false,message:'Cross-site request refused'})
    if (origin && !desktop) {
      try { const parsed = new URL(origin); if (!['http:','https:'].includes(parsed.protocol) || parsed.host !== (request.headers.get('host') || new URL(request.url).host)) return json(403,{ok:false,message:'Cross-origin request refused'}) }
      catch { return json(403,{ok:false,message:'Invalid origin'}) }
    }
    const reader = request.body?.getReader()
    if (!reader) return json(400,{ok:false,message:'Request body required'})
    let size=0; const chunks: Uint8Array[]=[]
    try {
      try { for (;;) { const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>(draft?DRAFT_BODY_LIMIT:256*1024)){await reader.cancel();return json(413,{ok:false,message:'Request too large'})}chunks.push(value) } }
      finally { reader.releaseLock() }
      const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (!parsed || typeof parsed!=='object' || Array.isArray(parsed)) throw new Error('Request must be an object')
      const signal=AbortSignal.any([request.signal,AbortSignal.timeout(120000)])
      const value=draft?await this.dispatchDraft(parsed,signal):await this.dispatch(parsed,signal)
      return json(200,{ok:true,value})
    } catch(error) { return json(400,{ok:false,error:{code:'rejected',message:error instanceof Error?error.message:'Calendar request failed'}}) }
  }

  private async dispatchDraft(body: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
    const model = this.options.draftModel?.()
    if (body.action === 'models') return { models: model ? await model.routes(signal) : [] }
    if (body.action !== 'suggest' || !model) throw new Error('请在 DSH 中配置日程解析模型。')
    return model.suggest(body, signal)
  }

  /** 动作分发。每个动作自己校验参数，错误信息面向用户（中文，面板直接显示）。 */
  private async dispatch(body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    const action = typeof body.action === 'string' ? body.action : ''
    if (['create', 'update', 'delete'].includes(action) && this.configOf().readOnly) throw new Error('日历连接为只读 / Calendar connection is read-only')
    if (action === 'status' || action === 'connection') return this.connection()
    if (action === 'disconnectConnection') {
      const face = this.settings
      if (!face) throw new Error('当前连接设置不可写 / Connection settings are read-only')
      const revision = face.descriptor()?.revision ?? 0
      if (body.expectedRevision !== undefined && body.expectedRevision !== revision) {
        throw new Error('连接设置已更新，请刷新后重试。 / Connection settings changed. Refresh and try again.')
      }
      const stored = { ...face.read(), connectionDisabled: true }
      await face.replace(stored, revision)
      this.cachedService = undefined
      this.cachedKey = undefined
      try { this.options.onSettings?.(stored) } catch { /* Settings are already saved. */ }
      return { disconnected: true, connection: this.connection() }
    }
    if (action === 'discoverICloud') {
      const draft = connectionDraft(body)
      const current = this.configOf()
      const { config } = this.proposed(draft)
      if (config.provider !== 'icloud') throw new Error('请先选择 iCloud 服务商。')
      const sameAccount = current.provider === 'icloud'
        && config.username?.trim().toLowerCase() === current.username?.trim().toLowerCase()
      const password = typeof draft.password === 'string' && draft.password.trim()
        ? draft.password : sameAccount ? current.password : undefined
      const env = sameAccount && !config.perUser ? this.options.env ?? process.env : {}
      const passwordFile = sameAccount ? current.passwordFile : undefined
      return { calendars: await discoverICloud({ ...config, password, passwordFile }, env, signal) }
    }
    if (action === 'testConnection') {
      const { config } = this.proposed(connectionDraft(body))
      const probe = await this.probe(config)
      return { ok: true, ...probe, connection: this.connection() }
    }
    if (action === 'saveConnection') {
      const face = this.settings
      if (face === undefined) {
        throw new Error('当前宿主的 settings 服务不可用：请在 profile 的 cordis.patch.yml 里配置 dsh-calendar 后重启')
      }
      const revision = face.descriptor()?.revision ?? 0
      const { stored, config } = this.proposed(connectionDraft(body))
      // 校验的是「落盘后的形状」：只有它同时覆盖了 YAML 兜底与面板新填的字段。
      validateSettingsValue(stored as Partial<CalendarSettingsValue>)
      // 默认先测再存：一个连不上的地址不该被写进 settings 再让人去猜哪里错了。
      const probe = body.test === false ? undefined : await this.probe(config)
      await face.replace(stored, revision)
      try { this.options.onSettings?.(stored) } catch (error) { /* 同上 */ }
      return { saved: true, ...(probe !== undefined ? { probe } : {}), connection: this.connection() }
    }
    if (action === 'list') {
      const now = new Date()
      const start = optionalString(body, 'start') ?? isoNoMillis(now.toISOString())
      const end = optionalString(body, 'end') ?? isoNoMillis(new Date(now.getTime() + 7 * 86400000).toISOString())
      assertIsoTime(start, 'start')
      assertIsoTime(end, 'end')
      assertTimeRange(start, end)
      const events = sortEvents(await this.service().list(start, end, {
        expand: body.expand !== false,
        maxOccurrences: clampInt(body.maxOccurrences, 200, 1, 500),
      }))
      return { count: events.length, start, end, events }
    }
    if (action === 'availability') {
      const service = this.service()
      if (!service.availability) throw new Error('当前日历连接不支持完整的空闲查询，请更新插件')
      return service.availability(body as unknown as AvailabilityInput, signal)
    }
    if (action === 'create') {
      const fields = eventFields(body, true)
      return { event: await this.service().create(fields) }
    }
    if (action === 'event') {
      const service = this.service()
      if (!service.get) throw new Error('当前日历连接不支持读取系列原始事件')
      return { event: await service.get(requireString(body, 'uid', '缺少事件 uid')) }
    }
    if (action === 'update') {
      const uid = requireString(body, 'uid', '缺少要修改的事件 uid')
      return { event: await this.service().update(uid, eventFields(body, false), undefined, body.scope === 'series' ? 'series' : undefined) }
    }
    if (action === 'delete') {
      const uid = requireString(body, 'uid', '缺少要删除的事件 uid')
      return await this.service().delete(uid, undefined, body.scope === 'series' ? 'series' : undefined)
    }
    throw new Error('未知动作：' + (action === '' ? '(空)' : action))
  }
}

/** POST body 读取：上限 256 KiB，超限或非 JSON 直接拒绝。 */
async function readJsonBody(req: any, limit = 256 * 1024): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
    size += buf.length
    if (size > limit) throw new Error('请求体过大')
    chunks.push(buf)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text === '') return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('请求体不是合法 JSON')
  }
}

/** 从请求体里挑出连接字段：只认 CONNECTION_KEYS，字符串原样、null 表示清除。 */
function connectionDraft(body: Record<string, unknown>): Record<string, unknown> {
  const draft: Record<string, unknown> = {}
  for (const key of CONNECTION_KEYS) {
    if (!(key in body)) continue
    const value = body[key]
    if (value === null || typeof value === 'string') draft[key] = value
  }
  return draft
}

function requireString(body: Record<string, unknown>, key: string, message: string): string {
  const value = optionalString(body, key)
  if (value === undefined || value === '') throw new Error(message)
  return value
}

/** 把面板/工具传来的字段整理成 EventFields；create 时 summary/start/end 必填。 */
function eventFields(body: Record<string, unknown>, requireAll: boolean): Record<string, unknown> {
  const fields: Record<string, unknown> = {}
  const summary = optionalString(body, 'summary')
  if (summary !== undefined) {
    if (summary === '') throw new Error('标题不能为空')
    fields.summary = summary
  } else if (requireAll) {
    throw new Error('缺少标题（summary）')
  }
  for (const key of ['start', 'end']) {
    const value = optionalString(body, key)
    if (value !== undefined) {
      assertIsoTime(value, key)
      fields[key] = value
    } else if (requireAll) {
      throw new Error('缺少' + (key === 'start' ? '开始时间' : '结束时间'))
    }
  }
  if (typeof fields.start === 'string' && typeof fields.end === 'string') assertTimeRange(fields.start, fields.end)
  for (const key of ['description', 'location', 'rrule']) {
    const value = body[key]
    if (typeof value === 'string') fields[key] = value
  }
  if (typeof body.allDay === 'boolean') fields.allDay = body.allDay
  return fields
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
  return Math.min(max, Math.max(min, n))
}

/**
 * 把设置页里的日历面板挂到宿主 webserver 上。
 * 与 dsh-email 相同：ctx.inject(['webServer']) + effect 注册，插件卸载即摘掉路由。
 */
function legacyAuthResponse(res: any, status: 401 | 403, message: string): void {
  if (typeof res.writeHead === 'function') res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  if (typeof res.end === 'function') res.end(JSON.stringify({ ok: false, error: { code: 'forbidden', message } }))
}

/**
 * 把设置页里的日历面板挂到宿主 webserver 上。
 * 与 dsh-email 相同：ctx.inject(['webServer']) + effect 注册，插件卸载即摘掉路由。
 */
export function installCalendarSettingsWeb(ctx: any, backend: CalendarSettingsBackend): void {
  ctx.inject?.(['webServer', 'connection'], (webCtx: any) => {
    webCtx.effect(() => {
      const rejectUnauthenticated = (req: any, res: any): boolean => {
        const connection = webCtx.connection
        if (typeof connection?.requestRejection !== 'function') {
          legacyAuthResponse(res, 403, 'dsh-calendar connection authentication is unavailable')
          return true
        }
        let rejection: 401 | 403 | undefined
        try { rejection = connection.requestRejection({ headers: req.headers ?? {} }) }
        catch {
          legacyAuthResponse(res, 403, 'dsh-calendar request authentication failed')
          return true
        }
        if (rejection !== undefined) {
          legacyAuthResponse(res, rejection === 401 ? 401 : rejection === 403 ? 403 : 403, 'dsh-calendar request authentication required')
          return true
        }
        return false
      }
      const handler = (draft: boolean) => (req: any, res: any): Promise<void> | void => {
        if (rejectUnauthenticated(req, res)) return
        return backend.handle(req, res, draft)
      }
      const unmount = webCtx.webServer.register({
        kind: 'exact',
        path: SETTINGS_ROUTE,
        handler: handler(false),
      })
      try {
        const unmountDraft = webCtx.webServer.register({
          kind: 'exact',
          path: DRAFT_ROUTE,
          handler: handler(true),
        })
        return () => { unmountDraft(); unmount() }
      } catch (error) {
        unmount()
        throw error
      }
    }, 'dsh-calendar: web routes')
  })
}
