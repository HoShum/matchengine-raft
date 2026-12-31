// Directed information flow. A missing response has no receiving-side effect.
;(() => {
  'use strict'
  const root=document.getElementById('network')
  if(!root)return
  const {actors,routes}=JSON.parse(root.dataset.map)
  const one=(sel,node=root)=>node.querySelector(sel),all=(sel,node=root)=>Array.from(node.querySelectorAll(sel))
  const map=one('.actor-board'),task=one('.path-task'),predict=one('#predict')
  const dots=one('.path-dots'),play=one('.path-play'),next=one('.path-next'),inspect=one('.who')
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const fmt=n=>String(n).padStart(2,'0')
  const lesson=id=>window.courseCatalog.find(l=>l.id===id)
  const link=id=>'<a href="'+lesson(id).page+'">回看 '+id+'　'+esc(lesson(id).title)+' →</a>'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const receipt=(s,i)=>s.steps.slice(0,i+1).reduce((state,step)=>{
    if(step.kind!=='lost')state[step.to]=step.receipt
    return state
  },{})
  let route,at=0,timer=null,waiting=false,svg,cols=3
  const actorsOnMap=()=>all('.actor',map)
  function stop(){
    clearTimeout(timer)
    timer=null
    play.textContent=route&&at===route.steps.length-1?'重播':'播放'
    play.setAttribute('aria-pressed','false')
  }
  function graph(){
    const positions={}
    for(const btn of actorsOnMap())positions[btn.dataset.name]={
      x:btn.offsetLeft+btn.offsetWidth/2,y:btn.offsetTop+btn.offsetHeight/2,
      rx:btn.offsetWidth/2,ry:btn.offsetHeight/2
    }
    const path=(from,to)=>{
      const a=positions[from],b=positions[to]
      if(!a||!b)return ''
      const dx=b.x-a.x,dy=b.y-a.y
      // Skip the middle column through the row gap. A diagonal between the
      // outer columns can otherwise disappear behind an unrelated account.
      if(cols===3&&Math.abs(dx)>map.clientWidth*.52){
        const across=Math.abs(dy)>=2
        const dir=across?Math.sign(dy):1
        const edge=a.y+dir*a.ry
        const dest=b.y+(across?-dir:1)*(b.ry+3)
        const y=across?(edge+dest)/2-dir*3:edge+18
        return 'M'+a.x+','+edge+' V'+y+' H'+b.x+' V'+dest
      }
      const dx1=dx/(Math.hypot(dx,dy)||1),dy1=dy/(Math.hypot(dx,dy)||1)
      const margin=o=>Math.min((o.rx+1)/(Math.abs(dx1)||.0001),(o.ry+1)/(Math.abs(dy1)||.0001))
      return 'M'+(a.x+dx1*margin(a))+','+(a.y+dy1*margin(a))+' L'+(b.x-dx1*(margin(b)+3))+','+(b.y-dy1*(margin(b)+3))
    }
    const unique=new Set()
    let drawing='<defs><marker id="head-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path class="marker-head" d="M0,0 L10,5 L0,10Z"/></marker></defs>'
    for(const row of route.steps){
      const key=[row.from,row.to].sort().join('/')
      if(unique.has(key))continue
      unique.add(key)
      drawing+='<path class="quiet-path" d="'+path(row.from,row.to)+'"/>'
    }
    const step=route.steps[at]
    const d=path(step.from,step.to)
    svg.classList.toggle('path-warn',step.kind!=='ok')
    if(!waiting){
      drawing+='<path class="live-path" d="'+d+'" '+(step.kind==='lost'?'stroke-dasharray="4 5"':'marker-end="url(#head-arrow)"')+'/>'
      if(!motion.matches)drawing+='<circle r="5" class="path-bead"><animateMotion path="'+d+'" dur=".72s" begin="indefinite" fill="freeze" keyPoints="0;'+(step.kind==='lost'?'.5':'1')+'" keyTimes="0;1" calcMode="linear"/></circle>'
    }
    svg.innerHTML=drawing
    if(!waiting){
      one('animateMotion',svg)?.beginElement?.()
      if(step.kind==='lost'){
        const line=one('.live-path',svg),point=line.getPointAtLength(line.getTotalLength()/2)
        svg.insertAdjacentHTML('beforeend','<path class="failed-hop" d="M'+(point.x-6)+' '+(point.y-6)+' l12 12 m0 -12 l-12 12"/>')
      }
    }
  }
  function paint(){
    const step=route.steps[at],warning=step.kind!=='ok'
    all('.path-dots button').forEach((dot,i)=>dot.setAttribute('aria-pressed',String(at===i)))
    one('.path-tools output').textContent=fmt(at+1)+' / '+fmt(route.steps.length)
    one('.path-prev').disabled=at===0
    play.disabled=predict.checked
    next.disabled=waiting||at===route.steps.length-1
    play.textContent=timer!==null?'暂停':at===route.steps.length-1?'重播':'播放'
    const state=receipt(route,at-(waiting?1:0))
    for(const btn of actorsOnMap()){
      const key=btn.dataset.name,dest=!waiting&&step.to===key
      btn.classList.toggle('sending',step.from===key)
      btn.classList.toggle('arriving',dest&&!warning)
      btn.classList.toggle('stalled',dest&&warning)
      btn.setAttribute('aria-pressed','false')
      one('small',btn).textContent=dest&&step.kind==='lost'?'未收到':state[key]||'—'
    }
    inspect.hidden=true
    graph()
    task.innerHTML='<span class="path-origin">第 '+fmt(at+1)+' 步　/　'+actors[step.from][0]+' 发出</span><h2>'+esc(step.task)+'</h2>'+
      (waiting?'<p>点图中你认为应该接收这条消息的角色。</p><button class="reveal-path" type="button">看答案</button>':
      '<strong class="'+(warning?'path-warning':'')+'">'+actors[step.to][0]+'　·　'+esc(step.receipt)+'</strong><p>'+esc(step.why)+'</p>'+link(step.ref))
    if(waiting)one('.reveal-path').onclick=()=>{waiting=false;paint()}
    if(!motion.matches)task.animate([{opacity:.45},{opacity:1}],{duration:250})
  }
  function seek(i){
    stop()
    at=Math.max(0,Math.min(route.steps.length-1,i))
    waiting=predict.checked
    paint()
  }
  function choose(name,btn){
    const [title,scope,ref]=actors[name]
    if(waiting&&name===route.steps[at].to){
      waiting=false
      paint()
      one('.path-origin').textContent='选对了　/　'+actors[route.steps[at].from][0]+' → '+title
      return
    }
    stop()
    for(const other of actorsOnMap())other.setAttribute('aria-pressed',String(other===btn))
    inspect.hidden=false
    inspect.innerHTML='<strong>'+(waiting?'再试一次　·　':'职责　·　')+title+'</strong><p>'+scope+'</p>'+link(ref)
  }
  function start(key,idx=0){
    route=routes.find(r=>r.key===key)||routes[0]
    for(const a of all('[data-route]'))a.setAttribute('aria-current',a.dataset.route===route.key?'page':'false')
    one('.path-brief').textContent=route.lead
    cols=route.spots.some((k,i)=>i%3===2&&k!=='-')?3:2
    map.style.setProperty('--cols',cols)
    map.classList.toggle('two-col',cols===2)
    map.innerHTML='<svg aria-hidden="true"></svg>'
    svg=one('svg',map)
    route.spots.forEach((name,i)=>{
      if(name==='-')return
      const b=document.createElement('button')
      b.type='button'
      b.className='actor'
      b.dataset.name=name
      b.style.gridArea=(Math.floor(i/3)+1)+' / '+(i%3+1)
      b.innerHTML='<b>'+actors[name][0]+'</b><small></small>'
      b.onclick=()=>choose(name,b)
      map.append(b)
    })
    dots.replaceChildren(...route.steps.map((s,i)=>{
      const b=document.createElement('button')
      b.type='button'
      b.title=s.task
      b.setAttribute('aria-label','第 '+(i+1)+' 步')
      b.textContent=fmt(i+1)
      b.onclick=()=>seek(i)
      return b
    }))
    seek(idx)
  }
  function jump(key,idx=0){
    start(key,idx)
    try{history.replaceState(null,'','#path-'+key)}catch{}
    root.scrollIntoView({block:'start'})
  }
  for(const a of all('[data-route]'))a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    jump(a.dataset.route)
  }
  for(const b of all('[data-path]'))b.onclick=()=>jump(b.dataset.path,Number(b.dataset.stop))
  function run(){
    if(at===route.steps.length-1){stop();return}
    timer=setTimeout(()=>{at++;paint();run()},Math.max(4300,route.steps[at].why.length*115))
    play.textContent='暂停'
    play.setAttribute('aria-pressed','true')
  }
  predict.onchange=()=>seek(at)
  play.onclick=()=>{
    if(timer!==null){stop();return}
    if(at===route.steps.length-1)seek(0)
    run()
  }
  one('.path-prev').onclick=()=>seek(at-1)
  next.onclick=()=>seek(at+1)
  function loadPath(){
    if(!location.hash.startsWith('#path-'))return
    start(location.hash.slice(6))
    requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}))
  }
  start(routes[0].key)
  loadPath()
  window.addEventListener('hashchange',loadPath)
  new ResizeObserver(graph).observe(map)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()}).observe(map)
})()
