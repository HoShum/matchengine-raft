// Controls for the cross-service walk. All links resolve to the same local catalogue.
;(() => {
  'use strict'
  const root=document.getElementById('replay')
  if(!root)return
  const {simulate,presets,symbols,money}=globalThis.TicketReplay
  const $=sel=>root.querySelector(sel),all=sel=>Array.from(root.querySelectorAll(sel))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fmt=i=>String(i).padStart(2,'0')
  const people=['甲','乙','丙']
  const owners=['入口','账本','投递员','撮合引擎','消费员','核对']
  const options=items=>Object.entries(items).map(([v,name])=>'<option value="'+v+'">'+name+'</option>').join('')
  const pick=(k,label,items)=>'<label>'+label+'<select name="'+k+'">'+options(items)+'</select></label>'
  const number=(k,label,min,max)=>'<label>'+label+'<input name="'+k+'" type="number" required min="'+min+'" max="'+max+'" step="1"></label>'
  const button=(key,title)=>'<button type="button" class="'+key+'">'+title+'</button>'
  root.innerHTML='<div class="trace-presets" role="group" aria-label="演示剧本">'+Object.entries(presets).map(([k,[name]])=>'<button data-preset="'+k+'">'+name+'</button>').join('')+'</div>'+
    '<details class="trace-options"><summary><span>修改订单</span><b></b></summary><form>'+
    pick('product','市场',{spot:'现货',perp:'逐仓永续'})+pick('symbol','标的',{X:'X · 入门',Y:'Y · 毕业'})+number('limit','限价',1,200)+number('qty','买入数量',1,8)+
    number('wallet','初始 USDT',0,1000)+pick('leverage','杠杆',{1:'1 倍',2:'2 倍',4:'4 倍',5:'5 倍',10:'10 倍'})+pick('tif','执行规则',{GTC:'挂余 GTC',IOC:'撤余 IOC',FOK:'全成 FOK',POST:'只挂单'})+pick('fault','演练',{none:'正常',lost:'回执丢失',replay:'重读整页'})+
    '<small>切换标的会填入该案例的限价。应用后将从头推演。</small><button type="submit" class="primary">按新订单开始</button></form></details>'+
    '<div class="trace-frame" tabindex="0" role="region" aria-label="逐笔推演，可用左右箭头切换步骤">'+
    '<div class="trace-path" aria-label="当前负责服务">'+owners.map((name,i)=>'<span><b>'+fmt(i+1)+'</b>'+name+'</span>').join('')+'<i></i></div>'+
    '<div class="trace-stepper">'+button('trace-play','播放')+button('trace-prev','← 上一步')+
    '<output></output><input type="range" min="1" value="1" aria-label="推演进度">'+button('trace-next','下一步 →')+button('trace-end','看终局')+'</div>'+
    '<div class="trace-note" aria-live="polite"><h2></h2><p></p><em></em></div>'+
    '<div class="trace-windows"><section class="trace-engine"><h3>卖盘 <small></small></h3>'+
    '<div class="trace-depth">'+people.map((p,i)=>'<div><b>'+p+'</b><span></span><div>'+Array.from({length:[2,1,4][i]},()=>'<i></i>').join('')+'</div><strong></strong></div>').join('')+'</div>'+
    '<div class="trace-figures"></div></section><section class="trace-wallet"><h3>小林的账户 <small></small></h3>'+
    '<div class="cashband">'+['可用','订单','抵押','已付'].map(v=>'<i title="'+v+'"></i>').join('')+'</div><div class="trace-figures"></div>'+
    '<div class="trace-total"></div></section><section class="trace-events"><h3>事件流 <small></small></h3><div class="trace-feed"></div></section></div>'+
    '<div class="trace-bottom"><span class="trace-evidence"></span><a class="trace-link"></a></div></div>'+
    '<details class="trace-breaks"><summary>查看全部断点，跳到指定步骤</summary><div></div></details>'
  const fields=$('form').elements
  const stage=$('.trace-frame'),scrub=$('.trace-stepper input')
  let ticket,rows,at=0,clock=null,selected
  function updateLeverage(){fields.leverage.disabled=fields.product.value==='spot'}
  function setForm(values){
    for(const [k,v] of Object.entries(values))fields[k].value=String(v)
    updateLeverage()
  }
  function setValues(el,list){
    if(el.childElementCount!==list.length)el.innerHTML=list.map(()=>'<div><span></span><b></b></div>').join('')
    list.forEach(([name,val,changed],i)=>{
      const item=el.children[i]
      item.classList.toggle('trace-change',changed)
      item.firstChild.textContent=name
      item.lastChild.textContent=val
    })
  }
  function show(idx){
    const old=rows[at]
    at=Math.max(0,Math.min(idx,rows.length-1))
    const s=rows[at]
    const {symbol,product,wallet,limit}=ticket
    const perp=product==='perp',prices=symbols[symbol]
    const active=owners.indexOf(s.owner.endsWith('账本')?'账本':s.owner)
    all('.trace-path span').forEach((e,i)=>e.setAttribute('aria-current',i===active?'step':'false'))
    $('.trace-path i').style.setProperty('--actor',active)
    $('.trace-stepper output').textContent=fmt(at+1)+' / '+fmt(rows.length)
    scrub.value=at+1
    $('.trace-prev').disabled=at===0
    $('.trace-next').disabled=$('.trace-end').disabled=at===rows.length-1
    $('.trace-play').textContent=clock!==null?'暂停':at===rows.length-1?'重播':'播放'
    $('.trace-note h2').textContent=s.owner+' · '+s.title
    $('.trace-note p').textContent=s.note
    $('.trace-note em').textContent=s.question
    $('.trace-engine small').textContent=s.committed?'已发布':s.events.length?'撮合内部':'每格 1 '+symbol
    all('.trace-depth>div').forEach((row,i)=>{
      row.children[1].textContent=prices[i]
      const q=s.book[i]
      Array.from(row.querySelectorAll('i')).forEach((dot,j)=>dot.classList.toggle('gone',j>=q))
      row.children[3].textContent=q+' 枚'
      row.classList.toggle('unreachable',prices[i]>limit)
      row.classList.toggle('trace-change',!!old&&old.book[i]!==q)
    })
    const diff=k=>s.change.includes(k)
    setValues($('.trace-engine .trace-figures'),[
      ['撮合已成',s.matched,diff('matched')],['买单挂量',s.rest,diff('rest')],['未分配',s.left,diff('left')],['取消或拒绝',s.killed,diff('killed')]
    ])
    $('.trace-wallet small').textContent=s.status
    const spent=perp?0:s.paid
    all('.cashband i').forEach((bar,i)=>{bar.style.width=([s.cash,s.order,s.margin,spent][i]/(100*wallet||1)*100)+'%'})
    setValues($('.trace-wallet .trace-figures'),[
      ['可用',money(s.cash),diff('cash')],['订单预留',money(s.order),diff('order')],
      [perp?'仓位抵押':'累计已付',money(perp?s.margin:s.paid),diff(perp?'margin':'paid')],
      [perp?'净仓 '+symbol:'已收 '+symbol,(perp&&s.settled?'+':'')+s.settled,diff('settled')]
    ])
    $('.trace-total').textContent=money(s.cash)+' + '+money(s.order)+' + '+money(s.margin+spent)+' = '+wallet+' USDT'
    $('.trace-events small').textContent='游标 '+s.cursor
    const seen=s.events.findIndex(e=>e.id===s.cursor)
    $('.trace-feed').innerHTML=s.events.length?s.events.map(({id,kind,p,q},j)=>{
      const label=kind==='成交'||kind==='挂单'?q+' × '+p:q+' 枚'
      return '<div class="'+(j<=seen?'applied':'')+'"><b>'+id+'</b><span>'+kind+' '+label+'</span><small>'+(j<=seen?'已过':s.committed?'待过':'暂存')+'</small></div>'
    }).join(''):'<p>还没有发布事件</p>'
    $('.trace-evidence').textContent='提交键 '+s.key+'　·　待办 '+s.delivered+'　·　绑定 '+s.binding
    const link=window.courseCatalog.find(e=>e.id===s.link)
    $('.trace-link').href=link.page
    $('.trace-link').textContent='回看 '+link.id+'　'+link.module+' →'
    all('.trace-breaks button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===at)))
    if(old&&old!==s&&!reduced.matches){
      $('.trace-note').animate([{opacity:.45,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:270})
      for(const el of all('.trace-figures .trace-change b'))el.animate([{transform:'translateY(-4px)',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:390})
    }
  }
  function stop(){
    clearTimeout(clock)
    clock=null
    $('.trace-play').setAttribute('aria-pressed','false')
    $('.trace-play').textContent=at===rows.length-1?'重播':'播放'
  }
  function seek(i){stop();show(i)}
  function play(){
    if(at===rows.length-1)return stop()
    clock=setTimeout(()=>{show(at+1);play()},Math.max(3600,rows[at].note.length*115))
    $('.trace-play').textContent='暂停'
    $('.trace-play').setAttribute('aria-pressed','true')
  }
  function begin(values,name=''){
    ticket=values;selected=name
    rows=simulate(ticket)
    setForm(ticket)
    scrub.max=rows.length
    for(const btn of all('[data-preset]'))btn.setAttribute('aria-pressed',String(btn.dataset.preset===selected))
    const {symbol,product,qty,limit,tif,wallet,leverage,fault}=ticket
    $('.trace-options b').textContent=(product==='spot'?'现货':'永续 '+leverage+' 倍')+'　买 '+qty+' '+symbol+' × '+limit+'　'+tif+'　'+wallet+' USDT'+(fault==='none'?'':'　'+fields.fault.selectedOptions[0].textContent)
    $('.trace-options').open=false
    $('.trace-breaks div').innerHTML=rows.map((s,i)=>'<button type="button"><b>'+fmt(i+1)+'</b><strong>'+s.owner+'</strong>'+s.title+'</button>').join('')
    all('.trace-breaks button').forEach((btn,i)=>{btn.onclick=()=>{seek(i);stage.scrollIntoView({block:'start'});stage.focus({preventScroll:true})}})
    at=-1
    seek(0)
  }
  function choose(key){begin({...presets[key][1]},key)}
  for(const btn of all('[data-preset]'))btn.onclick=()=>choose(btn.dataset.preset)
  fields.product.onchange=updateLeverage
  fields.symbol.onchange=()=>{fields.limit.value=symbols[fields.symbol.value][1]}
  $('form').onsubmit=e=>{
    e.preventDefault()
    const fieldsArray=Array.from(fields).filter(f=>f.name)
    begin(Object.fromEntries(fieldsArray.map(f=>[f.name,['product','symbol','tif','fault'].includes(f.name)?f.value:Number(f.value)])))
    stage.focus({preventScroll:true});stage.scrollIntoView({block:'start'})
  }
  $('.trace-options').ontoggle=()=>{if($('.trace-options').open)stop()}
  $('.trace-play').onclick=()=>{
    if(clock!==null)return stop()
    if(at===rows.length-1)show(0)
    play()
  }
  $('.trace-prev').onclick=()=>seek(at-1)
  $('.trace-next').onclick=()=>seek(at+1)
  $('.trace-end').onclick=()=>seek(rows.length-1)
  scrub.oninput=()=>seek(scrub.valueAsNumber-1)
  stage.onkeydown=e=>{
    if(e.target!==scrub&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();seek(at+(e.key==='ArrowRight'?1:-1))
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  new IntersectionObserver(items=>{if(!items[0].isIntersecting)stop()}).observe(stage)
  const start=(location.hash.match(/^#case-(\w+)$/)||[])[1]
  choose(Object.hasOwn(presets,start)?start:'first')
})()
