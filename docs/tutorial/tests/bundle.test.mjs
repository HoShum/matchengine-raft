import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync,linkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { materials,standalone,writeBundle } from '../bundle.mjs'
import { root,collect } from '../build.mjs'
import { routes,actors } from '../routes.mjs'
const parse=(s)=>JSON.parse(gunzipSync(Buffer.from(s,'base64')))
test('offline chapters, fonts, license texts, snippets and all linked Rust files are self-contained',()=>{
  const {archive,sources,data}=materials()
  assert.equal(sources,109)
  assert.equal(Object.keys(data.paths).length,408)
  assert.equal(new Set(archive).size,archive.length)
  assert.ok(archive.every(name=>!name.startsWith('/')&&!name.split('/').some(k=>k.startsWith('.'))))
  const html=standalone(data)
  assert.ok(!html.slice(0,html.indexOf('</script><script>')).includes('<script src='))
  const db=JSON.parse(html.match(/id="archive">([^<]+)<\/script>/)[1])
  assert.deepEqual(db.paths,data.paths)
  const {scripts,styles}=parse(db.shared)
  assert.deepEqual(scripts,data.scripts)
  assert.equal(styles,data.styles)
  assert.equal((styles.match(/data:font\/woff2/g)||[]).length,3)
  assert.ok(!styles.includes('url(fonts/'))
  const files=db.blocks.map(parse)
  for(const [name,idx] of Object.entries(db.files)){
    const file=files[idx][name]
    assert.ok(file.length>0,name)
    if(name==='LICENSES.txt'){
      assert.match(file,/MIT License/)
      assert.match(file,/SIL OPEN FONT LICENSE/i)
      continue
    }
    assert.ok(archive.includes(name))
    assert.ok(file===readFileSync(resolve(root,'../..',name),'utf8'),name)
    if(!name.endsWith('.html'))continue
    for(const [,key] of file.matchAll(/<a [^>]*data-path="([^"]+)"/g))assert.ok(Object.hasOwn(db.files,key),key)
    for(const [,asset] of file.matchAll(/<script src=".*?assets\/([\w-]+\.js)"/g))assert.ok(Object.hasOwn(scripts,asset),asset)
  }
  assert.throws(()=>writeBundle(resolve(root,'learning_roadmap.html')),/覆盖/)
  assert.throws(()=>writeBundle('bad.md'),/html/)
})

test('all sixteen route diagrams use distinct roles, directed steps, concrete evidence and a valid lesson',()=>{
  const ids=new Set(collect().map(l=>l.id))
  assert.equal(routes.length,16)
  assert.equal(routes.reduce((n,r)=>n+r.steps.length,0),163)
  assert.equal(new Set(routes.map(r=>r.key)).size,routes.length)
  for(const {spots,steps} of routes){
    const used=spots.filter(s=>s!=='-')
    assert.equal(new Set(used).size,used.length)
    for(const name of used){
      assert.ok(actors[name])
      assert.ok(ids.has(actors[name][2]))
      assert.ok(steps.some(e=>e.from===name||e.to===name))
    }
    for(const {from,to,task,receipt,why,ref,kind} of steps){
      assert.ok(used.includes(from)&&used.includes(to)&&from!==to)
      assert.ok(task&&receipt&&why)
      assert.ok(['ok','hold','lost'].includes(kind))
      assert.ok(ids.has(ref))
    }
  }
})

test('the exporter refuses unrelated standalone files, shared inodes and archives',t=>{
  const out=mkdtempSync(resolve(tmpdir(),'trading-course-export-'))
  t.after(()=>rmSync(out,{recursive:true,force:true}))
  const html=resolve(out,'original.html'),zip=resolve(out,'other.zip')
  writeFileSync(html,'<title>An unrelated page</title>')
  assert.throws(()=>writeBundle(html),/覆盖其他 HTML/)
  assert.equal(readFileSync(html,'utf8'),'<title>An unrelated page</title>')
  linkSync(html,resolve(out,'linked.html'))
  assert.throws(()=>writeBundle(html),/拒绝覆盖/)
  writeFileSync(zip,'other')
  const requested=resolve(out,'other.html')
  assert.throws(()=>writeBundle(requested,true),/覆盖其他 ZIP/)
  assert.equal(readFileSync(zip,'utf8'),'other')
  assert.equal(existsSync(requested),false)
})
