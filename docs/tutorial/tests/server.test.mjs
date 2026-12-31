import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { start } from '../server.mjs'
import { root, collect } from '../build.mjs'
import { revision } from '../course.mjs'

async function running(t,port=0){
  const server=start(port)
  t.after(()=>{server.close();server.closeAllConnections?.()})
  await new Promise(resolve=>server.once('listening',resolve))
  return 'http://127.0.0.1:'+server.address().port
}
test('companion serves all lesson pairs and local resources, skips occupied ports and rejects invalid input',async t=>{
  assert.throws(()=>start(-2),/端口/)
  assert.throws(()=>start(3.5),/端口/)
  const first=await running(t)
  const second=await running(t,Number(new URL(first).port))
  assert.notEqual(first,second)
  assert.deepEqual(await (await fetch(first+'/api/health')).json(),{status:'ok',lessons:400,modules:43,source:revision})
  assert.match(await (await fetch(second+'/')).text(),/learning_roadmap\.html/)
  const image=await fetch(first+'/assets/perp-wallet.svg')
  assert.match(image.headers.get('content-type'),/^image\/svg\+xml/)
  assert.equal(await image.text(),readFileSync(resolve(root,'assets/perp-wallet.svg'),'utf8'))
  const paths=['learning_roadmap.html','replay.html','expiry.html','recovery.html','assets/expiry.js','assets/recovery.js','glossary.html','review.html','source/README.md','design/workbook.md','options/workbook.md','delivery/workbook.md','assets/options.js','assets/delivery.js','assets/expiry-scenes.js','design/acceptance.html','design/acceptance.md','assets/learn.css','assets/fonts/inter.woff2','assets/fonts/inter-LICENSE.txt','assets/studio.js','assets/record.js','assets/review.js','assets/replay-ui.js','assets/reader.js',...collect().flatMap(l=>[l.file,l.page])]
  for(const path of paths){
    const response=await fetch(first+'/'+path,{method:'HEAD'})
    assert.equal(response.status,200,path)
    assert.equal(await response.text(),'')
    assert.equal(response.headers.get('x-content-type-options'),'nosniff')
  }
  assert.match(await (await fetch(first+'/learning_roadmap.html')).text(),/name="tutorial-server" content="repo"/)
})
test('only course and cited source files can be requested, both raw and in the line viewer',async t=>{
  const base=await running(t)
  for(const file of ['learning_roadmap.md','glossary.md','review.md']){
    const text=await (await fetch(base+'/'+file+'?raw=1')).text()
    assert.equal(text,readFileSync(resolve(root,file),'utf8'))
    assert.match(await (await fetch(base+'/'+file)).text(),/md-source/)
  }
  for(const file of ['delivery_ledger/src/math.rs','options_ledger/src/pricing.rs','docs/tutorial/tests/delivery_examples.rs','docs/tutorial/tests/options_examples.rs','ledger/src/state.rs','docs/tutorial/tests/engine_examples.rs','perp_ledger/src/state.rs']){
    const url=base+'/source-view/'+file
    const body=await (await fetch(url)).text()
    assert.match(body,/id="L1"/)
    assert.match(body,/class="rs-text"/)
    assert.equal(await (await fetch(url+'?raw=1')).text(),readFileSync(resolve(root,'../..',file),'utf8'))
  }
  for(const bad of ['.git/config','%ZZ','assets/not-present.js','unknown','source-view/README.md','source-view/ledger/Cargo.toml','server.mjs','assets/','assets/fonts/no.woff2','source-view/','tests/engine_examples.rs?raw=1']){
    assert.equal((await fetch(base+'/'+bad)).status,404,bad)
  }
  assert.equal((await fetch(base+'/api/health',{method:'POST'})).status,405)
})
