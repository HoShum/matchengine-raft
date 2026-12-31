// Each pair is a separate, deterministic exercise. The transcript shares these exact states.
;(() => {
  'use strict'
  const cases=[]
  function exercise(key,title,lead,links,fields,steps){
    cases.push({key,title,lead,links:links.split(' '),fields:fields.split(' '),steps})
  }
  // Each challenge has one safe next step. The other two choices explain a specific failure.
  const step=(name,option,coin,note,decision)=>({name,option,coin,note,decision})
  const ask=(prompt,correct,...items)=>({prompt,correct,answers:items.map(pair=>pair.split('｜'))})
  exercise('reserve','成交降价','期权买方限价 4 买一张，钱包有 800 美元。交割按 20000 买十张，五倍，冻结后只余四万聪。两张单都以更低的价格全部成交。',
    'O4.2 C3.8 R4.11 R5.14','冻结美元 实付美元 可用美元 订单余聪 实押聪 可用聪',[
    step('先按限价准备',[404,0,396],[1002500,0,40000],'期权预留权利金加 1% 费用。交割每张面值 100 美元，按五个基点预留成交费。实押只统计归属持仓的抵押。'),
    step('权利金 3.8，交割成交价 19000',[404,0,396],[1002500,0,40000],'回执已到，尚未动账。现在要算价款、费用以及交割持仓需要的抵押。',
      ask('两个买方都会拿到退款吗？',1,'都会，先退掉报价差额｜反向合约用相同美元面额除以更低的价格，需要的币量反而增加。','期权有余款，交割要重算币抵押｜期权实际支出为 380 × 1.01。交割名义量从 0.05 增至约 0.05263 BTC。','只按限价记账｜限价用于控制最坏成交条件。真实成交价已经明确，不能继续替代实际价款。')),
    step('按真实价格扣费',[20.2,383.8,396],[999868,0,40000],'拆成算术步骤观察。期权剩 404 − 383.8。交割费 2632 聪，订单余额 999868 聪。各步不代表外部可见的独立提交。'),
    step('归还期权余款，转交割抵押',[0,383.8,416.2],[0,999868,40000],'交割初始目标向上取整为 1052632 聪。需要补 52764 聪，可用却只有 40000。',
      ask('交割仓位的实押栏最终应填多少聪？',2,'1052632｜这是目标值。把差额当成已付，会让实押比实际资金多出 12764 聪。','999868｜这只算了订单余额，忽略了已经可以从本地可用补充的四万。','1039868｜本例没有其他可用款。剩余差额要留给后续风险核验。')),
    step('核对资金从哪里来',[0,383.8,416.2],[0,1039868,0],'期权 416.2 + 383.8 = 800 美元。交割 1039868 + 2632 = 1042500 聪。保留目标与实押的差别，不能把两本账加成一个数。')
  ])
  exercise('unbound','缺少绑定','期权有两位买家，每人一张，每份分别为 4 和 6。卖方费为零。交割同一买单先买四张再买六张。两边第二笔都缺少正确绑定。',
    'O6.8 C8.3 R4.19 R5.13','卖出张数 卖方可用 已记笔数 买入张数 试算张数 已记笔数',[
    step('回流两条真实成交',[0,5600,0],[0,0,0],'期权卖方存入一万，预留 4400。交割买方已经为十张留好钱。先把引擎回执和真实入账区分开。'),
    step('循环处理第一笔',[1,6000,1],[0,4,0],'沿调用过程暂停。期权已用 400 改变真实账户并登记已见身份。交割先用临时投影检验四张。'),
    step('第二笔查不到订单',[1,6000,1],[0,0,0],'两个页调用都返回错误，两个页末进度都没有更新。交割临时试算被丢弃。现在进程准备接班。',
      ask('应当怎么描述当前的真实持仓？',0,'期权记入一张，交割尚未入账｜期权在第二项失败之前已经留下第一项。交割没有进入真正执行整页的那一轮。','两边都没有入账｜页末进度没变不能证明每个操作都回滚。要查真实持仓和去重凭据。','两边都已入账第一笔｜交割的四张只出现在临时试算。真实买单的累计仍是零。')),
    step('补齐各自的身份依据',[1,6000,1],[0,0,0],'期权补写 18 号绑定。交割测试恢复真实对手 78 的原始消息。只有独立证据证明对应关系后才能重试，不能靠猜测替换对手。',
      ask('怎样避免修复时再给期权卖方多记 400？',2,'把第一笔改个事件号再交｜用了新身份，已见记录无法识别这笔旧交易。','共同跳过第一项｜交割第一笔还未入账。照此处理会把十张少算成六张。','保留原身份，按各自逻辑重放并复核｜本题去重记录仍在有效期。期权跳过已经完成的一项，交割重新试算两项。')),
    step('交割试算完整，期权续办',[2,6600,2],[0,10,0],'期权本轮跳过一笔、写入一笔，累计收到 1000，空两张均价 5。交割投影两笔都通过，准备进入写入循环。'),
    step('再投一次检查是否不变',[2,6600,2],[10,0,2],'交割已正式买入十张，抵押 0.01 BTC，临时投影结束。对两边原页各再试一次，张数和余额都不应重复增加。')
  ])
  exercise('stale','上游断流','从第零秒起，期权定价进程最后一次成功时间不动，宽限十秒。交割取一个宽两秒的独立窗口，零、一、二秒各有一笔，之后没有有效新点。',
    'O3.8 C5.8 R4.9 R5.17','经过秒 就绪状态 最近成功 窗口笔数 均价 末次有效秒',[
    step('两边都留着上次结果',[2,'可用','第 0 秒'],[3,21000,2],'交割样本为 20000、21000、22000，最少三笔。期权已有有效快照。两边先各记一张上次成功的凭据。'),
    step('尝试刷新，交割收到零值',[4,'宽限内','第 0 秒'],[3,21000,2],'假定期权进程仍允许沿用最近一次成功结果。交割无效价没有触发修剪窗口。两个页面还能看到数字。',
      ask('此时仅靠页面有价格就给期权卖方放行吗？',1,'只要可见就放行｜显示层还在宽限，账本相关的合约行和时间约束并没有被检查。','先查合约行、风险时刻与版本｜每个判断使用的时间和数据范围可能不同。进程就绪只是一项证据。','直接复用另一份合约的价格｜不同行权价的回购成本不同，不能挪用相邻合约的标记。')),
    step('刚到期权宽限边界',[10,'宽限内','第 0 秒'],[3,21000,2],'按本题的就绪规则，恰好十秒仍可通过。交割读取视图本身不会让旧点退出。'),
    step('继续断流到第六十五秒',[65,'不就绪','第 0 秒'],[3,21000,2],'期权已超时。交割窗口的样本数却没有变，读取时的结束时刻还在前进。',
      ask('要证明交割窗口真的覆盖近期市场，应多核对哪一列？',2,'只看视图的结束时刻｜读取动作可能更新计算区间的结束时间，原始正价样本却很旧。','只查样本数达到三｜样本数没有表达最后一次成功采样的时刻。','检查原始观察时间和窗口跨度｜这是额外验收条件。课程所读路径没有把所有这些条件合并成同一个检查。')),
    step('新一轮有效数据到来',[66,'可用','第 66 秒'],[1,22000,66],'期权刷新成功。交割插入正值后清除旧点，只余一个样本。需再积累两笔符合要求的观察才能达到本例数量门槛。')
  ])
  exercise('close','强平撤余','期权卖方有一张空仓和一张挂单，健康度 0.9。交割多仓十张，风险进程提出卖出四张，假设拍卖无法补充对手。两个例子各自独立。',
    'O7.7 C6.6 R4.25 R5.21','空仓张数 风险权益 回购价 多仓张数 待卖张数 本轮已成',[
    step('发现候选',[1,900,'未定'],[10,0,0],'账户刚触线时还要检查仓位版本、有效标记、未完委托与可减数量。本例期权维持要求为 1000，交割标记为 16833。'),
    step('期权撤余后只退回 50',[1,950,'未定'],[10,4,0],'期权重新核对后健康度为 0.95。交割账本已核实可下四张，并准备在 15990 的保护线内卖出。',
      ask('两边都可以把最后一笔成交价直接抄成清算价吗？',2,'可以，离现在最近｜最后一笔成交可能来自另一位客户，只说明市场曾经有人按它交易。','两边都按破产参考价处理｜破产价是分析权益耗尽的参考。它不能代替具体处置命令或真实的逐笔成交。','核对期权决定参数和交割实际回执｜期权例检查工作进程生成的代表性处置价，交割另有一笔带保护价格的真实委托。')),
    step('不同的执行入口',[1,950,'12.30'],[9,3,1],'期权从标记 12.03 上浮 2.5%，按 0.05 取完整步数，得 12.30。交割已在 16680 成一张。'),
    step('交割余下一张越过保护线',[0,'另算','12.30'],[7,1,3],'期权按一张 100 份算出回购成本 1230，另核费用与缺口。交割又按 16000 卖两张，下一档只有 15985。',
      ask('交割执行立即成交并撤余后，还剩几张多仓？',1,'六张｜四张是申请量，最后一张未成交。委托的终态无法替代成交张数。','七张｜实际只卖出三张。剩下一张委托会撤销，未平掉的仓位仍需评估。','零张｜一笔强平命令也可能只处理部分风险。没有成交证据就不能把全部仓位归零。')),
    step('处置结束，再查风险',[0,'已平','12.30'],[7,0,3],'期权核对风险关闭的收付记录。交割记录两笔真实成交、撤余一张和余仓七张。两笔业务都要查重复决定是否会再次动钱。')
  ])
  exercise('lock','换机锁价','期权用行权 20、到期标的 30 的看涨。交割以 25000 锁价、三笔有效样本。各有用户 7 和 8，每页限一人，两边首批都已提交。',
    'O8.4 C7.5 R4.29 R5.25','锁定价 收据数 待结人数 锁定价 收据数 待结人数',[
    step('用户 7 先收到结算',[30,1,1],[25000,1,1],'期权买方得到 990 美元净结算款。交割多头最终可用 0.059955 BTC。两边的第二张收据都还不存在。'),
    step('两边回包都丢了',[30,1,1],[25000,1,1],'进程重启后读到新的行情 31 和 25500，无法从本地内存知道上一批是否成功。',
      ask('接班后先做哪件事？',0,'核对账本原条款、已付收据和剩余仓位｜本例已有一人付完。丢失的是回复，原记录、仓位变化和处理边界都能查到。','沿用最新行情从第二人开始｜同一合约同一轮会出现两个价格，给后一个用户的收据无法和第一份匹配。','把刚才的两笔钱再转给 7｜续页依据是持久状态。绕过结算流程直接付款会重复支付。')),
    step('尝试改价，两边均拒绝',[30,1,1],[25000,1,1],'继续原轮号，只把期权标的价改到 31，交割价格改到 25500。两条命令都不能覆盖已有条款。'),
    step('报价已改回，时刻晚了一秒',[30,1,1],[25000,1,1],'现在模拟提交前的核对。两边价格和轮号恢复了，新的命令还把结算时刻往后挪了一秒。其他条件都满足。',
      ask('是否能把两个产品的冲突判断写成同一套字段？',1,'只要轮号、价格相同就都能续页｜交割还会检查结算时刻是否与锁定条款一致，不能漏掉这个字段。','期权可晚，交割须用原时刻｜期权本例的续页时刻可以不同，仍保留首次时刻和证据。交割还比较结算时刻。','两个产品都必须逐字复用整份请求｜协议只比较各自规定的字段。交割本例仍可接受通过基本检查的四笔样本请求，原记录保存三笔。')),
    step('沿兼容条款结第二人',[30,2,0],[25000,2,0],'期权继续沿用 30。交割用原时刻和原价，四笔样本的请求不会改写原来三笔的记录。第二位交割用户最终为 0.039955 BTC。'),
    step('重发后新增零人',[30,2,0],[25000,2,0],'检查两份收据的用户身份、余额和仓位。两边都没有再兑付用户 7，结算完成后再分别检查摘牌条件。')
  ])
  exercise('insurance','保险不足','期权卖方到期能拿出 900 美元，保险 80。交割亏损方只有一百万聪抵押，保险十万聪。用不同单位并排看，不能把两列相加。',
    'O8.6 C7.7 R4.30 R5.26','用户美元 保险美元 尚缺美元 用户聪 保险聪 尚缺聪',[
    step('释放履约抵押',[900,80,0],[1000000,100000,0],'期权每份差额 10，一张百份。交割总面值一千美元，入场 20000，交割 16000，亏 0.0125 BTC。下列步骤按用途分解应收与实收。'),
    step('仅从用户收取差额或亏损',[0,80,100],[0,100000,250000],'先记用户实付。期权应付 1000，只付了 900。交割应付 1250000 聪，只付了 1000000 聪。'),
    step('列出应收费用',[0,80,110],[0,100000,253125],'期权卖方还应交 10。交割按最终币名义 0.0625 的五个基点再计 3125 聪。两边可用都已为零。',
      ask('收据上写着应付费用，费用账户此刻一定收到这笔钱了吗？',2,'已经收了，再扣用户一次就能平账｜先看实际分录。重复扣款既不能证明已收，也可能把余额写成负数。','应该把应付费用删掉｜删掉应计值会掩盖尚未覆盖的责任，导致收据和协议不一致。','分别保留应计、实付与未覆盖额｜两位亏损方都无余款。保险另有扣款记录，不能把应收直接加进本方的费用收入。')),
    step('扣除保险可用额度',[0,0,30],[0,0,153125],'期权 110 − 80 = 30 美元，交割 253125 − 100000 = 153125 聪。两项都是未覆盖责任。',
      ask('期权清算账户净少 20 美元，为什么卖方收据缺 30？',0,'还含卖方未缴的 10 美元费用｜买方毛额 1000，卖方与保险合计补入 980。额外的应计未收费用也在卖方收据里。','到期还要再加 20 的强平罚金｜强制回购和正常到期是不同命令。路径换错会把本例误写成缺 50。','买方当初少付了 10 权利金｜开仓与到期收付是两套事实。这里的差来自未覆盖的卖方结算费。')),
    step('封存凭据，不让余额变负',[0,0,30],[0,0,153125],'分别核实结清后的仓位、费用账户实际收入、保险拨出和每位用户的收据。恢复后重读原结果，不能把同一缺口补记第二次。')
  ])
  function session(item){
    let index=0
    const answers=new Map(),last=item.steps.length-1
    const snapshot=()=>{
      const row=item.steps[index],choice=answers.get(index)
      const waiting=Boolean(row.decision)&&choice!==row.decision.correct
      const right=item.steps.filter((s,i)=>s.decision&&answers.get(i)===s.decision.correct).length
      return {index,row,choice,waiting,right,done:index===last,last}
    }
    function choose(value){
      const {row,waiting}=snapshot()
      if(waiting&&Number.isInteger(value)&&value>=0&&value<row.decision.answers.length)answers.set(index,value)
      return snapshot()
    }
    function walk(offset){
      if(offset===-1&&index>0)index--
      if(offset===1&&index<last&&!snapshot().waiting)index++
      return snapshot()
    }
    return {snapshot,choose,walk}
  }
  globalThis.RecoveryLab={cases,session}
  if(typeof document==='undefined')return
  const root=document.getElementById('recovery')
  if(!root)return
  const one=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const fmt=n=>String(n).padStart(2,'0')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const lesson=id=>window.courseCatalog.find(l=>l.id===id)
  const table=(label,key)=>'<section class="fault-half"><h3>'+label+'</h3><dl class="fault-'+key+'"></dl></section>'
  const runs=new Map()
  let ex,run,timer
  root.innerHTML='<nav class="fault-nav" aria-label="选择故障">'+cases.map((x,i)=>'<a href="#fault-'+x.key+'" data-fault="'+x.key+'">'+fmt(i+1)+'　'+esc(x.title)+'</a>').join('')+'</nav>'+
    '<p class="fault-lead"></p><div class="fault-actions"><button class="fault-play">播放</button><button class="fault-prev">← 上一步</button><button class="fault-next">下一步 →</button><button class="fault-reset">重练</button><output></output></div>'+
    '<div class="fault-track" aria-hidden="true"></div><div class="fault-display"><div class="fault-ledgers">'+table('期权','option')+table('反向交割','coin')+'</div>'+
    '<section class="fault-report"><small></small><h2></h2><p></p><div class="fault-decision"></div><output class="fault-tip" aria-live="polite"></output></section></div>'+
    '<div class="fault-links"></div><div class="sr-only" aria-live="polite" id="fault-narration"></div>'
  const play=one('.fault-play'),next=one('.fault-next'),prev=one('.fault-prev')
  function pause(){
    clearTimeout(timer)
    timer=undefined
    play.textContent='播放'
    play.setAttribute('aria-pressed','false')
  }
  function open(key,reset=false){
    pause()
    ex=cases.find(c=>c.key===key)||cases[0]
    if(reset||!runs.has(ex.key))runs.set(ex.key,session(ex))
    run=runs.get(ex.key)
    for(const a of all('[data-fault]'))a.setAttribute('aria-current',a.dataset.fault===ex.key?'page':'false')
    one('.fault-lead').textContent=ex.lead
    one('.fault-links').innerHTML='<b>对照两边</b>'+ex.links.map(id=>'<a href="'+lesson(id).page+'" title="'+esc(lesson(id).title)+'">'+id+' '+(id.startsWith('R')?'源码':'原理')+' →</a>').join('')
    paint()
  }
  function feedback(state){
    const {row,choice,waiting,done}=state
    const tip=one('.fault-tip')
    tip.classList.toggle('retry',waiting)
    tip.textContent=done?'两个判断均已完成。可以重练或换一个故障。':!row.decision?'':choice===undefined?'请先选出下一步。不会修改真实账户。':(waiting?'再试一次。':'判断正确。')+row.decision.answers[choice][1]
    for(const b of all('[data-choice]')){
      b.setAttribute('aria-pressed',String(+b.dataset.choice===choice))
      b.dataset.state=+b.dataset.choice===choice?(waiting?'retry':'ok'):''
      b.setAttribute('aria-disabled',String(!waiting))
    }
    next.disabled=waiting||done
    play.disabled=waiting||done
    one('.fault-actions output').textContent='判断 '+state.right+' / '+ex.steps.filter(x=>x.decision).length
  }
  function paint(last){
    const state=run.snapshot()
    const {index,row,waiting,done}=state
    if(waiting||done)pause()
    prev.disabled=index===0
    one('.fault-track').innerHTML=ex.steps.map((s,i)=>'<i class="'+(i<index?'past':i===index?'now':'')+(s.decision?' test':'')+'"></i>').join('')
    const speech=[]
    for(const [j,kind] of ['option','coin'].entries()){
      const panel=one('.fault-'+kind)
      if(!panel.children.length)panel.innerHTML='<div><dt></dt><dd></dd></div>'.repeat(3)
      speech.push(j?'交割':'期权')
      row[kind].forEach((v,i)=>{
        const datum=panel.children[i],label=ex.fields[i+j*3]
        datum.firstChild.textContent=label
        datum.lastChild.textContent=String(v)
        const changed=last&&v!==last[kind][i]
        datum.classList.toggle('changed',Boolean(changed))
        if(changed&&!reduced.matches)datum.lastChild.animate([{transform:'translateY(-6px)',opacity:.2},{transform:'none',opacity:1}],{duration:360})
        speech.push(label+v)
      })
    }
    one('.fault-report small').textContent=fmt(index+1)+' / '+fmt(ex.steps.length)+'　'+(done?'核对结果':row.decision?'停下来判断':'观察变化')
    one('.fault-report h2').textContent=row.name
    one('.fault-report p').textContent=row.note
    one('.fault-decision').innerHTML=!row.decision?'':'<h3>'+esc(row.decision.prompt)+'</h3>'+row.decision.answers.map(([name],i)=>'<button data-choice="'+i+'"><b>'+'ABC'[i]+'</b>'+esc(name)+'</button>').join('')
    one('#fault-narration').textContent=[row.name,...speech,row.note,row.decision?.prompt].filter(Boolean).join('。')
    feedback(state)
    for(const b of all('[data-choice]'))b.onclick=()=>{
      if(run.snapshot().waiting)feedback(run.choose(+b.dataset.choice))
    }
  }
  function go(offset){
    const before=run.snapshot()
    const after=run.walk(offset)
    if(after.index!==before.index)paint(before.row)
  }
  function tick(){
    const {waiting,done,row}=run.snapshot()
    if(waiting||done){pause();return}
    timer=setTimeout(()=>{go(1);tick()},Math.max(3800,row.note.length*110))
    play.textContent='暂停'
    play.setAttribute('aria-pressed','true')
  }
  function load(){
    open(location.hash.slice(7))
    requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}))
  }
  for(const tab of all('[data-fault]'))tab.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    try{history.replaceState(null,'',tab.hash)}catch{}
    open(tab.dataset.fault)
    root.scrollIntoView({block:'start'})
  }
  next.onclick=()=>{pause();go(1)}
  prev.onclick=()=>{pause();go(-1)}
  play.onclick=()=>timer===undefined?tick():pause()
  one('.fault-reset').onclick=()=>open(ex.key,true)
  if(location.hash.startsWith('#fault-'))load()
  else open(cases[0].key)
  window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#fault-'))load()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)pause()}).observe(root)
})()
