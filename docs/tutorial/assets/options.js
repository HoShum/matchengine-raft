// Option exercises use one explicit unit per value. The USD examples default to 100 shares.
;(() => {
  'use strict'
  const models=globalThis.TradingModels
  const r=(name,label,min,max,value,step=1)=>({name,label,min,max,value,step})
  const c=(name,label,options,value=Object.keys(options)[0])=>({name,label,options,value})
  const round=(v,d=6)=>Number.isFinite(v)?+v.toFixed(d):'—'
  const format=(v,d=2)=>round(v,d)
  const out=(metrics,note,columns=[],rows=[],bars=[])=>({metrics,note,columns,rows,bars})
  const add=(id,title,fields,run)=>{
    if(Object.hasOwn(models,id))throw Error('重复的期权实验 '+id)
    models[id]={title,fields,run}
  }
  const right=(v='call')=>c('right','合约权利',{call:'看涨 Call',put:'看跌 Put'},v)
  const role=()=>c('side','从空仓开始',{buy:'买入',sell:'卖出'})
  const qty=(value=1,max=6)=>r('qty','张数',1,max,value)
  const amount=(value=4)=>r('p','权利金 · 美元/份',1,10,value,.5)
  const strike=()=>r('k','行权价 · 美元/份',80,120,100,5)
  const spot=(v=110)=>r('s','结算价 · 美元/份',50,150,v)
  const intrinsic=(s,k,right='call')=>Math.max(0,right==='call'?s-k:k-s)
  const money=(v,k,s)=>v>0?'实值 ITM':k===s?'平值 ATM':'虚值 OTM'
  const bySize=values=>{
    const max=Math.max(1,...values.map(([,v])=>Math.abs(v)))
    return values.map(([k,v])=>[k,v,max])
  }
  add('opTicket','一张到底要付多少钱？',[c('m','合约乘数',{100:'100 份',10:'10 份',1:'1 份'},'100'),qty(),amount()],({p,m,qty})=>{
    const n=qty*Number(m),cost=n*p
    return out({'总份数':n,'应付美元':cost,'成交后可用':cost<=1200?1200-cost:'余额不足'},
      '钱包原有 1,200 美元。'+(cost<=1200?'假定全成，只收到 '+qty+' 张期权，基金份额不入账。':'零费情形还差 '+(cost-1200)+' 美元，本次不扣款。'),[],[],bySize([['钱包',1200],['总支出',cost]]))
  })
  add('opCall','折点会跟着谁走？',[spot(),strike(),qty()],({s,k,qty})=>{
    const value=intrinsic(s,k),pay=100*qty*value
    return out({'每份差价':s-k,'每份可兑':value,'整笔到账':pay},'先把负差额截在零。下表以行权价为中心，列出相邻三种结局。未扣买入成本。',['价格','每份正差额','整笔到账'],[k-1,k,k+1].map(x=>[x,intrinsic(x,k),100*qty*intrinsic(x,k)]))
  })
  add('opPut','多少份基金能得到保护？',[spot(80),r('n','持有基金份数',0,200,100,10),qty(1,2)],({s,n,qty})=>{
    const z=n*s,pay=100*qty*intrinsic(s,100,'put')
    return out({'基金市值':z,'期权到账':pay,'合计净损益':z+pay-n*100-300*qty},'基金成本每份 100，保护每份 3。当价格低于 100 时，价格再跌 1，组合总值变化 '+(100*qty-n)+' 美元。这里只做经济敞口分析。',[],[],bySize([['总投入',n*100+300*qty],['基金市值',z],['期权到账',pay]]))
  })
  add('opRoles','买卖决定现金方向',[right('put'),role(),spot(80),amount()],({right,side,s,p})=>{
    const premium=p*100,pay=intrinsic(s,100,right)*100,dir=side==='buy'?1:-1
    return out({'开仓现金':-dir*premium,'到期现金':dir*pay,'合计损益':dir*(pay-premium)},'合约仅一张，行权价 100。忽略费用、违约和中途处置。双方净损益逐项相反。',['角色','开仓','到期','总计'],[['买方',-premium,pay,pay-premium],['卖方',premium,-pay,premium-pay]])
  })
  add('opMoney','合约位置和成本分开看',[r('s','每份标的参考价',70,130,102),strike(),right(),amount()],({s,k,right,p})=>{
    const v=intrinsic(s,k,right)
    return out({'按位置分类':money(v,k,s),'每份内在价值':v,'若今天到期':(v-p)*100},'第三格只是假设持有一张到期后的净损益。比较不同基准，改变买入成本不会改变分类。',['行权价','看涨','看跌'],[k-5,k,k+5].map(n=>[n,...['call','put'].map(w=>money(intrinsic(s,n,w),n,s))]))
  })
  add('opNet','平移一条到期折线',[right(),amount(),r('fee','每张额外定额费用 · 美元',0,100,0,10),r('s','到期价格',80,120,104,.1)],({right,s,fee,p})=>{
    const pay=100*intrinsic(s,100,right),cost=p*100+fee
    return out({'到期保本点':round(100+(right==='call'?1:-1)*cost/100),'收到':round(pay),'净损益':round(pay-cost)},'一张 100 份。固定费用摊到每份为 '+fee/100+'。若费用随赔付变化，需要重新求交点。',[],[],bySize([['到期到账',round(pay)],['总成本',-cost],['净损益',round(pay-cost)]]))
  })
  add('opChain','给每个合约分配目标',[c('month','到期月',{3:'三月',4:'四月'}),c('k','行权价',{100:'100',105:'105'}),right(),r('bid','买入限价',1,8,4)],({month,k,right,bid})=>{
    const id=Number(month)*10+(k==='100'?1:3)+(right==='call'?0:1)
    return out({'合约号':id,'引擎目标':'Z-'+id,'能吃掉甲吗':id===31&&bid>=4?'能':'不能'},id!==31?'合约不同。提高价格也不能跨订单簿成交。':bid<4?'同一合约，买入上限尚未达到 4。':'同一目标，买入上限足够。假设没有更早的竞争者。',['行权价','看涨目标','看跌目标'],[[100,'Z-'+month+'1','Z-'+month+'2'],[105,'Z-'+month+'3','Z-'+month+'4']])
  })
  add('opExit','退出与到期两条路径',[r('bid','实际卖价 · 美元/份',1,12,6,.5),c('mode','平仓卖单',{fill:'成交',cancel:'未成交后撤销'}),spot()],({bid,mode,s})=>{
    const exit=bid*100,pay=100*intrinsic(s,100),take=mode==='fill'?exit:pay
    return out({'卖出收到':mode==='fill'?exit:0,'到期收到':mode==='fill'?0:pay,'最终钱包':800+take},'买入时已付 400。已平掉的量不参加到期结算，下面列两种互斥结局。',['路径','最终钱包','整段损益'],[['提前卖出',800+exit,exit-400],['持有到期',800+pay,pay-400]])
  })

  // Same normal approximation and endpoint conventions as options_ledger/src/pricing.rs.
  function cdf(value){
    const x=Math.abs(value)/Math.SQRT2,t=1/(1+.3275911*x)
    const erf=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)
    return .5*(1+(value<0?-1:1)*erf)
  }
  function bs({s=100,k=100,rate=.05,yieldRate=0,vol=.2,days=365,right='call'}={}){
    const t=days/365,isCall=right==='call'
    if(!(s>0&&k>0&&vol>=0&&t>=0)||![s,k,rate,yieldRate,vol,t].every(Number.isFinite))return null
    if(!vol||!days)return {value:intrinsic(s,k,right),delta:isCall?(s>k?1:0):(s<k?-1:0),gamma:0,vega:0,theta:0,rho:0,d1:null,d2:null}
    const root=Math.sqrt(t),d1=(Math.log(s/k)+(rate-yieldRate+vol*vol*.5)*t)/(vol*root),d2=d1-vol*root
    const sign=isCall?1:-1,dr=Math.exp(-rate*t),dq=Math.exp(-yieldRate*t)
    const a=cdf(sign*d1)*dq,b=cdf(sign*d2)*dr,phi=Math.exp(-d1*d1/2)/Math.sqrt(2*Math.PI)
    return {d1,d2,value:Math.max(0,sign*(s*a-k*b)),delta:sign*a,gamma:dq*phi/(s*vol*root),vega:s*dq*phi*root,
      theta:-s*dq*phi*vol/(2*root)+sign*(yieldRate*s*a-rate*k*b),rho:sign*k*t*b}
  }
  function solve(target,input={},eps=1e-8){
    const data={s:100,k:100,days:365,rate:.05,yieldRate:0,right:'call',...input}
    const {s,k,days,rate,yieldRate,right}=data
    if(!bs(data)||!days||!Number.isFinite(target)||target<0)return null
    const x=s*Math.exp(-yieldRate*days/365),y=k*Math.exp(-rate*days/365)
    if(target+eps<intrinsic(x,y,right)||target>(right==='call'?x:y)+eps)return null
    let lo=1e-6,hi=5
    const price=v=>bs({...data,vol:v}).value
    const log=[]
    if(target<=price(lo)+eps)return {iv:lo,log,edge:true}
    if(target>=price(hi)-eps)return {iv:hi,log,edge:true}
    for(let i=0;i<200;i++){
      const mid=(lo+hi)/2,val=price(mid)
      log.push([lo,hi,mid,val])
      if(Math.abs(val-target)<=eps)return {iv:mid,log,edge:false}
      if(val<target)lo=mid
      else hi=mid
      if(hi-lo<1e-9)break
    }
    return {iv:(lo+hi)*.5,log,edge:false}
  }
  function stress(input,move=.2,jump=.1,elapsed=1,multiplier=100){
    const base=bs(input).value,grid=[]
    for(const factor of [-1,-.5,0,.5,1])for(const vol of [input.vol,input.vol+jump])for(const days of [input.days,Math.max(0,input.days-elapsed)]){
      const s=input.s*(1+move*factor)
      const value=bs({...input,s,vol,days}).value
      grid.push({s,vol,days,value,loss:Math.max(value-base,0)*multiplier})
    }
    return {base,grid,worst:Math.max(...grid.map(item=>item.loss))}
  }
  const underlying=()=>r('s','标的 · 美元/份',75,125,100)
  const volatility=()=>r('v','年化波动率 %',5,80,20)
  const maturity=(min=1,max=365)=>r('days','剩余自然日',min,max,max)
  const steps=()=>r('h','标的改变量',-12,12,1)
  const deltaBase=({s,days,right})=>({s,days,right})
  add('opTime','把其他旋钮都锁住',[underlying(),maturity(0),volatility(),right()],({s,days,v,right})=>{
    const value=bs({s,days,vol:v/100,right,rate:0}).value,x=intrinsic(s,100,right)
    return out({'每份估值':round(value),'内在价值':x,'时间价值':round(value-x)},'假设零利率和零分红，按 365 个自然日折一年。到期后只留内在价值。',[],[],bySize([['差额',x],['等待',round(value-x)]]))
  })
  add('opTree','两个分支逐一对齐',[r('up','上涨终点',105,150,120),r('down','下跌终点',50,95,80),r('k','行权价',50,150,100),right()],({up,down,k,right})=>{
    const a=intrinsic(up,k,right),b=intrinsic(down,k,right)
    const shares=(a-b)/(up-down),debt=shares*down-b
    return out({'标的份数':round(shares),'借入金额':round(debt),'搭建成本':round(100*shares-debt)},'零息两状态示例。负份数表示卖空标的，负债务表示存钱。给出第三个结局，原复制组合可能对不上。',['到期价','期权兑现','组合价值','组合减期权'],[up,down,100].map(x=>[x,intrinsic(x,k,right),round(x*shares-debt),round(x*shares-debt-intrinsic(x,k,right))]))
  })
  add('opBS','两边分别折算，最后再相减',[underlying(),strike(),volatility(),r('rate','连续利率 %',-5,10,5),right()],({s,k,v,rate,right})=>{
    const cfg={s,k,rate:rate/100,vol:v/100,right},a=bs(cfg),disc=k*Math.exp(-cfg.rate),sign=right==='call'?1:-1
    const call=bs({...cfg,right:'call'}).value,put=bs({...cfg,right:'put'}).value
    return out({'每份估值':round(a.value),'看涨减看跌':round(call-put),'标的减折现价':round(s-disc)},'一年期，零分红。d₁ 约 '+round(a.d1)+'，d₂ 约 '+round(a.d2)+'。看涨用上行权重，标的项减行权项。看跌用另一侧的权重，行权项减标的项。',['金额','折算后','权重','加权金额'],[['标的',s,round(cdf(sign*a.d1)),round(s*cdf(sign*a.d1))],['行权',round(disc),round(cdf(sign*a.d2)),round(disc*cdf(sign*a.d2))]])
  })
  add('opIV','二分试价记录',[c('target','每份市价',{base:'10.4506',fair:'18',low:'3',high:'101',edge:'99.95'}),right(),maturity(0)],({target,right,days})=>{
    const price={base:10.4506,fair:18,low:3,high:101,edge:99.95}[target],ans=solve(price,{days,right})
    const value=ans?bs({right,days,vol:ans.iv}).value:0
    return out({'目标价':price,'反推 IV':ans?round(ans.iv*100,5)+'%':'无解','试价减目标':ans?round(value-price,9):'—'},
      !days?'已到期，不能由兑现值反推唯一波动率。':!ans?'低于折现下界或高于理论上界。':ans.edge?'触及搜索端点，检查残差再决定能否使用。':'每轮展示用尚未缩小的区间。共试算 '+ans.log.length+' 轮，表中保留前七轮及末轮。',
      ['区间 %','中点 %','试价','比较'],(ans?.log||[]).flatMap(([lo,hi,x,y],i)=>i<7||i===ans.log.length-1?[[round(lo*100,4)+'～'+round(hi*100,4),round(x*100,5),round(y),Math.abs(y-price)<1e-8?'命中':y<price?'偏低':'偏高']]:[]))
  })
  for(const [key,title] of [['opDelta','用一阶斜率猜下一次估值'],['opGamma','把斜率的变化也算进去']]){
    const bend=key==='opGamma'
    add(key,title,[underlying(),maturity(),steps(),right(),...(bend?[c('detail','估计方法',{one:'只用一阶',two:'加上二阶'},'two')]:[])],x=>{
      const cfg=deltaBase(x),a=bs(cfg),b=bs({...cfg,s:x.s+x.h})
      const exact=100*(b.value-a.value),linear=100*a.delta*x.h,change=linear+(x.detail==='two'?50*a.gamma*x.h*x.h:0)
      return out({'整张估计变化':round(change,4),'完整重算变化':round(exact,4),'估计减重算':round(change-exact,4)},'按标的 '+x.s+' 的局部斜率估计。下表按每份给出起点和终点，参数相同，价格单独改变。',['标的','每份价格','Delta','Gamma'],[a,b].map((a,i)=>[x.s+i*x.h,round(a.value),round(a.delta),round(a.gamma)]),bySize([['一阶',round(linear,4)],['重算',round(exact,4)]]))
    })
  }
  add('opVega','百分点和合约乘数',[volatility(),r('shock','上调多少个百分点',0,30,1),c('m','每张份数',{100:'100',10:'10',1:'1'},'100'),right()],({v,shock,m,right})=>{
    const a=bs({right,vol:v/100}),b=bs({right,vol:(v+shock)/100})
    return out({'每张每百分点':round(a.vega*m/100),'整张一阶估计':round(a.vega*m*shock/100),'整张重算之差':round((b.value-a.value)*m)},'标的和行权价均为 100，余一年，利率 5%。买入一张的估值变化。',['年化波动率','每份价格','每份原始 Vega'],[a,b].map((x,i)=>[(v+i*shock)+'%',round(x.value),round(x.vega)]))
  })
  add('opClock','分别改变日期与利率',[maturity(),r('elapsed','流逝天数',0,30,1),r('shock','利率变化 · 百分点',-4,5,1),right()],({days,elapsed,shock,right})=>{
    const h=Math.min(days,elapsed),a=bs({days,right}),value=(d,t)=>bs({days:days-d,right,rate:(5+t)/100}).value
    const delta=100*(value(h,shock)-a.value),estimate=a.theta*100*h/365+a.rho*shock
    return out({'每张时间项':round(a.theta*100*h/365),'每张利率项':round(a.rho*shock),'联合重算':round(delta)},'一阶合计约 '+round(estimate)+' 美元。流逝时间最多取到到期日，此处为 '+h+' 天。',['实验','剩余天','利率','每份价格'],[['原值',days,'5%',round(a.value)],['只动时间',days-h,'5%',round(value(h,0))],['只动利率',days,(5+shock)+'%',round(value(0,shock))],['一起',days-h,(5+shock)+'%',round(value(h,shock))]])
  })
  const listings=[31,33,32,34,41,43,42,44]
  add('opPage','同一页会拿到哪些合约？',[c('show','权利',{all:'全部',put:'只看跌',call:'只看涨'}),r('skip','跳过几行',0,8,2),r('limit','每页行数',0,4,2),c('gap','报价情况',{normal:'全有',one:'31 缺失',two:'32 缺失'})],({show,skip,limit,gap})=>{
    const ids=listings.filter(n=>(show==='all'||n%2===(show==='call'?1:0))&&n!==({one:31,two:32})[gap])
    const from=Math.min(ids.length,skip),part=ids.slice(from,from+Math.max(limit,1))
    return out({'合格合约':ids.length,'实际偏移':from,'本页':part.join('、')||'空'},'这里的挂牌目录始终有 8 张。偏移是相对于筛选后的有序结果计算的。',['位置','合约','是否展示'],ids.map((id,i)=>[i+1,id,part.includes(id)?'本页':i<from?'跳过':'后页']))
  })
  function reference(bid,ask,last){
    if(bid>0&&ask>0)return ask<bid?['倒挂',0]:['双边中点',(bid+ask)/2]
    if(last>0)return ['最近成交',last]
    if(ask>0)return ['单边卖价',ask]
    if(bid>0)return ['单边买价',bid]
    return ['缺报价',0]
  }
  add('opQuote','怎样解释屏幕上的价格？',[r('bid','买一',0,7,3.8,.1),r('ask','卖一',0,7,4.2,.1),r('last','最近成交',0,7,3.9,.1)],({bid,ask,last})=>{
    const [which,value]=reference(bid,ask,last)
    return out({'参考来源':which,'候选价':value?round(value):'拒绝','买入一张约需':ask&&value?round(100*ask):'不可估'},'零代表该列缺失，假定卖一量足够。'+(bid&&ask&&value?'立即往返一张的价差成本约 '+round(100*(ask-bid))+' 美元。':'此处不能计算正常的双边价差。'),[],[],bySize([['买一',bid],['参考点',value],['卖一',ask]]))
  })
  function quorum(samples,age,count,bps){
    const fresh=samples.filter(([p,t])=>Number.isFinite(p)&&p>0&&t<=age).map(([p])=>p).sort((a,b)=>a-b)
    const anchor=fresh.length>=Math.max(1,count)?fresh[Math.floor(fresh.length/2)]:null
    const ok=p=>anchor!==null&&Math.abs(p-anchor)/anchor*10000<=bps
    const rest=fresh.filter(ok),n=rest.length
    return {fresh,anchor,rest,ok,value:n>=Math.max(1,count)?(rest[Math.floor((n-1)/2)]+rest[Math.floor(n/2)])/2:null}
  }
  add('opQuorum','从四路报价里选一个标的价',[r('age','丁的年龄 · 秒',0,9,6),r('remote','丙的报价',95,160,160),r('count','至少几路',1,4,2),r('bps','偏差上限 · 基点',0,500,200,10)],({age,remote,count,bps})=>{
    const data=[[100,0],[101,1],[remote,2],[99,age]],q=quorum(data,5,count,bps)
    return out({'新鲜路数':q.fresh.length,'临时参照':q.anchor??'不足','最终标的价':q.value??'无结果'},'允许年龄最多 5 秒。排序以后的新鲜价格为 '+q.fresh.join('、')+'。',['来源','报价','年龄 / 秒','筛选'],data.map(([p,t],i)=>['甲乙丙丁'[i],p,t,t>5?'超时':!q.anchor?'路数不足':q.ok(p)?'在范围内':'偏离过远']))
  })
  function jumps(initial,prices,bps){
    let prev=initial,candidate=null
    const near=(x,y)=>Math.abs(x-y)/y*10000<=bps
    return prices.map(price=>{
      let why='直接采用'
      if(bps&&prev>0&&!near(price,prev)){
        if(!candidate||!near(price,candidate)){
          candidate=price
          return [price,prev,candidate,'等待']
        }
        why='确认'
      }
      prev=price;candidate=null
      return [price,prev,'空',why]
    })
  }
  add('opJump','第一笔从 100 跳至 120',[r('second','第二笔价格',90,150,100.5,.5),r('third','第三笔价格',90,150,120,.5),r('bps','跳价上限 · 基点',0,500,100,25)],({second,third,bps})=>{
    const rows=jumps(100,[120,second,third],bps)
    return out({'通过次数':rows.filter(x=>x[3]!=='等待').length,'最后采用':rows[2][1],'待确认':rows[2][2]},'三次输入均已通过同一时点的多路检查。'+(bps?'每次先与已接受价比较，必要时才看候选。':'零表示关闭跳价保护。'),['输入','已接受','候选','动作'],rows)
  })
  add('opSurface','把市场点和估计值分开',[c('slice','到期与权利',{mar:'三月看涨',apr:'四月看涨',put:'三月看跌'},'put'),r('k','行权价',85,115,100),c('mode','点与点之间',{raw:'仅返回点',estimate:'演示直线估计'})],({slice,k,mode})=>{
    const pts={mar:[[90,26],[100,20],[110,24]],apr:[[90,24],[100,22],[110,23]],put:[[90,28],[110,25]]}[slice]
    const l=pts.filter(([s])=>s<=k).at(-1),h=pts.find(([s])=>s>=k)
    const exact=l&&l===h,valid=mode==='estimate'&&l&&h
    const v=exact?l[1]:valid?l[1]+(h[1]-l[1])*(k-l[0])/(h[0]-l[0]):null
    return out({'合格点数':pts.length,'来源':exact?'实测反推':valid?'课堂插值':'缺失','年化波动率':v?round(v)+'%':'—'},'仓库返回离散的点。演示只在同一切片的相邻点间插值，区间外始终留空。',['行权价','原始波动率'],pts.map(([s,v])=>[s,v+'%']))
  })
  add('opStress','找卖方最怕的那一格',[right(),r('days','剩余天数',1,365,365),r('move','标的最大变动 · %',5,40,20,5),r('jump','波动率上调 · 百分点',0,40,10,5)],({right,days,move,jump})=>{
    const {base,grid,worst}=stress({right,s:100,k:100,vol:.2,rate:0,days},move/100,jump/100)
    const w=grid.find(d=>d.loss===worst)
    return out({'每份基准价':round(base,4),'每张最坏损失':round(worst,2),'对应标的':round(w.s)},'表中是每张新增损失，单位美元。最大值首次出现于波动率 '+round(w.vol*100)+'%，剩余 '+w.days+' 天。',['标的','今天 20%','明天 20%','今天 '+(20+jump)+'%','明天 '+(20+jump)+'%'],[0,4,8,12,16].map(n=>[round(grid[n].s),...grid.slice(n,n+4).map(x=>round(x.loss,2))]))
  })
  function checkpoint(epoch,marks){
    const fail=why=>({epoch:7,kept:[31,32],why})
    if(!marks.length)return fail('输入为空')
    if(epoch<=7)return fail('版本过旧')
    if(new Set(marks).size!==marks.length)return fail('重复合约')
    if(marks.includes(51))return fail('标的不符')
    return {epoch,kept:marks.filter(n=>[31,32].includes(n)),why:'接受'}
  }
  add('opCheckpoint','新版本会留下哪些标记？',[r('epoch','提交版本',6,10,8),c('marks','传入行',{mix:'31 和已清理的 99',only:'仅 99',old:'仅已结算的 41',cross:'31 和外标的 51',dup:'两个 31',empty:'空表',full:'31、32'})],({epoch,marks})=>{
    const ids={mix:[31,99],only:[99],old:[41],cross:[31,51],dup:[31,31],empty:[],full:[31,32]}[marks],r=checkpoint(epoch,ids)
    return out({'结果':r.why,'账本版本':r.epoch,'实际留存':r.kept.join('、')||'零行'},'每次都从第 7 版重试。假设每行的金额与封面都已通过数值校验。',['步骤','行数','合约'],[['原表',2,'31、32'],['传入',ids.length,ids.join('、')||'空'],['最终',r.kept.length,r.kept.join('、')||'空']])
  })
  const ready=(health,age,grace)=>health==='ok'||(health==='down'&&grace>0&&age<=grace)
  add('opAge','读得到和接流量是两件事',[c('health','最近状态',{down:'刷新失败，保留缓存',none:'尚无缓存',ok:'已有健康快照'}),r('age','上次成功距今 · 秒',0,60,11),r('grace','降级宽限 · 秒',0,30,10)],({health,age,grace})=>{
    return out({'直接查链':health==='none'?'503':'可读','就绪探针':ready(health,age,grace)?'200':'503','降级标识':health==='down'?'是':'否'},'模拟就绪函数。没有缓存时年龄输入无效。交易安全还要去查账本的规则。',['状态','就绪','可读性'],[['ok','健康'],['down','降级'],['none','无缓存']].map(([key,name])=>[name,ready(key,age,grace)?'通过':'不通过',key==='none'?'缺失':key==='ok'?'快照':'旧快照']))
  })
  add('opBridge','同一笔划转，走两个方向',[c('dir','方向',{in:'现货 → 期权',out:'期权 → 现货'}),r('step','推进到第几步',0,4,2),r('cash','划转金额',100,800,800,100)],({dir,step,cash:x})=>{
    const start=1200-x
    const data=dir==='in'?[[1200,0,0],[start,0,0],[start,x,0],[start,x,x]]:[[start,x,x],[start,x,0],[start,0,0],[1200,0,0]]
    data.push(data.at(-1))
    const [spot,pool,product]=data[step]
    return out({'个人两边可用':spot+product,'托管':pool,'在途':1200-spot-product},'无其他用户、费用、冻结与仓位。最后一步重读同笔记录。',['步骤','现货个人','现货托管','期权可用'],data.map((row,i)=>[(step===i?'→ ':'')+i,...row]))
  })
  add('opBuyer','预留够吗，最后花了多少？',[r('cash','钱包 · 美元',350,1000,800,10),r('taker','主动费率 · 基点',0,200,100,10),r('price','成交单价',3,4,3.8,.1),c('maker','成交身份',{no:'主动成交',yes:'原挂单'})],({cash,taker,price,maker})=>{
    const hold=400*(1+Math.max(taker,20)/10000),cost=price*100,fee=cost*(maker==='yes'?20:taker)/10000
    const allow=cash+1e-8>=hold
    return out({'需预留':round(hold),'实际支出':allow?round(cost+fee):0,'最后可用':round(cash-(allow?cost+fee:0))},'挂单费率固定为 20 基点。'+(allow?'假设整张成交，余量释放 '+round(hold-cost-fee)+' 美元。':'余额不足，还差 '+round(hold-cash)+'。'),[],[],bySize([['钱包',cash],['预留',round(hold)],['支出',allow?round(cost+fee):0]]))
  })
  const nterm=(s,k,m=100)=>Math.max(s,k)*m
  add('opNotional','三种金额，三个问题',[r('s','当前标的价',50,160,100),strike(),amount(),qty(1,3)],({s,k,p,qty})=>{
    const n=nterm(s,k)
    return out({'整笔权利金':p*100*qty,'每张名义':n,'整笔名义':n*qty},'若就在此刻按 '+s+' 到期，看涨的整笔支付会是 '+100*qty*intrinsic(s,k)+'，看跌为 '+100*qty*intrinsic(s,k,'put')+'。仅供区别不同概念。',['标的价','名义基准','每张名义'],[s-5,s,s+5].map(v=>[v,Math.max(v,k),nterm(v,k)]))
  })
  // Exercises use decimal tenths or cents. Suppress binary noise at integral thresholds.
  const ceil=x=>Math.ceil(round(x,8))
  const margins=(n,stress,lev,{mm=stress,imFloor=.1,mmFloor=.08,imBuffer=1.1,mmBuffer=.8}={})=>{
    const imBase=Math.max(stress,n*imFloor,n/lev),mmBase=Math.max(mm,n*mmFloor)
    return {im:ceil(imBase*imBuffer),mm:ceil(mmBase*mmBuffer),imBase,mmBase}
  }
  const stressField=()=>r('loss','压力值 · 美元/张',0,4000,1747.5,.1)
  const levField=()=>r('lev','允许的杠杆倍数',1,8,5)
  add('opFloors','两道要求如何选最大？',[stressField(),levField(),qty(1,4)],({loss,lev,qty})=>{
    const v=margins(10000,loss,lev)
    return out({'整笔初始':v.im*qty,'整笔维持':v.mm*qty,'若最后才取整':ceil(v.imBase*1.1*qty)},'名义一万。前两格是正确顺序，末格用来对照多张的初始要求。下表为每张。',['步骤','初始','维持'],[['压力',loss,loss],['比例',1000,800],['杠杆',round(10000/lev,3),'无此项'],['最大',round(v.imBase,4),v.mmBase],['乘系数',round(v.imBase*1.1,4),round(v.mmBase*.8,4)],['向上取整',v.im,v.mm]])
  })
  add('opMode','先求许可，再算初始金额',[c('mode','模式',{standard:'标准',maker:'做市'}),r('limit','合约上限',1,10,8),r('asked','申请倍数 · 0 用上限',0,9,0),stressField()],({mode,limit,asked,loss})=>{
    const cap=Math.min(limit,mode==='standard'?5:8),lev=asked||cap,valid=lev<=cap
    return out({'有效上限':cap,'采用倍数':valid?lev:'超限','每张初始':valid?margins(1e4,loss,lev).im:'拒绝'},'每张名义金额一万。下表只列允许的倍数，不含手续费。',['倍数','杠杆项','每张初始'],Array.from({length:cap},(_,j)=>[j+1,round(1e4/(j+1),2),margins(1e4,loss,j+1).im]))
  })
  const testLimit=(x,cap)=>!cap?'关闭':x>cap?'超限':'通过'
  add('opCaps','给同一张新卖单量三次',[qty(1,4),r('usd','同标的名义上限',0,65000,40000,500),r('short','空头张数上限',0,12,9),r('open','未平仓量上限',0,12,9)],({qty,usd,short,open})=>{
    const v=[30500+qty*10000,8+qty,Math.max(9,8+qty)],caps=[usd,short,open],names=['名义金额','合约空头','未平仓量']
    const rows=v.map((n,i)=>[names[i],n,caps[i],testLimit(n,caps[i])])
    return out({'投影空头':v[1],'最大单边':v[2],'结果':rows.find(row=>row[3]==='超限')?.[0]||'三项通过'},'零表示关闭该限制。演示列出全部超限项，实际检查可能提前返回。',['项目','试算','上限','判断'],rows)
  })
  function quoteGate(epoch,current,age,margin,limit){
    if(Math.abs(age)>5000)return '时间过界'
    if(epoch&&(epoch>current||current-epoch>5))return '版本过界'
    if(limit>0&&margin>limit)return '初始超限'
    return '进入资金检查'
  }
  add('opEpoch','报价、重算与用户上限',[r('epoch','预期版本',0,48,40),r('current','当前版本',40,48,45),r('age','年龄 · 毫秒，负值为未来',-5010,5010,5000,10),r('margin','最新初始要求',2100,2500,2300,10),r('limit','用户上限',0,2500,2300,100)],({epoch,current,age,margin,limit})=>{
    return out({'落后版数':epoch?current-epoch:'跳过','重算初始':margin,'判断':quoteGate(epoch,current,age,margin,limit)},'普通卖单，有策略和合约行。版本窗口为五，时间上限为 5000 毫秒。',['项目','比较结果'],[['时间',Math.abs(age)<=5000?'在范围':'越界'],['版本',!epoch?'跳过':epoch<=current&&current-epoch<=5?'在范围':'越界'],['金额',!limit?'跳过':margin<=limit?'在范围':'越界']])
  })
  add('opReduce','新单和改单共用几张额度？',[r('pos','原仓位 · 多正空负',-4,4,3),c('side','只减仓方向',{sell:'卖出',buy:'买入'}),r('held','原同向只减仓余量',0,4,2),qty(2,4),c('mode','操作',{new:'新增一单',edit:'修改原单'})],({pos,side,held,qty,mode})=>{
    const available=Math.max(0,Math.abs(pos)-(mode==='edit'?0:held)),ok=pos*(side==='sell'?1:-1)>0
    const reason=!ok?'方向不符':held>Math.abs(pos)?'原预订超仓位':mode==='edit'&&!held?'没有原单':qty>available?'余量不足':'通过'
    return out({'持仓绝对值':Math.abs(pos),'本次最多':ok?available:0,'结果':reason},'假定仅有这一笔原单，输入张数指新的剩余量。若原状态不合理，先核对旧委托。',[],[],bySize([['仓位',Math.abs(pos)],['他单预订',mode==='edit'?0:held],['本次申请',qty]]))
  })
  const maxLots=(cash,unit,step,cap)=>unit>0?Math.min(cap,round(Math.floor(cash/unit/step+1e-10)*step)):cap
  add('opSize','钱包能负担的张数',[c('mode','下单方式',{sell:'普通卖出',buy:'买入',close:'只减仓卖出'}),r('cash','当前可用',0,10000,5000),r('fee','每张预留费',0,10,4),c('step','步长',{1:'一张',.1:'十分之一张',.5:'半张',2:'两张'}),r('max','单笔最大',1,10,6)],({mode,cash,fee,step,max})=>{
    const unit={sell:2200,buy:400,close:0}[mode]+fee,sz=maxLots(cash,unit,Number(step),max)
    return out({'每张预留':unit,'报价上限':sz,'虚拟余额':round(cash-unit*sz)},'初始 2200，权利金 400。'+(max%Number(step)>1e-6&&Number(step)===2?'单笔上限和步长不相容，报价被截到上限后还须检查是否整步。':'资金上限仍须叠加持仓和风险限制。'),[],[],bySize([['可用',cash],['试算占用',round(unit*sz)],['剩余',round(cash-unit*sz)]]))
  })
  const stages={listed:'挂牌',open:'交易中',reduce:'只减仓',halt:'到期暂停',settling:'结算中',done:'已结算'}
  const clockGate=(state,now)=>[state==='open'&&now<90,['open','reduce','halt'].includes(state)]
  add('opClocks','让时钟与状态分开走',[r('now','当前分钟',80,120,95),c('state','账本合约状态',stages,'open')],({state,now})=>{
    const [normal,reduce]=clockGate(state,now),msg=x=>x?'可过':'拒绝'
    return out({'普通单':msg(normal),'只减仓':msg(reduce),'权利期限':now>=100?'已到':'未到'},'只模拟账本合约阶段和最后交易时刻。后面的行假设状态保持不变。',['时刻','普通单','只减仓'],[89,90,100,110].map(v=>[v,...clockGate(state,v).map(msg)]))
  })
  add('opTarget','审查一条待加入的映射',[c('contract','合约号',{31:'31',41:'41'}),c('target','目标号',{701:'701',801:'801'},'801'),r('rev','新目录版本',0,10,8)],({contract,target,rev})=>{
    const bad=contract==='31'&&target!=='701'?'合约有两处目标':contract!=='31'&&target==='701'?'目标被复用':'无冲突'
    return out({'旧版本':8,'版本检查':rev===0?'未标版本':rev<8?'回退':'通过','映射检查':bad},'目录基线仅含 31 → 701。两个检查独立展示，地址、组修订号和品种还要另查。',['条目','合约','目标'],[['已有',31,701],['新增',contract,target]])
  })
  add('opIntent','重发前先选好客户订单号',[r('cash','初始可用',800,1500,1200,100),c('mode','第二次请求',{same:'同名同价',price:'同名改成 5',new:'新名字同价'})],({cash,mode})=>{
    const n=mode==='new'&&cash>=808?2:1
    return out({'账本订单':n,'冻结':404*n,'可用':cash-404*n},mode==='price'?'同名但核心条款冲突。':mode==='same'?'复用已有订单，回答当下状态。':n===2?'新名字产生另一张有效订单。':'新订单需要另一笔 404，余额不足。',['时点','订单数','可用'],[['首次',1,cash-404],['再试',n,cash-404*n]])
  })
  add('opLease','谁可以领取同一个待办？',[r('duration','甲申请的租期 · 毫秒',0,310000,3000,10),r('now','再次尝试的时刻',1000,301000,3999),c('who','尝试者',{other:'乙',same:'甲'}),c('state','待办状态',{waiting:'等待中',done:'已完成'})],({duration,now,who,state})=>{
    const ms=Math.min(300000,Math.max(1000,duration)),end=1000+ms,yes=state==='waiting'&&(who==='same'||now>=end)
    return out({'甲实际租期':ms,'甲原到期':end,'再次领取':yes?'可以':'跳过'},'甲最初在第 1000 毫秒领取。'+(yes?'再次按相同租期领走，截至 '+(now+ms)+'，尝试数为 2。':'原尝试数为 1。'),['尝试时刻','甲能否领','乙能否领'],[end-1,end,end+1].map(t=>[t,state==='waiting'?'能':'否',state==='waiting'&&t>=end?'能':'否']))
  })
  add('opBind','目标和序号一起找订单',[c('target','撮合目标',{701:'701',801:'801'}),r('seq','引擎序号',17,18,17),r('id','本次订单号',501,502,501),c('state','本单状态',{pending:'待提交',end:'已终结'})],({target,seq,id,state})=>{
    const old=seq===17?(target==='701'?501:601):0
    const conflict=old&&old!==id
    return out({'原索引':old||'空','补卡结果':conflict?'冲突':old?'重复确认':'可补','索引指向':old||id},conflict?'同一目标内，既有索引受保护。':state==='end'?'能查历史，不能复活终态。':'本课仅看绑定，成交另有独立回报。',['目标','序号','订单'],[[701,17,501],[801,17,601],...(old?[]:[[target,seq,id]])])
  })
  add('opAmend','旧价先成交，账上还够新冻结吗？',[r('fill','旧价先成交几张',0,2,1),qty(3,4),r('cash','初始钱包',800,3000,2000,100)],({fill,qty,cash})=>{
    const target=qty*500,paid=fill*400,admit=cash>=target,end=fill===2,can=cash-paid>=target
    const result=!admit?'修改资金不足':end?'旧单先全成':!can?'无法补足':'按新余量确认'
    return out({'新目标冻结':target,'确认时总量':!admit||end?2:!can?'待处理':fill+qty,'结果':result},'假设无费用。'+(!admit?'无法接受修改，先处理余额。':end?'两张都已成交，不得重开。':can?'旧成交支出 '+paid+'，确认后剩余可用 '+(cash-target-paid)+'。':'若要承接新余量，仍差 '+(target+paid-cash)+'。'),[],[],bySize([['钱包',cash],['原冻结',800],['目标',target],['旧支出',paid]]))
  })
  add('opCancel','撤单要等新序号吗？',[c('status','修改动作',{none:'尚未领取',maybe:'已领无回复',ack:'已收到新序号',reject:'修改已拒绝'}),c('phase','撤单进展',{new:'收到撤单',repeat:'重复请求',done:'已成功撤单'})],({status,phase})=>{
    const blocked=status==='maybe',changed=blocked||status==='ack',end=phase==='done'&&!blocked
    return out({'撤单寻址':blocked?'先等证据':changed?18:17,'仍冻结':end?0:changed?1500:800,'待撤标记':end?'清除':'保留'},blocked?'修改还未确定，不能先假设撤单成功。':end?'无成交并成功结束，释放剩余冻结。':'仍只有一个撤单动作。'+(changed?'新身份已经可用。':'原来的 17 仍有效。'),[],[],bySize([['原单',800],['修改后',1500],['目前',end?0:changed?1500:800]]))
  })
  add('opRefuse','回执究竟拒绝了谁？',[c('event','收到的响应',{submit:'新单被拒',missing:'撤单找不到',cancel:'其他撤单拒绝',amend:'修改被拒',expiry:'无成交到期',mixed:'有成交又到期',none:'网络无响应'})],({event})=>{
    const [next,hold,why]={submit:['拒绝原单',0,'未接收委托'],missing:['撤单收尾',0,'保留对迟到成交的核对'],cancel:['清除待撤',800,'原单仍可能成交'],amend:['恢复旧条件',800,'清空待改参数'],expiry:['直接到期',0,'对应序号没有成交'],mixed:['等有序事件',800,'不能抢先把支出当成退款'],none:['结果待查',800,'没有业务拒绝证据']}[event]
    return out({'接下来':next,'处理前冻结':event==='amend'?1500:800,'此步后冻结':hold},why+'。仅模拟没有其他回报插队时，这次投递结果写回账本的一步。')
  })
  function optionFill(p,qty,takerSide,takerBps=100,makerBps=20,m=100){
    const paid=p*qty,t=paid*takerBps/10000,a=paid*makerBps/10000
    const buyFee=(takerSide==='buy'?t:a)*m,sellFee=(takerSide==='buy'?a:t)*m
    return {premium:paid*m,taker:t,maker:a,buyFee,sellFee,buyer:-paid*m-buyFee,seller:paid*m-sellFee,fees:buyFee+sellFee}
  }
  add('opCash','把一笔回报拆成三栏',[c('side','主动一方',{buy:'买方',sell:'卖方'}),amount(),qty(1,5)],({side,p,qty})=>{
    const v=optionFill(p,qty,side)
    return out({'买方变化':round(v.buyer),'卖方变化':round(v.seller),'费用账户':round(v.fees)},'三项相加为 '+round(v.buyer+v.seller+v.fees)+'。撮合费用已含张数，进入账本时乘一次 100。',['口径','主动费','挂单费'],[['撮合回报',round(v.taker),round(v.maker)],['账本美元',round(v.taker*100),round(v.maker*100)]])
  })
  add('opPartial','两张合约同时追钱与数量',[r('price','第一张主动成交价',3,4,3.8,.1),c('next','另一张结果',{rest:'仍在等待',fill:'挂单成交',cancel:'撤销'},'fill')],({price,next})=>{
    const spend=price*101,tail=next==='fill'?400.8:0,held=next==='rest'?808-spend:0
    return out({'已成张数':tail?2:1,'钱包可用':round(1000-spend-tail-held),'仍冻结':round(held)},'累计花费 '+round(spend+tail)+' 美元。将三项现金数相加，应还原 1000。',['明细','权利金','费用','节省的预留'],[['第一张',round(price*100),price,round(404-spend)],['第二张',tail?400:0,tail?0.8:0,next==='rest'?'待定':round(404-tail)]])
  })
  function positionChange(before,entry,delta,price,m=100,reduceOnly=false,locked=0,im=2200){
    const closing=before*delta<0,closed=closing?Math.min(Math.abs(before),Math.abs(delta)):0
    const applied=reduceOnly?Math.sign(delta)*closed:delta
    const after=before+applied,opened=Math.abs(applied)-closed
    const avg=!after?0:closing?(before*after<0?price:entry):(Math.abs(before)*entry+Math.abs(applied)*price)/Math.abs(after)
    const realized=Math.sign(before)*(price-entry)*m*closed
    const release=!closed?0:closed===Math.abs(before)?locked:locked*closed/Math.abs(before)
    return {after,avg,closed,opened,realized,release,applied,margin:locked-release+(after<0?opened*im:0)}
  }
  add('opEntry','一张一票算每份均价',[role(),r('n','第一笔张数',1,4,1),qty(2,6),r('price','第二笔每份单价',2,10,7,.5)],({side,n,qty,price})=>{
    const d=side==='buy'?1:-1,v=positionChange(n*d,4,d*qty,price)
    return out({'净仓位':v.after,'新均价':round(v.avg),'现金变化':-d*(400*n+100*qty*price)},'第一笔每份 4，忽略费用与保证金冻结。用总份数乘均价约为 '+round((n+qty)*100*v.avg)+'。',['批次','张数','单价','权利金'],[['一',n,4,n*400],['二',qty,price,qty*price*100]])
  })
  add('opClose','回购成本和释放金额各是多少？',[r('price','买回每份价格',1,10,4,.5),qty(1,3),r('fund','三张原保证金',6000,7500,6600,100)],({price,qty,fund})=>{
    const v=positionChange(-3,6,qty,price,100,true,fund),spend=price*100*qty
    return out({'本次已实现':v.realized,'保证金释放':round(v.release),'最终可用':round(3000-spend+v.release)},'最终空仓 '+Math.abs(v.after)+' 张，余仓保证金 '+round(v.margin)+'。按连续金额演示比例，忽略定点末位。',['项目','金额'],[['原对应收入',600*qty],['买回成本',spend],['合计损益',v.realized],['可用变化',round(v.release-spend)]])
  })
  add('opFlip','把一笔穿过零的成交切成两段',[r('pos','原持仓 · 多正空负',-3,3,1),c('side','本次成交方向',{sell:'卖出',buy:'买入'}),qty(3,5),c('mode','订单类型',{normal:'普通',reduce:'只减仓'})],({pos,side,qty,mode})=>{
    const delta=side==='sell'?-qty:qty
    const v=positionChange(pos,4,delta,6,100,mode==='reduce',Math.max(0,-pos)*2200)
    const extra=qty-Math.abs(v.applied)
    return out({'实际净仓':v.after,'每份均价':v.after?round(v.avg):'已平','旧仓已实现':v.realized},extra?'正常预检应拒绝。若旧单已成交，仓位路径不应用多出的 '+extra+' 张，另核对现金。':'旧入场 4，本次 6，每张初始 2200。这里看仓位层，费用忽略。',['旧量','平旧','开新','余下保证金'],[[pos,v.closed,v.opened,v.margin]])
  })
  add('opInterest','未平仓量用的哪把尺子？',[r('long','多头合计',0,10,3),r('short','空头绝对值合计',0,10,3),qty(1,4),r('cap','开仓量上限，零关闭',0,15,4)],({long,short,qty,cap})=>{
    const proj=Math.max(long,short+qty)
    return out({'视图累计':long+short,'较大边':Math.max(long,short),'简单除二':(long+short)/2},'新卖 '+qty+' 张的单边投影 '+proj+'，按此项上限判断为「'+testLimit(proj,cap)+'」。未包含其他风控。',[],[],bySize([['多头',long],['空头',short],['新增后空头',short+qty]]))
  })
  add('opLate','撤单先到，可用够补保证金吗？',[r('away','退回后另行占用',0,5000,0,100),r('price','迟到成交每份价格',4,10,4),r('needed','这一张所需保证金',1000,2500,2200,100)],({away,price,needed})=>{
    const cash=5000-away+price*100,taken=Math.min(needed,cash)
    return out({'实际仓位保证金':taken,'不足金额':needed-taken,'最后可用':cash-taken},'卖方零费，另一笔占用不计入本仓保证金。'+(taken===needed?'仓位资金足够，已撤余量仍不重开。':'可用已耗尽，需要继续核对健康度。'),[],[],bySize([['原可用',5000-away],['收权利金',price*100],['转保证金',taken]]))
  })
  function replayFill(missing,ordinal,tries){
    let cash=0,cursor='79.3'
    const seen=new Set(),log=[]
    for(let page=1;page<=tries;page++){
      let failed=false
      for(const [id,due] of [['80.0',400],['80.'+ordinal,600]]){
        const absent=due===600&&(missing==='always'||(page===1&&missing==='first'))
        const why=cursor!=='79.3'?'已过进度':seen.has(id)?'命中凭证':absent?'缺绑定':'入账'
        if(why==='入账'){cash+=due;seen.add(id)}
        log.push([page,id,why,cash])
        if(why==='缺绑定'){failed=true;break}
      }
      if(!failed)cursor='80.'+ordinal
    }
    return {cash,cursor,seen:seen.size,log}
  }
  add('opReplay','第二条绑定何时到达？',[c('missing','第二笔绑定',{first:'第二轮前补齐',always:'一直缺失',none:'首次已有'}),r('tries','原页投递次数',1,3,2),r('ordinal','第二笔页内事件序号',1,6,1)],({missing,ordinal,tries})=>{
    const v=replayFill(missing,ordinal,tries)
    return out({'页末进度':v.cursor,'已见成交':v.seen,'累计入账':v.cash},'两笔分别收 400 和 600，忽略费用。日志号相同，内部序号区分独立成交。仅模拟本页的两条成交。',['轮次','事件','判断','累计'],v.log)
  })
  function health(equity,mm,liq=1,close=1.25){
    const ratio=mm>0?equity/mm:1000
    return {ratio,zone:liq>0&&ratio<=liq?'处置候选':ratio<=close?'只减仓':'健康通过'}
  }
  const opMark=(v=8)=>r('mark','期权标记 · 每份',0,36,v,.5)
  add('opEquity','账本用哪些钱算健康度？',[opMark(),qty(1,3),r('cash','可用现金',0,3000,500,50)],({mark,qty,cash})=>{
    const pnl=(4-mark)*100*qty,e=cash+2200*qty+pnl
    return out({'权益':e,'自由保证金':e-2200*qty,'健康度':round(e/(1398*qty),4)},'按每张初始与实缴 2200、维持 1398、入场 4 演示。新标记只动估值。',[],[],bySize([['可用',cash],['本仓保证金',2200*qty],['浮动项',pnl],['权益',e]]))
  })
  add('opThreshold','踩在哪一条线上？',[r('equity','风险权益',-200,2200,1250,10),r('mm','维持保证金',0,1800,1000,10),c('mode','强平阈值',{open:'开启 · 1',disable:'关闭 · 0'})],({equity,mm,mode})=>{
    const {ratio,zone}=health(equity,mm,mode==='open'?1:0)
    return out({'健康度':mm?round(ratio,5):'1000 占位','健康条件':zone,'只减仓线':mm?1.25*mm:'无'},'这里只看比值，真实处置仍需复核有效仓位、订单和标记。',[],[],bySize([['现有权益',equity],['只减仓线',1.25*mm],['强平线',mode==='open'?mm:0]]))
  })
  add('opRemark','重新估算已有仓位',[opMark(12),r('loss','每张压力',0,4000,2600,.5),c('row','风险表中的本合约',{exists:'有标记',absent:'缺少这一行'})],({mark,loss,row})=>{
    const known=row==='exists',v=known?margins(10000,loss,5):{im:2200,mm:1398},e=2700+(known?100*(4-mark):0),h=health(e,v.mm)
    return out({'重估权益':e,'健康度':round(h.ratio,4),'结果':known?h.zone:'需核查缺价'},known?'风险要求会变，已缴保证金仍是 2200。':'沿用原仓每张要求，浮动项本次没有计入。数值不能代表报价恢复。',['版本','初始','维持','实缴'],[['原来',2200,1398,2200],['现在',v.im,v.mm,2200]])
  })
  add('opAdjust','内部移动还是外部转入？',[r('target','内部调整目标',0,4000,2500,100),r('deposit','先从外部转入',0,1500,0,100),c('action','重试请求',{same:'同一决定同一内容',change:'同一决定改目标'})],({target,deposit,action})=>{
    const total=2700+deposit,ok=target<=total,held=ok?target:2200
    return out({'可用':total-held,'持仓保证金':held,'风险权益':total-400},!ok?'初次就失败，缺口 '+(target-total)+'，没有可供重试的成功记录。':action==='same'?'重复原决定，金额维持不动。':'已用的决定号和新目标冲突，不再次移动。',['时点','可用','持仓保证金','权益'],[['起初',500,2200,2300],['外部划入后',500+deposit,2200,total-400],['内部尝试后',total-held,held,total-400]])
  })
  function sweep(cap,hot,rounds){
    let cursor=0
    const left=[hot,1,0],log=[]
    for(let k=1;k<=rounds;k++){
      let available=cap
      for(let n=0;n<3&&available;n++){
        const take=Math.min(available,left[cursor])
        left[cursor]-=take;available-=take
        log.push([k,31+cursor,take,available])
        cursor=(cursor+1)%3
      }
    }
    return {left,cursor,log}
  }
  add('opSweep','让每张合约轮到检查机会',[r('cap','每轮成功处置上限',0,5,2),r('hot','31 等待处置人数',1,12,3),r('rounds','运行几轮',1,5,2)],({cap,hot,rounds})=>{
    const v=sweep(cap,hot,rounds)
    return out({'31 仍等待':v.left[0],'32 首次检查':v.log.find(row=>row[1]===32)?.[0]||'尚未','下一轮起点':31+v.cursor},'32 有一名，33 无人。假设只要访问就能立刻成功处置。预算为零时不执行。',['轮次','合约','成功处置','本轮剩余'],v.log)
  })
  add('opFirstCancel','有挂单时先处理哪一步？',[r('release','可能归还的冻结',0,550,400),c('step','证据进度',{seen:'已提交撤单',done:'确认撤完',miss:'查询没看到，实际仍在'})],({release,step})=>{
    const end=step==='done',e=900+(end?release:0),h=health(e,1000)
    return out({'当前权益':e,'健康度':round(h.ratio),'下一步':end?h.zone:step==='miss'?'账本拦截':'等待撤单'},'假设没有先成交，维持要求 1000。'+(end?'清空挂单以后还要按新的比值判断。':'开放挂单未终结，不能提前加回资金。'),[],[],bySize([['风险权益',e],['只减仓线',1250],['强平线',1000]]))
  })
  function execution(mark,bps,band,tick){
    const raw=mark*(1+Math.min(bps,band)/10000)
    const steps=Math.max(1,Math.floor(raw/tick+1e-10)),price=round(steps*tick,8)
    const deviation=Math.floor(Math.abs(price-mark)*10000/mark+1e-8)
    return {raw,steps,price,deviation,ok:deviation<=band}
  }
  add('opExecution','生成一个受限的期权回购价',[r('mark','每份标记',.01,15,12.03,.01),r('bps','拟加价 · 基点',0,1000,250,10),r('band','允许价带 · 基点',0,800,500,10),c('tick','价格刻度',{'.01':'0.01','.05':'0.05','.1':'0.1','.5':'0.5'},'.05')],({mark,bps,band,tick})=>{
    const v=execution(mark,bps,band,Number(tick))
    return out({'执行价':v.price,'偏离基点':v.deviation,'价带检查':v.ok?'通过':'拒绝'},'整数偏差向下截取。每张成本 '+round(v.price*100)+'，尚未计入费用和罚金。',['标记','受限加价后','步数','对齐后'],[[mark,round(v.raw,7),v.steps,v.price]])
  })
  function liquidation(cash,pool,cost,fee,penalty){
    const rows=[]
    for(const [label,due] of [['回购',cost],['费用',fee],['罚金',penalty]]){
      const paid=Math.min(cash,due)
      cash=round(cash-paid)
      rows.push([label,due,paid,round(due-paid)])
    }
    pool+=rows[2][2]
    const unpaid=round(rows.reduce((a,b)=>a+b[3],0)),draw=Math.min(unpaid,pool)
    return {rows,cash,pool:round(pool-draw),before:pool,draw,shortfall:round(unpaid-draw)}
  }
  add('opWaterfall','核对关闭、罚金与保险的顺序',[r('cash','释放保证金后资金',800,1100,900),r('pool','原保险池',0,200,80),r('penalty','罚金率 · %',0,5,2,.5),r('fee','费率 · %',0,3,1,.5)],({cash,pool,penalty,fee})=>{
    const x=liquidation(cash,pool,1000,fee*10,penalty*10)
    return out({'实际拨付':x.draw,'保险结余':x.pool,'最后缺口':x.shortfall},'本次收回罚金后、拨付之前，池余额为 '+x.before+'。用户最后剩 '+x.cash+'。',['顺序','应付','实付','未付'],x.rows)
  })
  add('opWindow','暂停、到期、取价分开计时',[r('now','当前分钟',75,120,112),r('lead','提前收紧 · 分钟',0,15,5),r('delay','结算延时 · 分钟',0,8,2),c('first','工作进程观察',{no:'以前已观察',yes:'本轮才切到暂停'})],({now,lead,delay,first})=>{
    const cutoff=90-lead,start=110+delay,phase=now<cutoff?'正常交易':now<90?'只减仓':first==='yes'?'先报告暂停':now<start?'等待取价':'可首次取价'
    return out({'收紧时刻':cutoff,'取价窗口起点':start,'本轮动作':phase},'假定无挂单、无已有结算，当前允许开市。刚切换暂停只在最后交易时刻及以后生效。',['时点','职责'],[[90,'最后交易'],[100,'到期'],[110,'约定结算'],[start,'延后取证']])
  })
  add('opGrace','撤不掉的订单如何收尾？',[r('n','当前残单',0,10,5),r('size','每页单数',1,5,2),r('age','本地已等 · 秒',0,45,30),c('boot','工作进程',{keep:'持续运行',restart:'刚刚重启'})],({n,size,age,boot})=>{
    const waited=boot==='restart'?0:age,k=Math.min(n,size),expire=waited>=30
    return out({'当前动作':!n?'继续检查':expire?'到期收尾':'提交撤销','本页命令':k,'若全部成功仍留':n-(expire?k:0)},'重启后重新计时。正常撤单假设仍在途，到期命令假设全部成功。',['已等秒数','当前残单','按页覆盖所需批数'],[[waited,n,Math.ceil(n/size)]])
  })
  add('opEvidence','已取到的报价都能作证吗？',[r('age','第一家年龄 · 秒',0,12,2),r('third','第三家标的价',108,155,150,.1),r('count','最低要求路数',1,3,2)],({age,third,count})=>{
    const data=[[109.9,age],[110.1,1],[third,1]],v=quorum(data,5,count,50)
    return out({'摘要样本数':3,'符合偏差':v.anchor?v.rest.length:'未进入','结算标的价':v.value?round(v.value):'拒绝'},'最多 5 秒，允许偏离 50 个基点。无合格结果时只展示取回样本数，不会形成正式证据。',['价格','年龄 · 秒','去留'],data.map(([p,t])=>[p,t,t>5?'过期':!v.anchor?'路数不足':v.ok(p)?'参与候选':'排除']))
  })
  function settlePages(size,conflict,tries){
    const people=[7,9,12,18,30],rows=[],done=[]
    for(let t=1;t<=tries;t++){
      const error=t===2&&conflict!=='none'
      const applied=error?[]:people.splice(0,size||people.length)
      done.push(...applied)
      rows.push([t,error?(conflict==='price'?'拒绝改价':'拒绝换版'):applied.join('、')||'已完',people.length?done.at(-1):'清空',people.length])
    }
    return {rows,done,people}
  }
  add('opPages','五位用户，只允许一份定价',[r('size','每次最多处理几人',0,5,2),c('conflict','第二次尝试',{price:'改成 113',epoch:'另起版本',none:'沿用 110 与原版本'}),r('tries','提交总次数',1,7,4)],({size,conflict,tries})=>{
    const v=settlePages(size,conflict,tries)
    return out({'已处理':v.done.length,'未处理':v.people.length,'锁定价格':110},'只在第二次插入所选条件。其余都按首次记录处理。每页为零表示不限人数。',['轮次','处理用户','进度号','余下人数'],v.rows)
  })
  const receipt=(right,s,k,qty,rate,cash,pool,m=100)=>{
    const value=round(intrinsic(s,k,right)*qty*m),fee=round(value*rate)
    const paid=Math.min(cash,value),paidFee=round(Math.min(cash-paid,fee))
    const gap=round(value+fee-paid-paidFee),draw=Math.min(gap,pool)
    return {value,fee,paid,paidFee,draw,shortfall:round(gap-draw),long:round(value-fee),short:round(cash-paid-paidFee),clear:round(paid+draw-value),fees:round(paidFee+fee)}
  }
  add('opPayout','两张到期收据，合计对账',[right(),spot(),qty(1,4),r('rate','结算费率 · %',0,3,1,.5)],({right,s,qty,rate})=>{
    const v=receipt(right,s,100,qty,rate/100,1e5,0)
    return out({'买方净收':v.long,'卖方应付':round(v.value+v.fee),'合计费用':v.fees},'一张 100 份，行权 100。两侧资金足额。初始权利金每份 4，开仓零费。',['账户','最初权利金','结算现金流','合计变化'],[['买方',-400*qty,v.long,round(v.long-400*qty)],['卖方',400*qty,-v.value-v.fee,round(400*qty-v.value-v.fee)],['手续费',0,v.fees,v.fees]])
  })
  add('opDeficit','区分应计费用和实际入账',[r('cash','卖方释放后总现金',700,1200,900),r('pool','保险池余额',0,300,80),r('rate','两侧结算费率 · %',0,3,1,.5)],({cash,pool,rate})=>{
    const v=receipt('call',110,100,1,rate/100,cash,pool)
    return out({'清算净变动':v.clear,'保险拨出':v.draw,'收据缺口':v.shortfall},'买方净收 '+v.long+'。两侧费用账户实际共增加 '+v.fees+'，卖方余 '+v.short+'。',['卖方项目','应计','实收','未付'],[['差额',v.value,v.paid,v.value-v.paid],['结算费',v.fee,v.paidFee,v.fee-v.paidFee]])
  })
  add('opAdmin','哪份价格证据会被采用？',[c('existing','已有结算记录',{yes:'有，价格 110',no:'没有'}),r('price','管理请求价格 · 0 未指定',0,130,113),c('input','标的检查点',{valid:'新鲜，108',missing:'整份缺失',old:'已过期'})],({existing,price,input})=>{
    const locked=existing==='yes',v=locked?110:price||(input==='valid'?108:0)
    return out({'实际依据':locked?'已锁定':price?'指定价':v?'新鲜标的':'不可用','结算价':v||'拒绝','一张看涨毛额':v?100*intrinsic(v,100):'待查'},'演示有策略、合约尚待处理时的选价顺序。不会连接任何管理接口。',['次序','来源','价格'],[[1,'已有记录',locked?110:'空'],[2,'显式请求',price||'空'],[3,'复制检查点',input==='valid'?108:'不可用']])
  })
  add('opDelist','正常摘牌的四道门',[c('stage','当前阶段',{done:'已结算',wait:'仍在结算'}),c('missing','检查事实',{none:'有记录且已清空',record:'缺少结算记录',orders:'仍有挂单',pos:'仍有仓位'}),r('delay','自动延时 · 秒',0,90,30),c('local','进程本地计时',{old:'已经过去 45 秒',restart:'接班缺失起点'})],({stage,missing,delay,local})=>{
    const checks=[stage==='done',missing!=='record',missing!=='orders',missing!=='pos']
    const ready=checks.every(Boolean),age=local==='old'?45:0,fire=stage==='done'&&delay>0&&age>=delay
    return out({'账本条件':ready?'满足':'拒绝','自动动作':!delay?'关闭':fire?'尝试提交':'未到条件','本轮摘牌':fire&&ready?'可完成':'不完成'},'假定没有并发变化。自动步骤与账本事实分开检验，故障输入也可模拟。',['事实','满足'],['已结算','价格已记录','无挂单','无仓位'].map((s,i)=>[s,checks[i]?'是':'否']))
  })
  add('opDesignGrid','按月份和行权价分配独立身份',[c('month','请求月份',{6:'六月',9:'九月'}),c('strike','请求行权价',{50:'50',55:'55'}),c('dest','发往目标',{601:'601',602:'602',901:'901',902:'902'})],({month,strike,dest})=>{
    const id=Number(month)*10+(strike==='50'?1:2)
    const target=Number(month)*100+id%10
    return out({'合约号':id,'应去目标':target,'本次请求':target===Number(dest)?'路由符合':'拒绝错投'},'每张均为 10 份看跌，教学编号仅在此链中使用。',['到期','行权价','合约号','目标号'],[[6,50,61,601],[6,55,62,602],[9,50,91,901],[9,55,92,902]])
  })
  add('opDesignOrder','找出失败属于哪一道门',[r('age','风险年龄 · 毫秒',0,6000,4000),r('epoch','当前版本',40,48,45),c('request','输入',{open:'新卖单',repeat:'原键原参数',change:'原键改价'}),r('stress','最新压力',40,160,65)],({age,epoch,request,stress})=>{
    const m=margins(500,stress,5)
    const why=request==='repeat'?'读回原单':request==='change'?'同键冲突':quoteGate(40,epoch,age,m.im,125)
    return out({'最新每张初始':m.im,'版本差':epoch-40,'本次判断':why},'把主例中的一张卖单单独试算。预期版本 40，初始金额上限 125，假定有有效合约行。重复输入预先已有原单。',['观察量','默认限制'],[['年龄',5000],['落后版本',5],['初始金额',125]])
  })
  const putTrail=['提交两边','成交一张','重放成交','撤掉余量','进入暂停','锁定价格','处理下一人','换机','尝试换价','处理下一人','处理下一人']
  function putStep(s,{op,price}){
    const done=text=>{s.report=text;return s}
    if(op==='提交两边'){
      if(s.phase!=='交易中'||s.placed)return done('入口已关或意图已存在，不重新预留。')
      s.placed=true;s.b-=60;s.s-=220;s.bHeld=60;s.sHeld=220
      return done('卖方挂一张 3 和一张 4，买方以 3 申请两张。预留与成交分步看。')
    }
    if(op==='成交一张'||op==='重放成交'){
      if(s.filled)return done('命中同一笔成交记录，现金与仓位不再变化。')
      if(op==='重放成交'||!s.placed||s.cancelled||s.phase!=='交易中')return done('没有可用的原成交，或当前阶段不接收此动作。')
      s.filled=true;s.bHeld-=30;s.s+=30;s.sHeld-=110;s.margin=110;s.long=1;s.short=1
      return done('按 3 匹配一张，剩余买 3 和卖 4 不交叉。110 由订单冻结转为持仓保证金。')
    }
    if(op==='撤掉余量'){
      if(!s.placed||s.cancelled)return done('没有待撤余量。')
      s.cancelled=true;s.b+=s.bHeld;s.s+=s.sHeld;s.bHeld=0;s.sHeld=0
      return done('两笔撤余都已经确认。已成交数量不回退。')
    }
    if(op==='进入暂停'){
      if(!s.filled)return done('本演练先形成一对仓位，再停盘并处理残单。')
      if(!s.price)s.phase='暂停'
      return done(s.price?'不能倒退到暂停。':'开始收尾。残单未清以前不能结算。')
    }
    if(op==='锁定价格'||op==='尝试换价'){
      if(s.price)return done(price===s.price?'沿用原定价，继续从账本进度读取。':'拒绝。原来的 '+s.price+' 已经固定。')
      if(op==='尝试换价'||s.phase!=='暂停'||!s.cancelled||!s.filled)return done('演练需先完成一张成交、撤余及暂停。')
      s.price=price;s.phase='结算中'
      return done('本练习把单次命令中的锁价和首笔支付拆成两步。标的 '+price+'，每位使用同一价。')
    }
    if(op==='换机'){
      s.worker++
      return done('重新读取原记录，确认已处理 '+s.paid.length+' 位。锁价和账本进度仍保留。')
    }
    if(!s.price)return done('还没有锁定价格。')
    const amount=intrinsic(s.price,50,'put')*10
    if(s.long){
      s.b+=amount;s.clear-=amount;s.long=0;s.paid.push(['买方',s.price,amount])
      return done('处理买方。下一位是卖方，清算暂时垫付 '+amount+'。')
    }
    if(s.short){
      s.s+=s.margin-amount;s.clear+=amount;s.margin=0;s.short=0;s.phase='已结算';s.paid.push(['卖方',s.price,-amount])
      return done('卖方释放 110，支付 '+amount+'。两人和清算账户合计应为 900。')
    }
    return done('没有剩余持仓，重复一次也不再兑付。')
  }
  globalThis.TradingDesks.optiondesk={
    title:'期权沙盘 · 从委托到两份收据',preset:'载入换机演练',
    fields:[['op','下一动作',[...new Set(putTrail)]],['price','结算标的价',10,80,42]],
    hide:c=>['锁定价格','尝试换价'].includes(c.op)?[]:['price'],
    parse:c=>({op:c.op,price:c.price}),describe:c=>c.op+(['锁定价格','尝试换价'].includes(c.op)?' '+c.price:''),
    example:putTrail.map(op=>({op,price:op==='尝试换价'?40:42})),
    start:()=>({phase:'交易中',worker:1,b:400,s:500,bHeld:0,sHeld:0,long:0,short:0,margin:0,placed:false,filled:false,cancelled:false,price:0,clear:0,paid:[],report:'零费，六月 50 看跌。一张 10 份，载入演练或自行选择动作。'}),
    apply:putStep,
    view:s=>({metrics:{'阶段':s.phase,'锁价':s.price||'未锁','清算':s.clear,'合计':s.b+s.s+s.bHeld+s.sHeld+s.margin+s.clear},tables:[
      ['第 '+s.worker+' 台 · 核对两本账',['用户','可用','订单冻结','持仓保证金','净张数'],[['买方',s.b,s.bHeld,0,s.long],['卖方',s.s,s.sHeld,s.margin,-s.short]]],
      ['结算记录',['用户','标的价','差额收付'],s.paid]
    ]})
  }
  add('opDesignRetry','核实换机后还剩哪笔支付',[r('price','首次标的价',10,70,42),r('late','后到标的价',10,70,40),c('stage','中断点',{before:'首位处理前',after:'已付买方',end:'已付两人'},'after')],({price,late,stage})=>{
    const value=intrinsic(price,50,'put')*10
    return out({'重启后待办':stage==='before'?2:stage==='after'?1:0,'买方终值':370+value,'卖方终值':530-value},'假定先前已锁价。'+(price===late?'两份价格相同。':'拒绝修改成 '+late+'，后续按 '+price+' 处理。'),['账户','中断点资金含冻结','恢复完毕'],[['买方',stage==='before'?370:370+value,370+value],['卖方',stage==='end'?530-value:530,530-value],['清算',stage==='after'?-value:0,0]])
  })
  add('opRestore','快照能否接住这条期权链？',[c('file','磁盘文件',{v5:'当前版本五',v4:'版本四',v3:'版本三',v2:'版本二',newer:'版本六',wrong:'交割文件',bad:'正文损坏'}),r('index','快照最后日志号',96,102,100),r('start','仍可取得的日志首条',98,104,101),c('state','旧仓位行',{closed:'零张、无抵押',dust:'零张、仍押一元',live:'空头一张'})],({file,index,start,state})=>{
    const fail={newer:'版本不支持',wrong:'产品不符',bad:'校验失败'}[file]
    const old={v4:'复制的成交历史',v3:'客户订单名及成交历史',v2:'罚金、客户订单名及成交历史'}[file]
    const gap=start>index+1
    return out({'文件':fail||'可解码','接续到 107':fail?'先换文件':gap?'缺少日志':(107-index)+' 条','旧仓位行':fail?'不加载':state==='dust'?'保留并查错':state==='live'?'保留仓位':'清理空行'},fail?'不要用无法验证的状态继续。':(old?'本版缺少'+old+'，默认值不能还原历史。':'当前格式含成交历史，仍有保留上限。')+' 教学假定目标日志为 107，正确单元、同一条连续历史。', ['检查项','条件'],[['需从',index+1],['现有首条',start],['所缺条数',Math.max(0,start-index-1)]])
  })
  globalThis.OptionMath={intrinsic,cdf,bs,solve,stress,quorum,jumps,reference,checkpoint,ready,margins,quoteGate,nterm,maxLots,positionChange,optionFill,replayFill,health,sweep,execution,liquidation,receipt,settlePages}
})()
