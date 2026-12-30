import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pickerTabs,remotePickerNeeded,localDirectory,folderRoot,readFolders,installPhonePicker} from '../src/client/phone-picker.js'
assert.deepEqual(pickerTabs,['drives','favorites','recent'])
const native = {kind:'native'}
const remote = {protocol:'https:',hostname:'my-pc.example'}
assert.equal(remotePickerNeeded(remote,native),true)
assert.equal(remotePickerNeeded({...remote,protocol:'http:',hostname:'192.168.0.2'},native),true)
for(const hostname of ['127.0.0.1','localhost','[::1]','']) assert.equal(remotePickerNeeded({...remote,hostname},native),false)
assert.equal(remotePickerNeeded({protocol:'file:'},native),false)
assert.equal(remotePickerNeeded(remote,{kind:'browse'}),false)
assert.equal(remotePickerNeeded(remote,null),false)
assert.equal(localDirectory(' e:/游戏/项目 A/ '),'E:\\游戏\\项目 A')
assert.equal(localDirectory('c:/'),'C:\\')
for(const input of ['C:','./test','C:/../x','//remote/share','C:/aux.txt','D:/a:b','C:/a.','C:/x\u0000y','C:/x/./y']) assert.equal(localDirectory(input),'')
const roots=[{path:'E:/abc'},{path:'E:/abc/d'}]
assert.equal(folderRoot(roots,'E:/abcd'),undefined)
assert.equal(folderRoot(roots,'E:/abc/D/e'),roots[1])
const controller = new AbortController()
const list = async(id,loc,signal)=>{
  assert.equal(id,'case1');assert.equal(loc.path,'E:\\abc');assert.equal(signal,controller.signal)
  return {ok:true,value:{entries:[{name:'文档',type:'directory'},{name:'a.txt',type:'file'},{name:'..',type:'directory'},{name:'bad/name',type:'directory'}],truncated:true}}
}
const fetchRows = fn=>readFolders(fn,'case1','E:\\abc',controller.signal)
assert.deepEqual(await fetchRows(list),{rows:[{title:'文档',path:'E:\\abc\\文档'}],truncated:true})
await assert.rejects(fetchRows(async()=>({ok:false,error:{code:'denied'}})),/denied/)
controller.abort();assert.equal(await fetchRows(list),null)
// Exercise registration and revocation, without opening or submitting a workspace.
globalThis.location=remote;globalThis.__DSH_DIRECTORY_PICKER_BACKEND__=native
let activate,disposed=false
const disposers=[]
const rows = new Map()
const scope={effect:fn=>{disposers.push(fn())},locale:{register(ns,{zh,en}){assert.deepEqual(Object.keys(zh).sort(),Object.keys(en).sort());return ()=>{disposed=true}},bind:()=>k=>k},
  remoteAccess:{whenAccess(key,fn){assert.equal(key,'directoryPicker/pick');activate=fn}},
  slots:{inject:(id,fn)=>fn(),register({name,priority},fn){assert.equal(priority,-10);rows.set(name,fn);return ()=>rows.delete(name)}}}
installPhonePicker({inject:(_,fn)=>fn(scope)}, {})
assert.equal(rows.size,0)
const releases=[...activate()]; assert.equal(rows.size,4)
for(const component of rows.values())assert.equal(component({open:false}),null)
for(const release of releases)release();for(const dispose of disposers.reverse())dispose();assert.equal(rows.size,0);assert.ok(disposed)
const bundle=readFileSync(new URL('../lib/client.js',import.meta.url),'utf8')
assert.ok(bundle.includes('installPhonePicker(ctx, React)'))
assert.ok(bundle.includes('scope.remote.workspaceFiles.list'))
assert.ok(bundle.includes('React.useState(pickerTabs[0])'))
assert.ok(bundle.includes('...pickerTabs.map('))
assert.ok(!bundle.includes("tab === 'all' ? items.filter"))
console.log('PASS: routing, local paths, scope, folder filtering, denied access, stale requests, permission gate, 4 slots, disposal, client bundle')
