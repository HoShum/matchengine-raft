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
  function grade(values,items=problems){
    return items.map(([name,answer,hint],i)=>{
      const text=String(values[i]??'').trim().replaceAll('−','-')
      const ok=text!==''&&Number.isFinite(Number(text))&&Math.abs(Number(text)-answer)<1e-10
      return {name,ok,hint:ok?'正确':text?hint:'待填写'}
    })
  }
  function normalize(data,items=tasks){
    return items.map((_,i)=>{
      const d=data?.[i]
      return {text:typeof d?.text==='string'?d.text:'',primary:d?.primary===true,extra:d?.extra===true}
    })
  }
  function score(data,items=tasks){
    let points=0,filled=0
    const pending=[]
    normalize(data,items).forEach(({text,primary,extra},i)=>{
      const valid=!!text.trim()
      if(valid)filled++
      if(primary&&valid)points+=60/items.length
      else pending.push(i+1)
      if(extra&&valid)points+=40/items.length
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
  const optionBook={
    prefix:'O9',name:'期权服务',link:'options',start:10,
    brief:'基金 W，六月和九月各挂牌 50、55 两档看跌，每张 10 份。主线为六月 50 看跌。标的 48，每张压力 65，标准五倍，使用默认底线与系数。买方 400、卖方 500 美元。卖方先挂一张 3 和一张 4，买方再挂两张限价 3，仅匹配一张后分别撤余，交易和结算费用均为零。锁定标的 42，每批一位。买方结算后换机，第二台看到 40。',
    defense:'改为九月 55 看跌。标的 50，压力 70，乘数 10。买方以 4 限价，买三张。卖方事先挂两张 3.5 和一张 4.5，按较优卖价成交两张，撤掉剩余部分。结算价 46。其余沿用主线。解释为什么要分开记录双方的冻结和标的价格。',
    tasks:[
      ['挂牌与身份','画出四张看跌期权的目录、三只钟和各自的撮合目标。给两个必拒的输入。','同标的不同期限、行权价不会串簿','说明金额单位、到期权利与阶段约束'],
      ['数据契约','画出报价、客户订单、撮合事件和结算记录的读写者、字段与重试身份。','每次资金变更只有一方负责记账','能解释旧报价、同键异价和缺失绑定'],
      ['逐笔分录','从初始资金算到成交一张、撤掉一张。分开实缴保证金、订单冻结和可用。','双方的金额与一对仓位各可复算','能验证重复成交、超量减仓及资金守恒'],
      ['跨机恢复','写下首次锁价、逐户支付、重启和收到冲突价格的处理顺序。','后一页复用原价，旧收据不再支付','给出结算阻断、未覆盖金额及终局验证'],
      ['独立验收','换成九月 55 看跌，独立回答十个数字，设计一个会失败的恢复实验。','能对照独立期望核对金额与余额','解释错误证据、处理策略及可验证的恢复条件']
    ],
    problems:[
      ['每张名义金额',550,'先比较标的与行权价'],
      ['每张初始要求',121,'压力、比例和五倍杠杆三选一，再乘初始系数'],
      ['每张维持要求',56,'维持列没有杠杆项'],
      ['买方原预留',120,'按三张限价预留'],
      ['卖方原预留',363,'初始要求按三张放大'],
      ['成交后买方仍冻结',50,'原预留减实际成交支出，尚未撤余'],
      ['撤余后卖方可用',328,'已收到两张权利金，还要锁两张保证金'],
      ['两张到期毛额',180,'看跌取行权价高过结算价的部分'],
      ['买方最终余额',510,'扣实际支出再加到期毛额'],
      ['卖方最终余额',390,'归还全部实缴，算入先前权利金和到期支付']
    ],
    feedback:'补一条价格冲突时不会改写已兑金额的证明。'
  }
  const deliveryBook={
    prefix:'C9',name:'交割服务',link:'delivery',start:15,
    brief:'六月、九月两份 BTCUSD 反向交割，每张 50 美元，整张，价格步长一美元。单一档允许四倍，维持率 1%，无扣减，双方各有 0.04 BTC。六月先挂卖八张，买方按同价 10000 申请十二张，实际成交八张。两边开仓与到期各收五基点。停盘后撤余，交割均价 12500。每批一位，先多后空，第一批完毕换进程，新进程看见 12000。假设未提前强平。',
    defense:'换九月。按 12500 同价，先挂卖十二张，买方申请十五张，实际成交十二张，随后撤余。交割价 12000，其他金额、面值、保证金和费率同主线。用 BTC 填十项答辩，毛亏写负数。设计一个总账能对上而用户收到错误金额的反例。',
    tasks:[
      ['产品规格','画出两个月份的合约、计价单位、价量步长、费率、交易和交割日历。','美元面值与 BTC 资金单位能相互推导','给出两处拒绝边界并分开各期订单簿'],
      ['消息与崩溃点','标出账本、投递、撮合、回执与标记的读写责任和重试身份。','能处理未知绑定、响应丢失和重复成交','按交易阶段区分未知、待撤和真实终态'],
      ['逐户账务','从两人初始资金写到冻结、部分成交、停盘、撤余和最终收据。','每步的币量、张数、费用账户均可核对','解释第一批后清算差额与第二批完成的总和'],
      ['风险和恢复','算出风险边界，写出断流、无证据、冲突报价和第一批后换机的验收。','不能靠旧价或新报价覆盖已有条款','能区分未完成用户、保险和终态核对'],
      ['独立答辩','换到九月计算十个数字，补一条总账相等但逐户错误的反例。','答辩各金额和符号均能手工复算','列出事后查证原价、张数与费用的依据']
    ],
    problems:[
      ['买方申请的币名义',.06,'十五张按入场报价换算'],
      ['买方申请初始抵押',.015,'币名义除以四倍'],
      ['买方最初费用预留',.00003,'按申请的全部数量准备'],
      ['买方撤余前订单冻结',.003006,'买方剩三张，押金和费用预留一起算'],
      ['多头持仓保证金',.012,'仅按实际十二张成交'],
      ['多头已付开仓费',.000024,'成交名义乘五个基点'],
      ['多头到期毛损益',-.002,'实际面值乘入场与交割倒数差'],
      ['每方交割费',.000025,'用交割价计算新的币名义'],
      ['多头最终可用',.037951,'初始钱包加毛损益，再减两次费用'],
      ['空头最终可用',.041951,'空方毛额反号，费用仍然扣除']
    ],
    feedback:'核对两人余额和费用总和后，再检查一次每个人的方向。'
  }
  // Extra workbooks have separate keys and leave the ten original draft numbers unchanged.
  const allBooks=[optionBook,deliveryBook]
  const allTasks=tasks.concat(...allBooks.map(book=>book.tasks))
  function bookFor(id){
    const prefix=id.split('.')[0]
    if(prefix==='D1')return {tasks,problems,prefix,name:'交易系统',link:'design',start:0,feedback:'继续写下为什么 39 和 38 会有不同决定。'}
    return allBooks.find(book=>book.prefix===prefix)
  }
  function extraMD(book,data,template=false){
    const pages=normalize(data,book.tasks),summary=score(pages,book.tasks)
    let md='# 我的'+book.name+'设计稿\n\n每题关键项 12 分，完整性 8 分。先写下推导，再用可验证的结果自评，空白题不得分。\n\n'
    md+='## 主线\n\n'+book.brief+'\n\n## 变式答辩\n\n'+book.defense+'\n\n'
    if(!template)md+='已写 '+summary.filled+' / 5 题，自评 '+summary.points+' / 100。\n\n'
    book.tasks.forEach(([name,goal,main,extra],i)=>{
      const d=pages[i]
      md+='## '+book.prefix+'.'+(i+1)+'　'+name+'\n\n'+goal+'\n\n'+(d.text.trim()||'（写下方案、算式与反例）')+'\n\n- ['+(d.primary?'x':' ')+'] 关键项 12 分 · '+main+'\n- ['+(d.extra?'x':' ')+'] 完整性 8 分 · '+extra+'\n\n'
    })
    return md+'## 答辩核算表\n\n'+book.problems.map(([name])=>'- '+name+'　________').join('\n')+'\n'
  }
  function mountDefense(el){
    const book=bookFor(document.body.dataset.id)
    const problems=book.problems
    const ui=el.querySelector('.lab-ui')
    ui.innerHTML='<div class="lab-header"><h3>独立答辩 · 核对'+problems.length+'个数字</h3></div><form class="exam"><div class="fields">'+problems.map(([name],i)=>'<label>'+name+'<input name="q'+i+'" type="number" step="any" autocomplete="off"><small></small></label>').join('')+'</div><button type="submit">逐项核对</button></form><p class="verdict" aria-live="polite">先在纸上演算。输入时只填数字，亏损填负数。</p>'
    const fields=Array.from(ui.querySelectorAll('input'))
    const report=ui.querySelector('.verdict')
    ui.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const checks=grade(fields.map(x=>x.value),problems),n=checks.filter(c=>c.ok).length
      fields.forEach((input,i)=>{
        input.nextSibling.textContent=checks[i].hint
        input.setAttribute('aria-invalid',String(!checks[i].ok))
      })
      report.textContent='通过 '+n+' / '+checks.length+' 项。'+(n===checks.length?book.feedback:'逐项看提示，再核对一次。')
    }
    for(const input of fields)input.oninput=()=>{
      input.removeAttribute('aria-invalid')
      input.nextSibling.textContent=''
      report.textContent='输入已更新，请重新核对。'
    }
  }
  globalThis.DesignStudio={tasks,problems,normalize,grade,score,exportMD,mountDefense,extraMD,bookFor,allBooks,allTasks}
})()

;(() => {
  'use strict'
  if(typeof document==='undefined')return
  const studio=globalThis.DesignStudio,{id,root}=document.body.dataset
  const book=studio.bookFor(id)
  if(!book)return
  const basic=book.prefix==='D1'
  const index=Number(id.split('.')[1])-1
  const [name,goal,primary,extra]=book.tasks[index]
  const key=i=>'matchengine-course-draft-v1-'+(book.start+i)
  function load(){
    return studio.normalize(book.tasks.map((_,i)=>{
      try{return JSON.parse(localStorage.getItem(key(i)))}catch{return null}
    }),book.tasks)
  }
  const data=load()
  const box=document.createElement('section')
  box.className='studio'
  box.id='draft'
  box.innerHTML='<div class="lab-header"><h3>我的设计稿 · '+name+'</h3><span class="autosave"></span></div>'+
    '<label>'+goal+'<textarea rows="6" maxlength="20000" placeholder="写下自己的方案、算式或反例。请勿填写真实账号与密钥。"></textarea></label>'+
    '<fieldset><legend>书面方案自评</legend><label><input type="checkbox" name="primary"><span>关键项 '+(basic?6:12)+' 分　'+primary+'</span></label><label><input type="checkbox" name="extra"><span>完整性 '+(basic?4:8)+' 分　'+extra+'</span></label></fieldset>'+
    '<div class="score"></div><progress value="0" max="100" aria-label="毕业设计自评总分"></progress>'+
    '<div class="options"><button class="save-md" type="button">导出'+(basic?'十':'五')+'题设计稿</button><a href="'+root+book.link+'/workbook.md" class="template">空白模板</a></div><small class="caution"></small>'
  const bench=document.createElement('a')
  const section=['book','recovery','recovery','book','spot','risk','recovery','spot','recovery','position'][index]
  bench.href=root+'design/acceptance.html#plan-'+section
  bench.className='template'
  bench.textContent='用反例验收方案'
  if(basic)box.querySelector('.options').append(bench)
  const host=document.querySelector('article .lab')
  host.before(box)
  const one=sel=>box.querySelector(sel),input=one('textarea')
  const checks=[...box.querySelectorAll('input')]
  const page=data[index]
  input.value=page.text
  for(const el of checks)el.checked=page[el.name]
  let error=false
  function render(){
    const {points,filled,pending}=studio.score(data,book.tasks)
    for(const el of checks)el.disabled=!page.text.trim()
    one('.score').textContent='已写 '+filled+' / '+book.tasks.length+' 题　·　自评 '+points+' / 100 分　·　'+(pending.length?'还有 '+pending.length+' 项关键证据待核对':'关键项全已自评')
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
    const url=URL.createObjectURL(new Blob([basic?studio.exportMD(latest):studio.extraMD(book,latest)],{type:'text/markdown;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url
    link.download='我的'+book.name+'设计稿.md'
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
