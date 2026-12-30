;(() => {
  'use strict'
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  // A visual aid only. Token colours never alter the source text or its line numbers.
  function highlight(line){
    const pieces=line.split(/(\/\/.*|"(?:\\.|[^"\\])*"|\b(?:pub|fn|async|await|use|struct|impl|match|if|else|for|return|let|mut|self|enum|const|Some|None|Ok|Err|break|continue|while|loop|type|trait|mod|where|in|true|false)\b)/g)
    return pieces.map((p,i)=>{
      if(!p||i%2===0)return escape(p)
      const kind=p.startsWith('//')?'comment':p.startsWith('"')?'literal':'keyword'
      return '<span class="rs-'+kind+'">'+escape(p)+'</span>'
    }).join('')
  }
  function rustLine(line,n,marked=false,linked=false){
    const label='<i>'+n+'</i>'
    return '<span '+(linked?'id="L'+n+'" ':'')+'class="line'+(marked?' marked':'')+'">'+(linked?'<a href="#L'+n+'">'+label+'</a>':label)+'<span class="rs-text">'+highlight(line)+'</span></span>'
  }
  globalThis.RustCode={escape,rustLine}
})()
