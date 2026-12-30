;(() => {
  function markLines(){
    const m=location.hash.match(/^#L(\d+)(?:-L(\d+))?$/)
    if(!m)return
    const start=document.getElementById('L'+m[1])
    if(!start)return
    for(const row of document.querySelectorAll('.marked'))row.classList.remove('marked')
    let el=start
    while(el&&Number(el.id.slice(1))<=Number(m[2]||m[1])){
      el.classList.add('marked')
      el=el.nextElementSibling
    }
    start.scrollIntoView({block:'start'})
  }
  window.addEventListener('hashchange',markLines)
  markLines()
})()
