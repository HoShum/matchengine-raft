// The progress file is a course-specific set of answers. It never contains raw localStorage keys.
// Import can fill gaps but cannot replace the reader's answers, notes, or plan.
;(() => {
  'use strict'
  const fields={
    progress:'mer-tutorial-v1',answers:'trade-course-review-v1',speed:'trade-course-speed',
    plan:'trading-design-policy-v1',draft:i=>'matchengine-course-draft-v1-'+i
  }
  const limit=2*1024*1024
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
  const error=()=>{throw Error('记录内容不完整或格式有误。请选择从本版课程导出的 JSON 文件。')}
  function create(catalog,questions,revision){
    const known=new Set(catalog.map(l=>l.id))
    const {allTasks:tasks,normalize,score}=globalThis.DesignStudio
    const policies=globalThis.DesignPolicies,review=globalThis.Review
    const signature='matchengine-raft-course/1'
    const validAnswer=(q,value)=>typeof value==='string'&&value.length<=24&&review.check(q,value)!==null
    const speed=s=>['0.7','1','1.5','2'].includes(s)?s:null
    function clean(source){
      const done=new Set(Array.isArray(source.done)?source.done:[])
      const answers={}
      for(const q of questions){
        const v=source.answers?.[q.key]
        if(validAnswer(q,v))answers[q.key]=v
      }
      const drafts=normalize(source.drafts,tasks).map(d=>d.text.trim()?{...d,text:d.text.slice(0,20000)}:null)
      return {format:signature,revision,
        done:catalog.filter(l=>done.has(l.id)).map(l=>l.id),
        last:known.has(source.last)?source.last:null,speed:speed(source.speed),
        answers,drafts,plan:object(source.plan)?policies.normalize(source.plan):null}
    }
    function read(storage){
      const value=key=>{
        const raw=storage.getItem(key)
        try{return JSON.parse(raw)}catch{return null}
      }
      const progress=value(fields.progress)
      return clean({done:progress?.done,last:progress?.last,speed:storage.getItem(fields.speed),
        answers:value(fields.answers),plan:value(fields.plan),drafts:tasks.map((_,i)=>value(fields.draft(i)))})
    }
    function parse(raw){
      if(typeof raw!=='string'||raw.length>limit)error()
      let data
      try{data=JSON.parse(raw)}catch{error()}
      if(!object(data)||data.format!==signature)error()
      if(data.revision!==revision)throw Error('这份记录来自其他源码版本。请在对应版本的课程里打开。')
      if(!Array.isArray(data.done)||data.done.length>known.size||data.done.some(id=>!known.has(id))
        ||(data.last!==null&&!known.has(data.last))||(data.speed!==null&&!speed(data.speed))
        ||!object(data.answers)||!Array.isArray(data.drafts)||![10,tasks.length].includes(data.drafts.length))error()
      const safe=clean(data)
      if(Object.keys(data.answers).length!==Object.keys(safe.answers).length)error()
      for(const d of data.drafts){
        if(d!==null&&(!object(d)||typeof d.text!=='string'||d.text.length>20000||
          typeof d.primary!=='boolean'||typeof d.extra!=='boolean'))error()
      }
      if(data.plan!==null){
        if(!object(data.plan)||Object.keys(data.plan).length!==policies.parts.length)error()
        for(const p of policies.parts){
          const arr=data.plan[p.key]
          if(!Array.isArray(arr)||arr.length!==p.decisions.length||arr.some((n,i)=>n!==safe.plan[p.key][i]))error()
        }
      }
      return safe
    }
    function merge(current,incoming){
      return clean({
        done:current.done.concat(incoming.done),last:current.last||incoming.last,speed:current.speed||incoming.speed,
        answers:{...incoming.answers,...current.answers},plan:current.plan||incoming.plan,
        drafts:current.drafts.map((d,i)=>d||incoming.drafts[i])
      })
    }
    function apply(storage,incoming){
      // Re-read after the preview to also preserve changes made in a second tab.
      const previous=read(storage),after=merge(previous,incoming),writes=[]
      const update=(key,val)=>writes.push([key,val,storage.getItem(key)])
      const json=JSON.stringify
      if(previous.done.length!==after.done.length||previous.last!==after.last)
        update(fields.progress,json({done:after.done,last:after.last}))
      if(after.speed&&!previous.speed)update(fields.speed,after.speed)
      if(after.plan&&!previous.plan)update(fields.plan,json(after.plan))
      if(json(after.answers)!==json(previous.answers))update(fields.answers,json(after.answers))
      after.drafts.forEach((d,i)=>{if(d&&!previous.drafts[i])update(fields.draft(i),json(d))})
      const applied=[]
      try{
        for(const item of writes){
          storage.setItem(item[0],item[1])
          applied.push(item)
        }
      }catch(err){
        for(const [key,value,old] of applied.reverse()){
          if(storage.getItem(key)===value){
            if(old===null)storage.removeItem(key)
            else storage.setItem(key,old)
          }
        }
        throw err
      }
      return after
    }
    function summary(record){
      const scores=review.totals(record.answers,questions)
      const misses=questions.filter(q=>review.check(q,record.answers[q.key])===false)
      const incomplete=catalog.find(l=>!record.done.includes(l.id))
      const nextTest=questions.find(q=>record.answers[q.key]===undefined&&
        catalog.filter(l=>l.id.startsWith(q.key.split('-')[0]+'.')).every(l=>record.done.includes(l.id)))
      const draft=score(record.drafts,tasks)
      // Keep all prior storage indices. Suggest a missing page in the current workbook first.
      const {allBooks,bookFor}=globalThis.DesignStudio
      const books=[...allBooks,bookFor('D1.1')]
      const pending=books.flatMap(b=>b.tasks.flatMap(([name],i)=>{
        if(!draft.pending.includes(b.start+i+1))return []
        return [{id:b.prefix+'.'+(i+1),name,prefix:b.prefix}]
      }))
      const current=bookFor(record.last||'')?.prefix||bookFor(incomplete?.id||'')?.prefix
      const touched=books.filter(b=>b.tasks.some((_,i)=>record.drafts[b.start+i])).map(b=>b.prefix)
      const resume=pending.find(t=>t.prefix===current)||pending.find(t=>touched.includes(t.prefix))||pending[0]
      return {...scores,misses,incomplete,nextTest,draft,resume,done:record.done.length,answered:questions.length-scores.remaining}
    }
    return {read,parse,merge,apply,summary}
  }
  globalThis.CourseRecord={create,limit}
  if(typeof document==='undefined')return
  const box=document.getElementById('study')
  if(!box)return
  box.hidden=false
  const catalog=window.courseCatalog,questions=JSON.parse(box.dataset.questions)
  const record=create(catalog,questions,box.dataset.revision)
  const one=sel=>box.querySelector(sel)
  const note=one('.backup-note'),input=one('#study-file'),applyButton=one('.confirm-merge')
  const status=one('.study-info')
  let incoming=null,readId=0
  function link(label,path){
    const a=document.createElement('a')
    a.textContent=label+' →'
    a.href=path
    return a
  }
  const recap=s=>s.done+' 课已完成，提交 '+s.answered+' 题，写过 '+s.draft.filled+' 份草稿'
  function render(){
    let data
    try{data=record.read(localStorage)}catch{
      status.textContent='浏览器未允许本地存储，无法跨页保存进度。仍可使用纸笔设计手册。'
      for(const item of box.querySelectorAll('input,button'))item.disabled=true
      return
    }
    const result=record.summary(data)
    const next=one('.study-suggestions')
    next.replaceChildren()
    const step=result.incomplete
    if(step)next.append(link('按顺序学习 '+step.id,step.page))
    if(result.wrong){
      const {lesson,key}=result.misses[0]
      const item=catalog.find(l=>l.id===lesson)
      next.append(link('回看错题相关课 '+item.id+'　'+item.title,item.page))
      next.append(link('重试 '+key.split('-')[0]+' 测验','review.html#check-'+key.split('-')[0]))
    }else if(result.nextTest){
      const code=result.nextTest.key.split('-')[0]
      next.append(link('学完了 '+code+'，试试本组测验','review.html#check-'+code))
    }
    if(result.draft.filled||!step||DesignStudio.bookFor(step.id)){
      const item=catalog.find(l=>l.id===result.resume?.id)
      if(item)next.append(link('补充设计稿 '+item.id+'　'+result.resume.name,item.page+'#draft'))
      else next.append(link('用 30 个案例验收方案','design/acceptance.html'))
    }
    status.textContent='测验答对 '+result.right+' / '+questions.length+' 题　·　待复习 '+result.wrong+' 题　·　已写设计稿 '+result.draft.filled+' / '+DesignStudio.allTasks.length
    one('.study-label').textContent=result.wrong?'学习记录　·　'+result.wrong+' 道错题待复习':'学习记录'
    for(const mod of document.querySelectorAll('.module')){
      const links=[...mod.querySelectorAll('[data-lesson]')]
      const finished=links.filter(a=>data.done.includes(a.dataset.lesson)).length
      const score=Review.totals(data.answers,questions.filter(q=>q.key.split('-')[0]===mod.id))
      const line=mod.querySelector('summary > small')
      line.textContent=finished?finished+' / '+links.length+' 课':links.length+' 课'
      line.classList.toggle('learned',finished===links.length)
      if(score.remaining!==3){
        const tag=document.createElement('small')
        tag.className=score.right===3?'learned':''
        tag.textContent='答对 '+score.right+' / 3'
        line.append(tag)
      }
    }
    if(location.protocol==='file:'&&!globalThis.courseVolume)
      note.textContent='浏览器可能按文件隔离进度。建议用单文件版或本地服务学习。'
  }
  one('.study-save').onclick=()=>{
    const payload=record.read(localStorage)
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url
    a.download='交易系统课-学习记录-'+new Date().toISOString().slice(0,10)+'.json'
    box.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  one('.study-load').onclick=()=>input.click()
  const cancel=()=>{
    readId++
    incoming=null
    input.value=''
    one('.backup-action').hidden=true
    note.textContent=''
  }
  one('.cancel-merge').onclick=cancel
  input.onchange=async()=>{
    const file=input.files[0]
    cancel()
    if(!file)return
    const token=readId
    try{
      if(file.size>limit)throw Error('文件过大。请选择小于 2 MB 的学习记录。')
      const raw=await file.text()
      if(token!==readId)return
      incoming=record.parse(raw)
      const merged=record.merge(record.read(localStorage),incoming)
      note.textContent='文件中有 '+recap(record.summary(incoming))+'。合并后将有 '+recap(record.summary(merged))+'。'
      one('.backup-action').hidden=false
    }catch(err){if(token===readId)note.textContent=err.message}
  }
  applyButton.onclick=()=>{
    if(!incoming)return
    try{
      const saved=record.apply(localStorage,incoming)
      cancel()
      window.dispatchEvent(new Event('course-record'))
      render()
      note.textContent='已合并。当前有 '+recap(record.summary(saved))+'。'
    }catch{note.textContent='无法保存，请检查浏览器的本地存储权限和空间，并保留原记录文件。'}
  }
  if(location.hash==='#study'){box.open=true;box.scrollIntoView({block:'start'})}
  window.addEventListener('storage',render)
  window.addEventListener('pageshow',render)
  render()
})()
