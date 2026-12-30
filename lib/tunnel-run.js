/**
 * 公网隧道托管（Cloudflare quick tunnel）。
 *
 * ## 为什么这次「管」了
 *
 * 上一版这里只做探测：判断装没装、把命令贴给用户自己跑。理由写在旧的
 * `lib/tunnel.js` 顶部 —— 托管意味着要解析域名、管重启、随 DSH 退出清理。
 *
 * 实际用下来那条路是断的：用户在面板里看到「未就绪」，要他切到终端敲命令、
 * 再把打印出来的域名手抄回面板。面板存在的意义就是省掉这一步，所以这里把
 * 子进程管起来，代价（几十行状态机）是值得的。
 *
 * ## 边界
 *
 * - 只管 **quick tunnel**（`--url`，随机域名）。具名隧道要账号、要凭证文件，
 *   属于用户自己的基础设施，面板只留一个「手动填写公网地址」的入口。
 * - 进程随插件卸载 / DSH 退出一起结束。不留孤儿进程占着出口。
 * - 域名每次重启都变，这是 quick tunnel 的性质，面板上直说。
 *
 * @module dsh-remote-link/tunnel-run
 */

import { execFileSync, spawn } from 'node:child_process'
import { request as httpsRequest } from 'node:https'
import { createInterface } from 'node:readline'
import { join } from 'node:path'
import os from 'node:os'

/** cloudflared 打印的临时域名。形如 `https://xxx-yyy-zzz.trycloudflare.com`。 */
const URL_RE = /https:\/\/(?!api\.)[a-z0-9][a-z0-9-]*\.trycloudflare\.com(?=\s|\||$)/i

/** Domain assignment can precede actual registration by tens of seconds. */
const URL_TIMEOUT_MS = 75_000

export function checkPublicOrigin(origin, request=httpsRequest) {
  if (typeof origin!=='string' || !/^https:\/\/(?!api\.)[a-z0-9][a-z0-9-]{0,62}\.trycloudflare\.com$/i.test(origin)) throw new Error('只能检查当前临时隧道')
  return new Promise(resolve=>{
    let stage='域名解析'
    // Never send a pairing query, cookies, credentials or follow redirects.
    const req=request(origin+'/',{method:'HEAD',agent:false,signal:AbortSignal.timeout(9000)},res=>{
      res.resume()
      const status=res.statusCode
      if (status===401) resolve('本机经公网到达配对入口（未登录，401）。若手机仍超时，请确认扫码的是当前地址，并检查手机网络。')
      else if (status===502) resolve('公网返回 502：隧道无法访问本地接入服务，请检查接入服务和端口。')
      else if (status===530 || status===503) resolve(`Cloudflare 返回 ${status}，临时地址可能还未生效或已失效。请稍后再检查。`)
      else resolve(`公网返回 HTTP ${status}，未确认到达配对入口。请检查是否有中间登录页或网络限制。`)
    })
    req.on('socket',socket=>{
      socket.once('lookup',err=>{if(!err) stage='TCP 连接'})
      socket.once('connect',()=>{stage='HTTPS 握手'})
      socket.once('secureConnect',()=>{stage='等待公网响应'})
    })
    req.once('error',e=>{
      const cause=e.code==='ECONNRESET'?'连接被重置':/TIMEOUT|ABORT|TIMEDOUT/.test(e.code||'')?'超时':'失败'
      resolve(`本机${stage}：${cause}。请检查网络、DNS 或代理策略；手机网络的结果可能不同。`)
    })
    req.end()
  })
}

/** 日志环形缓冲上限（面板只用来解释「为什么没起来」）。 */
const MAX_LOG = 24

/** 各平台默认安装路径。光查 PATH 不够，见 lib/tunnel.js 的同名注释。 */
const DEFAULT_PATHS = {
  win32: [
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
  ],
  darwin: ['/opt/homebrew/bin/cloudflared', '/usr/local/bin/cloudflared'],
  linux: ['/usr/bin/cloudflared', '/usr/local/bin/cloudflared'],
}

/** 跑一条短命令，失败返回 null（绝不抛）。 */
function tryRun(bin, args) {
  try {
    return String(
      execFileSync(bin, args, {
        timeout: 2_000,
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true,
        encoding: 'utf8',
      }) || '',
    )
  } catch {
    return null
  }
}

/**
 * 定位 cloudflared。
 *
 * 查找顺序按「用户意图强度」排：显式配置 > 插件自带的 bin 目录 > PATH > 安装包默认位置。
 * 返回 `{ path, version }`，找不到返回 `null`。
 *
 * @param {string} [configured] 用户在配置里写的路径
 */
export function findCloudflared(configured = '') {
  const names = process.platform === 'win32' ? ['cloudflared.exe', 'cloudflared'] : ['cloudflared']
  const candidates = []

  if (configured) candidates.push(configured)
  // 插件自己的落点：面板上「自动下载」会把二进制放这儿，跟着 DSH 主目录走，
  // 不会被临时目录清理带走。
  for (const n of names) candidates.push(join(process.env.DSH_HOME || join(os.homedir(), '.dsh'), 'bin', n))
  for (const n of names) candidates.push(n) // 交给 PATH
  candidates.push(...(DEFAULT_PATHS[process.platform] ?? []))

  for (const bin of candidates) {
    // 一律用 `--version` 判定：PATH 里的裸名字 existsSync 不出来（不在 cwd），
    // 而配置里写死但已删除的路径必须能被跳过。
    const version = tryRun(bin, ['--version'])
    if (version) {
      const line = version.split(/\r?\n/).find((l) => l.trim()) || ''
      return { path: bin, version: line.replace(/^cloudflared version\s*/i, '').trim() }
    }
  }
  return null
}

/**
 * 托管一条 quick tunnel。
 *
 * 状态机：`idle → starting → running → idle`，任何异常进 `error`。
 * 调用方只需要读 `state()` 与几个回调。
 *
 * @param {object} options
 * @param {string} options.bin cloudflared 可执行文件
 * @param {number|(() => number)} options.port 回源端口（接入服务的对外端口）；传函数则每次现取
 * @param {(url: string) => void} [options.onUrl] 拿到域名
 * @param {(level: string, text: string) => void} [options.onEvent] 日志
 */
export function createTunnelRunner({ bin, port, onUrl, onEvent, launch=spawn, probe=checkPublicOrigin }) {
  /** 回源端口：允许传 getter —— 用户改端口后不必重建整个 runner。 */
  const readPort = () => (typeof port === 'function' ? Number(port()) : Number(port))

  let child = null
  let state = 'idle'
  let url = ''
  let error = ''
  let startedAt = 0
  let assigned = '', registered = false, diagnostic = ''
  let checking = null
  let timer = null
  let logs = []

  const log = (level, text) => {
    logs.push({ level, text, at: Date.now() })
    if (logs.length > MAX_LOG) logs.shift()
    onEvent?.(level, text)
  }

  function detach() {
    const old=child
    clearTimeout(timer)
    timer=null; child=null; registered=false; assigned=''; url=''; startedAt=0; checking=null; diagnostic=''
    return old
  }

  function watchRegistration(active) {
    if (timer) return
    timer=setTimeout(()=>{
      if (state!=='starting' || active!==child) return
      state='error'
      error=`75 秒内${assigned?'未完成 Cloudflare 连接注册':'没拿到临时域名'}：${lastProblem()}`
      log('error',error)
      detach()
      try { active.kill() } catch { /* process already exited */ }
    },URL_TIMEOUT_MS)
  }

  function onClose(code, signal) {
    const wasUrl = url
    detach()
    state = 'error'
    error = wasUrl
      ? `隧道已断开（退出码 ${code ?? signal ?? '?'}），重新开启会拿到新的临时域名`
      : `隧道没能建立（退出码 ${code ?? signal ?? '?'}）：${lastProblem()}`
    log('error', error)
  }

  /** 从最近的输出里挑一条最像原因的行，给用户看。 */
  function lastProblem() {
    for (let i = logs.length - 1; i >= 0; i--) {
      const t = logs[i].text
      if (/error|failed|blocked|refused|timeout|dial/i.test(t)) return t.slice(0, 160)
    }
    return '没有更多输出'
  }

  /**
   * 逐行扫描输出，抓临时域名。
   *
   * cloudflared 的日志噪音极大（版本横幅、TLS 曲线偏好、Settings dump、每 30 秒
   * 一次的心跳），全灌进面板日志会把真正有用的两条挤没。这里只留「有诊断价值」
   * 的行：错误类 + 隧道注册成功。
   */
  function scan(chunk) {
    for (const raw of String(chunk).split(/\r?\n/)) {
      const line = raw.trim()
      if (!line) continue
      // precheck / Connectivity 是 cloudflared 每次启动的联网自检：QUIC 通、TCP 被
      // 代理拦，它照样能起隧道，但会一口气刷七八行 FAIL 把面板日志淹掉。
      const noisy = /Settings:|curve preferences|Initial protocol|Thank you for trying|precheck|Connectivity|Allow outbound TCP/i.test(line)
      const useful = /error|failed|blocked|refused|warn|Registered tunnel connection/i.test(line)
      if (useful && !noisy) {
        const safe=line.replace(/https?:\/\/\S+/gi,'[地址]').replace(/(code|token|cookie|authorization)\s*[:=]\s*\S+/gi,'$1=[隐藏]')
        log(/error|failed|blocked|refused/i.test(line) ? 'warn' : 'info', safe.slice(0, 200))
      }
      const found = !/\b(?:ERR|error|failed)\b/i.test(line) && line.match(URL_RE)
      if (found && !assigned) assigned=found[0]
      if (/\bRegistered tunnel connection\b/i.test(line)) registered=true
      if (/\bUnregistered tunnel connection\b|all connections (?:failed|closed)|connection terminated/i.test(line)) {
        registered=false;url='';startedAt=0;state='starting';diagnostic='';checking=null
        watchRegistration(child)
      }
      if (assigned && registered && !url) {
        url = assigned
        state = 'running'
        startedAt = Date.now()
        clearTimeout(timer)
        timer = null
        log('info', 'Cloudflare 已注册连接，请使用当前二维码。')
        onUrl?.(url)
      }
    }
  }

  return {
    /** 启动。已在跑或正在起时是幂等的。 */
    start() {
      if (state === 'starting' || state === 'running') return { state, url }
      if (!bin) throw new Error('找不到 cloudflared，先安装或指定路径')
      const targetPort = readPort()
      if (!targetPort) throw new Error('接入服务没启动，隧道没有回源端口')

      detach()
      state = 'starting'
      error = ''
      url = ''
      logs = []
      log('info', `正在向 Cloudflare 申请临时域名（回源 127.0.0.1:${targetPort}）…`)

      child = launch(
        bin,
        // 不写 --protocol：cloudflared 默认先 QUIC，失败自动退 http2。
        // 硬指定 quic 会让「UDP 被拦但 TCP 通」的网络彻底起不来。
        ['tunnel', '--url', `http://127.0.0.1:${targetPort}`, '--no-autoupdate'],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
      )
      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')
      const active=child
      for (const stream of [active.stdout,active.stderr]) {
        const lines=createInterface({input:stream,crlfDelay:Infinity})
        lines.on('line',line=>{if (active===child) scan(line)})
      }
      active.on('error', (e) => {
        if(active!==child) return
        detach()
        state = 'error'
        error = `无法执行 cloudflared：${e.code || '启动失败'}`
        log('error', error)
      })
      active.on('close', (code,signal)=>{if(active===child) onClose(code,signal)})

      watchRegistration(active)

      return { state, url }
    },

    async check() {
      if (!child || !url || state!=='running') throw new Error('请等待临时隧道完成连接')
      if (checking) return checking
      const active=child, target=url
      const job=Promise.resolve().then(()=>probe(target)).then(text=>{
        if(child===active && target===url && job===checking) diagnostic=text
      }).finally(()=>{if(job===checking) checking=null})
      checking=job
      return job
    },

    stop() {
      const old=detach()
      state='idle';error=''
      if(!old) return
      try {
        // Windows 上 SIGTERM 不一定走得到，直接 TerminateProcess；POSIX 侧
        // cloudflared 收到 SIGTERM 会自己断开隧道，比 SIGKILL 干净。
        old.kill(process.platform === 'win32' ? undefined : 'SIGTERM')
      } catch {
        /* 忽略：进程已经退出 */
      }
      state = 'idle'
      url = ''
      log('info', '隧道已停止')
    },

    /** 当前状态快照（给面板轮询）。 */
    state() {
      return {
        state,
        url,
        error,
        startedAt,
        pid: child?.pid ?? 0,
        diagnostic, registering: !!assigned && !registered,
        recent: logs.slice(-6),
      }
    },

    /** 供自测：不杀进程，只把内部状态重置。 */
    _reset() {
      clearTimeout(timer)
      timer = null
      child = null
      state = 'idle'
      url = ''
      error = ''
      startedAt = 0
      detach()
      logs = []
    },
  }
}

/** 把用户手填的地址规整成 origin（去尾斜杠、补协议、拒掉明显不合法的东西）。 */
export function normalizeOrigin(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return ''
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  const parsed = new URL(withProto)
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('只支持 http / https 地址')
  // 只保留 origin：用户粘进来的多半是整条连接串，尾巴由客户端自己拼。
  return parsed.origin
}
