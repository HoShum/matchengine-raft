import test from 'node:test'
import assert from 'node:assert/strict'
import { collect } from '../build.mjs'
import '../assets/policies.js'
const {parts,verify,report,normalize}=DesignPolicies
const contract={
  book:[1,2,0,1],spot:[2,1,2,0],position:[0,2,1,1],risk:[1,0,1,2],recovery:[1,2,1,0]
}
const combinations=p=>p.decisions.reduce((xs,[,choices])=>xs.flatMap(x=>choices.map((_,j)=>[...x,j])),[[]])
const numeric=v=>Number(v.replace('−','-'))
test('five design tasks exercise 20 decisions on 30 independent tapes and all 351 local policy combinations',()=>{
  const ids=new Set(collect().map(l=>l.id))
  assert.deepEqual(parts.map(p=>p.key),Object.keys(contract))
  let n=0,observations=0
  for(const part of parts){
    assert.equal(part.experiments.length,6)
    assert.ok(ids.has(part.draft))
    assert.equal(part.decisions.length,4)
    assert.equal(new Set(part.experiments.map(x=>x.name)).size,6)
    const original=structuredClone(part.experiments)
    for(const fixture of original){
      assert.ok(ids.has(fixture.lesson))
      assert.equal(fixture.expected.length,part.labels.length)
    }
    const good=[]
    for(const picks of combinations(part)){
      const result=verify(part,picks)
      n++
      assert.equal(result.passed,result.rows.filter(x=>x.miss===-1).length)
      if(result.passed===original.length)good.push(picks)
      for(const row of result.rows){
        assert.equal(row.miss,row.frames.findIndex(f=>f.actual!==f.expected))
        assert.equal(row.ok,row.frames.every(f=>f.ok))
        for(const frame of row.frames){
          observations++
          const fields=[frame.actual,frame.expected,frame.name,frame.note]
          assert.ok(fields.every(x=>typeof x==='string'&&x.length>0&&!/NaN|Infinity|undefined|null/.test(x)),JSON.stringify(frame))
        }
      }
    }
    assert.deepEqual(good,part.key==='book'?[contract.book,[2,2,0,1]]:[contract[part.key]])
    assert.deepEqual(part.experiments,original)
    assert.ok(verify(part,part.start).passed<6)
  }
  assert.equal(n,351)
  assert.equal(observations,6*(81*4+54*5+81*6+54*7+81*6))
})
test('price-time indexes and minimum-price scans agree with a per-unit oracle on a different order grid',()=>{
  const p=parts[0]
  for(const a of [47,49,51])for(const b of [47,49,51])for(const c of [47,49,51]){
    for(const limit of [46,48,49,51])for(const q of [1,3,4,5,8]){
      const orders=[[a,2],[b,3],[c,1]]
      const units=orders.flatMap(([price,qty],i)=>Array.from({length:qty},()=>({price,id:'甲乙丙'[i]})))
        .filter(u=>u.price<=limit).sort((a,b)=>a.price-b.price).slice(0,q)
      const expected=[Array.from(new Set(units.map(u=>u.id))).join(' → ')||'无',String(units.length),String(units.reduce((s,u)=>s+u.price,0)),String(q-units.length)]
      for(const method of [1,2]){
        const actual=p.compute([method,2,0,1],{orders,q,limit}).actual
        assert.deepEqual(actual,expected)
      }
    }
  }
})
test('spot cash, fee accounts and active holds balance, and liquidation transfers include any uncovered loss',()=>{
  const spot=parts[1],risk=parts[3]
  for(const row of verify(spot,contract.spot).rows){
    const [free,held,paid,fee]=row.frames.slice(1).map(f=>numeric(f.actual))
    assert.equal(Math.round((free+held+paid+fee)*100),row.data.wallet*100)
    if(row.data.end)assert.equal(held,0)
  }
  for(const row of verify(risk,contract.risk).rows){
    const data=row.data
    const [user,pool,short]=row.frames.slice(4).map(f=>numeric(f.actual))
    const actual=row.frames[3].actual==='全平'?data.qty*(data.exit-data.entry):0
    assert.ok(Math.abs(user+pool-data.pool-short-actual)<1e-9)
    assert.ok(pool>=0&&short>=0)
  }
})
test('corrupt settings cannot forge scores, reports are repeatable and expose early disagreements',()=>{
  assert.deepEqual(normalize(null),normalize({book:[-1,3,true,'0']}))
  assert.deepEqual(normalize({book:[1,1]}).book,[1,1,1,0])
  assert.throws(()=>verify(parts[0],[2,1,-1,1]),/无效/)
  assert.throws(()=>verify({},[]),/无效/)
  assert.throws(()=>verify(parts[0],null),/无效/)
  const text=report(contract)
  assert.equal(text,report(normalize(contract)))
  assert.equal((text.match(/### /g)||[]).length,30)
  assert.match(text,/已通过 30 \/ 30/)
  assert.ok(!text.includes('首个差异出现在'))
  assert.match(report(),/首个差异出现在「逐笔对手」/)
})
