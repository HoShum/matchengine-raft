import test from 'node:test'
import assert from 'node:assert/strict'
import { questions } from '../review.mjs'
import { modules } from '../course.mjs'
import '../assets/review.js'

const {check,totals}=globalThis.Review
test('43 packs each begin with a separately computed number, followed by two choices',()=>{
  const values=[2*10+3*12,4-(6-3-2),(50*2+3*55)/5,11-7,Math.floor(5/2)+1,10-3-4,
    320-2*80-3*40,Math.ceil(7*13*(1+.0015)*100)/100,4*15-3*15,40*6-37*4,600*12,
    -4*(82-75),450/5+450*.002,(45*2+51*4)/6,5+.2*(20-5),4*(.55-.4),30+5*(35-40)-1,
    1+Math.ceil(129/64),
    (75-68-3)*20,.6*.5*100,(2.6+3.2)/2,2*Math.ceil(Math.max(1850,10000/5,1000)*11/10),
    2+4,(3+3*7)/4,800+8+16-750-50,(92-80)*50*.99,3*4*2,
    8*50/20000,2/(1/12000+1/24000),(.2+.0005)*.05*1e8,3+4,(19000*2+22000)/3,
    10-Math.floor(8/1.25),.05-.000025+.01-.00002,1+Math.ceil(193/64),12*50/10000*(.25+.0005),
    24000/(3000-2200),3,Math.floor(890/80),3+8,Math.floor(40/(99/20+10))*99/20,
    Math.max(5,5+2),1250000+3125-1000000-100000]
  assert.equal(questions.length,values.length*3)
  let i=0
  for(const [key] of modules){
    const [num,a,b]=questions.filter(q=>q.module===key)
    assert.equal(num.options,null)
    assert.ok(Math.abs(num.answer-values[i++])<1e-9,num.lesson)
    for(const choice of [a,b]){
      assert.equal(choice.options.length,3)
      assert.ok(choice.options[choice.answer])
      assert.ok(choice.why.length>=30,choice.lesson)
    }
  }
})
test('review rejects empty or malformed input, accepts negative signs and full-width numbers',()=>{
  const n={answer:-.5},single={choice:true,answer:0}
  for(const value of [null,undefined,'','  ','1e3',' 3,6','0x1','NaN','Infinity','-123.2.4','-.'])assert.equal(check(n,value),null)
  for(const value of ['−0.5',' －０.５ ','-.50'])assert.equal(check(n,value),true)
  assert.equal(check(single,0),true)
  assert.equal(check(single,'1'),false)
  assert.equal(check(single,''),null)
  assert.equal(check(single,'3'),null)
  assert.deepEqual(totals({a:0,b:'1',d:'unrelated'},['a','b','c'].map(key=>({...single,key}))),{right:1,wrong:1,remaining:1})
})
