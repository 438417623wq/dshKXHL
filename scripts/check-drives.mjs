import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,parse} from 'node:path'
import {setImmediate as tick} from 'node:timers/promises'
import {Readable} from 'node:stream'
import {webcrypto} from 'node:crypto'
import {diskParent,driveRows,signDriveChallenge,supportsPhoneTrust} from '../src/client/phone-picker.js'
import {validateDrivePath,createDriveAccess,listLevel,installDrives} from '../lib/drive-browser.js'

const drives=['C:\\','E:\\']
assert.deepEqual(driveRows('',drives).map(r=>r.path),drives)
assert.equal(diskParent('E:\\'),'')
assert.equal(diskParent('E:\\项目'),'E:\\')
assert.equal(diskParent('E:\\项目\\开发'),'E:\\项目')
assert.deepEqual(driveRows('E:\\',['游戏2','游戏1']).map(x=>x.path),['E:\\游戏1','E:\\游戏2'])
assert.deepEqual(validateDrivePath('E:\\项目\\新目录',drives),['项目','新目录'])
for (const p of ['F:\\','\\\\share\\folder','../','C:\\a\\..','C:\\COM1','C:\\a:b','C:\\a.']) assert.throws(()=>validateDrivePath(p,drives),/invalid/)

let time=0, scans=0, finish
const access=createDriveAccess({now:()=>time,disks:async()=>{scans++;return drives},confirm:()=>new Promise(r=>{finish=r})})
const open=async()=>access.action('owner',{action:'request'})
const use=(key,action)=>access.action('owner',{key,action,path:''})
const a=await open()
assert.match(a.code,/^\d{6}$/)
assert.equal((await use(a.key,'status')).state,'pending')
await assert.rejects(use(a.key,'list'),/denied/)
await assert.rejects(open(),/busy/)
finish(false);await tick()
assert.equal((await use(a.key,'status')).state,'denied')
assert.equal(scans,0)
time+=20000
const b=await open();finish(true);await tick()
assert.equal((await use(b.key,'status')).state,'granted')
assert.deepEqual((await use(b.key,'list')).rows,drives)
time+=8*3600000
await assert.rejects(use(b.key,'list'),/expired/)
const c=await open();access.clear();finish(true);await tick()
await assert.rejects(use(c.key,'status'),/expired/)
time+=20000
const d=await open();finish(true);await tick();await use(d.key,'release')
await assert.rejects(use(d.key,'list'),/expired/)

// Isolated test identities, no desktop UI, user keys, LAN requests or real drive listings.
const env={location:{protocol:'https:'},isSecureContext:true,indexedDB:{},crypto:webcrypto}
assert.equal(supportsPhoneTrust(env),true)
assert.equal(supportsPhoneTrust({...env,location:{protocol:'http:'}}),false)
assert.equal(supportsPhoneTrust({...env,indexedDB:null}),false)
const pair=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
assert.equal(pair.privateKey.extractable,false)
const device=Buffer.from(await webcrypto.subtle.exportKey('raw',pair.publicKey)).toString('base64')
let approvals=0
const browser=createDriveAccess({now:()=>time,disks:async()=>drives,confirm:async(code,signal,remember)=>{assert.ok(remember);approvals++;return true}})
const phone=(action,extra={})=>browser.action('fixture',{action,device,...extra})
assert.equal((await phone('known')).known,false)
const bind=await phone('request');await tick()
assert.equal((await phone('status',{key:bind.key})).trusted,true)
await phone('release',{key:bind.key})
assert.equal((await phone('known')).known,true)
async function confirmMobile() {
  const {text}=await phone('challenge')
  const signature=await signDriveChallenge(pair.privateKey,text,webcrypto.subtle)
  return phone('unlock',{signature})
}
const first=await confirmMobile()
assert.equal(first.trusted,true)
assert.deepEqual((await phone('list',{key:first.key,path:''})).rows,drives)
time+=9*3600000
await assert.rejects(phone('status',{key:first.key}),/expired/)
const second=await confirmMobile()
assert.equal(approvals,1)
await phone('forget',{key:second.key})
assert.equal((await phone('known')).known,false)
await assert.rejects(phone('status',{key:second.key}),/expired/)
await phone('request');await tick();time+=7*24*3600000
assert.equal((await phone('known')).known,false)
await phone('request');await tick();browser.clear()
assert.equal((await phone('known')).known,false)
console.log('PASS: HTTPS capability, browser enrollment, mobile reconfirmation, device expiry, forget and PC reset')

let route,removed=false
const registration=installDrives({webServer:{register:r=>{route=r;return ()=>{removed=true}}}},()=>true)
assert.equal(route.auth,'required');assert.equal(route.kind,'exact')
const owner={principal:{kind:'owner'},id:'fixture'}
async function simulate(peer,method='POST') {
  const req=Readable.from([Buffer.from(JSON.stringify({action:'list',path:''}))])
  req.method=method;req.headers={'content-type':'application/json','x-rl-picker':'1','sec-fetch-site':'same-origin'}
  const res={writeHead(status,headers){this.status=status;assert.equal(headers['cache-control'],'no-store')},end(text){this.body=JSON.parse(text)}}
  await route.handler(req,res,peer)
  return [res.status,res.body.error]
}
assert.deepEqual(await simulate(undefined),[403,'denied'])
assert.deepEqual(await simulate(owner,'GET'),[403,'denied'])
assert.deepEqual(await simulate(owner),[400,'expired'])
registration.dispose();assert.ok(removed)
const folder=await mkdtemp(join(tmpdir(),'dsh-picker-test-'))
try {
  const signal=new AbortController().signal
  const volume=[parse(folder).root]
  await mkdir(join(folder,'中文 项目'))
  await writeFile(join(folder,'ignored.txt'),'fixture')
  assert.deepEqual(await listLevel(folder,volume,0,signal),{rows:['中文 项目'],next:null})
  assert.deepEqual((await listLevel(join(folder,'中文 项目'),volume,0,signal)).rows,[])
  await Promise.all(Array.from({length:160},(_,i)=>mkdir(join(folder,'item'+i))))
  const page=await listLevel(folder,volume,0,signal)
  assert.equal(page.next,160)
  const last=await listLevel(folder,volume,page.next,signal)
  assert.equal(last.next,null);assert.equal(new Set([...page.rows,...last.rows]).size,161)
} finally {
  if (parse(folder).dir===tmpdir() && parse(folder).base.startsWith('dsh-picker-test-')) await rm(folder,{recursive:true,force:true})
}
const bundle=await readFile(new URL('../lib/client.js',import.meta.url),'utf8')
const source=await readFile(new URL('../src/client/phone-picker.js',import.meta.url),'utf8')
assert.ok(bundle.includes(source.replace(/^export /gm,'')))
console.log('PASS: consent states, timeout, release, route lifecycle, local directory fixture, paging, paths, client bundle')
