// One set of choices runs all fixtures in its group. The score is derived, never stored.
;(() => {
  'use strict'
  const root=document.getElementById('acceptance')
  const {parts,normalize,verify,report}=globalThis.DesignPolicies
  const one=(s,el=root)=>el.querySelector(s),all=(s,el=root)=>Array.from(el.querySelectorAll(s))
  const make=(tag,value,cls='')=>{
    const n=document.createElement(tag)
    n.textContent=value
    n.className=cls
    return n
  }
  const find=id=>window.courseCatalog.find(l=>l.id===id)
  const storage='trading-design-policy-v1'
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const tabs=all('[data-bench]')
  const progress=one('.group-result'),play=one('.bench-play')
  const pad=i=>String(i).padStart(2,'0')
  const historyByPart=new Map(parts.map(p=>[p.key,[]]))
  let plans=normalize(),part,results,current,at,clock=null,canStore=true
  try{plans=normalize(JSON.parse(localStorage.getItem(storage)))}catch{canStore=false}
  const rows=()=>results[part.key].rows
  const active=()=>rows()[current]
  const historyStack=()=>historyByPart.get(part.key)
  const scroll=el=>el.scrollIntoView({block:'start'})
  const status=()=>{
    const passed=Object.values(results).reduce((n,r)=>n+r.passed,0)
    const count=Object.values(results).reduce((n,r)=>n+r.rows.length,0)
    const n=results[part.key].passed
    progress.textContent=n+' / '+rows().length+' 通过'
    one('.overall').textContent='整套方案　'+passed+' / '+count+' 例通过'
    one('.write-note').textContent=canStore?'选择保存在本机，导出含规则、结果和首个差异。':'浏览器限制了本地存储，离开前可先导出。'
    one('.policy-undo').disabled=!historyStack().length
    one('.policy-reset').disabled=plans[part.key].every((v,i)=>v===part.start[i])
    for(const tab of tabs){
      const key=tab.dataset.bench,r=results[key]
      tab.setAttribute('aria-current',key===part.key?'page':'false')
      one('span',tab).textContent=r.passed+' / '+r.rows.length
      tab.classList.toggle('all-passed',r.passed===r.rows.length)
    }
  }
  function stop(){
    clearTimeout(clock)
    clock=null
    play.setAttribute('aria-pressed','false')
    play.textContent=active()&&at===active().frames.length-1?'重播':'播放'
  }
  function draw(){
    const row=active(),f=row.frames[at]
    const list=all('.proof-steps button')
    list.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===at))
      b.classList.toggle('visited',i<=at)
    })
    one('.proof-title').textContent=pad(at+1)+'　'+f.name
    one('.policy-buttons span').textContent=pad(at+1)+' / '+pad(row.frames.length)
    one('.bench-back').disabled=at===0
    one('.bench-next').disabled=at===row.frames.length-1
    const [a,b]=all('.split-proof strong')
    a.textContent=f.actual
    b.textContent=f.expected
    const split=one('.split-proof')
    split.classList.toggle('mismatch',!f.ok)
    one('i',split).textContent=f.ok?'=':'≠'
    one('.frame-explain').textContent=f.note
    one('.first-miss').disabled=row.ok
    one('.first-miss').textContent=row.ok?'全部相符':'首个差异'
    play.textContent=clock!==null?'暂停':at===row.frames.length-1?'重播':'播放'
    if(!reduce.matches)for(const el of [a,b])el.animate([{transform:'translateY(7px)',opacity:.12},{transform:'none',opacity:1}],{duration:350})
  }
  function jump(i){stop();at=i;draw()}
  function run(){
    if(at===active().frames.length-1){stop();return}
    clock=setTimeout(()=>{at++;draw();run()},Math.max(3000,active().frames[at].note.length*135))
    play.textContent='暂停'
    play.setAttribute('aria-pressed','true')
  }
  play.onclick=()=>{
    if(clock!==null){stop();return}
    if(at===active().frames.length-1)jump(0)
    run()
  }
  for(const [selector,by,label] of [['.bench-back',-1,'上一个观察项'],['.bench-next',1,'下一个观察项']]){
    const btn=one(selector)
    btn.setAttribute('aria-label',label)
    btn.onclick=()=>jump(at+by)
  }
  one('.first-miss').onclick=()=>jump(active().miss)
  function select(index,keepAt=false){
    current=index
    const row=active()
    all('.proof-cases button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
    one('.proof-input').textContent=row.input
    one('.proof-steps').replaceChildren(...row.frames.map((f,i)=>{
      const button=make('button',pad(i+1),f.ok?'agree':'differ')
      button.setAttribute('aria-label',f.name+' · '+(f.ok?'相符':'有差异'))
      button.title=f.name
      button.onclick=()=>jump(i)
      return button
    }))
    one('.proof-why p').textContent=(row.ok?'本例通过。':'首个差异在「'+row.frames[row.miss].name+'」。')+row.why
    const link=one('.proof-lesson')
    link.href='../'+find(row.lesson).page
    link.textContent='复习 '+row.lesson+'　'+find(row.lesson).title+' →'
    jump(row.miss>=0?row.miss:keepAt?at:0)
  }
  function render(index,keepAt=false){
    results=Object.fromEntries(parts.map(p=>[p.key,verify(p,plans[p.key])]))
    status()
    one('.proof-cases').replaceChildren(...rows().map((exp,i)=>{
      const button=make('button','','case-btn'+(exp.ok?' good':' bad'))
      button.append(make('span',exp.ok?'✓':'×'),make('b',exp.name))
      button.setAttribute('aria-label',exp.name+' · '+(exp.ok?'通过':'有差异'))
      button.onclick=()=>select(i)
      return button
    }))
    select(index??Math.max(0,rows().findIndex(r=>!r.ok)),keepAt)
  }
  function change(values,remember=true){
    if(remember){
      historyStack().push([...plans[part.key]])
      if(historyStack().length>80)historyStack().shift()
    }
    plans[part.key]=[...values]
    try{localStorage.setItem(storage,JSON.stringify(plans));canStore=true}catch{canStore=false}
    all('.pick-list select').forEach((el,i)=>{el.value=String(values[i])})
    render(current,true)
  }
  function start(key,index){
    part=parts.find(p=>p.key===key)||parts[0]
    one('.policy-goal').textContent=part.goal
    one('.rulesheet h2').textContent='你的'+part.title+'规则'
    const draft=one('.policy-draft')
    draft.href='../'+find(part.draft).page+'#draft'
    draft.textContent='回到 '+part.draft+' 写设计稿 →'
    one('.pick-list').replaceChildren(...part.decisions.map(([label,items],i)=>{
      const box=make('label',pad(i+1)+'　'+label)
      const el=make('select','')
      items.forEach((val,n)=>el.add(new Option(val,String(n))))
      el.value=String(plans[part.key][i])
      el.onchange=()=>{
        const next=[...plans[part.key]]
        next[i]=Number(el.value)
        change(next)
      }
      box.append(el)
      return box
    }))
    render(index)
  }
  function openBench(key,index){
    start(key,index)
    try{history.replaceState(null,'','#plan-'+part.key)}catch{}
    scroll(index===undefined?root:one('#proofboard'))
  }
  one('.to-results').onclick=()=>scroll(one('#proofboard'))
  one('.to-picks').onclick=()=>scroll(root)
  one('.policy-undo').onclick=()=>change(historyStack().pop(),false)
  one('.policy-reset').onclick=()=>change(part.start)
  for(const tab of tabs)tab.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    openBench(tab.dataset.bench)
  }
  for(const b of all('[data-fixture]'))b.onclick=()=>openBench(b.dataset.fixture,Number(b.dataset.row))
  one('.policy-export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([report(plans)],{type:'text/markdown;charset=utf-8'}))
    const a=make('a','')
    a.href=url
    a.download='交易系统设计验收记录.md'
    root.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  function openFromHash(){
    if(!location.hash.startsWith('#plan-'))return
    start(location.hash.slice(6))
    requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}))
  }
  start(parts[0].key)
  window.addEventListener('hashchange',openFromHash)
  openFromHash()
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()}).observe(one('.policy-frame'))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
})()
