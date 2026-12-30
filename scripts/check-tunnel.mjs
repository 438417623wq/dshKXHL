import { PassThrough } from 'node:stream'
import { EventEmitter } from 'node:events'
import assert from 'node:assert/strict'
import { createTunnelRunner, checkPublicOrigin } from '../lib/tunnel-run.js'

const children=[]
function launch(){
  const child=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),kill(){this.killed=true}})
  children.push(child)
  return child
}
const sample='https://test-only.trycloudflare.com'
const runner=createTunnelRunner({bin:'fixture',port:1234,launch,probe:async url=>{assert.equal(url,sample);return 'checked'}})
try {
  runner.start()
  const first=children[0]
  first.stderr.write('ERR failed to fetch https://api.trycloudflare.com/tunnel\n')
  assert.equal(runner.state().registering,false)
  first.stderr.write('INF | https://test-only.trycl')
  first.stderr.write('oudflare.com    |\r\n')
  assert.equal(runner.state().registering,true)
  assert.equal(runner.state().url,'')
  first.stdout.write('INF Registered tunnel connection connIndex=0\n')
  assert.equal(runner.state().url,sample)
  await runner.check();assert.equal(runner.state().diagnostic,'checked')
  first.stderr.write('INF Unregistered tunnel connection\n')
  assert.equal(runner.state().url,'')
  first.stderr.write('INF Registered tunnel connection\n')
  assert.equal(runner.state().url,sample)
  runner.stop();runner.start()
  const second=children[1]
  first.emit('close',1)
  assert.equal(runner.state().state,'starting')
  second.stdout.write('INF Registered tunnel connection\n')
  assert.equal(runner.state().url,'')
  second.stderr.write('INF | https://second.trycloudflare.com |\n')
  assert.equal(runner.state().state,'running')
  second.emit('close',1)
  assert.equal(runner.state().state,'error')
  assert.equal(runner.state().url,'')
} finally {runner.stop()}
function fakeResponse(statusCode) {
  return (url,options,response)=>{
    assert.equal(url,sample+'/');assert.equal(options.method,'HEAD');assert.equal(options.headers,undefined)
    const req=new EventEmitter();req.end=()=>{
      const socket=new EventEmitter();req.emit('socket',socket);socket.emit('lookup',null);socket.emit('connect')
      if (!statusCode) req.emit('error',{code:'ECONNRESET'})
      else response({statusCode,resume(){}})
    };return req
  }
}
assert.match(await checkPublicOrigin(sample,fakeResponse(0)),/HTTPS 握手.*重置/)
for (const status of [401,502,530]) assert.match(await checkPublicOrigin(sample,fakeResponse(status)),new RegExp(String(status)))
assert.throws(()=>checkPublicOrigin('https://example.org'),/临时隧道/)
console.log('PASS: pending URL, split lines, registration, reconnect, restart, stale child, HTTPS diagnostics (offline)')
