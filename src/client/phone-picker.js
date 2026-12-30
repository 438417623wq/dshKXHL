// Open workspaces are already listed in the sidebar. Only show folder sources here.
export const pickerTabs = ['drives', 'favorites', 'recent']
export function remotePickerNeeded(location, backend) {
  if (backend?.kind !== 'native' || !/^https?:$/.test(location?.protocol)) return false
  const host = location.hostname.toLowerCase().replace(/\.$/, '')
  return !!host && !/^(localhost|127\..*|\[::1\])$/.test(host)
}

export function localDirectory(text) {
  const p = text.trim().replaceAll('/', '\\')
  if (!/^[a-z]:\\/i.test(p) || /[\x00-\x1f<>:"|?*]/.test(p.slice(2))) return ''
  const parts = p.slice(3).split('\\').filter(Boolean)
  if (parts.some(s => /[. ]$/.test(s) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s))) return ''
  return p[0].toUpperCase() + ':\\' + parts.join('\\')
}

export function folderRoot(items, path) {
  const target = localDirectory(path).toLowerCase()
  if (!target) return undefined
  return items.filter(w => {
    const base = localDirectory(w.path).toLowerCase()
    return base && (target === base || target.startsWith(base.replace(/\\$/, '') + '\\'))
  }).sort((a,b) => b.path.length - a.path.length)[0]
}

export async function readFolders(list, session, path, signal) {
  const result = await list(session, { path }, signal)
  if (signal.aborted) return null
  if (!result?.ok || !Array.isArray(result.value?.entries)) throw new Error(result?.error?.code || 'unavailable')
  const rows = result.value.entries.filter(row => row.type === 'directory' && row.name && !/[\\/]/.test(row.name))
    .map(row => ({ title: row.name, path: localDirectory(path + '\\' + row.name) }))
    .filter(row => row.path).sort((a,b) => a.title.localeCompare(b.title, undefined, { numeric: true }))
  return { rows, truncated: !!result.value.truncated }
}

export function diskParent(path) {
  const clean = localDirectory(path)
  return clean.length>3 ? clean.slice(0,Math.max(3,clean.lastIndexOf('\\'))) : ''
}

export function driveRows(path, names) {
  return names.map(name=>({title:name,path:localDirectory(path ? path+'\\'+name : name)}))
    .filter(r=>r.path && diskParent(r.path)===path)
    .sort((a,b)=>a.title.localeCompare(b.title,undefined,{numeric:true}))
}

export function supportsPhoneTrust(env) {
  try { return !!(env.location?.protocol==='https:' && env.isSecureContext && env.indexedDB && env.crypto?.subtle) }
  catch { return false }
}

// IndexedDB structured-clones a non-exportable CryptoKey. No login token or lease is persisted.
async function browserIdentity(create=false) {
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('dsh-remote-link-drive-identity',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('keys')
    req.onerror=req.onblocked=()=>reject(new Error('storage'))
    req.onsuccess=()=>resolve(req.result)
  })
  try {
    const transact=pair=>new Promise((resolve,reject)=>{
      const tx=db.transaction('keys',pair?'readwrite':'readonly')
      const store=tx.objectStore('keys')
      const op=pair ? store.add(pair,'device') : store.get('device')
      tx.oncomplete=()=>resolve(op.result)
      tx.onabort=()=>reject(new Error('storage'))
    })
    let pair=await transact()
    if (!pair && create) {
      const fresh=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
      await transact(fresh)
      pair=await transact()
    }
    if (!pair) return null
    if (pair.privateKey.extractable) throw new Error('storage')
    const raw=await crypto.subtle.exportKey('raw',pair.publicKey)
    return {device:btoa(String.fromCharCode(...new Uint8Array(raw))),privateKey:pair.privateKey}
  } finally { db.close() }
}

export async function signDriveChallenge(privateKey, text, subtle=crypto.subtle) {
  if (!/^dsh-remote-link:read-folders:v1:[a-f0-9]{64}$/.test(text)) throw new Error('invalid')
  const signature=await subtle.sign({name:'ECDSA',hash:'SHA-256'},privateKey,new TextEncoder().encode(text))
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}

async function diskCall(action, key, path='', offset=0, signal, identity={}) {
  const call = new AbortController()
  const abort = () => call.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort',abort,{once:true})
  const timer = setTimeout(abort,12000)
  try {
    const response = await fetch(new URL('/remote-link/folders',location.origin), {
      method:'POST',redirect:'error',mode:'same-origin',credentials:'same-origin',cache:'no-store',signal:call.signal,
      headers:{'Content-Type':'application/json','X-RL-Picker':'1'},body:JSON.stringify({action,key,path,offset,device:identity.device,signature:identity.signature}),
    })
    const data = await response.json()
    if (!response.ok || data.error) throw new Error(data.error || 'unavailable')
    return data
  } finally { clearTimeout(timer);signal?.removeEventListener('abort',abort) }
}

export function installPhonePicker(ctx, React) {
  if (!remotePickerNeeded(globalThis.location, globalThis.__DSH_DIRECTORY_PICKER_BACKEND__)) return
  const h = React.createElement
  const ns = 'remote-link-folders'
  const zh = {
    title:'选择电脑文件夹', up:'上一级', path:'输入电脑上的完整路径', go:'前往',
    search:'筛选当前列表', favorites:'收藏', recent:'最近选择', add:'收藏当前目录', remove:'取消收藏',
    empty:'没有匹配的文件夹', none:'这里没有子文件夹，可以选择当前目录。', loading:'正在读取文件夹…',
    unavailable:'无法读取该目录，请确认电脑已连接，且当前会话有访问权限。',
    limit:'列表已截断，可输入完整路径定位。', invalid:'请输入本地绝对路径，例如 E:\\项目\\游戏。',
    noFavorites:'进入文件夹后点 ☆，即可在这里快捷访问。', noRecent:'选过的文件夹会显示在这里。',
    drives:'磁盘', request:'申请浏览磁盘', lock:'结束授权', requesting:'正在申请…', more:'加载更多文件夹', refresh:'刷新',
    info:'临时授权仅本页有效，最长 8 小时。请在可信网络使用。',
    check:'正在检查浏览器绑定…', bind:'首次绑定 · 电脑确认', once:'仅本次授权', unlock:'在手机上确认', forget:'解除绑定',
    bindHint:'绑定后，7 天内使用相同 HTTPS 地址和浏览器，只需手机确认。停止接入、换码或重启插件会解除绑定。',
    insecure:'当前连接不支持记住设备。请使用固定 HTTPS 地址和支持安全存储的浏览器，或申请本次电脑授权。',
    trusted:'此浏览器已绑定，无需再操作电脑。', ask:'允许本页浏览电脑本地盘及移动盘的文件夹名称吗？本次最长 8 小时。',
    forgetAsk:'解除此浏览器的绑定并结束磁盘浏览？下次绑定需要在电脑上确认。', forgetFailed:'未确认解除成功，请在电脑上停止接入以撤销授权。',
    storage:'无法保存浏览器绑定，请检查网站存储权限，或仅申请本次授权。', bound:'已绑定 · 只读',
    recheck:'重新检查', checkFailed:'暂时无法确认绑定状态，请检查连接后重试。', hidden:'磁盘记录已锁定，请先在「磁盘」确认访问。',
    waiting:'请在电脑弹窗中核对下方编号，一致后点「是」。60 秒内未确认将自动拒绝。',
    expired:'授权已结束，请重新申请。', busy:'已有申请或操作过于频繁，请稍后再试。',
    refused:'电脑未允许本次申请。', diskError:'未能读取磁盘。请确认接入服务正在运行，且磁盘已就绪。',
    restricted:'无法浏览这个位置。请检查权限，或返回上一级选择其他目录。', noDrives:'未发现可用的本地盘。',
    access:'只读 · 仅限本页', drive:'本地卷', withdraw:'取消申请', partial:'已加载的目录中暂无匹配，可以继续加载。', promptError:'电脑未能显示授权窗口，请检查桌面会话。',
    manual:'当前路径不在可浏览范围内。请确认它是电脑上已存在的文件夹，提交后由 DSH 检查。',
    noSession:'该工作区暂无可用会话，不能展开。可直接提交已有目录的完整路径。',
    confirm:'选择此文件夹', use:'提交此路径', cancel:'取消', retry:'重试', wait:'正在提交…',
    unnamed:'文件夹', denied:'当前会话无权浏览该目录。', next:'切换工作区会话', edit:'请先点「前往」确认新路径。',
  }
  const en = {
    title:'Choose a folder on the PC', up:'Up', path:'Absolute path on your PC', go:'Go',
    search:'Filter this list', favorites:'Favorites', recent:'Recent', add:'Favorite this folder', remove:'Remove favorite',
    empty:'No matching folders', none:'No subfolders. You can select this folder.', loading:'Loading folders…',
    unavailable:'Cannot read this folder. Check the connection and session access.', limit:'Partial list. Enter a full path to navigate.',
    invalid:'Enter a local path, for example E:\\Projects\\Game.',
    noFavorites:'Tap ☆ in a folder to add it here.', noRecent:'Folders you select will appear here.',
    drives:'Drives', request:'Request drive access', lock:'End access', requesting:'Requesting…', more:'Load more folders', refresh:'Refresh',
    info:'One-time approval lasts up to 8 hours on this page. Use a trusted network only.',
    check:'Checking this browser…', bind:'Bind with PC confirmation', once:'One-time access', unlock:'Confirm on phone', forget:'Unbind',
    bindHint:'For 7 days, confirm on this browser at the same HTTPS address. Stopping access, changing the code or restarting the plugin resets trust.',
    insecure:'To remember this browser, use a stable HTTPS address and secure browser storage. Otherwise request one-time approval on the PC.',
    trusted:'Browser recognized. No PC interaction needed.', ask:'Allow this page to browse folder names on local and removable drives for up to 8 hours?',
    forgetAsk:'Unbind this browser and end disk access? Binding again requires PC confirmation.', forgetFailed:'Unable to confirm removal. Stop remote access on the PC to revoke access.',
    storage:'Browser storage unavailable. Check site permissions or request one-time access.', bound:'Bound · Read only',
    recheck:'Check again', checkFailed:'Unable to verify this browser. Check your connection and retry.', hidden:'Confirm access under Drives to see locked folders.',
    waiting:'Match this number on the PC and choose Yes within 60 seconds. Otherwise the request is denied.',
    expired:'Access expired. Request access again.', busy:'Another request is pending or too frequent. Please try later.',
    refused:'The PC did not approve this request.', diskError:'Cannot read the drive. Check the connection and drive availability.',
    restricted:'Cannot browse this location. Check permissions or choose another folder.', noDrives:'No local drives available.',
    access:'Read only · This page', drive:'Local volume', withdraw:'Cancel request', partial:'No matches yet. Load more folders to continue.', promptError:'The PC could not display the approval prompt. Check the desktop session.',
    manual:'Outside the browsing scope. Confirm this folder exists on the PC. DSH will validate it on submission.',
    noSession:'No session available to browse. You can submit an existing folder path directly.',
    confirm:'Select this folder', use:'Submit path', cancel:'Cancel', retry:'Retry', wait:'Submitting…',
    unnamed:'Folder', denied:'This session cannot browse this folder.', next:'Try another workspace session', edit:'Press Go to confirm the edited path.',
  }
  const css = `
  .rl-pick .rp-grant button{display:block;width:100%;margin-top:12px}.rl-pick .rp-grant p{font-size:14px;line-height:1.65}
  .rl-pick .rp-tabs button.rp-tab{flex:1 1 0;white-space:nowrap}
  .rl-pick .rp-grant{padding:16px 8px;text-align:center}.rl-pick .rp-code{display:block;font-size:28px;letter-spacing:5px;font-variant-numeric:tabular-nums;color:var(--link)}.rl-pick .rp-tabs{flex-wrap:wrap}.rl-pick .rp-tabs button.rp-tab{padding:6px;font-size:14px}.rl-pick .rp-tabs button[aria-pressed=true]{border-color:var(--line);background:var(--dsw-alias-interactive-bg-hover)}
  dialog.rl-pick {--line:var(--dsw-alias-border-l2);--muted:var(--dsw-alias-label-secondary);--link:var(--dsw-alias-link);--paper:var(--dsw-alias-bg-layer-1);box-sizing:border-box;width:min(520px,96vw);max-width:none;height:min(690px,92vh);height:min(690px,92dvh);max-height:none;padding:0;margin:auto;background:var(--paper);color:var(--dsw-alias-label-primary);border:1px solid var(--line);border-radius:20px;white-space:normal;font:normal 15px/1.5 system-ui,sans-serif;text-align:left;overflow:hidden}
  .rl-pick[open]{display:flex;flex-direction:column}.rl-pick::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 30%,transparent)}
  .rl-pick button.rp-tab{min-width:44px}.rl-pick .rp-body{display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto}.rl-pick .rp-line{overflow-x:auto}.rl-pick progress{width:100%;accent-color:var(--link)}
  @media(max-height:540px){.rl-pick .rp-body .rp-list{flex:none;overflow:visible}}
  .rl-pick *{box-sizing:border-box;min-width:0}.rl-pick header,.rl-pick footer{padding:12px 16px;flex:none}.rl-pick header{border-bottom:1px solid var(--line)}.rl-pick footer{border-top:1px solid var(--line);padding-bottom:max(12px,env(safe-area-inset-bottom))}
  .rl-pick .rp-line{display:flex;align-items:center;gap:6px}.rl-pick .rp-flex{flex:1}.rl-pick strong{font-size:18px}.rl-pick button,.rl-pick input{font:inherit;color:inherit;border:1px solid var(--line);background:transparent;border-radius:10px;min-height:44px;padding:8px 12px;touch-action:manipulation}.rl-pick input{width:100%;font-size:16px;user-select:text}.rl-pick button{cursor:pointer;flex-shrink:0}.rl-pick button[disabled]{opacity:.45;cursor:default}.rl-pick button:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}
  .rl-pick .rp-tab{border-color:transparent;padding:7px 9px}.rl-pick .rp-tab[aria-pressed=true],.rl-pick .rp-link{color:var(--link);font-weight:600}.rl-pick button.rp-primary,.rl-pick button.rp-primary:not(:disabled):hover{background:var(--dsw-alias-brand-primary);color:var(--paper);font-weight:600}
  .rl-pick .rp-list{overflow:auto;flex:1;overscroll-behavior:contain;padding:5px 12px 12px}.rl-pick .rp-row{width:100%;display:flex;align-items:center;text-align:left;gap:12px;border:none;padding:10px 8px;min-height:52px}.rl-pick .rp-row svg{color:var(--link);flex:none}.rl-pick .rp-row span,.rl-pick small{display:block;overflow-wrap:anywhere}.rl-pick small,.rl-pick p{color:var(--muted);font-size:13px}.rl-pick p{margin:10px 7px;overflow-wrap:anywhere}.rl-pick .rp-current{max-height:4.5em;overflow:auto;overflow-wrap:anywhere;margin:0 0 8px}.rl-pick [role=alert]{color:var(--dsw-alias-state-error-primary)}
  @media(max-width:520px){dialog.rl-pick{margin:auto auto 0;width:100vw;border-radius:20px 20px 0 0}}@media(max-height:500px){dialog.rl-pick{height:100dvh}.rl-pick header,.rl-pick footer{padding:4px 10px}.rl-pick .rp-current{max-height:1.5em}}
  `
  ctx.inject(['remote', 'remote:workspaceFiles', 'locale', 'remoteAccess'], scope => {
    scope.effect(() => scope.locale.register(ns, { zh, en }))
    const t = scope.locale.bind(ns)
    // Keep history in this page only: do not leak paths to a different login or host.
    let favorites = [], recent = [], lease = null
    const diskPaths = new Set()
    function clearHistory() {
      favorites=favorites.filter(p=>!diskPaths.has(p)); recent=recent.filter(p=>!diskPaths.has(p)); diskPaths.clear()
    }
    function release(item) {
      if (!item) return
      if (lease === item) {
        lease=null
        if (!item.trusted) clearHistory()
      }
      diskCall('release',item.key).catch(()=>{})
    }
    scope.effect(()=>()=>release(lease))
    const list = (...args) => scope.remote.workspaceFiles.list(...args)
    function Picker({ busy, onPicked, onCancel, useWorkspaces }) {
      const items = useWorkspaces(s => s.items)
      const [path, setPath] = React.useState('')
      const [draft, setDraft] = React.useState('')
      const [query, filter] = React.useState('')
      const [tab, switchTab] = React.useState(pickerTabs[0])
      const [access, setAccess] = React.useState(()=>lease && lease.until>Date.now() ? lease : null)
      const [pending, setPending] = React.useState(null)
      const [notice, inform] = React.useState('')
      const [identity, identify] = React.useState(null)
      const [checking,setChecking] = React.useState(supportsPhoneTrust(globalThis))
      const [checkAttempt,recheck] = React.useState(0)
      const [canBind,setCanBind] = React.useState(supportsPhoneTrust(globalThis))
      const [more, setMore] = React.useState(false)
      const gate = React.useRef(null)
      const disk = path ? !!access : tab==='drives'
      const browsing = disk && !!access
      React.useEffect(()=>{
        if (!disk || access || !canBind) return
        const ctrl=new AbortController()
        setChecking(true)
        browserIdentity().catch(()=>{throw new Error('storage')}).then(async id=>{
          if (ctrl.signal.aborted) return
          const known=id && await diskCall('known',undefined,'',0,ctrl.signal,id)
          if (ctrl.signal.aborted) return
          if (!known?.known) {clearHistory();setStars(favorites)}
          identify(known?.known ? id : null)
          inform(previous=>previous==='checkFailed'?'':previous)
        }).catch(error=>{
          if (ctrl.signal.aborted) return
          if (error.message==='storage') {identify(null);setCanBind(false);inform('storage')}
          else inform('checkFailed')
        })
          .finally(()=>{if(!ctrl.signal.aborted)setChecking(false)})
        return ()=>ctrl.abort()
      },[disk,access,canBind,checkAttempt])
      function stopRequest() {
        const task=gate.current
        if (!task) return
        gate.current=null
        task.abort(); clearTimeout(task.timer)
        release(task.ticket)
      }
      function lock(reason='') {
        stopRequest(); release(access); setStars(favorites); setAccess(null); setPending(null); inform(reason)
        update(null); navigate('','drives')
      }
      React.useEffect(()=>()=>stopRequest(),[])
      React.useEffect(()=>{
        if (!access) return
        const id=setTimeout(()=>{
          release(access); setStars(favorites); setAccess(null); inform('expired')
          if (disk) { update(null); setPath(''); setDraft(''); filter('') }
        }, Math.max(0,access.until-Date.now()))
        return ()=>clearTimeout(id)
      },[access,disk])
      async function forgetDevice() {
        if (!access?.trusted || !window.confirm(t('forgetAsk'))) return
        try { await diskCall('forget',access.key);clearHistory();identify(null);lock() }
        catch { inform('forgetFailed') }
      }
      async function requestAccess(mode) {
        if (gate.current) return
        if (mode==='unlock' && (!identity || !window.confirm(t('ask')))) return
        const task = new AbortController()
        gate.current=task; inform(''); setPending({})
        try {
          if (mode==='unlock') {
            const challenge=await diskCall('challenge',undefined,'',0,task.signal,identity)
            const signature=await signDriveChallenge(identity.privateKey,challenge.text)
            if (task.signal.aborted) return
            const grant=await diskCall('unlock',undefined,'',0,task.signal,{device:identity.device,signature})
            if (task.signal.aborted) {release(grant);return}
            lease={key:grant.key,until:Date.now()+grant.remaining,trusted:true};setAccess(lease);return
          }
          const id=mode==='bind' ? await browserIdentity(true).catch(()=>{throw new Error('storage')}) : undefined
          if (task.signal.aborted) return
          const ticket=await diskCall('request',undefined,'',0,task.signal,id)
          if (task.signal.aborted) {release(ticket);return}
          task.ticket=ticket; setPending(ticket)
          const deadline=Date.now()+70000
          for (;;) {
            if (Date.now()>deadline) throw new Error('expired')
            await new Promise(resolve=>{
              const done=()=>{task.signal.removeEventListener('abort',done);resolve()}
              task.timer=setTimeout(done,1250);task.signal.addEventListener('abort',done,{once:true})
            })
            if (task.signal.aborted) return
            const reply=await diskCall('status',ticket.key,'',0,task.signal)
            if (task.signal.aborted) return
            if (reply.state==='pending') continue
            if (reply.state!=='granted') throw new Error(reply.state==='denied'?'refused':'promptError')
            lease={key:ticket.key,until:Date.now()+reply.remaining,trusted:reply.trusted}; task.ticket=null; setAccess(lease); break
          }
        } catch(e) {
          if (!task.signal.aborted) {
            if (e.message==='unbound' || e.message==='denied') {identify(null);inform('expired')}
            else inform(['busy','expired','refused','promptError','storage'].includes(e.message)?e.message:'diskError')
          }
        } finally {
          if (gate.current===task) {stopRequest();setPending(null)}
        }
      }
      const [stars, setStars] = React.useState(favorites)
      const [invalid, setInvalid] = React.useState(false)
      const [scan, update] = React.useState(null)
      const [attempt, retry] = React.useState(0)
      const modal = React.useRef(null), sent = React.useRef(false)
      const root = folderRoot(items, path)
      const [index, chooseSession] = React.useState(0)
      const originQuery = React.useRef('')
      const session = !disk && (root?.sessionIds?.[index] || root?.sessionIds?.[0])
      const key = JSON.stringify([tab,path, session, attempt,access?.until])
      const state = scan?.key === key ? scan : null
      const dirty = draft !== path
      const manual = !disk && !!path && !session
      const ready = !!path && !dirty && (manual || !!state?.rows) && (!disk || browsing)
      React.useLayoutEffect(() => {
        const el = modal.current
        el.showModal()
        return () => el.close()
      }, [])
      React.useEffect(() => {
        if (browsing) {
          const request = new AbortController()
          setMore(false)
          diskCall('list',access.key,path,0,request.signal).then(data=>{
            if (!request.signal.aborted) update({key,rows:driveRows(path,data.rows),next:data.next})
          }).catch(e=>{
            if (request.signal.aborted) return
            if (['expired','denied'].includes(e.message)) lock('expired')
            else update({key,failed:true,reason:path?'restricted':'diskError'})
          })
          return ()=>request.abort()
        }
        if (!session || !path) return
        const request = new AbortController()
        readFolders(list, session, path, request.signal).then(data => {
          if (!request.signal.aborted && data) update({ key, ...data })
        }).catch(error => { if (!request.signal.aborted) update({ key, failed:true, denied:/denied|forbidden|unauthorized|not-allowed|outside-root/.test(error.message) }) })
        return () => request.abort()
      }, [key])
      async function appendPage() {
        if (more || !state?.next) return
        setMore(true)
        try {
          const data=await diskCall('list',access.key,path,state.next)
          update(prev=>prev?.key!==key ? prev : {...prev,rows:[...prev.rows,...driveRows(path,data.rows)],next:data.next,pageError:false})
        } catch {
          update(prev=>prev?.key!==key ? prev : {...prev,pageError:true})
        } finally { setMore(false) }
      }
      React.useEffect(() => { if (!busy) sent.current = false }, [busy])
      function navigate(value, nextTab = tab) {
        if (busy) return
        if (nextTab!==tab) {stopRequest();setPending(null);inform('')}
        const next = localDirectory(value)
        if (value && !next) { setInvalid(true); return }
        if (!path && next) originQuery.current = query
        if (!next || folderRoot(items,next) !== root) chooseSession(0)
        setInvalid(false); setPath(next); setDraft(next); switchTab(nextTab)
        filter(!next && path && nextTab === tab ? originQuery.current : ''); retry(n => n+1)
      }
      function submit() {
        if (!ready || busy || sent.current) return
        sent.current = true
        if (disk) diskPaths.add(path)
        recent = [path, ...recent.filter(p => p !== path)].slice(0,10)
        onPicked(path)
      }
      function toggleStar() {
        if (disk) diskPaths.add(path)
        favorites = stars.includes(path) ? stars.filter(p => p !== path) : [path, ...stars].slice(0,30)
        setStars(favorites)
      }
      const btn = (text, action, cls='', disabled=false, props={}) => h('button', { type:'button', className:cls, onClick:action, disabled:busy || disabled, ...props }, text)
      const line = (...kids) => h('div',{className:'rp-line'}, ...kids)
      const msg = (name, error=false) => h('p',{role:error?'alert':'status'},t(name))
      const field = (label, value, onChange) => h('input',{placeholder:t(label),'aria-label':t(label),value,disabled:busy,autoComplete:'off',spellCheck:false,autoCapitalize:'none',onChange:e=>onChange(e.target.value)})
      const saved = tab === 'favorites' ? stars : recent
      const paths = access ? saved : saved.filter(p=>!diskPaths.has(p))
      const rows = path || disk ? state?.rows || [] : paths.map(p=>({path:p,title:p.split('\\').pop() || p}))
      const shown = rows.filter(r => (path ? r.title : r.title+' '+r.path).toLowerCase().includes(query.trim().toLowerCase()))
      const parent = disk || (root && localDirectory(root.path).toLowerCase() !== path.toLowerCase()) ? diskParent(path) : ''
      const starText = stars.includes(path) ? 'remove':'add'
      return h('dialog',{ref:modal,className:'rl-pick','aria-label':t('title'),onCancel:e=>{e.preventDefault();e.stopPropagation();if(!busy)onCancel()},onKeyDown:e=>e.stopPropagation(),onClick:e=>e.stopPropagation()},
        h('style',null,css),
        h('div',{className:'rp-body'},
        h('header',null,
          line(h('strong',{className:'rp-flex'},t('title')),btn(t('cancel'),onCancel,'rp-tab')),
          !pending && h('form',{className:'rp-line',onSubmit:e=>{e.preventDefault();e.stopPropagation();navigate(draft)}},field('path',draft,v=>{setDraft(v);setInvalid(false)}),h('button',{type:'submit',disabled:busy},t('go'))),
          invalid ? msg('invalid',true) : null,
          path ? line(btn('‹ '+t(tab),()=>navigate(''),'rp-tab rp-link'),parent && btn('↑ '+t('up'),()=>navigate(parent),'rp-tab'),h('span',{className:'rp-flex'}),btn(stars.includes(path)?'★':'☆',toggleStar,'rp-tab rp-link',!ready,{title:t(starText),'aria-label':t(starText)})) :
            h('div',{className:'rp-line rp-tabs'},...pickerTabs.map(id=>btn(t(id),()=>navigate('',id),'rp-tab',false,{key:id,'aria-pressed':id===tab}))),
          !manual && (!disk || browsing) && field('search',query,filter)),
        h('div',{className:'rp-list',key:key+tab},
          disk && !access && h('div',{className:'rp-grant'},notice && msg(notice,true),
            pending ? h('div',null,msg(pending.code?'waiting':'requesting'),h('strong',{className:'rp-code'},pending.code),h('progress',{'aria-label':t('requesting')}),btn(t('withdraw'),()=>{stopRequest();setPending(null)})) :
            checking ? msg('check') : notice==='checkFailed' ? btn(t('recheck'),()=>recheck(n=>n+1),'rp-primary') :
            identity ? h('div',null,msg('trusted'),btn(t('unlock'),()=>requestAccess('unlock'),'rp-primary')) :
            h('div',null,msg(canBind?'bindHint':'insecure'),canBind && btn(t('bind'),()=>requestAccess('bind'),'rp-primary'),msg('info'),btn(t('once'),()=>requestAccess('once'),canBind?'':'rp-primary'))),
          browsing && !path && line(h('small',{className:'rp-flex'},t(access.trusted?'bound':'access')),btn(t('refresh'),()=>retry(i=>i+1),'rp-tab'),btn(t('lock'),()=>lock(),'rp-tab rp-link'),access.trusted && btn(t('forget'),forgetDevice,'rp-tab')),
          browsing && notice==='forgetFailed' && msg('forgetFailed',true),
          manual && msg(root?'noSession':'manual'),
          (browsing || (path && session)) && !state && h('div',null,msg('loading'),h('progress',{'aria-label':t('loading')})),
          state?.failed && h('div',null,msg(state.reason || (state.denied?'denied':'unavailable'),true),btn(t('retry'),()=>retry(n=>n+1)),
            !disk && !state.denied && root.sessionIds.length>1 && btn(t('next'),()=>chooseSession(i=>(i+1)%root.sessionIds.length))),
          !disk && !path && paths.length<saved.length && msg('hidden'),
          ((!path && !disk && paths.length===saved.length) || state?.rows) && !shown.length && msg(state?.next?'partial':query?'empty':path?'none':disk?'noDrives':tab==='recent'?'noRecent':'noFavorites'),
          ...shown.map(row=>btn([
            h('svg',{key:'icon',width:21,height:21,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true},h('path',{d:'M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 2h18'})),
            h('span',{className:'rp-flex',key:'name'},row.title||t('unnamed'),!path && h('small',null,disk?t('drive'):row.path)),
            h('span',{key:'arrow','aria-hidden':true},'›')],()=>navigate(row.path),'rp-row',false,{key:row.workspaceId||row.path})),
          state?.pageError && msg('diskError',true),state?.next && btn(t(more?'loading':'more'),appendPage,'rp-link',more),
          state?.truncated && msg('limit'))),
        path && h('footer',null,h('div',{className:'rp-current'},dirty?t('edit'):path),line(btn(t(busy?'wait':manual?'use':'confirm'),submit,'rp-primary rp-flex',!ready))))
    }
    function RemoteFlow(props) {
      return props.open ? h(Picker, props) : null
    }
    scope.remoteAccess.whenAccess('directoryPicker/pick', function* () {
      for (const name of ['sidebar.workspaces.directoryFlow','conversation.hero.workspace.directoryFlow','workspace.picker.directoryFlow','workspace.dialogs.directoryFlow']) {
        yield scope.slots.inject(name, () => scope.slots.register({ name, priority:-10 }, RemoteFlow))
      }
    })
  })
}
