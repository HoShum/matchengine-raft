// A small, intentionally limited renderer. The checked-in Markdown is the source of each lesson.
// It understands paragraphs, lesson headings, simple tables, lists and the scene/lab comments.
import { readFileSync as read, readdirSync as list, existsSync, writeFileSync as write } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import './assets/rust-code.js'
import './assets/studio.js'
import './assets/policies.js'
import './assets/models.js'
import './assets/desks.js'
import './assets/options.js'
import './assets/delivery.js'
import './assets/recovery.js'
import { maps } from './maps.mjs'
import { actors, routes } from './routes.mjs'
import { questions } from './review.mjs'
import { terms } from './terms.mjs'
import { modules, tracks, revision, companionMap, designLinks } from './course.mjs'

export const root = dirname(fileURLToPath(import.meta.url))
const repo = resolve(root, '../..')
const load = file => read(resolve(root, file), 'utf8')
const pathTo = (file, target) => relative(dirname(file), target).split(sep).join('/')
const home = 'learning_roadmap.html'
const auto = '\n\n<!-- course navigation -->'
const clean = s => s.split(auto)[0].trim()
const generated = '<!-- 由 build.mjs 从同名讲义生成。请编辑 Markdown。 -->'
const html = path => path.replace(/\.md(?=#|$)/,'.html')
export const {escape,rustLine}=globalThis.RustCode
const safe = (ok, msg) => { if (!ok) throw new Error(msg) }
const pad = i => String(i).padStart(2,'0')
const rust = new Map()

export function evidence(url, file) {
  const m = url.match(/^([^#]+\.rs)#L(\d+)(?:-L(\d+))?$/)
  safe(m, '源码引用缺少行号 '+url)
  const abs = resolve(root, dirname(file), m[1])
  const path = relative(repo, abs).split(sep).join('/')
  safe(/^docs\/tutorial\/tests\/(?:engine|spot|perp|worker|options|delivery)_examples\.rs$/.test(path)||/^(?:match_engine|ledger|perp_ledger|options_ledger|delivery_ledger|order_system|shared|market_data_system)\/[\w./-]+\.rs$/.test(path),'源码路径错误 '+path)
  if (!rust.has(abs)) rust.set(abs,load(abs).split('\n'))
  const lines=rust.get(abs)
  const from=Number(m[2]), to=Number(m[3] || from)
  safe(from>0 && to>=from && to<=lines.length && to-from<100,'源码范围错误 '+url)
  const first=Math.max(1,from-3)
  const content=lines.slice(first-1,to+3).map((line,i)=>
    rustLine(line,first+i,i+first>=from && i+first<=to)).join('\n')
  return {path, from, to, content, hash:'#L'+from+(from===to?'':'-L'+to)}
}

export function inline(str,file) {
  return escape(str).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_,label,url)=>{
    safe(!/^[a-z]+:/i.test(url), '仅允许相对链接 '+url)
    if (url.includes('.rs#')) {
      const e=evidence(url,file)
      const link=e.path.startsWith('docs/tutorial/')?url:'https://github.com/HoShum/matchengine-raft/blob/'+revision+'/'+e.path+e.hash
      return '<a class="source-link" href="'+link+'" data-path="'+e.path+'" data-hash="'+e.hash+'">'+label+'</a>'
    }
    return '<a href="'+html(url)+'">'+label+'</a>'
  }).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+?)\x60/g,'<code>$1</code>')
}
const chunks = s => clean(s).split(/\n\n+/)
export const labArticles=()=>['replay.md','expiry.md'].map(file=>({dir:'',file,page:html(file),source:load(file)}))
export function collect() {
  const lessons=[]
  for (const [id,dir,module,goal] of modules) {
    if(!existsSync(resolve(root,dir))) continue
    const paths = list(resolve(root,dir)).filter(s=>/^\d+_[\w-]+\.md$/.test(s)).sort()
    for (const [no,path] of paths.entries()) {
      const file=dir+'/'+path
      const source=clean(load(file))
      const [title,bar,lead,...body]=chunks(source)
      const course=id+'.'+(no+1)
      safe(path.startsWith(pad(no+1)+'_') && title.startsWith('# ') && bar.includes('· '+course+'　'), '课程编号错误 '+file)
      lessons.push({id:course,group:id[0],dir,module,goal,file,page:html(file),title:title.slice(2),lead,body,source})
    }
  }
  const byId=new Map(lessons.map(l=>[l.id,l]))
  const related=new Map(lessons.map(l=>[l.id,new Set()]))
  for(const [name,rows] of Object.entries({...companionMap,D1:designLinks})){
    for(const [index,ids] of rows.entries()){
      const key=name+'.'+(index+1)
      for(const other of ids.split(' ')){
        safe(related.has(key)&&related.has(other),'缺少对应课程 '+key+' / '+other)
        related.get(key).add(other)
        related.get(other).add(key)
      }
    }
  }
  for(const l of lessons)l.related=Array.from(related.get(l.id),id=>byId.get(id))
  return lessons
}
export function tableRows(text) {
  const rows=text.split('\n').map(row=>row.split('|').slice(1,-1).map(s=>s.trim()))
  safe(rows[0].length>=2 && rows.length>=3 && rows.every(r=>r.length===rows[0].length),'表格列不齐 '+text)
  return [rows[0], ...rows.slice(2)]
}
function table(text,file) {
  const [head,...rows]=tableRows(text)
  return '<div class="table"><table><thead><tr>'+head.map(h=>'<th scope="col">'+inline(h,file)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr>'+r.map((s,i)=>'<td data-label="'+escape(head[i])+'">'+inline(s,file)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function sourceCard(label,url,file,tour=false) {
  const e=evidence(url,file)
  const link=inline('['+label+']('+url+')',file)
  const info=escape(e.path)+' '+e.from+'–'+e.to
  const code='<div class="codebox"><div><div class="code-meta">'+link+'<small>'+info+'</small></div></div><pre tabindex="0" aria-label="Rust 源码"><code>'+e.content+'</code></pre></div>'
  if(tour) return code
  return '<details class="proof"><summary>'+escape(label)+'<small>'+info+'</small></summary>'+code+'</details>'
}
const figureMD=(name,prefix='')=>'!['+maps[name].desc+']('+prefix+'assets/'+name+'.svg)'
function bodyHTML({body,file}) {
  let scene, sceneData, n=0, nav=[], content='', lab='', quiz=false, tour=false, tourCount=0
  const close=()=>{if(quiz)content+='</div></details>'; if(tour)content+='</section>';quiz=tour=false}
  let section=''
  for(let i=0;i<body.length;i++) {
    const b=body[i]
    if(b.startsWith('![')) {
      const key=b.match(/^!\[.+?\]\((?:\.\.\/)*assets\/([a-z-]+)\.svg\)$/)?.[1]
      safe(Object.hasOwn(maps,key)&&b===figureMD(key,pathTo(file,home).replace(home,'')),'课程图引用 '+file)
      content+='<figure class="print-map"><div class="map-scroll" tabindex="0">'+maps[key].svg+'</div><figcaption>'+escape(maps[key].heading)+'</figcaption></figure>'
    } else if(b.startsWith('<!-- scene ')) {
      scene=b.split(' ')[2]
      sceneData=tableRows(body[i+1])
      safe(sceneData[0].length===5 && sceneData.length>=4,'动画表格需要五列、至少三步 '+file)
      content+='<button class="jump-scene" type="button">回到页首逐步播放 ↑</button>'
    } else if(b.startsWith('<!-- lab ')) {
      const key=b.split(' ')[2]
      safe([globalThis.TradingModels,globalThis.TradingDesks,{defense:true}].filter(o=>Object.hasOwn(o,key)).length===1,'实验缺失或重名 '+key+' '+file)
      lab=key
      content+='<section class="lab" id="lab" data-lab="'+key+'"><div class="lab-intro">'+inline(body[++i],file)+'</div><div class="lab-ui"></div></section>'
    } else if(b.startsWith('## ')) {
      close()
      section=b.slice(3)
      const anchor=section==='自检与设计练习'?'quiz':section==='源码核对'?'sources':'topic-'+(++n)
      nav.push([anchor,section])
      content+='<h2 id="'+anchor+'">'+inline(section,file)+'</h2>'
    } else if(b.startsWith('### ')) {
      close()
      const ref=b.slice(4).match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if(section==='自检与设计练习') {
        quiz=true
        content+='<details class="quiz"><summary>'+inline(b.slice(4),file)+'</summary><div class="answer">'
      } else if(ref && ref[2].includes('.rs#')) {
        tour=true
        if(!tourCount)content+='<div id="tour-controls"></div>'
        content+='<section class="tour-step" id="stop-'+(++tourCount)+'"><h3><span>'+pad(tourCount)+'</span> '+escape(ref[1])+'</h3>'+sourceCard(ref[1],ref[2],file,true)
      } else content+='<h3>'+inline(b.slice(4),file)+'</h3>'
    } else if(section==='源码核对') {
      for(const m of b.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) content+=sourceCard(m[1],m[2],file)
    } else if(b.startsWith('|')) content+=table(b,file)
    else if(b.startsWith('- ') || /^\d+\. /.test(b)) {
      const tag=b.startsWith('- ')?'ul':'ol'
      content+='<'+tag+'>'+b.split('\n').map(s=>'<li>'+inline(s.replace(/^(?:-|\d+\.) /,''),file)+'</li>').join('')+'</'+tag+'>'
    } else if(b.startsWith('> ')) content+='<blockquote>'+inline(b.slice(2),file)+'</blockquote>'
    else content+='<p>'+inline(b,file)+'</p>'
  }
  close()
  return {content,nav,scene,sceneData,lab,tourCount}
}

function shell({title,page,id,nav,hero,main,foot='',n=0,scripts=[]}) {
  const prefix=pathTo(page,home).replace(home,'')
  const at=prefix+'assets/'
  return '<!doctype html>\n'+generated+'\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>'+escape(title)+' · 交易系统课</title><link rel="stylesheet" href="'+at+'learn.css"><noscript><style>#menu,.complete,.jump-scene,.player,.meter,.term-filter,.path-tools,.path-stage,.path-dots,.policy-work,.policy-footer,.review-tools,#review-note,.check-question>button,a[href="#draft"],.lab-ui{display:none!important}.hero .wrap{grid-template-columns:1fr}.no-script{font-size:15px;line-height:1.7;padding-block:12px}.no-script a{text-decoration:underline}</style></noscript></head>\n'+
   '<body data-root="'+prefix+'" data-id="'+id+'"><a class="skip" href="#main">跳至正文</a>'+
   '<header class="top"><div class="wrap"><a class="brand" href="'+prefix+home+'"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M2 4H18V9H2ZM10 12H26V17H10ZM2 20H18V25H2Z" fill="currentColor"/></svg>交易系统课</a><nav class="sections" aria-label="本页导航">'+nav.map(([name,url])=>'<a href="'+url+'">'+name+'</a>').join('')+'</nav><a class="md" aria-label="查看本页 Markdown 讲义" href="'+page.split('/').pop().replace('.html','.md')+'">MD</a><button type="button" id="menu" aria-haspopup="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>目录</button></div><div id="read"></div></header>\n'+
   '<noscript><p class="no-script wrap">当前可阅读讲义、步骤表和源码。播放动画和交互实验需要启用 JavaScript。<a href="'+prefix+home+'#route">查找课程</a>　<a href="'+prefix+'design/workbook.md">纸笔设计手册</a></p></noscript>'+
   '<section class="hero" id="top"><div class="wrap">'+hero+'</div></section>\n<main id="main">'+main+'</main>'+foot+
   '<footer><div class="wrap"><span>Matchengine Raft　/　'+revision.slice(0,7)+'　·　教学演算</span><a href="#top">回到顶部 ↑</a></div></footer>'+
   '<dialog id="drawer" aria-label="搜索课程"><div class="drawer-head"><div><h2>全部课程</h2><small id="progress">共 '+n+' 课</small></div><button type="button" id="close" aria-label="关闭目录">×</button></div><div class="drawer-modes"><button type="button" id="by-course" aria-pressed="true">搜课程</button><button type="button" id="by-term" aria-pressed="false">查术语</button><a href="'+prefix+'glossary.html">词典</a><a href="'+prefix+'replay.html">逐笔调试</a></div><input type="search" id="search" placeholder="搜索课名、术语、函数或编号" aria-label="搜索课名、术语、函数或编号"><div id="results"></div></dialog>'+
   '<script src="'+at+'catalog.js"></script><script src="'+at+'terms.js"></script><script src="'+at+'models.js"></script><script src="'+at+'desks.js"></script><script src="'+at+'labs.js"></script><script src="'+at+'studio.js"></script><script src="'+at+'scenes.js"></script>'+(/^(O|C|R[45]\.)/.test(id)?'<script src="'+at+'options.js"></script><script src="'+at+'delivery.js"></script><script src="'+at+'expiry-scenes.js"></script>':'')+'<script src="'+at+'reader.js"></script><script src="'+at+'learn.js"></script>'+scripts.map(name=>'<script src="'+at+name+'.js"></script>').join('')+'</body></html>\n'
}
function player(scene,data) {
  return '<section class="player" data-scene="'+scene+'" data-frames="'+escape(JSON.stringify(data))+'" aria-label="分步动画"><div class="stage"></div><div class="caption" aria-live="polite"></div><div class="controls"><button type="button" class="play">播放</button><button type="button" class="back" aria-label="上一步">←</button><span class="dots"></span><button type="button" class="next" aria-label="下一步">→</button><select class="speed" aria-label="动画速度"><option value="0.7">0.7×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></div></section>'
}
// Only offer a simulation where its inputs match the current reading task.
function practiceLinks(id,lessons){
  const tools=[]
  const add=(title,link)=>tools.push({title,link})
  if(/^(O1\.|C1\.|C2\.[1234]$|O8\.5$|C7\.6$)/.test(id))add('同步拖动期权与交割的损益曲线','expiry.html')
  for(const c of RecoveryLab.cases)if(c.links.includes(id))add('故障演练 · '+c.title,'recovery.html#fault-'+c.key)
  for(const r of routes.slice(8))if(r.steps.some(s=>s.ref===id))add('消息动画 · '+r.title,'architecture.html#path-'+r.key)
  if(id==='O9.5'||id==='C9.5'){
    const start=lessons.find(l=>l.id===(id==='O9.5'?'R4.1':'R5.1'))
    add('完成设计后，从本服务源码第一课读起',start.page)
  }
  return tools
}

const productPaths={
  O:['O1.1','O9.1','R4.1','price','premium','buyback','option-end'],
  C:['C1.1','C9.1','R5.1','delivery','auction','settle','posting']
}
function courseShortcuts(track,lessons){
  const keys=productPaths[track]
  if(!keys)return ''
  const labels=['从第一课开始','写一份独立方案','按顺序读源码']
  const items=keys.slice(0,3).map((id,i)=>'<a href="'+lessons.find(l=>l.id===id).page+'">'+labels[i]+'　'+id+' →</a>')
  return '<nav class="product-shortcuts" aria-label="'+tracks[track][1]+'学习入口">'+items.join('')+'</nav>'
}
function serviceIntro(service,entries){
  const track=service==='options'?'O':service==='delivery'?'C':''
  if(!track)return ''
  const [first,project,walk,...keys]=productPaths[track]
  const [lesson,design,source]=[first,project,walk].map(id=>entries.find(l=>l.id===id))
  const link=(l,title)=>'['+title+']('+pathTo(service+'/README.md',l.file)+')'
  const scenes=keys.map(key=>'['+routes.find(r=>r.key===key).title+'](../architecture.html#path-'+key+')')
  const n=entries.indexOf(design),k=entries.indexOf(source)
  return '\n'+tracks[track][2]+'本服务共 '+entries.length+' 课。先学 '+n+' 课原理，交付 '+(k-n)+' 份设计练习，最后用 '+(entries.length-k)+' 课走读真实实现。\n\n'+
    '1. '+link(lesson,'从第一课开始')+'。先读单位，播放每一帧，再改条件重算。\n'+
    '2. '+link(design,'独立设计一套服务')+'。可以在课页填写、保存、导出，或在[纸笔设计手册](workbook.md)上作答。\n'+
    '3. '+link(source,'进入本服务的源码走读')+'。如果没有读过 Rust，可以先看[走读准备](../source/README.md)。\n\n'+
    '**串起服务**　'+scenes.join(' · ')+'\n\n[到期曲线对比](../expiry.html) · [两本账的故障演练](../recovery.html) · [模块测验](../review.html#check-'+track+'1)\n'
}

export function renderLesson(l,lessons,i) {
  const {content,nav,scene,sceneData,lab,tourCount}=bodyHTML(l)
  safe(scene && sceneData,'课程缺少场景 '+l.file)
  const href=dest=>pathTo(l.page,dest)
  const [prev,next]=[lessons[i-1],lessons[i+1]]
  const group=l.group
  const here=lessons.filter(a=>a.dir===l.dir)
  const modLink=href(home)+'#'+l.id.split('.')[0]
  const hero='<div class="intro"><a class="eyebrow" href="'+modLink+'">'+tracks[group][1]+'　/　'+l.module+'</a><h1>'+escape(l.title)+'</h1><p>'+inline(l.lead,l.file)+'</p><div class="module-pips" aria-label="模块内课程"><span>'+l.id+'</span>'+here.map(a=>'<a href="'+href(a.page)+'" aria-label="'+escape(a.id+' '+a.title)+'" title="'+escape(a.title)+'"'+(a===l?' aria-current="page"':'')+'></a>').join('')+'</div></div>'+player(scene,sceneData)
  const aside='<aside><a class="backlink" href="'+modLink+'">'+escape(l.module)+'</a><nav aria-label="章节定位">'+nav.map(([id,title])=>'<a href="#'+id+'">'+escape(title)+'</a>').join('')+'</nav><div class="meter"><span>课程进度</span><span class="progress-text"></span><progress aria-label="全课程已学完课数" max="'+lessons.length+'" value="0"></progress></div></aside>'
  const extras=practiceLinks(l.id,lessons)
  const tools=!extras.length?'':'<nav class="related practice" aria-label="延伸实验"><strong>把这一课放回整笔交易</strong>'+extras.map(t=>'<a href="'+href(t.link)+'"><span>'+escape(t.title)+' →</span></a>').join('')+'</nav>'
  const bridge=tools+'<nav class="related" aria-label="关联课程"><strong>'+(group==='R'?'回到原理与设计':'对应的源码走读')+'</strong>'+l.related.map(c=>'<a href="'+href(c.page)+'"><b>'+c.id+'</b><span>'+escape(c.title)+'</span></a>').join('')+'</nav>'
  const check=here.at(-1)===l?'<div class="check-end"><strong>本模块学完了</strong><a href="'+href('review.html')+'#check-'+l.id.split('.')[0]+'">换个条件再做三题 →</a></div>':''
  const main='<div class="reading wrap">'+aside+'<article>'+content.replace('<h2 id="sources">',bridge+'<h2 id="sources">')+check+'<button class="complete" aria-pressed="false" type="button">标记学完</button></article></div>'
  const step=(obj,text,dir)=>'<a class="'+dir+'" href="'+href(obj?.page||home)+'"><small>'+text+'</small>'+(obj?obj.id+'　'+escape(obj.title):'返回学习路线')+'</a>'
  const foot='<nav class="bottom" aria-label="前后课程"><div class="wrap">'+step(prev,'← 上一课','previous')+step(next,'下一课 →','forward')+'</div></nav>'
  return shell({...l,hero,main,foot,n:lessons.length,nav:[[group==='R'?'导读':globalThis.DesignStudio.bookFor(l.id)?'任务':'原理','#main'],...(globalThis.DesignStudio.bookFor(l.id)?[['写方案','#draft']]:[]),...(lab?[['实验','#lab']]:[]),...(tourCount?[['逐步走读','#tour-controls']]:[]),['练习','#quiz'],['源码','#sources']]})
}

function acceptancePage(lessons){
  const {parts}=globalThis.DesignPolicies
  const page='design/acceptance.html',title='你写下的规则，经得起反例吗？'
  const lead='接手一份有缺陷的设计。每次只改一条规则，观察哪些案例因此通过，又有哪些仍对不上。每个案例都从独立的初始状态开始。'
  const limit='这里只执行选择的规则，逐项核对手算预期。全部通过也只说明这些观察点吻合。请另写一组能推翻自己方案的新输入，说明性能、并发和权限还需怎样验证。'
  const hero='<div><a class="eyebrow" href="../'+home+'#track-D">毕业设计　/　方案验收台</a><h1>'+title+'</h1></div><p>'+lead+'</p>'
  const nav=[['修改规则','#acceptance'],['手算底稿','#fixtures'],['毕业设计','../'+home+'#track-D'],['逐笔调试','../replay.html']]
  let md='# '+title+'\n\n[方案验收台](acceptance.html) · [空白设计手册](workbook.md) · [毕业设计](README.md)\n\n'+lead+' '+limit+'\n'
  let tabs='',transcript=''
  for(const part of parts){
    const target='plan-'+part.key
    tabs+='<a href="#'+target+'" data-bench="'+part.key+'">'+part.title+'<span></span></a>'
    md+='\n## '+part.title+'\n\n'+part.goal+'\n\n'
    transcript+='<details id="'+target+'"><summary>'+part.title+'　·　'+part.experiments.length+' 例</summary><p>'+escape(part.goal)+'</p><ol>'
    part.decisions.forEach(([title,items],i)=>{
      md+=(i+1)+'. '+title+'。可选做法有「'+items.join('」「')+'」。\n'
    })
    for(const [j,exp] of part.experiments.entries()){
      const l=lessons.find(l=>l.id===exp.lesson)
      safe(l,'方案验收缺少课程 '+exp.lesson)
      const expected=part.labels.map((label,i)=>label+' '+exp.expected[i]).join('，')+'。'
      md+='\n### '+exp.name+'\n\n'+exp.input+'\n\n<details>\n<summary>核对预期</summary>\n\n'+expected+'\n\n'+exp.why+' [回看 '+l.id+']('+pathTo(page,l.file)+')\n\n</details>\n'
      transcript+='<li><button type="button" data-fixture="'+part.key+'" data-row="'+j+'">'+escape(exp.name)+'</button><p>'+escape(exp.input)+'</p><p>'+escape(expected)+'</p><p>'+escape(exp.why)+' <a href="'+pathTo(page,l.page)+'">回看 '+l.id+'</a></p></li>'
    }
    transcript+='</ol></details>'
  }
  const btn=(name,cls)=>'<button type="button" class="'+cls+'">'+name+'</button>'
  const main='<div class="wrap" id="acceptance">'+
    '<nav class="policy-nav" aria-label="规则组">'+tabs+'</nav><p class="policy-goal"></p>'+
    '<div class="policy-work"><section class="rulesheet"><h2>你的方案</h2><p class="policy-notice">调整任意一项，会重新执行整组验收。</p><div class="pick-list"></div>'+
    '<div class="pick-tools">'+btn('看结果 ↓','to-results')+btn('撤销修改','policy-undo')+btn('载入初稿','policy-reset')+'</div>'+
    '<a class="policy-draft">回去写设计稿 →</a></section>'+
    '<section id="proofboard"><header><h2>逐例验收</h2><output class="group-result" aria-live="polite"></output></header><div class="proof-cases"></div>'+
    '<p class="proof-input"></p><div class="policy-frame"><div class="proof-steps" aria-label="选择观察项"></div>'+
    '<div class="policy-stage"><div class="proof-title"></div><div class="split-proof"><div><small>你的方案</small><strong></strong></div><i></i><div><small>手算预期</small><strong></strong></div></div>'+
    '<p class="frame-explain" aria-live="polite"></p></div>'+
    '<div class="policy-buttons">'+btn('播放','bench-play')+btn('←','bench-back')+'<span></span>'+btn('→','bench-next')+btn('首个差异','first-miss')+'</div></div>'+
    '<div class="proof-why"><p></p><a class="proof-lesson"></a></div>'+btn('回去改规则 ↑','to-picks')+'</section></div>'+
    '<div class="policy-footer"><div><strong class="overall"></strong><small class="write-note"></small></div>'+btn('导出全部验收记录','policy-export')+'</div>'+
    '<p class="learner-note">'+limit+'</p><article class="route-transcript" id="fixtures"><h2>手算底稿</h2><p>每一组的预期独立于网页规则。展开后可逐个核对，点击案例名能回到对应的演算。</p>'+transcript+'</article></div>'
  return {page:shell({title,page,id:'acceptance',hero,main,nav,n:lessons.length,scripts:['policies','acceptance']}),md}
}


function routePage(lessons){
  const title='一笔交易要经过谁的手？'
  const lead='跟着箭头看请求、凭据和成交分别往哪里去。切换到「先猜接收方」，点出你认为有资格接手的角色。'
  const hero='<div><a class="eyebrow" href="'+home+'#route">交易系统课　/　服务关系图</a><h1>'+title+'</h1></div><p>'+lead+'</p>'
  const note='每个场景选取一条可能的先后顺序。箭头表示业务信息流向，包含拉取后得到的数据，省略网络往返、内部复制与部分确认。方框代表职责，小字是该角色最近收到的消息或处理结果。点方框可看职责。数字只在本场景内比较。'
  let md='# '+title+'\n\n[学习路线](learning_roadmap.md) · [打开交互图](architecture.html) · [逐笔核对金额](replay.md)\n\n'+note+'\n'
  const button=(name,cls)=>'<button type="button" class="'+cls+'">'+name+'</button>'
  md+='\n'+figureMD('order-flow')+'\n'
  let list='',choices=''
  for(const {key,title,lead,steps} of routes){
    md+='\n## '+title+'\n\n'+lead+'\n\n'
    choices+='<a href="#path-'+key+'" data-route="'+key+'">'+title+'</a>'
    list+='<details id="path-'+key+'"><summary>'+title+'　·　'+steps.length+' 步</summary><p>'+lead+'</p><ol>'
    for(const [i,{from,to,task,receipt,why,ref,kind}] of steps.entries()){
      const related=lessons.find(l=>l.id===ref)
      safe(related,'路线引用失效 '+ref)
      const transfer=actors[from][0]+(kind==='lost'?' ⇢ ':kind==='hold'?' ⤏ ':' → ')+actors[to][0]
      const name=transfer+'　'+receipt
      md+='### '+pad(i+1)+'　'+task+'\n\n**'+name+'**\n\n'+why+' [回看 '+ref+']('+related.file+')\n\n'
      list+='<li><button type="button" data-path="'+key+'" data-stop="'+i+'">'+escape(name)+'</button><p>'+escape(why)+' <a href="'+related.page+'">回看 '+ref+'</a></p></li>'
    }
    list+='</ol></details>'
  }
  const main='<div id="network" class="wrap" data-map="'+escape(JSON.stringify({actors,routes}))+'">'+
    '<nav class="path-choices" aria-label="场景">'+choices+'</nav><p class="path-brief"></p>'+
    '<div class="path-tools">'+button('播放','path-play')+button('← 上一步','path-prev')+'<output></output>'+button('下一步 →','path-next')+
    '<label><input type="checkbox" id="predict">先猜接收方</label></div>'+
    '<div class="path-stage"><div class="path-map"><div class="actor-board" role="group" aria-label="服务节点"></div><div class="map-legend"><span>当前发送方</span><span>接收方</span><span>中断或等待</span></div></div>'+
    '<div class="path-panel"><div class="path-task" aria-live="polite"></div><section class="who" hidden></section></div></div>'+
    '<div class="path-dots" aria-label="跳到指定步骤"></div><p class="learner-note">'+note+'</p>'+
    '<article class="route-transcript" id="transcript"><h2>逐步对照</h2><p>点任一条消息回到图上。也可以<a href="replay.html">逐笔推演现货和永续</a>，或<a href="recovery.html">排查期权和交割的异常</a>。</p>'+list+'</article></div>'
  const page=shell({title,page:'architecture.html',id:'architecture',hero,main,nav:[['看图','#network'],['逐步对照','#transcript'],['逐笔调试','replay.html'],['全部课程',home+'#route']],n:lessons.length,scripts:['network']})
  return {page,md:md.trimEnd()+'\n'}
}


function reviewPage(lessons){
  const title='换个条件，你会怎样判断？'
  const lead='每个模块三题，先计算，再判断，最后解释决定的依据。可以直接回看相关一课，改完再核对。成绩只留在本机，不影响学习顺序。'
  const hero='<div><a class="eyebrow" href="'+home+'#route">交易系统课　/　模块测验</a><h1>'+title+'</h1></div><p>'+lead+'</p>'
  let md='# '+title+'\n\n[学习路线](learning_roadmap.md) · [交互测验](review.html)\n\n'+lead+'\n'
  const letter=i=>'ABC'[i]
  let packs='',opts=''
  const answers=[]
  for(const [i,[key,,name]] of modules.entries()){
    const group=questions.filter(q=>q.module===key)
    safe(group.length===3&&group.filter(q=>!q.options).length===1,'每模块一题计算、两道判断 '+key)
    md+='\n## '+key+'　'+name+'\n'
    const last=lessons.filter(l=>l.id.startsWith(key+'.')).at(-1),next=lessons[lessons.indexOf(last)+1]
    packs+='<article class="check-pack" id="check-'+key+'" data-key="'+key+'"><h2>'+key+'　'+escape(name)+'</h2>'
    opts+='<option value="'+key+'">'+key+'　'+escape(name)+'</option>'
    for(const [num,q] of group.entries()){
      const l=lessons.find(l=>l.id===q.lesson)
      safe(l,'测验回看课程不存在 '+q.lesson)
      const answer=q.options?letter(q.answer)+'　'+q.options[q.answer]:q.answer+' '+q.unit
      const key=q.module+'-'+(num+1)
      answers.push({key,answer:q.answer,choice:!!q.options})
      md+='\n### '+(num+1)+'　'+q.prompt+'\n\n'+(q.options?q.options.map((s,i)=>'- '+letter(i)+'　'+s).join('\n'):'请填数字，单位为 '+q.unit+'。')+'\n\n<details>\n<summary>检查答案</summary>\n\n**'+answer+'**\n\n'+q.why+'\n\n[回看 '+l.id+'　'+l.title+']('+l.file+')\n\n</details>\n'
      const fields=q.options?q.options.map((o,i)=>'<label><input type="radio" name="guess" value="'+i+'"><b>'+letter(i)+'</b><span>'+escape(o)+'</span></label>').join(''):'<label class="guess-number"><input type="text" autocomplete="off" maxlength="24" name="guess" placeholder="只填数字" aria-label="填入数值，单位为'+q.unit+'">'+q.unit+'</label>'
      packs+='<form class="check-question" data-question="'+key+'"><fieldset><legend><b>'+pad(num+1)+'</b>'+escape(q.prompt)+'</legend>'+fields+'</fieldset><button type="submit">核对答案</button><output aria-live="polite"></output><noscript><details><summary>检查答案</summary><p>'+escape(answer)+'　'+escape(q.why)+'</p></details></noscript><div class="explain" hidden><strong>'+escape(answer)+'</strong><p>'+escape(q.why)+'</p><a href="'+l.page+'">回看 '+l.id+'　'+escape(l.title)+' →</a></div></form>'
    }
    const nextKey=modules[i+1]?.[0]
    packs+='<nav class="check-foot"><a href="'+last.page+'">← 回到 '+last.id+'</a>'+(next?'<a href="'+next.page+'">去学 '+next.id+' →</a>':'<a href="'+home+'">回到课程首页</a>')+(nextKey?'<a class="check-next" href="#check-'+nextKey+'">测下一组 '+nextKey+' →</a>':'')+'</nav></article>'
  }
  const main='<div id="reviews" class="wrap" data-answers="'+escape(JSON.stringify(answers))+'"><div class="review-tools"><select aria-label="选择测验模块">'+opts+'</select><button type="button" id="mistakes">找错题</button><button type="button" id="practice">重练本组</button><output id="review-score" aria-live="polite"></output></div><p class="learner-note" id="review-note">每次提交只核对这一题。修改后再提交会更新本题结果。</p>'+packs+'</div>'
  const nav=[['全部课程',home+'#route'],['术语词典','glossary.html'],['逐笔调试','replay.html']]
  const page=shell({title,page:'review.html',id:'review',hero,main,nav,n:lessons.length,scripts:['review']})
  return {md,page}
}


function glossary(lessons) {
  const title='遇到生词，先看一笔例子'
  const lead='查中文、英文或缩写。每个词先用一句话讲清意思，再把它放回一笔交易里。计算沿用示例市场的假设，规则以对应课程为准。'
  const hero='<div><a class="eyebrow" href="'+home+'">交易系统课　/　'+terms.length+' 个常用词</a><h1>'+title+'</h1></div><p>'+lead+'</p>'
  const groups=Array.from(new Set(terms.map(t=>t.group)))
  const cards=[]
  let md='# '+title+'\n\n[学习路线](learning_roadmap.md) · [查词与筛选](glossary.html)\n\n'+lead+'\n'
  let article=''
  for(const [i,group] of groups.entries()){
    article+='<section class="term-group" id="words-'+(i+1)+'"><h2>'+group+'</h2>'
    md+='\n## '+group+'\n'
    for(const t of terms.filter(t=>t.group===group)){
      const {name,alias,meaning,example}=t,l=lessons.find(l=>l.id===t.lesson)
      safe(l,'词典指向的课程不存在 '+name+' '+t.lesson)
      const label=l.id+'　'+l.title
      md+='\n### '+name+'　'+alias+'\n\n'+meaning+'\n\n'+example+'\n\n['+label+']('+l.file+')\n'
      cards.push({...t,href:l.page,title:l.title})
      article+='<article class="definition" id="term-'+cards.length+'"><header><h3>'+escape(name)+'</h3><span>'+escape(alias)+'</span></header><div><p>'+escape(meaning)+'</p><p class="term-eg">'+escape(example)+'</p><a href="'+l.page+'">'+escape(label)+' →</a></div></article>'
    }
    article+='</section>'
  }
  const main='<div class="dictionary wrap"><div class="term-filter"><input id="word" aria-label="查词" type="search" placeholder="试试 OI、保证金、幂等"><select id="term-group" aria-label="限定类别"><option value="">全部主题</option>'+groups.map(g=>'<option>'+escape(g)+'</option>').join('')+'</select><button id="all-terms" type="button">重置</button><output id="term-count" aria-live="polite">'+terms.length+' 个词</output></div><p class="term-empty" hidden>没有匹配的词，试着缩短关键词或重置主题。</p>'+article+'</div>'
  const nav=[['全部课程',home+'#route'],['逐笔调试','replay.html'],['查词','#main']]
  const page=shell({title,page:'glossary.html',id:'glossary',hero,main,nav,n:lessons.length})
  return {page,md,termsJS:'// 课内词典，由 build.mjs 从 terms.mjs 生成。\nwindow.courseTerms = '+JSON.stringify(cards,null,1)+'\n'}
}


function replayPage(lessons,file) {
  const [heading, ,lead,...body]=chunks(load(file))
  const title=heading.slice(2), page=html(file)
  const hero='<div><a class="eyebrow" href="'+home+'">交易系统课　/　逐笔调试</a><h1>'+escape(title)+'</h1></div><p>'+inline(lead,file)+'</p>'
  const main='<section class="wrap" id="replay" aria-label="跨服务调试台"></section><article class="overview" id="explain">'+bodyHTML({body,file}).content+'</article>'
  const nav=[['推演订单','#replay'],['手工核对','#explain'],['源码','#sources'],['全部课程',home+'#route']]
  return shell({title,page,id:'replay',hero,main,nav,n:lessons.length,scripts:['replay','replay-ui']})
}

function payoffPage(lessons) {
  const file='expiry.md',page=html(file),titleID='expiry'
  const [heading,,lead,...body]=chunks(load(file))
  const title=heading.slice(2)
  const hero='<div><a class="eyebrow" href="'+home+'#track-O">期权与交割　/　到期对照台</a><h1>'+escape(title)+'</h1></div><p>'+inline(lead,file)+'</p>'
  const main='<section class="wrap" id="expiry" aria-label="到期损益对照"></section><article class="overview" id="manual">'+bodyHTML({body,file}).content+'</article>'
  const nav=[['对比损益','#expiry'],['纸笔推导','#manual'],['源码','#sources'],['故障演练','recovery.html'],['全部课程',home+'#route']]
  return shell({title,page,id:titleID,hero,main,nav,n:lessons.length,scripts:['options','delivery','expiry']})
}

function recoveryPage(lessons) {
  const page='recovery.html',title='同一个意外，两本账怎样恢复？'
  const lead='并排看期权与交割合约的真实业务规则。播放到故障处会停下来，先选处理办法，再核对变化的数字。选错可以重试。'
  const note='每组从独立初态开始。两侧各用自己的单位、合约和账户。亮起的格子表示本步发生变化。步骤拆开了命令内部计算，部分中间量只能在源码里看到。'
  const hero='<div><a class="eyebrow" href="'+home+'#track-C">期权与交割　/　故障演练</a><h1>'+title+'</h1></div><p>'+lead+'</p>'
  const nav=[['开始演练','#recovery'],['纸笔复盘','#ledger-notes'],['对比损益','expiry.html'],['全部课程',home+'#route']]
  let md='# '+title+'\n\n[课程首页](learning_roadmap.md) · [打开故障演练](recovery.html) · [到期损益对照](expiry.md)\n\n'+lead+'\n\n'+note+'\n'
  let transcript=''
  for(const [i,{key,title,lead,links,fields,steps}] of RecoveryLab.cases.entries()){
    const heading=pad(i+1)+'　'+title
    const ref=links.map(id=>{
      const l=lessons.find(x=>x.id===id)
      safe(l,'故障演练关联课程不存在 '+id)
      return '['+l.id+' '+l.title+']('+l.file+')'
    }).join(' · ')
    let content=''
    md+='\n## '+heading+'\n\n'+lead+'\n'
    for(const [j,{name,option,coin,note,decision}] of steps.entries()){
      const heading=pad(j+1)+'　'+name
      const line=(group,list,start)=>'**'+group+'**　'+list.map((n,i)=>fields[start+i]+' '+n).join('　·　')
      const rows=[line('期权',option,0),line('交割',coin,3),note]
      content+='<h3>'+escape(heading)+'</h3>'+rows.map(s=>'<p>'+inline(s,'recovery.md')+'</p>').join('')
      md+='\n### '+heading+'\n\n'+rows.join('\n\n')+'\n'
      if(!decision)continue
      const {answers,prompt,correct}=decision
      const choose=answers.map(([name],i)=>'ABC'[i]+'　'+name)
      const explain=answers.map(([,note],i)=>'ABC'[i]+(i===correct?' 正确':'')+'　'+note)
      content+='<h4>'+escape(prompt)+'</h4><ul>'+choose.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ul><details class="quiz"><summary>查看每个选项的后果</summary>'+explain.map(s=>'<p>'+escape(s)+'</p>').join('')+'</details>'
      md+='\n**'+prompt+'**\n\n- '+choose.join('\n- ')+'\n\n<details>\n<summary>查看每个选项的后果</summary>\n\n'+explain.join('\n\n')+'\n\n</details>\n'
    }
    md+='\n'+ref+'\n'
    transcript+='<details id="fault-'+key+'"><summary>'+escape(heading)+'</summary><p>'+escape(lead)+'</p>'+content+'<p>'+inline(ref,'recovery.md')+'</p></details>'
  }
  const main='<section id="recovery" class="wrap" aria-label="双账本故障演练"></section><article class="overview route-transcript" id="ledger-notes"><h2>纸笔复盘</h2><p>'+note+'</p>'+transcript+'</article>'
  return {md,page:shell({title,page,id:'recovery',hero,main,nav,n:lessons.length,scripts:['recovery']})}
}


function roadmap(lessons,file) {
  const [heading,lead,...body]=chunks(load(file))
  const title=heading.slice(2)
  const {content}=bodyHTML({body,file})
  const hero='<div class="intro"><div class="eyebrow">MATCHENGINE RAFT　/　交互教程</div><h1>'+title+'</h1><p>'+lead+'</p><div class="actions"><a id="start" class="primary" href="'+lessons[0].page+'">从第一课开始　→</a><a href="replay.html">逐笔调试</a><a href="#route">查看 '+lessons.length+' 课</a></div></div>'+
    player('order',[['动作','卖价','可卖 X','成交 X','读图'],['限价 102 · 买 3','99','2','0','先找最便宜的卖家。甲挂出 2 枚，单价 99。'],['与甲成交','99','0','2','2 × 99 = 198 USDT。还差一枚，继续往上找。'],['与乙成交','102','0','3','再付 102。累计 300，3 枚的成交均价恰好为 100。'],['停在下一档之前','103','4','3','丙的报价高于 102，4 枚留在簿上。把两张小票交给账本。']])
  let route='<section class="route" id="route"><div class="wrap"><div class="route-lead"><h2>学习路线</h2><p>共 '+lessons.length+' 课　·　<span class="progress-text"></span></p></div>'
  const questionsByModule=modules.flatMap(([key])=>questions.filter(q=>q.module===key).map((q,i)=>({key:key+'-'+(i+1),lesson:q.lesson,answer:q.answer,choice:!!q.options})))
  route+='<details hidden id="study" data-revision="'+revision+'" data-questions="'+escape(JSON.stringify(questionsByModule))+'"><summary><strong class="study-label">学习记录</strong><small>查漏补缺、导出与合并</small></summary>'+
    '<p class="study-info"></p><nav class="study-suggestions" aria-label="建议的下一步"></nav><div class="backup-tools"><button type="button" class="study-save">导出记录</button><button type="button" class="study-load">选择记录文件</button><input id="study-file" type="file" accept=".json,application/json" hidden></div>'+
    '<p>记录只保存在本机。导出的 JSON 文件包含已学课程、最近一课、倍速、模块答题、验收规则和设计稿原文，注意保管。请只使用自己从本版导出的文件。</p>'+
    '<p>先预览，再决定是否合并。已完成课程取并集，其他项目只补空缺。本机已有的答题、设计稿和整套验收规则优先。</p><output class="backup-note" aria-live="polite"></output>'+
    '<div class="backup-action" hidden><button type="button" class="confirm-merge">确认合并</button><button type="button" class="cancel-merge">取消</button></div></details>'
  let md='## 学习路线\n\n共 '+lessons.length+' 课，按下列顺序从原理走到设计和源码。每课配有同名 HTML 交互版。\n'
  for(const [key,[name, ,summary]] of Object.entries(tracks)){
    if(!lessons.some(l=>l.group===key))continue
    route+='<section id="track-'+key+'" class="track"><div><h2>'+name+'</h2><p>'+summary+'</p>'+courseShortcuts(key,lessons)+'</div><div>'
    md+='\n### '+name+'\n\n'+summary+'\n'
    for(const [id,dir,module,goal] of modules.filter(m=>m[0][0]===key)) {
      const children=lessons.filter(l=>l.dir===dir)
      if(!children.length)continue
      route+='<details id="'+id+'" class="module"'+(id==='F1'?' open':'')+'><summary><span>'+id+'</span><div>'+module+'<small>'+goal+'</small></div><small>'+children.length+' 课</small></summary>'+children.map(l=>'<a data-lesson="'+l.id+'" href="'+l.page+'"><span>'+l.id+'</span>'+escape(l.title)+'</a>').join('')+'<a class="module-review" href="review.html#check-'+id+'"><span>测验</span>独立计算与判断　→</a></details>'
      md+='\n**'+id+'　'+module+'**　'+goal+'\n\n'+children.map(l=>'- ['+l.id+'　'+l.title+']('+l.file+')').join('\n')+'\n'
    }
    route+='</div></section>'
  }
  route+='</div></section>'
  const main='<nav class="guides wrap" aria-label="学习工具"><a href="architecture.html"><strong>服务关系图</strong><small>追踪 '+routes.length+' 条消息路径 →</small></a><a href="replay.html"><strong>逐笔调试台</strong><small>改订单，看现货和永续 →</small></a><a href="expiry.html"><strong>到期对照台</strong><small>拖动两条损益曲线 →</small></a><a href="recovery.html"><strong>故障演练</strong><small>排查两本账的差异 →</small></a><a href="glossary.html"><strong>术语词典</strong><small>按中英文查 '+terms.length+' 个词 →</small></a><a href="review.html"><strong>模块测验</strong><small>独立完成 '+questions.length+' 道题 →</small></a></nav><article class="overview">'+content+'</article>'+route
  const nav=[['先试一笔','#lab'],['撮合','#track-E'],['现货','#track-S'],['永续','#track-P'],['期权','#track-O'],['交割','#track-C'],['设计','#track-D'],['走读','#track-R']].filter(([,url])=>url==='#lab'||lessons.some(l=>l.group===url.slice(-1)))
  return [shell({title,page:home,id:'home',nav,hero,main,n:lessons.length,scripts:['review','policies','record']}),clean(load(file))+auto+'\n\n'+md]
}

export function build(check=false) {
  const lessons=collect()
  safe(lessons.length,'课程为空')
  const writeChanges=[]
  const save=(name,content)=>{
    if(existsSync(resolve(root,name)) && load(name)===content)return
    writeChanges.push(name)
    if(!check)write(resolve(root,name),content)
  }
  for(const [key,image] of Object.entries(maps))save('assets/'+key+'.svg',image.svg)
  const [road,md]=roadmap(lessons,'learning_roadmap.md')
  const network=routePage(lessons)
  save('architecture.html',network.page)
  save('architecture.md',network.md)
  const acceptance=acceptancePage(lessons)
  save('design/acceptance.html',acceptance.page)
  save('design/acceptance.md',acceptance.md)
  const review=reviewPage(lessons)
  save('review.html',review.page)
  save('review.md',review.md)
  const {page:wordPage,md:wordMD,termsJS}=glossary(lessons)
  save('glossary.html',wordPage)
  save('glossary.md',wordMD)
  save('assets/terms.js',termsJS)
  save(home,road)
  save('replay.html',replayPage(lessons,'replay.md'))
  save('expiry.html',payoffPage(lessons))
  const recovery=recoveryPage(lessons)
  save('recovery.html',recovery.page)
  save('recovery.md',recovery.md)
  save('learning_roadmap.md',md)
  for(const book of globalThis.DesignStudio.allBooks)save(book.link+'/workbook.md',globalThis.DesignStudio.extraMD(book,null,true))
  if(lessons.some(l=>l.group==='D'))save('design/workbook.md',globalThis.DesignStudio.exportMD(null,true))
  const cat=[]
  for (const [i,l] of lessons.entries()){
    const [a,b]=[lessons[i-1],lessons[i+1]]
    const link=(direction,o)=>o?'['+direction+' · '+o.title+']('+pathTo(l.file,o.file)+')':'[回到课程路线]('+pathTo(l.file,'learning_roadmap.md')+')'
    const bridge=(l.group==='R'?'回到原理与设计':'对应的源码走读')+'　'+l.related.map(c=>'['+c.id+' '+c.title+']('+pathTo(l.file,c.file)+')').join(' · ')
    const endGroup=!b||b.dir!==l.dir
    const check=endGroup?'[完成本模块三道测验]('+pathTo(l.file,'review.html')+'#check-'+l.id.split('.')[0]+')\n\n':''
    const practice=practiceLinks(l.id,lessons).map(t=>'['+t.title+']('+pathTo(l.file,t.link)+')').join(' · ')
    save(l.file,l.source+auto+'\n\n'+check+(practice?practice+'\n\n':'')+bridge+'\n\n---\n\n'+link('上一课',a)+' · '+link('下一课',b)+'\n')
    save(l.page,renderLesson(l,lessons,i))
    const terms=l.body.filter(s=>!s.startsWith('<!--')).join(' ').replace(/\]\([^)]*\)/g,']').replace(/[^\p{L}\p{N}._-]+/gu,' ')
    const symbols=new Set()
    for(const ref of l.body.join(' ').matchAll(/\]\(([^)]+\.rs#L[^)]*)\)/g)){
      const {path,from,to}=evidence(ref[1],l.file)
      const lines=rust.get(resolve(repo,path))
      symbols.add(path)
      const range=lines.slice(from-1,to).join(' ')
      for(const m of range.matchAll(/\b(?:fn|struct|enum|trait|impl|mod)\s+(\w+)|\b(\w{3,})\s*\(/g))symbols.add(m[1]||m[2])
    }
    cat.push({id:l.id,title:l.title,page:l.page,module:l.module,group:tracks[l.group][1],terms:terms+' '+[...symbols].join(' ')})
  }
  save('assets/catalog.js','// 课程检索索引，由 build.mjs 生成。\nwindow.courseCatalog = '+JSON.stringify(cat,null,1)+'\n')
  for(const service of ['match_engine','spot','perp','options','delivery','design','source']){
    const entries=lessons.filter(l=>service==='source'?l.group==='R':l.dir.startsWith(service+'/'))
    if(!entries.length)continue
    let s='# '+({match_engine:'撮合引擎',spot:'现货服务',perp:'永续服务',options:'期权服务',delivery:'交割合约服务',design:'毕业设计',source:'Rust 源码走读'})[service]+'\n\n[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)\n'
    s+=serviceIntro(service,entries)
    const diagram={match_engine:'queue-flow',spot:'spot-legs',perp:'perp-wallet',options:'option-payoff',delivery:'delivery-inverse',source:'rust-trail'}[service]
    if(diagram)s+='\n'+figureMD(diagram,'../')+'\n'
    if(service==='design')s+='\n[方案验收台](acceptance.html) · [30 个验收案例](acceptance.md) · [空白设计手册](workbook.md)\n'
    if(service==='source')s+='\n完成原理和毕业设计后进入。本模块共 '+entries.length+' 课。先读测试与状态变化，随后查看高亮 Rust。各服务的走读课与原理课放在同一个服务目录。\n\n已经完成某门设计，可以直接进入 [R4 期权](../options/90_source/01_contract.md) 或 [R5 交割合约](../delivery/90_source/01_listing.md)。想比较回报失败后的处理，从[同一故障的两本账](../recovery.html#fault-unbound)出发，再回到两条写入路径。\n'
    let last=''
    for(const l of entries){
      if(last!==l.module){
        s+='\n## '+l.module+'\n\n'+l.goal+'\n\n'
        if(l.id==='P6.1')s+=figureMD('risk-split','../')+'\n\n'
        last=l.module
      }
      s+='- ['+l.id+'　'+l.title+']('+pathTo(service+'/README.md',l.file)+') · [交互版]('+pathTo(service+'/README.md',l.page)+')\n'
    }
    save(service+'/README.md',s)
  }
  if(check&&writeChanges.length)throw new Error('请执行 node build.mjs 更新：'+writeChanges.join(', '))
  return {lessons:lessons.length,changed:writeChanges.length}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(build(process.argv.includes('--check')))
