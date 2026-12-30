// Self-contained teaching models. All inputs are small bounded examples, not a live exchange client.
;(() => {
  'use strict'
  const models={}
  const range=(name,label,min,max,value,step=1)=>({name,label,min,max,value,step})
  const choice=(name,label,options,value=Object.keys(options)[0])=>({name,label,options,value})
  const round=(v,d=6)=> Number.isFinite(v)?+v.toFixed(d):'—'
  const price=(value=100)=>range('price','参考价 · USDT/X',70,130,value)
  const lev=()=>range('lev','杠杆 · 倍',1,10,5)
  const add=(id,title,fields,run)=>{if(Object.hasOwn(models,id))throw Error('实验名称重复 '+id);models[id]={title,fields,run}}
  // A result carries the visible ledger, optional visual bars and a reason, not just a score.
  function result(metrics,note,columns=[],rows=[],bars=[]){return {metrics,note,columns,rows,bars}}
  const askList=[[99,2],[102,1],[103,4]]
  function match(qty,limit,tif='GTC',book=askList){
    const reachable=book.filter(([p])=>p<=limit).reduce((v,[,q])=>v+q,0)
    const reject=tif==='FOK'&&reachable<qty || tif==='POST'&&reachable>0
    let left=qty,total=0
    const rows=[]
    for(const [p,q] of book){
      const fill=reject||p>limit?0:Math.min(q,left)
      left-=fill
      total+=p*fill
      rows.push([p,q,fill,p*fill,q-fill])
    }
    return {rejected:reject,left,qty:qty-left,total,rows,rest:reject||tif==='IOC'?0:left,cancel:!reject&&tif==='IOC'?left:0}
  }
  const size=(v=3,max=7)=>range('qty','希望买入 · X',1,max,v)
  const limit=(v=102)=>range('limit','限价 · USDT/X',98,104,v)
  const timeInForce=()=>choice('tif','成交规则',{GTC:'余量挂单 GTC',IOC:'余量撤销 IOC',FOK:'只要全成 FOK',POST:'只挂单 Post-only'})
  const bookCols=['卖价','原有 X','成交 X','本笔金额','卖方剩余']
  function take({qty,limit,tif}){
    const m=match(qty,limit,tif)
    const msg=m.rejected?(tif==='POST'?'只挂单会立即成交，整单拒绝。':'限价内不够整笔，预检拒绝，卖单保持原样。'):
      m.rest?'剩 '+m.rest+' X 在买侧 '+limit+' 等待。':m.cancel?'还有 '+m.cancel+' X 没成交，立即撤销余量。':'需求全部满足。'
    return result({'已买 X':m.qty,'成交额 USDT':m.total,'均价':round(m.total/m.qty,4)},msg+' 三档卖单合计仍有 '+(7-m.qty)+' X。每次改参数都从原始挂单开始。',bookCols,m.rows,
      m.rows.map(r=>[r[0]+' 卖余',r[4],4]))
  }
  add('sweep','从最便宜的一档开始买',[size(),limit(),timeInForce()],take)
  add('budget','预算能折成几枚？',[range('money','计价预算 · USDT',50,400,300),limit(),choice('step','每手数量 · X',{'1':'1','0.1':'0.1','0.01':'0.01'})],({money,limit,step})=>{
    const scale=Math.round(1/step)
    const units=Math.floor(money*scale/limit), n=units/scale
    return result({'理论 X':round(money/limit),'提交 X':n,'未占用预算':round(money-n*limit)},units?'先按限价 '+limit+' 折出 '+units+' 手，每手 '+step+' X。成交改善的金额另算。':'不够一手，应拒绝，不能自动增加预算。',[],[],[['折算占用',round(n*limit),money],['预算余量',round(money-n*limit),money]])
  })
  add('compare','同样的 3 个单位，改变杠杆',[price(90),lev()],({price,lev})=>{
    const pnl=3*(price-100),im=300/lev
    return result({'现货估值':price*3,'多仓浮盈亏':pnl,'逐仓权益':round(im+pnl)},'初始保证金 '+round(im)+'，持仓为 +3。浮盈亏只取决于价差和数量。这里只做静态压力试算，实际可能已提前强平。',[],[],[['初始保证金',round(im),300],['浮盈亏',pnl,300],['逐仓权益',round(im+pnl),300]])
  })
  add('pipeline','在两个持久记录之间暂停',[range('step','已走到第几步',1,5,3),choice('mode','消费与绑定顺序',{retry:'投递员重试',early:'先消费成交'})],({step,mode})=>{
    const early=mode==='early'
    const rows=[
      ['接收','无','无','等待受理'],
      ['账本受理','冻结 306','无','202 可返回'],
      ['引擎执行','尚无绑定','序号 17','已产生两笔成交'],
      early?['消费先到','缺序号归属','仍是 17','游标等待']:['同键重试','绑定 17','复用 17','未新增成交'],
      ['绑定后消费','200 USDT + 3 X','仍是 17','已结算']
    ].slice(0,step)
    return result({'步骤':step,'成交笔数':step>=3?2:0,'已入账 X':step===5?3:0},step===4&&early?'钱先别动。稍后补齐绑定时，重新读同一页即可。':'同键重试假设原提交仍在保留范围内。202 后也要查询原意图。',['动作','账本','引擎','观察'],rows)
  })
  add('events','给三张小票选去重键',[choice('by','按什么去重？',{order:'订单号',log:'日志号',event:'完整事件键'}),range('n','投递张数',1,3,3)],({by,n})=>{
    let total=0
    const seen=new Set()
    const rows=[[17,58,0,2],[17,58,1,1],[17,58,1,1]].slice(0,n).map(([order,log,ord,qty])=>{
      const key=by==='order'?order:by==='log'?log:'A/'+log+'/'+ord
      const fresh=!seen.has(key)
      seen.add(key)
      if(fresh)total+=qty
      return [key,qty,fresh?'入账':'略过',total]
    })
    return result({'收到记录':n,'入账 X':total,'应入账 X':n===1?2:3},n===1?'再增加一张小票。':total===3?'同一订单的两次成交都保留，重发不会增加余额。':'第二笔合法成交被误去重，少记 1 X。',['选择的键','数量','处理','累计'],rows)
  })
  add('hold','看清一笔钱的三个去向',[size(5,7),choice('ending','未成交部分',{rest:'继续挂单',cancel:'撤掉余量'})],({qty,ending})=>{
    const m=match(qty,102), cash=800,reserved=102*qty
    const held=ending==='rest'&&m.left?reserved-m.total:0
    const available=cash-held-m.total
    return result({'可用 USDT':available,'冻结 USDT':held,'已付 USDT':m.total},'本实验初始有 800 USDT，足够试到 7 枚。'+(held?'冻结还含 '+(held-m.left*102)+' 的价格改善，等终态释放。':'订单已结束，多留的部分退回可用。')+' 可用 + 冻结 + 已付 = '+(available+held+m.total)+'。',['动作','可用','冻结','已付'],[['开始',cash,0,0],['预留',cash-reserved,reserved,0],['处理后',available,held,m.total]],[['可用',available,cash],['冻结',held,cash],['已付',m.total,cash]])
  })
  // E1 · the book and price/quantity grids
  add('spread','撤单能改变买卖价差吗？',[range('n','依次撤走几档卖单',0,3,0)],({n})=>{
    const book=askList.slice(n),ask=book[0]?.[0]
    return result({'价差':ask?ask-98:'—','中间价':ask?(98+ask)/2:'—','最新成交价':101},'这里仅撤单，不发生新成交。'+(ask?'卖一是 '+ask+'。':'卖盘空了，价差和中间价都失去定义。'),['方向','价格','可见数量'],[...book.slice().reverse().map(([p,q])=>['卖',p,q]),['买',98,3]])
  })
  add('priority','重排三张同侧委托',[range('p','丙的报价',99,104,99),choice('side','排哪一侧？',{ask:'卖方',bid:'买方'}),range('n','对手吃掉 · X',0,4,2)],({p,side,n})=>{
    const q=[['甲',102,11,2],['乙',102,12,1],['丙',p,13,1]].sort((a,b)=>(side==='ask'?1:-1)*(a[1]-b[1])||a[2]-b[2])
    let left=n
    const rows=q.map(([name,price,seq,v])=>{
      const fill=Math.min(left,v)
      left-=fill
      return [name,price,seq,fill,v-fill]
    })
    return result({'原始顺序':q.map(x=>x[0]).join(' → '),'下一位':rows.find(r=>r[4])?.[0]||'空簿'},'假设对手为不设限价的市价单。只在同价时比较序号，未吃完的订单原地缩量。',['次序','报价','序号','成交','剩余'],rows)
  })
  add('grid','用整数余数验单',[range('p','价格 · 百分之一 USDT',9900,10000,9925,5),range('q','数量 · 百分之一 X',10,40,23),choice('tick','最小价格间隔',{'50':'0.50','25':'0.25','10':'0.10','5':'0.05'},'50')],({p,q,tick})=>
    result({'报价':p/100,'下单量':q/100,'网格':p%tick||q%10?'拒绝':'通过'},'数量步长固定为 0.10。价格余 '+p%tick+' 个百分位，数量余 '+q%10+' 个百分位。两项必须都为零。'))
  add('quote','市场金额单的两种方向',[range('m','目标金额 · USDT',150,150.01,150.005,0.001),range('v','对手可供 · X',1,2,2,0.1)],({m,v})=>{
    const milli=Math.round(m*1000),available=Math.round(v*10000)
    const rows=[Math.floor(milli/10),Math.ceil(milli/10)].map((qty,i)=>{
      const units=Math.min(qty,available)
      return [i?'卖':'买',units/10000,units/100,(milli-10*units)/1000]
    })
    return result({'一手金额':0.01,'手数差':round((rows[1][1]-rows[0][1])*10000)},'固定单价 100。目标减实际为正代表尚有预算或收入不足，为负表示卖出毛收入超过目标。',['方向','成交 X','成交金额','目标减实际'],rows)
  })
  add('shape','挑出互相冲突的订单字段',[choice('type','请求形态',{limit:'限价',market:'市价',stop:'停止限价',ice:'冰山限价'}),choice('rule','附加条件',{gtc:'默认',post:'只挂单',ioc:'立即成交或撤销'}),choice('product','检查范围',{engine:'直接检查引擎',perp:'永续普通意图'})],({type,rule,product})=>{
    const bad=rule==='post'&&type!=='limit'||type==='stop'&&rule==='ioc'
    const gate=product==='perp'&&['ice','stop'].includes(type)
    return result({'本例形态':gate?'产品不支持':bad?'引擎拒绝':'满足形态'},gate?'这条永续意图不接受冰山或引擎停止单。':bad?'只挂单要求普通限价，停止单也不能搭配立即执行。':'还要检查市场、精度、费用和执行时盘口。此实验只演示选中的互斥项。')
  })
  // E2 · execution and fees
  add('slip','假设撮合前最低一档被撤走',[size(5,9),choice('gone','看到 99 之后',{no:'原盘口',yes:'99 的两枚已撤'})],({qty,gone})=>{
    const m=match(qty,Infinity,'IOC',gone==='yes'?askList.slice(1):askList)
    const delta=m.total-99*m.qty
    return result({'实际成交 X':m.qty,'均价':round(m.total/m.qty,4),'多付 USDT':delta},'以最初看到的 99 作为参照，按实际成交数量算偏差 '+round(100*delta/(99*m.qty),2)+'%。撤销余量 '+m.cancel+' X。',bookCols,m.rows)
  })
  add('stp','把自己的卖单放在队伍中间',[choice('stp','保护模式',{rest:'撤挂单方',take:'撤主动方',both:'两边都撤'}),choice('tif','主动买单',{regular:'普通限价',fok:'全成 FOK'})],({stp,tif})=>{
    const pass=stp==='rest', blocked=tif==='fok'&&!pass
    const fill=blocked?0:pass?3:1
    const own=blocked||stp==='take'
    return result({'向外成交 X':fill,'自家卖单':own?'保留':'取消','买方结果':blocked?'拒绝':pass?'全成':'撤余 2'},blocked?'预检只看到阻断线前的 1 枚，不触碰原簿。':'先与甲成交。'+(pass?'移走自家卖单后继续向乙买。':'到自己的单时停止。'),['卖方','原数量','成交','仍挂'],[['甲',1,blocked?0:1,blocked?1:0],['自己',1,0,own?1:0],['乙',2,pass?2:0,pass?0:2]])
  })
  const fees=()=>choice('asset','收费资产',{received:'各自收到的资产',quote:'统一 USDT',base:'统一 X'})
  add('fee','按资产选择计算基数',[range('taker','主动买方 · 基点',0,30,10),range('maker','挂单卖方 · 基点',-5,20,5),fees()],({asset,taker,maker})=>{
    const buyX=asset!=='quote',sellX=asset==='base'
    const b=round((buyX?2:200)*taker/1e4),s=round((sellX?2:200)*maker/1e4)
    return result({'买家费用':b+(buyX?' X':' USDT'),'卖家费用':s+(sellX?' X':' USDT')},'2 X × 100 = 200 USDT。表中正数为收到，负数为付出，按列相加应为零。返还假设费用账户可支付。',['账户','X 净变动','USDT 净变动'],[['买家',round(2-(buyX?b:0)),round(-200-(buyX?0:b))],['卖家',round(-2-(sellX?s:0)),round(200-(sellX?0:s))],['费用',round((buyX?b:0)+(sellX?s:0)),round((buyX?0:b)+(sellX?0:s))]])
  })
  add('exact','给计算器换一张金额纸',[size(4,6),choice('max','课堂金额上限',{'999':'999','9999':'9999'}),choice('asset','手续费 0.1% 收自',{quote:'USDT',base:'X'})],({qty,max,asset})=>{
    const n=qty*300,ok=n<=Number(max)
    return result({'原始金额栏':ok?n:0,'可用性':ok?'精确':'溢出','费用栏':asset==='base'?qty/1000+' X':ok?n/1000+' USDT':'不可用'},ok?'金额能放下，仍需核对身份、冻结和重复事件。':'精确数学结果为 '+n+'，占位零不能入账。基础币费用可独立计算。')
  })
  // E3 · lifecycle experiments
  add('cancel','让两条命令交换先后',[range('q','第二个买家需求 · X',1,3,2),choice('first','先执行哪一条？',{trade:'新买单先到',cancel:'撤单先到'})],({q,first})=>{
    const sold=2+(first==='cancel'?0:q)
    return result({'已卖':sold,'成功撤掉':5-sold,'仍挂':0},sold===5?'撤单已找不到原单。先前成交仍然有效。':'初次成交 2，最终已卖与撤掉合计为 5。另一个买家只能接到尚在簿上的原单。')
  })
  add('queueAmend','检查 11 号还能不能排在乙前面',[range('price','甲的新卖价',100,104,102),range('q','目标剩余量',1,4,1)],({price,q})=>{
    const fail=price<=100,move=!fail&&(price!==102||q>2)
    const orders=[['甲',fail?102:price,move?13:11,fail?2:q],['乙',102,12,2]].sort((a,b)=>a[1]-b[1]||a[2]-b[2])
    return result({'操作号':13,'甲的有效号':move?13:11,'队首':orders[0][0]},fail?'目标会碰到买一 100。拒绝改单，原挂单不动。':move?'换号后按新价格优先，同价则在原挂单后。':'同价且没有增加未成交量，保留旧号。',['卖家','价格','序号','剩余量'],orders)
  })
  add('expiry','让两个副本读取同一份输入',[range('t','命令时间戳 · 毫秒',997,1003,1000),choice('kind','有效期与清理方式',{gtd:'GTD 到 1000',day:'Day，未给收市',close:'Day，收市 1000'})],({t,kind})=>{
    const state=kind!=='day'&&t>=1000?'移除':'保留'
    return result({'副本甲':state,'副本乙':state},'本地时钟只是假设。两边都采用日志时间 '+t+(kind==='day'?'，Day 缺少收市信息。':'，阈值为 1000。'),['副本','本地时钟','有效输入','结果'],[['甲',t+2,t,state],['乙',t-2,t,state]])
  })
  add('ice','按展示批次逐笔消耗',[range('lot','每批展示 · X',1,10,3),range('n','要买 · X',1,10,7)],({lot,n})=>{
    let seen=lot,reserve=10-lot,total=0
    const rows=[]
    while(total<n){
      const fill=Math.min(n-total,seen)
      total+=fill;seen-=fill
      if(!seen){seen=Math.min(lot,reserve);reserve-=seen}
      rows.push([rows.length+1,fill,seen,reserve])
    }
    return result({'成交笔数':rows.length,'可见 X':seen,'隐藏 X':reserve},'未交付责任 '+(seen+reserve)+' X。累计 '+n+' + 可见 '+seen+' + 隐藏 '+reserve+' = 10。',['次序','本笔成交','补后可见','仍隐藏'],rows,[['已成',n,10],['可见',seen,10],['隐藏',reserve,10]])
  })
  add('stop','触发之后还能卖几枚？',[choice('style','执行子单',{limit:'最低卖 92',market:'市价卖出'}),range('p','触发后的买一',91,95,93)],({style,p})=>{
    const m=style==='market',q=m?3:p>=92?2:0,total=q?p*2+(m?91:0):0
    return result({'已卖 X':q,'毛收入':total,'余量退出':3-q},'95 的成交已触发停止单。新买一有 2 枚，后面另有 4 枚买价 91。'+(q?'实际均价 '+round(total/q,3)+'。':'底价没有足够的对手，子单全部退出。'))
  })
  add('trail','找出第一次越过跟踪线的时刻',[range('delta','固定价差',1,9,5),choice('side','跟踪方向',{sell:'卖出看最高',buy:'买入看最低'})],({delta,side})=>{
    const sell=side==='sell'
    let ref=100
    const rows=[]
    for(const p of [100,106,103,101,97,100,104,109]){
      ref=sell?Math.max(ref,p):Math.min(ref,p)
      const line=ref+(sell?-delta:delta),hit=sell?p<=line:p>=line
      rows.push([p,ref,line,hit?'触发':'等待'])
      if(hit)break
    }
    const last=rows.at(-1)
    return result({'当前极值':ref,'触发线':last[2],'最后一步':last[3]},'样本路径为 100 → 106 → 103 → 101 → 97 → 100 → 104 → 109。表格在首次触发后停止。',['成交','历史极值','触发线','状态'],rows)
  })
  add('peg','谁能做挂钩参考？',[choice('ref','挂钩买单的来源',{primary:'普通买一',mid:'中间价',last:'最近成交 102'}),range('d','偏移量',-2,5,1),choice('present','普通买单',{yes:'有买一 100',no:'全部撤走'})],({ref,d,present})=>{
    const p=ref==='last'?102:present==='no'?null:ref==='mid'?102:100
    const goal=p===null?null:p+d
    return result({'参考价':p??'—','计算目标':goal??'—','卖一':104},p===null?'参考不足。新单被拒，在簿的挂钩单退出。':goal>=104?'会主动成交，不可作为挂钩买单留在簿上。':'可挂 '+goal+'，参考排除其他挂钩单，越价判断则看真实卖一。')
  })
  add('mtl','最后一笔成交决定余量去向',[size(6,9),choice('rule','执行策略',{mtl:'市价转限价',market:'普通市价'}),choice('empty','卖侧',{no:'2 枚 100、3 枚 101',yes:'没有挂单'})],({qty,rule,empty})=>{
    const book=empty==='yes'?[]:[[100,2],[101,3]]
    const m=match(qty,Infinity,'IOC',book),price=m.rows.filter(r=>r[2]>0).at(-1)?.[0]
    const rest=rule==='mtl'&&price?m.left:0
    return result({'已买':m.qty,'新增挂单':rest,'退出':m.left-rest},rest?'按本次最后一口 '+price+' 挂买，均价为 '+round(m.total/m.qty,3)+'。':m.qty===qty?'已经全部买齐。':m.qty?'普通市价余量取消。':'没有可用的本次成交价，余量取消。',bookCols,m.rows)
  })
  // E4 · replay, durability and read barriers
  add('route','同名市场的两份委托',[choice('by','模拟路由',{product:'产品 + 市场',text:'错误示范 · 只看名称'})],({by})=>{
    const ok=by==='product'
    return result({'现货买单':ok?'等 101':'误成交','永续卖单':ok?'等 100':'误成交','有效成交':0},ok?'S 的 17 号与 P 的 17 号各属自己的市场。两个账本不能仅靠裸序号绑定。':'两边交付义务不同，把它们错误撮合在同一簿上就无法按约定结算。')
  })
  add('quorum','还够多少票？',[range('n','固定投票成员',3,5,3),range('gone','不可用节点',0,3,1)],({n,gone})=>{
    const majority=Math.floor(n/2)+1
    return result({'需要票数':majority,'仍可用':n-gone,'容错数':n-majority},n-gone>=majority?'存在可达多数。还假设成员稳定、日志合格、磁盘可靠且网络能完成协议。':'即使某台机器还有完整副本，缺少多数也不能提交新写入。',[],[],[['可用',n-gone,n],['所需',majority,n]])
  })
  add('replay','同一个买单换一天重放',[range('now','重放机器的时间',995,2000,1200),choice('mode','用哪个时间做决定？',{log:'受理时间 999',local:'错误示范 · 本地时间'})],({now,mode})=>{
    const time=mode==='log'?999:now
    return result({'截止':1000,'比较时间':time,'结果':time<1000?'成交 1':'先过期'},mode==='log'?'输入没变，本地时钟怎么走都不影响排队。':time<1000?'碰巧一致。把时间拖到 1000 以后再看。':'同样的交易变成了另一份订单簿。')
  })
  add('batch','三条子命令按次序执行',[range('q','乙要求立刻买齐 · X',1,4,3),choice('dup','批内提交键',{no:'三个不同的键',yes:'两个子单同键'})],({q,dup})=>{
    const fail=dup==='yes',b=q<=2?q:0,c=b===2?0:1
    return result({'新增日志项':fail?0:1,'总成交 X':fail?0:b+c,'卖余 X':fail?0:2-b-c},fail?'入口拒绝整个批次，甲也没有挂单。':'每个决定都看前一步留下的簿。丙是一笔普通限价买 1。',['提交人','结果','簿上变化'],fail?[]:[['甲','挂单','卖 2'],['乙',b?'成交 '+b:'FOK 拒绝','余卖 '+(2-b)],['丙',c?'成交 1':'挂买 1',c?'余卖 '+(2-b-c):'新增买 1']])
  })
  add('dedupe','故障点放在回执之前',[choice('mode','恢复方式',{retry:'在窗口内同键重试',new:'错误示范 · 换新键',old:'旧记录已淘汰'})],({mode})=>{
    const dup=mode==='new'
    return result({'实际提交身份数':dup?2:1,'已执行次数':dup?2:1,'绑定状态':dup?'两张新旧单':mode==='retry'?'找回 17':'待核对'},dup?'新键表示新请求。若还有流动性，用户可能买到两倍。':mode==='old'?'查不到历史不等于没做过。这里采用停止自动重发、保留资金并对账的策略。':'重试命中旧记录，复用原序号，不再移动盘口。')
  })
  add('wal','在缓存与持久介质间断电',[choice('mode','同步策略',{period:'每 3 个节拍',each:'每批同步',off:'不显式同步'}),range('time','断电节拍',0,8,5)],({mode,time})=>{
    const safe=mode==='each'?time:mode==='off'?0:time-time%3
    return result({'追加到':40+time,'确认同步到':40+safe,'未确认条数':time-safe},'初始 40 已持久，每拍追加一条，假设计划同步能在该拍完成。不考虑副本补齐。尚未确认不代表必然丢失。',[],[],[['新追加',time,8],['已确认',safe,8],['风险尾部',time-safe,8]])
  })
  add('snapshot','恢复尾部的起点和缺口',[choice('mode','从第 40 项的快照恢复',{ok:'从 41 顺序应用',late:'错误 · 从 43 起',miss:'错误 · 漏掉撤单',twice:'错误 · 重做 43'})],({mode})=>{
    let a=2,b=2
    const rows=[['快照 40',a,b]]
    const ops={ok:[41,42,43],late:[43],miss:[41,43],twice:[41,42,43,43]}[mode]
    for(const op of ops){
      if(op===42)a=0
      else if(a)a--
      else b--
      rows.push([op===42?'撤甲 42':'买 1 · '+op,a,b])
    }
    return result({'总余量':a+b,'队首':a?'甲':b?'乙':'空簿'},mode==='ok'?'连续处理 41 至 43，剩乙的 1 枚。':'这里故意绕开连续性或重复检查，展示错误恢复的影响。实际系统不能跳缺口或重做非幂等命令。',['动作','甲','乙'],rows)
  })
  add('read','这次读取包含刚才的撤单吗？',[range('applied','副本已应用位置',49,54,50),choice('mode','读取方式',{barrier:'有读屏障',local:'直接本地读'}),choice('lease','领导者读租约',{ok:'租约可用',expired:'租约失效'})],({applied,mode,lease})=>{
    const local=mode==='local',old=applied<52
    return result({'确认路径':local?'无':lease==='ok'?'租约':'ReadIndex','已应用':applied,'回答':old?local?'旧单仍在':'须等待':'原单已撤'},'假设屏障为 52，且之后没有再次改变这张订单。'+(local?'本机不主动核实进度。':'先取得读依据，再检查应用进度。'))
  })
  // E5 · two independent outputs and overload
  add('pages','按事件位置翻页',[range('n','每页记录上限',1,4,2),choice('ok','第一批是否已经提交？',{yes:'已经提交',no:'只收到数据'})],({n,ok})=>{
    const entries=['58/0','58/1','58/2','60/0'], first=entries.slice(0,n), mark=ok==='yes'?n:0
    return result({'已存书签':entries[mark-1]||'无','下次起点':entries[mark]||'等待新记录'},ok==='yes'?'从已提交事件的下一件开始。':'书签还未前进，重启后必须允许再读到第一批。',['批次','得到的记录'],[['第一次',first.join('、')],['下次读取',entries.slice(mark,mark+n).join('、')||'空页']])
  })
  add('gap','一档数量的偏差会自动消失吗？',[range('frame','时间步',0,3,2),choice('policy','检测到缺口后',{resync:'暂停并同步',ignore:'错误示范 · 忽略'})],({frame,policy})=>{
    const real=[5,3,4,4][frame]
    const screen=(policy==='resync'?[5,null,null,4]:[5,5,6,6])[frame]
    return result({'实际可见量':real,'本地显示':screen??'待同步','偏差':screen===null?'—':screen-real},['起始快照有 5 枚。','漏掉减 2。','收到新增 1。','可取得新快照。'][frame]+(screen===null?' 旧值不再可信。':screen!==real?' 沿用旧值会保留误差。':' 当前盘口一致。'))
  })
  add('admit','按两种预算准入',[range('max','请求槽上限',1,4,3),range('n','第二批订单数',1,8,4)],({max,n})=>{
    const ok=max>=2&&n<=3
    return result({'第二批':ok?'接收':'拒绝','在途请求':ok?2:1,'在途订单':ok?5+n:5},'第一批在途 5 张，单位上限 8。'+(ok?'两项预算均足够。':max===1?'请求槽已满。':'尚有请求槽，但订单预算不足。'),[],[],[['请求槽',ok?2:1,max],['订单单位',ok?5+n:5,8]])
  })
  // S1 · external references, individual holds and accounting checks
  add('boundary','把三条资金路径分开',[range('v','小林转给小周',0,250,80,10),range('w','小周尝试提走',0,250,30,10)],({v,w})=>{
    const ok=v>=w,actual=ok?w:0
    return result({'外部对手':-500+actual,'小林':500-v,'小周':v-actual},(ok?'提出已记账。':'小周可用不足，这笔提出不改变余额。')+' 三行相加始终为零。',['业务','外部变动','小林变动','小周变动'],[['存入',-500,500,0],['内部转账',0,-v,v],['实际提出',actual,0,-actual]])
  })
  add('ref','失败后补钱，再发原引用',[choice('mode','扣款命令',{ordinary:'普通提出',bridge:'桥接扣款'}),range('amount','首次申请金额',400,700,600,50)],({mode,amount})=>{
    const ok=amount<=500,after=ok?500-amount:500
    return result({'首次结果':ok?'成功':'不足','重试后余额':after+200},mode==='ordinary'?'初次成功和余额不足两种历史，重试都会报重复。':'桥接专用路径记住原载荷对应的确定决定。',['步骤','结果','余额'],[['首次提出',ok?'成功':'不足',after],['新凭证存入','成功',after+200],['同引用、同内容重试',mode==='ordinary'?'重复':ok?'复述成功':'复述不足',after+200]])
  })
  add('reserve','让两张订单竞争同一个余额',[range('second','另一张单的预留额',100,300,200),choice('first','谁先执行？',{a:'306 先',b:'另一张先'})],({second,first})=>{
    let available=500
    const rows=(first==='a'?[306,second]:[second,306]).map(q=>{
      const ok=available>=q
      if(ok)available-=q
      return [q,ok?'已占用':'不足',available,500-available]
    })
    return result({'还可用':available,'冻结':500-available},'两次申请都按执行时的可用余额判断。拒绝不生成新的占用。',['申请','结果','可用','冻结'],rows,[['可用',available,500],['冻结',500-available,500]])
  })
  add('audit','把一种错误藏进余额表',[choice('issue','选择故障',{half:'漏记一边',negative:'用户透支',lost:'明细丢失',link:'订单错绑',late:'终态未退',proof:'外部凭证错',ok:'全部正常'})],({issue})=>{
    const bad={half:[0],negative:[1],lost:[2,3],link:[3],late:[3],proof:[4],ok:[]}[issue]
    const reason={half:'忘记给外部对手记 −500。',negative:'冻结 506，可用 −6，总和仍为 500。',lost:'冻结 306 却没有明细。',link:'明细金额 306，关联到了错误的订单。',late:'订单已确定拒绝，冻结仍在。',proof:'内部登记 500，外部确认只有 50。',ok:'可用 194，冻结 306 且订单与外部凭证一致。'}[issue]
    return result({'命中检查':bad.length,'最早发现':bad.length?'第 '+(bad[0]+1)+' 层':'无异常'},reason,['核对项','判断'],['各币种合计','用户非负','冻结与明细','活动订单关联','外部凭证'].map((k,i)=>[k,bad.includes(i)?'异常':'通过']))
  })
  // S2 · admission
  add('spotGate','错误会在哪一层出现？',[range('qty','输入数量',1,3,2.13,0.01),choice('unit','数量单位',{base:'X',quote:'USDT'}),range('cash','可用 USDT',150,350,200)],({qty,unit,cash})=>{
    const cost=round(qty*102)
    const reason=unit==='quote'?'这条账本路径只接受基础数量。':Math.round(qty*100)%10?'不是 0.1 X 的整数倍。':''
    const ok=!reason&&cost<=cash
    return result({'结果':reason?'入口拒绝':ok?'可登记':'账本拒绝','实际占用':ok?cost:0},reason||('限价 102，需预留 '+cost+' USDT。'+(ok?'这里只判断这几项，不保证一定成交。':'可用不足。')))
  })
  const direction=()=>choice('side','方向',{buy:'买入',sell:'卖出'})
  add('freeze','下单前的最坏占用',[direction(),fees(),range('maker','挂单费率 · 基点',-5,25,5),choice('immediate','订单形态',{gtc:'可挂限价',ioc:'立即成交或撤销'})],({side,asset,maker,immediate})=>{
    const bp=immediate==='ioc'?10:Math.max(maker,10)
    const unsupported=asset==='base'&&side==='sell'
    const lockX=side==='sell'&&asset!=='base'
    const plus=asset==='base'||(asset==='quote'&&side==='buy')
    const units=plus?Math.ceil(306*(10000+bp)/100)/100:306
    return result({'选中费率':bp+' bp','估算器预留':lockX?'3 X':units+' USDT','账本币种检查':unsupported?'不通过':'匹配'},'吃单固定 10 bp。'+(unsupported?'统一收 X 时这个估算器给出计价抵押，卖单账本却要求 X。':lockX?'卖单锁交付本金，费用从卖得的 USDT 扣。':plus?'计价抵押含正费用，向上到分。':'买家费用从收到的 X 扣。'))
  })
  add('protect','从盘口推算市价预留',[size(3,5),choice('tick','价格刻度',{cent:'0.01',one:'1'}),choice('depth','卖盘',{full:'100 × 1，103 × 2',empty:'无对手，有最新价 98',none:'无对手，无最新价'})],({qty,tick,depth})=>{
    const raw=depth==='full'?(qty>1?103:100):depth==='empty'?98:0
    if(!raw)return result({'参考价':'缺失','预留':'停止估算'},'不可把零当成可成交的价格。')
    const t=tick==='cent'?10:1000
    const extra=Math.max(raw,t),p=Math.ceil((raw*1000+extra)/t)*t
    return result({'最差档或最新价':raw,'保护参考':p/1000,'预留 USDT':p*qty/1000},'加 '+extra/1000+' 后向上对齐到 '+t/1000+'。'+(depth==='empty'?'本例已走回退分支。':qty>3?'可见总量只有 3，按最后可见价格估算仍不能保证成交。':'只计算预留，不规定买入上限。'))
  })
  add('intent','在哪一步断电？',[choice('mode','写入方式',{apart:'分三次提交',together:'一次账本变更'}),range('step','故障点 · 刚完成第几步',0,3,1)],({mode,step})=>{
    const n=mode==='together'&&step<3?0:step
    return result({'冻结 USDT':n?306:0,'订单':n>=2?'存在':'无','待办':n===3?'可领取':'无'},['没有新事实，按原键查证后重试。','找不到冻结属于哪张单。','资金与订单能核对，缺了发送工作。','投递员能从持久记录继续。'][n],['逻辑步骤','重启后可见'],['资金预留','订单意图','提交待办'].map((op,i)=>[op,n>i?'是':'否']))
  })
  add('receipt','等到什么时候返回？',[range('wait','等待预算 · 毫秒',0,1000,0,50),range('bind','绑定用时 · 毫秒',20,1020,320,50),choice('read','等待期间的查询',{ok:'可读取',error:'读取失败'})],({wait,bind,read})=>{
    const open=read==='ok'&&bind<wait
    return result({'示例回复':open?'200 已绑定':'202 等待执行','意图号':'41','已知序号':open?'17':'待查'},(open?'假设预算内及时读到结果，绑定后仍需查累计成交。':!wait?'未要求等待。':read==='error'?'查询失败不撤回原意图。':'绑定晚于等待窗口。')+' 保留原始状态地址。模型省略轮询间隔。')
  })
  add('keys','第一次下单之后的重试',[choice('payload','重新提交',{orig:'原始 3 × 102',current:'当前 1 × 101',more:'新量 4 × 102',tif:'原价原量但改 IOC'}),choice('id','客户端键',{reuse:'仍用 K',new:'使用新键 K2'})],({payload,id})=>{
    const fresh=id==='new',same=payload==='orig'
    return result({'识别':fresh?'新业务':same?'原单重试':'条款冲突','原单 41':'1 × 101','新冻结':fresh?'重新校验':'无'},fresh?'在独立键下即使金额一样也会重新申请资金。':same?'返回当前状态，不恢复原价。':'同一个键下，原始条款必须匹配。')
  })
  // S3 · dispatcher
  add('lease','两人的时间线',[choice('renew','甲的操作',{yes:'1080 续租',no:'不续租'}),range('now','乙发起领取的时刻',1081,1210,1100)],({renew,now})=>{
    const until=renew==='yes'?1180:1100,ok=now>=until
    return result({'甲的原截止':until,'乙能领取':ok?'可以':'暂时不能','有效截止':ok?now+100:until},ok?'此前甲也可能已经发送过，乙要用相同的业务标识查证。':'租约尚有效，还差 '+(until-now)+' 毫秒。')
  })
  add('binding','回执能证明什么？',[choice('reply','引擎回执',{open:'3 枚仍挂单',reject:'有序号且有匹配的拒绝事件',none:'市价零成并取消',partial:'IOC 成交 2 再取消',lost:'写入超时'})],({reply})=>{
    const [act,release,reason]={open:['绑定','否','仍有责任。'],reject:['拒绝','是','确认业务拒绝。'],none:['绑定并终止','是','没有未付的成交。'],partial:['先绑定','否','先有序结算 2 枚，后取消余量并退差额。'],lost:['保留待办','否','没有确定结论，继续查证。']}[reply]
    return result({'处理':act,'现在可退全部':release},reason)
  })
  add('stale','积压还是需要隔离？',[range('age','落后账本序号',99997,100003,100000),range('attempts','本次之前领取次数',0,3,1),choice('lookup','引擎查证',{miss:'无保留记录',hit:'找到 17',conflict:'17 已属于另一活动意图',failure:'读失败'})],({age,attempts,lookup})=>{
    const stale=age>=100000&&attempts>0
    const act={miss:'隔离',hit:'按原序号恢复',conflict:'隔离并查冲突',failure:'稍后再查'}[lookup]
    return result({'进入老提交处理':stale?'是':'否','动作':stale?act:'走正常投递','自动解冻':0},stale?'以仍有交易责任的订单为例。无论是否能绑定，此次都没有足够的退款证据。':attempts?'尚未达到阈值。':'本次是第一次领取，积压距离本身不触发隔离。')
  })
  add('cancelRace','让撤单与一笔卖单比赛',[choice('order','引擎内顺序',{late:'先成交，再撤余量',early:'先成功撤单',reject:'先拒绝撤单，后成交'}),range('qty','卖方愿意卖出的 X',1,3,2)],({order,qty})=>{
    const fill=order==='early'?0:qty,hold=order==='reject'?102*(3-fill):0,spend=102*fill
    return result({'买入 X':fill,'冻结 USDT':hold,'可用 USDT':500-hold-spend},'买家先挂单，成交价 102。'+(fill===3?'全部成交，无余量可撤。':hold?'撤销未生效，仍有 '+(3-fill)+' 枚活动余量。':'已取消余量，只退未花的部分。'),[],[],[['已付',spend,500],['仍冻结',hold,500],['可用',500-spend-hold,500]])
  })
  add('amend','按实时余额确认改单',[range('next','修改后希望再买 · X',5,20,20),range('old','旧价先成交 · X',0,3,1),choice('decision','修改结果',{ok:'确认',no:'拒绝'})],({next,old,decision})=>{
    const target=101*next,extra=Math.max(0,target-1000),paid=100*old
    const after=1000+extra-paid,ok=decision==='ok',end=ok?target:after-extra
    return result({'现在还买 X':ok?next:10-old,'订单总量 X':ok?next+old:10,'确认时资金动作':end===after?'不变':end>after?'补 '+(end-after):'退 '+(after-end)},'从 3000 USDT 出发，冻结、已付和可用之和不变。',['处理','可用','冻结','已付'],[['登记修改',2000-extra,1000+extra,0],['旧成交后',2000-extra,after,paid],[ok?'确认后':'拒绝后',3000-end-paid,end,paid]])
  })
  add('crossed','新身份还没进账时尝试撤单',[choice('claim','改单待办',{yes:'可能发出，找到新号 11',no:'未被领取'}),choice('cursor','旧事件',{behind:'还差 1 条',caught:'游标已追齐'}),choice('terms','新序号条款',{ok:'101 × 10',mismatch:'101 × 8'})],({claim,cursor,terms})=>{
    const old=claim==='no',ready=cursor==='caught'&&terms==='ok'
    return result({'要撤的序号':old?'10':ready?'校准后撤 11':'等待核对','此时冻结':old?1000:1010},old?'撤回未发送的修改，释放增加的 10。其余按旧身份撤。':!ready?(cursor==='behind'?'先让已存在的事件入账。':'未成交数量不同，不能直接用这组新值确认。'):'假定校准提交成功，按新身份撤。还要等取消生效才能退余款。')
  })
  // S4 · two-sided postings
  add('legs','谁出货，谁付款？',[choice('taker','主动方',{buy:'买家',sell:'卖家'}),choice('fault','凭证',{ok:'正确',x:'漏记买家收币',u:'卖家多收 1 USDT',wrong:'把币给了第三人'})],({taker,fault})=>{
    const rows=[['买家冻结',-198,0],['买家可用',0,['x','wrong'].includes(fault)?0:2],['卖家冻结',0,-2],['卖家可用',fault==='u'?199:198,0]]
    if(fault==='wrong')rows.push(['第三人',0,2])
    const sum=i=>rows.reduce((v,r)=>v+r[i],0)
    return result({'主动方付出':taker==='buy'?'198 USDT':'2 X','USDT 净变化':sum(1),'X 净变化':sum(2)},fault==='wrong'?'两列都平，但收款人错了。':fault==='ok'?'买卖方向决定交割方向。无费时调换主动方不会改变本例分录。':'发现不平衡，不能提交。',['账户','USDT','X'],rows)
  })
  add('postFees','每行都要平衡',[fees(),range('maker','卖家挂单费率 · 基点',-10,10,5),range('taker','买家吃单费率 · 基点',0,25,10)],({asset,maker,taker})=>{
    const bx=asset==='quote'?0:2*taker,bq=asset==='quote'?198*taker:0
    const sx=asset==='base'?2*maker:0,sq=asset==='base'?0:198*maker
    const rows=[['USDT',-1980000-bq,1980000-sq,bq+sq],['X',20000-bx,-20000-sx,bx+sx]]
    return result({'买家实收 X':(20000-bx)/10000,'卖家实收 USDT':(1980000-sq)/10000},'成交 2 × 99。按万分之一单位先合计，再换成资产数。负的费用净额表示该资产需向外支付返还。',['币种','买家','卖家','费用账户','合计'],rows.map(([a,b,c,d])=>[a,b/10000,c/10000,d/10000,(b+c+d)/10000]))
  })
  add('improve','差额会在哪一步回来？',[range('first','首档单价',95,102,99),choice('end','订单进度',{partial:'只成 2 枚',full:'再按 102 成 1 枚',cancel:'余量已撤'})],({first,end})=>{
    const paid=first*2+(end==='full'?102:0),hold=end==='partial'?306-paid:0,free=500-paid-hold
    return result({'可用':free,'冻结':hold,'累计支付':paid},'第一笔节省 '+(102-first)*2+' USDT。'+(hold?'多余金额仍留在冻结中。':'终态实际退回 '+(306-paid)+' USDT。'),[],[],[['可用',free,500],['冻结',hold,500],['累计支付',paid,500]])
  })
  add('shortfall','预留只有 309.33',[range('p','实际单价',100,108,105,0.1),range('available','还可用 USDT',0,10,5.67,0.01)],({p,available})=>{
    const free=Math.round(available*100),paid=Math.round(p*300),need=Math.max(0,paid-30933),ok=free>=need
    return result({'需要补足':need/100,'还差':Math.max(0,need-free)/100,'交割':ok?'完成':'保留原状'},ok?'假设卖方 3 X 已冻结，整单完成后退还多余的 '+Math.max(0,30933-paid)/100+' USDT。':'只列账本的已提交值。引擎成交尚待处理。',['账户','可用 USDT','冻结 USDT','已交付 X'],[['买家',ok?(free+30933-paid)/100:free/100,ok?0:309.33,ok?'+3':0],['卖家',ok?paid/100:0,0,ok?'−3':0]])
  })
  add('undo','回滚时最容易漏掉什么？',[choice('strategy','提交策略',{full:'完整撤销',balance:'只还原余额',early:'提前写入游标'}),choice('failure','第二条',{bad:'身份未知',ok:'已补齐映射'})],({strategy,failure})=>{
    const success=failure==='ok',cursor=success?9:strategy==='early'?8:7,qty=success?3:strategy==='balance'?2:0
    return result({'持久游标':cursor,'买家 X 余额':success?3:0,'订单已成':qty},success?'从原始页前状态重新运行。无故障时三种方案看起来都正确。':strategy==='full'?'整页已还原，从 7 之后重新取。':strategy==='balance'?'订单已成 2、去重已记 8，但用户没收到币。':'即使余额已还原，下一页也将漏掉 8。',['对象','页前','处理后'],[['冻结 USDT',306,success?0:306],['已处理标记 8','无',qty?'有':'无'],['下次读取起点','7 之后',cursor+' 之后']])
  })
  // S5 · durable cursors. The dot joins log position and ordinal, not a decimal fraction.
  add('cursor','从 80·0 接着读',[choice('page','一页输入',{normal:'重复前缀',back:'新事件倒序',twice:'新事件重复',gap:'只有较后的一条',old:'整页已读'})],({page})=>{
    const events={normal:[0,1,2],back:[2,1],twice:[1,1],gap:[2],old:[0,0]}[page]
    let last=0,newCount=0,fail=false
    const rows=events.map(i=>{
      const pos='80·'+i
      if(last&&i<=last){fail=true;return [pos,'出错，撤回本页']}
      if(!i)return [pos,'旧前缀，跳过']
      last=i;newCount++;return [pos,'暂存']
    })
    return result({'持久游标':'80·'+(fail?0:last),'新增条数':fail?0:newCount},fail?'一旦开始处理新的位置，页内必须严格递增。':page==='gap'?'单看递增检查能够通过，无法识别前一条是否本应出现在同一来源中。':'只有提交成功后才移动持久进度。',['位置','判断'],rows)
  })
  add('grace','哪一刻触发目标保护？',[choice('fault','当前失败类型',{bind:'未知成交序号',old:'超出保留窗口',fee:'金额或费用不可用',money:'可用不足以补款'}),range('wait','同一位置已失败 · 毫秒',4995,5005,4999),choice('after','随后',{no:'仍未修复',yes:'问题已修，原页通过'})],({fault,wait,after})=>{
    const gate=fault!=='bind'||wait>=5000
    return result({'新单入口':gate?'限制新增':'开放','消费进度':after==='yes'?'原页已过':'暂时停住','可申请撤单':'是'},(gate?'假设目标限制已经写入账本。':'未知成交仍在宽限内。')+(gate&&after==='yes'?' 追账成功仍需独立核查和开放。':''))
  })
  add('archive','拿清单对照归档读取结果',[choice('archive','应有 81、82、83 三条',{ok:'完整',twice:'重复一行',back:'倒序',gap:'少一条',bad:'坏金额'})],({archive})=>{
    const input={ok:[81,82,83],twice:[81,82,82,83],back:[81,83,82],gap:[81,83],bad:[81,82,83]}[archive]
    let last=80,halt=false
    const accepted=[]
    const rows=input.map(n=>{
      if(halt)return [n,'停止后未读']
      if(n<=last)return [n,'不晚于已读位置，跳过']
      if(n===82&&archive==='bad'){halt=true;return [n,'精确金额不可用，中断']}
      last=n;accepted.push(n);return [n,'通过转换']
    })
    return result({'试读':halt?'中断':'结束','清单未读到':[81,82,83].filter(i=>!accepted.includes(i)).join('、')||'无','实际入账':0},'为便于展示，每个日志只有序位 0。此处为干跑，另用事先取得的 3 条清单验证完整性。',['日志位置','读取器动作'],rows)
  })
  add('reconcile','按身份逐张连接',[choice('sample','比对样本',{rows:'两侧各四张',stops:'另有一张等触发',pending:'新意图尚未投递',cash:'缺行且占用不符',ok:'双方完全一致'})],({sample})=>{
    const rows=sample==='rows'||sample==='cash'?[['10','正常','双方相符'],['11','条款差异','余量 3 与 2'],['12','归属差异','用户 7 与 8'],['13','引擎孤单','账本缺映射'],['14','账本孤单','引擎缺行']]:[['10','正常','双方相符']]
    if(sample==='cash')rows.push(['14','占用差异','应有 204，实有 102'])
    if(sample==='stops')rows.push(['15','正常','在双方的停止类清单中'])
    if(sample==='pending')rows.push(['未绑定','单列','先查提交进度'])
    return result({'明确差异':rows.filter(r=>!['正常','单列'].includes(r[1])).length,'待查意图':sample==='pending'?1:0},'差异是调查起点。取得有序事件、在途操作与归属证据后再作处置。',['引擎序号','判断','证据'],rows)
  })
  const firstCell=()=>choice('first','第一轮成功者',{a:'只有甲',b:'只有乙',both:'甲乙都成功',none:'都失败'})
  add('cells','单边先成功的账本',[firstCell(),choice('resume','接下来',{stop:'停在断点',safe:'按单元进度补齐',bad:'错误地全部重做，且无去重'})],({first,resume})=>{
    const n=k=>resume==='safe'?1:Number(first==='both'||first===k)+Number(resume==='bad')
    const a=n('a'),b=n('b')
    return result({'清算净额 USDT':198*(a-b),'清算净额 X':2*(b-a),'每侧恰好一次':a===1&&b===1?'是':'否'},'错误重做是假设同时移除去重的反例。即使两边都做了两次，清算净额也可以为零。',['用户','执行次数','USDT 变化','X 变化'],[['甲 · 买家',a,-198*a,2*a],['乙 · 卖家',b,198*b,-2*b],['用户合计','—',198*(b-a),2*(a-b)]])
  })
  add('readView','这台副本够新吗？',[range('min','显式最低序号',70,74,72),range('at','副本序号',71,74,71),choice('process','客户端',{same:'原进程，见过 72',new:'新进程，没见过 72'})],({min,at,process})=>{
    const floor=Math.max(min,process==='same'?72:0),ok=at>=floor
    return result({'最低要求':floor,'该副本':ok?'可回答':'等待或改向','可用 USDT':ok?(at===71?500:at===74?200:194):'暂不显示'},ok&&at<72?'新进程没有继承旧进度，显式最低要求也太低。此处读到预留前的旧值。':'屏幕只展示读结果。下单仍由账本执行实际扣款校验。')
  })
  // P1 · linear USDT-settled exposure
  const signed=()=>choice('sign','开仓方向',{long:'多头',short:'空头'})
  const markPrice=(v=104)=>range('mark','标记价 · USDT/X',75,125,v)
  const baseQty=(q=3,max=10)=>range('qty','数量 · X',1,max,q)
  add('exposure','从零开始，往返各一笔',[direction(),baseQty(),range('reverse','第二笔反向数量',0,12,1)],({side,qty,reverse})=>{
    const sign=side==='buy'?1:-1,pos=sign*(qty-reverse)
    return result({'第一笔后':sign*qty,'第二笔后':pos,'钱包收到 X':0},(!reverse?'没有第二笔。':reverse<qty?'原方向仍在，发生减仓。':reverse===qty?'恰好平仓。':'先平旧仓，再按相反方向开仓。')+' 只计算合约数量。',['动作','平掉多少','新开多少','结果'],[[side==='buy'?'先买':'先卖',0,qty,sign*qty],[side==='buy'?'再卖':'再买',Math.min(qty,reverse),Math.max(0,reverse-qty),pos]])
  })
  add('pnl','估值和退出各算一次',[signed(),baseQty(),markPrice(),range('gap','退出价相对标记价',-4,4,-1)],({sign,qty,mark,gap})=>{
    const q=sign==='long'?qty:-qty,profit=q*(mark-100)
    return result({'当前名义':mark*qty,'估计浮盈亏':profit,'实际平仓价差收益':profit+q*gap},'入场 100，按 '+(mark+gap)+' 平仓。执行价差对收益的影响为 '+q*gap+' USDT，未扣交易费用。',[],[],[['未实现',profit,qty*29],['若全平',profit+q*gap,qty*29]])
  })
  add('leverage','固定什么，才说得清杠杆？',[choice('mode','固定条件',{qty:'固定 3 枚',money:'固定 60 保证金'}),lev(),markPrice()],({mode,lev,mark})=>{
    const v=mode==='qty'?300:60*lev,m=v/lev,q=v/100,pnl=(mark-100)*q
    return result({'数量 X':q,'浮盈亏':round(pnl),'相对初始保证金':round((mark-100)*lev)+'%'},'入场价 100。初始保证金 '+round(m)+'，入场规模 '+v+'。'+(pnl<=-m?'这是越过抵押额的算术外推。实际强平可能更早启动。':'不计费用或档位限制。'),[],[],[['入场规模',v,600],['初始抵押',round(m),600],['浮盈亏',round(pnl),600]])
  })
  add('isolated','可用、占用与逐仓权益',[range('reserve','另一笔订单预留',0,100,0),range('y','Y 仓保证金',0,100,0),markPrice(90)],({reserve,y,mark})=>{
    const held=60+reserve+y,eq=60+(mark-100)*3
    return result({'钱包已占用':held,'X 逐仓权益':eq,'钱包可用':500-held},'X 仓入场 100，多 3 枚。Y 仓假设没有浮动盈亏。总记账余额仍为 500，当前估算总权益 '+(500+eq-60)+'。此处不执行强平。',['占用明细','金额','计入 X 仓保证金'],[['订单',reserve,'否'],['Y 仓',y,'否'],['X 仓',60,'是']])
  })
  add('spec','加上现有仓位再检查',[direction(),range('old','已有净仓',-1000,1000,200,100),range('q','本次数量',1,1100,900),range('p','价格 · 刻度 1',99,101,100,0.5)],({old,q,side,p})=>{
    const pos=old+q*(side==='buy'?1:-1)
    const rows=[['价格刻度',p,Number.isInteger(p)],['单张 ≤ 1000',q,q<=1000],['净仓绝对值 ≤ 1000',Math.abs(pos),Math.abs(pos)<=1000]]
    const first=rows.find(r=>!r[2])
    return result({'预计净仓':pos,'示例检查':first?'未通过':'通过'},first?'示例依次检查三项，首先不满足「'+first[0]+'」。':'通过列出的三项，尚未检查价格带、抵押或其他在途单。',['检查','值','满足'],rows.map(([a,b,c])=>[a,b,c?'是':'否']))
  })
  const tiers=()=>choice('tiers','档位表',{ab:'甲、乙',ba:'乙、甲',a:'只有甲'})
  function tierInfo(n,mode,request){
    const a=['甲',500,10,0.01],b=['乙',2000,5,0.02]
    const list=(mode==='ab'?[a,b]:mode==='ba'?[b,a]:[a]).filter(t=>n<=t[1])
    const leverage=Math.max(1,Math.min(request,20,...list.map(t=>t[2])))
    return {list:list.map(t=>t[0]).join('、')||'无',rate:Math.max(0,...list.map(t=>t[3])),leverage}
  }
  add('tiers','找出所有覆盖当前名义的档位',[range('n','名义 USDT',1,2100,300),range('l','申请倍数',1,25,10),tiers()],({n,l,tiers})=>{
    const info=tierInfo(n,tiers,l),valid=l<=20
    return result({'覆盖档位':info.list,'有效杠杆':valid?info.leverage:'全局超限','维持率':info.rate*100+'%'},!valid?'先拒绝超过全局上限的请求。维持率为独立查询结果。':!info.rate?'已落在无覆盖区域。示例不能作为上线配置。':l>info.leverage?'若只按请求值预留，可能达不到准入要求。':'预览与最低金额相同。',['项目','USDT'],[['按申请预估',round(n/l)],['账本最低',valid?round(n/info.leverage):'拒绝'],['按此名义维持',round(n*info.rate)]])
  })
  // P2 · collateral transfers and placement
  add('bridgeIn','划入中断，再做一次当前步骤',[range('cash','划入金额',10,250,200,10),choice('at','实际执行后丢回复',{debit:'扣用户',escrow:'记托管',credit:'记永续'}),choice('id','恢复方法',{same:'沿用原腿凭证',new:'错误地换一张凭证重做该腿'})],({cash,at,id})=>{
    const j=['debit','escrow','credit'].indexOf(at),factor=id==='new'?2:1
    const finals=[500-(j===0?factor:1)*cash,(j===1?factor:1)*cash,(j===2?factor:1)*cash]
    return result({'最终个人可用合计':finals[0]+finals[2],'托管减永续':finals[1]-finals[2]},factor===1?'重送当前步骤只取回原来结果，再继续下一步。':'这是绕开业务号核验的错误假设。只有当前这条腿重复移动了资金。',['时刻','现货','托管','永续'],[['中断时',500-cash,j>=1?cash:0,j>=2?cash:0],['处理完毕',...finals]])
  })
  add('bridgeOut','120 已占用，剩下的能划多少？',[range('cash','申请划回金额',1,120,50),choice('step','进度',{done:'全部完成',lost:'托管扣款应答丢失',before:'只完成永续扣减'})],({cash,step})=>{
    const ok=cash<=80,free=ok?80-cash:80,spot=ok&&step==='done'?300+cash:300
    return result({'永续可用':free,'托管余额':!ok||step==='before'?200:step==='lost'?'未知，需查证':200-cash,'现货可用':spot},ok?step==='done'?'个人可用与已占用 120 相加为 500。':'这笔 '+cash+' 尚在途，不另开第二笔。':'第一步永续可用不足，未移动资产。')
  })
  add('evidence','不能从余额推断旧扣款',[choice('first','第一次结果',{ok:'已扣 200',no:'余额不足',unknown:'仅有旧引用'}),range('later','其后另一笔充值',0,500,300,100)],({first,later})=>{
    const ok=first==='ok',unknown=first==='unknown',current=(ok?300:100)+later
    return result({'现货可用':unknown?'历史不明':current,'原引用再扣':0,'下一步':ok?'进托管':unknown?'停下核对':'明确失败'},unknown?'无法证明原扣款，不能发放永续抵押。':ok?'原本 500，扣后 300。当前余额含后来充值，重送本次只复述成功。':'原本只有 100，决定已保存。后来余额再多也不会执行旧扣款。')
  })
  add('backing','托管覆盖足够吗？',[range('escrow','托管总额',450,550,470),choice('observed','对账记录',{yes:'已写入账本',no:'从未取得'}),choice('op','业务',{new:'增加风险',reduce:'只减仓',cancel:'取消'})],({escrow,observed,op})=>{
    const block=op==='new'&&observed==='yes'&&escrow<500
    return result({'用户负债':500,'账本已知差额':observed==='yes'?escrow-500:'未知','仅此项检查':block?'拦截':'可继续'},observed==='no'?'没有记录时本实现默认通过，并非已经核对。':block?'支持资产不足，拦截新增。':'其他订单与资产规则仍需检查。',[],[],[['托管',escrow,550],['用户负债',500,550]])
  })
  add('perpShape','核对账本票与引擎票',[choice('case','订单形态',{limit:'普通限价',market:'市价，意图参考 103',wrong:'市价传了 103 给引擎',touch:'限价 102 变成 105',lot:'只减仓 2.5，步长 1',symbol:'符号不一致',ice:'冰山',stop:'原生停止',peg:'挂钩',quote:'计价金额'})],v=>{
    const type=v.case,ok=['limit','market'].includes(type)
    return result({'形态检查':ok?'通过':'拒绝','账本价格':type==='market'||type==='wrong'?103:102,'引擎价格':type==='market'?0:type==='wrong'?103:type==='touch'?105:102},{limit:'两侧限价一致。',market:'账本保留估算参考，引擎没有用户限价。',wrong:'市价在引擎里要用零价格。',touch:'限价被更改，应拒绝。',lot:'只减仓也必须满足最小步长。',symbol:'合约与引擎符号不一致。',quote:'本路径需要基础数量。'}[type]||'当前直接路径无法承接这种特殊生命周期。')
  })
  const reduceOnly=()=>choice('type','目的',{open:'普通开仓',reduce:'只减仓'})
  add('perpReserve','61.50 够不够？',[reduceOnly(),range('cash','下单前可用',60,63,61.5,0.01),range('bp','正费率 · 基点',0,30,10)],({type,cash,bp})=>{
    const margin=type==='open'?612000:0,fee=306*bp,preview=Math.ceil((margin+fee)/100)*100,reserve=type==='open'?preview:fee
    const ok=Math.round(cash*10000)>=reserve
    return result({'预览合计':preview/10000,'实际申请':reserve/10000,'余额检查':ok?'足够':'不足'},'普通开仓取按分进位的预留，只减仓命令直接取费用金额。例子只检查预留，不执行成交。',['项目','USDT'],[['初始保证金',margin/10000],['预估费用',fee/10000],['受理后可用',ok?round(cash-reserve/10000):cash]])
  })
  add('perpDispatch','按账本重建所有者',[range('owner','小票原所有者',6,9,8),choice('state','账本意图',{pending:'待投递',closed:'已结束'}),choice('reply','引擎返回',{open:'序号 17，有挂单',reject:'明确拒绝',cancel:'零成取消',partial:'成交后取消',lost:'网络没有应答'})],({owner,state,reply})=>{
    const send=state==='pending'
    return result({'小票原身份':owner,'实际提交身份':send?7:'不发','动作':send?{open:'绑定',reject:'拒绝意图',cancel:'绑定、取消',partial:'绑定待消费',lost:'等待恢复'}[reply]:'忽略过时待办'},send?'意图 41，提交键固定为 perp-intent:41。'+(reply==='lost'?'网络没有应答，不能推断业务拒绝。':'只有已提交状态才能证明后续进度。'):'订单已经结束，模拟回执在本次不会发生。')
  })
  // P3 · net position algebra
  function parts(old,delta){
    const close=old*delta<0?Math.min(Math.abs(old),Math.abs(delta)):0
    return {close,open:Math.abs(delta)-close,next:old+delta}
  }
  add('splitPos','沿数轴越过零点',[range('old','原仓位',-6,6,3),choice('side','操作',{sell:'卖出',buy:'买入'}),baseQty(5)],({old,side,qty})=>{
    const d=side==='sell'?-qty:qty,{close,open,next}=parts(old,d)
    return result({'平掉旧仓':close,'新开数量':open,'当前净仓':next},(old===0?'从零开仓。':!close?'同向增加。':!next?'恰好全平。':open?'穿过零点，翻向。':'原方向部分减仓。')+' 平旧和新开相加为 '+qty+'。',[],[],[['原仓',old,16],['成交方向',d,16],['新仓',next,16]])
  })
  add('weighted','按数量加权，按本笔杠杆分配',[range('p','第三笔价格',95,120,112),baseQty(1,5),range('l','第三笔杠杆',1,10,10)],({p,qty,l})=>{
    const entry=(300+p*qty)/(3+qty),margin=60+p*qty/l,profit=24+(108-p)*qty
    return result({'平均入场':round(entry),'合并保证金':round(margin),'标记 108 时浮盈亏':round((108-entry)*(3+qty))},'逐笔浮盈亏合计 '+profit+'。仓位保证金按旧有 60 加第三笔实际分配计算。假设正好按目标足额取得。',['成交','开仓名义','保证金','浮盈亏'],[['2 × 99',198,39.6,18],['1 × 102',102,20.4,6],[qty+' × '+p,p*qty,round(p*qty/l),(108-p)*qty]])
  })
  add('reducePos','把释放和盈利分开',[signed(),range('qty','平掉数量',1,2,1),range('p','实际退出价',85,115,110),markPrice(110)],({sign,qty,p,mark})=>{
    const s=sign==='long'?1:-1,paid=20*qty,profit=s*(p-100)*qty,unreal=s*(mark-100)*(3-qty)
    return result({'可用':440+paid+profit,'已实现':profit,'剩余浮盈亏':unreal},'入场 100，初始 3 枚。按当前标记估计的总权益为 '+(500+profit+unreal)+' USDT。',['步骤','可用','仓位保证金','记账合计'],[['平仓前',440,60,500],['仅释放',440+paid,60-paid,500],['含价差',440+paid+profit,60-paid,500+profit]])
  })
  add('dust','把精度缩到两位',[range('m','旧保证金',10,10.12,10.01,0.01),range('q','全平数量',0.1,1,0.3,0.01)],({m,q})=>{
    const a=Math.round(m*100),b=Math.round(q*100),product=Math.floor(a*b/100),refund=Math.floor(product*100/b)
    return result({'乘法截断后':product/100,'比例算法的尾差':(a-refund)/100,'全额退还尾差':0},refund===a?'当前输入恰好不丢位，换一组参数试试。':'尾差来自中间截断。真实系统使用更细的精度，实验放大了误差。',['策略','退回保证金','无主剩余'],[['先乘后除',refund/100,(a-refund)/100],['直接按真实值退',m,0]])
  })
  add('flip','越过零点后的新仓',[signed(),range('q','本次反向成交数量',4,9,5),range('p','成交价',85,115,110)],({sign,q,p})=>{
    const s=sign==='long'?1:-1,lock=p*q/10,paid=(p-100)*3*s,im=p*(q-3)/10
    return result({'新净仓':(3-q)*s,'新入场价':p,'本笔实现':paid},'旧仓 '+s*3+'，入场 100，旧保证金 60。普通反向单 10 倍。终局按记账核对可用与占用合计 '+(500+paid)+'。',['时点','可用','订单预留','仓位保证金'],[['预留',round(440-lock),lock,60],['旧仓结清',round(500-lock+paid),lock,0],['开新仓',round(500-lock+paid),round(lock-im),im],['余款释放',round(500+paid-im),0,im]])
  })
  add('marginTop','价格改善后的划入金额',[choice('side','开仓方向',{sell:'卖 1，成交更高',buy:'买 1，成交更低'}),range('gap','有利价差',0,20,10),range('free','预留后的可用',0,3,1,0.1)],({side,gap,free})=>{
    const p=100+(side==='sell'?gap:-gap),im=p/10,margin=Math.min(im,10+free)
    return result({'目标':im,'实际抵押':round(margin),'实际杠杆':round(p/margin,3)+' 倍'},'以委托 100、10 倍预留 10，实际按 '+p+' 成交。'+(margin<im?'最多动用可用，实际杠杆更高。':im<10?'整单结束，多余预留退回。':'目标已足额覆盖。'),['来源','USDT'],[['从预留拿',Math.min(im,10)],['从可用补',round(Math.max(0,margin-10))],['仍不足',round(im-margin)],['结束后可用',round(10+free-margin)]])
  })
  add('reduceOnly','三枚多仓能挂多少减仓？',[range('a','A 只减卖量',1,3,2),range('b','B 只减卖量',1,3,2),range('early','另有普通卖单先成交',0,3,0)],({a,b,early})=>{
    const bOk=a+b<=3,now=3-early,fit=a<=now
    return result({'B 初审':bOk?'通过':'超量','当前多仓':now,'A 到达时':fit?'可平 '+a:'不能按该量应用'},'先检查两张只减单，再让普通单抢先成交。'+(fit?'本次仅检查 A，后续 B 也要按当时仓位复核。':'账本不能以只减名义翻向，应核查先前事件与风险。'),['时刻','仓位','待平量'],[['A 登记',3,a],['B 申请后',3,a+(bOk?b:0)],['普通卖出后',now,a+(bOk?b:0)]])
  })
  add('perpAmend','重新估算活单所需金额',[range('filled','原单已成',0,9,8),range('open','新余量',1,10,3),choice('canRead','明细读取',{yes:'可用',no:'不可用'})],({filled,open,canRead})=>{
    const left=10-filled,old=round(left*10.1),next=round(open*10.1)
    return result({'正确申请':next,'误用原金额':round(101*open/left),'确认后总量':filled+open},(canRead==='yes'?'预留比例为 1.01。':'回退为新名义乘 10 基点，再加新最低保证金。')+' 假设期间无新成交。',['项目','USDT'],[['原始预留',101],['当前实际剩余',old],['立即补',round(Math.max(next-old,0))],['确认后退',round(Math.max(old-next,0))]])
  })
  add('lateFill','已终结意图的历史成交',[choice('amend','取消之前',{no:'维持原单 2',yes:'先改成 3，旧单未成交'}),range('q','同页补来的总成交',1,4,1)],({amend,q})=>{
    const cap=amend==='yes'?3:2,ok=q<=cap
    return result({'历史授权量':cap,'订单':ok&&q===cap?'全部成交':'已取消','新净仓':ok?q:0},ok?'假设身份、方向、余额都有效。'+(q<cap?'已补记成交，余量不重新挂出。':'先前所有余量都成交了，更新为全部成交。'):'累计超量，整页预检不通过，保留页前状态。')
  })
  add('project','一页预演和两次独立检查',[range('old','页前余量',1,6,3),choice('amend','页内第一条',{same:'没有改单',more:'先改为再买 5'}),range('q1','第一笔成交',1,5,2),range('q2','第二笔成交',1,5,2)],({old,amend,q1,q2})=>{
    const cap=amend==='more'?5:old,naive=q1<=old&&q2<=old,ok=q1+q2<=cap
    return result({'按原值独立检查':naive?'放行':'拒绝','按顺序预演':ok?'通过':'拒绝','最终账本余量':ok?cap-q1-q2:old},ok===naive?'这组值下两种检查的结论相同。':ok?'先确认新余量后，后续成交其实合法。':'分别不超原量，合起来已经超出授权。',['阶段','临时剩余'],[['成交前',cap],['第一笔后',q1>cap?'超量':cap-q1],['第二笔后',q1>cap?'未执行':ok?cap-q1-q2:'超量']])
  })
  add('oi','同样的成交量，不同的持仓增量',[range('a','买方成交前净仓',-5,5,0),range('b','卖方成交前净仓',-5,5,0),baseQty(2,5)],({a,b,qty})=>{
    const aa=a+qty,bb=b-qty,amount=(a,b)=>Math.abs(a)+Math.abs(b),count=(a,b)=>Number(!!a)+Number(!!b)
    return result({'成交量':qty,'绝对数量变化':amount(aa,bb)-amount(a,b),'人数变化':count(aa,bb)-count(a,b)},'仅观察这两名用户，其他对手历史可能位于别处。',['状态','买方净仓','卖方净仓','绝对值之和','人数'],[['之前',a,b,amount(a,b),count(a,b)],['之后',aa,bb,amount(aa,bb),count(aa,bb)]])
  })
  // P4 · reference observations
  const middle=values=>{
    const s=values.slice().sort((a,b)=>a-b),n=s.length
    return n?(s[Math.floor((n-1)/2)]+s[Math.floor(n/2)])/2:null
  }
  const bpDistance=(x,y)=>Math.floor(Math.abs(x-y)*10000/y+1e-9)
  add('threePrice','选对价格再算盈亏',[range('last','本地最新成交',80,110,85),range('mark','标记',80,110,99.9,0.1),range('p','若按这个价格退出',80,110,96)],({last,mark,p})=>{
    return result({'实际采用的浮盈亏':round(3*(mark-100)),'按最新误估':3*(last-100),'若退出实现':3*(p-100)},'假设指数仍为 100，多仓 3 枚、成本 100。三种数据独立输入，仅比较用途。')
  })
  add('sources','先判资格，再取中位',[range('extreme','第四家指数',95,155,150),range('age','第五家报价年龄 · 秒',0,8,8),range('n','最少来源',2,5,3),choice('shape','前两家买卖报价',{ok:'正常',one:'一家倒挂',two:'两家都倒挂'})],({extreme,age,n,shape})=>{
    const data=[99.9,100,100.1,extreme,97].map((v,i)=>({v,reason:i===4&&age>5?'已过期':(i===0&&shape!=='ok'||i===1&&shape==='two')?'买卖倒挂':''}))
    const prices=arr=>arr.map(o=>o.v)
    const first=middle(prices(data.filter(o=>!o.reason)))
    const valid=data.filter(o=>!o.reason&&bpDistance(o.v,first)<=500)
    return result({'初步中心':round(first),'最终来源数':valid.length,'可用指数':valid.length>=n?round(middle(prices(valid))):'数量不足'},'允许 5 秒以内、相对原始中心偏差不超过 500 整数基点。此处只看来源筛选。',['来源','指数','偏差 bp','结果'],data.map((o,i)=>[i+1,o.v,o.reason?'—':bpDistance(o.v,first),o.reason||(valid.includes(o)?'保留':'离群')]))
  })
  add('ema','平滑的是偏差',[range('bias','后续每轮的基差',-20,20,10),choice('start','起点',{zero:'上一轮为零',none:'没有上一轮'}),range('a','平滑系数',0.1,1,0.2,0.1)],({bias,start,a})=>{
    let m=start==='zero'?0:null
    const rows=[bias,bias,bias,0].map((b,i)=>{
      m=m===null?b:m+(b-m)*a
      return [i+1,b,round(m),round(60000+m)]
    })
    return result({'首轮 P1':rows[0][3],'回落后 P1':rows[3][3]},'指数始终为 60000，前三轮保持输入基差，第四轮回到零。'+(a===0.2?'当前是项目参数。':'手动调整后的教学参数。'),['轮次','基差','平滑值','P1'],rows)
  })
  add('medianMark','手动排列三条参考',[choice('tick','观测',{one:'首轮中点 60000',two:'紧接着移至 60010'}),range('h','距结算 · 小时',0,10,4),range('bp','费率 · 基点',-5,5,1),range('last','合约最新价',59975,60030,60001)],({tick,h,bp,last})=>{
    const first=tick==='one',bid=first?59990:60000,ask=bid+20
    const legs=[first?60000:60002,60000+6*bp*Math.min(h/8,1),middle([bid,ask,last])]
    const p=middle(legs)
    return result({'指数':60000,'标记':p,'与中位相同':legs.flatMap((x,i)=>x===p?['P'+(i+1)]:[]).join('、')},'买一 '+bid+'，卖一 '+ask+'。费率时间比例取 '+Math.min(h/8,1)+'。',['候选','数值','是否等于标记'],legs.map((v,i)=>['P'+(i+1),v,v===p?'是':'否']))
  })
  add('markGate','先看观测，再量价格',[choice('status','价格服务',{good:'正常，标记 100',none:'未配置',empty:'已配置但无结果',bad:'指数与标记偏离',stale:'年龄超过限制'}),choice('shape','委托',{limit:'普通限价',market:'普通市价',reduce:'只减仓'}),range('p','若为限价 · 价格',104.99,105.02,105,0.001)],({status,shape,p})=>{
    const skip=shape==='reduce'||status==='none',bp=bpDistance(p,100)
    const reason=skip?(shape==='reduce'?'只减仓，跳过此项':'演示模式，跳过'):status!=='good'?'行情不可用':shape==='market'?'无用户限价':bp>500?'超过带宽':'带内'
    return result({'限价偏差 bp':!skip&&shape==='limit'&&status==='good'?bp:'—','本项结果':reason},'按 500 基点比较整数偏离，示例刻度为 0.001。其他准入校验独立进行。')
  })
  add('checkpoint','这张 90 的挂单会进入待撤吗？',[range('epoch','新检查点版本 · 已有 72',71,74,73),markPrice(100),range('bp','带宽 bp',0,1200,500,50),choice('type','订单',{regular:'普通已绑定',reduce:'只减仓',unbound:'尚未绑定',vault:'接管用户'})],({epoch,mark,bp,type})=>{
    const dev=bpDistance(90,mark),sweep=epoch>72&&bp>0&&type==='regular'&&dev>bp
    return result({'检查点':epoch>72?'可写入':'旧版本','本次偏离':dev+' bp','挂单':sweep?'登记待撤':'未扫到'},epoch<=72?'版本没有严格增加，不会触发本轮清理。':!bp?'带宽为零，状态机的这条扫描分支跳过。':sweep?'这里只发起撤单，后续仍要等执行结果。':type==='regular'?'没有越过边界。':'当前类型不属于这条清理路径。')
  })
  const triggerKind=()=>choice('kind','条件',{sl:'止损',tp:'止盈'})
  add('trigger','满足阈值以后能立刻退出吗？',[signed(),triggerKind(),markPrice(94),choice('type','触发后执行',{limit:'限价卖 94 或买 111',market:'市价'}),range('peer','触发时可交易的对手价',85,115,90)],({sign,kind,mark,type,peer})=>{
    const sell=sign==='long',above=sell===(kind==='tp'),threshold=above?110:95,limit=sell?94:111
    const crossed=above?mark>=threshold:mark<=threshold,can=crossed&&(type==='market'||(sell?peer>=limit:peer<=limit))
    return result({'条件':(sell?'卖':'买')+(above?' ≥ ':' ≤ ')+threshold,'是否达到':crossed?'达到':'等待','立即成交':can?'可以':'无'},!crossed?'本次标记尚未满足。':can?'假定仓位等复核通过、对手量充足，按对手价 '+peer+' 成交。':'虽然已触发，对手价不满足限价。此处假设允许继续挂单。')
  })
  add('decision','用决定号对付并发',[choice('state','条件状态',{pending:'待触发',same:'已按同决定触发',other:'已按另一决定触发',cancel:'已取消'}),range('epoch','携带标记版本 · 账本 101',100,102,101),choice('pos','当前仓位，携带版本 42',{ok:'版本 42，多 3',old:'版本 43，多 3',small:'版本 42，多 1'})],({state,epoch,pos})=>{
    const reason=state==='same'?'复述原决定':state==='other'?'决定冲突':state==='cancel'?'原条件已取消':epoch<101?'标记版本旧':pos==='old'?'仓位版本旧':pos==='small'?'可减量不足':'创建一张待投递子单'
    const ok=state==='pending'&&epoch>=101&&pos==='ok'
    return result({'处理':reason,'新增子单':ok?1:0,'新增冻结':0},'标记 94，卖出止损阈值 95，只减 2 枚。待触发时仍需完整复核，成功时转用原有占用。')
  })
  // P5 · funding
  add('fundPair','按实际每枚差值结算',[range('d','每枚实结差值',-0.3,0.3,0.1,0.01),choice('step','先处理谁',{long:'先多头',short:'先空头'})],({d,step})=>{
    const v=round(3*d),a=round(60-v),b=round(60+v)
    return result({'多头变化':-v,'空头变化':v,'两边合计':0},'两边各持 3 枚，初始各有 60 保证金，假设资金足够。中间账户可以暂时为负。',['时刻','多头','中间账户','空头'],[['之前',60,0,60],step==='long'?['第一位',a,v,60]:['第一位',60,-v,b],['都结完',a,0,b]])
  })
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
  add('fundRate','先限幅，后折算',[range('bp','来源基点',-20,20,12),range('interest','利率基点',-3,3,2),range('h','结算间隔 · 小时',1,8,1),choice('mode','归一',{on:'按实际时长',off:'不归一（演示）'})],({bp,interest,h,mode})=>{
    const raw=bp+interest,scale=mode==='on'?h/8:1,rate=clamp(raw,-10,10)*scale
    return result({'八小时原值 bp':raw,'实际本期 bp':rate,'每枚理论差值':round(rate/100)},'上限 ±10 基点，参考价格 100。未施加累计索引的零下界。',['顺序','本期 bp','3 枚理论应计'],[['先限再折算',rate,round(rate*0.03)],['反向对照',clamp(raw*scale,-10,10),round(clamp(raw*scale,-10,10)*0.03)]])
  })
  add('fundIndex','费率变化怎样变成索引变化？',[range('old','旧累计',0,12,1),choice('basis','基准',{mark:'标记 60000',index:'指数 59000'}),range('bp','本期基点',-2,2,-1),signed()],({old,basis,bp,sign})=>{
    const raw=(basis==='mark'?6:5.9)*bp,next=round(Math.max(0,old+raw)),real=round(next-old)
    return result({'理论增量':raw,'实际增量':real,'新累计':next},'3 枚仓位恰好从旧累计开始。正数应付、负数应收。当前应计 '+round(real*(sign==='long'?3:-3))+' USDT。'+(real!==round(raw)?'本次触及零下界。':''))
  })
  add('fundMove','谁先写入基准？',[choice('mode','先发生',{partial:'先平 1 枚',scan:'后台先结，再平 1',all:'先全平',more:'先加 2 枚',flip:'先翻向至对侧 2 枚'}),signed()],({mode,sign})=>{
    const size={partial:2,scan:2,all:0,more:5,flip:-2}[mode],s=sign==='long'?1:-1,accrued=s*0.3,release={partial:1,scan:1,all:3,more:0,flip:3}[mode]*(60-accrued)/3
    return result({'正确应付':accrued,'若误用新数量':round(size*s*0.1),'退旧保证金':round(release)},'每枚本期差值 +0.1。负的应付表示应收。新开部分从当前基准起算。',['路径','应付','新基准'],mode==='scan'?[['后台先结',accrued,0.3],['后成交',0,0.3]]:[['成交先结',accrued,0.3],['后续扫描',0,size?0.3:'无活仓']])
  })
  add('chunk','按持久游标切页',[range('n','用户数',1,8,5),range('max','每块最多人数',1,5,2),choice('zero','18 号的基准',{at:'已随成交结清',old:'仍待处理'})],({n,max,zero})=>{
    const users=[7,12,18,30,45,55,62,76].slice(0,n)
    let settled=0,rows=[]
    for(let i=0;i<=n;i+=max){
      const ids=users.slice(i,i+max)
      settled+=ids.filter(k=>zero==='old'||k!==18).length
      rows.push([rows.length+1,ids.join('、')||'空页',users[Math.min(n,i+max)-1],settled,ids.length<max?'是':'否'])
    }
    return result({'扫描人数':n,'实际结算':settled,'请求块数':rows.length},'不含开始与结束命令。页刚好填满时，还需一次空页确认。',['调用','用户','游标','累计结算','已扫完'],rows)
  })
  add('resumeFunding','扫描完成和收尾完成之间',[choice('at','进程退出时',{start:'开始后',three:'块 3 后',end:'扫描完但尚未收尾',done:'有额外收尾证据'}),choice('mode','恢复策略',{next:'直接申请第 2 期',read:'先查原记录与收尾'})],({at,mode})=>{
    const scan=['start','three'].includes(at),proof=at==='done',read=mode==='read'
    const act=read?(scan?'续第 1 期块 '+(at==='three'?4:1):proof?'按计划开新期':'核对收尾证据'):(scan?'拒绝新期':'可通过未完扫描检查')
    return result({'合约期次':1,'原扫描 done':scan?'否':'是','选择':act},scan?'用原始持久化索引续做。':proof?'此处额外假设存在收尾证据。':'此处 done 只能证明扫描结束。不能略过资金费科目的核对。')
  })
  add('fundDeficit','不足额的资金费',[range('m','付款仓保证金',0,0.5,0.12,0.01),range('pool','可用保险',0,0.3,0.1,0.01)],({m,pool})=>{
    const paid=Math.min(m,0.3),cover=round(Math.min(pool,0.3-paid)),remain=round(0.3-paid-cover)
    return result({'实收':paid,'动用保险':cover,'尚待处理':remain},'收款人增加 0.30 至 2.30。只显示保险步骤，不假设其他账户一定能覆盖剩余。',['科目','结算前','保险处理后'],[['付款仓',m,round(m-paid)],['收款仓',2,2.3],['资金费账户',0,-remain],['保险池',pool,round(pool-cover)]])
  })
  // P6 · risk and liquidation
  const riskMark=(v=81)=>range('mark','标记价',75,125,v,0.1)
  const due=()=>range('due','应付资金费 · 负值为收款',-3,3,0,0.1)
  add('health','权益还够维持持仓吗？',[signed(),riskMark(),due()],({sign,mark,due})=>{
    const q=sign==='long'?3:-3,pnl=round(q*(mark-100)),equity=round(60+pnl-due),mm=round(0.03*mark)
    return result({'权益':equity,'维持要求':mm,'健康度':round(equity/mm,5)},'浮盈亏 '+pnl+'，未结应付 '+due+'。'+(equity<=mm?'健康度已不大于 1。':'尚有 '+round(equity-mm)+' 的维持缓冲。')+'这里只估值，不发强平订单。',[],[],[['权益',equity,Math.max(5,Math.abs(equity))],['维持要求',mm,Math.max(5,Math.abs(equity))]])
  })
  add('lines','比较两条价格线',[signed(),range('m','仓位抵押',10,120,60),range('r','维持率 · 百分比',0.5,5,1,0.5),due(),choice('booked','资金费',{no:'待结',yes:'已结'})],({sign,m,r,due,booked})=>{
    const s=sign==='long'?1:-1,bankrupt=100-s*(m-due)/3,stored=(100-s*(m-(booked==='yes'?due:0))/3)/(1-s*r/100)
    return result({'已存强平参考':round(stored),'含应计破产参考':round(bankrupt),'实时权益等于维持':round(bankrupt/(1-s*r/100))},'单档、入场 100、绝对数量 3。待结时存储线按旧抵押，实际入账后再更新。为便于比较，全部按未对齐的价格展示。')
  })
  const ladders={normal:[[1,95,1],[2,90,1],[5,92,1],[3,105,-1],[4,110,-1]],mixed:[[1,105,1],[2,103,1],[5,96,1],[3,99,-1],[4,97,-1]]}
  add('ladder','移动标记，沿两侧排序查找',[choice('set','已有触发线',{normal:'项目测试中的两组',mixed:'人为重叠的两侧'}),range('mark','标记价',88,112,91),range('max','最多返回人数',1,5,3)],({set,mark,max})=>{
    const list=ladders[set],hit=list.filter(([,p,s])=>(p-mark)*s>=0).sort(([a,p],[b,v])=>Math.abs(p-mark)-Math.abs(v-mark)||a-b)
    const ids=hit.slice(0,max).map(r=>r[0])
    return result({'已跨过':hit.length,'返回顺序':ids.join(' → ')||'无'},'多仓查线价不小于标记的区间。空仓相反。两侧距离相同再按用户号。',['用户','方向','线价','距离','本页'],list.map(([u,p,s])=>[u,s===1?'多':'空',p,Math.abs(p-mark),ids.includes(u)?ids.indexOf(u)+1:(p-mark)*s>=0?'超出页数':'未跨']))
  })
  add('partialLiq','从恢复目标推算建议量',[range('e','当前权益',-2,10,6,0.5),range('fraction','单次比例上限 %',5,100,100,5),range('cap','单张最大量',1,10,10),choice('step','数量步长',{unit:'1',half:'0.5'})],({e,fraction,cap,step})=>{
    const tick=step==='unit'?1:0.5,raw=Math.max(0,10-Math.max(0,e))
    const want=Math.ceil(raw/tick)*tick,max=Math.max(tick,Math.floor(Math.min(10,cap,fraction/10)/tick)*tick)
    const prop=e<=8?Math.min(want,max):0
    return result({'公式原量':raw,'对齐上限':max,'工作者提议':prop},e>8?'健康度大于 1，工作者先跳过。':'原仓 10，维持 8。按目标 1.25 估算，向上取到 '+want+'，对齐上限至少留一步。真实成交后必须再检查。',[],[],[['原始建议',raw,10],['限制后',prop,10],['若全成余量',10-prop,10]])
  })
  add('liqBudget','按合约分两批投递',[range('local','每合约上限',1,3,2),range('cell','全单元上限 · 0 关闭',0,5,0),range('n','单元名义预算 · 0 关闭',0,1200,600,100),choice('reject','第一份实际投递的决定',{ok:'接受',no:'拒绝并退回预算'})],({local,cell,n,reject})=>{
    let left=n||Infinity,count=0,total=0,first=true
    const rows=[]
    for(const [symbol,list] of [['X',[400,300,200]],['Y',[300,100]]]){
      let pending=0,refund=0
      for(const amount of list){
        const cap=pending>=local||(cell&&count+pending>=cell)
        const ok=!cap&&left>=amount
        const bad=ok&&reject==='no'&&first
        if(ok){pending++;left-=amount;first=false;if(bad)refund+=amount}
        rows.push([symbol,amount,cap?'名额用完':!ok?'额度不足':bad?'本批结束后退回':'接受',n?left:'不限'])
      }
      left+=refund;total+=pending;count+=pending-Number(refund>0)
    }
    return result({'投递决定':total,'接受决定':count,'最终剩余名义':n?left:'不限'},'表中是预订时余额。前一合约批次结束后，拒绝的额度可以供下一合约使用。',['合约','候选名义','处理','预订后预算'],rows)
  })
  add('liqGuard','保留已有减仓单的份额',[range('q','申请处置',1,6,4),range('reserved','用户已经待减',0,5,3),choice('status','仓位证据',{ok:'版本一致',old:'版本落后',busy:'另有活动强平'})],({q,reserved,status})=>{
    const reason=status==='old'?'旧仓位版本':status==='busy'?'已有活动强平':q>5?'超过整个仓位':reserved===5?'没有可用余量':''
    const accepted=reason?0:Math.min(q,5-reserved)
    return result({'可用数量':5-reserved,'正式登记量':accepted,'剩余未承诺量':5-reserved-accepted},reason||(accepted<q?'提议没有超过整仓，但需扣除已有用户挂单。':'数量通过。假设其余标记与风险条件成立，步长为 1。'))
  })
  add('liqIoc','带价格保护的强平',[signed(),range('width','保护带 · 基点',0,1000,500,25),choice('tick','价格刻度',{whole:'1',half:'0.5',cent:'0.01'})],({sign,width,tick})=>{
    const sell=sign==='long',step={whole:100,half:50,cent:1}[tick],band=Math.max(1,width),bound=89*(10000+(sell?-band:band))
    const limit=(sell?Math.floor:Math.ceil)(bound/(step*100))*step/100
    let left=5,worst='无'
    const rows=(sell?[[88,2],[84,1],[83,4]]:[[90,2],[94,1],[95,4]]).map(([p,q])=>{
      const reached=sell?p>=limit:p<=limit
      const n=reached?Math.min(q,left):0
      if(n)worst=p
      left-=n
      return [p,q,n,left]
    })
    return result({'IOC 限价':limit,'最差成交价':worst,'未成撤销':left},(sell?'多头卖出，向下取整。':'空头买回，向上取整。')+(width?'':'配置为零时本路径仍使用 1 基点。')+'连续报价 '+bound/10000+'。即使零成交，余量也不进入订单簿。',[sell?'买档':'卖档','挂量','本档成交','还差'],rows)
  })
  const rankUsers=[['a','周',11,10,100],['b','陈',12,5,30],['c','林',13,4,50]]
  add('adlRank','选择能接下 10 枚的空头',rankUsers.flatMap(([k,name,,q,m])=>[range(k+'m',name+' · 保证金',5,150,m,5),range(k+'r',name+' · 已承诺',0,q,0),choice(k+'s',name+' · 状态',{ok:'空闲',out:'正接受处置'})]),v=>{
    let left=10
    const rows=rankUsers.map(([k,name,user,q])=>{
      const profit=q*({a:100,b:101,c:94}[k]-89),rank=profit/v[k+'m'],reserved=v[k+'r']
      return {name,user,rank,profit,q:q-reserved,out:v[k+'s']==='out'}
    }).sort((a,b)=>b.rank-a.rank||b.user-a.user).map(({name,user,rank,profit,q,out})=>{
      const take=out?0:Math.min(q,left)
      left-=take
      return [name+' #'+user,profit,round(rank,4),out?'排除':q,take]
    })
    return result({'已配对提议':10-left,'仍需对手':left},'标记 89。周、陈、林分别持有 10、5、4 枚空仓，入场价为 100、101、94。实时索引反向遍历，排名相同先看较大用户号。',['候选','浮盈','浮盈 / 抵押','可用量','选中量'],rows)
  })
  add('vault','接管账户的容量与实际占用',[range('account','保险账户余额',0,160,40),range('fund','保险池读数',0,160,40),range('auction','拍卖价',89,110,99),choice('status','订单状态',{open:'已挂未成',fill:'全部成交',cancel:'全部撤销'})],({account,fund,auction,status})=>{
    const per=auction+20*(auction-89),qty=Math.min(10,Math.floor(Math.min(account,fund)*20/per))
    const transfer=qty*auction/20,used=status==='cancel'?0:transfer
    return result({'每枚预算':per/20,'最多接管':qty,'初始划款':transfer},'标记 89，最多需要 10 枚。'+(!qty?'未覆盖一步，不创建订单。':status==='fill'?'接管仓初始浮盈亏 '+(89-auction)*qty+'。':status==='cancel'?'全数退回原池。':'未成时仍需保留本金。'),['账户或视图','下单前','当前值'],[['保险账户',account,round(account-used)],['池视图',fund,round(fund-used)],['接管冻结',0,status==='open'?used:0],['接管仓抵押',0,status==='fill'?used:0]])
  })
  add('liqDelta','核对强平的三份损益',[range('due','期间应付资金费',0,40,20),range('p','真实成交价',84,105,89),range('qty','本次平仓量',1,10,10),range('fee','强平费率 · 基点',0,200,0,10)],({due,p,qty,fee})=>{
    const m=40-due,release=m*qty/10,pnl=(p-100)*qty,cost=p*qty*fee/10000,delta=round(pnl+release-cost)
    return result({'实际平仓损益':pnl,'用户强平损益':-release,'池结余':round(1000+delta)},'起始仓位 +10、抵押 40、入场 100。强平费 '+cost+'，保险池变化 '+delta+'。不计普通交易费。',['科目','决定时','结算后'],[['逐仓抵押',40,round(m-release)],['用户可用',1000,1000],['保险池',1000,round(1000+delta)]])
  })
  add('waterfall','按固定分母做一次分摊',[range('pool','可用保险',0,110,30),range('second','第二人抵押',0,50,8),range('third','第三人抵押',0,120,80)],({pool,second,third})=>{
    const insured=Math.min(100,pool),adl=Math.min(20,100-insured),base=100-insured-adl
    let left=base
    const rows=[20-adl,second,third].map((m,i)=>{
      const qty=[1,2,7][i],share=base*qty/10,take=Math.min(m,share)
      left=round(left-take)
      return [i+1,qty,m,share,take,round(m-take)]
    })
    return result({'保险承担':insured,'盈利扣款':adl,'分摊实扣':round(base-left),'未覆盖':left},'前两步完成后，固定按 '+base+' 计算份额。第一人起初有 20 抵押。假设三人都仍有仓位且不在排除名单中。',['用户','仓量','分摊前抵押','理论','实扣','余额'],rows,[['已补',100-left,100],['剩余',left,100]])
  })
  add('riskClock','相互独立的两只计时器',[range('now','距首次决定的秒数',0,120,60,5),choice('process','工作者',{same:'持续运行',boot:'第 40 秒重启'}),choice('ioc','首张强平单',{done:'第 5 秒终结',active:'始终在途'}),choice('gtc','对手单',{active:'一直未成',done:'第 30 秒终结'})],({now,process,ioc,gtc})=>{
    const restart=now>=40&&process==='boot',age=now-(restart?40:5),gone=gtc==='done'&&now>=30,active=ioc==='active'||now<5
    return result({'重试间隔':now>=60||restart?'可尝试':'仍在退避','账本活动保护':active?'仍然阻止':'已解除','对手单':gone?'已终结':age<0?'未看到':age>=60?'已到撤单条件':'已观察 '+age+' 秒'},'只评估此刻是否满足条件，假设没有发出后续动作。'+(restart?'进程重启后首次观察设在第 40 秒。':'首次观察设在第 5 秒。')+'可尝试仍要通过最新仓位和价格校验。')
  })
  // P7 · routing, recovery, read isolation
  add('bindingPage','刷新一个单元的绑定记录',[range('watermark','已退出窗口的最高流水',10,20,15),range('cursor','本地原有流水 11 至',11,20,16),range('page','本次页长',1,10,3)],({watermark,cursor,page})=>{
    const next=Math.min(20,Math.max(watermark,cursor)+page),seq=Array.from({length:10},(_,i)=>11+i)
    return result({'移除旧项':Math.min(watermark,cursor)-10,'新取条数':next-Math.max(watermark,cursor),'本地进度':next},'账本此时写到 20。为便于观察，这里只取一页，真实路由会继续读取尚未取完的页。',['绑定流水','引擎序号','原有缓存','本轮后'],seq.map(n=>[n,36+n,n<=cursor?'有':'无',n<=watermark?(n<=cursor?'淘汰':'已出窗'):n<=cursor?'保留':n<=next?'新取':'还没读']))
  })
  add('roleRoute','同一事件如何入两本账',[choice('cells','归属',{two:'跨单元',one:'都在甲'}),choice('side','主动方',{buy:'买',sell:'卖'}),choice('error','被动本地方向',{ok:'和主动相反',err:'误记为相同'})],({cells,side,error})=>{
    const cross=cells==='two',s=side==='buy'?1:-1,d=n=>n>0?'买':'卖'
    return result({'完整成交事件':cross?0:1,'单边指令':cross?2:0,'两方检查':error==='ok'?'通过':'方向冲突'},error==='err'?(cross?'乙拒绝，甲可能已经成功，需要对账。':'同一完整事件的校验不通过，不能把它当作已结算。'):'两条明细的成交增量合计为 0，成交费用合计 0.16。表中展示事件的本方经济含义。',['单元','序号','角色','期望方向','本地记录','费用'],[['甲',90,'主动',d(s),d(s),0.12],[cross?'乙':'甲',52,'被动',d(-s),d(error==='err'?s:-s),0.04]])
  })
  add('pageFence','观察游标何时会掩盖新成交',[choice('style','本地第一段游标',{local:'本段尾 1',early:'误写整页尾 3'}),choice('fence','最终空指令',{yes:'保留',no:'删除'})],({style,fence})=>{
    const bad=style==='early',align=fence==='yes',a=align||bad?3:2,c=align?3:0
    return result({'甲是否结算第 2 件':bad?'否':'是','甲乙丙最小进度':Math.min(a,c)},bad?'甲写得过早。后续的空指令不能修复已被跳过的成交。':align?'三地都留下页边界，仓位变化也完整。':'丙一直停在旧位置。甲同样缺少这页的最终确认。',['经过','甲','乙','丙','说明'],[['第 1 件',bad?3:1,0,0,'只在甲'],['第 2 件',bad?3:2,0,0,bad?'误跳过':'甲内成交'],['第 3 件',bad?3:2,3,0,'只在乙'],['本页结束',a,3,c,align?'对齐页尾':'未对齐']])
  })
  add('resumePage','跨单元重启判断',[choice('b','乙保存的进度',{old:'仍是 100',written:'已写 120，丢回复',empty:'从来没有'}),choice('gate','保护状态',{open:'均正常',closed:'乙已只减仓'}),choice('window','按起点续读',{live:'仍可拉取',gone:'需要的游标已过期'})],({b,gate,window})=>{
    const start=b==='old'?100:120,reason=gate==='closed'?'发现保护，保持停止':window==='gone'?'超窗，尝试逐单元保护':b==='empty'?'须核实首次上线边界':start===120?'直接继续后续页':'跳甲，补乙'
    return result({'甲已存':120,'乙已存':b==='empty'?'空':b==='written'?120:100,'代码选起点':start,'建议动作':reason},b==='empty'?'取最小时过滤了空值。这不证明乙没有更早的入账义务。':'只重放原事件。跳过已经确认的单元，检查本地已见凭据。')
  })
  add('readCost','阅读预算的三道门',[choice('query','读取类型',{page:'风险列表',account:'账户',user:'两页用户状态',binding:'绑定页'}),range('rows','页上限 · 复合读两页相同',1,8192,4096),range('n','现有在途个数',0,4,2),range('used','现有在途权重',0,80,10),range('sec','当前秒已用',0,100,50)],({query,rows,n,used,sec})=>{
    const bounded=Math.min(rows,{page:4096,binding:8192,user:256,account:0}[query]),units=1+Math.ceil(bounded/64)*(query==='user'?2:1)
    const why=n>=4?'并发个数':used+units>80?'在途权重':sec+units>100?'窗口累计':''
    const work=why?0:units
    return result({'计费页长':bounded||'点读','权重':units,'结果':why?'拒绝 · '+why:'通过'},'现有占用分别作为各检查的输入快照。'+(why?'本次未获许可，临时占用全部归还。':'结束后退还在途占用，保留本秒用量。'),['检查','原有','申请后','请求结束','上限'],[['在途数',n,n+Number(!why),n,4],['在途权重',used,used+work,used,80],['窗口累计',sec,sec+work,sec+work,100]])
  })
  add('readFloor','副本能否立即回答？',[range('floor','客户端最后已见序号',0,80,72),range('node','当前节点进度',65,80,70),range('delta','最多两秒内继续应用',0,8,1),choice('leader','重定向信息',{known:'有可用地址',lost:'暂时无领导'})],({floor,node,delta,leader})=>{
    const now=node>=floor,enough=node+delta>=floor
    return result({'当前还差':Math.max(0,floor-node),'动作':now?'直接通过':enough?'等待追上':leader==='known'?'重定向':'报告暂不可用'},'仅演示普通读的最低进度检查。'+(enough?'达到下限后才返回。':'新的接收节点仍需要核对下限。')+'不对其他单元或更晚写入做保证。')
  })
  add('snapshotGate','两层恢复门槛',[choice('version','永续磁盘格式',{v9:'v9',v8:'v8',v6:'v6',v5:'v5'}),choice('crc','文件内容校验',{ok:'匹配',bad:'失败'}),choice('open','旧卖单 2 枚',{yes:'仍在等待',no:'已彻底撤掉'}),choice('rebuilt','运行时索引',{yes:'已重建',no:'假设遗漏'})],({version,crc,open,rebuilt})=>{
    const valid=version!=='v5'&&crc==='ok',yes=open==='yes'
    return result({'文件入口':!valid?'拒绝':version==='v9'?'直接读取':'迁移读取','应再可卖':valid?(yes?3:5):'未知','新卖 4':!valid||rebuilt==='no'?'暂不服务':yes?'拒绝':'通过'},!valid?'文件入口未通过，不继续用内容推理。':rebuilt==='no'?'缺少索引是故意注入的错误。索引为空可能被误读成没有预留，验收应拦住。':'假定仅有一个 +5 多仓且其他检查通过。')
  })
  // D1 · independent transfer exercise using Y instead of X
  const yAsk=[[48,2],[51,1],[52,4]]
  add('blueRules','输入检查器 · Y 市场',[choice('market','产品',{spot:'现货',perp:'永续'}),range('p','限价',46,54,51,0.5),range('q','委托枚数',0.5,6,4,0.5),range('cash','可用 USDT',0,500,500),choice('target','发送目标',{ok:'对应市场',bad:'另一产品'})],({market,p,q,cash,target})=>{
    const perp=market==='perp',need=round(p*q/(perp?5:1))
    const error=target!=='ok'?'目标不符':!Number.isInteger(p)?'价格刻度':!Number.isInteger(q)?'数量步长':perp&&Math.abs(p-50)>2.5?'价格带':need>cash?'可用不足':''
    return result({'设计结论':error?'拒绝 · '+error:'受理','真正预留':error?0:need,'可用剩余':error?cash:round(cash-need)},'模拟从零仓位买入，5 倍示例，假定无费且其他检查正常。这里的价格带是练习准入规则。')
  })
  add('owners','谁有最终写入权？',[choice('fact','需要记录的事实',{cash:'锁住 204',order:'谁排前面',profit:'已实现盈亏',display:'外显盘口',proposal:'标记提议'}),choice('who','写入者',{ledger:'产品账本',engine:'目标引擎',feed:'行情投影',worker:'标记工作者',api:'下单入口'})],({fact,who})=>{
    const [id,note]={cash:['ledger','占用需要与业务单和待办共同持久化。'],order:['engine','接收顺序必须在同一目标内一致。'],profit:['ledger','取决于旧仓、真实成交和资金费。'],display:['feed','外显副本可以从快照修复，权威排队顺序仍由引擎决定。'],proposal:['worker','采集与估算在账外。正式决定还需账本接受。']}[fact]
    return result({'写入边界':id===who?'可行':'需要调整'},note)
  })
  add('requestKeys','同一次委托还是新的一次？',[choice('user','已认证身份',{same:'小林',other:'另一用户'}),choice('key','客户端请求键',{same:'原来的 K',other:'新的 J'}),range('q','本次请求数量',1,6,4),range('left','原单当前余量',0,4,1),choice('tif','本次有效期',{same:'原来的可挂',other:'改成立即撤余'})],({user,key,q,left,tif})=>{
    const fresh=user!=='same'||key!=='same',conflict=q!==4||tif!=='same'
    return result({'结果':fresh?'新下单':conflict?'冲突':'原订单','额外占用':fresh?q*51:0},fresh?'新身份按 51 重新预留。':conflict?'已有相同键，但初始条款不同。不能当作改单。':'比较最初的 4 枚，而非当前的 '+left+' 枚。'+(left?'返回已有进度。':'返回已有终态。'))
  })
  add('blindBook','毕业盘口 · 复演买入 Y',[range('p','限价',47,53,51),range('q','数量',1,9,4),timeInForce()],({p,q,tif})=>{
    const m=match(q,p,tif,yAsk)
    return result({'成交 Y':m.qty,'实际金额':m.total,'排队量':m.rest,'撤销量':m.cancel},m.rejected?'整张拒绝。四项均为零，另记拒绝数量 '+q+'。':'累计均价 '+round(m.total/m.qty)+'。表中只展示卖侧。FOK 与只挂单为扩展思考。',['卖价','原有 Y','成交 Y','金额','卖余'],m.rows)
  })
  add('journalY','从零费账本切到收费账本',[range('step','步骤 · 受理到撤余',1,4,3),choice('fee','费率',{free:'零费',charge:'买 10 卖 5 基点'}),choice('refund','第 4 步的退款方案',{all:'退真实未用',wrong:'错误地只退 51'})],({step,fee,refund})=>{
    const paid=fee==='charge',f=Number(paid),hold=paid?204.21:204,total=step<2?0:step===2?96:147,buyer=round(total*(1+f/1000))
    const left=round(hold-buyer),back=step!==4?0:refund==='all'?left:51,cash=round(500-hold+back),locked=round(left-back)
    const a=step>=2?round(96*(1-f/2000)):0,b=step>=3?round(51*(1-f/2000)):0,fees=round(total*f*0.0015)
    return result({'买方已支付':buyer,'本次退还':back,'无人认领':step===4?locked:0},step===4&&locked?'金额相加仍正确，但终态已无订单认领冻结。':'各方合计 500。中途仍在等待时，剩余订单占用仍有归属。',['USDT 账户','可用','冻结'],[['小林',cash,locked],['甲',a,0],['乙',b,0],['费用',fees,0],['合计',round(cash+a+b+fees),locked]])
  })
  add('riskY','两次标记与清算差额',[range('mark','标记价',35,43,40),range('p','拟成交价',30,45,38),range('pool','保险池余额',0,25,20)],({mark,p,pool})=>{
    const e=round(29.1+3*(mark-49)),mm=round(mark*3/100),floor=Math.floor(mark*95/100)
    const ok=e<=mm&&p>=floor,delta=round(3*(p-49)+29.1)
    return result({'逐仓权益':e,'维持要求':mm,'最低保护价':floor,'处理后池余额':ok?round(Math.max(0,pool+delta)):'未处置'},e>mm?'不满足处置条件。':p<floor?'低于卖出限价，没有这笔成交。':'假定全部成交，用户结算 −29.1，真实损益 '+3*(p-49)+'，池应变动 '+delta+'。还要转交 '+round(Math.max(0,-delta-pool))+'。',[],[],[['权益',e,15],['维持要求',mm,15]])
  })
  add('auditY','四条独立的审计结论',[range('unclaimed','现货终态后无主冻结',0,8,6),choice('receipt','事件 110 的乙侧凭据',{lost:'进度 120 仍待核',slow:'进度 100 未赶到',ok:'找到且金额正确'}),range('custody','托管 USDT',150,225,170),choice('inflight','观测间划转',{none:'无，时点可比',work:'有一份 30 待查'})],({unclaimed,receipt,custody,inflight})=>{
    const gap=custody-200,pending=inflight==='work'
    const rows=[['逐资产总和','本例已知为零',true],['冻结归属',unclaimed?'追查 '+unclaimed+' 的明细':'通过',unclaimed===0],['跨单元凭据',receipt==='lost'?'查保留与档案':receipt==='slow'?'等候追赶':'通过',receipt==='ok'],['托管支持',pending?'核实方向并重新取数':gap>=0?'当前足额':'需要保护',!pending&&gap>=0]]
    return result({'需跟进项':rows.filter(r=>!r[2]).length,'托管减负债':gap},'负债固定为 200。差额独立保留，不能用尚未证明的转账给它强行调平。',['尺子','动作'],rows.map(r=>r.slice(0,2)))
  })
  add('capacityY','停机窗口与追赶能力',[range('factor','每请求平均事件数',1,5,2.4,0.1),range('pause','停止秒数',0,60,18),range('speed','恢复后每秒处理事件',1000,35000,16000,500),range('backlog','原有未读事件',0,200000,0,1000)],({factor,pause,speed,backlog})=>{
    const input=Math.round(5000*factor),waiting=backlog+input*pause,space=262144-waiting,net=speed-input
    return result({'预计积压':waiting,'剩余条数':space,'净消化 / 秒':net,'预计追平':space<=0?'先核对窗口':!waiting&&net>=0?'已追平':net<=0?'无法追平':round(waiting/net,3)+' 秒'},'按每秒 '+input+' 条输入。'+(space>0?'继续完全不消费约 '+round(space/input,2)+' 秒时触及边界。':'可能缺历史。以引擎的有效书签判定为准。'),[],[],[['停机后积压',waiting,Math.max(262144,waiting)],['保留窗口',262144,Math.max(262144,waiting)]])
  })
  // R0 · map source-level representations to observable results
  add('readOrder','从构造序号到实际排序身份',[range('given','构造时填入的序号',0,12,7),range('next','引擎当前下一序号',0,12,2),range('id','两单相同的客户编号',0,50,7)],({given,next,id})=>result({'排队项':2,'撤走首单后余下序号':next+1},'两张同价买单进入同一个簿。即使客户编号相同，实际序号仍然分别分配。',['订单','客户 id','构造序号','执行序号'],[['先来',id,given,next],['后来',id,given,next+1]]))
  add('readResult','把业务结果翻译成字段',[range('n','可成交卖量',0,3,0),timeInForce()],({n,tif})=>{
    const m=match(3,100,tif,[[100,n]]),opt=x=>x?'Some('+x+')':'None'
    return result({'fills 长度':Number(m.qty>0),'resting':opt(m.rest),'cancelled':opt(m.cancel),'rejected':m.rejected?'Some(原因)':'None'},m.rejected?'整单拒绝，未对挂单做成交扣减。':'本方成 '+m.qty+'，留 '+m.rest+'，撤 '+m.cancel+'。一档至多一张对手单。')
  })
  add('testIOC','修改测试中的一个输入',[range('qty','IOC 买入枚数',1,12,10),range('p','买方限价',99,103,102)],({qty,p})=>{
    const m=match(qty,p,'IOC',[[100,2],[101,3],[102,4]])
    return result({'成交笔数':m.rows.filter(r=>r[2]).length,'cancelled':m.cancel?'Some('+m.cancel+')':'None','卖侧还剩':9-m.qty},'只有原来的特定输入才应该原样通过全部数字断言。改变输入后先写新的期望。',['价位','成交','剩余'],m.rows.map(r=>[r[0],r[2],r[4]]))
  })
  add('traceUnits','限价换算前后的字段',[range('quote','原始计价预算',25,1500,1000,25),range('p','限价',50,150,100),choice('step','手数',{whole:'1',tenths:'0.1',cent:'0.01'})],({quote,p,step})=>{
    const scale={whole:1,tenths:10,cent:100}[step],n=Math.floor(quote*scale/p)/scale
    return result({'requested_volume':quote,'理论数量':round(quote/p),'执行量':n||'拒绝'},n?'原要求始终为 Quote，执行数量改记 Base。假设其他条件合法。':'向下对齐后不足一手，不能留下零量订单。')
  })
  add('pegOrdinals','事件序位 · 用一次起点还是两次偏移？',[range('normal','第 4 张原有输出数',0,4,1),range('extra','追加跟价更新数',0,4,1),choice('mode','分配方式',{both:'本版两处加长度',once:'设计目标 · 只计一次'})],({normal,extra,mode})=>{
    const rows=Array.from({length:3},(_,i)=>['前置挂单',i,i])
    for(let i=0;i<normal;i++)rows.push(['第四张原有',3+i,3+i])
    for(let j=0;j<extra;j++)rows.push(['追加跟价',3+normal+j,3+normal+j+(mode==='both'?normal:0)])
    rows.push(['下一张挂单',3+normal+extra,3+normal+extra])
    const seq=rows.map(r=>r[2]),gaps=rows.filter((r,i)=>i&&r[2]!==seq[i-1]+1).length
    return result({'输出条数':seq.length,'不同序位':new Set(seq).size,'非连续转移':gaps},'只有 1 条原有输出和 1 条追加改价的情形用仓库样例实测。其他组合是单独演算事件编号公式。',['来源','预期','计算值'],rows)
  })
  add('tierObserved','把准入和真实入仓并排检查',[range('limit','唯一覆盖档最大倍数',1,20,5),range('lev','订单申请倍数',1,20,10),choice('submit','提交给账本的金额',{enough:'按档位足额提交',lower:'仅按申请倍数提交'})],({limit,lev,submit})=>{
    const gate=300/Math.min(limit,lev), target=300/lev, reserve=submit==='enough'?gate:target,ok=reserve>=gate
    return result({'准入最低':round(gate),'订单预留':ok?round(reserve):'拒绝','实际入仓':ok?round(target):'未成交','最终可用':round(500-(ok?target:0))},'单一覆盖档，名义 300，同价整单成交，零费用。'+(!ok?'可用 500 仍会因申请额偏低被拒。':target===gate?'两个时点相同。':'成交使用订单上的杠杆，终态退还 '+round(reserve-target)+'。这是跟踪当前实现的观察实验。'),['时点','可用','订单占用','仓位抵押'],ok?[['准入后',round(500-reserve),round(reserve),0],['全部成交后',round(500-target),0,round(target)]]:[['拒绝后',500,0,0]])
  })
  add('feeFirst','卖得更贵，保证金够吗？',[range('p','卖出执行单价',100,120,110),range('fee','事件指定的手续费',0,5,1),range('available','预留后的可用金额',0,110,0)],({p,fee,available})=>{
    const need=p*5,held=500-fee,extra=Math.min(need-held,available),taken=held+extra
    return result({'目标保证金':need,'实际保证金':taken,'目标减实际':need-taken,'实际杠杆':round(50*p/taken,3)+' 倍'},'50 枚，申报价 100，十倍，预留 500。假设可以成交且费用由事件给定。先付费用，再划抵押，最后从可用补到资金所允许的数额。',['时刻','可用','订单预留','仓位抵押','费用'],[['预留后',available,500,0,0],['扣费',available,held,0,fee],['分配后',available-extra,0,taken,fee]])
  })
  add('decisionOwners','两名候选的一轮决定',[choice('batch','两名用户仓位更新',{together:'同一页记录为 41',apart:'分两次更新为 41、42'}),choice('epoch','第二个申请的观测',{same:'相同版本 1',next:'新观测版本 2'}),choice('key','业务标识输入',{source:'当前代码',design:'设计对照，加上用户'})],({batch,epoch,key})=>{
    const a=['合约 1',41,1],b=['合约 1',batch==='together'?41:42,epoch==='same'?1:2]
    if(key==='design'){a.push('用户 8');b.push('用户 9')}
    const conflict=a.join('/')===b.join('/')
    return result({'第 1 人':'登记','第 1 人重发':'复述结果','第 2 人':conflict?'决定冲突':'可独立登记'},'表里直接展示业务输入。假设两人均满足处置条件、版本真实且没有其他活动决定。'+(conflict?'相同输入产生相同决定号，账本继续核对用户。':'已可按业务输入区分。'),['用户','决定号所用字段'],[[8,a.join(' · ')],[9,b.join(' · ')]])
  })
  // Additional chapter models are registered below.
  globalThis.TradingModels=models
})()
