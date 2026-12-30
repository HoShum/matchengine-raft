import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../assets/replay.js'

const {simulate,presets,money}=globalThis.TicketReplay
const add=(a,b)=>a+b
const base=presets.first[1]
test('default spot and perpetual paths match the two actual Rust examples',()=>{
  const x=simulate(base),p=simulate(presets.long[1])
  assert.equal(x.length,11)
  assert.deepEqual(x.map(s=>s.matched),[0,0,0,0,2,3,3,3,3,3,3])
  assert.deepEqual(x.map(s=>s.settled),[0,0,0,0,0,0,0,0,2,3,3])
  assert.deepEqual(x[8].book,[0,0,4])
  assert.deepEqual([x[8].cash,x[8].order,x[8].paid],[19400,10800,19800])
  assert.deepEqual([x[9].cash,x[9].order,x[9].paid],[20000,0,30000])
  assert.deepEqual([p[8].cash,p[8].order,p[8].margin],[43880,2160,3960])
  assert.deepEqual([p[9].cash,p[9].order,p[9].margin],[44000,0,6000])
  assert.equal(money(3960),'39.6')
  const y=simulate(presets.wait[1])
  assert.equal(y.length,15)
  const before=y.find(s=>s.status==='撤单中')
  assert.deepEqual([before.rest,before.order,before.cash],[1,5700,29600])
  assert.equal(y.at(-1).cash,35300)
  assert.equal(y.at(-1).cursor,'43.0')
  const long=simulate({...presets.wait[1],product:'perp'})
  const pending=long.find(s=>s.status==='撤单中')
  assert.deepEqual([pending.cash,pending.order,pending.margin],[45920,1140,2940])
  assert.deepEqual([long.at(-1).cash,long.at(-1).margin],[47060,2940])
})

test('loss of a response and duplicate settlement do not create economic effects',()=>{
  const rows=simulate(presets.lost[1])
  assert.equal(rows.length,14)
  assert.equal(rows[8].binding,'—')
  assert.equal(rows[8].matched,3)
  assert.equal(rows[8].cursor,'上一页')
  assert.equal(rows[8].settled,0)
  assert.equal(rows[8].order,30600)
  assert.equal(rows.at(-1).cash,20000)
  const replay=simulate(presets.duplicate[1])
  assert.deepEqual(replay.at(-2).change,[])
  assert.equal(replay.at(-2).margin,6000)
  const strict=simulate(presets.strict[1])
  assert.equal(strict.at(-1).cash,50000)
  assert.equal(strict.at(-1).rejected,true)
  assert.equal(strict.at(-1).matched,0)
})

test('invalid controls, price band and admission failure',()=>{
  for(const invalid of [{symbol:'Z'},{qty:0},{product:'future'},{wallet:1001},{limit:1.1},{leverage:3},{tif:'bad'},{fault:'bad'}]){
    assert.throws(()=>simulate({...base,...invalid}),/实验范围/)
  }
  assert.equal(simulate({...base,qty:6}).at(-1).status,'余额不足')
  assert.equal(simulate({...base,product:'perp',limit:106}).at(-1).status,'价格带拒绝')
  assert.equal(simulate({...base,product:'perp',limit:105}).at(-1).status,'全部成交')
})

test('price and quantity grids preserve book, allocation, cash and opposing positions at every step',()=>{
  for(const symbol of ['X','Y'])for(const product of ['spot','perp']){
    const prices=symbol==='X'?[99,102,103]:[48,51,52]
    const supply=[prices[0],prices[0],prices[1],...Array(4).fill(prices[2])]
    for(const leverage of product==='spot'?[5]:[1,2,4,5,10]){
      for(const tif of ['GTC','IOC','FOK','POST'])for(const fault of ['none','lost','replay']){
        for(let qty=1;qty<=8;qty++)for(let limit=prices[0]-1;limit<=prices[2]+1;limit++){
          const input={symbol,product,qty,limit,tif,leverage,fault,wallet:500}
          const path=simulate(input),end=path.at(-1),perp=product==='perp'
          const amount=limit*qty/(perp?leverage:1)
          const band=perp&&Math.abs(limit-(symbol==='X'?100:50))>(symbol==='X'?5:2.5)
          const admitted=!band&&amount<=500
          const eligible=supply.filter(p=>p<=limit).slice(0,qty)
          const denied=!admitted||tif==='POST'&&eligible.length>0||tif==='FOK'&&eligible.length<qty
          const payment=denied?0:eligible.reduce(add,0)
          for(const frame of path){
            const {order,paid,margin,cash,settled,matched,rest,left,killed,book,sellers}=frame
            assert.ok(Number.isSafeInteger(order)&&Number.isSafeInteger(margin))
            assert.ok(Math.min(order,cash,margin,left,rest,killed,settled,...book)>=0)
            assert.equal(matched+rest+left+killed,qty)
            assert.equal(matched+book.reduce(add,0),7)
            assert.ok(settled<=matched)
            assert.equal(order+cash+margin+(perp?0:paid),50000)
            assert.equal(sellers.reduce(add,0),perp&&settled?-settled:paid)
            if(perp)assert.equal(margin*leverage,paid)
          }
          assert.equal(end.settled,denied?0:eligible.length)
          assert.equal(end.paid,payment*100)
          assert.equal(end.order,0)
          assert.equal(end.rest,0)
          assert.equal(end.cash,50000-payment*100/(perp?leverage:1))
          if(admitted)assert.equal(end.cursor,end.events.at(-1).id)
        }
      }
    }
  }
})
