// Inverse delivery examples. Prices are USD per coin, face amounts USD per contract.
// Use integer fixed point where the order of truncation and upward rounding matters.
;(() => {
  'use strict'
  const models=globalThis.TradingModels
  const r=(name,label,min,max,value,step=1)=>({name,label,min,max,value,step})
  const c=(name,label,options,value=Object.keys(options)[0])=>({name,label,options,value})
  const round=(v,d=8)=>Number.isFinite(v)?+v.toFixed(d):'—'
  const out=(metrics,note,columns=[],rows=[],bars=[])=>({metrics,note,columns,rows,bars})
  const add=(id,title,fields,run)=>{
    if(Object.hasOwn(models,id))throw Error('重复的交割实验 '+id)
    models[id]={title,fields,run}
  }
  const bySize=values=>{
    const max=Math.max(1e-8,...values.map(([,v])=>Math.abs(v)))
    return values.map(([k,v])=>[k,round(v,10),max])
  }
  const qty=(v=10,n=30)=>r('qty','合约张数',1,n,v)
  const unit=(v=100)=>r('m','每张面值 · 美元',10,200,v,10)
  const quote=(v=20000)=>r('p','报价 · 美元/枚',10000,50000,v,500)
  const enter=(v=20000)=>r('entry','入场价 · 美元/枚',10000,40000,v,500)
  const exit=(v=25000)=>r('exit','退出价 · 美元/枚',10000,50000,v,500)
  const side=()=>c('side','持仓方向',{long:'多头',short:'空头'})
  const direction=side=>side==='long'?1:-1
  const notional=(qty,m,p)=>Math.abs(qty)*m/p
  const pnl=(n,m,e,p)=>n*m*(p-e)/(e*p)
  const harmonic=(n,e,a,p)=>(Math.abs(n)+Math.abs(a))/(Math.abs(n)/e+Math.abs(a)/p)
  const U=10n**18n,SAT=10n**10n
  function raw(v){
    if(typeof v==='bigint')return v
    // Inputs have at most eight significant decimal places. Convert scientific notation explicitly.
    const [literal,exponent='0']=String(v).toLowerCase().split('e')
    const [whole,fraction='']=literal.split('.')
    const digits=BigInt(whole+fraction)
    const power=18+Number(exponent)-fraction.length
    return power<0?digits/(10n**BigInt(-power)):digits*10n**BigInt(power)
  }
  const mul=(x,y)=>x*y/U
  const div=(x,y)=>x*U/y
  // Convert the scaled decimal once. Number(x) first would round a 23-digit integer.
  const coin=x=>Number(String(x)+'e-18')
  const up=x=>x<=0n?0n:(x+SAT-1n)/SAT*SAT
  const fixedNotional=(n,m,p)=>div(mul(raw(Math.abs(n)),raw(m)),raw(p))
  const reserve=(n,m,p,lev)=>coin(up(fixedNotional(n,m,p)/BigInt(lev)))
  const fee=(n,m,p,rate)=>coin(up(mul(fixedNotional(n,m,p),raw(rate))))
  add('coinReceipt','十张合约到期后钱包里有什么？',[r('p','交割价 · 美元/枚',18000,32000,25000,500),qty(10,12)],({p,qty})=>{
    const change=pnl(qty,100,20000,p)
    return out({'交割差额 BTC':round(change),'交割后钱包':round(.05+change),'余仓张数':0},'无费、足额且能持到期，初始总币数 0.05 BTC。这里只算到期时一次差额。',['换算时点','价格','相同美元面值','对应 BTC'],[20000,p].map((v,i)=>[i?'交割':'入场',v,100*qty,round(notional(qty,100,v))]))
  })
  add('coinUnits','给三个输入补上单位',[qty(),unit(),quote()],({qty,m,p})=>{
    const n=qty*m
    return out({'面值合计 USD':n,'对应 BTC':round(n/p),'单位': '张 × 美元/张 ÷ 美元/枚'},'乘数变化要更换合约规格。比较下表，只有除以价格才会消去美元。',['报价','总面额 USD','折合 BTC'],[p/2,p,p*2].map(x=>[x,n,round(n/x)]))
  })
  add('coinMargin','固定张数只变抵押比例',[r('lev','获准倍数',1,10,5),qty(10,10),r('p','退出价格',20000,30000,25000,1000)],({lev,qty,p})=>{
    const hold=reserve(qty,100,20000,lev),profit=pnl(qty,100,20000,p)
    return out({'持仓保证金':round(hold),'开仓后可用':round(.05-hold),'退出损益':round(profit)},'假设单一档允许该倍数、两边零费、顺利退出。分母换成实缴保证金后，变化比例为 '+round(100*profit/hold,3)+'%。',[],[],bySize([['总额',.05],['占用',hold],['退出损益',profit]]))
  })
  add('coinMonth','固定月份和相对名称',[c('time','观察日',{early:'五月',late:'七月'}),c('id','查找方式',{exact:'六月 61',relative:'当季',next:'次季'})],({time,id})=>{
    const v=time==='early'?[61,91]:[91,121],selected=id==='exact'?61:id==='relative'?v[0]:v[1]
    return out({'当前选中':selected,'六月状态':time==='late'?'已结束':'可交易','是否能新开':selected===61&&time==='late'?'不能':'再验风险'},'本例假设每期如期收尾、下一期如期挂牌。日历变化只改变展示，不会替用户开新仓。',['角色','合约号','到期月'],v.map((n,i)=>[i?'次季':'当季',n,Math.floor(n/10)+' 月']))
  })
  add('coinPair','多空两端，兼看收费账户',[r('p','交割价',15000,40000,25000,500),r('bps','双边费率 · 基点',0,20,0)],({p,bps})=>{
    const x=pnl(10,100,20000,p),f=fee(10,100,p,bps/10000),a=.05+x-f,b=.05-x-f
    return out({'多方最后 BTC':round(a,10),'空方最后 BTC':round(b,10),'手续费合计':round(2*f)},'三项加起来共有 '+round(a+b+2*f)+' BTC。两人各开十张，假定抵押充足、没有提前处置。',['用户','价差','本次费用'],[['多方',round(x),round(f)],['空方',round(-x),round(f)]])
  })
  add('coinBasis','基差和月间价差',[r('spot','现货指数',19000,21000,20000,10),r('front','近月期货',18000,22000,20200,10),r('back','远月期货',18000,22000,20500,10)],({spot,front,back})=>{
    return out({'近月减现货':front-spot,'远月减现货':back-spot,'远月减近月':back-front},'此处交割标记取指数 '+spot+'，两期资金费率字段都是零。价格单位均为美元/枚。',['期限','期货报价','基差占现货'],[['近月',front,round(100*(front-spot)/spot,3)+'%'],['远月',back,round(100*(back-spot)/spot,3)+'%']])
  })
  add('coinCompare','这张小票还缺哪一行？',[c('kind','选择产品',{spot:'现货',perp:'线性永续',call:'买入看涨',delivery:'反向交割'},'delivery')],({kind})=>{
    const [ticket,time,lock,unit,record,loss]={
      spot:['实际资产','无固定到期','买入货款','资产枚数','基础币增加，报价币减少','持有的资产可能贬值'],
      perp:['合约多头','无固定到期','初始保证金','标的数量','仓位抵押，资金费进度','承担双向损益'],
      call:['一张权利','有到期','权利金','期权张数与份数','权利、行权价、权利金','本例买方损失为已付成本以内'],
      delivery:['交割多头','有到期','基础币保证金','张数与美元面值','有符号仓位、抵押和到期时刻','承担以币计的双向损益']
    }[kind]
    return out({'买入得到':ticket,'期限':time,'先准备':lock},loss+'。这里从空仓买入，费用另计。',['数量口径','关键凭证'],[[unit,record]])
  })
  add('coinReciprocal','把同一笔美元换成币',[qty(),unit(),quote()],({qty,m,p})=>{
    const value=notional(qty,m,p)
    return out({'每美元换 BTC':round(1/p,10),'名义 BTC':round(value,10),'反推美元':round(p*value)},'各行都代表 '+qty*m+' 美元。最后一列是与上一个价格相比，换到的币少了多少。',['美元/枚','折合 BTC','比上档少'],[1,2,3,4].map(i=>[1e4*i,round(qty*m/(1e4*i)),i>1?round(qty*m/(1e4*i*(i-1))):'—']))
  })
  add('coinPnl','用两种写法复算同一笔价差',[side(),enter(),exit(),unit(),qty()],({side,entry,exit,m,qty})=>{
    const n=direction(side)*qty
    return out({'倒数差写法':round(n*m*(1/entry-1/exit),10),'通分写法':round(pnl(n,m,entry,exit),10),'退出时值 USD':round(pnl(n,m,entry,exit)*exit)},'始终使用旧仓的方向。价差为毛额，假定能按退出价完整结束。',['价格','多头 BTC','空头 BTC'],[exit-500,exit,exit+500].map(p=>[p,round(pnl(qty,m,entry,p)),round(pnl(-qty,m,entry,p))]))
  })
  add('coinAsym','对称的价格，不对称的币数',[r('shift','向两侧移动 · %',1,50,20),c('base','折回美元时采用',{now:'分别按退出价',entry:'统一按入场价'})],({shift,base})=>{
    const rows=[20000-200*shift,20000+200*shift].map(p=>{
      const v=pnl(10,100,20000,p)
      return [p,round(v,10),round(v*(base==='now'?p:20000))]
    })
    return out({'上涨获币':rows[1][1],'下跌失币':-rows[0][1],'绝对值之比':round((100+shift)/(100-shift),4)},'比值用下跌损失除以上涨所得。这里是合约毛损益，尚未计原抵押品的美元价值变化。',['退出价','多头 BTC','折算 USD'],rows)
  })
  add('coinHedge','把原有币和空仓放在一起',[r('n','空仓张数',0,15,10),exit(),r('gap','换汇价减期货退出价',-2000,2000,0,100)],({n,exit,gap})=>{
    const amount=p=>.05+pnl(-n,100,20000,p)
    return out({'合约损益 BTC':round(amount(exit)-.05),'合计 BTC':round(amount(exit)),'折合美元':round(amount(exit)*(exit+gap))},'起初合计 0.05 枚。忽略费用和强平，组合按实际换汇价 '+(exit+gap)+' 估值。',['期货退出价','换汇价','无空仓 USD','有空仓 USD'],[16000,20000,25000,40000].map(p=>[p,p+gap,round(.05*(p+gap)),round(amount(p)*(p+gap))]))
  })
  add('coinAverage','把两笔分别算过，再求合并价',[r('a','原有张数',1,20,10),r('b','同向增加',1,20,10),r('second','第二笔单价',15000,40000,30000,1000),exit(24000)],({a,b,second,exit})=>{
    const h=harmonic(a,20000,b,second),arithmetic=(a*20000+b*second)/(a+b),p=(n,e)=>pnl(n,100,e,exit)
    return out({'调和均价':round(h,6),'算术均价':round(arithmetic,6),'逐笔损益和':round(p(a,20000)+p(b,second),10)},'第一笔 20000。取未舍入的均价计算，到页面才缩短尾数。',['口径','入场价','损益 BTC'],[['第一批',20000,round(p(a,20000),10)],['第二批',second,round(p(b,second),10)],['调和',round(h,6),round(p(a+b,h),10)],['算术',round(arithmetic,6),round(p(a+b,arithmetic),10)]])
  })
  function updatePosition(n,e,delta,p,locked,lev=5,reduce=false,m=100){
    const close=n*delta<0?Math.min(Math.abs(delta),Math.abs(n)):0
    if(reduce&&close!==Math.abs(delta))return {ok:false,n,e,close:0,open:0,release:0,margin:locked,profit:0,add:0}
    const open=Math.abs(delta)-close,after=n+delta,release=close?locked*close/Math.abs(n):0
    const entry=!after?0:!n||n*after<0?p:!close?harmonic(n,e,delta,p):e
    const profit=close?pnl(Math.sign(n)*close,m,e,p):0,add=open?reserve(open,m,p,lev):0
    return {ok:true,n:after,e:entry,release,profit,open,close,add,margin:locked-release+add}
  }
  add('coinPartial','平掉一部分多仓',[qty(4,10),r('p','退出价格',18000,30000,25000,500)],({qty,p})=>{
    const v=updatePosition(10,20000,-qty,p,.01,5,true),left=pnl(v.n,100,20000,p)
    return out({'当前可用':round(.04+v.profit+v.release),'已实现 BTC':round(v.profit),'余仓浮动':round(left)},'释放 '+round(v.release)+' 枚，剩余 '+v.n+' 张。两种损益之和应为十张在该价全部退出的 '+round(pnl(10,100,20000,p))+'。',[],[],bySize([['归还抵押',v.release],['已实现',v.profit],['仍在抵押',v.margin]]))
  })
  add('coinFlip','负四张遇到一笔新买单',[qty(10,12),r('p','买回单价',15000,30000,25000,500),c('mode','操作限制',{normal:'普通',only:'只减仓'})],({qty,p,mode})=>{
    const v=updatePosition(-4,20000,qty,p,.004,5,mode==='only')
    return out({'最终净量':v.n,'余仓入场':v.e||'已清','已实现 BTC':round(v.profit)},v.ok?'假设原单具备足够资金，新开部分按五倍计算实缴。忽略费用。':'超量只减仓，本次拒绝，旧仓位不动。',['平旧','开新','释放保证金','剩余实缴'],[[v.close,v.open,round(v.release),round(v.margin)]])
  })
  function precision(delta){
    const E=raw(30000),P=raw(30000+delta)
    const a=mul(raw(100),div(U,E)-div(U,P)),b=div(mul(raw(100),P-E),mul(E,P))
    return {a,b}
  }
  const full=x=>(x<0n?'−':'')+String((x<0n?-x:x)/U)+'.'+String((x<0n?-x:x)%U).padStart(18,'0')
  add('coinPrecision','把末位放大到可以比对',[r('delta','退出减入场 · 美元',-10,10,1)],({delta})=>{
    const {a,b}=precision(delta)
    return out({'原入场':30000,'退出':30000+delta,'通分减倒数 · 末位':String(b-a)},'每张面值 100。两个写法都按内部十八位定点截断，再取八位展示。',['写法','完整币损益','八位显示'],[['先求倒数',full(a),coin(a).toFixed(8)],['先通分',full(b),coin(b).toFixed(8)]])
  })
  add('coinBacking','抵押是否有现货托管支持？',[r('pool','托管 BTC',.06,.1,.075,.001),r('held','用户冻结 BTC',0,.02,.01,.001),c('known','观察状态',{yes:'已记录',no:'未观测'}),c('kind','下单',{open:'普通',close:'只减仓'})],({pool,held,known,kind})=>{
    const due=round(.07+held),enough=pool>=due
    return out({'用户负债':due,'观测缺口':known==='no'?'未知':round(Math.max(0,due-pool)),'此项判断':known==='yes'&&!enough&&kind==='open'?'拒绝':'可过'},'两人可用和 0.07 BTC，演示不含在途划转。未观测不表示已经有足额支持。',[],[],bySize([['托管',pool],['负债',due]]))
  })
  function satoshiSheet(n,p,bps){
    const face=fixedNotional(n,100,p),im=face/5n,fee=mul(face,raw(bps/1e4))
    const sats=x=>Number(up(x)/SAT)
    return {im,fee,imSats:sats(im),feeSats:sats(fee),sum:sats(im)+sats(fee),pooled:sats(im+fee)}
  }
  add('coinSats','预留以一聪为最小格',[qty(1,8),r('p','报价',10000,70000,30000,1000),r('bps','费率 · 基点',0,20,5)],({qty,p,bps})=>{
    const s=satoshiSheet(qty,p,bps)
    return out({'正确预留 · 聪':s.sum,'合并后再进位':s.pooled,'拆成逐张委托':qty*satoshiSheet(1,p,bps).sum},'面值 100 美元，五倍。各自向上后相加，只比较下单时的要求。',['项目','向上前 BTC','向上后 · 聪'],[['初始',full(s.im),s.imSats],['费用',full(s.fee),s.feeSats]])
  })
  const tiers=(cap=5,max=.20)=>[[.05,20],[.10,10],[max,cap]]
  function selectTier(n,list){
    const valid=list.filter(([limit])=>n<=limit)
    const selected=valid.reduce((s,x)=>!s||x[1]<s[1]?x:s,null)??list.at(-1)
    return {valid,selected,index:list.indexOf(selected)}
  }
  const scaleField=(v=.04)=>r('n','名义量 · BTC',.01,.3,v,.01)
  add('coinTier','所有覆盖行一起参与比较',[scaleField(),r('cap','丙档允许倍数',1,20,5)],({n,cap})=>{
    const list=tiers(cap),t=selectTier(n,list)
    return out({'覆盖行数':t.valid.length,'选中':'甲乙丙'[t.index],'选中倍数':t.selected[1]},t.valid.length?'对比全部覆盖上限，取允许倍数最低的一行。同值取先遇到的。':'没有覆盖行，选档函数回退至末行。',['档位','上界','倍数','覆盖'],list.map(([x,l],i)=>['甲乙丙'[i],x,l,n<=x?'是':'否']))
  })
  function tierMargin(n,ask,list,max=20){
    if(!ask||ask>max)return null
    const t=selectTier(n,list)
    const lev=Math.min(ask,t.valid.length?t.selected[1]:max)
    return {lev,margin:coin(up(raw(n)/BigInt(lev))),index:t.index}
  }
  add('coinLeverage','试探超过末档的那一格',[scaleField(.2),r('ask','请求杠杆倍数',0,25,10),r('cap','末档覆盖上限 BTC',.11,.35,.2,.01)],({n,ask,cap})=>{
    const list=tiers(5,cap),t=tierMargin(n,ask,list)
    return out({'采用倍数':t?.lev??'无效','初始 BTC':t?round(t.margin):'拒绝','维持选档':'甲乙丙'[selectTier(n,list).index]},'总上限二十倍。下表固定检查末档上下两侧，即使当前规模不在那里。',['名义 BTC','倍数','初始 BTC'],[-.01,0,.01].map(d=>{const x=round(cap+d),a=tierMargin(x,ask,list);return [x,a?.lev??'—',a?round(a.margin):'拒绝']}))
  })
  const maintenance=(amount,rate,deduction=0)=>Math.max(0,amount*Math.max(rate,0)-Math.max(0,deduction))
  add('coinMaintenance','把扣减额从比例项里拿出来',[quote(),r('bps','维持率 · 基点',50,300,200,25),r('take','扣减额 · 聪',0,150000,50000,5000)],({p,bps,take})=>{
    const n=notional(10,100,p),base=n*bps/10000,mm=maintenance(n,bps/10000,take/1e8)
    return out({'名义 BTC':round(n),'维持 BTC':round(mm,10),'归零边界 BTC':round(take/1e4/bps)},'假设始终命中同一档。维持保证金计算不套用初始保证金的向上取整。',[],[],bySize([['比例项',base],['扣减项',-take/1e8],['最低要求',mm]]))
  })
  const feeField=(key,title,start)=>r(key,title+' · 基点',-3,12,start)
  add('coinRates','哪个时点用哪一个费率？',[feeField('maker','挂单',-1),feeField('taker','吃单',5),feeField('delivery','交割',0),quote()],({maker,taker,delivery,p})=>{
    const bps=[Math.max(0,maker,taker),maker,taker,delivery>0?delivery:taker],values=bps.map(x=>fee(10,100,p,x/1e4))
    return out({'预留 BTC':round(values[0]),'实际挂单费':round(values[1]),'交割费':round(values[3])},'固定十张，每张一百美元。三种实际场景独立比较，交割按所选价格重算。',['路径','取值 · 基点','扣费 · 聪'],bps.map((v,i)=>[['下单预估','挂单成交','吃单成交','持有到期'][i],v,Math.round(values[i]*1e8)]))
  })
  const reduceField=c('kind','委托类型',{open:'普通买入',close:'只减仓买入'})
  add('coinHold','提交金额、最低要求与真实冻结',[reduceField,r('sent','申请冻结 · 聪',0,1200000,1100000,2500),r('balance','可用 · 聪',0,1200000,1050000,2500)],({kind,sent,balance})=>{
    const required=kind==='open'?1002500:2500
    const taken=kind==='open'?sent:required,why=sent<required?'申请太低':balance<taken?'余额不够':'可通过'
    const actual=why==='可通过'?taken:0
    return out({'最低 · 聪':required,'最终冻结':actual,'校验':why},'十张、两万美元、五倍、最大费率五基点。假设只减仓有足额空头且其他检查全部通过。',[],[],bySize([['申报',sent],['冻结',actual],['余款',balance-actual]]))
  })
  function openTrade(limit,fill,spare,contracts=10){
    const held=reserve(contracts,100,limit,5)+fee(contracts,100,limit,.0005)
    const charge=fee(contracts,100,fill,.0005),target=reserve(contracts,100,fill,5)
    const rest=round(held-charge),fromHold=Math.min(target,Math.max(rest,0))
    const top=round(Math.min(Math.max(target-fromHold,0),spare))
    const posted=round(top+fromHold),left=round(held+spare-charge-posted)
    return {held:round(held),charge,target,top,posted,left,gap:round(target-posted)}
  }
  add('coinTopUp','低价成交后还差多少保证金？',[r('fill','实际买价',19000,20000,19000,50),r('extra','冻结外可用 · 聪',0,60000,40000,1000)],({fill,extra})=>{
    const a=openTrade(20000,fill,extra/1e8)
    return out({'补入 BTC':a.top,'实际保证金':a.posted,'距目标尚差':a.gap},'一次性全部成交，五倍、五基点，最高买价两万美元。忽略其他风控。',['资金项目','BTC'],[['预留',a.held],['实收手续费',a.charge],['目标保证金',a.target],['剩余可用',a.left]],bySize([['目标',a.target],['实际',a.posted]]))
  })
  const coinStatus=c('status','合约阶段',{trade:'交易中',close:'只减仓',halt:'到期停盘',done:'已结算'})
  add('coinGates','逐道判断是否放行',[coinStatus,reduceField,c('mark','标记服务',{ok:'新鲜健康',old:'已过期',none:'未配置'}),r('limit','限价',18990,21010,21001)],({status,kind,mark,limit})=>{
    const open=kind==='open',phase=status==='trade'||!open&&status==='close'
    const bps=Math.floor(Math.abs(limit-20000)*10000/20000)
    const check=open&&mark!=='none'
    const reason=!phase?'合约状态':!check?'此层放行':mark==='old'?'陈旧标记':bps>500?'超出价格带':'此层放行'
    return out({'偏离整基点':bps,'核对行情':phase&&check?'是':'否','入口判断':reason},'标记两万，允许偏离五百基点。只演示入口的合约状态和标记检查，账本还有独立校验。')
  })
  add('coinRetry','已有订单 301，重发会怎样？',[c('key','客户键',{same:'原键',new:'另一个键'}),r('size','重发张数',8,12,10),coinStatus],({key,size,status})=>{
    const old=key==='same',again=!old&&status==='trade'
    return out({'响应':old?size===10?'原单 301':'同键冲突':again?'新意向 302':'不接新单','意向数':again?2:1,'新增冻结 BTC':again?round(.0010025*size):0},'初次十张买单仍可查。固定其他经济条款、有效订单结构与充足余额，直接比较账本命令。已结算时仅演示旧单记录尚在的情况。')
  })
  add('coinLease','租约快到期时谁能接手？',[c('who','申请者',{B:'乙',A:'甲'}),r('now','当前毫秒',100,250,199),c('result','第一次结果',{unknown:'回执丢失',done:'已绑定'})],({who,now,result})=>{
    const ok=result==='unknown'&&(who==='A'||now>=200)
    return out({'能领取':ok?'能':'不能','本次新截止':ok?now+100:'—','引擎客户键':'delivery-intent:301'},'甲在第 100 毫秒领过，租期 100 毫秒。假定目标匹配且仅此一条，能否领取与上一次网络请求是否送达分开判断。')
  })
  add('coinBind','目标和序号联合查找',[c('target','撮合目标',{j:'六月 61',s:'九月 91'}),r('seq','引擎序号',76,79,77),c('act','操作',{get:'查找序号',claim:'为另一订单绑定'})],({target,seq,act})=>{
    const id=seq===77?target==='j'?301:401:seq===78&&target==='j'?302:null
    return out({'已有归属':id??'无','结果':act==='claim'?id?'拒绝占用':'可绑定':id?'找到订单':'尚未找到','查找键':(target==='j'?61:91)+' / '+seq},'两本簿都可以产生 77 号。真实绑定的目标从订单的合约规格取得。',['目标','序号','订单'],[[61,77,301],[61,78,302],[91,77,401]])
  })
  add('coinBoth','一条成交，两种身份',[qty(4,10),feeField('maker','挂单',2),feeField('taker','吃单',5),quote()],({qty,maker,taker,p})=>{
    const n=reserve(qty,100,p,5),a=fee(qty,100,p,taker/1e4),b=fee(qty,100,p,maker/1e4)
    return out({'合计净张数':0,'费用账户':round(a+b),'双方保证金':round(2*n)},'两人此前空仓，甲主动买入，乙挂卖，均为五倍。只看这一笔完全有保障的成交。',['账户','带符号张数','转为持仓','费用 BTC'],[['甲',qty,n,a],['乙',-qty,n,b]])
  })
  add('coinReduce','已经卖出与还想卖出',[r('reserved','其他减仓单余量',0,10,7),r('want','本次申请',1,10,4),r('closed','另一路先平掉',0,10,4)],({reserved,want,closed})=>{
    const valid=reserved+want<=10,ok=valid&&want<=10-closed
    return out({'申请时最多':10-reserved,'本次受理':valid?'是':'拒绝','模拟整笔回执':!valid?'未发单':ok?'可减':'拒绝'},'原多头十张。假设本单通过后，其他普通委托先成交。这里只检验本次回执是否可扣，其他减仓单也要逐笔复验。',['时间','多仓','本单需求'],[['提交时',10,want],['本次成交前',10-closed,valid?want:0],['处理后',10-closed-(ok?want:0),0]])
  })
  add('coinAmend','相同张数改低价格，也可能加风险',[r('want','新的剩余张数',1,12,8),r('p','新限价',15000,25000,18000,500),c('result','最终回执',{wait:'尚未确认',ok:'确认成功',no:'引擎拒绝'})],({want,p,result})=>{
    const old=reserve(8,100,20000,5),next=reserve(want,100,p,5)
    return out({'算增险':want>8||notional(want,100,p)>.04?'是':'否','此刻冻结 BTC':round(result==='ok'?next:result==='wait'?Math.max(old,next):old),'此刻总量':result==='ok'?want+2:10},'原单十张已成两张，当前还排八张。假设余额充裕、没有其他成交、零费用、五倍、允许增险。',['需要量','旧单','新单'],[['名义 BTC',.04,round(notional(want,100,p))],['订单预留',old,next],['新增或待退',0,round(next-old)]])
  })
  add('coinCancel','先看见撤单，再补到更早的成交',[r('early','先入账张数',0,6,3),r('late','迟到成交张数',0,7,2),c('term','收到撤销终态',{yes:'收到',no:'仍在等待'})],({early,late,term})=>{
    const valid=early+late<=10,n=valid?early+late:early
    return out({'累计执行':n,'订单状态':n===10?'全部成交':term==='yes'?'已撤销':n?'部分成交':'挂单中','普通未成交张数':10-n},(valid?'按有效序号应用。':'超出原量，拒绝这笔迟到成交。')+' 假设同一条十张普通委托记录仍保留，合约未结束。已撤销的未成交量不会重新排队。',['口径','张数'],[['最先入账',early],['本次补记',n-early],['仍在排队',term==='yes'?0:10-n]])
  })
  const bpsDiff=(price,base)=>Math.floor(Math.abs(price-base)*10000/base)
  add('coinKinds','同一时刻四个屏幕',[r('last','期货末笔成交',19000,22500,20700,100),r('index','新指数',18500,21500,20000,50)],({last,index})=>{
    const mean=(19500+20500+index)/3
    return out({'成交减指数':last-index,'风险标记':index,'候选交割价':round(mean,4)},'假设滚动窗只有 19500、20500 和本次指数。末笔期货成交没有被塞进指数窗口。',['用途','价格','十张多头损益 BTC'],[['按末笔估计',last],['按标记风控',index],['若锁定均值',mean]].map(([k,p])=>[k,round(p,4),round(pnl(10,100,20000,p))]))
  })
  add('coinSource','服务可用与某张合约可用',[c('mode','发布模式',{live:'实盘',offline:'离线'}),c('sample','本次结果',{venue:'真实来源正价',mock:'模拟正价',error:'上游失败'}),c('other','另一合约',{ready:'健康且新鲜',off:'同样不可用'})],({mode,sample,other})=>{
    const healthy=sample!=='error'&&(mode!=='live'||sample==='venue')
    return out({'本期显示':healthy?20500:20000,'加入窗口':healthy?'是':'否','就绪探针':healthy||other==='ready'?'通过':'未就绪'},'推演发布函数的输入组合，上一笔有效价 20000，本次正价 20500。离线常规取模拟，实盘不主动切换模拟。探针只要求至少一份新鲜健康的合约。')
  })
  function compareMark(next,gap){
    const bps=bpsDiff(next,20000)
    return {bps,edge:gap>10000||bps<=500,ledger:gap>300000||bps<=500}
  }
  add('coinClock','两次标记相隔多久？',[r('p','本次标记',18000,23000,21500,100),c('wait','相隔',{short:'9 秒',medium:'11 秒',long:'5 分钟',late:'5 分钟零 1 毫秒'},'medium')],({p,wait})=>{
    const ms={short:9000,medium:11000,long:300000,late:300001}[wait]
    const a=compareMark(p,ms)
    return out({'整基点':a.bps,'入口跳变检查':a.edge?'过':'拦','账本跳变检查':a.ledger?'过':'拦'},'假设双方旧标记均为 20000、旧时间戳非零。新数据刚刚到达，入口最大年龄 5 秒，偏差上限 500 基点。比较两次价格时间戳间隔。')
  })
  function sweepBand(mark,limit,band,bound,reduce){
    return band>0&&bound&&!reduce&&bpsDiff(limit,mark)>band
  }
  add('coinSweep','检查既有委托的价格带',[r('mark','新标记价',19000,21000,19200,50),r('band','允许偏离 · 基点',0,700,500,50)],({mark,band})=>{
    const orders=[['甲',20500,true,false],['乙',20500,true,true],['丙',20500,false,false],['丁',19900,true,false]]
    const rows=orders.map(([id,p,b,r])=>[id,p,!b?'未绑定':r?'只减仓':'普通',bpsDiff(p,mark),sweepBand(mark,p,band,b,r)?'挂起撤销':'保留'])
    return out({'撤销任务数':rows.filter(x=>x[4]==='挂起撤销').length,'本步退款 BTC':0},'仅模拟检查点成功写入后的存量清扫。价格带设为零会关闭这一段扫描。',['单','限价','资格','整基点','动作'],rows)
  })
  function crossed(kind,side,mark,trigger){
    return (kind==='tp')===(side==='sell')?mark>=trigger:mark<=trigger
  }
  add('coinTrigger','触发价和委托价分开',[c('kind','保护方式',{sl:'止损',tp:'止盈'}),c('side','送单方向',{sell:'卖出',buy:'买入'}),r('mark','标记',18500,21500,19900,50),c('seq','持仓版本',{same:'一致',changed:'已变化'})],({kind,side,mark,seq})=>{
    const hit=crossed(kind,side,mark,20000)
    return out({'价格判定':hit?'已达线':'未达线','减仓指令':!hit?'等待':seq==='same'?'可生成意向':'仓位已变','保证成交':'否'},'阈值 20000，假定轮次有效、持仓方向相反、额度充足。按当下数值判定，等于阈值也满足。',['组合','满足条件'],[['卖出止盈、买入止损','标记 ≥ 20000'],['买入止盈、卖出止损','标记 ≤ 20000']])
  })
  function windowView(events,now,windowMs,minimum){
    let items=[]
    for(const [t,p] of events){
      if(p<=0)continue
      items.push([t,p])
      while(items.length&&items[0][0]<t-windowMs)items.shift()
      items=items.slice(-Math.max(4096,Math.floor(windowMs/1000)+64))
    }
    const n=items.length,mean=n?coin(items.reduce((a,[,p])=>a+raw(p),0n)/BigInt(n)):0
    const start=items[0]?.[0]??0,end=Math.max(now,items.at(-1)?.[0]??now,start+1)
    const healthy=n>=minimum&&mean>0&&end>start
    return {items,n,mean,start,end,healthy,qualifies:healthy&&(!windowMs||end-start<=windowMs+60000)}
  }
  const tape=[[0,19000],[1000,20000],[2000,24000],[3000,22000],[4000,20000]]
  add('coinWindow','向右移动观测窗口',[r('step','读到第几笔',1,5,4),r('width','宽度 · 毫秒',1000,4000,2000,500),r('minimum','所需笔数',1,5,3)],({step,width,minimum})=>{
    const a=windowView(tape.slice(0,step),tape[step-1][0],width,minimum)
    return out({'保留笔数':a.n,'算术平均':round(a.mean,4),'窗口健康':a.healthy?'是':'否'},'演示窗口类本身的边界。真实合约还要检查最少样本数与窗口配置是否匹配。',['毫秒','指数','状态'],tape.map(([t,p],i)=>[t,p,i>=step?'未来':t<a.start?'已退出':'在窗口内']))
  })
  add('coinMean','跳价只持续一小段，平均数是多少？',[r('seconds','低价持续秒数',1,9,9),r('low','低价样本数',1,12,1),r('high','高价样本数',1,12,1)],({seconds,low,high})=>{
    const arithmetic=(low*19000+high*23000)/(low+high),tw=(seconds*19000+(10-seconds)*23000)/10
    return out({'按样本数':round(arithmetic,4),'按持续时间':tw,'两者之差':round(arithmetic-tw,4)},'前半段报价 19000，随后 23000，共十秒。项目按采样点等权，按时长只是比较基准。',['区间','秒数','样本数','按笔权重'],[['低价',seconds,low,round(low/(low+high),3)],['高价',10-seconds,high,round(high/(low+high),3)]])
  })
  add('coinGap','缺报价时只是读取，还是写入新点？',[r('now','读取时刻 · 秒',3,90,65),c('action','操作',{read:'仅读取',bad:'写入无效价',new:'新正价'})],({now,action})=>{
    const events=tape.slice(0,3)
    if(action!=='read')events.push([now*1000,action==='new'?22000:0])
    const a=windowView(events,now*1e3,2000,3)
    return out({'窗口视图健康':a.healthy?'是':'否','额外跨度检查':a.qualifies?'过':'拦','本地均价':round(a.mean,4)},'窗口类实验，宽两秒。额外检查来自 qualifies 辅助函数，当前到期进程直接检查健康、正价、样本数和时间顺序。',['样本数','最早秒','视图结束秒','最后样本秒'],[[a.n,a.start/1000,a.end/1000,a.items.at(-1)[0]/1000]])
  })
  const collateral=(v=.01,max=.06)=>r('margin','逐仓保证金 BTC',.001,max,v,.001)
  function inverseRisk(side,p,margin=.01,rate=.01,deduction=0){
    const s=direction(side),face=1000,paid=face/20000
    const u=pnl(s*10,100,20000,p),eq=margin+u,mm=maintenance(face/p,rate,deduction)
    const bankD=paid+s*margin,forcedD=bankD+s*deduction
    const liquidation=forcedD<=1e-14?0:face*(1+s*rate)/forcedD
    const bank=bankD<=1e-14?0:face/bankD
    return {u,eq,mm,health:mm>0?eq/mm:0,liquidation,bank}
  }
  add('coinHealth','钱包余款能直接改变逐仓健康度吗？',[side(),r('p','标记',15500,27000,17000,100),collateral(.01,.025),r('wallet','未分配 BTC',0,.1,.04,.005)],({side,p,margin,wallet})=>{
    const k=inverseRisk(side,p,margin)
    return out({'逐仓权益':round(k.eq),'维持要求':round(k.mm),'健康度':round(k.health,4)},'钱包另有 '+wallet+' BTC，未划入仓位。不含费用，十张、一百美元、入场两万，单档维持率 1%。',[],[],bySize([['实缴保证金',margin],['浮动盈亏',k.u],['逐仓权益',k.eq],['维持要求',k.mm]]))
  })
  const riskFields=(d,p)=>[r('p','标记',d==='long'?13000:20000,d==='long'?20000:40000,p,50),collateral(.01,d==='long'?.02:.06),r('bps','维持率 · 基点',50,300,100,10)]
  for(const [side,key,name,p0] of [['long','coinLongLine','多头向下触线',16800],['short','coinShortLine','空头向上触线',24750]]){
    add(key,name,riskFields(side,p0),({p,margin,bps})=>{
      const a=inverseRisk(side,p,margin,bps/10000)
      return out({'减仓参考':a.liquidation?round(a.liquidation,4):'无有限价','破产参考':a.bank?round(a.bank,4):'无有限价','权益减维持':round(a.eq-a.mm,10)},'十张、面值一百、入场两万，单档无扣减。参考线只用于分析，真正的限价与实际成交价另算。',['测试价','权益 BTC','维持 BTC'],[p,a.liquidation,a.bank].filter(Boolean).map(x=>{const b=inverseRisk(side,x,margin,bps/10000);return [round(x,4),round(b.eq),round(b.mm)]}))
    })
  }
  const candidates=[[8,1,20200],[3,1,20100],[6,-1,19900],[9,-1,19700],[2,1,19500],[7,-1,20500]]
  function nearMark(p,limit){
    const longs=candidates.filter(([,s,f])=>s>0&&p<=f).sort((a,b)=>a[2]-b[2]||a[0]-b[0])
    const shorts=candidates.filter(([,s,f])=>s<0&&p>=f).sort((a,b)=>b[2]-a[2]||b[0]-a[0])
    const out=[]
    while((longs.length||shorts.length)&&out.length<limit){
      const a=longs[0],b=shorts[0]
      const left=!b||a&&(a[2]-p<p-b[2]||a[2]-p===p-b[2]&&a[0]<=b[0])
      out.push((left?longs:shorts).shift())
    }
    return out
  }
  add('coinScan','按触线距离合并两个队列',[r('p','标记',19400,20700,20000,50),r('limit','本次最多条数',1,6,3)],({p,limit})=>{
    const hits=nearMark(p,6),list=hits.slice(0,limit)
    return out({'已越线':hits.length,'本页顺序':list.map(([id])=>id).join(' → ')||'空','待后续检查':hits.length-list.length},'给定六个不同用户的已存风险线。这里展示本批候选，是否生成强平决定还需重验。',['用户','方向','参考线','距离','页内次序'],candidates.map(([id,s,f])=>[id,s>0?'多':'空',f,Math.abs(f-p),list.findIndex(x=>x[0]===id)+1||'—']))
  })
  function partialSize(size,eq,mm,target,frac,step=1,max=size){
    if(size<=0||mm<=0||target<=1||step<=0||eq/mm>=target)return {need:0,units:0,cap:0,proposed:0}
    const one=raw(1),ratio=eq>0?div(raw(eq),mul(raw(mm),raw(target))):0n
    const ideal=mul(raw(size),one-ratio)
    const units=Number((ideal+raw(step)-1n)/raw(step))*step
    const limited=[size,max,frac>0&&frac<1?coin(mul(raw(size),raw(frac))):size]
    const cap=Math.max(Math.min(step,size),Math.floor(Math.min(...limited)/step)*step)
    return {need:coin(ideal),units,cap,proposed:Math.min(Math.max(Math.min(units,cap),step),size)}
  }
  add('coinSize','强平提议先算需求，再裁上限',[r('eq','权益 · 万分之一币',-5,10,8),r('percent','目标健康度 %',105,200,125,5),r('cap','单次上限 %',5,100,100,5),r('reserved','已有减仓单占用张数',0,10,0)],({eq,percent,cap,reserved})=>{
    const a=partialSize(10,eq,10,percent/100,cap/100)
    const n=Math.min(10-reserved,a.proposed)
    return out({'估计所需张数':round(a.need,4),'进程提议':a.proposed,'账本可下':n||'冲突'},'十张，维持要求十个同单位，步长一张。假设其他约束满足。按权益近似不变估算，真实成交后重新评估。',['整步需求','单次有效上限','未占张数'],[[a.units,a.cap,10-reserved]])
  })
  function ioc(side,mark,bps,tick){
    const markB=BigInt(mark),t=BigInt(tick)*10000n
    const v=markB*BigInt(10000-direction(side)*Math.max(bps,1))
    return Number(side==='long'?(v/t||1n):(v+t-1n)/t)*tick
  }
  add('coinAuction','有保护边界的强制退出',[side(),r('mark','决策标记',15500,26500,16833,1),r('band','带宽 · 基点',0,1000,500,25),r('book','最佳对手价',14500,28000,16000,10)],({side,mark,band,book})=>{
    const limit=ioc(side,mark,band,5),fillable=side==='long'?book>=limit:book<=limit
    return out({'强平动作':side==='long'?'卖出平多':'买入平空','IOC 限价':limit,'能碰到该档':fillable?'可以':'不能'},'假定已获准处置，只看步长五美元的限价与对手关系。最低采用一个基点，卖向下、买向上对齐。该档深度不足时余量仍会取消。')
  })
  function allocateAuction(need,profit,reserved,behalf,fund){
    const adl=Math.min(need,Math.max(0,profit-reserved))
    const cash=Math.min(behalf,fund)
    const each=reserve(1,100,16667,20)+Math.abs(100/16667-100/16500)
    const back=Math.min(need-adl,Math.floor(cash/each))
    return {adl,back,left:need-adl-back,hold:back?reserve(back,100,16667,20):0}
  }
  add('coinCounter','能准备多少张拍卖对手单？',[r('profit','获利空仓张数',0,10,6),r('reserved','其中已预留',0,6,2),r('fund','保险余额 · 聪',0,400000,120000,10000),r('cash','保险账户可用 · 聪',0,400000,140000,10000)],({profit,reserved,fund,cash})=>{
    const a=allocateAuction(10,profit,reserved,cash/1e8,fund/1e8)
    return out({'获利方可配':a.adl,'接管单容量':a.back,'未配对':a.left},'待卖十张，拍卖价 16667，标记 16500，每张 100 美元，单档二十倍。按可用资金和基金余额较小者估算，接管实际预留 '+a.hold+' BTC。生成对手单不代表已成交。',[],[],bySize([['获利方',a.adl],['接管方',a.back],['其他流动性',a.left]]))
  })
  function liquidationFlow(fill,bps){
    const realized=pnl(10,100,20000,fill),booked=-.01,penalty=fee(10,100,fill,bps/1e4)
    const delta=realized-booked-penalty
    return {realized,booked,penalty,delta}
  }
  add('coinDelta','实际平仓和用户结算之间差多少？',[r('fill','实际卖价',15500,17500,16000,10),r('bps','强平费率 · 基点',0,100,0,5),r('fund','池内可用 · 聪',0,600000,100000,10000)],({fill,bps,fund})=>{
    const a=liquidationFlow(fill,bps),pool=Math.max(-fund/1e8,a.delta)
    return out({'差额 BTC':round(a.delta,10),'保险池增减':round(pool,10),'仍需分配':round(Math.max(0,pool-a.delta),10)},'十张多单、入场两万、释放保证金 0.01。这里仅看强平差额，普通成交费独立核算。',['计算项','BTC'],[['实际损益',round(a.realized,10)],['用户处置损益',a.booked],['强平费',a.penalty]])
  })
  function expiryPhase(t,halt=980,cut=60){
    const at=halt>0?Math.min(halt,1000):1000
    return t>=1005?'可尝试结算':t>=at?'到期停盘':t>=1000-cut?'只减仓':'交易中'
  }
  add('coinCalendar','时间进入哪一段？',[r('now','当前秒',900,1020,980),r('cut','到期前多少秒只减仓',0,90,60),c('trade','最后交易秒',{regular:'980',early:'930',expire:'未单独设置'})],({now,cut,trade})=>{
    const h={regular:980,early:930,expire:0}[trade]
    return out({'普通截止秒':1000-cut,'停盘秒':h||1000,'本次阶段':expiryPhase(now,h,cut)},'假定本轮开始时已挂牌，普通到期进程持续运行。到期定在 1000，约定结算 1005。到点仍需核对未完结委托和证据。')
  })
  add('coinGrace','撤单宽限期从哪里起算？',[r('now','停盘后经过秒',0,40,15),r('remain','仍活跃订单',0,8,3),c('restart','进程记录',{no:'停盘时开始计时',yes:'刚刚重启'})],({now,remain,restart})=>{
    const age=restart==='yes'?0:now
    return out({'本地计时秒':age,'本轮处理数':Math.min(remain,2),'动作':!remain?'继续查结算':age>=15?'过期命令':'请求撤单'},'假设本轮可读两条、宽限十五秒、待触发条件单已清理。处理数是计划尝试数，成功与否要看下一次查询。')
  })
  add('coinEvidence','三种备选证据',[c('view','行情窗口',{good:'合格三笔',thin:'仅两笔',down:'不可读'}),c('staticPrice','静态备用价',{none:'未设置',yes:'已配置 24800'}),c('record','已有结算记录',{no:'尚未锁价',yes:'已锁 25000'})],({view,staticPrice,record})=>{
    const k=record==='yes'?0:view==='good'?1:staticPrice==='yes'?2:3
    return out({'选价路径':['沿用记录','窗口均价','配置备用','等待或报错'][k],'本次价格':[25000,24900,24800,'—'][k],'是否新采样':'否'},'假设到点且无尾单。窗口返回 24900，合约最少三笔。静态路径合成时间范围和样本字段，不能当作实测样本。')
  })
  add('coinLock','第一次锁价后，第二份请求能做什么？',[r('p','第二次报价',24800,25200,25000,50),r('count','本次样本数',1,6,4),c('field','其他条款',{same:'同轮同结算时间',epoch:'轮次改变',time:'结算时间改变'})],({p,count,field})=>{
    const result=count<3?'参数不足':p!==25000||field!=='same'?'条款冲突':'允许续页'
    return out({'本次结果':result,'记录中价格':25000,'记录中样本数':3},'首份记录有三笔证据，仍有下一页。锁定比较使用轮号、价格和结算时刻。样本数仍须过门槛，后续不会改写首份记录。')
  })
  const cohorts=[7,8,12,19,31]
  function batchReceipt(size,page,people=cohorts){
    const cut=Math.min(people.length,size*page)
    return {items:people.slice(size*(page-1),cut),done:people.slice(0,cut),open:people.slice(cut),cursor:cut>=people.length?null:people[cut-1]}
  }
  add('coinPage','中断后从哪一位继续？',[r('width','每批最多人数',1,5,2),r('page','已经提交几批',1,6,1)],({width,page})=>{
    const a=batchReceipt(width,page)
    return out({'本批处理':a.items.length,'已处理':a.done.length,'下位用户':a.open[0]??'已结束'},'五位用户按编号升序。只有账本已接受的批次才算进度，表中多提交的结束请求不再新增记录。',['用户','状态'],cohorts.map(x=>[x,a.items.includes(x)?'本批出收据':a.done.includes(x)?'之前已结':'未处理']))
  })
  function receipt(signed,face,entry,price,available,margin,bps,pool=0){
    const gross=coin(div(mul(mul(raw(signed),raw(face)),raw(price)-raw(entry)),mul(raw(entry),raw(price))))
    const charge=fee(signed,face,price,bps/10000)
    const wallet=available+margin+gross
    const missing=Math.max(-wallet,0),paid=Math.min(Math.max(wallet,0),charge)
    const drawLoss=Math.min(pool,missing),drawFee=Math.min(pool-drawLoss,charge-paid)
    return {gross,charge,paid,drawLoss,drawFee,shortfall:Math.max(0,missing+charge-paid-drawLoss-drawFee),wallet:Math.max(0,wallet-charge)}
  }
  add('coinReceiptPair','从入金一直追到双方收据',[r('price','锁定价',15000,40000,25000,500),r('bps','有效交割基点',0,20,5)],({price,bps})=>{
    const a=[10,-10].map(q=>receipt(q,100,20000,price,.039975,.01,bps))
    const fees=a[0].charge*2+.00005
    return out({'多头最终 BTC':round(a[0].wallet,10),'空头最终 BTC':round(a[1].wallet,10),'全部费用':round(fees)},'各入金 0.05 BTC，开仓时各付 0.000025，期间未提前平仓。有效费率指已经完成回退选择的结果。两人余额加全部费用应回到 0.1。',['持仓','释放抵押','损益','交割费'],a.map((x,i)=>[i?'空十':'多十',.01,round(x.gross,10),round(x.charge)]))
  })
  add('coinShortfall','交割时先付亏损，再付费用',[r('extra','原可用 · 聪',0,300000,0,1000),r('pool','保险池 · 聪',0,300000,100000,1000),r('price','交割价格',15000,17000,16000,100)],({extra,pool,price})=>{
    const a=receipt(10,100,20000,price,extra/1e8,.01,5,pool/1e8)
    const sats=v=>round(v*1e8,4)
    return out({'收据缺口 · 聪':sats(a.shortfall),'最终可用 · 聪':sats(a.wallet),'保险共用 · 聪':sats(a.drawLoss+a.drawFee)},'十张多头持到交割，逐仓抵押一百万聪。保留小数聪展示定点损益，结算费用向上到整聪。',['用途','应付聪','用户支付','保险支付'],[['亏损',sats(-a.gross),sats(Math.min(.01+extra/1e8,-a.gross)),sats(a.drawLoss)],['交割费',sats(a.charge),sats(a.paid),sats(a.drawFee)]])
  })
  add('coinClose','正常摘牌与管理收尾',[c('route','处理入口',{normal:'正常已结算',admin:'管理收尾'}),r('since','本进程观察已结秒数',0,25,8),c('saved','管理路径已有记录',{yes:'锁价 25000',no:'尚未锁价'}),c('manual','管理路径请求',{price:'显式 24700',fresh:'无显式价，有新检查点',old:'无显式价，检查点过期'})],({route,since,saved,manual})=>{
    const n=route==='normal',locked=n||saved==='yes',price=locked?25000:manual==='price'?24700:manual==='fresh'?24900:0
    return out({'采用价格':price||'无','阶段':n&&since<10?'已结算':price?'可摘牌':'拒绝','继续等待秒':n?Math.max(0,10-since):'—'},'正常路径假定已清空并有记录，延迟十秒。管理路径演示账本命令，检查点有效时标记 24900，忽略更上游外部查询。')
  })
  add('coinCells','每个单元看得见哪一端？',[c('dest','两人所属',{same:'同一单元',split:'分属两单元'},'split'),c('a','买方单元',{yes:'已收到',no:'未到'}),c('b','卖方单元',{no:'未到',yes:'已收到'})],({dest,a,b})=>{
    const left=a==='yes',right=dest==='same'?left:b==='yes'
    return out({'已见买方':left?4:0,'已见卖方':right?-4:0,'本条完整':left&&right?'两端齐':'未齐'},'同一单元按买方开关处理整条事件。分属两单元时模拟按端投递的协议，不推断线上一定有独立路由进程。',['目标 61','单元','序号','本地费用聪'],[['买入','甲',77,left?1000:'—'],['卖出',dest==='same'?'甲':'乙',78,right?400:'—']])
  })
  function cursorReplay(first){
    let cursor=first,n=2
    const second=41>cursor
    if(second){cursor=41;n+=2}
    return {first,second,n,cursor:Math.max(cursor,42)}
  }
  add('coinBoundary','同一页还有下一笔本地成交',[r('first','首笔附带游标',40,42,42)],({first})=>{
    const a=cursorReplay(first)
    return out({'成交累计张':a.n,'末尾游标':a.cursor,'41 的凭据':a.second?'有':'无'},'40 和 41 均为两张，页末 42 无本地成交。最后用空列表提交页末。只看结束位置无法判断是否漏了 41。',['事件','请求边界','本地动作'],[[40,first,'入账两张'],[41,Math.max(first,41),a.second?'入账两张':'跳过'],['空列表',42,'推进页末']])
  })
  add('coinIngest','停下来等，还是关闭新增风险？',[r('oldest','仍可读最早位置',36,45,40),c('reply','提交本页',{ok:'成功',unknown:'未知序号',bad:'其他业务拒绝',lost:'网络错误'}),r('grace','未绑定宽限余毫秒',0,200,100,10)],({oldest,reply,grace})=>{
    const pause=oldest>40||reply==='bad'||reply==='unknown'&&!grace
    const advance=!pause&&reply==='ok'
    return out({'本地游标':advance?45:40,'动作':pause?'尝试只减仓':advance?'继续下一页':reply==='unknown'?'等绑定重试':'网络退避','原因':oldest>40?'早于保留范围':pause?'业务拒绝':advance?'已确认':'等待重试'},'假定已有游标 40，非空页边界 45。只减仓是对目标发出保护请求，实际是否落地要查状态。')
  })
  add('coinRead','刚写完的余额何时能读？',[r('local','本地已应用序号',97,106,99),r('ms','追到 101 用时 · 毫秒',0,3000,2200,100),c('floor','请求下限',{yes:'携带 101',none:'不携带'})],({local,ms,floor})=>{
    const wait=local<101&&floor==='yes'
    return out({'入场差距':floor==='yes'?Math.max(0,101-local):0,'读取结果':!wait?'立即可读':ms>2000?'重定向或不可用':'等到后读取','返回最低已见':!wait?local:ms>2000?'无返回':101},'假设在对应时间点观察到进度，忽略调度竞态。下限仅针对当前单元，门槛为零可立即过这一层。')
  })
  function readCost(kind,limit){
    const cap=kind==='conditions'?256:kind==='bindings'?8192:4096
    return kind==='point'?1:kind==='digest'?16:1+Math.ceil(Math.max(1,Math.min(cap,limit))/64)
  }
  add('coinReadCost','把列表换成加权读单位',[c('kind','请求类型',{risk:'风险单列表',conditions:'条件单列表',bindings:'路由绑定',point:'单笔查询',digest:'状态摘要'}),r('limit','请求行数',1,8200,65),r('used','已占并发单位',0,32,30)],({kind,limit,used})=>{
    const cost=readCost(kind,limit)
    return out({'本次单位':cost,'剩余并发单位':32-used,'加权检查':cost+used>32?'拒绝':'通过'},'示例并发单位上限 32，假设并发数和时间窗另两项都足够。按请求的有界行数估算。',['请求行数','相同类型的成本'],[1,64,65,256,4096].map(x=>[x,readCost(kind,x)]))
  })
  add('coinRestore','拿哪一份快照接续日志？',[c('file','当前快照',{good:'本服务版本一',other:'期权快照',future:'交割更高版本',bad:'正文损坏'}),r('start','可用后续日志首条',98,104,101),r('end','需追到的日志号',100,108,107)],({file,start,end})=>{
    const good=file==='good',gap=start>101&&end>100
    return out({'文件':{good:'通过本组检查',other:'文件头不符',future:'版本不符',bad:'校验失败'}[file],'恢复动作':!good?'换有效副本':gap?'缺日志，另取快照':end===100?'核验状态':'续放日志','需回放条数':!good||gap?'—':end-100},'教学假设快照覆盖到 Raft 索引 100，之后的日志连续可用到目标。日志位置与业务序号各自编号。')
  })
  const junePlan=(n,face,p,leverage)=>{
    const usd=n*face,margin=reserve(n,face,p,leverage),fees=fee(n,face,p,.0005)
    return {usd,n:usd/p,margin,fees,hold:round(margin+fees)}
  }
  add('coinPlan','设计一张新面值的发行表',[qty(12,20),unit(50),r('p','报价',8000,15000,10000,500),r('lev','获准倍数',2,8,4)],({qty,m,p,lev})=>{
    const a=junePlan(qty,m,p,lev)
    return out({'面值 USD':a.usd,'初始 BTC':a.margin,'所需 BTC':a.hold},'每人原有 0.04 BTC，买单预估五基点。'+(a.hold>.04?'余额不足。':'仍可用 '+round(.04-a.hold)+' BTC。'),['金额口径','BTC'],[['币名义',round(a.n)],['费用',a.fees]])
  })
  add('coinHaltCase','一笔未绑定，一笔重复，一次撤余',[c('fault','收到的记录',{unbound:'找不到对手绑定',first:'成功入账一次',twice:'再次收到同一成交',cancel:'已经收到撤余终态'})],({fault})=>{
    const n=fault==='unbound'?0:8,free=fault==='cancel'
    return out({'已买张数':n,'买方订单冻结':free?0:n ? .00501:.01503,'持仓抵押':n ? .01:0},'两个用户同一账本，买十二张、卖八张。'+({unbound:'先等绑定，整页预演还没通过。',first:'实际只成交八张。',twice:'按事件去重。',cancel:'释放四张未成交的预留。'}[fault]))
  })
  const coinTrail=['受理双方','买到八张','重放成交','停盘','确认撤余','锁价并结多','换进程','尝试改价','沿用原价结空','沿用原价结空']
  function coinStep(s,{op,price}){
    const done=text=>{s.report=text;return s}
    if(op==='受理双方'){
      if(s.placed||s.phase!=='交易中')return done('已有此意向或不接新单。')
      s.placed=true;s.held=[.01503,.01002];s.wallet=[.02497,.02998]
      return done('买十二张，卖八张，单价一万，双方四倍、五基点。')
    }
    if(op==='买到八张'||op==='重放成交'){
      if(s.filled)return done('同一笔回执不再记账。')
      if(op==='重放成交'||!s.placed||s.phase!=='交易中')return done('本练习先受理，再在交易时段内完成一笔成交。')
      s.filled=true;s.held=[.00501,0];s.margin=[.01,.01];s.fees=.00004;s.position=[8,-8]
      return done('两份押金各 0.01，买方还有四张未成。')
    }
    if(op==='停盘'){
      if(!s.filled||s.price)return done('先形成两份仓位。已经锁价后不能回退。')
      s.phase='到期停盘'
      return done('停盘不等于已撤余。检查冻结归属。')
    }
    if(op==='确认撤余'){
      if(!s.filled||s.closed)return done('没有可新处理的撤余。')
      s.closed=true;s.wallet[0]=round(s.wallet[0]+s.held[0]);s.held[0]=0
      return done('归还 0.00501，实际仓位没有变。')
    }
    if(op==='换进程'){
      s.worker++
      return done('读回账本，已有 '+s.rows.length+' 份个人收据。')
    }
    if(op==='尝试改价'||op==='锁价并结多'){
      if(s.price)return done(price!==s.price?'价格冲突，继续使用 '+s.price+'。':'已锁相同价格，请继续处理剩余仓位。')
      if(op==='尝试改价'||s.phase!=='到期停盘'||!s.closed)return done('需完成停盘、撤余和锁价准备。')
      s.price=price;s.phase='结算中'
    }else if(!s.price||s.rows.length===2)return done(s.price?'所有收据齐全，不重复支付。':'尚未锁定原价。')
    const i=s.rows.length,q=s.position[i]
    const a=receipt(q,50,10000,s.price,s.wallet[i],s.margin[i],5)
    s.clear=round(s.clear-a.gross,12)
    s.wallet[i]=round(a.wallet,12);s.margin[i]=0;s.position[i]=0;s.fees=round(s.fees+a.charge)
    s.rows.push([i?'空方':'多方',s.price,round(a.gross,12),a.charge])
    if(i)s.phase='已结算'
    return done(i?'双方均已结清。核对费用账户和总数。':'首批一人，清算账户暂留反向余额。')
  }
  const askPrice=c=>['锁价并结多','尝试改价'].includes(c.op)
  globalThis.TradingDesks.coindesk={
    title:'交割沙盘 · 每一笔钱都有去向',preset:'载入交割演练',
    fields:[['op','下一动作',[...new Set(coinTrail)]],['price','结算价',8500,13000,12500,50]],
    hide:c=>askPrice(c)?[]:['price'],parse:c=>({op:c.op,price:c.price}),describe:c=>c.op+(askPrice(c)?' '+c.price:''),
    example:coinTrail.map(op=>({op,price:op==='尝试改价'?12000:12500})),
    start:()=>({phase:'交易中',worker:1,wallet:[.04,.04],held:[0,0],margin:[0,0],position:[0,0],placed:false,filled:false,closed:false,price:0,clear:0,fees:0,rows:[],report:'每人 0.04 BTC。点击载入交割演练或选择下一步。'}),
    apply:coinStep,
    view:s=>({metrics:{'阶段':s.phase,'锁价':s.price||'未锁','清算 BTC':s.clear,'费用 BTC':s.fees,'含中间账户合计':round([...s.wallet,...s.held,...s.margin,s.fees,s.clear].reduce((x,y)=>x+y,0),12)},tables:[
      ['第 '+s.worker+' 台 · 金额均为 BTC',['一方','可用','订单冻结','持仓抵押','张数'],[0,1].map(i=>[i?'空方':'多方',s.wallet[i],s.held[i],s.margin[i],s.position[i]])],
      ['已完成的个人收据',['用户','退出价格','毛损益','交割费'],s.rows]
    ]})
  }
  add('coinRecovery','第二页重启时可用哪些证据？',[c('phase','断点',{open:'停盘有余单',no:'无锁价且样本不足',one:'已经结清多方',both:'两人都已结清'},'one'),r('p','接手者看到的新价格',9500,13000,12000,100)],({phase,p})=>{
    const saved=['one','both'].includes(phase)
    return out({'恢复原价':saved?12500:'无','剩余仓位数':phase==='both'?0:saved?1:2,'动作':{open:'先清余单',no:'等待有效证据',one:'按原价结空',both:'只读核验'}[phase]},saved?(p===12500?'价格一致，仍要核对收据。':'后到价格 '+p+' 不覆盖已锁记录。'):'未配置静态来源，单独一个价格不能替代结算证据。')
  })
  add('coinBatch','第一项返回意向，最后还在吗？',[c('type','第二条命令',{over:'超限新委托',ok:'合法新委托',mixed:'扣款失败，混合批次'}),r('cost','首张预留 · 聪',100,5000,1000,100)],({type,cost})=>{
    const count=type==='over'?0:type==='ok'?2:1
    return out({'局部成功数':type==='ok'?2:1,'最终委托数':count,'最后锁定聪':count*cost},'第一笔始终通过，示例中合法单的冻结额相同，两单资金都足够。混合批次不走纯下单的整组回退。',['项','第一笔','第二笔'],[['局部结果','意向',type==='ok'?'意向':'拒绝'],['最终保留',count?'是':'否',count===2?'是':'否']])
  })
  globalThis.DeliveryMath={notional,pnl,harmonic,raw,mul,div,up,coin,fixedNotional,reserve,fee,updatePosition,precision,full,maintenance,selectTier,tierMargin,satoshiSheet,openTrade,compareMark,sweepBand,crossed,windowView,inverseRisk,nearMark,partialSize,ioc,allocateAuction,liquidationFlow,expiryPhase,batchReceipt,receipt,cursorReplay,readCost,junePlan}
})()
