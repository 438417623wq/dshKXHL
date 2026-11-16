# dsh-remote-link

DSH 桌面端插件：把「手机连上这台电脑」做成一块可视化面板 —— **局域网 / 公网**两条
通道一屏看全、一键开隧道，配对码与二维码、谁连着、断开、换码。

![面板截图](docs/screenshot.png)

装上之后，DSH 左侧导航会多出一行「**远程接入**」。点进去就是上面这块面板：
不用再开命令行窗口跑连接器，也不用自己维护隧道。

---

## 它解决什么问题

DSH 的 webServer 只监听 `127.0.0.1`，而且它的 `host` 配置**明确拒绝通配地址**
（源码注释原话：绑定所有网卡等于把远程代码执行暴露到网络上）。这是有意的安全
边界，不该绕过。

所以手机在局域网里直接指过去一定连不上。这个插件在**本机回环之外再开一个
带配对门的口子**：

- 对外监听 `0.0.0.0:8765`（可改），把请求转发到 `127.0.0.1:<DSH 端口>`；
- 转发时把 `Host` 改回上游 authority，于是上游认为请求来自本机，它那套
  origin / cookie 校验原样通过 —— 一行都不用改 DSH；
- 没配对码的请求到不了上游（局域网里扫得到端口，但打不开会话）；
- WebSocket upgrade 一起透传（漏了这条就是「界面能开、一发消息就断」）。

![窄屏](docs/screenshot-narrow.png)

## 安装

前提：DSH 桌面端**至少启动过一次**（要先有 profile 目录），电脑上有 Node.js 18+。

```bash
git clone https://github.com/438417623wq/dshKXHL.git
cd dshKXHL
node scripts/install.mjs
```

Windows 也可以双击 `scripts\install.cmd`（它内部就是上面那条命令，末尾带 pause）。

安装器只做三件事，全部可逆：

1. 在 `~/.dsh/profiles/desktop/node_modules/` 下建一个指向本目录的链接
   （Windows 用 directory junction，不需要管理员权限）；
2. 在 profile 的 `package.json` 里登记 `dependencies["dsh-remote-link"]`；
3. 把它加进 `dsh.profile.bundles` —— **真正决定加不加载的是这一项**。

改动前会把清单备份成 `package.json.bak-<时间戳>`。

先看看它要改什么：

```bash
node scripts/install.mjs --dry-run
```

装完**完全退出 DSH 再打开**（关窗口不算）。

## 用起来

| 位置 | 作用 |
|---|---|
| 连接总览 | 手机 →（局域网 / 公网）→ 这台电脑 的拓扑；哪条通道是通的，那条线就亮着 |
| 「启动接入」 | 开始监听。启动后才有配对码与连接串 |
| 局域网卡 | 同一个 WiFi 用的连接串 + 二维码；多网卡时可切换「出口网卡」 |
| 公网卡 | 跨网络用的连接串 + 二维码；「开启公网隧道」一键起隧道 |
| 「用固定域名」 | 自己的具名隧道（cloudflared / ngrok / frp）指向本机端口后，把 https 域名填这里 |
| 「随接入服务自动开公网」 | 启动接入时顺带拉隧道；默认关（隧道不是人人都要） |
| 配对码 | 手机凭它换访问凭证，两条通道共用。`换一个` = 吊销所有已配对设备 |
| 已连接设备 | IP、机型浏览器、请求数、最后活跃。`断开`只断当前连接 |
| 端口 | 对外端口，默认 8765（避开 8080 常见占用与 DSH 自己的端口） |
| DSH 启动时自动开启 | 关掉则每次开机要手点一次；默认关 |
| 接入日志 | 最近 60 条：谁进来了、谁配对码错了、隧道起没起来、上游是否可达 |

### 手机侧

1. 手机和电脑连同一个 WiFi（电脑走热点、手机连热点也算同一个局域网）。
2. 电脑上启动接入服务，拿到二维码或连接串。
3. 手机打开 Kxxy：概览 → 远程控制 → 添加电脑 → **扫码连接**，对着电脑上的二维码扫一下。
   扫不到（反光/暗光）就点输入框把连接串整条粘进来，效果一样。
4. 连上后手机就落在 DSH 界面上，对话、会话、文件都能用。
5. 想下次免扫：断开回本机后，页面上会出现「下次自动连「这台电脑」？」，点**信任**即可。
   之后在同一个网络下打开 App 会直接进去（列表里每台设备也有一个「自动连」开关可随时关掉）。

> 二维码里带的是 `code`，谁拍到谁能连 —— 不要把二维码截图发到群里。换配对码即可吊销。

### 不在同一个网络怎么办

面板里「**公网 · 跨网络**」那张卡把这件事做成了一键：

1. 电脑上装一次 [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)
   —— 装到 PATH、常见安装位置，或直接丢进 `~/.dsh/bin/`，面板都会认出来；
2. 点「**开启公网隧道**」。插件会拉起 `cloudflared tunnel --url`，从它输出里抓住
   `https://xxx.trycloudflare.com`，当场生成二维码与连接串；
3. 手机在 4G 下扫这个码就能进。

隧道由插件托管：DSH 退出或插件卸载时一起收掉，不会留下孤儿进程。

| 通道 | 什么时候用 | 代价 |
|---|---|---|
| 局域网 | 手机和电脑在同一个 WiFi | 最快、不过第三方；换网络后地址会变 |
| 公网隧道 | 4G / 公司网 / 异地 | 多一跳 Cloudflare；**临时域名每次重启都变** |
| 固定域名 | 想一直用同一个地址 | 需要自己的具名隧道，把 https 域名填进「用固定域名」 |

> 别把 DSH 自己的端口暴露出去：它的登录凭证只认 `127.0.0.1`，外部直连只会 401，
> 而且没有配对门。要暴露的永远是本插件的那个端口。

**关于老安卓机的 WebView**：系统 WebView 可能停在 Chrome 10x，而 DSH 前端启动就要
`Promise.withResolvers` 这类新 API，表现是「界面出来了、工作区永远空、左下角一直
重新连接中」。连接器会给回源的 HTML 注入一层同源兼容脚本（`/__dshrl_compat.js`），
把 Chrome 104 → 137 的缺口补齐，DSH 前端本身一行都不用改。

## 排错

| 现象 | 原因 | 处理 |
|---|---|---|
| 导航里没有「远程接入」 | 没重启，或包没被加载 | 完全退出 DSH 再开；看启动日志有没有 `dsh-remote-link` 的报错 |
| 点启动提示端口被占用 | 8765 被别的程序占了 | 面板里换一个端口再启动 |
| 手机打开报「连不上本机的 DSH」 | DSH 没在跑，或上游不可达 | 面板「上游」那一行会显示 ✗；确认桌面端还开着 |
| 手机打开报「需要配对码」 | 连接串只复制了 IP，丢了 `?code=` | 复制整条连接串（面板上有「复制」按钮） |
| 昨天能连，今天不行 | 换过配对码，或 DSH 重启后端口变了 | 重新扫码 |
| 能进界面但对话不更新 | WebSocket 被中间设备拦了 | 换端口试；企业网络的代理常拦 upgrade |
| 打开是全屏一句 `dsh web authentication required; reopen the URL printed by dsh web.` | 上游没拿到会话 cookie（v0.1.x 的已知缺陷） | 升级到 **v0.2.0+**：插件会自动取本进程 launch token 并换会话；在面板「高级」里能看到「鉴权方式 / 上游会话」两行 |
| 面板「鉴权方式」显示「未取到」 | 这个 DSH 版本的 ConnectionService 没暴露 `authenticatedUrl` | 在「高级」里手工填一次 token，或回退到命令行连接器 |
| 断开后几秒又连上 | 配对凭证是整站一个，断开只是断 socket | 想彻底断开请「换一个」配对码 |
| 「在外网也能连」说未安装，但明明装了 | 可执行文件不在 PATH 里（Windows 服务模式安装、macOS 装的是 .app 包） | 面板会同时查常见安装路径；仍认不出就点「重新检测」，或用面板里的下载链接重装一次 |
| Tailscale 显示「未就绪」 | 装了但没登录，或后台服务没起来 | 打开 Tailscale 登录一次；地址是 `100.64.0.0/10` 段里的才认 |

自查（不依赖 DSH，68 项断言，会真起一个假上游走一遍配对门与转发）：

```bash
node scripts/selftest.mjs
```

## 卸载

```bash
node scripts/install.mjs --uninstall
```

会撤掉链接与两处登记，profile 回到装之前的样子（再重启 DSH）。

## 开发

产物 `lib/client.js` **已经提交进仓库**，所以使用者不需要 node_modules。
改代码的人：

```bash
npm install                 # 只有 esbuild 与 qrcode-generator
npm run build:client        # src/client/* → lib/client.js
npm run selftest            # host 反代 + client 槽位注册
node .preview/serve.mjs     # 本地预览面板（不打桩 DSH 也能看）
```

### 结构

```
lib/index.js      host 半边：RPC 端点 /api/remote-link + 状态与动作分派
lib/connector.js  接入服务本体：反代、配对门、WebSocket、设备台账
lib/compat.js     注入回源 HTML 的兼容层（旧 WebView 补丁，走同源脚本）
lib/tunnel-run.js 公网隧道托管：起停 cloudflared、解析临时域名、异常回收
lib/client.js     client 半边（构建产物）：侧栏行 + 主面板
src/client/       上面那半边的源码（手写 createElement，不用 JSX）
scripts/          安装器、构建、自测、预览
```

### 两个容易踩的坑（写给改这个插件的人）

1. **client bundle 的注册 id 必须等于 `package.json` 的 `name`。**
   宿主按加载行的包名建 client entry id，只认 `window.__ModuleLoader__.load({ id })`
   这一处注册。不一致时页面永远等不到 bundle，**而且没有任何报错**。
   `scripts/build-client.mjs` 会从产物里回读这个 id 并断言。

2. **`main` 槽的 `key` 必须等于 `sidebar.panellist` 的 `id`。**
   点侧栏那一行时宿主会 `layout.selectPanel(id)`，去 `main` 槽里按 key 找渲染体；
   对不上就是「未注册的 panel」。

## 已知边界

- 配对凭证是**整站一个** cookie，没有逐设备吊销的能力。「断开」只断当前 socket，
  浏览器几秒后会自己重连；真正的吊销手段是「换一个」配对码。
- 设备是按 `IP + User-Agent` 归并的，同一个 NAT 后面同型号手机可能被算成一台。
- 「断开」按远端 IP 批量断 socket，同一 NAT 后的多台设备会一起断。
- **鉴权靠 DSH 自己的 launch token**，插件调 `ctx.connection.authenticatedUrl()`
  自动取，然后用它向本机换一个签名 cookie 存在连接器内存里；手机侧拿不到 token，
  也拿不到上游 cookie。前提是那个 DSH 版本仍公开这个方法 —— 没有的话面板会显示
  「鉴权方式：未取到」，此时可在「高级」里手工填 token 兜底。
- 只支持 `http://` 上游 —— TLS 交给隧道负责，插件不碰证书。

## 更新日志

### 0.3.0

- **面板重做**：连接总览（手机 → 局域网/公网 → 电脑 的实时拓扑）、两张入口卡各带
  二维码、指标条、设备列表与时间线日志。全部跟随宿主明暗主题。
- **公网通道变成一键**：托管 `cloudflared` quick tunnel，自动解析临时域名；也支持
  填自己的固定域名（具名隧道 / ngrok / frp）。
- **局域网出口可选**：多网卡机器上指定用哪块网卡出地址。
- **配对码跨重启稳定**：落盘到 `~/.dsh/remote-link.json`，重启一次不再把所有已配对
  设备作废。
- **旧 WebView 兼容层**：注入 `/__dshrl_compat.js`，补 `Promise.withResolvers`、
  `AbortSignal.any` 等 Chrome 104 → 137 的缺口。
- 日志去噪：cloudflared 的联网自检不再刷屏，「域名就绪」只记一条。

### 0.2.2

- 面板探测本机已有的外网工具（Tailscale / cloudflared），只读地址、不代管进程。

## License

MIT
