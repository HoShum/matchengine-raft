import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { collect,root } from '../build.mjs'
import { revision,modules } from '../course.mjs'
import { questions } from '../review.mjs'
import '../assets/review.js'
import '../assets/policies.js'
import '../assets/studio.js'
import '../assets/record.js'
const lessons=collect()
const entries=modules.flatMap(([key])=>questions.filter(q=>q.module===key).map((q,i)=>({key:key+'-'+(i+1),lesson:q.lesson,answer:q.answer,choice:!!q.options})))
const rec=CourseRecord.create(lessons,entries,revision)
const study='mer-tutorial-v1',review='trade-course-review-v1',speed='trade-course-speed',plan='trading-design-policy-v1',draft=i=>'matchengine-course-draft-v1-'+i
function mock(entries={},fail=''){
  const values=new Map(Object.entries(entries))
  return {values,getItem:key=>values.get(key)??null,setItem(key,value){if(key===fail)throw Error('quota');values.set(key,value)},removeItem(key){values.delete(key)}}
}
const json=JSON.stringify
const notes={text:'我的设计 <b>1</b>\n第二行',primary:true,extra:false}
const options=DesignPolicies.normalize()
options.book=[1,2,0,1]
const source=mock({
  [study]:json({last:'E1.2',done:['F1.1','F1.1','F1.2','no lesson']}),
  [draft(0)]:json(notes),[plan]:json(options),[speed]:'2',[review]:json({'F1-1':'55','R3-1':'9.9',unrelated:'1'}),
  other:'ignored','another-app':'private-value'
})
const sample=rec.read(source)
test('records match the live questions and travel to blank storage without unrelated application data',()=>{
  const home=readFileSync(resolve(root,'learning_roadmap.html'),'utf8')
  const encoded=home.match(/data-questions="([^"]+)"/)[1]
  assert.deepEqual(JSON.parse(encoded.replaceAll('&quot;','"')),entries)
  assert.doesNotMatch(json(sample),/private-value|unrelated|another-app|no lesson/)
  assert.deepEqual(rec.parse(json(sample)),sample)
  const other=mock({another:'remember'})
  const saved=rec.apply(other,rec.parse(json(sample)))
  assert.deepEqual(saved,sample)
  assert.deepEqual(rec.read(other),sample)
  assert.equal(other.getItem('another'),'remember')
  const result=rec.summary(saved)
  assert.equal(result.answered,2)
  assert.equal(result.right,1)
  assert.equal(result.wrong,1)
  assert.equal(result.misses[0].lesson,'F1.1')
  assert.equal(result.incomplete.id,'F1.3')
  assert.equal(result.draft.points,6)
  assert.equal(result.draft.filled,1)
  assert.equal(saved.plan.book[0],1)
})
test('merging preserves new local notes, submitted answers, speed, current chapter and the complete plan',()=>{
  const local={text:'设备二的方案',primary:false,extra:true}
  const other=mock({
    [study]:json({last:'F1.4',done:['F1.3','F1.4','F1.5','F1.6']}),
    [draft(0)]:json(local),[draft(2)]:json(notes),[plan]:json(DesignPolicies.normalize()),[speed]:'0.7',
    [review]:json({'F1-1':'56'})
  })
  const next=rec.merge(rec.read(other),sample)
  assert.deepEqual(rec.apply(other,sample),next)
  assert.deepEqual(rec.apply(other,sample),next)
  assert.equal(next.done.length,6)
  assert.equal(next.speed,'0.7')
  assert.equal(next.last,'F1.4')
  assert.equal(next.answers['F1-1'],'56')
  assert.equal(next.answers['R3-1'],'9.9')
  assert.deepEqual(next.drafts[0],local)
  assert.deepEqual(next.drafts[2],notes)
  assert.deepEqual(next.plan,DesignPolicies.normalize())
  assert.equal(rec.summary(next).nextTest.key,'F1-2')
  const finished=rec.summary({...next,answers:Object.fromEntries(entries.map(q=>[q.key,String(q.answer)])),done:lessons.map(l=>l.id)})
  assert.equal(finished.right,69)
  assert.equal(finished.nextTest,undefined)
  assert.equal(finished.incomplete,undefined)
})
test('invalid or oversized input is rejected before writing, including an impossible rule or an unknown answer',()=>{
  assert.throws(()=>rec.parse('invalid JSON'),/格式有误/)
  assert.throws(()=>rec.parse('a'.repeat(CourseRecord.limit+1)),/格式有误/)
  assert.throws(()=>rec.parse(json({...sample,revision:'old'})),/其他源码版本/)
  for(const change of [{format:''},{done:['Q4']},{last:'invalid'},{speed:'10'},{answers:[]},{answers:{x:'7'}},
    {answers:{'F1-2':'9'}},{answers:{'F1-1':'1'.repeat(25)}},{drafts:[]},{drafts:[{...notes,text:'a'.repeat(20001)},...sample.drafts.slice(1)]},
    {plan:{bad:'1'}},{plan:{...sample.plan,book:[1,2,3,4]}},{plan:{...sample.plan,book:[1]}}]){
    assert.throws(()=>rec.parse(json({...sample,...change})),/格式有误/)
  }
  assert.equal(rec.read(mock({[review]:'bad'})).answers['F1-1'],undefined)
})
test('an interrupted write restores earlier values and the old progress is still readable',()=>{
  const old={[study]:json({done:['P1.3'],last:'P1.3'}),keep:'other'}
  const limited=mock(old,draft(0))
  assert.throws(()=>rec.apply(limited,sample),/quota/)
  assert.deepEqual(Object.fromEntries(limited.values),old)
  assert.equal(rec.read(limited).last,'P1.3')
})
