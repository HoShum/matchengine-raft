import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,existsSync,readdirSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { build, root, collect, labArticles, tableRows, evidence, inline, escape, rustLine } from '../build.mjs'
import { modules, revision } from '../course.mjs'
import { maps } from '../maps.mjs'
import { terms } from '../terms.mjs'
import { walkCommands, verifyCommand } from './commands.mjs'
import '../assets/replay.js'
import '../assets/scenes.js'
import '../assets/expiry-scenes.js'
const repo=resolve(root,'../..')
const get=file=>readFileSync(resolve(root,file),'utf8')
const lessons=collect()
const decode=s=>s.replace(/<[^>]+>/g,'').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
const files=dir=>readdirSync(resolve(root,dir),{withFileTypes:true}).flatMap(d=>d.isDirectory()&&!d.name.startsWith('.')&&d.name!=='node_modules'?files(join(dir,d.name)):d.isFile()&&/\.(md|html)$/.test(d.name)?[join(dir,d.name)]:[])

test('all build artifacts are current and every chapter is in both directions of the reading route',()=>{
  assert.deepEqual(build(true),{lessons:400,changed:0})
  assert.equal(lessons.length,400)
  assert.equal(new Set(lessons.map(l=>l.title)).size,lessons.length)
  assert.equal(modules.length,43)
  assert.equal(new Set(modules.map(m=>m[1])).size,modules.length)
  const md=get('learning_roadmap.md'),html=get('learning_roadmap.html')
  assert.equal(lessons.filter(l=>'FESP'.includes(l.group)).length,125)
  assert.equal(lessons.filter(l=>l.group==='O').length,70)
  assert.equal(lessons.filter(l=>l.group==='C').length,66)
  assert.equal(lessons.filter(l=>l.group==='R').length,129)
  assert.equal(lessons.filter(l=>l.group==='D').length,10)
  const cat=JSON.parse(get('assets/catalog.js').split('window.courseCatalog = ')[1])
  assert.equal(cat.length,lessons.length)
  for(const [i,l] of lessons.entries()){
    assert.ok(md.includes(']('+l.file+')'),l.id)
    assert.ok(html.includes('data-lesson="'+l.id+'" href="'+l.page+'"'),l.id)
    assert.equal(cat[i].id,l.id)
    assert.ok(cat[i].terms.includes('.rs'),l.id)
    assert.ok(get(l.file).includes('[打开交互版]('+basename(l.page)+')'),l.id)
    assert.ok(l.related.length,l.id)
    for(const r of l.related)assert.ok(r.related.includes(l),l.id+' ⇔ '+r.id)
    if(l.group==='R')assert.ok(get('source/README.md').includes('['+l.id+'　'),l.id)
    else assert.ok(l.related.some(r=>r.group==='R'),l.id)
    const page=get(l.page)
    for(const [side,other] of [['previous',lessons[i-1]],['forward',lessons[i+1]]]){
      const target=relative(dirname(l.page),other?.page||'learning_roadmap.html').replaceAll('\\','/')
      assert.ok(page.includes('class="'+side+'" href="'+target+'"'),l.id)
    }
  }
})

test('every lesson has an animation, laboratory, explained questions and primary sources',()=>{
  let frames=0,stops=0,questions=0
  const used=new Set()
  for(const l of lessons){
    const raw=get(l.page)
    const lab=raw.match(/data-lab="([^"]+)"/)[1]
    assert.equal(l.body.filter(s=>s.startsWith('<!-- lab ')).length,1,l.id)
    assert.equal(l.body.filter(s=>s.startsWith('<!-- scene ')).length,1,l.id)
    if(!LessonScenes.groups.has(l.id))assert.match(raw,/data-scene="(?:curve|price)"/,l.id)
    used.add(lab)
    const [head,...steps]=tableRows(l.body[l.body.findIndex(s=>s.startsWith('<!-- scene '))+1])
    assert.equal(head.length,5)
    assert.ok(steps.length>=3)
    assert.ok(steps.every(r=>r.length===5&&r.every(Boolean)),l.id)
    frames+=steps.length
    const q=(raw.match(/class="quiz"/g)||[]).length
    const n=(raw.match(/class="tour-step"/g)||[]).length
    assert.ok(q>=2,l.id)
    assert.ok((raw.match(/class="proof"/g)||[]).length>=2,l.id)
    assert.ok(l.group==='R'?n>=4:n===0,l.id)
    assert.ok(raw.includes('class="related"'),l.id)
    questions+=q
    stops+=n
  }
  assert.equal(LessonScenes.groups.size,391)
  assert.equal(stops,810)
  assert.equal(frames,2020)
  assert.equal(questions,800)
  for(const key of [...Object.keys(TradingDesks),...Object.keys(TradingModels),'defense'])assert.ok(used.has(key),key)
  for(const id of LessonScenes.groups.keys())assert.ok(lessons.some(l=>l.id===id),id)
})

test('standalone and embedded diagrams share the same alternatives, geometry and citations',()=>{
  assert.equal(Object.keys(maps).length,16)
  const docs=['learning_roadmap.md',...lessons.map(l=>l.file)].map(f=>[f,get(f)])
  let count=0
  for(const [key,{svg,desc,heading,h}] of Object.entries(maps)){
    assert.equal(get('assets/'+key+'.svg'),svg)
    assert.ok(svg.includes('viewBox="0 0 760 '+h+'"'))
    assert.ok(svg.includes('role="img" aria-labelledby="title desc"'))
    assert.ok(svg.includes('<title id="title">'+heading+'</title><desc id="desc">'+desc+'</desc>'))
    assert.doesNotMatch(svg,/<(?:script|image|foreignObject)\b|\shref=/i)
    const targets=docs.filter(([,md])=>md.includes('assets/'+key+'.svg)'))
    assert.equal(targets.length,key==='order-flow'?2:1,key)
    for(const [file,md] of targets){
      const html=get(file.slice(0,-3)+'.html')
      assert.ok(md.includes('!['+desc+']('))
      assert.ok(html.includes('<div class="map-scroll" tabindex="0">'+svg+'</div><figcaption>'+heading+'</figcaption>'))
      assert.equal((html.match(/id="title"/g)||[]).length,1)
      count++
    }
  }
  assert.equal(count,17)
})

test('the offline glossary has unique words and every reference opens the right lesson',()=>{
  const db=JSON.parse(get('assets/terms.js').split('window.courseTerms = ')[1])
  assert.equal(db.length,terms.length)
  assert.equal(new Set(terms.map(t=>t.name)).size,terms.length)
  for(const [i,t] of terms.entries()){
    const l=lessons.find(l=>l.id===t.lesson)
    assert.equal(db[i].href,l.page)
    assert.ok(get('glossary.md').includes(t.example))
  }
})

test('all relative HTML and Markdown targets exist, including dynamic anchors',()=>{
  const pages=new Map(files('').map(file=>[file,get(file)]))
  const errors=[]
  for(const [file,data] of pages){
    const html=file.endsWith('.html')
    const pattern=html?/<(?:a|link|script|img|source|area)\s[^>]*?\b(?:href|src)="([^"]+)"/gi:/\]\(([^)\s]+)\)/g
    for(const [,ref] of data.matchAll(pattern)){
      if(/^https:\/\//.test(ref)){
        if(!html||ref.startsWith('https://github.com/HoShum/matchengine-raft/blob/'+revision+'/'))continue
        errors.push(file+' external '+ref);continue
      }
      const [to,anchor]=ref.split('#')
      const target=to?relative(root,resolve(root,dirname(file),to)).replaceAll('\\','/'):file
      if(!existsSync(resolve(root,target))){errors.push(file+' missing '+target);continue}
      if(!anchor||!target.endsWith('.html'))continue
      if(pages.get(target)?.includes('id="'+anchor+'"'))continue
      if(anchor==='draft'&&['design/','options/09_design/','delivery/09_design/'].some(d=>target.startsWith(d)))continue
      if(target==='replay.html'&&anchor.startsWith('case-')&&Object.hasOwn(TicketReplay.presets,anchor.slice(5)))continue
      errors.push(file+' broken anchor '+ref)
    }
  }
  assert.deepEqual(errors,[])
})

test('highlighting never changes a character, prefix space, or line number in a cited Rust range',()=>{
  const sources=new Map()
  let ranges=0
  for(const l of [...lessons,...labArticles()]){
    for(const [,ref] of l.source.matchAll(/\]\(([^)]+\.rs#L[^)]+)\)/g)){
      const e=evidence(ref,l.file)
      if(!sources.has(e.path))sources.set(e.path,readFileSync(resolve(repo,e.path),'utf8').split('\n'))
      const raw=sources.get(e.path)
      const numbers=[]
      for(const row of e.content.split('\n')){
        const [,flag,n,s]=row.match(/^<span class="line( marked)?"><i>(\d+)<\/i><span class="rs-text">(.*)<\/span><\/span>$/)
        assert.equal(decode(s),raw[Number(n)-1],e.path+'#L'+n)
        if(flag)numbers.push(+n)
      }
      assert.deepEqual(numbers,Array.from({length:e.to-e.from+1},(_,i)=>e.from+i),ref)
      ranges++
    }
  }
  assert.ok(ranges>=2191)
  assert.ok(sources.size>=109)
  assert.match(rustLine('let n = x < 2; // "<i>"',7,true,true),/id="L7".*&lt; 2.*&lt;i&gt;/)
  assert.equal(escape('a<&">'),'a&lt;&amp;&quot;&gt;')
  assert.throws(()=>evidence('a.rs','a.md'),/行号/)
  assert.throws(()=>evidence('a.rs#L1','a.md'),/路径/)
  assert.throws(()=>evidence('tests/spot_examples.rs#L5-L300','a.md'),/范围/)
  assert.throws(()=>tableRows('| x | y |\n| -- | -- |\n| x |'),/表格/)
  assert.throws(()=>inline('[x](https://example.invalid/)','a.md'),/相对链接/)
})

test('walkthrough commands are specific and the Rust runner rejects a successful empty filter',()=>{
  const cases=walkCommands(lessons)
  assert.equal(cases.size,179)
  const command=cases.keys().next().value,filter=command.split(' ').at(-1)
  assert.throws(()=>verifyCommand(command,'test result: ok. 0 passed'),/没有运行/)
  assert.throws(()=>verifyCommand(command,'test other ... ok\ntest result: ok. 1 passed'),/没有运行/)
  assert.equal(verifyCommand(command,'test module::'+filter+' ... ok\ntest result: ok. 1 passed'),1)
  assert.throws(()=>walkCommands([{id:'bad',source:'\x60cargo test --all\x60'}]),/命令格式/)
})
