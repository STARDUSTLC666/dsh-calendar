# 更新记录

## 0.22.0 (2026-12-13)

- 月视图点「+N」或有日程的日期可看当天完整列表，窄屏用数量代替截断的标题。取消编辑会回到当天列表，删除提示与确认按钮放在一起。
- 未连接时可以直接连接日历或查看只读示例。风格、字体、布局和配色统一收进「外观」。日历隐藏、尚未加载或读取失败时不再显示空闲和冲突结论。
- 顶栏搜索支持按标题或地点查找当前视图中的日程。议程从选中日开始，可以前后翻看 30 天。周视图自动定位到选中日，重叠时段独立分列，结束于午夜的日程不会多占次日。
- Select a scheduled date or +N to see the entire day. Small calendars show counts. Cancelling an edit returns to that day, and delete confirmations stay next to the action.
- Start with a connection or a read-only sample. Appearance groups styles, fonts, layouts and palettes. Hidden or unavailable calendars no longer claim your time is free.
- Search visible events by title or location. Agenda starts on the selected day and steps through 30-day windows. Week view scrolls to the selected day, keeps independent events full width and clips overnight events to each day.

## 0.21.14 (2026-12-12)

- 关闭快速创建时停止尚未开始的模型查询，不再把取消误报为没有可用模型。标题和地点达到长度限制时不截断 emoji 或扩展汉字。
- Do not start draft model requests after cancellation or report a closed picker as an empty model list. Respect Unicode character boundaries in clipped draft fields.
- 关闭本插件的自动检查时，同时取消排队与进行中的后台检查，忽略迟到结果。手动检查和其他插件不受影响；重启时保留完整的插件更新缓存并跳过损坏记录。
- Cancel queued and in-flight background checks per plugin without interrupting manual checks or other plugins. Keep the complete update cache across restarts and skip malformed records.

## 0.21.13 (2026-12-03)

- 修复日历与其他工作台一起使用时，后加载的主题会把触屏上的界面风格和字体按钮缩回 28 px 的问题。两个按钮的可点击高度保持至少 40 px，桌面布局不变。
- Keep the calendar style and font buttons at least 40 px tall on touchscreens when another workbench loads its theme later. Desktop button sizes are unchanged.

## 0.21.12 (2026-12-03)

- 手机宽度下日历侧栏改为单列并收起迷你日历。长日历名称、议程标题和地点会换行，不再横向撑开列表。感谢 @soffits 的 #14。
- 扩大了触屏上配色、界面风格、字体和今日聚焦条等按钮的点击区域，保留桌面紧凑布局与原有色点大小。
- Stack the calendar sidebar on phones and wrap long agenda entries. Touch controls have larger hit areas without changing desktop density or the size of palette dots.

## 0.21.11 (2026-12-01)

- 一个连接下有多个日历时，可在工作台左侧逐个勾选显示或隐藏，月、周、议程视图和冲突提示同步更新；全部取消勾选时，没有日历归属的旧日程也一并隐藏。感谢 #13。
- 保存或断开连接后会重置逐个日历的隐藏状态，单日历开关和逐个日历勾选不再互相干扰。
- Show or hide each calendar of a multi-calendar connection from the sidebar. Month, week, agenda and conflict counts follow the selection, and hiding every calendar also hides older events without a calendar. Thanks for #13.
- Saving or disconnecting a connection resets per-calendar visibility, so the single-calendar switch and individual checkboxes stay consistent.

## 0.21.10 (2026-11-30)

- 议程按日期顺序显示，同一天内全天日程排在定时日程前。感谢 #11。
- 只读日历保留日程详情和空闲查询，收起新建、导入、编辑、删除和拖拽改期入口。感谢 #12。
- Sort the agenda by date, then place all-day events before timed events on the same date. Thanks for #11.
- Keep event details and availability open in read-only calendars. Hide create, import, edit, delete and reschedule controls. Thanks for #12.

## 0.21.9 (2026-11-29)

- CalDAV Basic 认证支持管理员配置的 `passwordFile`。密码文件最大 4 KiB，轮换后下次调用即生效。多人模式下，个人表单可以在管理员指定的服务器上选择日历。iCloud 发现日历时按账号使用凭据。
- CalDAV Basic authentication can read an operator-provided `passwordFile` of up to 4 KiB. The next call picks up a rotated file. Personal connections keep the administrator's server and proxy, and iCloud discovery uses credentials for the selected account.

## 0.21.8 (2026-11-28)

- 窄屏下日历工具栏会换行，配色按钮保持可见并可触控。
- Wrap the calendar toolbar on narrow screens so the color swatches stay visible and tappable.

## 0.21.7 (2026-11-28)

- 更新详情页现在会保留较新检查的结果，慢轮询返回时不再把版本或任务状态退回旧值。
- Keep newer update-check results and job status when an older background request finishes later.

## 0.21.6 (2026-11-25)

- 个人设置读写限制为 1 MiB，拒绝读取期间被替换的文件，并修复引导测试的定时器竞争。
- Bound person settings reads and writes to 1 MiB, reject changed files, and make the tour timer test deterministic.


## 0.21.5 (2026-11-25)

- 修复连接设置与日程双列表单排版：为 `.dshc-two` / `.formGrid` 补充 `align-items: start` 避免带提示文本的相邻字段上下错位，并将 Nextcloud 连接表单的 `host` 设为全宽以消除 `proxyUrl` 上方的右侧空洞。
- Polish two-column form alignment in connection and schedule panels by setting `align-items: start` on `.dshc-two` / `.formGrid` and making Nextcloud `host` full-width to eliminate the empty right-column gap above `proxyUrl`.

## 0.21.4 (2026-11-24)

- 新增 **「断开连接」** 入口（`disconnectConnection`）：带修订号校验与多用户隔离，断开后立即暂停面板与工具的 CalDAV 访问，同时保留当前连接资料且绝不回显密码或 OAuth 密钥；需要继续使用时在连接设置中一键「重新连接」测通后即恢复。
- Add **Disconnect** (`disconnectConnection`) with optimistic revision checking and per-person isolation: immediately suspends Calendar panel and tool CalDAV requests while retaining connection settings without echoing secrets, and restores access via a tested reconnect save.

## 0.21.3 (2026-11-23)

- 修复 Harness 0.2.3 Alpha 中连接、ICS 导入和智能草稿接口返回 400。日历复用宿主对 Fetch 路由的鉴权，继续核对用户身份，并支持无请求体的连接状态查询。
- Fix connection, ICS import and Smart Draft requests on Harness 0.2.3 Alpha by using the host-authenticated Fetch carrier and supporting bodyless connection status requests.

## 0.21.2 (2026-11-23)

- 先确认日历连接，再请求日程。首次安装未配置账号时可直接进入连接设置或查看示例，避免提前拉取日程引发错误提示。面板也会显示宿主返回的具体错误。
- Check the connection before listing events. A fresh installation can proceed to setup or the sample calendar without a failed event request, and the workbench displays detailed host errors.

## 0.21.1 (2026-11-23)

- **反代子路径与 DSH 桌面端认证修复**：将智能草稿路由 `DSH_CALENDAR_DRAFT_ROUTE` 改为相对路径 `api/dsh-calendar/draft`，确保反向代理子路径挂载下不逃逸站点根；在全部 3 条宿主认证路由（`/api/dsh-calendar/settings`、`/api/dsh-calendar/draft`、`/api/dsh-calendar/import`）统一豁免 DSH 桌面端 `Origin: dsh-app://app`（含 `Sec-Fetch-Site`），并补充单测覆盖。
- **打包收窄与文档同步**：将 `package.json` `files` 中的 `"scripts"` 收窄为 `"scripts/google-oauth.mjs"`；更新源码过时注释与中英 `USAGE` / `REFERENCE` 文档（补齐 `calendar_find_time`、认证通道 `/api/dsh-calendar/*`、`scripts/google-oauth.mjs` 说明、多集合 `calendars[]`、`scope:"series"`、语言切换链接与兼容更新范围文案）。
- **Reverse-Proxy Subpath & DSH Desktop Origin Fixes**: Changed `DSH_CALENDAR_DRAFT_ROUTE` to relative `api/dsh-calendar/draft` so Smart Draft stays inside reverse-proxy subpath mounts; exempted DSH Desktop `Origin: dsh-app://app` (including `Sec-Fetch-Site`) across all three authenticated routes (`/settings`, `/draft`, `/import`) with unit tests.
- **Packaging & Docs**: Narrowed `package.json` `files` from `"scripts"` to `"scripts/google-oauth.mjs"`, updated stale source comments, and synced bilingual `USAGE` and `REFERENCE` docs (`calendar_find_time`, `/api/dsh-calendar/*`, OAuth helper CLI, multi-collection `calendars[]`, `scope:"series"`, language links, and compatible update-scope wording).

## 0.21.0 (2026-11-22)

- **默认 Bento 卡片工作室布局 + 今日聚焦条（`TodayFocusRibbon`）**：
  - 首次打开工作台默认呈现立体卡片式 **Bento** 布局（兼容 `bento` 偏好键，顶栏仍可一键切换 `原生 / 浮岛 / 聚光 / Bento` 与 13 套设计风格 + 8 种字体）。
  - 在日历画布上方新增紧凑 **今日聚焦条**：实时显示今日日期徽章（一键回跳今天）、下一场日程实时倒计时胶囊（点击直达详情）、无冲突/冲突预警指示，以及一键 `+ 快速新建` 胶囊。
- **交互引导、英文顶栏适配与文档焕新**：更新 4 步「? 引导」聚光灯导览（聚焦今日条 -> Bento 布局与视图 -> 找空闲时段与一键复制指令 -> 冲突核对与智能草稿），优化英文顶栏标签与响应式断点，同步刷新双语 README、使用说明、工作台说明、8 张浅深色流程示意图与最新工作台实景截图。
- **Default Bento Studio Layout + Live Today Focus Ribbon**: opens fresh sessions directly in tactile **Bento** card layout (keeping 1-click `Native / Floating / Spotlight / Bento` switching + 13 styles & 8 fonts) and adds a compact **Today Focus Ribbon** above the calendar canvas (today badge, next-event countdown pill, conflict status indicator, and 1-click `+ Quick add`). Includes updated 4-step `? Tour`, crisp English header layout, and refreshed bilingual docs, workflow SVGs, and screenshots.

## 0.20.5 (2026-11-20)

- 保留省略 calendars 配置的语义，恢复仅配置 caldavUrl 的单日历连接；显式空数组仍按原规则校验。

- 升级共享更新组件至 0.2.10，移除跨插件右下角浮动提醒，保留工作台及插件详情页更新控制。

- 空闲时间查询按需计算工作分钟，满足候选数量后停止后续日期计算，保留时区、DST、全天事件和缓冲语义。

## 0.20.4 (2026-11-20)

- 串行刷新 OAuth 凭据，避免并发请求重复兑换同一轮换令牌；排队请求取消不影响其他调用，失败后仍可重试。
- Serialize OAuth refresh exchanges while preserving independent cancellation and retry after a failed exchange.
- 同一连接下的多个日历集合共享刷新状态，避免多集合并发再次兑换同一令牌；不同连接和租户保持隔离。轮换令牌延续现有内存缓存契约，不新增持久化存储。
- 同步共享更新组件 0.2.9，修复取消窗口和失败响应清理，并确保运行中旧协调器在空闲后接管修复。

## 0.20.3 (2026-11-20)

- 升级共享更新组件至 `@stardustlc/dsh-updates@0.2.7`：对话页「有新版本」提醒浮卡支持无交互 15 秒自动收起（悬停、聚焦、查看记录或确认弹窗时自动暂停，安装成功提示 6 秒收起，安装中/失败/需要重启仍保持常驻不隐藏）。
- Upgrade `@stardustlc/dsh-updates` to `0.2.7`: auto-dismiss idle update reminder cards after 15s and silent complete cards after 6s while pausing on hover/focus/notes/dialogs and keeping active, failed, or restart-required cards pinned.

## 0.20.2 (2026-11-20)

- 升级共享更新组件至 `@stardustlc/dsh-updates@0.2.6`：端到端验收修复浮卡与日历按钮重叠、详情页/工作台挂载时瞬时让位及 `package-moved` / 包管理器报错诊断文案，继续保持过期检查自动刷新与 `bundle-in-use` 指导。
- Upgrade `@stardustlc/dsh-updates` to `0.2.6`: E2E-verified fixes for floating Calendar FAB clearance, immediate reminder yield on native detail/workbench mount, and clearer `package-moved` / package-manager error messages, alongside auto-refresh and `bundle-in-use` guidance.

## 0.20.1 (2026-11-20)

- 在备用弹窗中，子菜单优先处理 Escape，避免误关外层表单。
- Let nested controls consume Escape before closing a fallback dialog.
- 旧设置和草稿路由先执行 DSH 鉴权；连接测试不再复用待清除的凭据。

## 0.20.0 (2026-11-19)

- 修复工作台弹窗及 fallback 控件反复重挂载造成的失焦；增加模型工具总开关和逐工具开关，拼错配置明确报错。
- 设置和智能草稿接入宿主认证 Fetch 管线，支持正确配置的反代域名与子路径；多用户模式使用可信身份与独立版本化连接文件，拒绝身份缺失时降级读取 owner 凭据。
- 支持连接内多个日历集合、明确写入目标、连接/集合只读策略，并在工具、面板和 ICS 导入统一执行；空闲查询合并全部集合的完整繁忙展开。
- Preserve modal identity; add model-tool switches, authenticated proxy carriers, opt-in person isolation, multiple collections and server-enforced read-only writes. See docs/MULTIUSER.md for identity-provider and deployment validation limits.

## 0.19.0 (2026-11-18)

- **UI v3 全新视觉与交互升级**：13 种高质感浅色预设（新增 `glass` 晴昼琉璃、`eink` 护眼墨水屏、`blueprint` 工程晒图、`risograph` 波普孔版、`win98` 千禧复古、`songhui` 宋韵朱砂、`frutiger` 晴空水晶、`gazette` 铅字晨报），以及 8 套独立的中英双层字体搭配（默认 `arcade` 幼圆等宽，支持 `auto` 风格专属字、`songkai` 中宋+楷书、`fangsong` 工程仿宋、`poster` 重磅画报黑、`retro98` 千禧新宋、`serif` 思源书宋、`modern` 现代思源黑）。
- 紧凑单行 48px 工作台顶栏（精简布局胶囊与快捷键标签）、滑动选项卡指示条、可拖拽调节日程侧栏、主题着色微光骨架屏、议程行悬浮快捷操作栏、`[data-dsh-serif]` 标题排版，以及全量浮层/悬浮球/引导提示的 `[data-dsh-style]` + `[data-dsh-font]` 实时同步。
- **UI v3 Upgrade**: add 13 curated light presets (including `glass`, `eink`, `blueprint`, `risograph`, `win98`, `songhui`, `frutiger`, and `gazette`) and 8 independent dual-layer Chinese + Latin font pairings (defaulting to `arcade` YouYuan Mono alongside `auto`, `songkai`, `fangsong`, `poster`, `retro98`, `serif`, and `modern`).
- Streamline the 48px single-row workbench header (compact layout pills and shortcut trigger), sliding tab indicator, resizable schedule rail, theme-tinted shimmer skeletons, agenda row hover quick actions, `[data-dsh-serif]` headings, and live `[data-dsh-style]` + `[data-dsh-font]` syncing across dialogs, launcher, and CoachmarkTour.

## 0.18.7 (2026-11-18)

- 升级共享更新组件至 `@stardustlc/dsh-updates@0.2.5`：独立安装插件详情页底栏去重（保留组合包组件委派与对话页热更新卡片），补齐 `bundle-in-use` 组合包占用提示说明，并在检查结果过期或远端版本变更时自动刷新元数据，彻底消除 `check-first` 卡顿。
- Upgrade `@stardustlc/dsh-updates` to `0.2.5`: deduplicate standalone native plugin detail footers while keeping Suite delegation and in-chat reminder cards, surface clear `bundle-in-use` guidance, and automatically refresh expired update checks without `check-first` stalls.

## 0.18.6 (2026-11-18)

- 升级共享更新组件至 `@stardustlc/dsh-updates@0.2.4`：对话页新增一键热更新提醒卡片，自动检查周期缩短至 6 小时，手动热更新后可顺手开启包含兼容功能小版本的空闲自动更新。
- Upgrade `@stardustlc/dsh-updates` to `0.2.4`: add an actionable in-chat hot-update reminder card, 6-hour background update checks, compatible minor+patch idle auto-updates, and a post-update opt-in prompt.

## 0.18.5 (2026-11-18)

- **交互式聚光灯 + 自动转向箭头分步引导（Coachmark Tour）**：顶栏新增 `? 引导` 按钮，首次进入工作台温和引导一次（跳过或完成后写入 `localStorage` 永久不再打扰），支持真实按钮聚光灯高亮、视口边缘自动翻转小箭头、键盘 `←`/`→`/`Esc` 导航与气泡内一键复制对话指令；移除占高度的静态折叠流程说明框。
- **Interactive Spotlight + Directional Arrow Coachmark Tour**: add a header **? Tour** trigger with one-time non-intrusive first-visit onboarding (`localStorage` persisted), live target spotlighting, auto-flipping directional arrows, keyboard `←`/`→`/`Esc` navigation, and inline 1-click prompt copy, replacing the static collapsible workflow box.

## 0.18.4 (2026-11-18)

- 同步 `@stardustlc/dsh-updates` 0.2.3：侧边栏工作台平时默认隐藏底部更新栏（零高度占用），仅在检测到兼容新版本或执行更新时浮现单行精简提示条；完整更新设置与检查入口统一保留在 DSH「插件」详情页底部。
- Sync `@stardustlc/dsh-updates` 0.2.3: keep the sidebar workbench update footer hidden by default when up-to-date, surfacing a single-line compact strip only for actionable updates or active jobs while retaining full controls in native Plugin Details.

## 0.18.3 (2026-11-18)

- 空闲时段面板新增「复制空闲时段文案」按钮，一键生成带日期星期、起止时间与时区的候选约会文本供直接粘贴发送；补充可折叠三步日程工作流、一键复制指令与无障碍标签关联。
- Add 1-click **Copy free slots summary** in Availability for instant sharing in chat or email, alongside a collapsible 3-step schedule workflow guide, copyable prompt chips, and explicit form label associations.

## 0.18.2 (2026-11-18)

- 更新区底部新增克制、无打扰的 GitHub 点赞与问题反馈快捷链接，并完善中英文检索关键词。
- Add subtle, non-intrusive GitHub Star and issue feedback links in the update footer, and expand search keywords.

## 0.18.1 (2026-11-18)

- 同步 `@stardustlc/dsh-updates` 0.2.1：恢复 Suite 整包统一更新（移除独立拆包迁移），保留整包与独立插件的原地热更新与失败自动回滚。
- Sync `@stardustlc/dsh-updates` 0.2.1: restore unified Suite bundle updates (removing standalone conversion) while retaining in-place hot reload and automatic rollback.

## 0.18.0 (2026-11-18)

- 新增五种界面风格切换（`harness` 原生清透、`cream` 米白纸感、`claude` Claude 暖书卷、`pixel8bit` 8-Bit 像素、`mint` 晴空薄荷），与四种日历布局、事件配色、Portal 弹窗/下拉菜单、悬浮按钮及快捷命令面板（`Ctrl+Shift+K`）协同同步；移除纯黑深色底，统一为通透石板灰（`#1f232b` / `#272c36`）。
- 升级全量矢量 SVG 图标与小按钮微动效（`refresh`、`plus`/`close`、`trash`、`down`、`check`/`copy`）、8-Bit 阶梯按压反馈、日程卡片聚光悬浮及 `prefers-reduced-motion` 无障碍支持。
- 深度适配 DeepSeek Harness `>=0.2.2-rc.3`：提升 `engines.dsh` 至 `>=0.2.2-rc.3`、按需加载宿主 UI 原语并提供 jsdom 兜底、浮层标记 `data-window-drag-exclude`，以及补齐 Cordis 4 `ctx.effect` 热重载/卸载清理。
- Add a 5-preset `[data-dsh-style]` switcher (`harness`, `cream`, `claude`, `pixel8bit`, `mint`) harmonized with calendar layouts, event palettes, portaled dialogs/menus, the floating launcher, and quick-action commands, replacing pitch-black dark surfaces with breathable slate (`#1f232b` / `#272c36`).
- Upgrade icons to crisp stroke SVGs with `data-dsh-icon` micro-animations, stepped 8-bit press physics, card/chip spotlight transitions, and `prefers-reduced-motion` support.
- Deeply adapt to DeepSeek Harness `>=0.2.2-rc.3` (`engines.dsh >=0.2.2-rc.3`, lazy host UI primitives with jsdom fallbacks, `data-window-drag-exclude`, and Cordis 4 `ctx.effect` unload cleanup).

## 0.17.0 (2026-11-17)

- iCloud 连接支持填写 Apple 账户与 App 专用密码后发现日历，选择集合后测试并保存。发现过程兼容中国区节点。
- 修复工作台工具栏选中指示块的错位。
- 新建日程支持用 DSH 模型从文字或截图填写草稿。用户核对并保存后才写入日历。
- Discover iCloud calendars with an Apple Account and app-specific password, including China-region routing. Select, test, and save the collection.
- Align the active segment indicator with the workbench toolbar.
- Fill an editable new-event draft from text or a screenshot using a DSH model. Review and save to create the event.

## 0.16.1 (2026-11-17)

- 在工作台单独检查和安装兼容版本。自动安装默认关闭，可为该插件开启空闲时的稳定补丁更新。
- Check and install compatible versions separately from the workbench. Automatic installation is off by default. Enable it for this plugin to apply stable patches while idle.

## 0.16.0 (2026-11-16)

- 新增 DSH 原生、Arc 浮岛、Raycast 聚光和 Bento 卡片四种布局，可选用设计稿的默认蓝、极光紫、余烬橙和薄荷绿。配色随宿主切换深浅色，浏览器记住布局和配色。
- 可拖动日程侧栏或用方向键调整宽度。日程页显示快捷键，命令面板可搜索日程操作和布局，冲突摘要显示重叠时段并可打开相关日程核对。
- Add four layouts and the reference design's blue, purple, orange, and green palettes. The colors follow the host theme, and the browser remembers the layout and palette.
- Resize the sidebar with the pointer or arrow keys, search actions and layouts in the command palette, and open overlapping events from the conflict summary.

## 0.15.0 (2026-11-15)

- 用 Harness 原生控件重构工作台，新增迷你月历导航、已连接日历显隐和冲突摘要，更新检查移至日程侧栏底部。
- 周网格空白时段和已有日程可直接进入草稿核对。空闲查找、ICS 预览与重试、CalDAV 连接测试使用统一的宿主样式。
- 支持 DSH 0.2.1-rc.3 及更新版本，跟随宿主中英文与深浅色。
- Rebuild the workbench with native Harness controls. Add mini-calendar navigation, calendar visibility and conflict summaries, and move update checks to the schedule sidebar.
- Open drafts directly from an open slot or existing event. Availability, ICS preview and retry, and CalDAV connection testing use the same host design system.
- Support DSH 0.2.1-rc.3 and later with host language and theme settings.

## 0.14.6 (2026-11-14)

- 适配 DSH 0.2.2-rc.3：最低 Harness 版本声明提升至 0.2.2-rc.3，运行时代码未变。
- Support DSH 0.2.2-rc.3: raise the minimum Harness declaration to 0.2.2-rc.3; runtime code is unchanged.

## 0.14.5 (2026-11-04)

- 同步共享界面：嵌入设置时继承宿主底色，输入框跟随主题，空状态保持可读宽度；新版 DSH 可显示插件设置图标。
- Align embedded surfaces, themed inputs, readable empty states and optional native settings icons.
- 修复中文及 Unicode CalDAV 账号的 UTF-8 Basic 认证。
- Fix UTF-8 Basic authentication for Chinese and Unicode CalDAV credentials.


## 0.14.4 (2026-11-03)

- 未配置首屏复用 Empty；月历 42 格补可及名与 aria-current；空范围/失败区分；未连接按钮打开连接设置；浮层补齐共享样式。
- Unconfigured states reuse Empty, calendar cells gain accessible names and aria-current, empty ranges are distinguished from failures, disconnected actions open connection settings, and floating panels share the workbench styles.
- 同步共享 workbench-ui v1.1：Page 外的 Empty / Dialog / Status 自带样式与 `.dshw` 主题作用域，Status 新增 warn 色调。
- Sync workbench-ui v1.1: Empty / Dialog / Status now carry their own styles and `.dshw` theme scope outside Page, and Status gains a warn tone.

## 0.14.3 (2026-10-30)

- 重整中英文首页：用途、三步流程图、安装入口与操作示例；详细配置与边界集中到完整说明。
- 保留下载统计、独立更新选择、问题反馈和贡献入口；原封面与运行功能保留。
- Refresh bilingual landing pages, workflow artwork, quick starts and reference navigation.


## 0.14.2 (2026-10-30)

- 原生插件列表与详情新增专门生成的鲸鱼娘图标：大头像、独立功能符号、透明留白，适合 30 / 36 px 显示；原封面保留。
- Add purpose-made whale-girl artwork with a distinct function emblem, transparent padding and small-size readability; preserve the original cover.


## 0.14.1 (2026-10-30)

- 修复候选进入草稿后，夏令时回拨的重复钟点可能被换成另一个时间的问题；未修改的起止时间分别保留原 UTC 偏移。
- 表单显示实际时段及偏移，以绝对时间判断顺序；暂时清空日期或时间会停用保存，不再使编辑器崩溃。
- Preserve exact candidate instants through daylight-saving folds and show the resolved offsets before explicit saving.

## 0.14.0 (2026-10-30)

- 新增「找空闲时段」与只读 `calendar_find_time`：设置工作日、时间、时长与缓冲，选择候选后进入原有新建草稿，保存仍由用户确认。
- 处理全天结束边界、透明 / 取消日程、重复例外、跨窗口重叠、查询时区与夏令时；不完整或超预算的日历响应不作为空闲依据。
- 查询可取消，旧响应不覆盖新条件；候选说明当前日历范围、读取时间与数量上限。自动安装仍默认关闭。
- 候选显示 UTC 偏移以区分夏令时的重复钟点；新建和拖拽冲突提示同步排除透明及取消日程。
- Add read-only availability suggestions, explicit scope and draft-only selection; preserve complete recurrence and timezone checks.


[返回简介](README.md) · [使用说明](docs/USAGE.md) · [验证记录](docs/VALIDATION.md)

[历史英文记录](docs/CHANGELOG.en.md)

## 0.13.5 (2026-10-29)

- 补齐中英文使用流程：准备、入口、具体操作与结果核对；新增累计 npm 下载徽章并保留月统计。
- Add practical getting-started workflows and lifetime npm download badges alongside monthly counts.

## 0.13.4 (2026-10-29)

- 同步仓库与 npm 的简明介绍、中英文 README 和反馈入口；本次为文档与包元数据更新。
- Sync npm descriptions and both README guides with the repository, including issue and pull-request links.

## 0.13.3 (2026-10-27)

- 修复分批更新时的新旧更新控件混用：保留原页面、草稿与安装保护，空闲后接管旧控制器，兼容旧入口。

## 0.13.2 (2026-10-27)

- 更新控件移至原有工作台或原生插件详情页底部；更新记录与选项原地展开，移除独立更新菜单与页面。
- 保留原页面操作与草稿，自动安装默认关闭；安装前确认，遇到未保存修改或运行任务时暂停。

## 0.13.1 (2026-10-27)

- Keep this component's own update entry visible when installed transitively through Suite. Confirm whole-Suite update scope before opening its controls.
- Keep automatic installation off by default and preserve independent installation behavior.

## 0.13.0 (2026-10-26)

- Add this plugin’s own update controls and independent preferences. Automatic installation stays off until explicitly enabled.
- Confirm manual installs, preserve local sources and disabled state, pause for tasks or unsaved changes, and use native DSH recovery without forced restarts.
- Require the public DSH 0.2.1-rc.3 update APIs; Suite components remain managed through Suite.

## 0.12.0（2026-10-25）

- 日历主工作台，日期导航、月周议程切换与日程编辑分层更清楚。
- 提供 DSH 原生侧栏入口，保留设置页；统一中英、深浅色、窄屏、键盘焦点与真实空/失败状态。
- 浏览器源码移至 templates/client.js、templates/panels/ 与共享组件，独立构建为 lib/client.js；移除重复的首次引导。
- 官方 DSH 0.2.1-rc.3 Web 逐项实际操作验收，账户模拟和未验收范围见 [工作台说明](docs/WORKBENCH.md)。

## 0.11.2（2026-10-20）

- 修复 #3：更新时间时保留原 TZID 对应的本地钟点和夏令时规则，不再写出 TZID 与 UTC `Z` 混用的属性。
- 含 EXDATE、RDATE 或单次覆盖的系列，拒绝整体改开始时间、全天类型或重复规则，防止取消场次复活、改期场次重复。
- 重复系列更新 / 删除必须显式传 `scope:"series"`；面板编辑先读取系列主记录，并提示影响全部场次，删除确认包含视图外场次。

## 0.11.1（2026-10-20）

- 修复 calendar_update 传入空字符串时无法清空说明、地点或重复规则的问题；省略字段仍保留原值。
- 首次使用引导跟随宿主中文 / English，按当前连接、视图和写入行为说明操作，不再承诺所有改删都有额外确认。

## 0.11.0（2026-10-17）

- 设置面板顶部新增「首次使用」分步引导：一次只讲一步，支持上一步/下一步/跳过，看完记在本机不再出现。
- 引导内容与该插件的实际用法一致；可在开发者工具里清掉 `dsh-first-run:dsh-calendar:v1` 重新查看。
## 0.10.4 (2026-10-17)

- 日程与连接表单采用每个实例独立的字段标识，点击标签可聚焦输入框，并提供正确的可访问名称。
- 修复英文服务商选项残留中文；首次连接摘要尚在加载时暂缓打开连接编辑器，避免快速点击看到空白配置。
- 在官方 DSH 0.2.1-alpha.5 的隔离网页版检查本机 CalDAV 新建日程、连接测试、中英文表单及 390px 布局。

## 0.10.3 (2026-10-05)

- 修复窄窗口中日历悬浮按钮遮挡聊天发送按钮的问题；浮层宽度计入内边距，并限制在视口内，避免左侧内容被裁切。

## 0.10.2 (2026-10-05)

- 严格验证真实 ISO 日期，拒绝不存在的日期、模糊地域格式与缺少时区的日期时间，防止日程悄悄改期。

## 0.10.1 (2026-10-03)

- 修复语言切换时菜单和悬浮按钮不更新；日期、星期、重复规则、ICS 告警与连接引导支持英文。
- 验收范围见 [中英文界面检查](docs/validation-language-2026-10-03.md)。

## 0.10.0 (2026-10-03)

- 新增 ICS 导入：选择文件或粘贴内容，预览后自行勾选、分批确认；保留重复规则、排除日期、改期例外和时区定义。
- 未标注时区的时间必须主动选择解释时区；未知时区、无效日期及不完整的重复系列显示具体修正原因。补齐 IANA 时区使用 `timezones-ical-library`，文件自带时区仅在本次解析中生效。
- 在目标日历完整检查 UID，跳过已有日程。部分失败可单独重试；预览过期或连接切换后必须重新预览；写入使用 `If-None-Match: *`，不覆盖已有对象。
- 导入为私人副本，移除参与者、组织者及非屏幕提醒；重叠提示只覆盖系列首场，界面明确说明范围。
- 连接表单区分模型 API 密钥与日历授权；修复 390px 宽度下设置页导航挤压日历面板的问题。
- 验证范围与限制见 [验收记录](docs/VALIDATION.md) 和 [导入说明](docs/USAGE.md#导入-ics-日程)。

## 0.9.4 (2026-10-02)

- Upgrade Undici to 8.11.2; production dependency audit reports 0 findings.
- Add local HTTP proxy integration tests for CalDAV REPORT method/body/auth preservation and cancellation during response streaming.
- Clarify that proxy use depends on server reachability, rather than requiring a VPN by provider name.
- Windows: 180 tests passed. Browser acceptance covers local CalDAV agenda, connection testing and configuration saving in official DSH 0.2.0-rc.2.

## 0.9.3 (2026-10-01)

- 修复 Google 切换到 iCloud、Nextcloud 或自建 CalDAV 时仍继承 OAuth 认证方式的问题；测试连接和保存使用新服务商的认证方式，原服务商的已有凭据继续保留。
- 连接摘要识别环境变量中的密码、client secret 和 refresh token，输入框仅提示“已配置”，不回传或复制环境密钥；纯空白值不算已配置。
- 修改连接草稿后清除过时的测试结论，避免把旧账号的失败或成功显示成新草稿的结果。
- 4 项新回归先复现后修复，178 项 Windows 测试通过；验证宿主为官方源码构建的 Harness 0.2.0-rc.2。

## 0.9.2 (2026-09-29)

- 修复：OAuth 刷新失败改为**按错误码给出可操作指引**（授权失效 / 应用配置错误 / 权限范围不足 / 限流或服务端错误 / 需重新验证），并在诊断信息里带上 OAuth 标识与 HTTP 状态。
- 安全：错误信息**只接受标准错误标识符**（长度与字符集受限），绝不回显 `error_description` 等自由文本，避免把 client secret 或 refresh token 带进日志与界面。

## 0.9.1 (2026-09-28)

- 兼容验证更新到 Harness 0.2.0-rc.1：173 项测试与 18 插件共同加载检查通过（96 工具 / 35 技能注册）。
- 运行时代码未变；同步中英文兼容性声明。

## 0.9.0 (2026-09-27)

- 适配 Harness 0.1.7 设置表单与旧配置导入，正确声明设置服务依赖。示例日历改为只读，保留视图切换和详情查看，避免示例操作写入真实日历。

- **适配 Harness 0.1.7 的设置接口**：宿主删掉了 `ctx.settings.register(...)`，改成「entry 的 `Config` 就是设置项」（`.volatile()` 字段由宿主投影成表单）。0.8.x 在 0.1.7 上会直接挂载失败（`ctx.settings.register is not a function`）；即使不失败，连接设置也只剩插件自己的 JSON 兜底文件，老用户在 `settings.yaml` 里存过的账号一律读不到（启动告警「日历账号未填写」）。
- **新增 `src/host-config.ts`**：导出 entry 的 `Config` —— 14 个连接字段全部 `.volatile()`（设置页改完即生效，不必重启），`password` / `clientSecret` / `refreshToken` 标 `role('secret')`（不经设置接口回传，只回「有没有」），且**一律不给默认值**：表单默认值会盖掉 `cordis.patch.yml` 与 provider 预设。`liveConfig` 把宿主的活引用摊平成普通值，0.1.6 及更早的字面量配置走同一条路。
- **新增 `src/host-settings.ts`**：两代宿主接口判定，加上老 `settings.yaml` 里 `dsh-calendar` 段的一次性搬迁。宿主自己也会导入老文件，但它按 **entry id** 找目标，而本插件的行 id 是 `calendar`，对不上就只留一条 warn、值搁在改名后的文件里 —— 所以由插件补这一步：只补当前配置里空缺的键（profile 已写过的值优先）、只搬一次（标记 `legacySettingsImported` 与值写在同一处）、不复制进同插件的自定义实例、读不到或写不进都不抛（原文件原样保留）。
- **写入语义**：面板保存改用 `mutate` 的逐字段 set/unset。`replace` 会把「本次没提交」的 live 字段重置成下层继承值，顺手抹掉面板不认识的字段（例如上面那个搬迁标记），下次启动就会重搬一遍，用户明确删掉的凭据又回来了。宿主没有 `mutate` 时才退回 `replace`，并显式把标记带上。
- 自带设置页向宿主登记 `configure({ auto: false })`，并声明 `tools` 与 `settings` 服务依赖，保证设置面板接入宿主存储。
- **测试 163 → 172**：Config 形状（volatile / secret / 无默认值）、活引用摊平、两代宿主判定、mutate 与 replace 两条写路径、搬迁的一次性与「不串实例」、apply 在 0.1.7 宿主上不再抛错且面板路由照常挂载、面板保存全链路。

## 0.8.4 (2026-09-23)

- **适配 Harness 0.1.7 的 Web 子路径部署**：面板请求改为跟随应用挂载路径。此前宿主被反向代理挂在子路径下时，设置与事件操作会打到站点根，一律 404。
- 未配置账号/密码时的提示改为指向面板「连接设置」（不再要求用户去改 `cordis.patch.yml` 并重启）。
- 新增子路径部署下的请求路径回归（`test/public-mount.test.mjs`）。

## 0.8.3 (2026-09-21)

- 已知事件的修改、删除及创建后回读改为直接 CalDAV multiget，省掉整集合索引查询；每次仍读取最新 ETag，保留条件写入。
- 限定事件地址属于当前日历；无 calendar-data 的响应不会触发写入或删除。
- 新增真实 tsdav 请求回归，覆盖请求次数、ETag、取消与缺失事件；全量 161 项测试通过。更新中英文介绍，补齐已有的可视化面板与连接设置说明。

## 0.8.2 (2026-09-20)

- **修主题色误用**：此前把宿主遮罩 token `--dsw-alias-bg-mask-3` 当淡色 hover/底纹用；DSH 0.1.6-alpha.2 里它实测亮/暗主题都是 `rgba(0,0,0,.48)`，导致周视图「今天」整列、月视图格子 hover、加载骨架屏、详情 tag 全部发深灰（浏览器视觉验收抓到，视觉上像一块无字灰板）。现改为 `color-mix`（label-primary 5%~7% / business-primary 7%），mask-3 只保留在 `.dshc-overlay` / `.dshc-modalwrap` 两处真正的遮罩上。
- **修 Esc 关错层**：详情抽屉/新建表单打开时按 Esc 会连整个日历浮层面板一起关掉。现在 Esc 只关最上面一层，第二次才关面板；焦点在上层宿主 `PRIM.Modal` 里时让行给宿主；输入法组合状态（`isComposing`）不误关；设置页与对话页两个面板并存时一次也只关一层，并按实际打开顺序关。
- **测试**：render 测试 7 → 15 条（新增抽屉/宿主 Modal 真假路径/宿主高层浮层让行/普通宿主元素兜底/层序/IME 等用例），全量 154 pass。该版经两位独立评审：首轮抓到「宿主 Portal 抢 Esc」「双面板一次连关两层」「IME 误关」，二轮抓到「宿主高层 Modal 盖上来时关错下面那层」，均已修。

## 0.8.1 (2026-09-20)

- **新增真 DOM 行为测试层**（`test/render.test.mjs`，devDependencies 里加 `react` / `react-dom` / `jsdom`，不进发布包）：用 jsdom + 真 React 渲染周视图，然后真派发 `pointerdown/move/up`、`click`、`keydown`。7 条覆盖：渲染不抛、点事件不会顺手弹「新建」、拖动只提交一次且按视口坐标换算、拖动中 Esc 零请求、卸载后不留监听器且之后的 pointerup 不提交、拖到边缘 rAF 持续滚动、重复日程被面板挡住。
- **它的第一批产出就是三个真问题**：
  ① **同一批次内拖动不提交**：提交前的「有没有落点」判断读的是 React state（`ghost`），而 `pointermove` 与 `pointerup` 落在同一批次时 state 还没刷新 → 明明拖了却不落盘。改为在 `dragRef` 上记同步标记。
  ② `requestAnimationFrame` / `cancelAnimationFrame` 按全局调用：浏览器里有，但模块作用域下应当显式走 `window.*`。
  ③ 三处 React key 警告（日期头、事件块、幽灵块、日列的子节点用了数组却没给 key）——dev 模式控制台一直在吵。

## 0.8.0 (2026-09-19)

- **新增：周视图拖拽改期**。拖动事件块上下改时间、左右换天（15 分钟吸附）；拖块底部 6px 改时长；拖动中显示幽灵落点，与已有日程重叠时描成黄色（允许重叠，只是提醒）；拖到容器上下边缘自动滚动，长会议不用先滚再拖。
- **新增：键盘改期**。Tab 聚焦后 ↑/↓ 挪 15 分钟、Shift+↑/↓ 挪 1 小时、←/→ 挪一天、Enter 打开详情、拖动中 Esc 取消 —— 没有鼠标也能完成一次改期。
- **新增：乐观更新 + 失败回滚 + 5 秒撤销**。本地先动画面再落盘，失败自动回滚并把服务器原话弹出来；成功后提示「已改期 · 撤销」。
- **重复日程与超过 24 小时的日程暂不支持拖动改期**（提示去详情里编辑）：CalDAV 里整个系列是一个对象，而 update 只能改 master 的 DTSTART —— 独立评审实测「把某次实例的目标时间发过去」等于**重锚系列起点**（早于它的实例全丢、COUNT/UNTIL 语义被改、撤销也回不到原系列）。宁可不做，也不做半个数据事故。
- 几何算法全部抽成纯函数（`snapMinutes` / `slotFromEvent` / `moveSlot` / `slotFromDrag` / `resizeSlot` / `rangeOfSlot` / `conflictsForSlot` / `isRecurring`），新增 12 条单测**直接测发布文件里的实现**（跨天、跨月、越午夜、吸附、钳制、冲突判定、拖拽接线契约）。
- 交互细节（两轮独立评审后补的洞）：5px 阈值区分点击与拖动；**点事件不再冒泡去触发「新建日程」**（slot 是日列的子节点，此前点一下会同时弹详情与新建表单，拖完松手也会弹）；只认发起拖动的 `pointerId`；window 监听器**只在挂载时注册一次**并通过 ref 调最新实现（此前按渲染闭包挂/摘，卸载后残留的 `pointerup` 会替用户提交一次改期）；`buttons === 0` / 窗口失焦 / `Esc`（捕获阶段，不顺手关掉浮层面板）都回到原位；边缘自动滚动改用 **rAF 持续滚**并在滚动后重算落点。
- 落盘：改期请求**按 uid 串行 + 合并**（连按方向键只落最后一次）、跳过无效位移、带 15 秒超时；失败回滚后还会 reload 对账（超时可能已经写进去了）。
- 位移改成**日历日 + 墙钟分钟**运算：此前按毫秒加，DST 切换日会偏一小时（评审用 `TZ=America/New_York` 复现，中国时区看不见）；日末钳制也吸附到 15 分钟网格。
- **修一个渲染即崩的 P0**：焦点恢复的 `useEffect` 依赖数组引用了声明在后面的 `data`，TDZ 直接抛错、整个面板打不开（纯函数测试测不到，评审渲染才发现）。
- 明确取舍：拖动越过午夜**滚到次日**（与 Google 日历一致，也让幽灵块按 `slot.dayKey` 的日列渲染自洽），而不是硬钳在当天最后一刻。

## 0.7.0 (2026-09-19)

- **新增**：面板**记住上次用的视图**（月/周/议程，存 localStorage；隐私模式写不进去就退回「月」），下次打开不再固定跳回月视图。
- **新增**：周视图**默认落在 07:00**（半夜那几格基本没人看，但需要时还能往上滚，不裁剪任何事件）。
- **适配窄容器**：面板在设置页里比对话页浮层窄得多，现在用容器查询自适应 —— 窄的时候隐藏芯片里的时间前缀（让日程标题露出来）、隐藏重复的面板标题、收紧工具栏间距。
- **修复**：月视图的格子由 `<button>` 改为 `<div role="button" tabIndex=0>`。按钮不能嵌套按钮（芯片本身是按钮），一旦同格有多条日程，浏览器会把外层按钮提前闭合、把芯片挤成网格的兄弟节点；现在结构合法，键盘 Enter/空格仍可新建，并加了回归测试（月视图里不允许出现 `button`）。

## 0.6.0 (2026-09-19)

- **新增设置页日历面板**：月 / 周 / 议程三种视图；点日程开右侧详情（时间、时长、重复规则的人话、地点、备注、uid），可直接改标题时间、加重复、删除（二次确认）；新建支持全天 / 地点 / 备注 / RRULE；保存前做冲突检测。
- **新增对话页悬浮入口**：右下角 📅 小按钮点开同一个面板（非模态、Esc 关闭）。自绘 root 使用平台 seed 模块表里的 `react-dom/client`，控件优先用官方 `ui-primitives`（Button / Input / Checkbox / Modal / writeClipboard），老宿主缺这些时自动退回自绘控件，面板不会整块消失。
- **新增网页端后端** `/_dsh/dsh-calendar/settings`（status / list / create / update / delete）：与 dsh-email 设置路由同一套安全模型 —— 仅回环地址可达、Host 必须是 localhost 名（挡 DNS rebinding）、写操作要求 `application/json` 且校验 Origin / Sec-Fetch-Site、响应永不回显凭据。
- 参数校验复用工具层同一套断言（`assertIsoTime` / `assertTimeRange`），校验失败不打扰 CalDAV 服务器；为此把 `asRecord` / `optionalString` / `assertIsoTime` / `assertTimeRange` / `isoNoMillis` / `sortEvents` 变成共享导出，避免两处语义漂移。
- 未配置 CalDAV 时面板显示引导态与「查看示例」，不再只丢一条报错。
- **新增面板内连接配置**：面板工具栏的「连接设置」支持 Google / iCloud / Nextcloud / 自建四种服务商。填完先「测试连接」（真去列未来 30 天日程），通过才允许保存；保存时服务端还会再测一次 —— 因此「保存成功」等价于「这套凭据刚才真的连上了」，一个连不上的地址不会被写进配置。密码 / clientSecret / refreshToken 不回填到前端（placeholder 显示「已保存，留空不改」），留空即沿用已存值。
- 面板配置写入宿主 settings 命名空间 `dsh-calendar`（`src/settings.ts`）：**面板没填过的字段仍由 profile 的 `cordis.patch.yml` 兜底**，两份配置共存、老部署零迁移；宿主没有 settings 服务时面板自动退化为只读并说明原因。工具层改为「每次调用现取配置」（`CalendarConfigSource`），所以面板保存后无需重启。
- 后端新增 `connection` / `testConnection` / `saveConnection` 三个动作；新增依赖 `schemastery`。
- **修复**：宿主 settings 服务改为**懒接入**（每个请求前 `ctx.get('settings')`）。此前依赖 `ctx.inject(['settings'])` 子 fiber 的时序 —— 插件被重复 apply、或命名空间已被注册时它会静默失效，面板就永远停在「settings 服务不可用」。现在命名空间已被注册也不当作失败：值从 `describe()` 描述符读、写走 provider 的 `replace`，功能完全一致。
- **修复**：Nextcloud 表单缺 `username`（认证账号）字段，照原表单填完会报「未配置 username」（`user` 是用来拼 URL 的，认证用的是 `username`）。
- 连接设置表单补齐「怎么拿到这些值」：字段级小字提示 + 可展开的分步说明 + 外链（Google Cloud 凭据页 / OAuth Playground / Apple ID 设置），Nextcloud 的 `user` 与 `username` 也分别写了说明。测试 88 → 102 项。
- **新增 `scripts/google-oauth.mjs`**：一条命令换 Google refresh token —— 起一次性本地回环回调、自动打开浏览器、收到 code 后换 token 并打印；README（中英）的 Google 段改为用它，`files` 增加 `scripts` 让 npm 包内也带这份脚本。测试 102 → 106 项（含本地假令牌端点的全流程测试）。
- 该脚本随后加固：**clientId 自检**（拦下控制台列表里被截断显示的那串，避免拿到一张 Google 400 页）、**授权地址预检**（打开浏览器前先问一次 Google，400 就在终端把原因说清楚）、**PKCE（S256）**、以及回调端口的收尾（预检失败/超时/拒绝都不再留下监听）。测试 106 → 111 项。
- **新增兜底存储**：宿主没有 settings 服务、或命名空间注册失败且无人注册时，连接配置改存插件自己的文件 `$DSH_HOME/data/dsh-calendar/connection.json`（0600，与 dsh-email 的 token 文件同源），面板里会写明「存在哪个文件」而不是笼统一句「不可用」；`/connection` 也会带上 `settingsKind`（settings｜file）与 `settingsReason`，便于排查。
- 文案：兜底存储的说明降级为弹窗底部一行小字（不再是一块看起来像报错的灰条），并改正「密码存在 settings.yaml」的说法 —— 兜底生效时它其实存在 `connection.json`。
- **修复**：settings 命名空间改为**插件加载时同步注册**。此前是在请求处理里懒注册，而宿主的 `register` 内部会 `ctx.effect(...)`（需要插件的活动作用域），在请求上下文里会失败；失败又被吞掉，于是表现成「面板看着能用，一保存就报 `settings namespace "dsh-calendar" is not registered`」。现在注册发生在 apply 阶段，真实失败会以 `dsh-calendar: …` 警告打到终端；插件被重复 apply 时第二个实例不再注册、直接搭既有注册的车。
- **修复**：Windows 上打开浏览器改用 `rundll32 url.dll,FileProtocolHandler`。此前用 `cmd /c start <url>`，授权 URL 里的 `&` 被 cmd 当成命令分隔符，浏览器只收到第一段 —— Google 的表现是 `Required parameter is missing: response_type`（预检查不出来，因为脚本自己发的请求是完整的）。换 token 脚本改为**交互式**：直接敲 `node scripts/google-oauth.mjs`，它会依次问 clientId 与 clientSecret，并识别「把文档示例文字当值粘进来」这种情况。
- CI 增加 `node --check lib/client.js`（网页端源码不走 tsc，只能语法自检）。测试 79 → 88 项。

## 0.5.4 (2026-09-19)

- **修复**：①`calendar_update` 重建 VEVENT 会静默丢掉原事件的 ATTENDEE / ORGANIZER / EXDATE / STATUS / CATEGORIES / VALARM（改一次标题就删掉邀请人和提醒），现在改为在原始 VCALENDAR 上做字段级覆盖，并补齐 RFC 5545 必需的 VERSION / PRODID / UID / DTSTAMP；②RECURRENCE-ID 覆盖实例被忽略（被单独改期的实例按原时间+旧标题返回，或被 EXDATE 排掉后整条消失），现在建覆盖映射并在展开时替换对应实例；③`calendar_create` 返回本地拼的 uid 而忽略服务器 `Location`，导致 create 后 update 找不到事件（现在优先取 Location，缺失时回读确认），且 create 的 PUT body 补上 VERSION / PRODID / DTSTAMP。**优化**：重复事件展开预算耗尽时不再静默返回 0 条（DTSTART 在 2010 的每小时系列实测 680ms 且返回空），改为显式报错并提示缩小时间范围或补 COUNT/UNTIL；`calendar_search` 支持 `start` / `end` 并走 timeRange 查询（缺省用有界窗口），不再先整本下载再过滤。测试 68 → 79 项。

## 0.5.3 (2026-09-12)

- 复验官方 Harness 0.1.5-rc.1，更新整套同载与真实服务验证记录；运行时代码未变。

## 0.5.2 (2026-09-08)

- 补充官方 Harness 0.1.3-alpha.2 的安装、加载与真实 Google 工具调用验证，更新兼容性和 Node 版本要求；运行时代码与 0.5.0 相同。

## 0.5.1 (2026-09-08)

- 补充真实 Google OAuth/CalDAV 读取验证、`calendar.readonly` 与 `calendar` 范围对比及 Testing 刷新令牌到期说明；运行时代码与 0.5.0 相同。

## 0.5.0 (2026-09-07)

- 修复 Google CalDAV #2：新增 OAuth 凭据与环境变量配置、请求时刷新、取消与代理透传；健康检查区分 Basic/OAuth，修正误导的应用专用密码说明。保留其他服务的 Basic 认证。

## 0.4.0 (2026-08-26)

- 新增 `calendar_health` 自检（离线检查 CalDAV 端点与凭据配置，不验证连接）。

## 0.3.2 (2026-08-15)

- 修复 `calendar_update` 更新其他字段时丢失 `rrule` 的问题。
  - 更新与新建都会校验 `end >= start`，并拒绝 `2025-02-30` 这类不存在的日期。
  - `calendar_list` / `calendar_search` 输出按开始时间稳定排序；搜索 `limit` clamp 到 1-200。
  - CalDAV 客户端创建失败后清空缓存，下一次调用可自动重试，不再永久复用 rejected promise。

## 更早的改动

完整历史可查阅 [GitHub 提交记录](https://github.com/STARDUSTLC666/dsh-calendar/commits/main)。
