// A separate, opt-in directory picker. A connector link is NOT a disk grant.
import { execFile } from 'node:child_process'
import { createPublicKey, randomBytes, randomInt, verify } from 'node:crypto'
import { lstat, opendir, realpath } from 'node:fs/promises'
import { win32 } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const PAGE = 160
const TTL = 8 * 60 * 60 * 1000
const fail = code => { throw new Error(code) }

// Only fixed scripts are used. No request text or directory name is sent to PowerShell.
async function windows(script, signal, timeout, code='') {
  if (process.platform !== 'win32') fail('unsupported')
  const root = process.env.SystemRoot
  const exe = win32.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const {stdout} = await run(exe, ['-NoLogo','-NoProfile','-NonInteractive','-Command',script], {
    env:{SystemRoot:root, WINDIR:root, RL_DISPLAY:code}, windowsHide:true, timeout, signal, maxBuffer:4096,
  })
  return stdout.trim()
}

async function confirmOnPc(code, signal, remember) {
  const scope = remember
    ? '绑定此浏览器 7 天？此后它可在手机确认后浏览所有本地盘和移动盘的文件夹名称，每次最长 8 小时。停止接入、换码或重启服务即可撤销。'
    : '允许此页面浏览所有本地盘和移动盘的文件夹名称 8 小时？'
  const answer = await windows(`$ErrorActionPreference='Stop'
    $text='仅当手机上显示相同编号时才允许：' + $env:RL_DISPLAY + [Environment]::NewLine +
      '${scope}' + [Environment]::NewLine +
      '此选择器不提供文件读取或写入。只在可信网络使用；未知请求请选择“否”。'
    $dialog=New-Object -ComObject WScript.Shell
    $dialog.Popup($text,60,'DSH · 磁盘浏览授权',292)`, signal, 65000, code)
  return answer === '6' // Yes/No, default No. Timeout or closed window is not approval.
}

export async function localDrives(signal) {
  const result = await windows(`$ErrorActionPreference='Stop'
    foreach($d in [System.IO.DriveInfo]::GetDrives()) {
      if([int]$d.DriveType -in 2,3,5,6 -and $d.IsReady){$d.Name}
    }`, signal, 6500)
  return [...new Set(result.toUpperCase().split(/\s+/).filter(s=>/^[A-Z]:\\$/.test(s)))].sort()
}

export function validateDrivePath(p, drives) {
  if (typeof p !== 'string' || p.length > 4096 || !drives.includes(p.slice(0,3)) || !/^[A-Z]:\\/.test(p)) fail('invalid')
  const parts = p.length===3 ? [] : p.slice(3).split('\\')
  if (parts.some(part=>!part || /[. ]$|[\x00-\x1f<>:"/|?*]/.test(part) || /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(part))) fail('invalid')
  return parts
}

export async function listLevel(path, drives, offset, signal, fs={lstat,realpath,opendir}) {
  const parts = validateDrivePath(path, drives)
  if (!Number.isSafeInteger(offset) || offset<0 || offset>1000000) fail('invalid')
  let current = path.slice(0,3)
  // Never traverse a junction (including one in a pasted parent path) to another volume or UNC share.
  for (const part of parts) {
    signal.throwIfAborted()
    current = win32.join(current,part)
    const stat = await fs.lstat(current)
    if (!stat.isDirectory() || stat.isSymbolicLink()) fail('restricted')
  }
  if ((await fs.realpath(path)).toLowerCase() !== path.toLowerCase()) fail('restricted')
  const rows = []
  let seen = 0
  for await (const entry of await fs.opendir(path)) {
    signal.throwIfAborted()
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue
    if (seen++ < offset) continue
    if (rows.length === PAGE) return {rows, next:offset + PAGE}
    rows.push(entry.name)
  }
  return {rows, next:null}
}

export function createDriveAccess({confirm=confirmOnPc, disks=localDrives, read=listLevel, now=Date.now}={}) {
  const leases = new Map()
  // Only public keys explicitly approved on this PC. Never restore trust from the client.
  const trusted = new Map()
  const trustTime = 7*24*60*60*1000
  function publicKey(device) {
    if (typeof device!=='string' || !/^[A-Za-z0-9+/]{87}=$/.test(device)) fail('invalid')
    const raw=Buffer.from(device,'base64')
    if (raw.length!==65 || raw[0]!==4 || raw.toString('base64')!==device) fail('invalid')
    return createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:raw.subarray(1,33).toString('base64url'),y:raw.subarray(33).toString('base64url')}})
  }
  let nextPrompt = 0
  function remove(key) {
    const item = leases.get(key)
    leases.delete(key)
    item?.controller.abort()
  }
  function clear() { trusted.clear(); for (const key of leases.keys()) remove(key) }
  function current(key,peer) {
    const item = leases.get(key)
    if (!item || item.until <= now() || item.peer !== peer) fail('expired')
    return item
  }
  async function action(peer, data) {
    if (!peer || typeof peer !== 'string') fail('denied')
    for (const [k,v] of leases) if (v.until <= now()) remove(k)
    for (const [id,v] of trusted) if (v.until <= now()) trusted.delete(id)
    if (data.action==='known') return {known:trusted.has(data.device)}
    if (data.action==='challenge') {
      const device=trusted.get(data.device)
      if (!device) fail('unbound')
      device.challenge={peer,until:now()+60000,text:'dsh-remote-link:read-folders:v1:'+randomBytes(32).toString('hex')}
      return {text:device.challenge.text}
    }
    if (data.action==='unlock') {
      const device=trusted.get(data.device)
      const challenge=device?.challenge
      if (!challenge || challenge.peer!==peer || challenge.until<=now()) fail('unbound')
      delete device.challenge
      if (typeof data.signature!=='string' || data.signature.length!==88 || !verify('sha256',Buffer.from(challenge.text),
        {key:device.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(data.signature,'base64'))) fail('denied')
      if (leases.size>=8) fail('busy')
      const key=randomBytes(32).toString('hex')
      const until=Math.min(now()+TTL,device.until)
      leases.set(key,{peer,controller:new AbortController(),state:'granted',until,device:data.device})
      return {key,remaining:until-now(),trusted:true}
    }
    if (data.action==='request') {
      if (now()<nextPrompt || leases.size >= 8 || [...leases.values()].some(v=>v.state==='pending')) fail('busy')
      const binding=data.device===undefined ? null : publicKey(data.device)
      if (binding && trusted.size>=8 && !trusted.has(data.device)) fail('busy')
      nextPrompt = now()+15000
      const key = randomBytes(32).toString('hex')
      const code = String(randomInt(100000,1000000))
      const item = {peer, controller:new AbortController(), state:'pending', until:now()+70000}
      leases.set(key,item)
      Promise.resolve().then(()=>confirm(code,item.controller.signal,!!binding)).then(ok=>{
        if (item.controller.signal.aborted || item.until<=now()) return
        item.state = ok===true ? 'granted' : 'denied'
        if (ok===true) {
          item.until=now()+TTL
          if (binding) {
            item.device=data.device
            trusted.set(data.device,{publicKey:binding,until:now()+trustTime})
          }
        }
      }).catch(()=>{item.state='unavailable'})
      return { key, code }
    }
    const item=current(data.key,peer)
    if (data.action==='release') {remove(data.key);return {state:'locked'}}
    if (data.action==='status') return {state:item.state, remaining:item.until-now(), trusted:!!item.device}
    if (item.state!=='granted') fail('denied')
    if (data.action==='forget' && item.device) {
      trusted.delete(item.device)
      for (const [key,v] of leases) if (v.device===item.device) remove(key)
      return {state:'locked'}
    }
    if (data.action!=='list' || item.reading) fail('busy')
    item.reading=true
    try {
      const signal=item.controller.signal
      // Re-enumerate at the root; a short cache avoids spawning a process at every tap.
      if (!data.path || !item.drives || item.refreshAt<=now()) {
        item.drives=await disks(signal)
        item.refreshAt=now()+15000
      }
      current(data.key,peer)
      const result=data.path==='' ? {rows:item.drives,next:null} : await read(data.path,item.drives,data.offset??0,signal)
      current(data.key,peer)
      return result
    } finally {item.reading=false}
  }
  return {action,clear}
}

export function installDrives(ctx, isRunning) {
  const access=createDriveAccess()
  const unregister=ctx.webServer.register({kind:'exact',path:'/remote-link/folders',auth:'required',
    async handler(req,res,peer) {
      function reply(status,body) {
        if (res.destroyed) return
        res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'})
        res.end(JSON.stringify(body))
      }
      if (!isRunning() || peer?.principal?.kind!=='owner' || peer.signal?.aborted || req.method!=='POST' ||
        req.headers['x-rl-picker']!=='1' || req.headers['content-type']!=='application/json' ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return reply(403,{error:'denied'})
      try {
        let size=0
        const chunks=[]
        for await (const chunk of req) {
          size+=chunk.length
          if (size>16384) return reply(413,{error:'invalid'})
          chunks.push(chunk)
        }
        const data=JSON.parse(Buffer.concat(chunks).toString('utf8'))
        const result=await access.action(peer.id,data)
        if (!isRunning() || peer.signal?.aborted) return reply(403,{error:'expired'})
        reply(200,result)
      } catch(e) {
        const reason=['denied','expired','invalid','restricted','unsupported','busy','unbound'].includes(e.message) ? e.message : 'unavailable'
        reply(400,{error:reason})
      }
    },
  })
  return {clear:access.clear,dispose(){access.clear();unregister()}}
}
