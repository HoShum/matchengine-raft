// All snippets are already in the page. Copy only the selected Rust text, without line numbers.
;(() => {
  'use strict'
  const all=(query,root=document)=>Array.from(root.querySelectorAll(query))
  const button=(label,cls)=>{
    const b=document.createElement('button')
    b.className=cls
    b.type='button'
    b.textContent=label
    return b
  }
  function copy(label,getText){
    const b=button(label,'copy-text')
    let timer
    const restore=message=>{
      clearTimeout(timer)
      b.textContent=message
      timer=setTimeout(()=>{b.textContent=label},2200)
    }
    b.setAttribute('aria-live','polite')
    b.onclick=async()=>{
      const text=getText()
      if(!text){restore('请先点行号');return}
      try {
        await navigator.clipboard.writeText(text)
        restore('已复制')
      }catch{
        // Browsers without clipboard access can still select and copy the original text.
        let manual=b.parentElement.querySelector('.manual-copy')
        if(!manual){
          manual=document.createElement('textarea')
          manual.readOnly=true
          manual.className='manual-copy'
          manual.setAttribute('aria-label','已选中原文，按 Ctrl+C 或长按复制')
          manual.onblur=()=>manual.remove()
          b.parentElement.append(manual)
        }
        manual.value=text
        manual.rows=Math.min(8,text.split('\n').length+1)
        manual.focus()
        manual.select()
        restore('请手动复制')
      }
    }
    return b
  }
  function tools(box,heading) {
    const group=document.createElement('div')
    group.className='reader-tools'
    const mode=button('保持原行','wrap-code')
    mode.setAttribute('aria-pressed','false')
    mode.onclick=()=>{
      const unwrapped=box.classList.toggle('raw-lines')
      mode.setAttribute('aria-pressed',String(unwrapped))
      mode.textContent=unwrapped?'自动折行':'保持原行'
    }
    const getText=()=>all('.line.marked .rs-text',box).map(el=>el.textContent).join('\n')
    group.append(mode,copy('复制选段',getText))
    heading.append(group)
  }
  for(const box of all('.codebox'))tools(box,box.firstElementChild)
  for(const code of all('article :is(p,li) > code')){
    if(!/^(?:cargo test|node docs\/tutorial\/tests\/)/.test(code.textContent))continue
    const command=document.createElement('span')
    command.className='cli-command'
    code.replaceWith(command)
    command.append(code,copy('复制命令',()=>code.textContent))
  }
  if(document.body.classList.contains('rust-source')) {
    const area=document.querySelector('.source-view main')
    const head=document.createElement('div')
    head.className='viewer-tools'
    head.textContent='点行号定位，链接可分享行区间。'
    area.before(head)
    tools(area,head)
  }
})()
