// Last submitted answers are personal to this browser. No score is sent to the server.
;(() => {
  'use strict'
  function check(entry,value){
    const input=String(value??'').normalize('NFKC').replaceAll('−','-').trim()
    if(entry.choice?!/^[012]$/.test(input):!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input))return null
    const n=Number(input)
    return Number.isFinite(n)?Math.abs(n-entry.answer)<1e-9:null
  }
  function totals(data,answers){
    let right=0,wrong=0
    for(const entry of answers){
      const state=check(entry,data[entry.key])
      if(state===true)right++
      if(state===false)wrong++
    }
    return {right,wrong,remaining:answers.length-right-wrong}
  }
  globalThis.Review={check,totals}
  if(typeof document==='undefined')return
  const root=document.getElementById('reviews')
  if(!root)return
  const one=(s,inEl=root)=>inEl.querySelector(s),all=(s,inEl=root)=>Array.from(inEl.querySelectorAll(s))
  const entries=JSON.parse(root.dataset.answers)
  const byId=new Map(entries.map(e=>[e.key,e]))
  const packs=all('.check-pack'),forms=all('.check-question')
  const current=one('.review-tools select'),mistakes=one('#mistakes')
  const store='trade-course-review-v1'
  let data={},active,saveOK=true
  try{
    const cached=JSON.parse(localStorage.getItem(store))
    if(cached&&typeof cached==='object')for(const e of entries){
      if(check(e,cached[e.key])!==null)data[e.key]=String(cached[e.key])
    }
  }catch{saveOK=false}
  function save(key){
    try{
      const other=JSON.parse(localStorage.getItem(store))
      if(other)for(const entry of entries){
        if(key!==entry.key&&check(entry,other[entry.key])!==null)data[entry.key]=String(other[entry.key])
      }
      localStorage.setItem(store,JSON.stringify(data))
    }catch{saveOK=false}
  }
  function counts(){
    const {right,wrong}=totals(data,entries)
    one('#review-score').textContent='答对 '+right+' / '+entries.length
    mistakes.textContent='找错题 · '+wrong
    mistakes.disabled=wrong===0
    for(const opt of current.options){
      const key=opt.value
      if(!opt.dataset.title)opt.dataset.title=opt.textContent
      const score=totals(data,entries.filter(e=>e.key.startsWith(key+'-')))
      opt.textContent=opt.dataset.title+'　'+score.right+'/3'
    }
    one('#review-note').textContent=saveOK?'每次只核对一题，分数以最后一次提交为准。「找错题」会定位到下一道答错的题。':'当前浏览器限制了存储，成绩只在本页有效。'
  }
  function display(form,result) {
    one('output',form).textContent=result===true?'答对了':result===false?'再想一遍':result===null?'请先选择或填入数字':''
    one('.explain',form).hidden=typeof result!=='boolean'
    form.classList.toggle('missed',result===false)
    form.classList.toggle('correct',result===true)
    one('[type=submit]',form).textContent=typeof result==='boolean'?'重新核对':'核对答案'
  }
  function pick(key,resetScroll=true){
    active=packs.find(p=>p.dataset.key===key)||packs[0]
    current.value=active.dataset.key
    for(const pack of packs)pack.hidden=active!==pack
    if(resetScroll)root.scrollIntoView({block:'start'})
  }
  for(const form of forms) {
    const entry=byId.get(form.dataset.question)
    const fields=form.elements.namedItem('guess')
    const cached=data[entry.key]
    if(cached!==undefined){fields.value=cached;display(form,check(entry,cached))}
    form.oninput=()=>display(form,undefined)
    form.onsubmit=e=>{
      e.preventDefault()
      const result=check(entry,fields.value)
      if(result!==null){
        data[entry.key]=fields.value
        save(entry.key)
        counts()
      }
      display(form,result)
    }
  }
  current.onchange=()=>{location.hash='check-'+current.value}
  const showHash=()=>pick(location.hash.slice('#check-'.length),location.hash.startsWith('#check-'))
  window.addEventListener('hashchange',showHash)
  one('#practice').onclick=()=>{
    for(const form of all('.check-question',active)){
      form.reset()
      display(form,undefined)
    }
    one('input',active).focus({preventScroll:true})
    one('#review-note').textContent='已收起本组解析，历史成绩会在重新提交后更新。'
  }
  let last=-1
  mistakes.onclick=()=>{
    const candidates=entries.map((e,i)=>check(e,data[e.key])===false?i:-1).filter(n=>n>=0)
    if(!candidates.length)return
    last=candidates.find(i=>i>last)??candidates[0]
    const form=forms[last]
    const key=entries[last].key.split('-')[0]
    pick(key,false)
    try{history.replaceState(null,'','#check-'+key)}catch{}
    form.reset()
    display(form,undefined)
    form.scrollIntoView({block:'center'})
    one('input',form).focus({preventScroll:true})
  }
  showHash()
  counts()
})()
