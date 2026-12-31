// Loader for the self-contained edition. The archive is generated solely from the checked course.
// A real query URL lets the browser handle back/forward, opening tabs, bookmarks and in-page anchors.
;(async () => {
  'use strict'
  if(typeof DecompressionStream==='undefined')throw Error('此浏览器不支持本地解压，请用新版浏览器打开，或使用目录版。')
  function binary(encoded){
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
    const raw=atob(encoded),bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
    return bytes
  }
  async function decode(encoded){
    const input=new Blob([binary(encoded)]).stream()
    return new Response(input.pipeThrough(new DecompressionStream('gzip'))).json()
  }
  const {files,paths,blocks,shared}=JSON.parse(document.getElementById('archive').textContent)
  const homepage=paths.home
  const params=new URLSearchParams(location.search),requested=params.get('p')||'home'
  const page=Object.hasOwn(paths,requested)?paths[requested]:Object.hasOwn(files,requested)?requested:homepage
  const [{scripts,styles},chapter]=await Promise.all([decode(shared),decode(blocks[files[page]])])
  blocks.length=0
  const style=document.createElement('style')
  style.textContent=styles
  document.head.append(style)
  const nick=new Map(Object.entries(paths).map(([k,v])=>[v,k]))
  const src=chapter[page]
  const link=(path,hash='',back='')=>{
    const url=new URL(location.href)
    url.search=''
    url.hash=hash
    if(path!==homepage)url.searchParams.set('p',nick.get(path)||path)
    if(back)url.searchParams.set('from',back)
    return url.href
  }
  const run=name=>{
    if(!Object.hasOwn(scripts,name))throw Error('缺少本地文件 '+name)
    const el=document.createElement('script')
    el.textContent=scripts[name]
    document.body.append(el)
    el.remove()
  }
  const base='https://offline.invalid/'
  function local(a){
    const raw=a.getAttribute('href')
    if(!raw||raw.startsWith('#')||a.hasAttribute('download')||raw.startsWith('blob:')||raw.startsWith('data:'))return
    const ref=a.dataset.path
    if(ref&&Object.hasOwn(files,ref)){
      const dest=link(ref,a.dataset.hash||'',nick.get(page))
      if(a.href!==dest)a.href=dest
      return
    }
    if(/^[a-z]+:/i.test(raw)||raw.startsWith('//'))return
    const file=new URL(raw,base+page)
    const path=decodeURIComponent(file.pathname.slice(1))
    if(Object.hasOwn(files,path))a.href=link(path,file.hash,(path.endsWith('.md')||path.endsWith('.rs'))?nick.get(page):'')
  }
  const scan=el=>{
    if(!el?.querySelectorAll)return
    if(el.matches?.('a[href]'))local(el)
    for(const a of el.querySelectorAll('a[href]'))local(a)
  }
  globalThis.courseVolume=true
  const body=document.body
  const topLink=link(homepage)
  body.innerHTML=''
  if(page.endsWith('.html')){
    const parts=src.match(/<body data-root="([^"]*)" data-id="([^"]+)">([\s\S]*?)<script src=/)
    if(!parts)throw Error('交互页格式异常')
    const label=document.createElement('textarea')
    label.innerHTML=src.match(/<title>(.*?)<\/title>/)[1]
    document.title=label.value
    body.dataset.root=parts[1]
    body.dataset.id=parts[2]
    body.innerHTML=parts[3]
    for(const item of src.matchAll(/<script src="[^"]*assets\/([a-z-]+\.js)"><\/script>/g))run(item[1])
    const license=document.createElement('a')
    license.textContent='项目与字体许可'
    license.href=link('LICENSES.txt','',nick.get(page))
    document.querySelector('footer .wrap')?.append(license)
    scan(body)
    new MutationObserver(changes=>{
      for(const change of changes){
        if(change.type==='attributes')local(change.target)
        else for(const node of change.addedNodes)scan(node)
      }
    }).observe(body,{attributes:true,attributeFilter:['href'],childList:true,subtree:true})
    // All cross-page links were rewritten before rendering. Open dynamic targets only after scripts.
    const id=decodeURIComponent(location.hash.slice(1))
    if(id&&!/^(?:path-|case-|fault-|check-|stop-|plan-)/.test(id)){
      const target=document.getElementById(id)
      if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))
    }
  } else {
    run('rust-code.js')
    const {escape,rustLine}=globalThis.RustCode
    const rust=page.endsWith('.rs')
    const previous=params.get('from')
    const companion=page.replace(/\.md$/,'.html')
    const back=Object.hasOwn(paths,previous)?paths[previous]:Object.hasOwn(files,companion)&&companion!==page?companion:homepage
    const title=page.replace(/^docs\/tutorial\//,'')
    body.className='source-view '+(rust?'rust-source':'md-source')
    document.title=title+' · 交易系统课'
    body.innerHTML='<header class="top"><div class="wrap"><a class="brand" id="home">交易系统课</a><span class="sections">'+escape(title)+'</span><a id="back">返回课页</a><a id="raw">下载原文</a></div></header><main><pre><code></code></pre></main>'
    document.getElementById('home').href=topLink
    document.getElementById('back').href=link(back)
    const raw=document.getElementById('raw')
    raw.download=title.split('/').at(-1)
    raw.href=URL.createObjectURL(new Blob([src],{type:'text/plain;charset=utf-8'}))
    const code=body.querySelector('code')
    if(rust)code.innerHTML=src.split('\n').map((s,i)=>rustLine(s,i+1,false,true)).join('')
    else code.textContent=src
    run('reader.js')
    run('source-view.js')
  }
})().catch(err=>{
  const p=document.createElement('p')
  p.style.cssText='font:18px/1.8 sans-serif;max-width:720px;margin:10vh auto;padding:24px'
  p.textContent='暂时无法打开本页。'+err.message+' 可改用目录包中的 docs/tutorial/index.html。'
  document.body.replaceChildren(p)
})
