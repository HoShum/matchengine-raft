/* The text and tables remain readable without JavaScript. */
;(() => {
  'use strict'
  const one = (selector, node=document) => node.querySelector(selector)
  const all = (selector, node=document) => Array.from(node.querySelectorAll(selector))
  const {id,root} = document.body.dataset
  const catalog = window.courseCatalog
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const fmt = n => String(n).padStart(2,'0')
  const make = (tag,cls,text) => {
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    return el
  }
  const parse = s => {
    const m=s.replaceAll('−','-').replace(/,/g,'').match(/^([+-]?\d+(?:\.\d+)?)…?$/)
    return m ? +m[1] : NaN
  }

  // Keyed elements keep their identity across frames, so quantities actually grow and shrink.
  function board(el,kind,head,frames) {
    const stage=one('.stage',el)
    stage.innerHTML='<div class="scene-head"><span class="flag"></span><span class="scene-step"></span></div><div class="canvas"></div>'
    const area=one('.canvas',stage)
    const custom=globalThis.LessonScenes.mount(id,area,head,frames)
    if(custom)return custom
    if(kind==='order') {
      area.innerHTML='<div class="slip"><div><span>买入 X</span><span>限价 102</span></div><strong>3 <small>枚</small></strong><div class="coins"><i>X</i><i>X</i><i>X</i></div></div><div class="asks">'+
        [[103,4,'丙'],[102,1,'乙'],[99,2,'甲']].map(([p,v,u])=>'<div><span>'+u+'</span><b>'+p+'</b><i style="--vol:'+v+'"></i><strong>'+v+' 枚</strong></div>').join('')+'</div>'
      return i=>{
        all('.asks>div',area).forEach((row,j)=>{
          const gone=(i>0 && j===2)||(i>1 && j===1)
          row.classList.toggle('filled',gone)
          row.classList.toggle('active',j===([2,2,1,0][i]))
          one('strong',row).textContent=gone?'已成交':[4,1,2][j]+' 枚'
        })
        all('.coins i',area).forEach((coin,j)=>coin.classList.toggle('got',j<+frames[i][3]))
      }
    }
    // Prices, basis, PnL and funding share a chart only within a single unit of measure.
    // Clip the future part of each series until the learner explicitly advances.
    if(!['price','curve'].includes(kind))throw Error('缺少教学动画 '+id)
    const digits=frames.map(r=>r.slice(1,4).map(parse))
    const values=digits.flat().filter(Number.isFinite)
    const low=Math.min(...values),high=Math.max(...values),range=high-low||1
    const x=k=>68+k*360/(frames.length-1),y=v=>107-(v-low)*90/range
    const label=v=>String(+v.toFixed(5)).replace('-','−')
    const points=j=>digits.flatMap((r,k)=>Number.isFinite(r[j])?[x(k)+','+y(r[j])]:[]).join(' ')
    area.classList.add('plot')
    area.innerHTML='<svg viewBox="0 0 440 138" aria-hidden="true">'+
      '<defs><clipPath id="shown"><rect x="-440" y="0" width="440" height="118" class="curtain"/></clipPath></defs>'+
      '<path d="M68 17H428 M68 62H428 M68 107H428" stroke="currentColor" opacity=".19" stroke-dasharray="3 4"/>'+
      '<g fill="currentColor" font-size="12"><text x="1" y="21">'+label(high)+'</text><text x="1" y="111">'+label(low)+'</text>'+
      digits.map((_,k)=>'<text x="'+x(k)+'" y="131" text-anchor="middle">'+(k+1)+'</text>').join('')+'</g>'+
      (low<0&&high>0?'<path d="M68 '+y(0)+'H428" stroke="currentColor" stroke-opacity=".45"/>':'')+
      '<g clip-path="url(#shown)">'+[0,1,2].map(j=>'<polyline points="'+points(j)+'" class="line-'+j+'" fill="none" stroke-width="2.8" stroke-linejoin="round"/>').join('')+'</g>'+
      '<path class="time" d="M0 5V116" stroke="currentColor" stroke-dasharray="2 3"/>'+[0,1,2].map(j=>'<circle r="'+(8-j*2.4)+'" class="dot-'+j+'" />').join('')+'</svg>'
    const cells=head.slice(1,4).map(name=>{
      const box=make('div','cell','')
      box.append(make('span','cell-name',name),make('strong','',''))
      area.append(box)
      return box
    })
    return i=>{
      for(const el of all('.time,.curtain',area))el.style.transform='translateX('+x(i)+'px)'
      all('circle',area).forEach((c,j)=>{
        const good=Number.isFinite(digits[i][j])
        c.style.opacity=good?'1':'0'
        c.style.transform='translate('+x(i)+'px,'+y(good?digits[i][j]:low)+'px)'
      })
      cells.forEach((box,j)=>{
        const value=frames[i][j+1],changed=i>0&&frames[i-1][j+1]!==value
        box.classList.toggle('changed',changed)
        box.classList.toggle('negative',digits[i][j]<0)
        const text=one('strong',box)
        if(!reduce.matches&&text.textContent!==value)text.animate([{opacity:.12,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:350})
        text.textContent=value
      })
    }
  }
  function animate(el) {
    const [head,...frames]=JSON.parse(el.dataset.frames)
    const kind=el.dataset.scene, paint=board(el,kind,head,frames)
    const play=one('.play',el), last=frames.length-1
    const speed=one('.speed',el)
    const trace=kind==='sourceTrail'?make('button','trace-jump',''):null
    if(trace){
      trace.type='button'
      trace.onclick=()=>{
        stop()
        const button=all('#tour-controls .stop')[at]
        button.click()
        button.focus({preventScroll:true})
        one('#tour-controls').scrollIntoView({block:'start'})
      }
      el.append(trace)
      all('.tour-step').forEach((section,i)=>{
        const back=make('button','trace-back','↖ 回看第 '+(i+1)+' 帧')
        back.type='button'
        back.onclick=()=>focusFrame(i)
        section.append(back)
      })
    }
    let at=0, timer=null
    try {
      const v=localStorage.getItem('trade-course-speed')
      if(Array.from(speed.options).some(x=>x.value===v))speed.value=v
    }catch{}
    speed.onchange=()=>{
      try{localStorage.setItem('trade-course-speed',speed.value)}catch{}
      if(timer!==null){clearTimeout(timer);run()}
    }
    const dots=frames.map((row,i)=>{
      const b=make('button','dot','')
      b.setAttribute('aria-label','第 '+(i+1)+' 步 · '+row[0])
      b.addEventListener('click',()=>seek(i))
      one('.dots',el).append(b)
      return b
    })
    function stop(){
      clearTimeout(timer)
      timer=null
      play.textContent=at===last?'重播':'播放'
      play.setAttribute('aria-pressed','false')
    }
    function show(i){
      at=i
      const r=frames[i]
      if(trace)trace.textContent='读第 '+(i+1)+' 段源码　↘'
      paint(i)
      one('.flag',el).textContent=r[0]
      one('.scene-step',el).textContent=fmt(i+1)+' / '+fmt(frames.length)
      one('.caption',el).textContent=r[4]
      for(const row of all('.frame-table tbody tr'))row.classList.toggle('at-frame',Number(row.dataset.step)===i)
      one('.back',el).disabled=at===0
      one('.next',el).disabled=at===last
      dots.forEach((dot,j)=>dot.setAttribute('aria-pressed',String(j===i)))
      if(!reduce.matches)one('.caption',el).animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320})
    }
    function seek(i){show(Math.max(0,Math.min(last,i)));stop()}
    function run(){
      if(at===last){stop();return}
      play.textContent='暂停'
      play.setAttribute('aria-pressed','true')
      timer=setTimeout(()=>{show(at+1);run()},Math.max(3000,frames[at][4].length*145)/Number(speed.value))
    }
    play.onclick=()=>{
      if(timer!==null){stop();return}
      if(at===last)show(0)
      run()
    }
    one('.back',el).onclick=()=>seek(at-1)
    one('.next',el).onclick=()=>seek(at+1)
    el.onkeydown=e=>{
      if(e.target!==speed&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(at+(e.key==='ArrowRight'?1:-1))}
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
    new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()}).observe(el)
    function focusFrame(i){
      seek(i)
      el.scrollIntoView({block:'center'})
      play.focus({preventScroll:true})
    }
    for(const b of all('.jump-scene')){
      const table=b.nextElementSibling
      if(!table?.classList.contains('table'))continue
      table.classList.add('frame-table')
      all('tbody tr',table).forEach((row,i)=>{
        row.dataset.step=i
        const first=one('td',row),step=make('button','read-step',first.textContent)
        step.type='button'
        step.setAttribute('aria-label','查看第 '+(i+1)+' 帧 · '+first.textContent)
        step.onclick=()=>focusFrame(i)
        first.replaceChildren(step)
      })
      b.textContent='从头播放 ↑'
      b.after(make('span','frame-hint','点每行第一列，直接看这一帧'))
      b.onclick=()=>{focusFrame(0);run()}
    }
    seek(0)
  }
  function tours(){
    const stops=all('.tour-step')
    if(!stops.length)return
    const panel=one('#tour-controls')
    panel.innerHTML='<span>逐步走读</span><div></div><button class="show-all">展开全部</button>'
    let active=0
    const buttons=stops.map((step,i)=>{
      const b=make('button','stop',String(i+1))
      b.setAttribute('aria-label',one('h3',step).textContent)
      b.onclick=()=>select(i)
      one('div',panel).append(b)
      const next=make('button','tour-next',i===stops.length-1?'回看第一站 ↑':'读下一段 →')
      next.onclick=()=>{
        select((i+1)%stops.length)
        panel.scrollIntoView({block:'start'})
      }
      step.append(next)
      return b
    })
    function select(i) {
      active=i
      stops.forEach((s,k)=>{
        s.hidden=i!==-1&&i!==k
        buttons[k].setAttribute('aria-pressed',String(k===i))
        one('.tour-next',s).hidden=i===-1
      })
      one('.show-all',panel).textContent=i===-1?'逐段查看':'展开全部'
    }
    one('.show-all',panel).onclick=()=>select(active===-1?0:-1)
    const locate=()=>{
      const i=stops.findIndex(el=>'#'+el.id===location.hash)
      if(i<0)return
      select(i)
      panel.scrollIntoView({block:'start'})
    }
    select(0)
    locate()
    window.addEventListener('hashchange',locate)
  }
  const words=window.courseTerms
  function match(t,q) {
    const label=(t.name+' '+t.alias+' '+t.lesson).toLowerCase()
    const example=(t.meaning+' '+t.example).toLowerCase()
    return q.every(s=>label.includes(s))?2:q.every(s=>(label+' '+example).includes(s))?1:0
  }
  function wordPage(){
    const q=one('#word'),group=one('#term-group')
    if(!q)return
    const cards=all('.definition')
    function filter(){
      const query=q.value.trim().toLowerCase().split(/\s+/)
      let found=0
      for(const [i,t] of words.entries()){
        const show=(!group.value||group.value===t.group)&&match(t,query)
        cards[i].hidden=!show
        if(show)found++
      }
      for(const area of all('.term-group'))area.hidden=!one('.definition:not([hidden])',area)
      one('#term-count').textContent=found+' 个词'
      one('.term-empty').hidden=found!==0
    }
    q.oninput=group.onchange=filter
    one('#all-terms').onclick=()=>{q.value='';group.value='';filter();q.focus()}
    filter()
  }
  function wordResults(query,list) {
    const hits=words.map(t=>({t,rank:match(t,query)})).filter(x=>x.rank).sort((a,b)=>b.rank-a.rank)
    const frag=document.createDocumentFragment()
    for(const [i,{t}] of hits.entries()){
      const card=make('details','tiny-term','')
      card.open=(hits.length===1||i===0&&query[0]!=='')
      const summary=make('summary','',t.name)
      summary.append(make('small','',t.alias))
      const link=make('a','',t.lesson+'　'+t.title+' →')
      link.href=root+t.href
      card.append(summary,make('p','',t.meaning),make('p','term-eg',t.example),link)
      frag.append(card)
    }
    if(!hits.length)frag.append(make('p','','没有找到词条，换个词或切回「搜课程」。'))
    list.replaceChildren(frag)
    list.scrollTop=0
  }

  function navigation(){
    const storage='mer-tutorial-v1'
    const known=new Set(catalog.map(l=>l.id))
    const done=new Set()
    const lesson=catalog.find(l=>l.id===id)
    let last=null
    function sync(){
      try{
        const state=JSON.parse(localStorage.getItem(storage))
        done.clear()
        if(Array.isArray(state?.done))for(const key of state.done)if(known.has(key))done.add(key)
        last=known.has(state?.last)?state.last:null
      }catch{}
    }
    const persist=()=>{
      last=id
      try{localStorage.setItem(storage,JSON.stringify({done:[...done],last}))}catch{}
    }
    sync()
    if(lesson)persist()
    const complete=one('.complete'), drawer=one('#drawer'),search=one('#search')
    function refresh(){
      const recent=catalog.find(l=>l.id===last)
      if(recent&&one('#start')){
        const go=done.has(recent.id)?catalog.slice(catalog.indexOf(recent)+1).find(l=>!done.has(l.id))||catalog.find(l=>!done.has(l.id))||recent:recent
        one('#start').textContent='继续学习　'+go.id+' →'
        one('#start').href=root+go.page
      }
      if(complete){
        complete.textContent=done.has(id)?'✓ 已学完 · 撤回标记':'标记学完'
        complete.setAttribute('aria-pressed',String(done.has(id)))
      }
      for(const el of all('.progress-text, #progress'))el.textContent='已学 '+done.size+' / '+catalog.length+' 课'
      if(one('progress'))one('progress').value=done.size
      for(const el of all('[data-lesson]'))el.classList.toggle('done',done.has(el.dataset.lesson))
    }
    function update(){sync();refresh()}
    window.addEventListener('course-record',update)
    window.addEventListener('storage',e=>{if(e.key===storage||e.key===null)update()})
    window.addEventListener('pageshow',e=>{if(e.persisted)update()})
    if(complete)complete.onclick=()=>{
      const marked=complete.getAttribute('aria-pressed')==='true'
      sync()
      if(marked)done.delete(id);else done.add(id)
      persist()
      refresh()
    }
    refresh()
    let termMode=false
    function switchMode(terms){
      termMode=terms
      for(const m of [true,false])one(m?'#by-term':'#by-course').setAttribute('aria-pressed',String(m===terms))
      search.placeholder=terms?'中文、英文或缩写，如「ADL」':'搜索课名、术语、函数或编号'
      search.setAttribute('aria-label',search.placeholder)
      results()
      search.focus()
    }
    one('#by-term').onclick=()=>switchMode(true)
    one('#by-course').onclick=()=>switchMode(false)
    function results(){
      const words=search.value.trim().toLowerCase().split(/\s+/)
      const list=one('#results')
      if(termMode){wordResults(words,list);return}
      list.replaceChildren()
      let prior=''
      for(const l of catalog){
        if(!words.every(q=>(l.id+' '+l.title+' '+l.module+' '+l.group+' '+l.terms).toLowerCase().includes(q)))continue
        if(prior!==l.module){list.append(make('h3','',l.group+'　/　'+l.module));prior=l.module}
        const a=make('a',done.has(l.id)?'done':'','')
        a.href=root+l.page
        a.append(make('span','',l.id),document.createTextNode(l.title))
        if(l.id===id)a.setAttribute('aria-current','page')
        list.append(a)
      }
      if(!prior)list.append(make('p','','没有找到课程，试试“冻结”“均价”或“mark”。'))
      list.scrollTop=0
    }
    one('#menu').onclick=()=>{
      results()
      drawer.showModal()
      search.focus()
      one('[aria-current]',drawer)?.scrollIntoView({block:'center'})
    }
    one('#close').onclick=()=>drawer.close()
    drawer.onclick=event=>{if(event.target===drawer && event.clientX<drawer.getBoundingClientRect().left) drawer.close()}
    search.oninput=results
    document.addEventListener('keydown',e=>{
      if((e.key==='/'||e.key==='?')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!drawer.open&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){
        e.preventDefault()
        one('#menu').click()
        switchMode(e.key==='?')
      }
    })
    const headings=all('article h2')
    const scroll=()=>{
      one('#read').style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'
      const current=headings.filter(h=>h.getBoundingClientRect().top<=130).pop()
      for(const a of all('aside nav a'))a.classList.toggle('on',a.hash==='#'+current?.id)
    }
    window.addEventListener('scroll',scroll,{passive:true})
    scroll()
    function openModule(){
      const el=document.getElementById(location.hash.slice(1))
      if(el?.classList.contains('module')){el.open=true;el.scrollIntoView({block:'start'})}
    }
    window.addEventListener('hashchange',openModule)
    openModule()
    const server=one('meta[name=tutorial-server]')?.content
    for(const a of all('.source-link')){
      if(server==='repo'||(server&&a.dataset.path.startsWith('docs/tutorial/')))a.href=root+'source-view/'+a.dataset.path+a.dataset.hash
    }
  }
  all('.print-map').forEach(fig=>{
    const viewport=one('.map-scroll',fig)
    const btn=make('button','enlarge-map','放大图解')
    btn.setAttribute('aria-pressed','false')
    btn.type='button'
    btn.onclick=()=>{
      const on=fig.classList.toggle('enlarged')
      btn.textContent=on?'恢复大小':'放大图解'
      btn.setAttribute('aria-pressed',String(on))
      viewport.scrollLeft=0
      if(on)viewport.focus({preventScroll:true})
    }
    one('figcaption',fig).append(btn)
  })
  all('.player').forEach(animate)
  tours()
  wordPage()
  navigation()
  for(const lab of all('[data-lab]'))window.mountLab(lab,window.TradingModels)
})()
