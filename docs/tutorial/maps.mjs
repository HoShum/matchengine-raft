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
  content({text,center,rule,rect,tile,footer,arrow})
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
sheet('rust-trail',702,'源码　/　按问题找入口','要证明一个结论，先找谁真的改了状态',
  '从 order_system 进入，分别查看 ledger、perp_ledger 和 match_engine 中的受理、投递、撮合与消费。用状态机和故障测试核对最终余额与仓位。',({text,center,rule,rect,tile,footer,arrow})=>{
    text(28,131,'下方文件均从各自的 src/ 开始找。次序是阅读建议，网络往返已省略。',18,grey)
    const lines=[
      ['01　入口接到了什么？','order_system','现货查 api.rs 与 state.rs，永续还看 perp_flow.rs。',sky],
      ['02　谁登记资金与待办？','ledger 或 perp_ledger','看 state.rs 的准入和预留，再到 dispatch.rs 找真正的投递。',mint],
      ['03　谁决定成交顺序？','match_engine','从 store/state_machine/apply.rs 追到 order_book/book.rs。',lemon],
      ['04　谁把成交记回去？','ledger 或 perp_ledger','从 ingest.rs 跟进 state.rs，核对绑定、费用、余额或净仓。',mint]
    ]
    for(const [i,[title,crate,hint,color]] of lines.entries()){
      const y=165+i*118
      rect(28,y,704,90,color,ink,10)
      text(48,y+34,title,20,ink,700)
      text(710,y+34,crate,18,green,600,'end')
      text(48,y+68,hint,18,grey,550)
      if(i<3)arrow('M380 '+(y+91)+'v23')
    }
    footer('最后找测试里的初态、操作与断言。换一个边界输入，再看结论是否仍然成立。')
  })
export {maps}
