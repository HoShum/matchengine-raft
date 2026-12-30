// Small independent reference machines for learners. No network or real assets.
// Each transition is replayed from the initial state so reversing a step cannot orphan a side effect.
;(() => {
  'use strict'
  const desks={}
  const bookStart=()=>({orders:[],fills:[],seq:0,report:'空簿。先放进一张卖单，或载入示例。'})
  const sorted=(orders,side)=>orders.filter(o=>o.side===side).sort((a,b)=>(a.p-b.p)*(side==='买'?-1:1)||a.id-b.id)
  const defaultBook=[
    {op:'卖',name:'甲',q:2,p:102},{op:'卖',name:'乙',q:3,p:102},
    {op:'改',id:1,p:102,q:4},{op:'买',name:'丙',p:102,q:4},
    {op:'撤',id:3},{op:'买',name:'丁',p:102,q:1,ioc:true}
  ]
  function bookApply(s,c) {
    const seq=++s.seq
    const result=t=>{s.report=t;return s}
    if(c.op==='撤'||c.op==='改'){
      const old=s.orders.find(o=>o.id===c.id)
      if(!old)return result('拒绝。未找到 '+c.id+' 号，原簿不动。')
      if(c.op==='撤'){
        s.orders=s.orders.filter(o=>o!==old)
        return result('撤掉 '+old.name+' 的 '+old.q+' 枚，已成交的部分保持不变。')
      }
      const best=sorted(s.orders,old.side==='买'?'卖':'买')[0]
      if(best && (old.side==='买'?best.p<=c.p:best.p>=c.p))return result('拒绝。新价格会与对手交叉。')
      const requeue=old.p!==c.p||old.q<c.q
      if(requeue)old.id=seq
      old.p=c.p
      old.q=c.q
      return result(old.name+(requeue?' 重新排队，新序号 ':' 保留顺序号 ')+old.id+'。')
    }
    const buy=c.op==='买',list=sorted(s.orders,buy?'卖':'买')
    let left=c.q,total=0
    const fills=[]
    for(const m of list){
      if(!left||(buy?m.p>c.p:m.p<c.p))break
      const q=Math.min(m.q,left)
      s.fills.push([seq,c.name,m.name,m.p,q,m.p*q])
      fills.push(m.name+' '+q+' × '+m.p)
      m.q-=q;left-=q;total+=m.p*q
    }
    s.orders=s.orders.filter(o=>o.q)
    if(left&&!c.ioc)s.orders.push({id:seq,side:c.op,name:c.name,p:c.p,q:left})
    return result((fills.length?'成交 '+fills.join('，')+'，合计 '+total+'。':'没有成交。')+(left?(c.ioc?'余量取消 ':'新挂 '+seq+' 号，数量 ')+left+'。':''))
  }
  desks.bookdesk={
    title:'订单簿实验台',preset:'载入六步',example:defaultBook,start:bookStart,apply:bookApply,
    fields:[['op','操作',['卖','买','改','撤']],['name','下单人',['甲','乙','丙','丁','戊','己']],['p','限价',1,999,102],['q','委托或新余量',1,100,2],['id','原序号',1,200,1],['ioc','余量',['等待','立即撤销']]],
    hide:({op})=>op==='撤'?['name','p','q','ioc']:op==='改'?['name','ioc']:['id'],
    parse:c=>({...c,ioc:c.ioc==='立即撤销'}),
    describe:c=>c.op==='撤'?'撤 '+c.id+' 号':c.op==='改'?'改 '+c.id+' 号为 '+c.q+' × '+c.p:c.name+' '+c.op+' '+c.q+' × '+c.p+(c.ioc?' IOC':''),
    view:s=>{
      const asks=sorted(s.orders,'卖'),bids=sorted(s.orders,'买')
      return {metrics:{'买一':bids[0]?.p??'—','卖一':asks[0]?.p??'—','成交笔数':s.fills.length},tables:[
        ['有效订单 · 每侧最优在前',['方向','顺序号','用户','价格','余量'],[...bids,...asks].map(o=>[o.side,o.id,o.name,o.p,o.q])],
        ['最近六笔成交',['操作','主动','被动','成交价','数量','金额'],s.fills.slice(-6)]
      ]}
    }
  }
  // Two wallets, a bid for 3 × 102, and two pre-funded asks. Hints follow failed transitions too.
  const spotStart=()=>({status:'未下单',cash:500,held:0,x:0,sellerX:3,sellerHeld:0,received:0,cursor:0,pending:false,report:'小林有 500 USDT，小周有 3 X。先下单，双方会一起预留。'})
  function spotApply(s,{op}) {
    const done=t=>{s.report=t;return s}
    if(op==='下单'){
      if(s.status!=='未下单')return done('同键重送，找回原订单，不再扣款。')
      Object.assign(s,{status:'待投递',cash:194,held:306,sellerX:0,sellerHeld:3})
      return done('小林冻结 306，小周两张卖单共冻结 3 X。此处合并展示三张独立意图。')
    }
    if(op==='绑定'){
      if(s.status!=='待投递')return done('只有待投递意图需要这次绑定。')
      s.status='已绑定';return done('简化为双方同时绑定。没有成交，资金不变。')
    }
    if(op==='重放上一条')return done(s.cursor?'游标已经覆盖事件 '+s.cursor+'，跳过，账户没有再次变化。':'目前没有已消费事件。')
    if(!['已绑定','部分成交'].includes(s.status))return done(s.cursor?'订单已经终结，不能再成交或退第二次。':'先下单并完成绑定。缺少映射不能消费这笔成交。')
    if(op==='申请撤单'){
      s.pending=true;return done('此处只登记取消意愿。没有收到成功事件之前仍可能成交。')
    }
    if(op==='取消确认'&&!s.pending)return done('这个练习要求先提出撤单。')
    if(op==='第二笔成交'&&s.x!==2)return done('本实验只有一个顺序来源，先取得第一笔。真实系统由有序读取保证完整性。')
    if(op==='第一笔成交'&&s.x===2)return done('这条已被游标覆盖，不重复入账。')
    if(op==='异常记录')return done('金额 199 与 2 × 99 不符。停在原游标，先核对该记录。')
    s.cursor++
    if(op!=='取消确认'){
      const q=s.x===0?2:1,cost=q===2?198:102
      s.held-=cost;s.received+=cost;s.x+=q;s.sellerHeld-=q
      if(s.x<3){
        s.status='部分成交'
        return done('已付 198，2 X 已交付。还冻结 108，其中 6 来自价格改善。'+(s.pending?'撤单仍在途中。':''))
      }
    }
    const refund=s.held
    s.status=s.x===3?'全部成交':'已取消'
    s.pending=false;s.cash+=refund;s.held=0
    return done(s.status+'。买家退回 '+refund+' USDT。'+(s.sellerHeld?'卖家余单仍挂在簿上，X 继续冻结。':'双方余量都已清零。'))
  }
  desks.spotdesk={
    title:'现货双账户实验台',preset:'载入丢回复案例',start:spotStart,apply:spotApply,
    example:['下单','下单','绑定','申请撤单','第一笔成交','重放上一条','取消确认'].map(op=>({op})),
    fields:[['op','操作或收到的事件',['下单','绑定','第一笔成交','第二笔成交','申请撤单','取消确认','重放上一条','异常记录']]],
    hide:()=>[],parse:c=>c,describe:c=>c.op,
    view:s=>({metrics:{'小林的订单':s.status+(s.pending?' · 待撤':''),'已处理事件':s.cursor,'买入 X':s.x},tables:[
      ['钱包与逐币核对',['用户','可用 USDT','冻结 USDT','可用 X','冻结 X'],[['小林',s.cash,s.held,s.x,0],['小周',s.received,0,s.sellerX,s.sellerHeld]]],
      ['资产总量不变量',['币种','初始','当前','差额'],[['USDT',500,s.cash+s.held+s.received,s.cash+s.held+s.received-500],['X',3,s.x+s.sellerHeld+s.sellerX,s.x+s.sellerHeld+s.sellerX-3]]]
    ]})
  }
  // A single-account teaching projection. Ordinary round trips, no funding or collateral transfers.
  const fmt=(v,n=6)=>+v.toFixed(n)
  const perpStart=()=>({cash:500,q:0,entry:0,mark:100,margin:0,realized:0,fees:0,rows:[],report:'从 500 USDT、空仓开始。价格观察只改变估值。每次买卖表示一笔独立的全部成交。'})
  function perpApply(s,c){
    const done=t=>{s.report=t;return s}
    if(c.op==='标记'){
      s.mark=c.p
      return done('标记变为 '+c.p+'，不直接修改可用和抵押。实验不会自动强平。')
    }
    const delta=c.op==='买'?c.q:-c.q,only=c.only==='只减仓',lev=Number(c.lev),fee=c.p*c.q*c.bp/10000
    const old=Math.abs(s.q),end=s.q+delta,close=s.q*delta<0?Math.min(old,c.q):0,open=c.q-close
    if(only&&open)return done('拒绝。只减仓必须与已有净仓方向相反且不能翻向。')
    const reserve=(only?0:c.p*c.q/lev)+fee
    if(reserve>s.cash+1e-9)return done('拒绝。下单时按整笔需要 '+fmt(reserve)+'，可用只有 '+fmt(s.cash)+'。可以先用只减仓处理相反部分。')
    const realized=close*(c.p-s.entry)*Math.sign(s.q)
    const release=close===old?s.margin:s.margin*close/old
    const im=c.p*open/lev,after=s.cash+release+realized-fee-im
    if(after< -1e-9)return done('超出教学模型的正常偿付范围。请转到强平与损失处理模块核对该情况。')
    if(!end)s.entry=0
    else if(open&&old===close)s.entry=c.p
    else if(open)s.entry=(s.entry*old+open*c.p)/Math.abs(end)
    s.q=end;s.margin=s.margin-release+im;s.realized+=realized;s.fees+=fee;s.cash=Math.max(0,after)
    s.rows.push([c.op+' '+c.q+' × '+c.p,close,open,fmt(realized),fmt(fee),end])
    return done('成交。预留 '+fmt(reserve)+'，退旧仓抵押 '+fmt(release)+'，价差实现 '+fmt(realized)+'，新分配 '+fmt(im)+'，收费 '+fmt(fee)+'。标记价仍为 '+s.mark+'。')
  }
  desks.perpdesk={
    title:'逐仓演算台',preset:'载入完整往返',start:perpStart,apply:perpApply,
    example:[
      {op:'买',q:2,p:99,lev:5},{op:'买',q:1,p:102,lev:5},{op:'标记',p:110},
      {op:'卖',q:1,p:110,lev:5,only:'只减仓'},{op:'卖',q:4,p:105,lev:10},
      {op:'标记',p:100},{op:'买',q:2,p:100,lev:10,only:'只减仓'}
    ].map(c=>({bp:0,only:'普通',...c})),
    fields:[['op','业务',['买','卖','标记']],['p','价格',1,500,100],['q','数量 X',1,30,1],['lev','本笔杠杆',['5','10','4','2','1']],['only','限制',['普通','只减仓']],['bp','费用基点',0,30,0]],
    hide:c=>c.op==='标记'?['q','lev','only','bp']:c.only==='只减仓'?['lev']:[],
    parse:c=>({...c,lev:+c.lev}),describe:c=>c.op==='标记'?'标记 '+c.p:c.op+' '+c.q+' × '+c.p+(c.only==='只减仓'?' 只减':' '+c.lev+' 倍')+(c.bp?' 费 '+c.bp+' bp':''),
    view:s=>{
      const u=s.q*(s.mark-s.entry)
      return {metrics:{'净仓 X':s.q,'平均入场':s.q?fmt(s.entry):'—','钱包可用':fmt(s.cash)},tables:[
        ['以标记 '+s.mark+' 估值',['仓位抵押','浮盈亏','逐仓权益','累计实现','已付费'],[[fmt(s.margin),fmt(u),fmt(s.margin+u),fmt(s.realized),fmt(s.fees)]]],
        ['钱包核对',['可用 + 抵押','500 + 已实现 − 费','两者之差'],[[fmt(s.cash+s.margin),fmt(500+s.realized-s.fees),fmt(s.cash+s.margin-500-s.realized+s.fees)]]],
        ['最近六次成交',['成交','平旧','新开','实现','费','净仓'],s.rows.slice(-6)]
      ]}
    }
  }
  // One isolated long at entry 100. Use a fractional release with 8-place display precision.
  const riskRound=n=>+n.toFixed(8)
  const riskStart=()=>({qty:10,m:40,mark:100,pool:50,pending:0,fund:0,real:0,actual:0,short:0,log:[],report:'多仓 10，入场 100，逐仓抵押 40，池有 50。先更新标记，再考虑发送决定。'})
  function riskApply(s,c) {
    const done=msg=>{s.report=msg;return s}
    if(c.op==='更新标记'){s.mark=c.p;return done('仅重估。只用本例的单档维持率 1%。')}
    if(c.op==='结资金费'){
      if(c.pay>s.m)return done('超出本例范围。只允许从现有抵押中足额支付。')
      s.m=riskRound(s.m-c.pay);s.fund+=c.pay
      return done('先从原仓扣除 '+c.pay+'，尚未发生平仓。')
    }
    if(c.op==='提交决定'){
      if(!s.qty||s.pending)return done('没有仓位或已有活动单，未创建新订单。')
      if(s.m+s.qty*(s.mark-100)>s.mark*s.qty/100)return done('权益大于维持要求，当前不需强平。')
      if(c.q>s.qty)return done('超过现有仓位。')
      s.pending=c.q;s.floor=Math.floor(95*s.mark/100)
      return done('已提交只减仓卖单 '+c.q+'，最低 '+s.floor+'。可在下一次成交前结资金费。')
    }
    if(!s.pending)return done('没有正在等待的强平订单。')
    if(c.op==='撤余量'){
      s.pending=0;return done('释放未成责任。已有成交保留，重新评估剩余仓位。')
    }
    if(c.q>s.pending||c.p<s.floor)return done('数量超过待平份额，或卖价低于已登记的最低价。')
    const release=s.qty===c.q?s.m:riskRound(s.m*c.q/s.qty),actual=c.q*(c.p-100),delta=riskRound(actual+release)
    s.m=riskRound(s.m-release);s.qty-=c.q;s.pending-=c.q;s.real=riskRound(s.real-release);s.actual+=actual
    const cover=delta<0?Math.min(s.pool,-delta):-delta
    s.pool=riskRound(s.pool-cover);s.short=riskRound(s.short-delta-cover)
    s.log.push([c.q,c.p,actual,-release,delta,s.pool,s.short])
    return done('成交 '+c.q+'，释放 '+release+'，用户结算 '+(-release)+'。'+(s.short?'仍有需交下一层处理的历史缺口。':'保险池足额承接差额。'))
  }
  desks.riskdesk={
    title:'强平清算实验台',preset:'重放七步',start:riskStart,apply:riskApply,
    example:[{op:'更新标记',p:89},{op:'提交决定',q:10},{op:'结资金费',pay:20},{op:'收到成交',q:4,p:89},{op:'撤余量'},{op:'提交决定',q:6},{op:'收到成交',q:6,p:99}],
    fields:[['op','动作',['更新标记','提交决定','结资金费','收到成交','撤余量']],['p','价格',60,120,89],['q','数量',1,10,10],['pay','应付资金费',1,40,20]],
    hide:({op})=>({'更新标记':['q','pay'],'提交决定':['p','pay'],'结资金费':['p','q'],'收到成交':['pay'],'撤余量':['p','q','pay']})[op],
    parse:c=>c,describe:c=>c.op+({'更新标记':' '+c.p,'提交决定':' '+c.q,'结资金费':' '+c.pay,'收到成交':' '+c.q+' × '+c.p,'撤余量':''})[c.op],
    view:s=>({metrics:{'多仓余量':s.qty,'逐仓抵押':s.m,'待平':s.pending,'保险余额':s.pool,'转交缺口':s.short,'标记价':s.mark},tables:[
      ['风险复核',['权益','维持要求','门槛','累计付资金费','用户强平实现'],[[riskRound(s.m+s.qty*(s.mark-100)),s.mark*s.qty/100,!s.qty?'已平':s.m+s.qty*(s.mark-100)<=s.mark*s.qty/100?'已触线':'未触线',s.fund,s.real]]],
      ['实际成交',['枚数','价格','实际损益','用户损益','差额','池余额','累计转交'],s.log]
    ]})
  }
  // A fixed incident. The engine can already have produced two fills while the bind response is missing.
  const incidentStart=()=>({accepted:false,key:false,engine:false,bound:false,guard:false,wait:false,expired:false,settled:false,closed:false,reconciled:false,report:'从空白订单开始，或载入故障过程。可用 500 USDT。'})
  const incidentSteps=['受理订单','投递并丢回复','消费成交页','工作者重启','消费成交页','再次消费超宽限','按原键查证','记录绑定','消费成交页','消费成交页','确认撤余','核对账簿','解除保护']
  function incidentApply(s,{op}){
    const done=note=>{s.report=note;return s}
    if(op==='受理订单'){
      if(s.accepted)return done('原请求键命中，不再冻结。')
      s.accepted=true;return done('冻结 204，持久化待办。')
    }
    if(!s.accepted)return done('尚无业务单，不允许跳过受理。')
    if(op==='投递并丢回复'){
      if(s.engine)return done(s.expired?'旧请求超窗，阻止盲目投递。':'原提交键仍受保护，未产生第二笔委托。')
      s.engine=true;return done('引擎已产出两笔成交与 1 枚挂量。投递员没有收到序号。')
    }
    if(op==='工作者重启'){
      s.key=false;s.wait=false
      return done('丢掉本地查询和首次失败计时。引擎、订单、绑定、资金与保护状态仍然存在。')
    }
    if(!s.engine)return done('引擎尚未接受这张单。')
    if(op==='提交键过期'){
      s.expired=true;s.key=false;return done('引擎去重窗口退出。成交证据并未因此消失。')
    }
    if(op==='按原键查证'){
      if(s.expired&&!s.bound){s.guard=true;return done('在此假设已进入老待办分支。查不到旧回执，转人工调查，保留占用。')}
      s.key=true;return done(s.bound?'核对已有绑定即可。':'提交记录指向序号 90，可以用它绑定。')
    }
    if(op==='用归档补证'){
      s.key=true;return done('练习假设经独立审核，从连续归档恢复了原订单与序号 90 的唯一对应。这是额外设计的人工证据。')
    }
    if(op==='记录绑定'){
      if(!s.key&&!s.bound)return done('还没有可核对的序号来源。')
      s.bound=true;return done('绑定序号 90，终结这次提交待办。尚未消费的成交仍要入账。')
    }
    if(op==='消费成交页'||op==='再次消费超宽限'){
      if(!s.bound){
        if(op==='再次消费超宽限'&&s.wait){s.guard=true;return done('同一故障持续超过宽限，设置目标保护。游标不前进。')}
        s.wait=true;return done('缺少绑定。记下本次首次失败，停在原页。')
      }
      if(s.settled)return done('游标和已见记录表明这页已生效，零次额外扣款。')
      s.settled=true;s.wait=false;return done('结算 96 和 51。小林收到 3 Y，还剩 57 USDT 受订单占用。保护开关没有自动改变。')
    }
    if(op==='确认撤余'){
      if(!s.settled)return done('本练习按顺序给出终态，先补齐成交证据。')
      s.closed=true;return done('按终态清零订单明细。已退过的部分不会再退。')
    }
    if(op==='核对账簿'){
      if(!s.closed)return done('主例还缺撤余凭据，不能宣称这笔完整闭环已通过。')
      s.reconciled=true;return done('检查买方 353、卖方 96 和 51，买方收到 3 Y，活动预留为零，游标覆盖终态。')
    }
    if(!s.reconciled)return done('尚未完成练习设定的对账，维持原状态。')
    s.guard=false;return done('假设已有授权且完成该目标全量复核，单独解除保护。')
  }
  desks.incidentdesk={
    title:'值班演练 · 回复丢在两次提交之间',preset:'载入故障过程',start:incidentStart,apply:incidentApply,
    example:incidentSteps.map(op=>({op})),fields:[['op','下一动作',[...new Set([...incidentSteps,'提交键过期','用归档补证'])]]],hide:()=>[],parse:c=>c,describe:c=>c.op,
    view:s=>({metrics:{'可用':s.closed?353:s.accepted?296:500,'冻结':s.closed?0:s.settled?57:s.accepted?204:0,'收到 Y':s.settled?3:0,'新增风险':s.guard?'已限制':'允许'},tables:[
      ['各系统证据',['提交待办','引擎执行','已绑序号','消费进度','复核'],[[s.bound?'已结束':s.accepted?'未完':'无',s.engine?'两笔成交':'无',s.bound?'90':'无',s.closed?'撤余后':s.settled?'两笔后':'旧页',s.reconciled?'已核':'未完成']]],
      ['原键证据',['请求记录','本地已取证','本轮曾等绑定'],[[s.expired?'超窗':s.engine?'可查':'无',s.key?'是':'否',s.wait?'是':'否']]]
    ]})
  }
  globalThis.TradingDesks=desks
})()
