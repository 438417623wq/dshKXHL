/**
 * 「远程接入」面板（client 半边）。
 *
 * ## 它是什么
 *
 * 主导航里的一行 + 中央主面板的一整页：一条连接总览（手机 → 两条通道 → 这台
 * 电脑）、局域网与公网两张入口卡（各带二维码）、谁连着、配对码、接入日志。
 *
 * ## 两条通道的定位
 *
 * - **局域网**：同一个 WiFi 下最快，地址就是本机内网 IP，不经过任何第三方。
 * - **公网**：跨网络（4G / 别的 WiFi）时用，由 host 侧托管的 cloudflared
 *   quick tunnel 提供 HTTPS 入口。域名每次重启都变，面板上直说。
 *
 * 两者共用同一个接入服务与同一个配对码，区别只在「手机从哪个入口进来」。
 *
 * ## 槽位契约（两处必须成对）
 *
 * · `sidebar.panellist`：`id` 就是面板 id，点它宿主会 `layout.selectPanel(id)`；
 * · `main`：`key` 必须**等于**上面那个 id，否则点侧栏会「未注册的 panel」。
 *
 * ## 为什么不用 JSX
 *
 * 这个仓库刻意不引入构建链之外的编译步骤（用户拿到的是可直接安装的纯 JS
 * bundle）。用 `React.createElement` 手写，esbuild 只做打包不做转译。
 *
 * @module dsh-remote-link/client
 */

import * as React from 'react'

import { qrPath, qrSize } from './qr.js'
import { installStyles } from './styles.js'
import { installPhonePicker } from './phone-picker.js'

const h = React.createElement

/** 主导航与主面板共用的面板 id。 */
const PANEL_ID = 'remote-link'

/** 侧栏行顺序：排在官方那几项之后，不抢位置。 */
const SIDEBAR_ORDER = 900

// ── 小工具 ────────────────────────────────────────────────────────────────

/**
 * 建元素的小工具。
 *
 * 第二个参数可以是 props（`div('x', { style }, child)`），也可以直接是子节点。
 * React 元素本身也是对象，用 `$$typeof` 把它们区分开 —— 否则 `div('x', <Child/>)`
 * 会被当成 props 展开。
 */
function el(tag, cls, args) {
  let kids = args
  let props = { className: cls }
  const first = kids[0]
  if (kids.length > 0 && first && typeof first === 'object' && !Array.isArray(first) && first.$$typeof === undefined) {
    props = { className: cls, ...first }
    kids = kids.slice(1)
  }
  return h(tag, props, ...kids)
}

const div = (cls, ...kids) => el('div', cls, kids)
const span = (cls, ...kids) => el('span', cls, kids)

function btn(cls, props, ...kids) {
  return h('button', { type: 'button', className: cls, ...props }, ...kids)
}

/** 「3 分钟前」这种相对时间。 */
function ago(ts) {
  if (!ts) return '—'
  const diff = Date.now() - ts
  if (diff < 15_000) return '刚刚'
  if (diff < 60_000) return `${Math.floor(diff / 1000)} 秒前`
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return `${Math.floor(diff / 86_400_000)} 天前`
}

/** 时钟：`20:41:07`。 */
function clock(ts) {
  try {
    return new Date(ts).toLocaleTimeString('zh-CN', { hour12: false })
  } catch {
    return '--:--'
  }
}

/** 持续时长：`3 分 12 秒` / `1 小时 4 分`。 */
function duration(ms) {
  if (!ms || ms < 0) return '—'
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s} 秒`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} 分${s % 60 ? ` ${s % 60} 秒` : ''}`
  return `${Math.floor(m / 60)} 小时 ${m % 60} 分`
}

/** 把 UA 压成一句人话：`iPhone · Safari`。 */
function shortUA(ua) {
  if (!ua) return '未知设备'
  const device = /iPhone/i.test(ua)
    ? 'iPhone'
    : /iPad/i.test(ua)
      ? 'iPad'
      : /Android/i.test(ua)
        ? 'Android'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Macintosh|Mac OS X/i.test(ua)
            ? 'Mac'
            : /Linux/i.test(ua)
              ? 'Linux'
              : '未知设备'
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua) && !/Chromium/i.test(ua)
      ? 'Chrome'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Safari\//i.test(ua)
          ? 'Safari'
          : ''
  return browser ? `${device} · ${browser}` : device
}

/** 手机还是电脑 —— 决定设备行的小图标。 */
function isMobileUA(ua) {
  return /iPhone|iPad|Android|Mobile|HarmonyOS/i.test(ua || '')
}

/** 配对码分组显示，好念：`a1b2 c3d4`。 */
function groupCode(code) {
  if (!code) return ''
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code
}

/** 地址只显示主机部分，去掉协议和路径 —— 拓扑里放不下整条。 */
function hostOf(url) {
  if (!url) return ''
  try {
    return new URL(url).host
  } catch {
    return String(url).replace(/^https?:\/\//, '').split('/')[0]
  }
}

/** 复制到剪贴板：clipboard API 优先，不可用时退回 execCommand。 */
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  if (!ok) throw new Error('浏览器拒绝了复制')
}

// ── 图标 ──────────────────────────────────────────────────────────────────

/**
 * 侧栏行的图标：一块屏幕 + 一部手机。
 *
 * 只用 `currentColor`：宿主那一行是原生按钮，图标必须跟着主题色走。
 */
export function RemoteLinkIcon({ size = 16 } = {}) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
    h('rect', { x: 1.2, y: 2.4, width: 10.4, height: 7.4, rx: 1.4, stroke: 'currentColor', strokeWidth: 1.25 }),
    h('path', { d: 'M4.4 12.2h4.2', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round' }),
    h('rect', {
      x: 10.4,
      y: 7.6,
      width: 4.4,
      height: 6.6,
      rx: 1.2,
      fill: 'var(--dsw-alias-bg-layer-1, #17171a)',
      stroke: 'currentColor',
      strokeWidth: 1.25,
    }),
    h('path', { d: 'M11.9 12.6h1.4', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round' }),
  )
}

/** 拓扑里的手机。 */
function PhoneIcon({ size = 22 }) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
    h('rect', { x: 6.5, y: 2.5, width: 11, height: 19, rx: 2.6, stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M10.5 18.6h3', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
  )
}

/** 拓扑里的电脑。 */
function PcIcon({ size = 22 }) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
    h('rect', { x: 2.6, y: 4.2, width: 18.8, height: 11.6, rx: 2, stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M8.6 20.2h6.8M12 15.8v4.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
  )
}

/** 小盾牌：配对门禁的示意。 */
function ShieldIcon({ size = 13 }) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
    h('path', {
      d: 'M8 1.8 13 3.6v4.1c0 3-2.1 5.4-5 6.5-2.9-1.1-5-3.5-5-6.5V3.6L8 1.8Z',
      stroke: 'currentColor',
      strokeWidth: 1.2,
      strokeLinejoin: 'round',
    }),
    h('path', { d: 'M5.9 8.1 7.5 9.7l2.9-3', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }),
  )
}

// ── 组件 ──────────────────────────────────────────────────────────────────

function Card({ title, hint, hero }, ...children) {
  return div(
    `dshrl-card ${hero ? 'is-hero' : ''}`,
    title ? div('dshrl-card-head', span('dshrl-card-title', title), hint ? span('dshrl-card-hint', hint) : null) : null,
    ...children,
  )
}

function Row({ label, children, valueClass }) {
  return div(
    'dshrl-row',
    span('dshrl-row-label', label),
    h('span', { className: `dshrl-row-value ${valueClass || ''}` }, children),
  )
}

function Stat({ label, value, mono }) {
  return div('dshrl-stat', div('dshrl-stat-label', label), div(`dshrl-stat-value ${mono ? 'is-mono' : ''}`, value))
}

function Toggle({ on, onChange, disabled }) {
  return h('button', {
    type: 'button',
    className: `dshrl-toggle ${on ? 'is-on' : ''}`,
    role: 'switch',
    'aria-checked': on ? 'true' : 'false',
    disabled,
    onClick: () => onChange(!on),
  })
}

/** 一行链接：等宽小字 + 复制。 */
function LinkBar({ text, onCopy, placeholder }) {
  return div(
    'dshrl-link',
    span('dshrl-link-text', text || placeholder || '待生成'),
    text ? btn('dshrl-btn dshrl-btn-sm', { onClick: () => onCopy(text), title: '复制连接串' }, '复制') : null,
  )
}

/** 二维码；没有链接时显示虚线占位，保持两张卡高度接近。 */
function QrBox({ qr, placeholder }) {
  if (!qr) return div('dshrl-qr-ph', placeholder || '待生成')
  return div(
    'dshrl-qr',
    h(
      'svg',
      {
        viewBox: `0 0 ${qr.n} ${qr.n}`,
        shapeRendering: 'crispEdges',
        role: 'img',
        'aria-label': '配对二维码',
      },
      h('rect', { width: qr.n, height: qr.n, fill: '#fff' }),
      h('path', { d: qr.d, fill: '#000' }),
    ),
  )
}

/**
 * 连接拓扑。
 *
 * 两条通道各一行：左边标签、中间流动虚线、右边地址。线亮起来 = 这条通道能用。
 * 手机节点在「有设备在线」时才点亮，避免「服务开着但没人连」也显示成绿的。
 */
function Topo({ running, lan, publicNet, liveCount, authority }) {
  const lanOn = running && Boolean(lan?.link)
  const pubOn = Boolean(publicNet?.link)
  const row = (tag, on, isPub, value) =>
    div(
      `dshrl-linkrow ${on ? 'is-on' : ''} ${isPub ? 'is-pub' : ''}`,
      span('dshrl-linkrow-tag', tag),
      div('dshrl-line'),
      span(`dshrl-linkrow-val ${on ? 'is-on' : ''}`, value),
    )

  return div(
    'dshrl-topo',
    div(
      'dshrl-node',
      div(`dshrl-node-icon ${liveCount > 0 ? 'is-on' : ''}`, h(PhoneIcon)),
      div('dshrl-node-name', '手机'),
      div('dshrl-node-sub', liveCount > 0 ? `${liveCount} 台在线` : '未连接'),
    ),
    div(
      'dshrl-links',
      row('局域网', lanOn, false, lanOn ? `${lan.host || ''}` : '未开启'),
      row('公网', pubOn, true, pubOn ? hostOf(publicNet.link) : '未开启'),
    ),
    div(
      'dshrl-node',
      div(`dshrl-node-icon ${running ? 'is-on' : ''}`, h(PcIcon)),
      div('dshrl-node-name', '这台电脑'),
      div('dshrl-node-sub', authority || '—'),
    ),
  )
}

// ── 主组件 ────────────────────────────────────────────────────────────────

export function RemoteLinkPanel({ rpcCall }) {
  const rpcRef = React.useRef(rpcCall)
  rpcRef.current = rpcCall

  const [data, setData] = React.useState(null)
  const [error, setError] = React.useState(null)
  const [busy, setBusy] = React.useState(null)
  const [toast, setToast] = React.useState(null)
  const [portDraft, setPortDraft] = React.useState('')
  const [tokenDraft, setTokenDraft] = React.useState('')
  const [publicDraft, setPublicDraft] = React.useState('')
  const [cfDraft, setCfDraft] = React.useState('')
  const [manualOpen, setManualOpen] = React.useState(false)
  const [advanced, setAdvanced] = React.useState(false)

  const showToast = React.useCallback((text) => {
    setToast(text)
  }, [])

  React.useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 1900)
    return () => clearTimeout(timer)
  }, [toast])

  /** 轮询状态。只在页面可见时发请求 —— 后台标签页不该一直打主机。 */
  React.useEffect(() => {
    let alive = true
    let timer = 0

    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const next = await rpcRef.current('status')
          if (alive) {
            setData(next)
            setError(null)
          }
        } catch (e) {
          if (alive) setError(String(e?.message ?? e))
        }
      }
      if (alive) timer = setTimeout(tick, 3000)
    }

    tick()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])

  const run = React.useCallback(
    async (action, payload, successText) => {
      setBusy(action)
      try {
        const next = await rpcRef.current(action, payload)
        if (next) setData(next)
        setError(null)
        if (successText) showToast(successText)
      } catch (e) {
        setError(String(e?.message ?? e))
      } finally {
        setBusy(null)
      }
    },
    [showToast],
  )

  const onCopy = async (text) => {
    try {
      await copyText(text)
      showToast('连接串已复制')
    } catch (e) {
      showToast(`复制失败：${String(e?.message ?? e)}`)
    }
  }

  // ── 派生状态 ────────────────────────────────────────────────────────────
  // `data === null` 是「还没拿到第一份快照」，和「服务真的停了」必须分开显示：
  // 否则每次打开面板都会先闪一下「未启动」，看着像掉线了。
  const loading = data === null
  const running = Boolean(data?.running)
  const upstreamOk = data?.upstream?.ok
  const devices = data?.devices ?? []
  const liveCount = devices.filter((d) => d.live > 0).length

  const net = data?.net || {}
  // 旧版 host 没有 net 字段：回落到旧的 link / lan 结构，面板不至于整块空白。
  const lanNet = net.lan || { link: data?.link || '', host: data?.lan?.[0]?.address || '', addresses: data?.lan || [] }
  const pub = net.public || { link: '', mode: 'none', state: 'idle', error: '', auto: false }
  const cf = net.cloudflared || { installed: false, version: '', path: '' }

  const lanLink = running ? lanNet.link : ''
  const pubLink = running && pub.state !== 'starting' ? pub.link || '' : ''
  const tunnelState = pub.state || 'idle'

  const lanQr = React.useMemo(() => (lanLink ? { d: qrPath(lanLink), n: qrSize(lanLink) } : null), [lanLink])
  const pubQr = React.useMemo(() => (pubLink ? { d: qrPath(pubLink), n: qrSize(pubLink) } : null), [pubLink])

  const statusText = loading ? '读取中' : running ? (upstreamOk === false ? '上游未就绪' : '运行中') : '已停止'
  const statusClass = loading ? 'is-off' : running ? (upstreamOk === false ? 'is-err' : 'is-on') : 'is-off'
  const publicPill = loading ? '公网状态读取中' : tunnelState === 'starting' ? '公网连接中' : pubLink ? '公网已配置' : '仅局域网'

  const heroTitle = loading
    ? '正在读取接入状态…'
    : running
      ? pubLink
        ? '接入服务运行中'
        : '局域网已就绪'
      : '接入服务未启动'
  const heroDesc = loading
    ? '正在向本机接入服务查询状态，稍等一下。'
    : running
      ? `局域网 ${lanNet.host || '—'}:${data?.port ?? ''}${pubLink ? ` · 公网 ${hostOf(pubLink)}` : tunnelState==='starting' ? ' · 公网连接中' : ' · 公网未开启'}`
      : '启动后手机会从下面两个入口之一进来；DSH 本体仍然只监听本机回环。'

  const addresses = lanNet.addresses ?? []

  // ── 渲染 ────────────────────────────────────────────────────────────────
  return div(
    'dshrl-root',

    // ── 页头 ──
    div(
      'dshrl-head',
      div(
        'dshrl-head-main',
        h('h1', { className: 'dshrl-title' }, '远程接入'),
        h(
          'p',
          { className: 'dshrl-sub' },
          '同一 WiFi 走局域网，跨网络走公网隧道。两条路共用一份配对码，DSH 本体始终只听本机回环。',
        ),
      ),
      div(
        'dshrl-head-pills',
        div('dshrl-pill', span(`dshrl-dot ${statusClass}`), statusText),
        div(`dshrl-pill ${pubLink ? 'is-accent' : ''}`, span(`dshrl-dot ${pubLink ? 'is-on' : ''}`), publicPill),
      ),
    ),

    // ── 错误横幅 ──
    error
      ? div(
          'dshrl-banner',
          h('span', null, '⚠'),
          div('dshrl-banner-text', error),
          btn('dshrl-btn dshrl-btn-sm dshrl-btn-ghost', { onClick: () => setError(null) }, '知道了'),
        )
      : null,

    // ── 上游没起来时的提示 ──
    data && running && upstreamOk === false
      ? div(
          'dshrl-banner dshrl-banner-warn',
          h('span', null, '!'),
          div('dshrl-banner-text', '上游 DSH webServer 探测不到，手机打开会报 502。请确认 DSH 仍在运行。'),
        )
      : null,

    // ═══ 连接总览 ═══
    Card(
      {
        hero: true,
        hint: running && pub.startedAt ? `公网已运行 ${duration(Date.now() - pub.startedAt)}` : undefined,
        title: '连接总览',
      },
      div(
        'dshrl-hero-head',
        div(
          'dshrl-hero-text',
          div('dshrl-hero-title', heroTitle),
          div('dshrl-hero-desc', heroDesc),
        ),
        running
          ? btn(
              'dshrl-btn dshrl-btn-danger',
              { disabled: busy === 'stop', onClick: () => run('stop', {}, '已停止') },
              busy === 'stop' ? '停止中…' : '停止接入',
            )
          : btn(
              'dshrl-btn dshrl-btn-primary',
              { disabled: busy === 'start', onClick: () => run('start', {}, '已启动') },
              busy === 'start' ? '启动中…' : '启动接入',
            ),
      ),

      h(Topo, {
        running,
        lan: lanNet,
        publicNet: pub,
        liveCount,
        authority: data?.upstream?.authority || '',
      }),

      div(
        'dshrl-stats',
        h(Stat, { label: '对外端口', value: data?.port ?? '—', mono: true }),
        h(Stat, {
          label: '上游 DSH',
          value: upstreamOk ? '可达' : running ? '不可达' : '待启动',
        }),
        h(Stat, { label: '在线设备', value: `${liveCount} 台` }),
        h(Stat, {
          label: '公网通道',
          value: pubLink ? (pub.mode === 'manual' ? '固定域名' : '隧道') : '未开启',
        }),
      ),

      // 端口 + 自动启动
      div(
        'dshrl-hero-foot',
        div(
          'dshrl-foot-group',
          span('dshrl-foot-label', '对外端口'),
          h('input', {
            className: 'dshrl-input is-narrow',
            value: portDraft || String(data?.port ?? ''),
            inputMode: 'numeric',
            onChange: (e) => setPortDraft(e.target.value.replace(/[^\d]/g, '')),
            placeholder: String(data?.port ?? ''),
            'aria-label': '接入服务端口',
            title: '对外端口（1024–65535），改完点保存',
          }),
          btn(
            'dshrl-btn dshrl-btn-sm',
            {
              disabled: busy === 'setPort' || !portDraft || portDraft === String(data?.port ?? ''),
              onClick: () => {
                run('setPort', { port: Number(portDraft) }, '端口已更新')
                setPortDraft('')
              },
            },
            '保存',
          ),
        ),
        div(
          'dshrl-foot-group is-right',
          span('dshrl-foot-label', 'DSH 启动时自动开启'),
          h(Toggle, {
            on: Boolean(data?.autoStart),
            disabled: busy === 'setAutoStart',
            onChange: (next) => run('setAutoStart', { enabled: next }),
          }),
        ),
      ),
    ),

    // ═══ 两个入口 ═══
    div(
      'dshrl-grid-2',

      // ── 局域网 ──
      Card(
        {
          title: '局域网 · 同一个 WiFi',
          hint: addresses.length > 1 ? `${addresses.length} 块网卡` : '推荐',
        },
        div(
          'dshrl-entry',
          h(QrBox, { qr: lanQr, placeholder: running ? '局域网地址生成中' : '启动后显示' }),
          div(
            'dshrl-entry-body',
            div(
              'dshrl-entry-line',
              span(`dshrl-entry-state ${lanLink ? 'is-on' : ''}`, span(`dshrl-dot ${lanLink ? 'is-on' : ''}`), lanLink ? '可以扫码了' : running ? '等待配对码' : '未启动'),
            ),
            h(LinkBar, { text: lanLink, onCopy, placeholder: '启动接入服务后生成' }),
            addresses.length > 1
              ? div(
                  'dshrl-entry-line',
                  span('dshrl-entry-state', '出口网卡'),
                  h(
                    'select',
                    {
                      className: 'dshrl-select',
                      value: lanNet.host || '',
                      onChange: (e) => run('setLanHost', { host: e.target.value }),
                      'aria-label': '选择局域网出口地址',
                    },
                    ...addresses.map((a) => h('option', { key: a.address, value: a.address }, `${a.address} · ${a.iface}`)),
                  ),
                )
              : null,
            div(
              'dshrl-entry-note',
              '手机和电脑连同一个 WiFi（或都连同一个热点）。这条路不经过任何第三方，延迟最低；换路由器后地址会变。',
            ),
          ),
        ),
      ),

      // ── 公网 ──
      Card(
        {
          title: '公网 · 跨网络',
          hint: pubLink ? hostOf(pubLink) : cf.installed ? 'cloudflared 已安装' : '需要 cloudflared',
        },
        div(
          'dshrl-entry',
          h(QrBox, {
            qr: pubQr,
            placeholder: tunnelState === 'starting' ? '等待连接…' : '未开启公网',
          }),
          div(
            'dshrl-entry-body',
            div(
              'dshrl-entry-line',
              tunnelState === 'starting'
                ? span('dshrl-entry-state', h('span', { className: 'dshrl-spin' }), pub.registering ? '等待 Cloudflare 注册连接' : '正在申请临时域名')
                : span(
                    `dshrl-entry-state ${pubLink ? 'is-on' : ''} ${pub.error ? 'is-err' : ''}`,
                    span(`dshrl-dot ${pubLink ? 'is-on' : ''}`),
                    pubLink
                      ? pub.mode === 'manual'
                        ? '固定域名已配置'
                        : '隧道已注册'
                      : pub.error
                        ? '隧道没有起来'
                        : '未开启',
                  ),
            ),
            h(LinkBar, {
              text: pubLink,
              onCopy,
              placeholder: tunnelState === 'starting' ? '连接注册成功后显示地址…' : '开启隧道后生成',
            }),
            div(
              'dshrl-entry-actions',
              !running
                ? span('dshrl-entry-note', '先启动接入服务')
                : tunnelState === 'starting'
                  ? btn('dshrl-btn dshrl-btn-sm', { onClick: () => run('stopTunnel', {}, '已取消') }, '取消')
                  : pubLink && pub.mode === 'tunnel'
                    ? btn(
                        'dshrl-btn dshrl-btn-sm dshrl-btn-danger',
                        { disabled: busy === 'stopTunnel', onClick: () => run('stopTunnel', {}, '隧道已关闭') },
                        '关闭隧道',
                      )
                    : btn(
                        'dshrl-btn dshrl-btn-sm dshrl-btn-primary',
                        {
                          disabled: !cf.installed || busy === 'startTunnel',
                          onClick: () => run('startTunnel'),
                          title: cf.installed ? '通过 Cloudflare 申请一条临时隧道' : '没找到 cloudflared',
                        },
                        busy === 'startTunnel' ? '申请中…' : '开启公网隧道',
                      ),
              pubLink && pub.mode === 'tunnel' && btn('dshrl-btn dshrl-btn-sm', {disabled:!!busy, onClick:()=>run('checkTunnel')},busy==='checkTunnel'?'检查中…':'检查公网'),
              btn('dshrl-btn dshrl-btn-sm dshrl-btn-ghost', { onClick: () => setManualOpen((v) => !v) }, manualOpen ? '收起' : '用固定域名'),
            ),
            pubLink && pub.mode==='tunnel' && div(pub.diagnostic && !pub.diagnostic.includes('（未登录，401）') ? 'dshrl-entry-note dshrl-bad' : 'dshrl-entry-note',pub.diagnostic || '请重扫当前二维码，旧临时地址不再有效。「检查公网」只测试本机到临时域名，不发送配对码。'),
            pub.error ? div('dshrl-entry-note dshrl-bad', pub.error) : null,
            manualOpen
              ? div(
                  null,
                  div(
                    'dshrl-field',
                    { style: { marginTop: '2px' } },
                    h('input', {
                      className: 'dshrl-input',
                      value: publicDraft,
                      placeholder: pub.mode === 'manual' ? pub.origin : 'https://dsh.example.com',
                      onChange: (e) => setPublicDraft(e.target.value),
                    }),
                    btn(
                      'dshrl-btn dshrl-btn-sm',
                      {
                        disabled: busy === 'setPublicUrl',
                        onClick: () => {
                          run('setPublicUrl', { url: publicDraft }, publicDraft ? '公网地址已保存' : '已清除公网地址')
                          setPublicDraft('')
                        },
                      },
                      '保存',
                    ),
                  ),
                  div(
                    'dshrl-entry-note',
                    { style: { marginTop: '5px' } },
                    '具名隧道（cloudflared / ngrok / frp）已经指向本机端口的话，把它的 https 域名填这里，照样生成二维码。',
                  ),
                )
              : div(
                  'dshrl-entry-note',
                  cf.installed
                    ? `隧道地址每次重启都会变（临时域名）。cloudflared ${String(cf.version || '').split(/\s+/)[0]}`
                    : '没找到 cloudflared：装一个就能一键开隧道，或用「固定域名」填自己的地址。',
                ),
            div(
              'dshrl-switch',
              div(
                'dshrl-switch-text',
                div(null, '随接入服务自动开公网'),
                div('dshrl-switch-desc', '启动接入时顺带申请一条隧道'),
              ),
              h(Toggle, {
                on: Boolean(pub.auto),
                disabled: busy === 'setAutoTunnel',
                onChange: (next) => run('setAutoTunnel', { enabled: next }),
              }),
            ),
          ),
        ),
      ),
    ),

    // ═══ 下半区 ═══
    div(
      'dshrl-grid',

      // ── 左：设备 + 配对码 ──
      div(
        'dshrl-col',
        Card(
          { title: '已连接设备', hint: devices.length ? `${liveCount} 台活跃 / ${devices.length} 台记录` : '' },
          devices.length === 0
            ? div('dshrl-empty', running ? '还没有设备接入。手机打开上面的连接串就会出现在这里。' : '启动接入服务后再看。')
            : div(
                'dshrl-devs',
                ...devices.map((d) =>
                  div(
                    `dshrl-dev ${d.live > 0 ? 'is-live' : ''}`,
                    div('dshrl-dev-avatar', h(isMobileUA(d.ua) ? PhoneIcon : PcIcon, { size: 17 })),
                    div(
                      'dshrl-dev-main',
                      div(
                        'dshrl-dev-name',
                        span(null, d.ip),
                        d.live > 0 ? span('dshrl-badge is-live', `${d.live} 条连接`) : span('dshrl-badge', '空闲'),
                      ),
                      div('dshrl-dev-meta', `${shortUA(d.ua)} · 请求 ${d.requests} · 最后活跃 ${ago(d.lastSeen)}`),
                    ),
                    btn(
                      'dshrl-btn dshrl-btn-sm',
                      {
                        title: '只断开当前连接；浏览器通常会在几秒内自动重连',
                        disabled: busy === 'kick',
                        onClick: () => run('kick', { key: d.key }, '已断开该设备的连接'),
                      },
                      '断开',
                    ),
                  ),
                ),
              ),
        ),

        Card(
          { title: '配对码', hint: running ? '手机凭它换到访问凭证' : '启动后生成' },
          div(
            'dshrl-code-row',
            span(`dshrl-code-big ${running ? '' : 'is-muted'}`, running ? groupCode(data?.code) : '尚未启动'),
            running
              ? btn(
                  'dshrl-btn dshrl-btn-sm dshrl-btn-danger',
                  {
                    disabled: busy === 'regenerate',
                    onClick: () => {
                      if (!window.confirm('换一个配对码？已经连上的手机会全部断开，需要重新粘贴新连接串。')) return
                      run('regenerate', {}, '配对码已更换')
                    },
                  },
                  '换一个',
                )
              : null,
            running
              ? span(
                  'dshrl-entry-state',
                  { style: { marginLeft: 'auto' } },
                  h(ShieldIcon),
                  '局域网 + 公网共用',
                )
              : null,
          ),
          running
            ? div(
                'dshrl-entry-note',
                { style: { marginTop: '8px' } },
                '换码等于吊销所有已配对设备 —— 配对凭证是整站一个，不能只踢一台。',
              )
            : null,
        ),
      ),

      // ── 右：日志 + 高级 ──
      div(
        'dshrl-col',
        Card(
          { title: '接入日志', hint: data?.events?.length ? `${data.events.length} 条` : '' },
          data?.events?.length
            ? div(
                'dshrl-events',
                ...data.events.map((ev, i) =>
                  div(
                    'dshrl-event',
                    { key: `${ev.at}-${i}` },
                    span(`dshrl-event-dot ${ev.level === 'error' ? 'is-error' : ev.level === 'warn' ? 'is-warn' : ''}`),
                    span('dshrl-event-time', clock(ev.at)),
                    span(
                      `dshrl-event-text ${ev.level === 'error' ? 'is-error' : ev.level === 'warn' ? 'is-warn' : ''}`,
                      ev.text,
                    ),
                  ),
                ),
              )
            : div('dshrl-empty', '还没有事件。'),
          data?.events?.length
            ? div(
                'div',
                { style: { marginTop: '8px' } },
                btn('dshrl-btn dshrl-btn-sm dshrl-btn-ghost', { disabled: busy === 'clearEvents', onClick: () => run('clearEvents') }, '清空'),
              )
            : null,
        ),

        Card(
          { title: '高级' },
          advanced
            ? div(
                null,
                h(
                  Row,
                  { label: '鉴权方式' },
                  data?.tokenSource === 'launch'
                    ? '本机 launch token（自动）'
                    : data?.tokenSource === 'manual'
                      ? '手工填写'
                      : '未取到 —— 手机会看到 401',
                ),
                h(Row, { label: '上游会话' }, data?.hasSession ? '已建立' : data?.hasToken ? '首次访问时自动换取' : '不可用'),
                h(Row, { label: 'cloudflared' }, cf.installed ? cf.version || '已安装' : '未安装'),
                h(Row, { label: '插件版本' }, data?.version || '—'),
                h(Row, { label: '运行环境' }, data?.node || '—'),

                div(
                  'dshrl-entry-note',
                  { style: { marginTop: '10px' } },
                  '鉴权是自动的：插件向 DSH 取本进程的 launch token，连接器用它换一个会话 cookie，手机侧全程看不到 token。只有自动取不到时才需要手工填。',
                ),
                div(
                  'dshrl-field',
                  { style: { marginTop: '7px' } },
                  h('input', {
                    className: 'dshrl-input',
                    value: tokenDraft,
                    placeholder: data?.tokenSource === 'manual' ? '已手工指定（留空改回自动）' : '自动获取中，通常不需要填',
                    onChange: (e) => setTokenDraft(e.target.value),
                  }),
                  btn(
                    'dshrl-btn dshrl-btn-sm',
                    {
                      disabled: busy === 'setToken',
                      onClick: () => {
                        run('setToken', { token: tokenDraft }, tokenDraft ? 'token 已保存' : 'token 已清除')
                        setTokenDraft('')
                      },
                    },
                    '保存',
                  ),
                ),
                div(
                  'dshrl-field',
                  { style: { marginTop: '7px' } },
                  h('input', {
                    className: 'dshrl-input',
                    value: cfDraft,
                    placeholder: cf.path || 'cloudflared 路径（留空自动探测）',
                    onChange: (e) => setCfDraft(e.target.value),
                  }),
                  btn(
                    'dshrl-btn dshrl-btn-sm',
                    {
                      disabled: busy === 'setCloudflaredPath',
                      onClick: () => {
                        run('setCloudflaredPath', { path: cfDraft }, '路径已保存')
                        setCfDraft('')
                      },
                    },
                    '保存',
                  ),
                ),
              )
            : btn('dshrl-btn dshrl-btn-sm', { onClick: () => setAdvanced(true) }, '展开'),
        ),
      ),
    ),

    // ── toast ──
    toast ? div('dshrl-toast', toast) : null,
  )
}

// ── 插件入口 ──────────────────────────────────────────────────────────────

export const name = 'dsh-remote-link-client'

/**
 * inject 声明。
 *
 * `slots` 是槽位服务本身；`connection` 用来发 RPC。两者都是宿主公开服务，
 * 缺任何一个插件都无法工作，因此是硬依赖（而非 `ctx.inject` 软取）。
 */
export const inject = ['slots', 'connection']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  installPhonePicker(ctx, React)
  ctx.effect(() => installStyles(), 'dsh-remote-link: 注入样式')

  const rpcCall = async (method, payload, signal) => {
    const raw = await ctx.connection.rpc.call('/api', 'remote-link', { method, payload }, signal)
    if (raw?.ok === true) return raw.value
    if (raw?.ok === false) {
      const err = new Error(raw.error?.message || '远程接入请求失败')
      err.code = raw.error?.code
      throw err
    }
    return raw
  }

  // 主面板渲染体：`key` 必须与侧栏行的 `id` 一致。
  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        inject: () => ({ rpcCall }),
      },
      RemoteLinkPanel,
    ),
  )

  // 主导航里的那一行。渲染体是图标，标签由 `label` 提供。
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: SIDEBAR_ORDER,
        label: () => '远程接入',
      },
      RemoteLinkIcon,
    ),
  )
}
