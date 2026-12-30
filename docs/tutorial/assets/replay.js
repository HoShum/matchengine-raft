// A single educational timeline spanning acceptance, matching and settlement.
// Each frame is a fresh snapshot. Amounts in the trace use integer cents.
// Event labels are illustrative (one logical stream), distinct from client keys.
;(() => {
  'use strict'
  const symbols={X:[99,102,103],Y:[48,51,52]}
  const seed={symbol:'X',product:'spot',qty:3,limit:102,wallet:500,leverage:5,tif:'GTC',fault:'none'}
  const presets={
    first:['第一笔现货',seed],
    long:['5 倍开多',{...seed,product:'perp'}],
    lost:['回执丢失',{...seed,fault:'lost'}],
    wait:['先成交再撤余',{...seed,symbol:'Y',qty:4,limit:51}],
    strict:['深度不足',{...seed,symbol:'Y',qty:4,limit:51,tif:'FOK'}],
    duplicate:['重复投递成交',{...seed,product:'perp',fault:'replay'}]
  }
  const money=amount=>String(amount/100)
  function simulate(input){
    const {symbol,product,qty,limit,wallet,leverage,tif,fault}=input
    const perp=product==='perp',lv=perp?leverage:1
    const bounds=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
    if(!Object.hasOwn(symbols,symbol)||!['perp','spot'].includes(product)||!['GTC','IOC','FOK','POST'].includes(tif)||
       !['none','lost','replay'].includes(fault)||![1,2,4,5,10].includes(leverage)||!bounds(qty,1,8)||
       !bounds(limit,1,200)||!bounds(wallet,0,1000))throw Error('订单参数超出实验范围')
    const prices=symbols[symbol],cap=limit*qty*100/lv, mark=symbol==='X'?100:50
    const rows=[]
    const s={
      book:[2,1,4],left:qty,matched:0,rest:0,killed:0,status:'尚未受理',order:0,margin:0,
      cash:wallet*100,paid:0,settled:0,sellers:[0,0,0],cursor:'上一页',key:'—',binding:'—',
      delivered:'尚无待办',rejected:false,events:[],committed:false
    }
    function push(owner,title,note,link,question=''){
      const last=rows.at(-1)
      const change=['cash','order','paid','margin','matched','settled','rest','left','killed','delivered','cursor','binding','status'].filter(k=>last&&s[k]!==last[k])
      rows.push({...s,book:[...s.book],sellers:[...s.sellers],events:s.events.map(e=>({...e})),title,note,change,owner,link,question})
    }
    function release(){
      const amount=s.order
      s.cash+=amount
      s.order=0
      return money(amount)
    }
    function markEvent(kind,q,p=0,ask=-1){
      const event={id:kind==='撤余'?'43.0':'42.'+s.events.length,kind,q,p,ask}
      s.events.push(event)
      return event
    }
    const owner=perp?'永续账本':'现货账本'
    push('入口','确认这张限价买单','想买 '+qty+' 枚 '+symbol+'，每枚最多付 '+limit+'。卖单在各自的市场里已经排好，双方是不同用户。先猜需要占用多少钱。','F1.1','限价乘以数量是必然支出吗？')
    if(perp&&Math.abs(limit-mark)*100>mark*5){
      s.status='价格带拒绝'
      push('入口','价格超过练习的保护带','标记 '+mark+'，上、下各容许 5%。这笔开仓没有进入账本，不移动抵押。','P4.5')
      return rows
    }
    const math=qty+' × '+limit+(perp?' ÷ '+lv:'')+' = '+money(cap)
    if(cap>s.cash){
      s.status='余额不足'
      push(owner,'可用不足，拒绝受理','预留需要 '+math+'，大于可用 '+wallet+'。不创建订单、冻结或投递待办。市场上有更便宜的单也不能替代准入检查。',perp?'P2.6':'S2.2')
      return rows
    }
    Object.assign(s,{order:cap,cash:s.cash-cap,status:'已受理',key:'K7',delivered:'待投递'})
    push(owner,'预留、订单、待办一起写','先留 '+math+' USDT。业务单 17 的提交键记作 K7。这里只承诺接下任务，市场上还没有这张买单。',perp?'P2.6':'S2.4','现在能给小林增加 '+symbol+' 吗？')
    s.delivered='已领取'
    push('投递员','领取待办，按目标送出','投递员带着同一个提交键 K7，把业务单送到 '+symbol+' 的'+(perp?'永续':'现货')+'市场。一次领取有期限，不能保证只发送一次。',perp?'P2.7':'S3.1')
    const depth=prices.reduce((n,p,j)=>n+(p<=limit?s.book[j]:0),0)
    s.rejected=tif==='FOK'&&depth<qty||tif==='POST'&&depth>0
    if(s.rejected){
      markEvent('拒绝',qty)
      s.committed=true;s.killed=qty;s.left=0
      push('撮合引擎','预检拒绝，三档数量不动',tif==='FOK'?'限价内共 '+depth+' 枚，无法全部满足 '+qty+'。引擎留下拒绝事件，不做部分成交。':'只挂单遇到可成交报价。引擎拒绝，原有挂单保持不变。','E2.3')
    }else{
      push('撮合引擎','定位最便宜的卖单','本例限价内共 '+depth+' 枚。接下来把引擎处理同一条指令的内部步骤放慢，完成后才对外发布整组结果。','E1.1')
      for(let j=0;j<3&&s.left&&prices[j]<=limit;j++){
        const q=Math.min(s.left,s.book[j]),p=prices[j]
        s.matched+=q;s.left-=q;s.book[j]-=q
        const event=markEvent('成交',q,p,j)
        push('撮合引擎','与'+['甲','乙','丙'][j]+'成交 '+q+' 枚','事件 '+event.id+' 取挂单价，'+q+' × '+p+' = '+q*p+'。'+(s.left?'还需 '+s.left+' 枚。':'买方需求已满足。')+' 此时展示撮合内部，钱包仍停在预留后。','E2.1','这一笔在引擎与账本中是否同时出现？')
      }
      if(s.left){
        if(tif==='IOC'){s.killed=s.left;markEvent('立即撤余',s.left)}
        else{s.rest=s.left;markEvent('挂单',s.left,limit)}
        s.left=0
      }
      s.committed=true
      push('撮合引擎','发布 '+s.events.length+' 条有序事实','得到订单序号 90。'+(s.rest?'未成交的 '+s.rest+' 枚按 '+limit+' 等待。':s.killed?'按立即成交规则，取消剩余 '+s.killed+' 枚。':'没有余量。')+'事件位置 42.0 表示第 42 条日志里的第一个结果。','E5.1')
    }
    if(fault==='lost'){
      s.delivered='回执未知'
      push('投递员','响应丢在回程','写入已成功，投递员没有看到响应。先保留预留。重新创建业务单有可能把同一需求再送入市场。','S3.3','此时能凭公共成交推断是自己的单吗？')
      if(s.matched){
        push('消费员','先看到成交，缺少绑定','收到的成交指向 90，账本还不能把它和 17 对上。保持原游标。这里假定在保护宽限内恢复，事件尚未过期。','S5.2')
      }
      s.delivered='原键命中'
      push('投递员','找回 K7 的原结果','假定请求仍在保留窗口内，允许用原身份查证或安全重试，取得原结果。引擎挂量没有因恢复而再减少一次。','E4.5')
    }
    s.delivered='已完成'
    if(s.rejected){
      s.status='引擎拒绝'
      push(owner,'根据明确拒绝归还 '+release()+' USDT','序号存在也可能是拒绝。核对拒绝指向这张单，回收订单占用，不创建活动绑定。','S3.2')
    }else{
      s.binding='17 ↔ 90'
      s.status='已绑定'
      if(!s.matched&&!s.rest){
        s.status='零成取消'
        push(owner,'绑定并释放 '+release()+' USDT','IOC 一枚也没成交，且有明确取消结果。可以一并登记绑定与终态。之后即使再读到取消也不能再退一次。','S3.2')
      }else{
        push(owner,'把业务单 17 和序号 90 连起来','保存对应关系。哪怕引擎已经全部成交，消费程序仍要拿原事件逐笔结算。','S3.2')
      }
    }
    for(const event of s.events){
      const {id,kind,p,q,ask}=event
      s.cursor=id
      if(kind==='成交'){
        const notional=p*q*100,used=notional/lv
        s.paid+=notional;s.settled+=q;s.order-=used
        s.sellers[ask]+=perp?-q:notional
        if(perp)s.margin+=used
        s.status=s.settled===qty?'全部成交':'部分成交'
        const detail=perp?'从预留转 '+money(used)+' 至仓位保证金。多仓 +'+s.settled+'，均价 '+Number((s.paid/100/s.settled).toFixed(6))+'，没有收到现货。':'从冻结付出 '+money(used)+'，收到 '+q+' '+symbol+'，卖家'+['甲','乙','丙'][ask]+'收款。'
        const tail=s.settled===qty?'订单已满，释放余款 '+release()+'。':'预留还剩 '+money(s.order)+'，保留至后续处理。'
        push('消费员','入账 '+id+' · '+q+' × '+p,detail+tail,perp?'P3.2':'S4.3')
      }else if(kind==='挂单'){
        s.status=s.settled?'部分成交，仍挂单':'已挂单'
        push('消费员','确认仍有 '+q+' 枚在等待','只更新订单状态与消费进度，继续保留订单占用。这里假定没有其他人再与余单成交。','S3.4')
      }else if(kind==='立即撤余'&&s.matched){
        s.status='余量已取消'
        push('消费员','最后处理立即撤余','先结算已成交的部分，后释放 '+release()+' USDT。若一次把最初预留全退，会忽略已经发生的成交。','S3.2')
      }else{
        push('消费员','进度覆盖终止事件','该结果已有终态处理，钱包与仓量没有第二次变化。','S5.1')
      }
    }
    if(fault==='replay'){
      push('消费员','丢回复后重读这一页','假定第一次已提交。本地游标 '+s.cursor+' 覆盖整页，旧事件不会二次改变账户。比较前后两帧，所有金额应相等。','S5.1')
    }
    if(s.rest){
      s.status='撤单中'
      push(owner,'小林申请撤掉 '+s.rest+' 枚','等待真实终止凭据。此时不能把已付的成交冲回，也不能立即退还未成交的预留。','S3.4','能退的金额恰好等于挂量乘限价吗？')
      markEvent('撤余',s.rest)
      s.killed=s.rest;s.rest=0
      push('撮合引擎','引擎撤掉余单','本次没有新的成交。引擎已移除余单，取消事件仍在路上。','E3.1')
      s.cursor='43.0';s.status='余量已取消'
      push('消费员','核实终态，退回 '+release()+' USDT','按实际剩余明细归还冻结。卖侧未成交部分继续留在簿上。','S4.3')
    }
    const end=perp?'可用 '+money(s.cash)+' + 仓位抵押 '+money(s.margin)+' = '+wallet+'。持仓合计 '+s.settled+'，三个对手的净仓合计 '+s.sellers.reduce((a,b)=>a+b,0)+'。':'可用 '+money(s.cash)+' + 已付 '+money(s.paid)+' = '+wallet+'。买家收到 '+s.settled+' '+symbol+'，卖侧仍有 '+s.book.reduce((a,b)=>a+b,0)+' 枚。'
    push('核对','逐项检查订单、账户和进度',end+' 订单预留已清零。',perp?'P3.11':'S4.1')
    return rows
  }
  globalThis.TicketReplay={simulate,presets,symbols,money}
})()
