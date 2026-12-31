import { test } from 'node:test'
import assert from 'node:assert/strict'
import '../assets/models.js'
import '../assets/desks.js'
import '../assets/options.js'
import '../assets/delivery.js'
import '../assets/studio.js'
const models=globalThis.TradingModels, desks=globalThis.TradingDesks, studio=globalThis.DesignStudio
const defaults=m=>Object.fromEntries(m.fields.map(f=>[f.name,f.value]))
const run=(id,over={})=>models[id].run({...defaults(models[id]),...over})
const metrics=(...args)=>Object.values(run(...args).metrics)
const total=a=>a.reduce((sum,x)=>x+sum,0)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)

function verify(r,id){
  const values=[...Object.values(r.metrics),r.note,...r.columns,...r.rows.flat(),...r.bars.flat()]
  assert.ok(r.note.trim()&&Object.keys(r.metrics).length,id)
  for(const v of values){
    assert.ok(typeof v==='number'?Number.isFinite(v):typeof v==='string'&&!/NaN|Infinity|undefined|\[object /.test(v),id+' '+String(v))
  }
  for(const row of r.rows)assert.equal(row.length,r.columns.length,id+' '+JSON.stringify(row))
  for(const [label,x,max] of r.bars){
    assert.ok(typeof label==='string'&&Number.isFinite(x)&&Number.isFinite(max)&&max>0,id+' '+JSON.stringify([label,x,max]))
  }
}
function* casesFor(fields,at=0,item={}){
  if(at===fields.length){yield {...item};return}
  const f=fields[at],values=f.options?Object.keys(f.options):new Set([f.min,f.value,f.max])
  for(const v of values){
    item[f.name]=v
    yield* casesFor(fields,at+1,item)
  }
}
for(const [id,m] of Object.entries(models))test(id+' – every combination of endpoints and choices',()=>{
  assert.equal(new Set(m.fields.map(f=>f.name)).size,m.fields.length)
  for(const f of m.fields){
    if(f.options)assert.ok(Object.hasOwn(f.options,f.value))
    else{
      assert.ok(f.min<f.max&&f.step>0&&f.value>=f.min&&f.value<=f.max)
      near((f.value-f.min)/f.step,Math.round((f.value-f.min)/f.step))
      near((f.max-f.min)/f.step,Math.round((f.max-f.min)/f.step))
    }
  }
  for(const state of casesFor(m.fields)){
    const result=m.run(Object.freeze(state))
    verify(result,id+' '+JSON.stringify(state))
  }
  assert.deepEqual(m.run(defaults(m)),run(id))
})

test('reference sweeps, budgets, price priority and trading rules',()=>{
  assert.deepEqual(metrics('sweep'),[3,300,100])
  assert.deepEqual(metrics('sweep',{qty:5,limit:103}),[5,506,101.2])
  assert.deepEqual(metrics('sweep',{qty:5,tif:'FOK'}),[0,0,'—'])
  assert.deepEqual(metrics('sweep',{tif:'POST'}),[0,0,'—'])
  assert.deepEqual(metrics('events',{by:'event'}),[3,3,3])
  assert.deepEqual(metrics('events',{by:'log'}),[3,2,3])
  for(let n=1;n<=7;n++)for(const ending of ['rest','cancel']){
    const [a,h,p]=metrics('hold',{qty:n,ending})
    assert.equal(a+h+p,800)
    assert.equal(p,Math.min(2,n)*99+(n>=3?102:0))
    assert.equal(h,ending==='cancel'||n<4?0:n*102-300)
  }
  for(const step of [1,.1,.01])for(let money=50;money<=400;money++)for(const limit of [98,102,104]){
    const [,qty,left]=metrics('budget',{money,limit,step:String(step)})
    near(money-qty*limit,left)
    assert.ok(left>=0&&left<limit*step+1e-7)
  }
  assert.deepEqual(metrics('ice'),[3,2,1])
  assert.deepEqual(metrics('stp'),[3,'取消','全成'])
  assert.deepEqual(metrics('grid'),[99.25,.23,'拒绝'])
  assert.deepEqual(metrics('slip'),[5,101.2,11])
  assert.deepEqual(metrics('exact'),[0,'溢出','不可用'])
  assert.deepEqual(metrics('quorum'),[2,2,1])
})
test('spot settlement releases residual hold at the actual terminal event',()=>{
  assert.deepEqual(metrics('protect'),[103,103.11,309.33])
  assert.deepEqual(metrics('improve'),[194,108,198])
  assert.deepEqual(metrics('improve',{end:'full'}),[200,0,300])
  assert.deepEqual(metrics('improve',{end:'cancel'}),[302,0,198])
  assert.deepEqual(metrics('shortfall',{available:5.66}),[5.67,.01,'保留原状'])
  assert.deepEqual(metrics('shortfall'),[5.67,0,'完成'])
  for(const fee of ['free','charge'])for(const refund of ['all','wrong'])for(const step of [1,2,3,4]){
    const d=run('journalY',{step,fee,refund})
    near(total(d.rows.at(-1).slice(1)),500)
    if(step===4){
      near(d.metrics['无人认领'],refund==='all'?0:fee==='free'?6:6.063)
      if(refund==='all')near(d.rows[0][1],fee==='free'?353:352.853)
    }
  }
  for(const step of [0,1,2,3]){
    const [hold,order,outbox]=metrics('intent',{mode:'together',step})
    assert.equal(hold===306,step===3)
    assert.equal(order==='存在',step===3)
    assert.equal(outbox==='可领取',step===3)
  }
  assert.deepEqual(metrics('legs').slice(1),[0,0])
  assert.deepEqual(metrics('undo'),[7,0,0])
  assert.deepEqual(metrics('undo',{failure:'ok'}),[9,3,3])
  assert.deepEqual(metrics('cells'),[198,-2,'否'])
})
test('perpetual positions, mark, funding, forced closure and reading barriers',()=>{
  assert.deepEqual(metrics('splitPos'),[3,2,-2])
  assert.deepEqual(metrics('weighted'),[103,71.2,20])
  assert.deepEqual(metrics('flip'),[-2,110,30])
  assert.deepEqual(metrics('reducePos'),[470,10,20])
  assert.deepEqual(metrics('fundRate'),[14,1.25,.0125])
  assert.deepEqual(metrics('fundMove'),[.3,.2,19.9])
  assert.deepEqual(metrics('fundPair'),[-.3,.3,0])
  assert.deepEqual(metrics('ladder',{mark:89}),[3,'2 → 5 → 1'])
  assert.deepEqual(metrics('ladder',{mark:111}),[2,'4 → 3'])
  assert.deepEqual(metrics('liqDelta'),[-110,-20,910])
  assert.deepEqual(metrics('riskY',{mark:39}),[-.9,1.17,37,16.1])
  assert.deepEqual(metrics('riskY',{mark:40}),[2.1,1.2,38,'未处置'])
  assert.deepEqual(metrics('waterfall'),[30,20,43,7])
  assert.deepEqual(metrics('vault'),[14.95,2,9.9])
  assert.deepEqual(metrics('sources'),[100.05,3,100])
  assert.equal(metrics('readCost',{query:'binding',rows:8192})[1],129)
  assert.equal(metrics('readCost',{query:'account'})[1],1)
  assert.deepEqual(metrics('readFloor'),[2,'重定向'])
  assert.deepEqual(metrics('capacityY'),[216000,46144,4000,'54 秒'])
  assert.deepEqual(metrics('tierObserved'),[60,60,30,470])
  assert.deepEqual(metrics('feeFirst').slice(0,3),[550,499,51])
  assert.deepEqual(metrics('pegOrdinals'),[6,5,2])
  assert.deepEqual(metrics('decisionOwners'),['登记','复述结果','决定冲突'])
})

for(const [id,d] of Object.entries(desks))test(id+' – replay, branching and reports',()=>{
  for(let k=0;k<=d.example.length;k++){
    const history=d.example.slice(0,k)
    const state=history.reduce(d.apply,d.start())
    assert.deepEqual(state,history.reduce(d.apply,d.start()))
    assert.ok(state.report.trim())
    const report=d.view(state)
    assert.ok(Object.keys(report.metrics).length>0)
    for(const [,head,rows] of report.tables)for(const row of rows)assert.equal(row.length,head.length)
    for(const command of history)assert.ok(d.describe(command).length)
    const first=d.fields[0]
    for(const op of first[2]){
      const raw=Object.fromEntries(d.fields.map(([name,,options,,value])=>[name,Array.isArray(options)?options[0]:value]))
      raw[first[0]]=op
      for(const hidden of d.hide(raw))assert.ok(Object.hasOwn(raw,hidden))
      const cmd=d.parse(raw)
      assert.ok(d.describe(cmd).trim())
      const result=d.view(d.apply(history.reduce(d.apply,d.start()),cmd))
      assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(result)))
    }
  }
})
test('200-step generated book stays uncrossed and every fill is within the limit',()=>{
  const d=desks.bookdesk,s=d.start()
  for(let n=0;n<200;n++){
    const changed=n%7===4||n%9===8
    const c={op:changed?n%7===4?'改':'撤':n%2?'买':'卖',name:'甲',id:s.orders[0]?.id??0,p:96+((n*37)%11),q:n%13+1,ioc:n%9===1}
    const prev=s.fills.length
    d.apply(s,c)
    const buy=s.orders.filter(o=>o.side==='买'),sell=s.orders.filter(o=>o.side==='卖')
    assert.ok(Math.max(...buy.map(o=>o.p))<Math.min(...sell.map(o=>o.p)))
    assert.equal(s.seq,n+1)
    assert.ok(s.orders.every(o=>o.q>0))
    assert.equal(new Set(s.orders.map(o=>o.id)).size,s.orders.length)
    for(const [id,,,p,q,money] of s.fills.slice(prev)){
      assert.equal(id,s.seq)
      assert.ok(q>0&&(c.op==='买'?p<=c.p:p>=c.p))
      assert.equal(q*p,money)
    }
  }
})
test('spot arbitrary short orderings preserve both assets, including invalid actions',()=>{
  const d=desks.spotdesk
  function step(s,depth){
    assert.equal(s.cash+s.held+s.received,500)
    assert.equal(s.x+s.sellerX+s.sellerHeld,3)
    assert.ok(Math.min(s.cash,s.held,s.x,s.sellerHeld,s.sellerX)>=0)
    if(depth)for(const op of d.fields[0][2])step(d.apply({...s},{op}),depth-1)
  }
  step(d.start(),5)
  const restored=d.example.reduce(d.apply,d.start())
  assert.deepEqual([restored.cash,restored.x,restored.held],[302,2,0])
})
test('position reversals, risk waterfall and the incident exercise',()=>{
  const d=desks.perpdesk,s=d.start()
  for(const cmd of d.example){
    d.apply(s,cmd)
    near(s.cash+s.margin,500+s.realized-s.fees)
  }
  assert.deepEqual([s.q,s.cash,s.margin,s.realized],[0,530,0,30])
  for(let n=0;n<200;n++){
    const c={op:n%5<2?'买':'卖',p:98+n%8,lev:5,bp:n%15,q:n%5+1,only:n%3?'普通':'只减仓'}
    d.apply(s,c)
    assert.ok(s.margin>=-1e-10&&s.cash>=0)
    near(s.cash+s.margin,500+s.realized-s.fees)
  }
  const r=desks.riskdesk,a=r.example.reduce(r.apply,r.start())
  assert.deepEqual([a.qty,a.pool,a.real,a.actual,a.fund],[0,20,-20,-50,20])
  const inc=desks.incidentdesk,last=inc.example.reduce(inc.apply,inc.start())
  assert.equal(last.reconciled,true)
  assert.equal(last.guard,false)
  assert.deepEqual(Object.values(inc.view(last).metrics).slice(0,3),[353,0,3])
})
test('design score requires text and the nine independent answers must all agree',()=>{
  assert.equal(studio.tasks.length,10)
  assert.equal(studio.score([{primary:true,extra:true,text:' '}]).points,0)
  assert.deepEqual(studio.score(studio.tasks.map(()=>({primary:true,extra:true,text:'证据'}))),{filled:10,points:100,pending:[]})
  assert.equal(studio.score([{primary:true,text:'记录'}]).points,6)
  assert.equal(studio.normalize(null).length,10)
  assert.ok(studio.grade([3,144,101,356,48,28.8,1.2,'−1.8',15.2]).every(r=>r.ok))
  assert.ok(studio.grade(['','NaN','Infinity']).every(r=>!r.ok))
  assert.match(studio.exportMD([{text:'一张设计图'}]),/一张设计图/)
  assert.equal(studio.exportMD(null,true).match(/## D1\./g).length,10)
})
