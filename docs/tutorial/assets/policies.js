// Small executable specifications for the design stage. Each fixture's expected observations
// were worked out separately by hand. Policy choices affect the simulated transitions, never the oracle.
;(() => {
  'use strict'
  const parts=[]
  const num=n=>String(Math.round(n*1e8)/1e8).replace('-','−')
  const byline=(name,input,lesson,why,data,expected)=>({name,input,lesson,why,data,expected})
  const values=(...args)=>args.map(v=>typeof v==='number'?num(v):v)
  const actor=i=>'甲乙丙丁'[i]
  const book=(name,orders,q,limit,lesson,why,...expected)=>byline(name,
    '卖单按到达顺序为 '+orders.map(([p,n],i)=>actor(i)+' '+n+' 枚 × '+p).join('、')+'。随后限价 '+limit+' 买 '+q+' 枚。',
    lesson,why,{orders,q,limit},values(...expected))
  parts.push({
    key:'book',title:'撮合',draft:'D1.4',
    goal:'普通限价买单按价格、时间依次找卖家，取挂单价。能够继续就继续，不能成交的余量排队。假定卖家彼此独立，没有费用。',
    labels:['逐笔对手','成交数量','花费 USDT','仍在簿上'],
    decisions:[
      ['先找谁',['先到先服务，跨价也一样','按卖价升序分档','每轮扫描找最低卖价']],
      ['同价怎样排',['数量大的在前','后来者在前','保持原接收顺序']],
      ['以谁的价格成交',['被动卖家的报价','主动买家的限价','两价中点向上取整']],
      ['什么时候停止',['成交第一笔就停','每一笔都检查余量与限价','只在数量耗尽或空簿时停']]
    ],
    start:[0,2,1,0],
    experiments:[
      book('晚来的低价',[[50,1],[48,1]],1,50,'E1.2','还没比到同价时间，48 就已胜出。排序建档与逐轮扫描都能得到乙。','乙',1,48,0),
      book('同价大单插队',[[48,1],[48,3]],1,48,'E1.2','数量更大不改变时间资格。即使成交量和金额完全相同，也要单查对手身份。','甲',1,48,0),
      book('限价留下的差额',[[46,2]],2,51,'E2.1','51 是上限。两枚都按 46，实际支付 92。','甲',2,92,0),
      book('两笔后遇到高价',[[48,2],[51,1],[52,4]],4,51,'D1.4','先成两枚，再一枚，花 96 + 51。第三位要 52，留一枚买单。','甲 → 乙',3,147,1),
      book('第一档就太贵',[[52,1],[55,2]],2,51,'E1.1','出价达不到最低卖价，交易小票应为空，原量留在买侧。','无',0,0,2),
      book('三张同价单',[[49,1],[49,2],[49,4]],4,49,'R1.3','按 1、2、1 的次序成交。最后一张卖单还有 3 枚，买单不再留量。','甲 → 乙 → 丙',4,196,0)
    ],
    compute([priority,tie,pricing,stop],{orders,q,limit}){
      const live=orders.map(([price,qty],id)=>({price,qty,id}))
      const queue=(a,b)=>(tie===0?b.qty-a.qty:tie===1?b.id-a.id:0)||a.id-b.id
      if(priority===1)live.sort((a,b)=>a.price-b.price||queue(a,b))
      let left=q,cost=0
      const fills=[]
      while(left&&live.length){
        let j=0
        if(priority===2){
          for(let i=1;i<live.length;i++){
            const a=live[i],b=live[j]
            if(a.price<b.price||a.price===b.price&&queue(a,b)<0)j=i
          }
        }else if(priority===0){
          for(let i=1;i<live.length;i++)if(live[i].price===live[j].price&&queue(live[i],live[j])<0)j=i
        }
        const order=live[j]
        if(stop!==2&&order.price>limit)break
        const n=Math.min(left,order.qty)
        const p=[order.price,limit,Math.ceil((order.price+limit)/2)][pricing]
        fills.push([actor(order.id),n,p])
        cost+=n*p
        left-=n
        order.qty-=n
        if(!order.qty)live.splice(j,1)
        if(stop===0)break
      }
      const desc=fills.map(([seller,n,p])=>seller+' '+n+' × '+p).join('、')||'没有成交小票'
      return {actual:values(fills.map(f=>f[0]).join(' → ')||'无',q-left,cost,left),
        notes:[desc,desc+'。逐笔加总成交量。',desc+'。先逐笔乘，再相加。','买 '+q+' − 成 '+(q-left)+' = 剩 '+left+'。还要检查有无应当继续成交的对手。']}
    }
  })

  const spot=(name,wallet,quote,limit,qty,bp,legs,end,lesson,why,...expected)=>byline(name,
    '可用 '+wallet+'，刚才看见 '+quote+'。以 '+limit+' 买 '+qty+' 枚，买方付 '+bp+' 基点。'+
    (legs.length?'给定成交 '+legs.map(([q,p])=>q+' 枚 × '+p).join('、')+'。':'无成交。')+
    (end?'已收到终态。':'未收到终态。'),lesson,why,{wallet,quote,limit,qty,bp,legs,end},values(...expected))
  parts.push({
    key:'spot',title:'现货',draft:'D1.5',
    goal:'按限价和最大买方费用预留，预留向上取到分。按实际成交支付，卖方免费。价格改善留到终态再退。每笔示例的实际费用均精确到分。负数是方案产生的缺口，真实系统应阻止透支。',
    labels:['初始预留','买方可用','订单冻结','卖方实收','收费账户'],
    decisions:[
      ['预留依据',['屏幕报价 × 数量','买限价 × 数量，不计费','买限价 × 数量，加费用上限']],
      ['付给卖方多少',['成交量 × 买限价','每张成交小票的实际金额']],
      ['买方费用给谁',['只扣买方，不记收方','从卖方货款里另扣给收费户','从买方占用转入收费户']],
      ['什么时候退款',['终态时退订单的所有余额','终态时只退未成量 × 限价','有一笔成交就把剩余全部退回']]
    ],
    start:[1,1,0,1],
    experiments:[
      spot('第一笔之后',500,99,102,3,0,[[2,99]],false,'S4.3','306 减 198 剩 108。还有一枚需留 102，另有 6 是价格改善。',306,194,108,198,0),
      spot('撤余也要退差价',500,48,51,4,0,[[2,48],[1,51]],true,'D1.5','204 减 147 剩 57。只退 1 × 51 会留下无主冻结 6。',204,353,0,147,0),
      spot('费用留够一分',500,100,102,3,10,[[2,100]],false,'S2.2','0.306 向上取成 0.31。已付 200 和 0.20，冻结还应有 106.11。',306.31,193.69,106.11,200,.2),
      spot('收费也要有人收',500,99,102,3,10,[[3,100]],true,'S4.2','成交共 300，按 10 基点收买方 0.30。卖方仍应收满 300。',306.31,199.7,0,300,.3),
      spot('只够本金',306,99,102,3,10,[],false,'S2.2','下单前可用低于 306.31。没有合格预留，因此这次申请不应改变钱包。','拒绝',306,0,0,0),
      spot('零成撤单',500,50,51,4,0,[],true,'S3.4','没有成交，收到明确终态后整笔释放 204。',204,500,0,0,0)
    ],
    compute([reserve,pay,fees,release],{wallet,quote,limit,qty,bp,legs,end}){
      const p=reserve===0?quote:limit
      const amount=p*qty*100,buffer=reserve===2?Math.ceil(amount*bp/10000):0
      const hold=amount+buffer,admitted=wallet*100>=hold
      const n=admitted?legs.reduce((s,[q])=>s+q,0):0
      const gross=admitted?legs.reduce((s,[q,v])=>s+q*(pay===0?limit:v)*100,0):0
      const fee=admitted?Math.round(legs.reduce((s,[q,v])=>s+q*v,0)*bp/100):0
      const buyerFee=fees===1?0:fee
      const received=gross-(fees===1?fee:0)
      const left=(admitted?hold:0)-gross-buyerFee
      const refund=!admitted?0:release===1&&end?(qty-n)*limit*100:end||release===2&&n?Math.max(0,left):0
      const available=wallet*100-(admitted?hold:0)+refund
      const credited=fees===0?0:fee
      const fmt=v=>num(v/100)
      return {actual:values(admitted?hold/100:'拒绝',available/100,(left-refund)/100,received/100,credited/100),
        notes:[p+' × '+qty+' + '+fmt(buffer)+' = '+fmt(hold)+'。可用 '+wallet+'，'+(admitted?'已接受。':'不足，拒绝。'),
          wallet+' − '+(admitted?fmt(hold):'0')+' + 退回 '+fmt(refund)+' = '+fmt(available),
          (admitted?fmt(hold):'0')+' − 付货款 '+fmt(gross)+' − 买方费 '+fmt(buyerFee)+' − 退回 '+fmt(refund),
          '货款 '+fmt(gross)+'，其中从卖家扣 '+fmt(gross-received)+'。','按实际成交应收 '+fmt(fee)+'，本方案入账 '+fmt(credited)+'。']}
    }
  })


  const position=(name,old,entry,collateral,change,p,lev,lesson,why,...expected)=>byline(name,
    '原仓 '+num(old)+'，均价 '+entry+'，抵押 '+collateral+'。按 '+p+(change>0?' 买 ':' 卖 ')+Math.abs(change)+' 枚，本笔 '+lev+' 倍。',
    lesson,why,{old,entry,collateral,change,p,lev},values(...expected))
  parts.push({
    key:'position',title:'仓位',draft:'D1.6',
    goal:'线性单向净仓。先平旧仓再开新仓。仓位抵押按比例释放，追加敞口用本笔杠杆。忽略费用及资金费，假定可用充足，不做分档和舍入。',
    labels:['平掉几枚','新增几枚','最后净仓','新均价','已实现盈亏','仓位抵押'],
    decisions:[
      ['反向成交先平多少',['旧仓和成交量中较小的','平掉整个旧仓','把本次成交都算作平仓']],
      ['同向加仓均价',['取最近一笔的价格','两次价格简单平均','按各自数量加权']],
      ['谁决定平仓盈亏的方向',['这笔订单的买卖方向','被平掉的旧仓方向','固定用本笔价减入场价']],
      ['剩余仓位抵押',['按本次杠杆重算全仓','留原仓对应份额，再加新开所需','旧抵押不释放，只补开仓部分']]
    ],
    start:[0,1,1,0],
    experiments:[
      position('不同杠杆加仓',2,99,39.6,1,102,10,'P3.2','两枚 99 和一枚 102 的均价是 100。旧 39.6 加新 10.2，保留 49.8。',0,1,3,100,0,49.8),
      position('减多但不清空',3,100,60,-1,110,5,'P3.3','平掉一枚兑现 10，剩两枚仍按 100 入场。旧抵押只保留三分之二。',1,0,2,100,10,40),
      position('低价回补空头',-2,60,24,1,55,5,'P1.2','买入是为了还掉一枚空头。先前以 60 卖，55 回补，盈利 5。',1,0,-1,60,5,12),
      position('多仓翻成空仓',3,100,60,-5,90,5,'P3.5','前三枚结旧仓亏 30，后两枚开空，重新以 90 为入场，抵押 36。',3,2,-2,90,-30,36),
      position('最后一枚全平',-1,101,20.2,1,98,5,'P3.4','净仓清零，所有抵押都释放。没有一条仍在使用均价 101 的仓位。',1,0,0,'无',3,0),
      position('追加空头',-1,60,12,-3,64,4,'P3.2','空头按绝对数量加权，均价为 63。抵押为 12 + 192 ÷ 4。',0,3,-4,63,0,60)
    ],
    compute([offset,average,direction,margin],{old,entry,collateral,change,p,lev}){
      const before=Math.abs(old),qty=Math.abs(change),same=old*change>=0
      const close=same?0:[Math.min(before,qty),before,qty][offset]
      const keep=before-close,opened=qty-close,after=old+change
      const note=[same?'同向，无须先平。':'旧仓 '+before+'，反向来了 '+qty+'，先划出 '+close+'。',qty+' − '+close+' = '+num(opened),num(old)+' + ('+num(change)+') = '+num(after)]
      if(keep<0||opened<0){
        const stop=keep<0?'旧仓已被超额平掉，停止更新。':'平掉的数量超过了成交量，停止更新。'
        return {actual:values(close,'已停止','已停止','已停止','已停止','已停止'),notes:[note[0],stop,stop,stop,stop,stop]}
      }
      const weight=(entry*keep+p*opened)/(keep+opened||1)
      const next=!after?'无':!keep?p:!opened?entry:[p,(entry+p)/2,weight][average]
      const side=[Math.sign(change),Math.sign(old),1][direction]
      const pnl=side*(p-entry)*close
      const oldPart=before?collateral*keep/before:0,newPart=opened*p/lev
      const claim=margin===0?Math.abs(after)*(next==='无'?0:next)/lev:(margin===1?oldPart:collateral)+newPart
      note.push(!after?'没有剩余仓位。':!keep?'新开部分从本次成交价起算。':!opened?'只减仓，旧均价仍保留。':keep+' 枚原价 '+entry+' 与 '+opened+' 枚新价 '+p+' 按所选规则合并。',
        '方向 '+num(side)+' × ('+p+' − '+entry+') × 平仓量 '+close+' = '+num(pnl),
        margin===0?'对整份新仓使用本次 '+lev+' 倍。':'旧抵押保留 '+num(margin===1?oldPart:collateral)+'，新开增加 '+num(newPart)+'。')
      return {actual:values(close,opened,after,next,pnl,claim),notes:note}
    }
  })

  const risk=(name,qty,entry,margin,fee,last,mark,exit,pool,lesson,why,...expected)=>byline(name,
    '仓 '+num(qty)+'，入场 '+entry+'，抵押 '+margin+'，结算资金费 '+num(fee)+'。最新成交 '+last+'，标记 '+mark+'。如强平，按 '+exit+' 全平。池有 '+pool+'。',
    lesson,why,{qty,entry,margin,fee,last,mark,exit,pool},values(...expected))
  parts.push({
    key:'risk',title:'风险',draft:'D1.6',
    goal:'资金费为正表示支付，负表示收取。先结清，再按标记计算逐仓权益。权益不高于当前名义的 1% 时执行本题给定的全平。未占用钱包另有 440。保险池承接强平差额，余额不足转下一层。忽略其他费用和在途单。',
    labels:['估值价格','逐仓权益','维持要求','处置','用户强平实现','保险余额','下层缺口'],
    decisions:[
      ['估值用哪个价格',['最近成交价格','独立标记价格']],
      ['用什么承担损失',['逐仓抵押先结资金费','用结算前的逐仓抵押','结清资金费再加未占用钱包']],
      ['用哪个金额算维持要求',['初始名义','当前估值的绝对名义','当前仓位抵押']],
      ['强平损益怎样记',['实际价差全归用户','只向保险池收取缺口，盈余丢弃','用户承担释放的抵押，差额双向记入池']]
    ],
    start:[0,1,0,0],
    experiments:[
      risk('最新成交刺穿',3,49,29.4,.3,36,40,38,20,'P4.1','按标记 40 算浮亏 27，权益还有 2.1，高于 1.2，不触发。',40,2.1,1.2,'保留',0,20,0),
      risk('扣费后穿仓',3,49,29.4,.3,39,39,38,20,'D1.6','权益 −0.9。实际亏 33，用户记 −29.1，保险承担 3.9。',39,-.9,1.17,'全平',-29.1,16.1,0),
      risk('维持门槛也会变',3,100,60,0,80.9,80.9,80,20,'P6.2','权益 2.7 比当前维持额 2.427 高。把维持额固定在 3 会提前处置。',80.9,2.7,2.427,'保留',0,20,0),
      risk('空仓收取资金费',-2,100,20,-.2,112,112,114,15,'P5.1','空头有 20.2，涨到 112 时浮亏 24。按 114 买回实际亏 28，池补 7.8。',112,-3.8,2.24,'全平',-20.2,7.2,0),
      risk('池子不够',10,100,40,20,89,89,89,10,'P6.11','实际亏 110，用户承担 20，池只能补 10，余下 80 仍应追踪。',89,-90,8.9,'全平',-20,0,80),
      risk('成交优于破产参考',6,100,12,0,89,89,99,14,'P6.10','实际亏损只有 6，用户记 −12，盈余 6 归池。',89,-54,5.34,'全平',-12,20,0)
    ],
    compute([price,source,requirement,distribution],{qty,entry,margin,fee,last,mark,exit,pool}){
      const p=price===0?last:mark
      const claim=margin-fee
      const funds=[claim,margin,claim+440][source],pnl=qty*(p-entry)
      const eq=Number((funds+pnl).toFixed(8))
      const base=[Math.abs(qty)*entry,Math.abs(qty)*p,claim][requirement]
      const mm=Number((base*.01).toFixed(8))
      const close=eq<=mm,actual=close?qty*(exit-entry):0
      const user=!close?0:distribution===0?actual:-claim
      const difference=actual-user
      const net=pool+(distribution===1?Math.min(0,difference):difference)
      return {actual:values(p,eq,mm,close?'全平':'保留',user,Math.max(0,net),Math.max(0,-net)),
        notes:[price?'取标记 '+mark+'。':'取最近一笔成交 '+last+'。',
          num(funds)+' + 浮动损益 ('+num(pnl)+') = '+num(eq),
          num(base)+' × 1% = '+num(mm),num(eq)+(close?' ≤ ':' > ')+num(mm),
          close?'实际成交价差 '+num(actual)+'，本方案记给用户 '+num(user)+'。':'本方案没有触发强平。',
          '池初值 '+pool+'，差额 '+num(difference)+'，按规则最多扣到 0。',
          net<0?'池已用完，另有 '+num(-net)+' 需要后续处理。':'按当前方案未形成转交缺口。']}
    }
  })


  const retry=(name,repeat,reply,rows,bad,lesson,why,...expected)=>byline(name,
    (repeat?'同键重送 '+repeat+' 枚。':'无客户端重送。')+
    ['引擎正常回执。','引擎回执丢失，原键可查。','引擎回执丢失，旧键已出窗。'][reply]+
    (rows.length?'交来 '+rows.map(n=>'42·'+n).join('、')+'。'+(bad?'第二笔的绑定尚未补齐。':''):'无成交页。'),
    lesson,why,{repeat,reply,rows,bad},values(...expected))
  parts.push({
    key:'recovery',title:'故障',draft:'D1.7',
    goal:'客户以 K 申请买 3，原订单已进入引擎一次。只追踪该订单，重复申请不会阻止它继续处理。进度原在上一页。42·0 成 2 枚 × 99，42·1 成 1 枚 × 102。两笔属同一订单。验收要求整页提交或整页不动，包括去重信息与进度。',
    labels:['客户重送','引擎执行数','绑定处理','已入账 X','已扣 USDT','确认进度'],
    decisions:[
      ['客户带原键回来',['一律创建新单','按原始条款核对内容','只要键相同就返回原单']],
      ['上次投递没有回执',['换新提交键再发','用原键再发，不检查保留期','先查原提交，证据不足就隔离']],
      ['单笔去重单位',['按订单号','按目标、日志和事件序位','逐条接收，不记已处理身份']],
      ['坏页如何处理',['全部验证通过才提交','把进度先推进到页尾','边读边入账，最后才写进度']]
    ],
    start:[2,1,0,2],
    experiments:[
      retry('客户又点一次',3,0,[],false,'S2.6','相同原始条款和键指向同一张订单，不能新建第二张。','原单',1,'已绑定',0,0,'上一页'),
      retry('数量被换掉',4,0,[],false,'D1.3','同一客户键不能把原来 3 枚的承诺悄悄改成 4 枚。','内容冲突',1,'已绑定',0,0,'上一页'),
      retry('回执仍在窗口',0,1,[0,1],false,'S3.2','查到原序号后绑定，或在有效去重窗口内以原键重试。两笔都要入账。','无',1,'已绑定',3,300,'42·1'),
      retry('旧键已出窗',0,2,[],false,'S3.3','本例中原单确实抵达引擎，但接班人无法从保留窗口证明。继续提交会产生第二个结果。','无',1,'隔离待核',0,0,'上一页'),
      retry('同单两笔又重送',0,0,[0,0,1],false,'S5.1','重复的 42·0 应跳过，真实的 42·1 必须执行。按订单号过滤只会扣掉 198。','无',1,'已绑定',3,300,'42·1'),
      retry('第二笔无法通过',0,0,[0,1],true,'S4.5','以整页为原子边界。第一笔钱不能留下，进度也不能掩盖尚未解决的第二笔。','无',1,'已绑定',0,0,'上一页')
    ],
    compute([retry,dispatch,key,commit],{repeat,reply,rows,bad}){
      const answer=!repeat?'无':retry===0?'另建一单':retry===2||repeat===3?'原单':'内容冲突'
      // Original engine action only. A newly created client order is still awaiting dispatch.
      const duplicate=reply!==0&&(dispatch===0||dispatch===1&&reply===2)
      const quarantine=reply===2&&dispatch===2
      const seen=new Set(),accepted=[]
      let cursor='上一页',failed=false
      if(rows.length&&commit===1)cursor='42·'+rows.at(-1)
      let amount=0,total=0
      for(const row of rows){
        if(row===1&&bad){failed=true;break}
        const marker=key===0?'订单':key===1?'X/42/'+row:Symbol()
        if(seen.has(marker))continue
        seen.add(marker)
        accepted.push('42·'+row)
        amount+=row===0?2:1
        total+=row===0?198:102
      }
      if(rows.length&&!failed)cursor='42·'+rows.at(-1)
      if(failed&&commit!==2){amount=0;total=0;accepted.length=0}
      const note=accepted.length?'实际落账 '+accepted.join('、')+'。':'没有生效的成交。'
      return {actual:values(answer,duplicate?2:1,quarantine?'隔离待核':'已绑定',amount,total,cursor),
        notes:[repeat?'原单 3 枚，重送 '+repeat+' 枚。新建的客户申请尚未投递。':'客户没有发起新的操作。',
          duplicate?'旧单已执行，新的投递在引擎又生效一次。':'原委托在引擎只生效一次。',
          quarantine?'无法取得原始序号，保留占用。':'可以查到或收到序号。若出现第二次执行，仍不满足验收。',
          note,note+'两张不同的小票分别对应 198 和 102。',failed?'本页遇到错误，当前保存位置为 '+cursor+'。':'保存位置为 '+cursor+'。']}
    }
  })

  // Results depend only on policies and independent input tapes. Reading a report never mutates a plan.
  function normalize(input){
    return Object.fromEntries(parts.map(part=>[part.key,part.decisions.map(([,items],i)=>{
      const k=input?.[part.key]?.[i]
      return Number.isInteger(k)&&items[k]!==undefined?k:part.start[i]
    })]))
  }
  function verify(part,choices){
    if(!parts.includes(part)||choices?.length!==part.decisions.length||part.decisions.some(([,items],i)=>!Number.isInteger(choices[i])||items[choices[i]]===undefined))throw Error('方案选项无效')
    const rows=part.experiments.map(exp=>{
      const {actual,notes}=part.compute(choices,exp.data)
      const frames=part.labels.map((name,i)=>({name,actual:actual[i],expected:exp.expected[i],note:notes[i],ok:actual[i]===exp.expected[i]}))
      const miss=frames.findIndex(f=>!f.ok)
      return {...exp,frames,miss,ok:miss<0}
    })
    return {rows,passed:rows.filter(r=>r.ok).length}
  }
  function report(input){
    const data=normalize(input)
    let total=0,ok=0,md=''
    for(const part of parts){
      const result=verify(part,data[part.key])
      total+=result.rows.length
      ok+=result.passed
      md+='## '+part.title+'　'+result.passed+' / '+result.rows.length+'\n\n'+part.goal+'\n\n'
      part.decisions.forEach(([title,items],i)=>{md+='- '+title+'　'+items[data[part.key][i]]+'\n'})
      md+='\n'
      for(const row of result.rows){
        const frame=row.frames[row.miss]
        md+='### '+row.name+'　'+(row.ok?'通过':'待修订')+'\n\n'+row.input+'\n\n'
        if(frame)md+='首个差异出现在「'+frame.name+'」，方案得到 '+frame.actual+'，应为 '+frame.expected+'。'+frame.note+'\n\n'
        md+='| 观察项 | 方案实算 | 独立预期 |\n| --- | --- | --- |\n'
        for(const f of row.frames)md+='| '+f.name+' | '+f.actual+' | '+f.expected+' |\n'
        md+='\n'+row.why+'　复习 '+row.lesson+'。\n\n'
      }
    }
    return '# 交易系统设计验收记录\n\n已通过 '+ok+' / '+total+' 个独立案例。每个案例从自己的输入开始。仅验证这些示例中的可观察行为，仍需审查实现、并发、权限和更广的输入范围。\n\n'+md.trimEnd()+'\n'
  }
  globalThis.DesignPolicies={parts,normalize,verify,report}
})()
