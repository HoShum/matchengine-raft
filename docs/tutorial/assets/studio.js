// Only synthetic lesson data and the learner's own local notes. No server-side storage.
;(() => {
  'use strict'
  const tasks = [
    ['产品规则','分别写交付物、价格与数量单位、允许的订单、资金来源、拒绝矩阵和六条验收承诺。','两个产品的资金与目标隔离','正向例子和拒绝例子都有可判定结果'],
    ['服务边界','用箭头画六条泳道。在每次独立提交旁注明主键、持久记录及可重放的动作。','每条资金变动只有一个权威写入方','绑定竞速、划转中断和价格失效都能解释'],
    ['接口与状态','列出下单、查单、撤余、查账户的输入输出，画出状态迁移和冲突分支。','认证归属和同键冲突均有检查','区分初始条款、当前条款、执行量和待办'],
    ['订单簿','设计两侧排序与撤单索引，手算对手、价格、数量、余量，再给一个同价竞争反例。','顺序可重放且委托量守恒','空簿、不交叉、部分成交与终态都能退出'],
    ['现货交割','写两币分录和冻结变化，再加入双边计价币费率。说明错误页如何回滚。','逐资产守恒且每一笔冻结有明确归属','费用、退款、重复事件与失败页均可复算'],
    ['永续风险','列开仓、撤余、资金费和两次估值。算出强平指令、实际损益与保险差额。','逐仓抵押、可减量及资金费不能重复认领','保护价、处置不足、费用与差额核对完整'],
    ['故障处置','选取两处断点。写调查凭据、禁止动作、恢复路径和允许重新开放的证据。','未知结果不盲目退款或重新成交','分别验证丢回复、超窗、重放和解除保护'],
    ['独立对账','写四条判定式。对每种差异注明比较时点、查证顺序和有授权的修复方式。','跨单元各有成交证据，托管差异可追溯','对账覆盖局部守恒、权利归属、在途及重复更正'],
    ['容量与压测','给出单位、输入率、积压、追赶时间、边界与压测清单。写下过载时的取舍。','超出保留窗口后不跳失历史','区分恢复前后速率并给出可观测的预警'],
    ['独立答辩','写新盘口的完整计算，并任选断点讲解。给出上线前仍需补齐的安全边界。','能够独立核对两本账，并保护越权访问','新题九项可复算，断点与真实系统边界可解释']
  ]
  const problems=[
    ['成交量 Y',3,'按价格门槛逐档消耗'],
    ['实际成交额',144,'使用各挂单的真实价格'],
    ['现货撤前冻结',101,'从原始预留减实际支付'],
    ['现货撤后可用',356,'把未使用的明细全部返还'],
    ['永续均价',48,'用成交数量做权重'],
    ['撤后仓位抵押',28.8,'按初始名义和杠杆核对'],
    ['标记 39 时权益',1.2,'记得先结清旧仓资金费'],
    ['标记 38 时权益',-1.8,'价格每下降 1，权益会改变多少'],
    ['保险池最终额',15.2,'区分实际与用户承担的平仓损失']
  ]
  function grade(values){
    return problems.map(([name,answer,hint],i)=>{
      const text=String(values[i]??'').trim().replaceAll('−','-')
      const ok=text!==''&&Number.isFinite(Number(text))&&Math.abs(Number(text)-answer)<1e-8
      return {name,ok,hint:ok?'正确':text?hint:'待填写'}
    })
  }
  function normalize(data){
    return tasks.map((_,i)=>{
      const d=data?.[i]
      return {text:typeof d?.text==='string'?d.text:'',primary:d?.primary===true,extra:d?.extra===true}
    })
  }
  function score(data){
    let points=0,filled=0
    const pending=[]
    normalize(data).forEach(({text,primary,extra},i)=>{
      const valid=!!text.trim()
      if(valid)filled++
      if(primary&&valid)points+=6
      else pending.push(i+1)
      if(extra&&valid)points+=4
    })
    return {points,filled,pending}
  }
  function exportMD(data,template=false){
    const pages=normalize(data),summary=score(pages)
    const ref=template?'参考 [毕业设计第一题](01_blueprint/01_charter.md)，逐题独立完成后再对照参考设计。':'依据自己的文字与证据自评，每节 10 分。'
    let md='# 我的交易系统设计稿\n\n'+ref+' 关键项每题 6 分，完整性每题 4 分。没有书面方案的题不计分。建议至少 80 分且关键项全部通过。\n\n'
    md+='## 统一案例\n\n两个独立的 Y 市场各有买方可用 500 USDT。三位卖家分别挂 2 枚 × 48、1 枚 × 51、4 枚 × 52。买 4 枚，限价 51，允许挂单，收到第一批成交后撤余。价格与数量步长均为 1，手续费为零。永续初始标记 50，5 倍逐仓，维持率 1%，保护带 500 基点，保险池初始 20。\n\n'
    md+='第 5 题另算买 10、卖 5 基点的计价币费用。第 6 题资金费指数增加 0.1，标记依次 40、39，假设强平价位实际成交 38，处置费为零。第 7 题模拟投递成功、丢回复和进程重启。第 8 题追查无主冻结 6、跨单元缺一侧、托管 170 与负债 200 的差异。第 9 题每秒 5,000 请求，每请求 2.4 个事件，停 18 秒，恢复后每秒处理 16,000，保留 262,144 条。\n\n'
    md+='答辩换一份卖盘，1 枚 × 46、2 枚 × 49、4 枚 × 50。买入 5 枚限价 49，随后撤余。初始标记 48，资金费指数增加 0.2，后续标记 39、38，假设强平实际成交价 37。其余条件同主例。\n\n'
    if(!template)md+='已写 '+summary.filled+' / 10 题，自评 '+summary.points+' / 100。'+(summary.pending.length?'待证实的关键项为第 '+summary.pending.join('、')+' 题。':'所有关键项已自行核对。')+'\n\n'
    tasks.forEach(([name,goal,primary,extra],i)=>{
      const d=pages[i]
      md+='## D1.'+(i+1)+'　'+name+'\n\n'+goal+'\n\n'+(d.text.trim()||'（写下方案、算式与反例）')+'\n\n- ['+(d.primary?'x':' ')+'] 关键项 6 分 · '+primary+'\n- ['+(d.extra?'x':' ')+'] 完整性 4 分 · '+extra+'\n\n'
    })
    return md.trimEnd()+'\n'
  }
  function mountDefense(el){
    const ui=el.querySelector('.lab-ui')
    ui.innerHTML='<div class="lab-header"><h3>独立答辩 · 核对九个数字</h3></div><form class="exam"><div class="fields">'+problems.map(([name],i)=>'<label>'+name+'<input name="q'+i+'" type="number" step="any" autocomplete="off"><small></small></label>').join('')+'</div><button type="submit">逐项核对</button></form><p class="verdict" aria-live="polite">先在纸上演算。输入时只填数字，亏损填负数。</p>'
    const fields=Array.from(ui.querySelectorAll('input'))
    const report=ui.querySelector('.verdict')
    ui.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const checks=grade(fields.map(x=>x.value)),n=checks.filter(c=>c.ok).length
      fields.forEach((input,i)=>{
        input.nextSibling.textContent=checks[i].hint
        input.setAttribute('aria-invalid',String(!checks[i].ok))
      })
      report.textContent='通过 '+n+' / '+checks.length+' 项。'+(n===checks.length?'继续写下为什么 39 和 38 会有不同决定。':'逐项看提示，再核对一次。')
    }
    for(const input of fields)input.oninput=()=>{
      input.removeAttribute('aria-invalid')
      input.nextSibling.textContent=''
      report.textContent='输入已更新，请重新核对。'
    }
  }
  globalThis.DesignStudio={tasks,problems,normalize,grade,score,exportMD,mountDefense}
})()

;(() => {
  'use strict'
  if(typeof document==='undefined')return
  const studio=globalThis.DesignStudio,{id,root}=document.body.dataset
  if(!/^D1\.\d+$/.test(id))return
  const index=Number(id.split('.')[1])-1
  const [name,goal,primary,extra]=studio.tasks[index]
  const key=i=>'matchengine-course-draft-v1-'+i
  function load(){
    return studio.normalize(studio.tasks.map((_,i)=>{
      try{return JSON.parse(localStorage.getItem(key(i)))}catch{return null}
    }))
  }
  const data=load()
  const box=document.createElement('section')
  box.className='studio'
  box.id='draft'
  box.innerHTML='<div class="lab-header"><h3>我的设计稿 · '+name+'</h3><span class="autosave"></span></div>'+
    '<label>'+goal+'<textarea rows="6" maxlength="20000" placeholder="写下自己的方案、算式或反例。请勿填写真实账号与密钥。"></textarea></label>'+
    '<fieldset><legend>书面方案自评</legend><label><input type="checkbox" name="primary"><span>关键项 6 分　'+primary+'</span></label><label><input type="checkbox" name="extra"><span>完整性 4 分　'+extra+'</span></label></fieldset>'+
    '<div class="score"></div><progress value="0" max="100" aria-label="毕业设计自评总分"></progress>'+
    '<div class="options"><button class="save-md" type="button">导出十题设计稿</button><a href="'+root+'design/workbook.md" class="template">空白模板</a></div><small class="caution"></small>'
  const bench=document.createElement('a')
  const section=['book','recovery','recovery','book','spot','risk','recovery','spot','recovery','position'][index]
  bench.href=root+'design/acceptance.html#plan-'+section
  bench.className='template'
  bench.textContent='用反例验收方案'
  box.querySelector('.options').append(bench)
  const host=document.querySelector('article .lab')
  host.before(box)
  const one=sel=>box.querySelector(sel),input=one('textarea')
  const checks=[...box.querySelectorAll('input')]
  const page=data[index]
  input.value=page.text
  for(const el of checks)el.checked=page[el.name]
  let error=false
  function render(){
    const {points,filled,pending}=studio.score(data)
    for(const el of checks)el.disabled=!page.text.trim()
    one('.score').textContent='已写 '+filled+' / 10 题　·　自评 '+points+' / 100 分　·　'+(pending.length?'还有 '+pending.length+' 项关键证据待核对':'关键项全已自评')
    one('progress').value=points
    one('.autosave').textContent=error?'本机未保存':page.text?'已在本机保存':'仅在本机'
    one('.caution').textContent=error?'浏览器未允许保存，请在离开前导出本页设计稿。':location.protocol==='file:'&&!window.courseVolume?'直接打开单个文件时，浏览器可能隔离各页数据。建议用本地服务或单文件版统一保存。':'按当前浏览器和站点保存。自评不代替独立评审，换设备前请导出。'
  }
  function store(){
    page.text=input.value
    for(const el of checks){
      if(!page.text.trim())el.checked=false
      page[el.name]=el.checked
    }
    try{localStorage.setItem(key(index),JSON.stringify(page));error=false}catch{error=true}
    render()
  }
  input.oninput=store
  for(const el of checks)el.onchange=store
  one('.save-md').onclick=()=>{
    const latest=load()
    latest[index]=page
    const url=URL.createObjectURL(new Blob([studio.exportMD(latest)],{type:'text/markdown;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url
    link.download='我的交易系统设计稿.md'
    box.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  render()
  const reference=document.createElement('details')
  reference.className='reference'
  reference.innerHTML='<summary>参考设计与验算　·　独立完成后展开</summary>'
  const first=host.nextElementSibling,stop=document.getElementById('quiz')
  if(!first||!stop)return
  first.before(reference)
  while(reference.nextElementSibling&&reference.nextElementSibling!==stop)reference.append(reference.nextElementSibling)
  function reveal(){
    const target=document.getElementById(location.hash.slice(1))
    if(target&&reference.contains(target)){
      reference.open=true
      target.scrollIntoView({block:'start'})
    }
  }
  window.addEventListener('hashchange',reveal)
  reveal()
})()
