// Independent economics checks beyond enumerating laboratory controls.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import '../assets/models.js'
import '../assets/desks.js'
import '../assets/studio.js'
import '../assets/options.js'
import '../assets/delivery.js'
import '../assets/expiry.js'
import '../assets/recovery.js'
import {collect} from '../build.mjs'
import {maps} from '../maps.mjs'

const O=globalThis.OptionMath,C=globalThis.DeliveryMath
const {optiondesk,coindesk}=globalThis.TradingDesks
const near=(a,b,tol=1e-10)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=tol,a+' ≠ '+b)
const finite=(data,variable,h)=>(
  O.bs({...data,[variable]:data[variable]+h}).value-O.bs({...data,[variable]:data[variable]-h}).value
)/(2*h)
test('option payoff is a nonnegative right, independent of the premium, with opposite obligations',()=>{
  for(const k of [80,100,120])for(let s=0;s<=160;s++){
    const call=O.intrinsic(s,k,'call'),put=O.intrinsic(s,k,'put')
    assert.ok(call>=0&&put>=0)
    assert.equal(call-put,s-k)
    assert.equal(call*put,0)
    assert.equal(O.bs({s:s||1,k,days:0}).value,call)
    assert.equal(O.bs({s:s||1,k,vol:0,rate:0}).value,call)
    assert.equal(O.nterm(s,k,10),Math.max(k,s)*10)
  }
  for(const key of ['s','k','vol','days'])assert.equal(O.bs({[key]:-1}),null)
})
test('discounted put–call parity, inverse pricing and the five sensitivities',()=>{
  for(const s of [90,100,110])for(const k of [96,103])for(const vol of [.2,.6])for(const days of [30,365,730]){
    const data={s,k,vol,rate:.05,yieldRate:.015,days}
    const a=O.bs(data),b=O.bs({...data,right:'put'})
    const t=days/365
    near(a.value-b.value,s*Math.exp(-.015*t)-k*Math.exp(-.05*t),1e-6)
    near(a.delta-b.delta,Math.exp(-.015*t),1e-8)
    near(a.gamma,b.gamma)
    near(a.vega,b.vega)
    assert.ok(a.delta>=0&&b.delta<=0&&a.gamma>=0&&a.vega>=0)
    for(const right of ['call','put']){
      const result=right==='call'?a:b
      const q={...data,right},solved=O.solve(result.value,q)
      near(solved.iv,vol,5e-6)
      near(O.bs({...q,vol:solved.iv}).value,result.value,2e-7)
      near(finite(q,'s',.001),result.delta,.00008)
      near(finite(q,'vol',.0001),result.vega,.002)
      near(finite(q,'rate',.00001),result.rho,.003)
      near(-365*finite(q,'days',.01),result.theta,.004)
      near((O.bs({...q,s:s+.001}).delta-O.bs({...q,s:s-.001}).delta)/.002,result.gamma,1e-6)
    }
  }
  near(O.bs().value,10.4506,.0001)
  near(O.bs().vega,37.524,.001)
  near(O.cdf(0),.5,1e-8)
  assert.equal(O.solve(101),null)
  assert.equal(O.solve(0),null)
  assert.equal(O.solve(20,{days:0}),null)
  assert.equal(O.solve(100).iv,5)
  assert.equal(O.solve(0,{rate:0}).iv,1e-6)
})
test('the printed twenty-scenario grid agrees with a fresh mark, including a one-day horizon',()=>{
  const base={s:100,k:100,days:365,right:'call',vol:.2,rate:0}
  const {grid,worst}=O.stress(base)
  assert.equal(grid.length,20)
  assert.equal(new Set(grid.map(q=>[q.s,q.vol,q.days].join('/'))).size,20)
  for(const r of grid){
    near(r.loss,Math.max(0,r.value-O.bs(base).value)*100)
    if(r.loss)assert.ok(maps['option-grid'].svg.includes('>'+r.loss.toFixed(2)+'</text>'))
  }
  near(worst,1747.5,.01)
  assert.equal(grid.find(r=>r.loss===worst).s,120)
  for(const right of ['call','put']){
    const {grid}=O.stress({...base,right,days:1})
    for(const item of grid.filter(q=>!q.days))near(item.value,O.intrinsic(item.s,100,right))
  }
})
test('quotes, source quorum, jump confirmation and freshness do not stand in for each other',()=>{
  assert.deepEqual(O.reference(3.8,4.2,9),['双边中点',4])
  assert.deepEqual(O.reference(5,3,4),['倒挂',0])
  assert.deepEqual(O.reference(0,3,4),['最近成交',4])
  const sample=[[109.9,2],[110.1,1],[150,1],[0,3],[80,9]]
  const q=O.quorum(sample,5,2,50)
  assert.equal(q.anchor,110.1)
  assert.equal(q.value,110)
  assert.equal(q.rest.length,2)
  assert.equal(O.quorum(sample,5,3,50).value,null)
  assert.deepEqual(O.jumps(100,[120,120.6,140,150],100).map(r=>r[1]),[100,120.6,120.6,120.6])
  assert.deepEqual(O.checkpoint(8,[]).kept,[31,32])
  assert.deepEqual(O.checkpoint(8,[99]).kept,[])
  assert.deepEqual(O.checkpoint(8,[31,51]).kept,[31,32])
  assert.deepEqual(O.checkpoint(8,[31,99]).kept,[31])
  assert.ok(O.ready('down',10,10))
  assert.ok(!O.ready('down',11,10))
  assert.equal(O.quoteGate(40,45,5000,2300,2300),'进入资金检查')
  assert.equal(O.quoteGate(40,46,5000,2300,2300),'版本过界')
  assert.equal(O.quoteGate(40,45,-5001,2300,2300),'时间过界')
  assert.equal(O.quoteGate(40,45,5000,2301,2300),'初始超限')
})
test('one contract margin, holder cash, opposite fees and crossing through zero',()=>{
  const m=O.margins(10000,1747.5,5)
  assert.deepEqual(m,{im:2200,mm:1398,imBase:2000,mmBase:1747.5})
  assert.equal(O.maxLots(808,404,1,6),2)
  assert.equal(O.maxLots(807.99,404,1,6),1)
  for(const side of ['buy','sell'])for(const p of [3.8,4,5.25])for(const n of [1,3,7]){
    const r=O.optionFill(p,n,side)
    near(r.buyer+r.seller+r.fees,0)
    near(r.buyer,-p*n*100*(1+(side==='buy' ? .01 : .002)))
  }
  near(O.optionFill(3.8,1,'buy').buyer,-383.8)
  const flip=O.positionChange(1,4,-3,6)
  assert.deepEqual([flip.after,flip.avg,flip.closed,flip.opened,flip.realized,flip.margin],[-2,6,1,2,200,4400])
  const partial=O.positionChange(-3,7,1,5,100,false,6600)
  assert.deepEqual([partial.after,partial.avg,partial.realized,partial.release,partial.margin],[-2,7,200,2200,4400])
  assert.equal(O.positionChange(1,4,-3,6,100,true).after,0)
  assert.equal(O.positionChange(1,4,2,7).avg,6)
})
test('restart and risk controls preserve a first fill, rotate candidates and distinguish two kinds of deficit',()=>{
  const a=O.replayFill('first',1,1),b=O.replayFill('first',1,3)
  assert.deepEqual([a.cash,a.seen,a.cursor],[400,1,'79.3'])
  assert.deepEqual([b.cash,b.seen,b.cursor],[1000,2,'80.1'])
  assert.equal(O.replayFill('always',1,3).cash,400)
  assert.equal(O.replayFill('none',0,1).cash,400)
  assert.deepEqual([1260,1250,1000].map(eq=>O.health(eq,1000).zone),['健康通过','只减仓','处置候选'])
  assert.equal(O.health(10,0).ratio,1000)
  assert.equal(O.sweep(1,12,2).left[1],0)
  assert.equal(O.execution(12.03,250,500,.05).price,12.3)
  const forced=O.liquidation(900,80,1000,10,20)
  const end=O.receipt('call',110,100,1,.01,900,80)
  assert.deepEqual([forced.shortfall,forced.draw,forced.rows.at(-1)[2]],[50,80,0])
  assert.deepEqual([end.shortfall,end.clear,end.fees,end.long,end.short],[30,-20,10,990,0])
  for(const cash of [0,900,1000,1007,1010,1020,3000])for(const pool of [0,80,10000]){
    const r=O.receipt('put',90,100,1,.01,cash,pool)
    near(r.long+r.short+r.clear+r.fees-r.draw,cash)
    near(r.shortfall,Math.max(0,1010-cash-pool))
  }
  const pages=O.settlePages(2,'price',5)
  assert.deepEqual(pages.done,[7,9,12,18,30])
  assert.equal(pages.rows[1][1],'拒绝改价')
  assert.equal(pages.rows.at(-1)[3],0)
})

test('inverse exchange rates, harmonic cost and fixed point order of operations',()=>{
  for(const n of [-12,-4,10,15])for(const p of [16000,20000,24000,25000,31000]){
    near(C.notional(n,100,p),Math.abs(n)*100/p)
    near(C.pnl(n,100,20000,p),n*100*(1/20000-1/p))
    near(C.pnl(n,100,20000,p)+C.pnl(-n,100,20000,p),0)
    const H=C.harmonic(n,20000,n,p)
    near(2*Math.abs(n)*100/H,Math.abs(n)*100*(1/20000+1/p))
  }
  near(C.harmonic(10,20000,10,30000),24000)
  const flip=C.updatePosition(-4,20000,10,25000,.004)
  near(flip.profit,-.004)
  assert.deepEqual([flip.e,flip.n,flip.close,flip.open,flip.release],[25000,6,4,6,.004])
  assert.ok(!C.updatePosition(-4,20000,10,25000,.004,5,true).ok)
  const full=C.updatePosition(10,20000,-10,25000,.01,5,true)
  assert.deepEqual([full.n,full.margin,full.release,full.profit],[0,0,.01,.01])
  assert.equal(C.raw(1e-8),10n**10n)
  assert.equal(C.raw(-.0002),-200000000000000n)
  assert.equal(C.up(1n),C.raw(1e-8))
  assert.equal(C.up(-1n),0n)
  assert.equal(C.precision(1).b-C.precision(1).a,30n)
  assert.match(C.full(C.raw(.125)),/^0\.125/)
})
test('reserve and fee are rounded separately, including the one-satoshi boundary',()=>{
  for(const n of [1,10,17])for(const price of [19000,20000,30000,60000])for(const bps of [0,5,10]){
    const r=C.satoshiSheet(n,price,bps)
    const im=Math.ceil(n*100*1e8/(5*price)),fee=Math.ceil(n*100*bps*1e4/price)
    assert.equal(r.imSats,im)
    assert.equal(r.feeSats,fee)
    assert.equal(r.sum,im+fee)
    assert.ok([0,1].includes(r.sum-r.pooled))
    near(C.reserve(n,100,price,5),im/1e8)
    near(C.fee(n,100,price,bps/1e4),fee/1e8)
  }
  assert.equal(C.satoshiSheet(1,60000,5).sum-C.satoshiSheet(1,60000,5).pooled,1)
  assert.equal(C.fee(10,100,20000,-.0001),0)
  const v=C.openTrade(20000,19000,.0004)
  assert.deepEqual([v.held,v.charge,v.posted,v.left,v.gap],[.010025,.00002632,.01039868,0,.00012764])
  const bands=[[.05,20],[.1,10],[.2,5]]
  assert.equal(C.selectTier(.04,bands).index,2)
  assert.equal(C.tierMargin(.2,20,bands).lev,5)
  assert.equal(C.tierMargin(.21,20,bands).lev,20)
  assert.equal(C.tierMargin(.04,21,bands),null)
  near(C.maintenance(.05,.02,.0005),.0005)
  near(C.junePlan(12,50,10000,4).hold,.01503)
})
test('crossing at equality, two age gates and the difference between reading and advancing a window',()=>{
  assert.deepEqual(C.compareMark(21500,11000),{bps:750,edge:true,ledger:false})
  assert.equal(C.compareMark(21500,10000).edge,false)
  assert.equal(C.compareMark(21500,300000).ledger,false)
  assert.equal(C.compareMark(21500,300001).ledger,true)
  assert.ok(C.sweepBand(20000,21500,500,true,false))
  assert.ok(!C.sweepBand(20000,21500,500,true,true))
  for(const side of ['sell','buy'])for(const type of ['tp','sl']){
    const high=(side==='sell')===(type==='tp')
    assert.ok(C.crossed(type,side,20000,20000))
    assert.equal(C.crossed(type,side,20001,20000),high)
    assert.equal(C.crossed(type,side,19999,20000),!high)
  }
  const points=[[0,20000],[1000,21000],[2000,22000],[3000,0]]
  const old=C.windowView(points,65000,2000,3)
  assert.deepEqual([old.n,old.mean,old.start,old.end,old.healthy,old.qualifies],[3,21000,0,65000,true,false])
  assert.ok(C.windowView(points,62000,2000,3).qualifies)
  const updated=C.windowView([...points,[65000,22000]],65000,2000,3)
  assert.deepEqual([updated.n,updated.mean,updated.healthy,updated.end],[1,22000,false,65001])
  assert.deepEqual(C.windowView(points.slice(0,3),2000,2000,3).items,points.slice(0,3))
  assert.equal(C.windowView([],0,2000,3).healthy,false)
})
test('long and short inverse risk lines, reduction caps and closing at a different price',()=>{
  for(const [side,forced,bank] of [['long',1010/.06,1000/.06],['short',24750,25000]]){
    const r=C.inverseRisk(side,forced)
    near(r.eq,r.mm)
    near(r.liquidation,forced)
    near(r.bank,bank)
    near(C.inverseRisk(side,bank).eq,0)
  }
  assert.equal(C.inverseRisk('short',25000,.05).bank,0)
  assert.deepEqual(C.nearMark(20000,3).map(item=>item[0]),[3,6,8])
  assert.equal(C.partialSize(10,8,10,1.25,1).units,4)
  assert.equal(C.partialSize(10,8,10,1.25,.2).proposed,2)
  assert.equal(C.partialSize(10,-1,10,1.25,.3).proposed,3)
  assert.equal(C.ioc('long',16833,500,5),15990)
  assert.equal(C.ioc('short',25001,500,5),26255)
  assert.equal(C.allocateAuction(10,6,2,0,.01).left,6)
  const c=C.liquidationFlow(16000,0)
  near(c.realized,-.0125)
  near(c.booked,-.01)
  near(c.delta,-.0025)
})
test('delivery settlement, user receipts, split postings and query budget',()=>{
  assert.deepEqual([939,940,980,1005].map(n=>C.expiryPhase(n)),['交易中','只减仓','到期停盘','可尝试结算'])
  const cases=[1,2,3,4].map(n=>C.batchReceipt(2,n))
  assert.deepEqual(cases.map(a=>a.items.length),[2,2,1,0])
  assert.deepEqual(cases.map(a=>a.cursor),[8,19,null,null])
  const [l,s]=[10,-10].map(n=>C.receipt(n,100,20000,25000,.039975,.01,5))
  near(l.wallet,.059955)
  near(s.wallet,.039955)
  near(l.wallet+s.wallet+l.charge+s.charge+.00005,.1)
  const bankrupt=C.receipt(10,100,20000,16000,0,.01,5,.001)
  near(bankrupt.shortfall,.00153125)
  near(bankrupt.drawLoss,.001)
  near(bankrupt.wallet,0)
  assert.deepEqual([40,41,42].map(n=>C.cursorReplay(n).cursor),[42,42,42])
  assert.deepEqual([40,41,42].map(n=>C.cursorReplay(n).n),[4,2,2])
  assert.deepEqual([1,64,65,100000].map(x=>C.readCost('risk',x)),[2,2,3,65])
  assert.equal(C.readCost('conditions',8192),5)
  assert.equal(C.readCost('bindings',8192),129)
  assert.equal(C.readCost('digest',0),16)
})

test('option and delivery design desks conserve each unit at every move, including replay and wrong price',()=>{
  const stateWithoutNote=s=>{const {report,...rest}=s;return structuredClone(rest)}
  for(const [desk,key,lo,hi,step] of [[optiondesk,'paid',10,80,1],[coindesk,'rows',8500,13000,50]]){
    const op=desk===optiondesk
    for(let price=lo;price<=hi;price+=step){
      const s=desk.start()
      for(const [idx,action] of desk.example.entries()){
        const before=stateWithoutNote(s)
        const cmd={...action,price:action.op.startsWith('尝试')?(price===lo?hi:lo):price}
        desk.apply(s,cmd)
        const view=desk.view(s)
        near(view.metrics[op?'合计':'含中间账户合计'],op?900:.08,1e-10)
        assert.ok(view.tables[0][2].every(([,free,held,im])=>Math.min(free,held,im)>=0))
        if(cmd.op==='重放成交'||cmd.op.startsWith('尝试')||idx===desk.example.length-1)assert.deepEqual(stateWithoutNote(s),before)
      }
      assert.equal(s.phase,'已结算')
      assert.equal(s[key].length,2)
      assert.equal(new Set(s[key].map(row=>row[0])).size,2)
      assert.ok(s[key].every(row=>row[1]===price))
      near(s.clear,0)
      if(op){
        const paid=Math.max(50-price,0)*10
        assert.deepEqual([s.b,s.s],[370+paid,530-paid])
      }else{
        const coin=400*(1/10000-1/price),fee=Math.ceil(400*50000/price)/1e8
        near(s.wallet[0],.03998+coin-fee)
        near(s.wallet[1],.03998-coin-fee)
      }
    }
    const lock=desk.example.find(c=>c.op.startsWith('锁'))
    const early=desk.start()
    desk.apply(early,lock)
    assert.equal(early.price,0)
    for(const step of desk.example.slice(0,2))desk.apply(early,step)
    desk.apply(early,desk.example.find(c=>['进入暂停','停盘'].includes(c.op)))
    desk.apply(early,lock)
    assert.equal(early.price,0)
    assert.deepEqual(early[key],[])
  }
})
test('two new workbooks require independent answers, including one-satoshi changes',()=>{
  assert.equal(DesignStudio.allTasks.length,20)
  const calc=[
    [55*10,Math.ceil(550/5*11/10),70*.8,4*3*10,121*3,120-3.5*20,500+70-2*121,(55-46)*20,400-70+180,500+70-180],
    [750/12500,.06/4,.06*.0005,150/12500*(.25+.0005),600/12500/4,.048*.0005,.048-.05,.05*.0005,.04-.002-.000024-.000025,.04+.002-.000024-.000025]
  ]
  for(const [i,b] of DesignStudio.allBooks.entries()){
    assert.equal(b.tasks.length,5)
    assert.equal(b.problems.length,10)
    assert.equal(DesignStudio.bookFor(b.prefix+'.1'),b)
    assert.ok(DesignStudio.grade(calc[i],b.problems).every(r=>r.ok))
    assert.ok(DesignStudio.grade(calc[i].map(v=>v+1e-8),b.problems).every(r=>!r.ok))
    const notes=b.tasks.map((_,n)=>({text:b.name+n,primary:true,extra:true}))
    assert.deepEqual(DesignStudio.score(notes,b.tasks),{filled:5,points:100,pending:[]})
    assert.ok(DesignStudio.extraMD(b,notes).includes(b.name+'4'))
    assert.equal(readFileSync(new URL('../'+b.link+'/workbook.md',import.meta.url),'utf8'),DesignStudio.extraMD(b,[],true))
  }
})
test('paired expiry chart is a full set of settlement outcomes in both directions and currencies',()=>{
  const {base,settle,cases,series,describe}=ExpiryLab
  assert.deepEqual(cases.map(([,c])=>settle({...base,...c}).net),[-200,0,1600,-1600,2071,-400])
  for(const k of [90,100,110])for(const premium of [1,4,10])for(const fees of [true,false])for(const right of ['call','put']){
    const q={...base,k,premium,fees,right}
    const buy=series(q),other=series({...q,option:'sell',future:'short',usd:true})
    assert.equal(buy.length,61)
    for(const [j,a] of buy.entries()){
      const b=other[j],move=j-30,diff=Math.max(0,(100+move-k)*(right==='call'?1:-1))
      near(a.end,diff*100)
      near(a.net,(diff-premium)*100-(fees?premium+diff:0))
      near(a.net+b.net,-(fees?2*(premium+diff):0))
      near(a.gross+b.gross,0)
      near(a.dollars,(a.gross-a.first-a.last)*(20000+move*200))
      near(a.coin+b.coin,-2*(a.first+a.last))
      near(a.first,fees ? .000025 : 0)
      near(a.last,fees?Math.ceil(1000*50000/a.btc)/1e8:0)
      if(!fees)near(a.dollars,10*move)
      const desc=describe(q,a)
      assert.match(desc.option,/美元/)
      assert.match(desc.coin,/BTC/)
    }
    for(const option of ['buy','sell']){
      const run={...q,option}
      near(settle(run,settle(run).price-100).net,0)
    }
  }
})
test('all recovery paths block unsafe next steps and support rewind without double counting',()=>{
  const {cases,session}=RecoveryLab
  const lessons=new Set(collect().map(l=>l.id))
  const md=readFileSync(new URL('../recovery.md',import.meta.url),'utf8')
  assert.equal(new Set(cases.map(c=>c.key)).size,6)
  for(const c of cases){
    assert.ok(c.links.every(l=>lessons.has(l)))
    assert.equal(c.fields.length,6)
    const run=session(c)
    assert.equal(run.walk(-1).index,0)
    for(const [index,item] of c.steps.entries()){
      assert.equal(run.snapshot().index,index)
      assert.equal(item.option.length,3)
      assert.equal(item.coin.length,3)
      assert.ok(md.includes(item.note))
      if(item.decision){
        const {correct,answers}=item.decision
        assert.equal(answers.length,3)
        assert.equal(new Set(answers.map(a=>a[0])).size,3)
        for(const [i,[name,note]] of answers.entries()){
          assert.ok(name&&note&&md.includes(name)&&md.includes(note))
          if(i!==correct){
            assert.ok(run.choose(i).waiting)
            assert.equal(run.walk(1).index,index)
          }
        }
        assert.ok(run.choose(-1).waiting)
        assert.ok(!run.choose(correct).waiting)
        assert.equal(run.choose((correct+1)%3).choice,correct)
      }
      run.walk(1)
    }
    assert.ok(run.snapshot().done)
    assert.equal(run.snapshot().right,2)
    for(let i=0;i<c.steps.length;i++)run.walk(-1)
    for(let i=0;i<c.steps.length;i++)run.walk(1)
    assert.equal(run.snapshot().right,2)
    assert.ok(run.snapshot().done)
  }
  const trial=key=>cases.find(c=>c.key===key).steps
  assert.deepEqual(trial('unbound')[2].option,[1,6000,1])
  assert.deepEqual(trial('unbound')[2].coin,[0,0,0])
  assert.equal(trial('insurance').at(-1).option[2],O.receipt('call',110,100,1,.01,900,80).shortfall)
  near(trial('insurance').at(-1).coin[2]/1e8,C.receipt(10,100,20000,16000,0,.01,5,.001).shortfall)
})

test('O2.3 moves the cutoff to the opposite tail for puts and uses unrounded weights',()=>{
  const run=TradingModels.opBS.run
  for(const s of [75,100,125])for(const k of [80,100,120])for(const v of [5,20,80])for(const rate of [-5,0,5,10]){
    const call=run({s,k,v,rate,right:'call'}),put=run({s,k,v,rate,right:'put'})
    for(const i of [0,1]){
      const a=call.rows[i],b=put.rows[i]
      near(a[2]+b[2],1,1.1e-6)
      const whole=i?k*Math.exp(-rate/100):s
      near(a[3]+b[3],whole,1.1e-6)
    }
    near(call.metrics['每份估值']-put.metrics['每份估值'],s-k*Math.exp(-rate/100),1.1e-6)
  }
})
test('C2.5 keeps the same discrepancy under every exit, including unequal lots',()=>{
  const run=TradingModels.coinAverage.run
  for(const a of [1,10,19])for(const b of [2,10,20])for(const second of [15000,20000,23000,40000]){
    const gross=100*a/20000+100*b/second
    const viaArithmetic=100*(a+b)**2/(20000*a+second*b)
    for(const exit of [10000,24000,40000,50000]){
      const {rows}=run({a,b,second,exit})
      near(rows[2][2],gross-100*(a+b)/exit)
      near(rows[2][2],rows[0][2]+rows[1][2],1.6e-10)
      near(rows[2][2]-rows[3][2],gross-viaArithmetic,1.1e-10)
      assert.equal(rows[2][2]===rows[3][2],second===20000)
    }
  }
})
