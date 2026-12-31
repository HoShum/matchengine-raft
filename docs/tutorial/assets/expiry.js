// Economic payoff only. The two contracts share a percentage move, never a unit or an account.
;(() => {
  'use strict'
  const base=Object.freeze({move:2,right:'call',option:'buy',future:'long',k:100,premium:4,fees:false,usd:false})
  const clamp=n=>Math.max(-30,Math.min(30,n))
  const tidy=x=>Number(x.toFixed(12))||0
  function settle(config=base,move=config.move){
    const {right,option,future,k,premium,fees}=config
    const s=100+move,btc=20000+200*move,rate=fees ? .01 : 0
    const sign=option==='buy'?1:-1,direction=future==='long'?1:-1
    const cash=100*OptionMath.intrinsic(s,k,right)
    const opening=-sign*premium*100,end=sign*cash
    const openFee=rate*Math.abs(opening),endFee=rate*cash
    const target=premium*(1+sign*rate)/(1-sign*rate)
    const price=k+(right==='call'?target:-target)
    const net=tidy(opening+end-openFee-endFee)
    const gross=DeliveryMath.pnl(10*direction,100,20000,btc)
    const first=fees?DeliveryMath.fee(10,100,20000,.0005):0
    const last=fees?DeliveryMath.fee(10,100,btc,.0005):0
    const coin=gross-first-last
    return {move,s,btc,opening,end,openFee,endFee,price,net,gross,first,last,coin,dollars:tidy(coin*btc)}
  }
  const cases=[
    ['实值还亏',{}],
    ['涨到保本',{move:4}],
    ['看跌保护',{move:-20,right:'put',future:'short'}],
    ['换成卖方',{move:20,option:'sell',future:'short'}],
    ['加上费用',{move:25,fees:true}],
    ['换算美元',{move:-20,usd:true}]
  ]
  const series=c=>Array.from({length:61},(_,i)=>settle(c,i-30))
  const f=(v,d=2)=>String(+v.toFixed(d)).replace('-','−')
  const signed=(v,d=2)=>(Number(v.toFixed(d))>0?'+':'')+f(v,d)
  function describe(c,r){
    const itm=r.end!==0
    const ticket=r.s===c.k?'平值':itm?'实值':'虚值'
    const state=r.net===0?'净额为零':r.net<0?'净亏 '+f(-r.net):'净赚 '+f(r.net)
    const verb=r.end===0?'到期差额为零':(r.end>0?'应收 ':'应付 ')+f(Math.abs(r.end))+' 美元'
    const reason=itm&&r.net<0&&c.option==='buy'?'有正差额，仍未覆盖成本。':r.end===0?'开仓权利金不会原路退回。':'别忘记开仓时的权利金'+(c.fees?'和两次费用。':'。')
    const other=c.usd?'只换了展示单位，账本仍然用 BTC 收付。':r.move===0?'价格不动，毛损益为零。':r.move<0?'低价时，同样的美元差额折成更多币。':'高价时，同样的美元差额折成更少的币。'
    return {option:ticket+'，'+verb+'，'+state+' 美元。'+reason,
      coin:'合约净损益 '+signed(r.coin,8)+' BTC，按交割价折合 '+signed(r.dollars)+' 美元。'+other}
  }
  globalThis.ExpiryLab={base,cases,settle,series,describe}
  if(typeof document==='undefined')return
  const root=document.getElementById('expiry')
  if(!root)return
  const one=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
  const button=(text,cls)=>'<button type="button" class="'+cls+'">'+text+'</button>'
  const group=(key,label,choices)=>'<div class="due-switch" role="group" aria-label="'+label+'">'+choices.map(([id,text])=>'<button type="button" data-key="'+key+'" data-pick="'+id+'">'+text+'</button>').join('')+'</div>'
  const scale=(key,label,min,max,step)=>'<label class="due-scale">'+label+'<output id="price-'+key+'" for="change-'+key+'"></output><input type="range" id="change-'+key+'" data-param="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
  const paper=(kind,num,title,controls,settings,ref)=>'<section class="due-paper due-'+kind+'">'+
    '<header><span>'+num+'</span><h2>'+title+'</h2><small class="due-price"></small></header>'+
    '<div class="due-modes">'+controls+'</div>'+
    '<div class="due-value"><span>合约净损益</span><strong></strong><b></b></div>'+
    '<div class="due-chart" data-chart="'+kind+'"></div><p class="due-result"></p>'+
    '<div class="due-fine">'+settings+'</div><dl class="due-ledger"></dl><a href="'+ref+'">回课内逐步推导 →</a></section>'
  root.innerHTML='<div class="due-samples"><b>换个条件</b>'+cases.map(([title],i)=>'<button type="button" data-example="'+i+'">'+title+'</button>').join('')+'</div>'+
    '<div class="due-bar">'+button('播放涨跌','due-go')+scale('move','共同涨跌幅',-30,30,1)+'<label class="due-check"><input type="checkbox">计入费用</label>'+button('重置','due-reset')+'</div>'+
    '<div class="due-papers">'+paper('option','01','期权',group('right','权利类型',[['call','看涨'],['put','看跌']])+group('option','期权持仓',[['buy','买方'],['sell','卖方']]),scale('k','行权价',90,110,5)+scale('premium','每份权利金',1,10,1),'options/01_rights/06_break_even.html')+
    paper('coin','02','反向交割',group('future','交割持仓',[['long','多头'],['short','空头']])+group('usd','展示单位',[['false','按 BTC'],['true','折成美元']]),'<span>入场价<strong>20000 美元</strong></span><span>面值合计<strong>1000 美元</strong></span>','delivery/02_inverse/03_asymmetry.html')+'</div>'+
    '<p class="due-caveat"></p><output class="sr-only" id="due-narration" aria-live="polite"></output>'
  let state={...base},data,playing=false,animation,at=0,fromStart=true
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const x=n=>65+(n+30)*6
  const charts={}
  const axis=(a,b,c,d,cls='')=>'<line x1="'+a+'" x2="'+c+'" y1="'+b+'" y2="'+d+'" class="'+cls+'"/>'
  const text=(a,b,s,anchor='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'">'+s+'</text>'
  function graph(kind,read,unit){
    const el=one('[data-chart="'+kind+'"]')
    const ys=data.map(read),low=Math.min(...ys,0),high=Math.max(...ys,0)
    const y=v=>159-135*(v-low)/(high-low||1)
    const d=data.map((r,i)=>(i?'L':'M')+x(r.move)+' '+y(ys[i]).toFixed(3)).join(' ')
    const decimal=unit==='BTC'?4:0
    const tick=v=>axis(65,y(v),425,y(v))+text(56,y(v)+4,f(v,decimal),'end')
    const premium=kind==='option'
    const knee=state.k-100
    const breakAt=settle(state).price-100
    el.innerHTML='<svg viewBox="0 0 450 199" role="img" aria-label="横轴为共同涨跌幅，纵轴为'+unit+'净损益。可用上方涨跌滑块移动光标。">'+
      tick(high)+tick(low)+(Math.min(y(0)-24,159-y(0))>=15?text(56,y(0)+4,'0','end'):'')+
      axis(65,y(0),425,y(0),'due-zero')+
      [-30,-15,0,15,30].map(m=>axis(x(m),24,x(m),159)+text(x(m),182,signed(m)+'%')).join('')+
      '<path class="due-area" d="'+d+'L425 '+y(0)+'H65Z"/>'+
      (premium?axis(x(knee),12,x(knee),159,'due-knee')+
      text(x(knee),11,'行权价')+'<circle stroke="currentColor" class="due-break" cx="'+x(breakAt)+'" cy="'+y(0)+'" r="5"/>':'')+
      '<path class="due-line" d="'+d+'"/><g class="due-cursor">'+axis(0,18,0,162,'due-guide')+'<circle r="6" cy="0"/></g></svg>'
    charts[kind]={el,read,y,unit,dot:el.querySelector('.due-cursor'),pin:el.querySelector('.due-cursor circle')}
  }
  function moveChart(kind,r,rows,info){
    const {read,y,unit,dot,pin}=charts[kind],paper=one('.due-'+kind)
    const value=read(r)
    dot.setAttribute('transform','translate('+x(r.move)+' 0)')
    pin.setAttribute('cy',y(value))
    const headline=paper.querySelector('.due-value strong')
    headline.textContent=signed(value,unit==='BTC'?8:2)
    headline.dataset.sign=Math.sign(value)
    paper.querySelector('.due-value b').textContent=unit
    paper.querySelector('.due-price').textContent=kind==='option'?'Z　100 → '+f(r.s):'BTC　20000 → '+f(r.btc)
    paper.querySelector('.due-result').textContent=info
    paper.querySelector('dl').innerHTML=rows.map(([title,amount])=>'<div><dt>'+title+'</dt><dd>'+amount+'</dd></div>').join('')
  }
  function readout(announce=true){
    const r=data[state.move+30],info=describe(state,r)
    one('#change-move').value=r.move
    one('#price-move').textContent=signed(r.move)+'%'
    const od=v=>signed(v)+' 美元',bt=v=>signed(v,8)+' BTC'
    moveChart('option',r,[['开仓权利金',od(r.opening)],['到期正差额收付',od(r.end)],['两次费用合计',od(-r.openFee-r.endFee)],['保本的标的价','约 '+f(r.price,4)+' 美元']],info.option)
    moveChart('coin',r,[['入场面值折币','0.05 BTC'],['交割面值折币',f(1000/r.btc,8)+' BTC'],['有方向的毛损益',bt(r.gross)],['两次费用合计',bt(-r.first-r.last)]],info.coin)
    if(announce)one('#due-narration').textContent='共同涨跌 '+signed(r.move)+'%。'+info.option+info.coin
  }
  function render(){
    data=series(state)
    for(const b of all('button[data-key]'))b.setAttribute('aria-pressed',String(String(state[b.dataset.key])===b.dataset.pick))
    for(const field of all('[data-param]:not(#change-move)')){
      field.value=state[field.dataset.param]
      one('#price-'+field.dataset.param).textContent=field.value
    }
    one('.due-check input').checked=state.fees
    one('.due-caveat').textContent='两笔均假定足额持有至到期。横轴是相对起点的涨跌幅。期权一张 100 份，交割十张各 100 美元。'+(state.fees?'期权两次分别按权利金、差额的 1% 收费。交割两次各按当时名义量的五个基点计，分别进位到整聪。':'暂不计费。拖动图中光标，或用滑块和方向键逐格查看。')
    graph('option',r=>r.net,'美元')
    graph('coin',r=>state.usd?r.dollars:r.coin,state.usd?'美元':'BTC')
    readout()
  }
  function pause(){
    clearTimeout(animation)
    playing=false
    one('.due-go').textContent='播放涨跌'
    one('.due-go').setAttribute('aria-pressed','false')
  }
  function reset(over){
    pause()
    state={...base,...over}
    fromStart=true
    render()
  }
  const seek=m=>{state.move=clamp(Math.round(m));readout(!playing)}
  for(const input of all('[data-param]'))input.oninput=()=>{
    pause()
    if(input.dataset.param==='move'){fromStart=false;seek(+input.value)}
    else{state[input.dataset.param]=+input.value;render()}
  }
  for(const b of all('button[data-key]'))b.onclick=()=>{
    pause()
    state[b.dataset.key]=b.dataset.key==='usd'?b.dataset.pick==='true':b.dataset.pick
    render()
  }
  for(const b of all('[data-example]'))b.onclick=()=>reset(cases[b.dataset.example][1])
  for(const box of all('.due-chart')){
    const locate=e=>{
      const svg=box.querySelector('svg')
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
      pause()
      fromStart=false
      seek((pt.x-65)/6-30)
    }
    box.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return
      box.setPointerCapture(e.pointerId)
      locate(e)
    }
    box.onpointermove=e=>{if(box.hasPointerCapture(e.pointerId))locate(e)}
  }
  one('.due-check input').onchange=e=>{pause();state.fees=e.target.checked;render()}
  one('.due-reset').onclick=()=>reset({})
  // Slow down near exercise and break-even levels. Reduced motion uses only key positions.
  const points=()=>[...new Set([-30,-20,0,2,4,20,25,30,state.k-100,Math.round(settle(state).price-100)])].sort((a,b)=>a-b)
  function play(){
    const stops=points()
    if(at>30){pause();at=0;readout();return}
    seek(at)
    const hold=stops.includes(at)
    at=motion.matches?(stops.find(t=>t>at)??31):at+1
    animation=setTimeout(play,hold?1260:85)
  }
  one('.due-go').onclick=()=>{
    if(playing){pause();readout();return}
    playing=true
    one('.due-go').textContent='暂停'
    one('.due-go').setAttribute('aria-pressed','true')
    at=fromStart||state.move>=30?-30:state.move
    fromStart=false
    play()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  new IntersectionObserver(list=>{if(!list[0].isIntersecting)pause()}).observe(root)
  reset({})
})()
