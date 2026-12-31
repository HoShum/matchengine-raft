// Hand-laid diagrams for Markdown readers. The same accessible SVG is embedded in the HTML.
const maps={}
const ink='#142b24',grey='#42594f',green='#096744',line='#cbdcd3',paper='#ffffff',mint='#bff4d9',lemon='#ffe297',sky='#d5e7ff',rust='#903914'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function sheet(key,h,topic,heading,desc,content){
  const output=[]
  const rect=(x,y,w,h,fill=paper,border=ink,r=11)=>output.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+border+'" stroke-width="1.6" rx="'+r+'"/>')
  const text=(x,y,value,size=18,color=ink,weight=500,anchor='start',mono=false)=>{
    output.push('<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'"'+(mono?' font-family="ui-monospace,monospace"':'')+'>'+esc(value)+'</text>')
  }
  const center=(x,y,value,size=18,color=ink,weight=600,mono=false)=>text(x,y,value,size,color,weight,'middle',mono)
  const rule=(x1,y1,x2,y2,color=line,dash=false)=>output.push('<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke-width="1.6" stroke="'+color+'"'+(dash?' stroke-dasharray="5 5"':'')+'/>')
  const arrow=(d,other=false)=>output.push('<path d="'+d+'" fill="none" stroke-linejoin="round" stroke-width="2.6" stroke="'+(other?rust:green)+'" marker-end="url(#head'+(other?'1':'0')+')" />')
  const tile=(x,y,w,title,sub,fill=paper)=>{
    rect(x,y,w,92,fill)
    center(x+w/2,y+37,title,22,ink,680)
    center(x+w/2,y+70,sub,17,grey,550)
  }
  const footer=(note)=>{
    rule(28,h-59,732,h-59)
    text(32,h-23,note,17,grey,550)
  }
  rect(1,1,758,h-2,'#f5faf7',line,17)
  rect(29,26,9,24,green,green,2)
  text(50,47,topic,18,green,650)
  text(728,47,'MATCHENGINE RAFT',15,green,650,'end',true)
  text(28,91,heading,29,ink,720)
  const path=(points,color=green,width=4)=>output.push('<polyline points="'+points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+width+'" stroke-linejoin="round"/>')
  const point=(x,y,color=green)=>output.push('<circle cx="'+x+'" cy="'+y+'" r="6.5" stroke="'+color+'" stroke-width="3" fill="white"/>')
  content({text,center,rule,rect,tile,footer,arrow,path,point})
  const defs=[green,rust].map((color,i)=>'<marker id="head'+i+'" markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="'+color+'"/></marker>').join('')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 '+h+'" width="760" height="'+h+'" role="img" aria-labelledby="title desc" font-family="Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif">\n<title id="title">'+esc(heading)+'</title><desc id="desc">'+esc(desc)+'</desc>\n<defs>'+defs+'</defs>\n'+output.join('\n')+'\n</svg>\n'
  maps[key]={svg,heading,desc,h}
}
sheet('order-flow',629,'全局　/　订单与资金','点击买入，什么时候才算到账？',
  '下单入口交给产品账本，投递程序领取待办送入独立的撮合引擎。成交由消费程序带回账本。公共行情可以先到。',({text,center,rule,rect,tile,footer,arrow})=>{
    tile(28,134,188,'01  下单入口','校验票据与目标')
    tile(287,134,187,'02  产品账本','冻结、意图、待办',mint)
    tile(544,134,188,'03  投递程序','领取待办，查回执')
    tile(544,332,188,'04  撮合引擎','排序并逐笔成交',lemon)
    tile(287,332,187,'05  消费程序','按顺序交回事件')
    tile(28,332,188,'用户查单','受理后仍要查状态',sky)
    arrow('M217 181H283')
    center(251,167,'申请',16,green)
    arrow('M475 163H540')
    center(508,151,'待办',16,green)
    arrow('M543 205H478')
    center(510,195,'绑定',16,green)
    arrow('M638 227V328')
    text(653,285,'送单',17,green,600)
    arrow('M543 378H478')
    center(509,363,'成交',16,green)
    arrow('M380 331V230')
    text(396,285,'结算',17,green,600)
    arrow('M122 227V328',true)
    text(137,274,'202',17,rust,680)
    text(137,300,'已受理',16,rust,600)
    arrow('M638 425V484',true)
    rect(544,488,188,58,sky)
    center(638,525,'公共行情',20)
    text(28,474,'同一套撮合规则，分开的市场和账本',21,ink,680)
    text(28,508,'现货按币种交割。永续改变抵押和仓位。',18,grey)
    text(28,538,'账本确认以后，才能据此更新个人资产。',18,grey)
    footer('橙色箭头表示可以先到达的信息。受理回执和公共成交都不能单独证明入账。')
  })
sheet('queue-flow',683,'撮合　/　价格与时间优先','同样是 102，谁先卖出？',
  '甲先卖 2，乙后卖 3，甲加到 4 后重新排队。丙买 4 先拿走乙的 3，再拿甲的 1。撤掉甲的剩余 3，丁的 IOC 买单没有对手。',({text,center,rule,rect,tile,footer,arrow})=>{
    const lines=[
      ['甲卖 2','01','甲　#1　余 2','','无成交'],
      ['乙卖 3','02','甲　#1　余 2','乙　#2　余 3','无成交'],
      ['甲加到 4','03','乙　#2　余 3','甲　#3　余 4','甲排到后面'],
      ['丙买 4','04','甲　#3　余 3','','乙 3 ＋ 甲 1'],
      ['撤甲 #3','05','','','撤余 3'],
      ['丁买 1','06','','','IOC 撤 1']
    ]
    text(28,142,'有序输入',18,grey,650)
    center(268,142,'卖队列第一位',18,grey)
    center(454,142,'第二位',18,grey)
    center(645,142,'本步结果',18,grey)
    for(const [i,[action,no,a,b,result]] of lines.entries()){
      const y=160+i*72
      rule(28,y,732,y)
      text(28,y+43,no,16,green,700,'start',true)
      text(61,y+43,action,18,ink,600)
      for(const [j,label] of [a,b].entries()){
        const x=183+j*185
        rect(x,y+11,169,50,label?(label.startsWith('甲')?mint:sky):paper,label?ink:line,7)
        center(x+84.5,y+43,label||'空',18,label?ink:grey,600)
      }
      center(645,y+43,result,18,i===3?green:ink,i===3?700:500)
    }
    footer('编号是引擎分配的排队身份。甲同价加量后换成 3 号，撤单也要跟着换。')
  })
sheet('spot-legs',572,'现货　/　分币种守恒','一张成交小票，两个方向的交付',
  '以 99 成交 2 枚 X。198 USDT 从买方冻结转给卖方，2 X 从卖方冻结转给买方。买方还冻结 108 USDT。',({text,center,rule,rect,tile,footer,arrow})=>{
    text(28,129,'小林最多出 102 买 3 枚。第一笔只成交 2 枚，价格 99，暂不计费。',18,grey)
    center(148,180,'买方 · 小林',22)
    center(612,180,'卖方 · 小周',22)
    tile(28,200,240,'冻结 −198 USDT','306 → 108',mint)
    tile(492,200,240,'可用 +198 USDT','0 → 198',mint)
    arrow('M270 253H488')
    center(380,237,'99 × 2 = 198',20,green)
    tile(28,325,240,'可用 +2 X','0 → 2',sky)
    tile(492,325,240,'冻结 −2 X','交出 2 枚',sky)
    arrow('M491 379H272')
    center(380,363,'2 枚 X',20,green)
    text(28,460,'买方的 108 还留在订单里',20,ink,700)
    text(28,493,'其中 102 对应还在等的那一枚，另有 6 来自第一笔价格改善。',18,grey)
    footer('只看这一笔的变化。USDT 一边减 198，一边加 198。X 一边减 2，一边加 2。')
  })

sheet('perp-wallet',625,'永续　/　逐仓抵押','500 USDT 在三个用途之间怎样移动？',
  '以 5 倍开多 3 枚。先留 61.2，第一笔用 39.6，第二笔再用 20.4。最后退还 1.2，可用 440，抵押 60。',({text,center,rule,rect,tile,footer,arrow})=>{
    text(28,130,'两笔成交分别是 2 枚 × 99、1 枚 × 102。暂不计手续费和资金费。',18,grey)
    const rows=[['起点',500,0,0],['按限价预留',438.8,61.2,0],['成 2 枚',438.8,21.6,39.6],['成 1 枚并退差额',440,0,60]]
    const bars=[mint,lemon,sky]
    for(const [i,x] of [292,462,636].entries()){
      rect(x-68,166,136,44,bars[i],ink,7)
      center(x,195,['可用','订单占用','仓位抵押'][i],18)
    }
    for(const [i,[step,...numbers]] of rows.entries()){
      const y=235+i*75
      text(28,y+14,step,18,ink,600)
      let start=28
      numbers.forEach((n,j)=>{
        center([292,462,636][j],y+14,n,22,ink,700,true)
        if(!n)return
        const size=n/500*704
        rect(start,y+28,size,18,bars[j],ink,2)
        start+=size
      })
    }
    text(28,538,'每一横条都等于 500，末行的 60 已包含在总额里。',19,green,680)
    footer('标记变为 90 时，多仓浮亏 30。逐仓权益为 60 − 30 = 30，钱包可用仍是 440。')
  })
sheet('risk-split',602,'永续　/　强平与保险','110 的真实亏损，最后由谁承担？',
  '多头 10 枚，入场 100，逐仓抵押 40。先付资金费 20，以 89 全平。用户承担 20，保险池付 90，余额从 1000 到 910。',({text,center,rule,rect,tile,footer,arrow})=>{
    text(28,131,'多头 10 枚，入场 100。收到强平成交以前，先结清旧仓的资金费。',18,grey)
    tile(28,160,190,'抵押 40','决定生成时',paper)
    arrow('M219 206H281')
    tile(285,160,190,'先付 20','单列资金费',lemon)
    arrow('M476 206H538')
    tile(542,160,190,'剩余 20','用户能承担的部分',mint)
    text(28,301,'以 89 全平，实际亏损为 (100 − 89) × 10 = 110',21,ink,650)
    rect(28,328,128,74,mint,ink,7)
    rect(156,328,576,74,sky,ink,7)
    center(92,373,'用户 20',21)
    center(444,373,'保险补 90',23)
    text(28,453,'结算给用户的平仓损益',18,grey)
    text(728,453,'−20',22,green,680,'end',true)
    rule(28,473,732,473)
    text(28,511,'保险池余额',18,grey)
    text(728,511,'1000 − 90 = 910',22,green,680,'end',true)
    footer('本例无其他费用，保险足够。先前支付的 20 是资金费，不能重复算进平仓损失。')
  })
sheet('rust-trail',822,'源码　/　按问题找入口','要证明一个结论，先找谁真的改了状态',
  '从 order_system 追到各自产品的账本，再到 match_engine 看撮合与成交。到期期权查 options_ledger，交割合约查 delivery_ledger。用收据和测试核对每位用户。',({text,center,rule,rect,tile,footer,arrow})=>{
    text(28,131,'下方文件均从各自的 src/ 开始找。次序是阅读建议，网络往返已省略。',18,grey)
    const lines=[
      ['01　入口接到了什么？','order_system','查 api.rs 和各产品入口，例如 options_flow.rs、delivery_flow.rs。',sky],
      ['02　谁登记资金与待办？','各产品账本，如 ledger、perp_ledger','看 state.rs 的准入和预留，再到 dispatch.rs 找真正的投递。',mint],
      ['03　谁决定成交顺序？','match_engine','从 store/state_machine/apply.rs 追到 order_book/book.rs。',lemon],
      ['04　谁把成交记回去？','各自账本的成交消费程序','从 ingest.rs 跟进 state.rs，核对绑定、费用、余额或净仓。',mint],
      ['05　谁结清到期仓位？','options_ledger、delivery_ledger','查 expiry.rs 如何选价格，再查 state.rs 如何锁价、分批结算和写收据。',sky]
    ]
    for(const [i,[title,crate,hint,color]] of lines.entries()){
      const y=165+i*118
      rect(28,y,704,90,color,ink,10)
      text(48,y+34,title,20,ink,700)
      text(710,y+34,crate,18,green,600,'end')
      text(48,y+68,hint,18,grey,550)
      if(i<lines.length-1)arrow('M380 '+(y+91)+'v23')
    }
    footer('最后找测试里的初态、操作与断言。换一个边界输入，再看结论是否仍然成立。')
  })
sheet('option-payoff',618,'期权　/　到期时的两种金额','到期收了钱，为什么还可能亏损？',
  '行权价 100 的看涨买方已花 400。到期标的 102 时收到 200，仍亏 200。到 104 才保本，到 110 净赚 600。',({text,center,rule,rect,footer,path,point})=>{
    const x=s=>90+(s-90)*31,y=v=>374-v*.215
    text(28,130,'看涨一张　·　100 份　·　每份成本 4 美元　·　无其他费用',18,grey)
    for(const v of [-400,0,400,1000]){
      text(75,y(v)+6,v,17,grey,520,'end',true)
      rule(x(90),y(v),x(110),y(v),v?line:ink,!!v)
    }
    for(const s of [90,100,104,110]){
      rule(x(s),y(1000),x(s),y(-400),line,true)
      center(x(s),493,s,18,s===104?green:grey,670,true)
    }
    path([[90,374],[400,374],[710,159]],rust)
    path([[90,460],[400,460],[710,245]])
    for(const s of [100,102,104,110]){
      const pay=100*(s-100)
      point(x(s),y(pay),rust)
      point(x(s),y(pay-400))
    }
    text(102,200,'橙线　到期到账',20,rust,700)
    text(102,233,'绿线　扣掉 400 后的净损益',20,green,700)
    text(102,284,'纵轴为每张美元金额',17,grey)
    text(102,313,'横轴为每份标的结算价',17,grey)
    text(539,410,'保本点',18,green,670)
    text(615,258,'+600',18,green,670,'start',true)
    rect(28,510,704,38,mint,mint,5)
    center(380,536,'102 时，两条线一正一负　　　到账 200　　　净亏 200',18,ink,640)
    footer('折点 100 取决于合约。绿线过零的位置还取决于你花了多少钱。')
  })
sheet('option-price',630,'期权　/　模型估值','把一张看涨分成两列现值',
  '标的 100，行权价 100。把一年后行权的支出折现，再分别乘权重。63.6831 减 53.2325 约为每份 10.4506。',({text,center,tile,rect,arrow,footer})=>{
    text(28,130,'还剩一年　·　利率 5%　·　年化波动率 20%　·　无分红',18,grey)
    tile(28,158,310,'标的每份 100','无需扣分红',sky)
    tile(422,158,310,'行权价 100','折回今天约 95.1229',lemon)
    arrow('M183 252V326')
    arrow('M577 252V326',true)
    text(196,295,'× 0.63683',18,green,670,'start',true)
    text(591,295,'× 0.55962',18,rust,670,'start',true)
    tile(28,331,310,'约 63.6831','带权的标的价值',sky)
    tile(422,331,310,'约 53.2325','带权的行权支出',lemon)
    center(380,393,'−',38,ink,700)
    center(380,455,'两列相减，再乘每张份数',18,grey)
    rect(28,475,704,70,mint,green)
    center(380,519,'每份约 10.4506　×　100 份　≈　每张 1045.06 美元',22,green,700)
    footer('权重由不同的模型输入组合给出。图中只展示近似值，计算时保留完整精度。')
  })
sheet('option-grid',626,'期权　/　压力损失','把二十次重新定价放在同一张表里',
  '标的五档、年化波动率两档、时间两档。看涨空仓回购最贵的情景为今天标的 120、年化波动率 30%，每张多付约 1747.50。',({text,center,rect,footer})=>{
    text(28,132,'按今天每份约 7.9656 为基准。每张 100 份，格内为新增回购成本，单位美元。',17,grey)
    const cols=[80,90,100,110,120]
    const table=[
      ['20%　今天',0,0,0,632.64,1418.17],
      ['20%　明天',0,0,0,631.63,1417.38],
      ['30%　今天',0,0,395.80,1017.54,1747.50],
      ['30%　明天',0,0,394.17,1015.93,1746.02]
    ]
    const x=i=>160+i*116
    text(32,186,'波动与时点',17,grey,600)
    cols.forEach((v,i)=>center(x(i)+54,186,v,20,green,680,true))
    table.forEach(([label,...row],i)=>{
      const y=205+i*70
      text(32,y+36,label,17,ink,600)
      row.forEach((v,j)=>{
        const win=v===1747.5
        rect(x(j),y,108,58,win?lemon:v>1000?'#c6e7d4':v?'#e0f1e8':paper,win?rust:line,8)
        center(x(j)+54,y+36,v?v.toFixed(2):'0',18,win?rust:v?ink:grey,win?760:555,true)
      })
    })
    text(30,516,'每格先算新价减原价。买回更便宜时，新增损失填零。',18,grey)
    text(30,547,'取最大的格子，随后还要和比例、杠杆等要求比较。',18,rust,670)
    footer('零利率、无分红、行权价 100，今天还剩一年。有限情景无法覆盖所有未来。')
  })
sheet('option-margin',645,'期权　/　卖方抵押','同一个卖方，为什么有两个门槛？',
  '每张名义一万美元，压力 1747.50。初始列加入杠杆项 2000，取大乘 1.1 得 2200。维持列取大乘 0.8 得 1398。',({text,center,rect,arrow,footer})=>{
    text(28,130,'本题每张名义 10000 美元，获准五倍，所有候选先换成每张美元金额。',17,grey)
    for(const [i,[title,a,b,c,m,v,reason]] of [
      ['开仓前　初始要求','1747.50','1000','2000','2000 × 1.1','2200','最高的是杠杆项'],
      ['持仓中　维持要求','1747.50','800','不参与','1747.50 × 0.8','1398','最高的是压力项']
    ].entries()){
      const x=28+i*366
      rect(x,159,338,270,paper,line)
      center(x+169,200,title,22,ink,690)
      ;[a,b,c].forEach((n,j)=>{
        const y=219+j*50,best=i?j===0:j===2
        if(best)rect(x+14,y,310,43,lemon,lemon,6)
        text(x+28,y+29,['压力','比例','杠杆'][j],18)
        text(x+310,y+29,n,20,best?rust:grey,best?710:540,'end')
      })
      center(x+169,402,reason,17,rust)
      arrow('M'+(x+169)+' 431v32')
      rect(x,468,338,94,mint,green)
      center(x+169,502,m,19,green,605,true)
      center(x+169,541,'向上取整　'+v,23,ink,720)
    }
    footer('下单时按初始门槛算能否新开。在途委托、实际抵押与持仓维持要求分别记录。')
  })
sheet('option-deficit',647,'期权　/　到期缺口','同一轮结算，为什么少 20 又少 30？',
  '卖方应付差额 1000 和费用 10。卖方能付 900，保险出 80。清算净少 20，另有未收费用 10，收据欠缺共 30。',({text,center,tile,arrow,rect,rule,footer})=>{
    text(28,132,'每份差额 10，一张 100 份，买卖双方各按差额的 1% 付费。',18,grey)
    tile(28,168,180,'卖方','付出 900',lemon)
    tile(287,168,186,'保险','拨出 80',sky)
    tile(552,168,180,'买方','净收 990',mint)
    arrow('M118 262V313H280')
    arrow('M380 262V284')
    rect(286,289,188,88,paper,ink)
    center(380,323,'清算账户',20)
    center(380,355,'净变动 −20',19,rust)
    arrow('M476 312H642V266')
    text(496,299,'毛额 1000',17,green)
    text(492,352,'买方另外付费 10',17,grey)
    rule(28,402,732,402)
    text(28,439,'差额尚未覆盖',20)
    text(728,439,'1000 − 900 − 80 = 20',21,rust,640,'end',true)
    text(28,485,'卖方费用未收',20)
    text(728,485,'10 − 0 = 10',21,rust,640,'end',true)
    rect(28,511,704,55,lemon,lemon,6)
    text(47,546,'卖方收据缺口',20,ink,660)
    text(710,546,'20 + 10 = 30',23,ink,680,'end',true)
    footer('买方已支付的 10 进入费用账户。收据中的卖方应计费用尚未变成实际收入。')
  })
sheet('delivery-inverse',606,'交割　/　反向合约','一千美元，为什么能换出两种币量？',
  '十张各一百美元，入场价两万时折成 0.05 BTC，交割价两万五时折成 0.04 BTC。多头毛利 0.01 BTC，空头对应减少。',({text,center,rect,rule,footer})=>{
    text(28,131,'十张　×　每张面值 100 美元　＝　总面值 1000 美元',19,grey)
    for(const [i,[title,price,bars,count]] of [['入场',20000,10,'0.05 BTC'],['交割',25000,8,'0.04 BTC']].entries()){
      const y=178+i*133
      text(28,y,title,21,ink,680)
      text(119,y,'1000 ÷ '+price,19,grey,560,'start',true)
      text(727,y,count,22,green,690,'end',true)
      for(let j=0;j<10;j++)rect(28+j*71,y+18,62,57,j<bars?(i?sky:mint):paper,j<bars?ink:rust,7)
      if(i){
        rule(598,y+47,727,y+47,rust,true)
        center(660,y+103,'相差两格',17,rust,670)
      }
    }
    text(30,415,'每格 0.005 BTC',17,grey)
    rect(28,448,336,72,mint,green)
    rect(396,448,336,72,lemon,rust)
    center(196,493,'多头　+0.01 BTC',23,green,685)
    center(564,493,'空头　−0.01 BTC',23,rust,685)
    footer('只计算合约毛损益，未计交易费、交割费与中途处置。两次换算都用同一面值。')
  })
sheet('delivery-collateral',640,'交割　/　履约抵押','同一千美元，实际成交价从两万降到一万九',
  '订单预留 1002500 聪，成交费 2632 聪，剩余 999868 聪。补入可用四万聪后仍比保证金目标少 12764 聪。',({text,center,rect,rule,arrow,footer})=>{
    text(28,134,'按五倍杠杆、五个基点估算。以下金额以聪为单位。',18,grey)
    const rows=[
      ['按限价预留','1,002,500','含原费用预留 2,500',sky],
      ['实际收取成交费','− 2,632','按 19000 重新算费',lemon],
      ['冻结转为持仓抵押','999,868','订单余款已用完',paper],
      ['可用补入','+ 40,000','能补的只有四万',mint],
      ['实际持仓抵押','1,039,868','核对持仓里实押的币',mint]
    ]
    rows.forEach(([label,n,hint,color],i)=>{
      const y=160+i*69
      text(33,y+33,label,18,ink,620)
      rect(250,y,205,48,color,line,7)
      text(437,y+33,n,21,ink,665,'end',true)
      if(i<4)arrow('M352 '+(y+49)+'v17')
      text(486,y+33,hint,17,grey)
    })
    rule(28,507,732,507)
    text(30,550,'对照进位后的目标',20,rust,680)
    text(729,550,'1,052,632 − 1,039,868 = 12,764',21,rust,670,'end',true)
    footer('成交并未因为补不齐而消失。要用实际抵押继续检查风险，并保留补款凭据。')
  })
sheet('delivery-lines',640,'交割　/　多头风险','权益碰到维持线时，账户还有多少钱？',
  '十张多仓入场两万，抵押 0.01 BTC，维持率 1%。跌至约 16833.33 时权益等于维持要求，再跌至约 16666.67 时权益为零。',({text,center,rule,rect,path,point,footer})=>{
    const x=p=>87+(p-16400)/700*619,y=v=>452-(v+.001)*100000
    const equity=p=>.06-1000/p,need=p=>10/p
    const first=1010/.06,last=1000/.06
    text(28,131,'十张多仓，面值合计 1000 美元，逐仓抵押 0.01 BTC，维持率 1%，零扣减。',17,grey)
    text(89,175,'纵轴　BTC',16,grey)
    text(346,175,'绿线　权益',17,green,700)
    text(530,175,'橙线　维持要求',17,rust,700)
    for(const v of [-.001,0,.001]){
      rule(87,y(v),706,y(v),v?line:ink,!!v)
      text(79,y(v)+5,v,15,grey,590,'end',true)
    }
    for(const [v,s] of [[16400,'16400'],[last,'16666.67'],[first,'16833.33'],[17100,'17100']]){
      rule(x(v),180,x(v),453,line,true)
      center(x(v),478,s,16,grey,540,true)
    }
    for(const [f,color] of [[need,rust],[equity,green]])path(Array.from({length:141},(_,i)=>[x(16400+5*i),y(f(16400+5*i))]),color)
    point(x(first),y(need(first)),rust)
    point(x(last),y(0))
    text(238,268,'② 权益为零',17,green,670,'middle')
    rule(248,280,x(last)-4,y(0)-10,green)
    text(500,331,'① 风险触线',17,rust,680)
    rule(491,324,x(first)+5,y(need(first))+8,rust)
    rect(28,503,704,52,lemon,lemon)
    center(380,536,'价格从右向左走。碰到橙线时还剩约 0.00059406 BTC。',18,ink,650)
    footer('横轴为标记价格。参考线用来判断风险，真实退出仍受订单簿和限价约束。')
  })
sheet('delivery-balance',631,'交割　/　收据对账','交割以后，把两个人和费用放在一起',
  '每人原有 0.05 BTC。十张一千美元面值从两万到两万五，多头剩 0.059955，空头剩 0.039955，费用累计 0.00009，总量仍为 0.1 BTC。',({text,center,rect,rule,footer})=>{
    text(28,133,'金额为 BTC。把抵押留在每个人自己的合计栏里，释放时就不用再加一次。',17,grey)
    const rows=[
      ['入金','0.050000','0.050000','0'],
      ['开仓扣费','−0.000025','−0.000025','+0.000050'],
      ['交割毛损益','+0.010000','−0.010000','0'],
      ['交割扣费','−0.000020','−0.000020','+0.000040'],
      ['最终余额','0.059955','0.039955','0.000090']
    ]
    const cols=[268,457,639]
    text(38,188,'步骤',19,grey,620)
    cols.forEach((x,i)=>center(x,188,['甲 · 多头','乙 · 空头','费用账户'][i],19,green,680))
    rows.forEach(([name,...data],i)=>{
      const y=208+i*57
      if(i===4)rect(28,y,704,53,mint,mint,7)
      else rule(28,y,732,y)
      text(39,y+35,name,18,ink,i===4?700:565)
      cols.forEach((x,j)=>center(x,y+35,data[j],19,i===4?ink:data[j].startsWith('−')?rust:green,620,true))
    })
    center(380,541,'0.059955 + 0.039955 + 0.000090 = 0.100000 BTC',20,ink,700,true)
    footer('成交和交割费率均为五个基点。开仓时按 0.05 算费，交割时按 0.04 算费。')
  })
sheet('delivery-progress',645,'交割　/　恢复与过账','都写着 42，为什么少了两张？',
  '同一买方在事件 40 和 41 各买两张。过早声明已到 42 会漏过 41。逐笔确认到 41 再推进 42，才能看到四张的仓位。',({text,center,tile,arrow,footer})=>{
    text(28,130,'共用同一组成交，分别从空白状态运行。事件 42 对该买方没有影响。',18,grey)
    const cols=[28,285,542]
    cols.forEach((x,j)=>center(x+95,183,['发事件 40','发事件 41','确认页末 42'][j],19,grey))
    const trials=[
      [['累计两张','提前声明 42'],['仍两张','41 被跳过'],['仓位两张','位置 42']],
      [['累计两张','只确认 40'],['累计四张','再确认 41'],['仓位四张','位置 42']]
    ]
    trials.forEach((steps,i)=>{
      const y=251+i*191
      text(28,y-21,i?'对照组　只声明已经确认的范围':'错误组　第一步就带着整页末尾',20,i?green:rust,680)
      steps.forEach(([name,hint],j)=>{
        tile(cols[j],y,190,name,hint,i?mint:lemon)
        if(j)arrow('M'+(cols[j-1]+191)+' '+(y+46)+'h62',!i)
      })
    })
    footer('进度只能说明调用方给了什么承诺。核对事件 41 的凭据和累计成交才能识别漏记。')
  })
export {maps}
