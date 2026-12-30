// Domain-specific diagrams sit above the exact three values of the lesson table.
// State changes move persistent DOM nodes, so pausing and stepping back are lossless.
;(() => {
  'use strict'
  const groups=new Map()
  const add=(ids,render)=>ids.split(' ').forEach(id=>{if(groups.has(id))throw Error(id);groups.set(id,render)})
  const html=(tag,cls,value='')=>{
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=value
    return el
  }
  const many=(n,make)=>Array.from({length:n},(_,i)=>make(i))
  const number=s=>Number(String(s).replace('−','-').replaceAll(',',''))
  const sign=v=>v>0?'+'+v:String(v).replace('-','−')
  const title=(view,name)=>{
    const t=html('div','viz-title')
    t.append(html('span','',name),html('strong',''))
    view.append(t)
    return t.lastChild
  }
  function mount(id,area,head,frames){
    const create=groups.get(id)
    if(!create)return null
    area.classList.add('custom-viz')
    const view=html('div','diagram')
    view.setAttribute('aria-hidden','true')
    const readout=html('div','readout')
    const nums=frames.map(row=>row.slice(1,4).map(number))
    const fields=head.slice(1,4).map(label=>{
      const el=html('div','meter-cell')
      el.append(html('span','',label),html('strong',''))
      readout.append(el)
      return el
    })
    area.append(view,readout)
    const draw=create({view,id,nums,frames,head})
    return i=>{
      draw(i)
      fields.forEach((el,j)=>{
        const v=frames[i][j+1]
        el.lastChild.textContent=v
        el.classList.toggle('changed',i>0&&frames[i-1][j+1]!==v)
      })
    }
  }

  // Seven units have stable identities even after moving into the buyer's tray.
  add('F1.1 E2.1 D1.4 E3.8',({view,id,nums})=>{
    const y=id==='D1.4',mtl=id==='E3.8',start=mtl?[2,3]:[2,1,4]
    const price=mtl?[100,101]:y?[48,51,52]:[99,102,103]
    const count={'F1.1':[0,2,3,3],'E2.1':[0,2,3,5],'D1.4':[0,2,3,3,3],'E3.8':[0,2,5,5]}[id]
    const label=title(view,'卖方挂量　·　每格 1 枚')
    const field=html('div','sweep-grid')
    const buyer=html('div','buyer-tray')
    buyer.append(html('span','','买家已成'),html('strong',''))
    field.append(buyer)
    const left=price.map((p,i)=>{
      const row=html('div','price-shelf')
      row.append(html('b','',p),html('span',''))
      field.append(row)
      return row.lastChild
    })
    const atoms=[]
    start.forEach((q,row)=>many(q,column=>{
      const dot=html('i','sweep-atom',y?'Y':'X')
      const index=atoms.length
      atoms.push({row,column,index,dot})
      field.append(dot)
    }))
    view.append(field)
    return i=>{
      const n=count[i]
      let spent=0
      for(const item of atoms){
        const {row,column,index,dot}=item,taken=index<n
        if(taken)spent+=price[row]
        dot.classList.toggle('taken',taken)
        dot.style.left=(taken?69+(index%3)*10:18+column*8.4)+'%'
        dot.style.top=(taken?44+Math.floor(index/3)*35:row*37+4)+'px'
      }
      left.forEach((el,j)=>{el.textContent=atoms.filter(a=>a.row===j&&a.index>=n).length+' 枚'})
      label.textContent='累计 '+spent+' USDT'
      buyer.lastChild.textContent=y&&i===3?'余 1 挂单':y&&i===4?'已撤 1':mtl&&i===3?'余 1 挂 101':n+' 枚'
    }
  })

  // FIFO. Positions move while the same trader's ticket keeps its colour.
  const queues={
    'E1.2':[
      ['甲 102 11'],['甲 102 11','乙 102 12'],['丙 99 13','甲 102 11','乙 102 12'],
      ['甲 102 11','乙 102 12'],['甲 102 11','乙 102 12']],
    'E3.2':[
      ['甲 102 11','乙 102 12'],['甲 102 11','乙 102 12'],['乙 102 12','甲 102 13'],['乙 102 12','甲 103 13']],
    'R1.3':[
      ['丙 99 13','甲 102 11','乙 102 12'],['甲 102 11','乙 102 12'],['乙 102 12'],['乙 102 12']],
    'R1.6':[
      ['甲 102 11','乙 102 12'],['甲 102 11','乙 102 12'],['乙 102 12','甲 102 13'],['甲 101 13','乙 102 12'],['甲 102 11','乙 102 12']],
    'E5.4':[
      ['甲 102 1'],['甲 102 1','乙 102 2'],['乙 102 2','甲 102 3'],['甲 102 3'],[],[]],
    'R1.16':[
      ['甲 102 1'],['甲 102 1','乙 102 2'],['乙 102 2','甲 102 3'],['甲 102 3']]
  }
  add(Object.keys(queues).join(' '),({view,id})=>{
    const data=queues[id]
    const label=title(view,'排队顺序　·　队首在左')
    const slots=html('div','queue-slots')
    const n=Math.max(...data.map(r=>r.length))
    slots.style.setProperty('--n',n)
    for(let i=0;i<n;i++)slots.append(html('span','vacancy',(i+1)+' 号位'))
    const names=Array.from(new Set(data.flat().map(r=>r.split(' ')[0])))
    const tickets=names.map((name,j)=>{
      const el=html('div','viz-ticket viz-t'+j)
      el.append(html('b',''),html('strong',''))
      slots.append(el)
      return el
    })
    view.append(slots)
    return i=>{
      const line=data[i].map(row=>row.split(' '))
      label.textContent=line.length?'下一位 '+line[0][0]:'队列已空'
      tickets.forEach((card,j)=>{
        const k=line.findIndex(v=>v[0]===names[j])
        card.classList.toggle('vacated',k<0)
        card.classList.toggle('lead-ticket',k===0)
        card.style.setProperty('--k',Math.max(k,0))
        if(k>=0){
          card.firstChild.textContent=names[j]+' · 序 '+line[k][2]
          card.lastChild.textContent=line[k][1]
        }
      })
    }
  })

  // Sum partitions share a common denominator. Never compare different currencies by bar length.
  const budgets={
    'F1.6':[500,'累计支付'],'S3.5':[3000,'累计支付'],'S4.3':[500,'累计支付'],'S4.4':[315,'累计支付'],
    'P1.4':[500,'仓位抵押'],'P2.6':[500,'仓位抵押','费用'],'P5.4':[60,'释放抵押'],
    'P6.9':[40,'接管仓抵押'],'D1.5':[500,'累计支付'],'D1.6':[500,'仓位抵押','已付资金费'],
    'R2.8':[10000], 'R3.8':[500], 'R3.9':[500], 'R3.11':[500], 'R3.25':[40]
  }
  add(Object.keys(budgets).join(' '),({view,id,nums})=>{
    const [total,,extra]=budgets[id]
    const label=title(view,'拆分 '+total+' USDT')
    const stack=html('div','partition')
    const bars=many(4,j=>html('i','part'+j))
    stack.append(...bars)
    const sums=html('div','part-sum')
    view.append(stack,sums)
    return i=>{
      const values=nums[i].slice()
      const diff=+(total-values.reduce((a,b)=>a+b,0)).toFixed(6)
      values.push(diff)
      const join=values.slice(0,3).join(' + ')
      sums.textContent=join+(diff?' + '+diff:'')+' = '+total
      bars.forEach((bar,j)=>bar.style.width=(100*values[j]/total)+'%')
      label.textContent=diff?extra+' '+diff:'合计不变'
    }
  })

  add('E3.4 R1.7 P3.7 P6.6 E5.3 R3.12 E2.3 E3.1',({view,id,nums,head})=>{
    const ice=id==='E3.4'||id==='R1.7', capacity=['E5.3','P3.7','P6.6','R3.12'].includes(id)
    const label=title(view,ice?'展示与隐藏':capacity?'已占用与可用':'一枚一格')
    const group=html('div','unit-tray')
    const count=Math.max(...nums.map(v=>v.slice(capacity?1:0).reduce((n,a)=>n+a,0)))
    const blocks=many(count,()=>html('i',''))
    group.append(...blocks)
    view.append(group)
    return i=>{
      const data=nums[i]
      const start=capacity?1:0
      const names=data.flatMap((q,j)=>j<start?[]:Array(q).fill(j))
      blocks.forEach((b,j)=>{
        const k=names[j],hidden=ice&&head[k+1]?.endsWith('隐藏')
        b.className=k===undefined?'removed':hidden?'concealed':'part'+k
        const legend={'E3.4':'成显隐','E3.1':'成挂撤','E2.3':'成挂退','R1.7':'甲隐乙'}[id]||'仓占余'
        b.textContent=k===undefined?'':legend[k]
      })
      label.textContent=capacity?'容量 '+names.length:'合计 '+names.length
    }
  })

  // A signed position is distance from zero. Closing and flipping cross the centre.
  const positions={'P3.5':[3,0,-2,-2],'P3.12':[3,2,-2,0]}
  add('P3.1 P3.5 P3.12 P1.1 P1.5 P3.9',({view,id,nums})=>{
    const seq=positions[id]||nums.map(r=>r[2])
    const max=Math.max(3,...seq.map(Math.abs))
    const label=title(view,'合约净仓　·　枚')
    const scale=html('div','signed-scale')
    const value=html('div','signed-bar'),spot=html('i','')
    scale.append(html('span','','空 −'+max),html('span','','空仓 0'),html('span','','+'+max+' 多'),value,spot)
    view.append(scale)
    return i=>{
      const n=seq[i],amount=n/max*50
      label.textContent=n?(n<0?'空头 ':'多头 ')+sign(n):'已归零'
      value.style.left=Math.min(50,50+amount)+'%'
      value.style.width=Math.abs(amount)+'%'
      value.classList.toggle('short',n<0)
      spot.style.left=(50+amount)+'%'
    }
  })

  add('P6.11 R3.27',({view,id,nums})=>{
    const label=title(view,'待补 100 USDT')
    const stack=html('div','loss-stack')
    const parts=many(4,i=>html('b','part'+i))
    stack.append(...parts)
    view.append(stack)
    return i=>{
      let prev=0
      const now=nums[i][id==='R3.27'?1:0]
      parts.forEach((el,j)=>{
        const total=j===3?100:Math.min(now,nums[j+1][id==='R3.27'?1:0])
        const v=total-prev
        el.textContent=v?String(v):''
        el.style.width=v+'%'
        prev=total
      })
      label.textContent=100-now+' 仍未覆盖'
    }
  })
  // The bridge moves a *receipt*, not a duplicate spendable token. Funding moves a payment.
  const transfers={
    'P2.1':['划转 81','200',['现货用户','扣款凭证','记录托管','永续抵押'],[0,1,2,3]],
    'P2.2':['划回','50',['永续账户','扣款凭证','托管转出','现货用户'],[0,1,2,3,3]],
    'P5.1':['资金费','0.3',['多头','中间账户','空头'],[0,1,2,0]],
    'F1.4':['买单','订单',['入口','产品账本','引擎','账本入账'],[0,1,2,3]],
    'S3.4':['确认次序','消息',['挂单','撤单请求','引擎成交','付 204','退 102'],[0,1,2,3,4]],
    'D1.2':['业务流','凭据',['账本受理','引擎撮合','绑定序号','结果入账'],[0,1,2,3]],
    'R3.1':['划转凭证','200',['现货用户','扣款凭证','托管','永续抵押'],[0,1,1,2,3]],
    'R3.2':['划回凭证','50',['永续抵押','已扣款','查托管','托管已减','入现货'],[0,1,2,3,4]],
    'D1.7':['丢回执','证据',['引擎','缺绑定','已绑定','付 147','退 57'],[0,1,2,3,4]]
  }
  add(Object.keys(transfers).join(' '),({view,id})=>{
    const [name,amount,stops,map]=transfers[id]
    const label=title(view,name)
    const path=html('div','handoff')
    path.style.setProperty('--stops',stops.length)
    const waypoints=stops.map(value=>html('span','',value))
    const slip=html('b','travel-pass',amount)
    path.append(...waypoints,slip)
    view.append(path)
    return i=>{
      const at=map[i]
      label.textContent=id==='P5.1'&&i===3?'下一期反向收付':stops[at]
      slip.style.setProperty('--where',at)
      waypoints.forEach((el,k)=>el.classList.toggle('here',k===at))
    }
  })

  add('E4.2',({view})=>{
    const label=title(view,'三副本　·　日志 41')
    const nodes=html('div','voters')
    const voters=['甲','乙','丙'].map(name=>{
      const v=html('div','voter')
      v.append(html('b','',name),html('span','','40'),html('span','','41'))
      return v
    })
    nodes.append(...voters)
    view.append(nodes)
    return i=>{
      const n=[0,1,2,2,3][i]
      label.textContent=['未提议','尚未达多数','已达到多数','两台已应用','三台已应用'][i]
      voters.forEach((v,k)=>{
        v.classList.toggle('stored',k<n)
        v.classList.toggle('applied',k<n&&i>=3)
        v.lastChild.textContent=k<n&&i>=3?'41 ✓':'41'
      })
    }
  })

  add('P6.3 R3.21',({view,id,frames})=>{
    const label=title(view,'触线索引　·　按价格排列')
    const ruler=html('div','risk-ruler'),cursor=html('span','risk-pin')
    const loc=p=>(p-87)/27*100+'%'
    const holders=[[2,90],[5,92],[1,95],[3,105],[4,110]].map(([user,line])=>{
      const flag=html('div','risk-owner')
      flag.style.left=loc(line)
      flag.append(html('b','',(line<100?'多':'空')+user),html('span','',line))
      ruler.append(flag)
      return {line,flag}
    })
    ruler.append(cursor)
    view.append(ruler)
    return i=>{
      const p=number(frames[i][id==='P6.3'?1:0])
      label.textContent='标记价 '+p
      cursor.style.left=loc(p)
      holders.forEach(({line,flag})=>flag.classList.toggle('breach',line<100?p<=line:p>=line))
    }
  })

  add('S4.1 S4.2 S5.5 P7.2 E4.1 F1.3',({view,frames,id})=>{
    const sides={
      'S4.1':['小林','卖家',['成交凭据','买方付 198','双方核验','共同生效'],['2 X','198 USDT']],
      'S4.2':['买家','卖家',['无费用','买家付费','无费用','卖家付费','卖家返还'],['基础币','计价币']],
      'S5.5':['甲单元','乙单元',['都在 7','甲到 8','重启','只补乙','都到 8'],['2 X','198 USDT']],
      'P7.2':['甲 · 主动','乙 · 被动',['一笔成交','拆成两份','分开带费','分别结算'],['主动序号 90','被动序号 52']],
      'E4.1':['现货簿 S','永续簿 P',['买 101','卖 100','卖出成交','仍在等待'],['仅收现货','仅收永续']],
      'F1.3':['现货库存','永续多仓',['均价 100','参照 110','参照 100','参照 90'],['3 X','+3']]
    }[id]
    const label=title(view,id==='E4.1'||id==='F1.3'?'两个独立市场':'两方分别核对')
    const row=html('div','dual-sides')
    const ends=[0,1].map(j=>{
      const side=html('div','')
      side.append(html('span','',sides[j]),html('strong',''))
      return side
    })
    const mid=html('span','',id==='E4.1'||id==='F1.3'?'∥':'⇄')
    row.append(ends[0],mid,ends[1])
    view.append(row)
    return i=>{
      label.textContent=sides[2][i]
      for(let j=0;j<2;j++){
        const text=id==='S4.2'?frames[i][j+1]+' '+(i<2?'X':'USDT'):id==='S5.5'?frames[i][j+1]:
          id==='P7.2'?frames[i][j+2]:id==='E4.1'?(j===0?i<2?'挂买 101':'已成 101':i===0?'暂无':'挂卖 100'):
          id==='F1.3'?(j===0?'持有 '+frames[i][2]+' X':'浮盈亏 '+frames[i][3]):
          (j===0?['待核','−198 U','−198 U','收到 2 X']:['待核','待核','−2 X','收到 198 U'])[i]
        const el=ends[j]
        el.classList.toggle('side-move',el.lastChild.textContent!==text)
        el.lastChild.textContent=text
      }
    }
  })
  add('E1.1',({view})=>{
    const label=title(view,'价格与余量')
    const grid=html('div','book-glance')
    const rows=[103,102,99,98].map(p=>{
      const row=html('div',p<99?'bid-row':'ask-row')
      row.append(html('span',''),html('b','',p),html('i',''),html('strong',''))
      grid.append(row)
      return row
    })
    view.append(grid)
    return i=>{
      const volumes=[[4,1,2,3],[4,1,2,1],[4,1,0,1],[4,0,0,1]][i]
      const best=volumes.findLastIndex((v,j)=>v&&j<3)
      label.textContent='价差 '+([103,102,99][best]-98)
      rows.forEach((row,j)=>{
        row.classList.toggle('blank',!volumes[j])
        row.firstChild.textContent=j===3?'买一':best===j?'卖一':volumes[j]?'卖':'—'
        row.querySelector('i').style.transform='scaleX('+volumes[j]/4+')'
        row.lastChild.textContent=volumes[j]+' 枚'
      })
    }
  })
  // Cursor windows. The highlighted range can be longer than the committed prefix.
  const windows={
    'R1.10':['同一条日志 1','已输出','准备',['1·0','1·1','1·2'],[[0,0],[1,1],[2,2],[3,3],[3,3]]],
    'R2.9':['已处理与刚读到','已确认','待读完',['40·0','41·0'],[[1,1],[1,2],[1,2],[1,2],[2,2]]],
    'E4.6':['磁盘同步','已同步','仅追加',['40','41','42','43'],[[1,1],[1,3],[1,4],[4,4]]],
    'E5.1':['分两页读','已处理','新读到',['58.0','58.1','58.2','60.0'],[[0,2],[2,2],[2,4],[4,4]]],
    'E4.4':['日志 58','已编号','等待',['58.0','58.1','58.2'],[[1,1],[2,2],[3,3]]],
    'P5.5':['这一期的仓位','已结','待结',['7','12','18','30','45'],[[0,0],[2,2],[2,2],[4,4],[5,5]]],
    'S4.5':['整页回退','已提交','草稿',['7','8','9'],[[1,1],[1,2],[1,2],[1,1],[3,3]]],
    'S5.1':['持久游标','已覆盖','本页暂记',['80.0','80.1','80.2'],[[1,1],[1,1],[1,2],[1,3],[3,3]]],
    'R3.29':['日志 20','已覆盖','页内待办',['20.0','20.1','20.2'],[[0,0],[1,1],[2,2],[3,3],[3,3]]]
  }
  add(Object.keys(windows).join(' '),({view,id})=>{
    const [name,done,reading,keys,values]=windows[id]
    const label=title(view,name)
    const strip=html('div','window-strip')
    const entries=keys.map(key=>{
      const el=html('div','')
      el.append(html('strong','',key),html('small',''))
      strip.append(el)
      return el
    })
    view.append(strip)
    return i=>{
      const [fixed,open]=values[i]
      label.textContent=done+' '+fixed+' / '+keys.length
      entries.forEach((el,k)=>{
        el.classList.toggle('fixed',k<fixed)
        el.classList.toggle('fresh',k>=fixed&&k<open)
        el.lastChild.textContent=k<fixed?done:k<open?reading:'—'
      })
    }
  })
  add('P7.3 P7.4 R2.12',({view,id,nums,frames})=>{
    if(id==='R2.12')nums=[[40,40],[40,40],[41,40],[41,40],[41,41]]
    const [floor,ceiling]=[Math.min(...nums.flatMap(row=>row.slice(0,2)).filter(Number.isFinite)),Math.max(...nums.flatMap(row=>row.slice(0,2)).filter(Number.isFinite))]
    const label=title(view,'独立进度')
    const rows=['甲','乙'].map(name=>{
      const el=html('div','cursor-row')
      const track=html('div','')
      track.append(html('b',''))
      el.append(html('b','',name),track,html('span',''))
      view.append(el)
      return el
    })
    return i=>{
      const [a,b]=nums[i]
      label.textContent=!Number.isFinite(a+b)?'进度待查':a===b?'已对齐':'仍有差距'
      rows.forEach((row,k)=>{
        const v=nums[i][k],known=Number.isFinite(v)
        row.lastChild.textContent=frames[i][k+1]
        const pin=row.children[1].firstChild
        pin.style.width=known?(v-floor)/(ceiling-floor||1)*100+'%':'0%'
        row.classList.toggle('unknown',!known)
      })
    }
  })
  add('R1.11',({view})=>{
    const label=title(view,'单条批次日志内的序位')
    const grid=html('div','window-strip')
    const nodes=many(6,i=>{
      const slot=html('div','')
      slot.append(html('strong','',i>3?5:i),html('small','',i===4?'改价':''))
      return slot
    })
    grid.append(...nodes)
    view.append(grid)
    return i=>{
      const count=[3,4,4,5,6][i]
      label.textContent=['3 条','4 条','再追加 1 条','跳过 4','5 出现两次'][i]
      nodes.forEach((el,k)=>{
        el.style.opacity=k<count?'1':'.18'
        el.firstChild.textContent=k>=count?'·':k>3?5:k
        el.lastChild.textContent=k>=count?'':k===4?'改价':k===5?'挂单':'已写'
        el.classList.toggle('collision',count===6&&k>=4)
      })
    }
  })
  add('P4.2',({view})=>{
    const label=title(view,'指数来源')
    const grid=html('div','window-strip')
    const slots=['有效','有效','有效','离群','过期'].map((name,j)=>{
      const slot=html('div','')
      slot.append(html('strong','',['99.9','100','100.1','150','97'][j]),html('small','',name))
      return slot
    })
    grid.append(...slots)
    view.append(grid)
    return i=>{
      const n=[5,4,3,3,3][i]
      label.textContent='剩 '+n+' 个来源'
      slots.forEach((el,j)=>{
        el.classList.toggle('fixed',i>=2&&j<n)
        el.classList.toggle('dropped',j>=n)
        el.lastChild.textContent=j>=n?j===4?'过期':'离群':i>=2?'保留':'待验'
      })
    }
  })
  add('D1.9',({view,nums})=>{
    const label=title(view,'积压量　·　每格 8000 条')
    const grid=html('div','backlog')
    const dots=many(27,()=>html('i',''))
    grid.append(...dots)
    view.append(grid)
    return i=>{
      const total=nums[i][2]
      label.textContent=(total/8000)+' 格'
      dots.forEach((dot,j)=>{
        dot.style.transitionDelay=j*12+'ms'
        dot.classList.toggle('full',j<total/8000)
      })
    }
  })

  // A pair of labelled marks travel on a shared ruler. Labels at the ends give the units.
  function track(view,min,max,marks){
    const el=html('div','price-ruler')
    const pct=n=>(100*(n-min)/(max-min))+'%'
    for(const [v,txt] of marks){
      const b=html('b','',txt)
      b.style.left=pct(v)
      el.append(b)
    }
    view.append(el)
    return (cls)=>{
      const dot=html('i',cls)
      el.append(dot)
      return (n,state='')=>{
        dot.style.opacity=Number.isFinite(n)?'1':'0'
        dot.style.left=pct(Number.isFinite(n)?Math.min(max,Math.max(min,n)):min)
        dot.className=cls+' '+state
      }
    }
  }
  const message=view=>{const p=html('div','diagram-note');view.append(p);return text=>{p.textContent=text}}
  add('E1.3',({view,nums})=>{
    const status=title(view,'价格格与数量格')
    const price=track(view,98.5,100,[[98.5,'98.5'],[99,'99'],[99.5,'99.5'],[100,'100']])('point')
    const qty=track(view,.1,.4,[[.1,'0.1'],[.2,'0.2'],[.3,'0.3'],[.4,'0.4']])('point')
    return i=>{
      const [p,q,n]=nums[i]
      status.textContent=n?('还差 '+n+' 项'):'都踩中刻度'
      price(p/100,p%50?'outside':'')
      qty(q/100,q%10?'outside':'')
    }
  })
  add('E1.4',({view,nums})=>{
    const label=title(view,'买方与卖方　·　手')
    const rail=track(view,15000,15001,[[15000,'15000'],[15000.5,'半手'],[15001,'15001']])
    const buy=rail('point top-dot'),sell=rail('point lower-dot')
    const note=message(view)
    return i=>{
      const [q,b,s]=nums[i]
      buy(Number.isFinite(b)?b:q)
      sell(Number.isFinite(s)?s:q)
      label.textContent=i===3?'相差一手':'理论 15000.5'
      note(['两侧先从半手出发','绿点向下，买入不超支','蓝点向上，卖出够金额','150.00 与 150.01，相差 0.01'][i])
    }
  })
  add('F1.2 R1.2',({view,id})=>{
    const first=id==='F1.2'
    const label=title(view,first?'拿 300 分成每份 102':'拿 1000 分成每份 100')
    const row=html('div','budget-piece')
    const n=first?3:10
    const pieces=many(n,()=>html('span',''))
    row.append(...pieces)
    view.append(row)
    const note=message(view)
    return i=>{
      label.textContent=first?['预算 300','不够 3 份','能挂 2 枚','实际花 198'][i]:['原始金额','保留原值','变成 10 份','挂出 10 枚'][i]
      pieces.forEach((p,j)=>{
        const gap=first&&j===2
        p.className=i===0||(!first&&i===1)?'blank-piece':gap?'missing-piece':'part0'
        p.textContent=p.className==='blank-piece'?'':first?gap?['','96','余 96','余 102'][i]:i===3?'99':'102':'1'
        const share=first?[1/3,gap ? .32 : .34,gap ? .32 : .34,gap ? .34 : .33][i]:.1
        p.style.flexGrow=share*100
      })
      note(first?['先看清数量栏的单位','第三份少 6，不能凑整枚','102 × 2 + 96 = 300','99 × 2 + 102 = 300'][i]:['此时数量按 USDT 表达','不能丢掉预算 1000','每格换成 1 X','本次未成交，10 枚都在簿上'][i])
    }
  })
  add('S2.2 S2.3 R2.2',({view,nums,frames,id})=>{
    const fee=id==='S2.2',small=id==='R2.2'
    const label=title(view,fee?'按分向上取整':small?'参考价　·　万分位':'保护价　·　分')
    const ticks=fee?[306.30,306.31]:small?[1.1121,1.1122]:[103.10,103.11]
    const rail=track(view,...ticks,ticks.map(n=>[n,n.toFixed(small?4:2)]))
    const raw=rail('point top-dot'),final=rail('point lower-dot')
    const note=message(view)
    return i=>{
      const ready=fee?i>=1&&i<=2:i>=2
      const before=fee?306.306:small?1.112111:103.103
      raw(ready?before:NaN)
      final(ready&&(fee?i===2:i===3)?ticks[1]:NaN)
      label.textContent=ready?(i===(fee?2:3)?'蓝点对齐到上格':'绿点落在两格之间'):'等待计价'
      if(fee&&i===3)label.textContent='完成后释放'
      note((fee?['费用收 X，不额外预留 USDT','306 + 0.306 = 306.306','多留 0.004，足额覆盖','实付 300.30，退 6.01']:small?
        ['尚未取到深度','按最差触及价 1.111 估算','加缓冲后为 1.112111','向上到 1.1122']:
        ['第一档 100，只够 1 枚','最差 103 × 3 = 309','103 + 0.103 = 103.103','103.11 × 3 = 309.33'])[i])
    }
  })

  add('S3.1',({view,nums,frames})=>{
    const label=title(view,'领取与续租　·　毫秒')
    const rail=track(view,1000,1280,[[1000,'1000'],[1100,'1100'],[1180,'1180'],[1280,'1280']])
    const instant=rail('point top-dot'),until=rail('point lower-dot')
    const note=message(view)
    return i=>{
      const [now,,end]=nums[i]
      instant(now)
      until(end)
      label.textContent=frames[i][2]+' 还剩 '+(end-now)+' ms'
      note(['绿点是请求，蓝点是截止','乙来早了，甲的租约仍在','甲续租，截止后移到 1180','只差 1 毫秒也不能抢','到了原截止时刻，乙接手'][i])
    }
  })

  add('P6.2 P6.7',({view,id,nums,frames})=>{
    const sell=id==='P6.7'
    const label=title(view,sell?'买盘与卖出底价':'逐仓多头价格轴')
    const rail=sell?track(view,83,89,[[83,'83'],[84.55,'84.55'],[87,'87'],[89,'89']]):track(view,79,84,[[79,'79'],[80,'80'],[81,'81'],[82,'82'],[84,'84']])
    const mark=rail('point top-dot'),line=rail('point lower-dot'),zero=rail('reference-dash')
    const note=message(view)
    return i=>{
      const [a,b,c]=nums[i]
      mark(sell?c:a)
      line(b)
      zero(sell?a:c)
      label.textContent=sell?['底价未对齐','先卖给 88 档','正好触及 84','83 低于底价'][i]:
        a>b?'高于维持线':a>c?'越过维持线':'越过破产线'
      note(sell?'绿点是当前买价，蓝点是最低卖价':'绿点为标记，蓝点为强平线，虚线为破产线')
    }
  })


  // One reference value, two views. Keep the scale unchanged while a deficit opens or closes.
  function compareFunds(view,names,total){
    const rows=names.map(name=>{
      const el=html('div','compare-funds')
      const track=html('span','')
      const bars=many(3,j=>html('i','part'+j))
      const value=html('strong','')
      track.append(...bars)
      el.append(html('b','',name),track,value)
      view.append(el)
      return {bars,value}
    })
    return values=>rows.forEach(({bars,value},i)=>{
      const row=values[i]
      bars.forEach((bar,j)=>bar.style.width=(100*(row[j]||0)/total)+'%')
      value.textContent=String(+row.reduce((s,v)=>s+v,0).toFixed(6))
    })
  }
  add('S1.1 P2.4 R3.3',({view,id,nums})=>{
    const external=id==='S1.1'
    const label=title(view,external?'两边相抵　·　USDT':'抵押支撑　·　USDT')
    const bars=compareFunds(view,external?['对手绝对额','用户余额']:['托管资产','用户负债'],500)
    const detail=message(view)
    return i=>{
      const [a,b,c]=nums[i]
      const out=Math.abs(a),inside=b+(id==='R3.3'?0:c),gap=inside-out
      bars([[0,0,out],id==='R3.3'?[b]:[b,c]])
      label.textContent=gap?'缺 '+gap:external?'净额为 0':'足额'
      detail(external?b+' + '+c+' − '+out+' = 0':id==='R3.3'?out+' − '+inside+' = '+(out-inside):'负债含可用 '+b+' 和已占用 '+c)
    }
  })
  add('S1.3 R2.3 P3.3 R2.10',({view,id,nums})=>{
    const total=id==='R2.3'?10000:id==='P3.3'?510:id==='R2.10'?1001:500
    const label=title(view,id==='R2.10'?'同一笔 USDT 的去向':'可用与占用　·　USDT')
    const stack=html('div','partition')
    const bars=many(3,j=>html('i','part'+j))
    stack.append(...bars)
    view.append(stack)
    const detail=message(view)
    return i=>{
      const [a,b,c]=nums[i]
      const fee=id==='R2.10'?c:0
      const values=[a,b,fee]
      values.forEach((v,k)=>bars[k].style.width=100*v/total+'%')
      label.textContent='合计 '+(a+b+fee)
      detail(id==='S1.3'?
        ['没有预留','41 号单占 306','200 申请被拒，没有新冻结','又留 100，共 406','解除 306，另一张仍占 100'][i]:
        id==='P3.3'?['记账总额 500','退回抵押 20，合计仍是 500','赚 10，记账余额才变成 510','浮亏尚未结，记账余额仍为 510'][i]:
        id==='R2.10'?fee?'卖方 1000，费用账户 1':'买方冻结 1001':
        a+' 可用 + '+b+' 冻结 = '+c)
    }
  })

  // Price-weighted units have stable identities; adding a differently leveraged fill
  // never changes the weights of the earlier inventory.
  add('P3.2',({view,nums})=>{
    const label=title(view,'每枚入场价　·　每格一枚')
    const row=html('div','weighted-units')
    const coins=[99,99,102,112].map((price,j)=>{
      const coin=html('div','part'+(j<2?0:j-1))
      coin.append(html('strong','',price),html('span','',j===3?'10 倍':'5 倍'))
      return coin
    })
    row.append(...coins)
    view.append(row)
    const summary=message(view)
    return i=>{
      const n=Math.min(4,2+i),sum=nums[i][0]
      label.textContent='均价 '+sum/n
      coins.forEach((c,j)=>c.classList.toggle('not-bought',j>=n))
      summary(i===3?'标记 108，四枚合计浮盈 20':sum+' ÷ '+n+' = '+sum/n+'，每枚等权')
    }
  })
  add('P3.11 R3.32',({view,id})=>{
    const position=id==='P3.11'
    const snapshots=position?[[0,0,0],[3,-3,0],[2,-3,1],[2,-2,0],[0,0,0]]:
      [[0,0],[0,0],[0,0],[1,-1],[2,-2]]
    const label=title(view,'每人的净仓　·　枚')
    const rows=(position?['林','周','陈']:['7 号','8 号']).map(name=>{
      const row=html('div','position-strip')
      row.append(html('b','',name))
      const strip=html('div','')
      const bar=html('i','')
      const n=html('strong','')
      strip.append(bar)
      row.append(strip,n)
      view.append(row)
      return {bar,n}
    })
    const summary=message(view)
    return i=>{
      const values=snapshots[i],oi=values.reduce((a,b)=>a+Math.abs(b),0)
      rows.forEach(({bar,n},j)=>{
        const v=values[j]
        bar.style.left=(50+Math.min(0,v)*50/3)+'%'
        bar.style.width=(Math.abs(v)*50/3)+'%'
        bar.className=v<0?'short':''
        n.textContent=sign(v)
      })
      label.textContent=!position&&i<3?'待入账':'代数和 '+values.reduce((a,b)=>a+b,0)
      summary(position?'取绝对值再加　'+values.map(Math.abs).join(' + ')+' = '+oi:
        ['原单已绑定','原领导者停止','接手后再拉取','两边各入账 1 枚','新订单再次各入账 1 枚'][i])
    }
  })

  // Both rows contain a real count. A queue losing its identity cannot be fixed by summing totals.
  add('E5.2 E4.7',({view,nums,id})=>{
    const snapshot=id==='E4.7'
    const label=title(view,snapshot?'重放同价卖单':'一格一枚可见量')
    const series=(snapshot?['甲在前','乙在后']:['真实簿','显示簿']).map((name,j)=>{
      const row=html('div','depth-grid')
      row.append(html('span','',name))
      const units=many(snapshot?2:6,()=>html('i','part'+j))
      row.append(...units)
      view.append(row)
      return units
    })
    const note=message(view)
    return i=>{
      const [a,b,c]=nums[i]
      series.forEach((row,j)=>row.forEach((u,k)=>{
        const max=snapshot?[b,c][j]:[a,b][j]
        u.classList.toggle('empty',k>=max)
        u.classList.toggle('stale',!snapshot&&j===1&&k>=a&&k<b)
      }))
      label.textContent=snapshot?'位置 '+a:c?'多显示 '+c:'已对齐'
      note(snapshot?['快照里记得甲排在乙前面','先取甲 1 枚','按身份撤走甲的最后 1 枚','再买时只能取乙'][i]:
        ['先取得可靠起点','漏掉减少 2 的变更','两侧各加 1，差距仍在','重建盘口后重新对齐'][i])
    }
  })
  add('E4.8 P7.6 R3.30',({view,nums,id,frames})=>{
    const min=nums[0][1],max=Math.max(...nums.flatMap(r=>r.slice(0,2)))
    const label=title(view,'读到哪一条才够新？')
    const row=html('div','log-progress')
    const cells=many(max-min+1,j=>{
      const cell=html('b','',min+j)
      row.append(cell)
      return cell
    })
    view.append(row)
    const note=message(view)
    return i=>{
      const [needed,applied]=nums[i]
      cells.forEach((cell,j)=>{
        cell.classList.toggle('applied',j+min<=applied)
        cell.classList.toggle('needed',j+min===needed)
      })
      label.textContent=needed>applied?'还差 '+(needed-applied):'已达到下限'
      note('已应用 '+applied+'，下限 '+needed+'　·　'+frames[i][3])
    }
  })


  add('P1.3',({view,nums})=>{
    const label=title(view,'同一份 300 名义　·　3 枚')
    const bars=compareFunds(view,['总名义','保证金','浮动盈利'],300)
    const note=message(view)
    return i=>{
      const [nominal,margin,pnl]=nums[i]
      bars([[nominal],[0,margin],[0,0,pnl]])
      label.textContent='杠杆 '+nominal/margin+' 倍'
      note('上涨 4 仍赚 '+pnl+'，占初始保证金 '+(pnl/margin*100)+'%')
    }
  })
  add('P1.6',({view,frames})=>{
    const label=title(view,'上界同时生效')
    const list=html('div','tier-lines')
    const bands=['甲　≤ 500','乙　≤ 2,000'].map((desc,j)=>{
      const band=html('div','')
      band.append(html('span','',desc),html('b','',j?'5 倍 ／ 2%':'10 倍 ／ 1%'),html('strong',''))
      list.append(band)
      return band
    })
    view.append(list)
    const note=message(view)
    return i=>{
      const n=number(frames[i][0].split(' ').at(-1))
      label.textContent='名义 '+n
      bands.forEach((band,j)=>{
        const on=n<=[500,2000][j]
        band.classList.toggle('in-tier',on)
        band.lastChild.textContent=on?'覆盖':'超出'
      })
      note(i===3?'没有覆盖，须关注函数回退与规格缺口':'取较小杠杆上限，取较大维持率')
    }
  })
  add('P3.4',({view,nums})=>{
    const label=title(view,'全平　·　最后一分钱')
    const row=html('div','release-tail')
    row.append(html('div','','原占用'),html('div','','可用'))
    const big=html('b','',10),small=html('b','',0.01)
    row.append(big,small)
    view.append(row)
    const note=message(view)
    return i=>{
      const [,cash,left]=nums[i]
      label.textContent=left?'有尾差':cash?'退回全部':'还没退出'
      big.classList.toggle('returned',i>0)
      small.classList.toggle('returned',i===3)
      small.classList.toggle('orphan',left>0)
      note(['只标金额，方块大小不表示比例','已平仓，0.01 却仍被占用','追不到理由，尾差不会自己消失','回到起点，改为整笔退还 10.01'][i])
    }
  })
  add('P3.6 P3.8 R3.5',({view,id,nums})=>{
    const topup=id==='P3.6',amend=id==='P3.8'
    const label=title(view,topup?'实际成交后的补款':amend?'剩余委托的责任':'开仓时的额度检查')
    const bars=compareFunds(view,topup?['仓位目标','实际已划']:amend?['最低本金','实际预留']:['账本最低','申请预留'],topup?11:amend?101:60.3)
    const note=message(view)
    return i=>{
      const [a,b,c]=nums[i]
      const need=topup?(i?11:10):amend?a:b,held=topup?b:amend?b:c
      bars([[need],[0,Math.min(held,need),Math.max(0,held-need)]])
      const gap=+(need-held).toFixed(6)
      label.textContent=topup&&i===0?'待成交':gap>0?'差 '+gap:gap===0?'刚好':'多 '+(-gap)
      note(topup?['按委托估 10，仍留在订单里','成交价上升，目标由 10 变为 11','转入 10，仓位还缺 1','再从可用划 1，目标足额'][i]:
        amend?['含 1 的费用预留','余单 2 枚，0.2 留给费用','先加预留，再等新条款','剩 3 枚，预留含 0.3 费用'][i]:
        ['入口只按请求杠杆估计','档位上限要求至少 60','申请 30，无法通过','改为 60，满足本金下限','计入费用后再看 60.3'][i])
    }
  })
  add('P4.4 R3.15',({view,nums,frames})=>{
    const label=title(view,'排好三个候选　·　中间为标记')
    const row=html('div','queue-slots median-slots')
    row.style.setProperty('--n',3)
    const tickets=many(3,j=>{
      const card=html('div','viz-ticket viz-t'+j)
      card.append(html('b','','P'+(j+1)),html('strong',''))
      row.append(card)
      return card
    })
    view.append(row)
    const note=message(view)
    return i=>{
      const sorted=[0,1,2].sort((a,b)=>nums[i][a]-nums[i][b])
      for(const [j,el] of tickets.entries()){
        el.style.setProperty('--k',sorted.indexOf(j))
        el.classList.toggle('lead-ticket',sorted[1]===j)
        el.lastChild.textContent=frames[i][j+1]
      }
      const mid=sorted[1]
      label.textContent='P'+(mid+1)
      note('取中间的 '+frames[i][mid+1]+'，忽略本轮两端的值')
    }
  })
  add('P4.7',({view,nums})=>{
    const label=title(view,'多头　·　两条独立条件')
    const rail=track(view,93,112,[[95,'止损 95'],[100,'100'],[110,'止盈 110']])
    const mark=rail('point top-dot'),stop=rail('reference-dash'),take=rail('point lower-dot')
    const note=message(view)
    return i=>{
      const [p,tp,sl]=nums[i]
      mark(p)
      stop(sl)
      take(i>2?NaN:tp)
      label.textContent=i===2?'碰到止盈':i===4?'复核止损':'当前 '+p
      note(['绿点代表当前标记','108 在两条触发线之间','110 达到止盈，开始处理','已触发的止盈不会重置','94 低于 95，还要检查剩余仓位'][i])
    }
  })
  add('P5.2',({view,nums})=>{
    const label=title(view,'按八小时口径　·　每格一小时')
    const row=html('div','unit-tray funding-hours')
    const hours=many(8,j=>html('i','',j+1))
    row.append(...hours)
    view.append(row)
    const note=message(view)
    return i=>{
      hours.forEach((el,j)=>el.className=j<[8,8,1,4][i]?(i===0?'part2':'part0'):'')
      label.textContent=nums[i][2]+' 基点'
      note(['先把 12 和 2 相加','八小时结果先被截到 10','一小时只取 10 的 1/8','换成四小时，重新取 4/8'][i])
    }
  })
  add('P6.1',({view,nums})=>{
    const label=title(view,'这一仓还高于维持线吗？')
    const bars=compareFunds(view,['逐仓权益','维持要求'],60)
    const note=message(view)
    return i=>{
      const [equity,required,diff]=nums[i]
      bars([[equity],[0,required]])
      label.textContent=diff<0?'不足 '+(-diff):'高出 '+diff
      label.classList.toggle('below-zero',diff<0)
      // At the boundary the absolute amounts are tiny. Show the unrounded comparison as well.
      note(equity+' '+(diff<0?'＜':'＞')+' '+required+'　·　健康度 '+Number((equity/required).toFixed(4)))
    }
  })
  add('P6.4',({view,nums})=>{
    const label=title(view,'只标本轮提议　·　每格一枚')
    const tray=html('div','unit-tray funding-hours')
    const blocks=many(10,()=>html('i',''))
    tray.append(...blocks)
    view.append(tray)
    const note=message(view)
    return i=>{
      const [qty,wanted,proposal]=nums[i]
      blocks.forEach((b,j)=>{
        b.className=j>=qty?'removed':j<proposal?'part2':j<wanted?'concealed':'part0'
        b.textContent=j>=qty?'':j<proposal?'提':j<wanted?'限':'留'
      })
      label.textContent=i===4?'余 7 待查':'本轮提 '+proposal
      note(['计划减少 4，留下 6','4.5 向上成整手 5','本轮最多 3，条纹为受限部分','想全平也只能先提 3','假设已成 3，余量要重新评估'][i])
    }
  })
  add('P6.5 R3.22',({view,nums})=>{
    const label=title(view,'名义预算 600　·　每格 100')
    const tray=html('div','unit-tray')
    const blocks=many(6,()=>html('i',''))
    tray.append(...blocks)
    view.append(tray)
    const note=message(view)
    return i=>{
      const labels=['······','甲甲甲甲··','甲甲甲甲··','甲甲甲甲丙丙','····丙丙'][i]
      blocks.forEach((b,j)=>{
        b.className=labels[j]==='甲'?'part0':labels[j]==='丙'?'part1':'concealed'
        b.textContent=labels[j]
      })
      label.textContent='余 '+nums[i][1]
      note(['两份名额都可以用','甲一次占 4 格','乙要 3 格，剩 2 格，整笔跳过','丙正好用掉最后 2 格','甲被拒绝，归还 4 格和 1 份名额'][i])
    }
  })


  // Two checks can disagree about the same order. Explicit links make it possible to
  // see a missing identity, a mismatched owner or a repeated fill before touching money.
  const links={
    'R0.1':[
      '订单结构|—|构造函数|—|尚未提交|先认出各字段的职责',
      '限价单|→|元数据 0|—|暂填 7|构造时的数字还没有取得队列优先权',
      '限价单|→|引擎收单|→|分配序号|排序序号来自有序执行',
      '方向|→|价位|→|原序号|用三个坐标找准确的剩余数量'],
    'R1.15':[
      '行情帧 1|→|单槽已满|—|处理器|第一帧仍在等人取走',
      '行情帧 2|×|单槽已满|—|处理器|丢失数加一，不回滚已完成的撮合',
      '待报缺口|→|处理器|→|GAP|标记缺口，不能倒推出原来那帧',
      '完整切面|→|重新衔接|→|新深度|跳过已包含在快照中的旧增量'],
    'R2.7':[
      '意图|→|序号 10|→|挂单中|此时冻结 1000',
      '改价|→|序号 10|—|新号待定|先补 10，旧单仍可能成交',
      '投递成功|→|序号 10|—|新号待定|等待有序改价事件',
      '待撤|→|序号 10|—|新号待定|保留撤销意愿，别猜新身份',
      '待撤|→|序号 11|→|更新目标|改价确认后撤单瞄准 11',
      '已撤|→|序号 11|→|返 1010|本例没有成交，释放全部占用'],
    'F1.5':[
      '意图 41|—|待分配|—|暂无事件|等待引擎身份',
      '意图 41|→|引擎 17|—|暂无事件|已建立一对一绑定',
      '意图 41|→|引擎 17|→|58 · 0|第一笔收到 2 X',
      '意图 41|→|引擎 17|→|58 · 1|第二笔再收 1 X',
      '意图 41|→|引擎 17|↺|58 · 1|旧位置重现，不应再加 1 X'],
    'E4.5':[
      '意图 41|→|同一键|→|执行 17|引擎实际成交 2 笔',
      '意图 41|×|回执|←|执行 17|回复丢了，引擎记录仍在',
      '意图 41|→|同一键|↺|执行 17|找回原序号，新增 0 笔',
      '意图 41|←|绑定|←|执行 17|意图与原来的序号重新连上'],
    'S1.4':[
      '冻结 306|→|明细 306|→|活单 41|金额、归属、状态同时吻合',
      '冻结 306|×|无明细|—|活单 41|冻结仍在，却查不到明细',
      '冻结 306|→|明细 306|×|别人的单|金额相等却找错了人',
      '冻结 306|→|明细 306|×|已拒 41|明细有了，责任却已结束'],
    'S2.5':[
      '意图 41|—|无序号|—|未确认|收到 202，仅能确认受理',
      '意图 41|→|序号 17|—|未全成|已有执行身份，继续按业务单查',
      '意图 41|→|序号 17|→|成 2 枚|有一枚尚未确认',
      '意图 41|→|序号 17|→|成 3 枚|现在才能核对完整收付'],
    'S3.6':[
      '意图 41|→|指向 10|→|活单 10|可以按原身份查到在簿量',
      '意图 41|→|指向 10|→|活单 10|补占 10，旧身份仍有用',
      '意图 41|→|指向 10|×|活单 11|撤单等更新，别把旧号当新号',
      '意图 41|→|指向 11|→|活单 11|映射追上，可以撤 11',
      '意图 41|→|指向 11|→|已取消|没有成交，释放剩余预留'],
    'R2.5':[
      '单 100|—|待执行|—|未知|预留 306',
      '单 100|—|未绑定|←|序号 7|既有成交又有撤单，不能直接退',
      '单 100|→|已绑定|→|序号 7|现在能认领序号 7 的事件',
      '单 100|→|已绑定|→|已付 198|仍冻 108，等取消事件',
      '单 100|→|已绑定|→|释放 108|取消完成，预留清零'],
    'R2.14':[
      '意图 60|—|未发出|—|引擎空|初始状态',
      '意图 60|×|未绑定|←|序号 S|原提交已受理，此处断电',
      '意图 60|→|查旧键|→|序号 S|恢复程序先查证',
      '意图 60|←|补绑定|←|序号 S|没有新下第二张单',
      '意图 60|→|待办完成|→|序号 S|不再重复投递，入账要另查消费证据'],
    'R3.6':[
      '待办 41|—|所有者？|—|未发送|待办本身不能证明归属',
      '意图 41|→|用户 7|×|旧票写 8|发现外来字段与真实归属不同',
      '意图 41|→|用户 7|→|改写为 7|按真实身份构造请求',
      '意图 41|—|待核验|←|序号 17|先找有没有同序号拒绝事件',
      '意图 41|→|用户 7|→|序号 17|保存目标、单元与执行身份'],
    'R3.23':[
      '用户 8|→|版本 S|←|用户 9|同一条命令更新了两个仓位',
      '用户 8|→|观察 1|→|决定甲|保存归属 8',
      '用户 8|→|观察 1|↺|决定甲|相同用户重试，复述原结果',
      '用户 9|→|观察 1|×|决定甲|既有决定属于 8，发生冲突',
      '用户 9|→|观察 2|→|决定乙|新的独立观测产生另一份决定']
  }
  add(Object.keys(links).join(' '),({view,id,frames})=>{
    const cases=links[id]
    if(frames.length!==cases.length)throw Error('绑定关系帧数 '+id)
    const label=title(view,id==='R1.15'?'单槽行情队列':'沿身份找证据')
    const chain=html('div','proof-chain')
    const cells=many(5,j=>html(j%2?'i':'span',''))
    chain.append(...cells)
    view.append(chain)
    const outcome=message(view)
    return i=>{
      const fields=cases[i].split('|')
      label.textContent=fields.includes('×')?'关系中断':fields.includes('↺')?'旧身份':fields.includes('—')?'尚未确认':'已连通'
      cells.forEach((cell,j)=>{
        cell.textContent=fields[j]
        cell.classList.toggle('failed',fields[j]==='×'||fields[j-1]==='×')
        cell.classList.toggle('repeat',fields[j]==='↺'||fields[j-1]==='↺')
        cell.classList.toggle('unlinked',fields[j]==='—'||fields[j-1]==='—')
      })
      outcome(fields[5])
    }
  })

  // The real remaining quantity stays fixed while the page is being validated.
  add('P3.10 R3.7 R2.11',({view,id,nums,frames})=>{
    const spot=id==='R2.11',n=id==='P3.10'?5:spot?10:2
    const label=title(view,spot?'已付前后的冻结　·　每格 100':'余量　·　每格一枚')
    const rows=['已提交','计算中'].map((name,k)=>{
      const row=html('div','depth-grid')
      const slots=many(n,()=>html('i','part'+k))
      row.append(html('span','',name),...slots)
      view.append(row)
      return slots
    })
    const detail=message(view)
    return i=>{
      const [a,b]=nums[i]
      const actual=spot?(i===4?6:10):a,preview=spot?a/100:b
      rows.forEach((row,j)=>row.forEach((el,k)=>{
        const amount=j?preview:actual
        el.classList.toggle('empty',!Number.isFinite(amount)||amount<=k)
      }))
      label.textContent=spot?['页前','暂写','出错','回滚','换页成功'][i]:frames[i][3]
      detail(spot?['起点冻结 1000','第一笔暂时消耗 400','第二笔无法定位','回滚后两侧都回到 1000','独立重试合法页，只消耗一次 400'][i]:
       id==='P3.10'?['两边都从 2 开始','先预演修改，余量提升到 5','允许新号成交 3，余量回到 2','再成 2，预演可以通过','应用完成，真实余量也变为 0'][i]:
       ['真实与预演各有 2','先成 1，草稿只剩 1','再成 2 会超量，不能提交','丢弃草稿，真实仍有 2','独立对照，改成两笔各成 1'][i])
    }
  })
  add('P7.7 R3.31',({view,id,frames})=>{
    const label=title(view,'仓位容量　·　每格一枚')
    const tray=html('div','unit-tray')
    const blocks=many(5,()=>html('i',''))
    tray.append(...blocks)
    view.append(tray)
    const note=message(view)
    return i=>{
      const reserved=number(frames[i][2]),ready=Number.isFinite(reserved)
      blocks.forEach((b,j)=>{
        b.className=!ready?'concealed':j<reserved?'part1':'part0'
        b.textContent=!ready?'?':j<reserved?'占':'余'
      })
      label.textContent=ready?'可再减 '+(5-reserved):'等待重建'
      note(!ready?'尚无可靠额度，不放行新单':reserved?'旧单已占 2，新增卖 4 超量':'旧单撤销后，新增卖 4 能通过数量项')
    }
  })


  add('E2.4 R1.5',({view,id})=>{
    const scan=id==='R1.5'
    const label=title(view,scan?'全成预检与执行':'保护模式　·　三种分支')
    const cards=html('div','stp-table')
    const cols=['甲卖 1','自己卖 1','乙卖 2'].map((n,j)=>{
      const col=html('div','')
      const units=html('div','')
      for(let k=0;k<(j===2?2:1);k++)units.append(html('i','',j===1?'我':j?'乙':'甲'))
      col.append(html('b','',n),units,html('span',''))
      cards.append(col)
      return col
    })
    view.append(cards)
    const note=message(view)
    const changes=scan?[
      ['预看','待查','待查'],['预看','跳过','待查'],['预看','跳过','预看'],
      ['成交','撤销','成交'],['预看','到此停','不再看']]:
      [['成交','待判','在队'],['成交','撤销','成交'],['成交','在队','在队'],['成交','撤销','在队']]
    return i=>{
      const state=changes[i]
      cols.forEach((c,j)=>{
        c.lastChild.textContent=state[j]
        c.className=({'成交':'matched','撤销':'canceled','预看':'watching','跳过':'skipping','到此停':'skipping'})[state[j]]||''
      })
      label.textContent=scan?['允许 1','仍是 1','允许 3','已成 3','只够 1'][i]:['先成 1','全成 3','撤买 2','撤买 2'][i]
      note(scan?['只看甲，簿未变化','自家的单不计可成交量','乙的 2 枚使深度足够','预检通过后才有真正增减','换策略，从原簿重来，全成失败'][i]:
       ['买单尚余 2，接下来选择分支','撤自己的挂单，继续向乙买','从第一帧改选，只撤主动买单','从第一帧改选，自己的两边都退出'][i])
    }
  })
  add('E3.5 R1.8',({view,id})=>{
    const pair=id==='R1.8'
    const label=title(view,'停止单　·　触发后再找对手')
    const row=html('div','stop-cascade')
    row.append(...['簿外','待执行','成交'].map(name=>html('span','',name)))
    const cards=many(pair?2:1,j=>html('b','part'+j))
    row.append(...cards)
    view.append(row)
    const note=message(view)
    return i=>{
      const before=pair?['102','101']:['95']
      const after=pair?['100','99']:['2 × 93']
      cards.forEach((card,j)=>{
        const k=i===0?0:i<(j+2)?1:2
        card.style.setProperty('--slot',k)
        card.style.setProperty('--row',j)
        card.textContent=k===2?after[j]:k===1?(pair?'第 '+(j+1)+' 张':'卖 3'):'触发 '+before[j]
      })
      label.textContent=pair?['两单等待','同时触发','先成 100','再成 99','两单结束'][i]:
        ['等 95','已触发','卖出 2','余 1 撤'][i]
      note(pair?['先到的单在上方','两张触发，先后按接纳顺序','先入场的单拿到更高买价','第二张只能取下一档','均不再留在簿上'][i]:
       ['最低愿卖 92，先等条件','触发价 95 不保证成交在这里','第一档只肯买 2 枚','下一档 91 低于 92，不能卖'][i])
    }
  })
  add('E3.3 E4.3',({view,id})=>{
    const expiry=id==='E3.3'
    const label=title(view,'同一张卖单　·　截止 1000')
    const row=html('div','clock-pair')
    const cards=(expiry?['副本甲','副本乙']:['错误重放','正确重放']).map(n=>{
      const el=html('div','')
      const face=html('div','clock-face')
      face.append(html('i',''))
      el.append(face,html('b','',n),html('span',''))
      row.append(el)
      return el
    })
    view.append(row)
    const note=message(view)
    return i=>{
      const states=expiry?[['未到期','未到期'],['本地 1002','本地 998'],['使用 1000','使用 1000'],['已过期','已过期']]:
        [['等待','等待'],['本机 2000','受理 999'],['被删掉','仍在队中'],['未成交','成交 1']]
      cards.forEach((el,j)=>{
        const late=i===0?false:expiry?(i===1?j===0:true):j===0
        el.classList.toggle('clock-late',late)
        el.querySelector('i').style.transform='rotate('+(i===0?-50:late?(expiry&&i>=2?0:50):-25)+'deg)'
        el.lastChild.textContent=states[i][j]
      })
      label.textContent=expiry?['记录 900','没有新输入','命令 1000','结果相同'][i]:i?'结果分叉':'状态相同'
      note(expiry?['两边记下截止值','本机读数各异，卖单仍在两边','用同一个业务时间判断','到期先清理，再撮合'][i]:
        ['竖直刻线表示截止点','左边读墙钟，右边读日志','一条命令得到两张不同的簿','错误重放失去本来应有的一笔成交'][i])
    }
  })
  add('S2.4 R1.14',({view,id})=>{
    const atomic=id==='S2.4'
    const label=title(view,atomic?'同一账本动作':'快照文件　·　可恢复依据')
    const line=html('div','atomic-set')
    const nodes=(atomic?['占用 H41','订单 41','发件箱']:['正式文件','临时文件']).map(name=>{
      const card=html('div','')
      card.append(html('b','',name),html('span',''))
      line.append(card)
      return card
    })
    view.append(line)
    const note=message(view)
    return i=>{
      const states=atomic?[['无','无','无'],['待写','待写','待写'],['306','待提交','待办'],['306','可找到','可领取']]:
        [['完整 A','无'],['完整 A','半份 B'],['完整 A','残留 B'],['完整 B','已改名']]
      nodes.forEach((n,j)=>{
        n.lastChild.textContent=states[i][j]
        n.classList.toggle('persisted',atomic?i>=2:j===0)
        n.classList.toggle('provisional',atomic?i===1:j===1&&i>0&&i<3)
      })
      line.classList.toggle('together',atomic&&i>=2)
      label.textContent=atomic?['0 项生效','尚未提交','3 项生效','3 项仍在'][i]:'使用 '+(i===3?'B':'A')
      note(atomic?['此时掉电，没有承诺','草稿对外不可见','三项一起提交，才能回复受理','只凭持久记录就能继续'][i]:
        ['先前已提交的快照 A 能打开','写 B 时仍能找到整个 A','中途失败，从 A 恢复','独立成功路径，完成后才替换'][i])
    }
  })


  add('P5.6 R3.19',({view,id})=>{
    const worker=id==='R3.19'
    const label=title(view,'期号是进度的一部分')
    const row=html('div','log-progress epoch-strip')
    const stages=worker?['开 1','户 7','户 8','收尾','开 2']:['开 1','块 3','至尾','收尾','开 2']
    const blocks=stages.map(s=>html('b','',s))
    row.append(...blocks)
    view.append(row)
    const note=message(view)
    return i=>{
      const progress=(worker?[0,1,2,2,4,5]:[1,2,2,3,5])[i]
      const conflict=i===(worker?3:2)
      label.textContent=conflict?'拒绝跨期':progress>=4?'第一期已结束':progress?'第一期进行中':'尚未开始'
      blocks.forEach((el,j)=>{
        el.classList.toggle('applied',j<progress)
        el.classList.toggle('needed',conflict&&j===4)
        el.classList.toggle('await-block',conflict&&j===2)
      })
      note((worker?['双方各有 10','累计索引改到 2','7 号先付 2，8 号还没收到','重启直接尝试第 2 期，未通过','测试显式续做，8 号收到 2','第二期双方各结 0.01']:
        ['全局索引先推进','已到块 3，不能从头多收一次','第 2 期不能覆盖未完成的工作','从块 4 延续原来的累计值','确认收尾以后再开始第 2 期'])[i])
    }
  })
  add('P5.7 R3.18',({view,id,nums})=>{
    const funding=id==='P5.7'
    const label=title(view,funding?'资金费账户　·　USDT':'累计索引　·　每枚金额')
    const rail=funding?track(view,-.2,.2,[[-.2,'−0.2'],[0,'0'],[.2,'0.2']]):track(view,-5,1,[[-5,'−5'],[-3,'−3'],[0,'0'],[1,'1']])
    const zero=rail('reference-dash'),actual=rail('point top-dot'),trial=rail('point lower-dot')
    zero(0)
    const note=message(view)
    return i=>{
      const n=funding?nums[i][1]:i<3?1:0
      actual(n,n<0?'outside':'')
      trial(!funding&&i>=2?-5:NaN)
      label.textContent=funding?(n<0?'缺口 '+(-n):'余额 '+n):'实际 '+n
      note((funding?
        ['收付之前，暂存余额为零','最多实收 0.12','支付 0.30 后变为负数','保险另出 0.18，缺口补平']:
        ['绿点是可写入的实际累计值','理论变化 −6，旧值仍是 1','蓝点是假设直接相加的 −5','累计值被零下界挡住','实际只变动 −1，多头收 1'])[i])
    }
  })
  add('P6.8 R3.24',({view,id})=>{
    const code=id==='R3.24'
    const label=title(view,'同一目标中的两张减仓单')
    const row=html('div','auction-pair')
    const a=html('div','part0'),b=html('div','part1')
    a.append(html('b','','多头卖 10'),html('span',''))
    b.append(html('b','','空头买 10'),html('span',''))
    row.append(a,b)
    view.append(row)
    const note=message(view)
    return i=>{
      const k=code?Math.max(0,i-1):i
      a.lastChild.textContent=['待提议','等对手','IOC','已平仓'][k]
      b.lastChild.textContent=['待筛选','GTC 99','已挂 99','已平仓'][k]
      b.classList.toggle('is-ready',k>=1)
      a.classList.toggle('is-ready',k>=2)
      row.classList.toggle('paired-off',k===3)
      label.textContent=['尚未配对','先备买单','卖单进入','按 99 成交'][k]
      note(['盈利仓仍有自己的持仓权利','此例假定对手先排进买盘','保护底价不挡住更好的 99','卖方 −10，买方 +10，价差相抵'][k])
    }
  })
  add('P6.10 R3.26',({view,id})=>{
    const code=id==='R3.26'
    const label=title(view,'本次实际成交亏损　·　USDT')
    const row=html('div','loss-stack')
    const users=html('b','part0','20'),pool=html('b','part1','90'),unknown=html('b','part3')
    row.append(users,pool,unknown)
    view.append(row)
    const note=message(view)
    return i=>{
      const k=code?i:[0,1,3,4][i]
      users.style.width=(k>=3?100*20/110:0)+'%'
      pool.style.width=(k===4?100*90/110:0)+'%'
      unknown.style.width=(k===2?100:k===3?100*90/110:0)+'%'
      unknown.textContent=k===2?'110':'90'
      label.textContent=['还未成交','抵押剩 20','待分配 110','还差 90','已分清 110'][k]
      note(['只记处置依据，尚无成交损益','资金费付 20，不能再作为抵押','实际亏损 10 × (100 − 89)','本仓释放 20，用户承担 20','用户 20 加保险 90，共 110'][k])
    }
  })
  add('P6.12',({view})=>{
    const label=title(view,'两次计时　·　秒')
    const bars=compareFunds(view,['尝试后','见单后'],65)
    const note=message(view)
    return i=>{
      const now=[0,5,60,65][i]
      bars([[now],[0,Math.max(0,now-5)]])
      label.textContent='时刻 '+now
      note(['决定先提交，对手单还没被观察到','此刻才开始计算对手单等待时长','60 − 5 = 55，未满观察期','65 − 5 = 60，可请求撤掉残单'][i])
    }
  })
  add('P6.13 R3.10 R3.13',({view,id,nums})=>{
    const account=id==='R3.10',fund=id==='P6.13'
    const max=account?1008:fund?90:121.2
    const label=title(view,account?'钱包各项　·　USDT':fund?'抵押、保险与已付资金费':'预留、抵押和已付费用')
    const tray=html('div','partition')
    const parts=many(3,j=>html('i','part'+j))
    tray.append(...parts)
    view.append(tray)
    const note=message(view)
    return i=>{
      const total=+nums[i].reduce((a,b)=>a+b,0).toFixed(6)
      label.textContent='合计 '+total
      parts.forEach((el,k)=>{el.style.width=(nums[i][k]/max*100)+'%'})
      note((account?['初始总额 1000','换用途，合计不动','旧仓资金费付 2','平仓价差赚 10，记账额增加','开空 1，新抵押 11','成交后余款回到可用']:
       fund?['这里只跟踪三项，差额另查对手','40 里有 20 用于支付资金费','用户 8 与保险 36 一起补 44','撤余没有第二次扣款','释放 12，实际亏 6，另 6 回池']:
        ['101 包含预计费 1','0.4 的费用从预留转出','新余量 8，按 1.01 倍留 80.8','增加 20.2，来自原来的可用','只确认条款，不再多扣 20.2'])[i])
    }
  })


  // Rejected requests stop at a specific check. A later check earns no pass just by being skipped.
  const gates={
    'E1.5':[
      ['数量','组合','交叉'],
      ['×··','0 枚','数量没有通过，不进撮合'],
      ['✓×·','市价只挂','市价寻找对手，只挂却不允许主动成交'],
      ['✓✓?','买 98','先通过票据规则，再看卖盘'],
      ['✓✓✓','买 98','98 低于 99，登记一张新买单']],
    'S2.1':[
      ['表单','入口','账本'],
      ['×··','2.13 X','不满足 0.1 的步长'],
      ['✓×·','200 USDT','本路径要求按 X 填数量'],
      ['✓✓?','2 X','入口估算 204，仍需账本决定'],
      ['✓✓×','2 X','只有 200，不能创建待办']],
    'P4.5':[
      ['行情可信','时间有效','限价在带内'],
      ['×··','标记 108','先检查标记相对指数的偏差'],
      ['✓×·','标记 100','过期的参考不能放行新增敞口'],
      ['✓✓×','限价 106','相对 100 高出 600 基点'],
      ['✓✓✓','限价 105','正好触到带宽边界'],
      ['———','只减仓','绕过本项，接着检查方向和数量']],
    'P2.7':[
      ['读意图','仍可执行','对外动作'],
      ['✓✓✓','提交 41','按权威归属发单，使用用户 7'],
      ['✓×·','提交 42','全成是终态，不重发'],
      ['✓×·','修改 43','撤销已经在途，挡住改单'],
      ['✓✓✓','收到 17','按 41 查归属，绑定目标与单元']],
    'R1.1':[
      ['解析请求','核对品种','有序应用'],
      ['×··','格式错误','入口不能构造合法请求'],
      ['✓×·','品种不符','在提交到复制组之前返回'],
      ['✓✓✓','正确目标','提交后仍须观察真实执行结果'],
      ['——×','重放错单','入口已不在场，应用时仍拒绝错误品种']]
  }
  add(Object.keys(gates).join(' '),({view,id,frames})=>{
    const [names,...rows]=gates[id]
    if(rows.length!==frames.length)throw Error(id)
    const label=title(view,'按顺序检查')
    const gatesRow=html('div','gate-row')
    const checks=names.map(name=>{
      const box=html('div','')
      box.append(html('b','',name),html('span',''))
      gatesRow.append(box)
      return box
    })
    view.append(gatesRow)
    const note=message(view)
    return i=>{
      const [marks,input,why]=rows[i]
      label.textContent=input
      checks.forEach((box,j)=>{
        box.style.transitionDelay=j*75+'ms'
        box.className=marks[j]==='✓'?'through':marks[j]==='×'?'blocked':''
        box.lastChild.textContent={'✓':'通过','×':'拦住','·':'未检查','?':'待查','—':'跳过'}[marks[j]]
      })
      note(why)
    }
  })

  add('E2.5',({view})=>{
    const label=title(view,'按币种找乘数')
    const grid=html('div','fee-paths')
    const rows=['买家 0.1%','卖家 0.05%'].map((name,i)=>{
      const line=html('div','')
      const marker=html('i','')
      line.append(html('strong','',name),html('span','','2 X'),html('span','','200 USDT'),marker)
      grid.append(line)
      return {line,marker}
    })
    view.append(grid)
    const note=message(view)
    return i=>{
      label.textContent=['按各自收入','都用 USDT','都用 X'][i]
      rows.forEach(({line,marker},j)=>{
        const currency=i===1||i===0&&j===1?1:0
        marker.style.transform='translateX('+(currency*100)+'%)'
        for(let k=0;k<2;k++)line.children[k+1].classList.toggle('fee-on',k===currency)
      })
      note(['买家收到币，卖家收到款','买家也要另外准备 USDT','卖家也要另外准备 X'][i])
    }
  })
  add('E2.6',({view})=>{
    const label=title(view,'金额栏　·　每格一位')
    const cells=html('div','digit-place')
    const digits=many(4,()=>html('div',''))
    cells.append(...digits)
    view.append(cells)
    const note=message(view)
    return i=>{
      const value=i===0?' 600':'1200'
      label.textContent=['三格装得下','多出一位','纸上验算','改用四格'][i]
      digits.forEach((el,k)=>{
        el.textContent=value[k]
        el.className=k?'':i===0?'no-digit':i===1?'no-room':i===2?'trial':''
      })
      note(['300 × 2 = 600','格子不够，拒绝把占位零当成金额','验算能解释问题，还没改变账本','可表示且校验通过，才允许重试'][i])
    }
  })

  // Prices and timestamps have different roles. A stale observation must never move the read cursor back.
  add('S5.2',({view,frames})=>{
    const label=title(view,'同一故障的时长')
    const rail=track(view,0,5800,[[0,'0'],[2500,'2.5 s'],[5000,'5 s']])
    const time=rail('point'),edge=rail('reference-dash')
    edge(5000)
    const note=message(view)
    return i=>{
      const ms=parseInt(frames[i][1],10)
      time(ms,ms>=5000?'outside':'')
      label.textContent=ms<5000?'还差 '+(5000-ms)+' ms':'触及保护门槛'
      note(['同一页马上等绑定','第一种结局，40 毫秒内恢复','另一种结局，再过 10 毫秒到线','限制新增，消费继续尝试','可以追账，保护仍在'][i])
    }
  })
  add('S5.3',({view})=>{
    const label=title(view,'按日志顺序补缺口')
    const el=html('div','recovery-window')
    el.append(html('b','','归档补录'),html('b','','在线保留'))
    const pin=html('i','')
    pin.append(html('span',''))
    el.append(pin)
    view.append(el)
    const note=message(view)
    return i=>{
      label.textContent='在线起点 95·0'
      pin.style.left=[6,6,41,62,89][i]+'%'
      pin.firstChild.textContent=['80·2','80·2','90·1','95·0','100·3'][i]
      note(['在线已无法从书签续读','只验证，书签停在原地','补录成功才往前移动','在重叠点核对两个来源','已追上本例进度，开放仍需授权'][i])
    }
  })
  add('S5.6',({view})=>{
    const label=title(view,'账本版本')
    const rail=track(view,71,74,[[71,'71'],[72,'72'],[73,'73'],[74,'74']])
    const current=rail('point top-dot'),known=rail('point lower-dot')
    const note=message(view)
    return i=>{
      current([72,71,73,74][i],i===1?'outside':'')
      known([72,72,73,74][i])
      label.textContent='页面可用 '+(i===3?200:194)
      note(['下方蓝点是本机已接受的版本','拒绝回退，500 没有成为新余额','版本追上，金额不会凭空增加','全成后再核对余额快照'][i])
    }
  })


  // Two witnesses, one contract. Equal numbers may still carry different units or meanings.
  const witness={
    'P2.5':[
      ['账本留存','准备发送','比较两张票据'],
      ['限价 102','限价 102','✓','价格、基础数量与方向均相符'],
      ['限价 102','限价 105','×','多出的风险没有对应的预留'],
      ['参考 103.11','市价填 0','✓','两个价格字段的职责不同'],
      ['承诺 10 枚','仅展示 1','×','生命周期不在本路径内']],
    'R3.4':[
      ['意图形态','引擎形态','合约与方向已核对'],
      ['限价 102','限价 102','✓','量价一致，继续后续校验'],
      ['限价 102','限价 105','×','不能拿 102 的预算执行 105'],
      ['市价预算 103','市价填 0','✓','预算是抵押依据'],
      ['市价预算 103','市价填 103','×','引擎市价字段必须是 0'],
      ['普通限价 102','挂钩 102','×','价格相同，未来行为不同']],
    'P4.8':[
      ['决定依据','当前仓位','先查版本，再查可减量'],
      ['42 · 卖 2','42 · 多 3','?','观察只产生候选'],
      ['42 · 卖 2','43 · 多 1','?','旧依据仍在路上'],
      ['42 · 卖 2','43 · 多 1','×','拒绝旧版本'],
      ['43 · 卖 2','43 · 多 1','×','新版本仍不能超减'],
      ['42 · 卖 2','42 · 多 3','✓','改走未变仓路径，产生一笔待办']],
    'S2.6':[
      ['不变的原单','目前的条款','同一个委托键 K'],
      ['3 × 102','3 × 102','✓','保存单号 41 与初始内容'],
      ['3 × 102','1 × 101','→','正式改单只改变右侧'],
      ['3 × 102','1 × 101','✓','重送 3 × 102，对左侧，返回 41'],
      ['3 × 102','1 × 101','×','重送 4 × 102，左侧没有这样的承诺']],
    'D1.3':[
      ['不可变请求','当前订单','保留初始承诺'],
      ['4 × 51','在途 4','→','使用原键创建一张意图'],
      ['4 × 51','成 3 · 余 1','→','确认三枚成交'],
      ['4 × 51','待撤 1','→','发出请求，仍有一枚可能成交'],
      ['4 × 51','成 3 · 撤 1','✓','相同内容可重查，不重用旧键买 6 枚']],
    'P2.3':[
      ['已有记录','再次处理','检查原来的扣款'],
      ['已扣 200','仍认 200','✓','重复确认，新增扣款为零'],
      ['原来不足','后来补足','×','余额变了，旧拒绝不会自动翻转'],
      ['引用已见','扣款未知','?','先找扣款凭据，不能先记入账'],
      ['原定 200','要求 300','×','同一个划转号的金额已不同']],
    'R3.17':[
      ['决定所见','账本现状','触发检查'],
      ['未观察','版本 42','?','只登记条件，子单 0 张'],
      ['版本 42','版本 42','?','读到标记 94，尚在传递'],
      ['版本 42','版本 43','?','另一份订单先减仓'],
      ['版本 42','版本 43','×','旧决定不能改变新仓位'],
      ['版本 43','版本 43','✓','重新检查通过，子单 1 张'],
      ['相同决定','已有子单','✓','仍只有原来那一张']],
    'D1.1':[
      ['现货','永续','同一组 Y 订单'],
      ['冻结 204','预留 40.8','∥','两个账户最初各有 500'],
      ['收到 3 Y','多仓 3 Y','∥','同样成交 147，经济含义不同'],
      ['退回 57','退回 11.4','∥','只撤还没成交的那一枚'],
      ['可用 353','可用 470.6','∥','现货查资产，永续还查仓位抵押 29.4']],
    'D1.8':[
      ['一侧证据','另一侧证据','独立地找差异'],
      ['借记合计','贷记合计','?','每个币种分别加总'],
      ['账户冻结','有效明细','×','本例有 6 找不到对应的活动责任'],
      ['买家入账','卖家缺凭据','×','按同一成交逐边寻找回执'],
      ['托管 170','负债 200','×','还差 30，先核对在途和截点']],
    'D1.10':[
      ['需要交付','反向核对','进入答辩'],
      ['成交小票','买卖总量','?','每张小票都要能指回两张委托'],
      ['分币明细','活动冻结','?','撤单前与撤单后分开回答'],
      ['风险变化','实际平仓','?','按费前、费后和成交后三个时点核对'],
      ['恢复步骤','重复投递','?','最后再走一遍，资金应不再改变']]
  }
  add(Object.keys(witness).join(' '),({view,frames,id})=>{
    const [[a,b,name],...rows]=witness[id]
    if(frames.length!==rows.length)throw Error(id)
    const label=title(view,name)
    const grid=html('div','witness')
    const cells=[a,b].map(key=>{
      const el=html('div','')
      el.append(html('span','',key),html('strong',''))
      return el
    })
    const mark=html('i','')
    grid.append(cells[0],mark,cells[1])
    view.append(grid)
    const note=message(view)
    return i=>{
      const [left,right,flag,why]=rows[i]
      label.textContent={'✓':'核对通过','×':'核对失败','?':'待核实','∥':'独立核算','→':'进度改变'}[flag]
      mark.textContent=flag
      grid.classList.toggle('conflict',flag==='×')
      cells.forEach((el,j)=>{
        el.lastChild.textContent=j?right:left
        el.classList.toggle('revised',i>0&&rows[i][j]!==rows[i-1][j])
      })
      note(why)
    }
  })

  add('S5.4 R2.13',({view,id})=>{
    const spot=id==='S5.4'
    const label=title(view,'按序号对齐')
    const rows=html('div','ticket-grid')
    const pairs=['引擎','账本'].map((key,j)=>{
      const row=html('div','')
      row.append(html('strong','',key))
      const cells=many(5,k=>html('span','',(j?3:4)===k?'—':k+10))
      row.append(...cells)
      rows.append(row)
      return cells
    })
    view.append(rows)
    const note=message(view)
    return i=>{
      const selected=spot?[[],[3,4],[1],[2],[]][i]:[i]
      label.textContent=spot?['每侧 4 张','两张落单','比较余量','比较归属','另查冻结'][i]:'比较序号 '+(10+i)
      pairs.forEach(row=>row.forEach((cell,j)=>{
        cell.classList.toggle('out-of-sync',selected.includes(j)&&j>0)
        cell.classList.toggle('sync',selected.includes(j)&&j===0)
      }))
      note((spot?['一样多，仍要逐项核对','13 和 14 不能直接当作同一张','同一单还差 1 枚','用户 7 与用户 8 并非同一个人','占用应有 204，实际只找到 102']:['同一份剩余责任','一边还剩 3，另一边只有 2','检查用户 7 和用户 8','账本查不到 13','引擎查不到 14'])[i])
    }
  })
  add('S1.2',({view,nums,frames})=>{
    const label=title(view,'用过的凭证集合')
    const tray=html('div','gate-row')
    const refs=['入 8001','出 9001','入 8002'].map(text=>{
      const el=html('div','')
      el.append(html('b','',text),html('span',''))
      tray.append(el)
      return el
    })
    view.append(tray)
    const note=message(view)
    return i=>{
      label.textContent='可用 '+nums[i][1]
      refs.forEach((el,j)=>{
        const exists=i>=[0,2,3][j]
        el.className=!exists?'':j===1?'blocked':'through'
        el.lastChild.textContent=exists?j===1?'不足也占号':'已入账':'未出现'
        el.style.boxShadow=el.firstChild.textContent===frames[i][1]?'0 3px 0 var(--forest)':'none'
      })
      note(['新增 500','又来一次，余额不变','600 高于可用，未出金','另一个新凭证使可用增加 200','出 9001 早已使用，不能据此推断出金成功'][i])
    }
  })

  add('S4.6',({view,nums})=>{
    const label=title(view,'同一张 500 USDT 资金表')
    const draw=compareFunds(view,['买家','卖家'],500)
    const note=message(view)
    return i=>{
      const [free,received,held]=nums[i]
      const blocked=500-free-received
      label.textContent='冻结 '+blocked
      draw([[free,blocked],[0,0,received]])
      note('买方有 '+(3-held)+' X，卖家还有 '+held+' X 冻结')
    }
  })


  // The tape below follows the action the consumer is allowed to take.
  const branchRows={
    'S3.2':['引擎事实','下一笔经济动作',[
      ['余量 3','留住占用','正常挂单仍可能成交'],
      ['已拒绝','释放占用','先识别同序号的拒绝事件'],
      ['无成交','释放占用','与引擎号绑定后关单'],
      ['已成 2','扣款再退款','只退没用上的那一部分']]],
    'S3.3':['已有证据','可做的事',[
      ['没领过','首次发送','等待很久本身不能证明曾经投递'],
      ['读超时','稍后再查','没有拿到新的查证结果'],
      ['找到 17','恢复绑定','先核对原单和引擎号的对应关系'],
      ['旧键查无','隔离待核','无法排除已经执行，冻结继续保留']]],
    'R0.2':['成交列表','补看的结果',[
      ['空','已挂 3','未拒绝且仍有余量'],
      ['空','已撤 3','找取消记录核对'],
      ['空','拒绝','全成条件不满足'],
      ['有成交','已全成','没有挂量，也没有撤余']]],
    'R2.1':['手中凭据','入口能答什么',[
      ['只有草稿','还在校验','暂时没有可供查询的产品订单号'],
      ['受理 42','按 42 查询','无需等待引擎序号'],
      ['读失败','仍查 42','登记成功后读取失败，不能另下新单'],
      ['引擎号 7','仍查 42','看到序号 7 不表示钱已经交割']]],
    'R2.6':['投递证据','占用 100',[
      ['领过一次','保留','外部操作是否生效仍未知'],
      ['落后十万','保留','按账本进度跨度查证'],
      ['读取报错','保留','本次查询没有给出答案'],
      ['旧键查无','申请隔离','查不到旧回执，但不能排除曾经执行'],
      ['隔离成功','仍保留','隔离不等于撤单，等独立证据']]]
  }
  add(Object.keys(branchRows).join(' '),({view,id,frames})=>{
    const [from,to,steps]=branchRows[id]
    if(steps.length!==frames.length)throw Error(id)
    const label=title(view,from+' → '+to)
    const lanes=html('div','branch-board')
    const source=html('b','')
    const line=html('i','')
    lanes.append(source,line)
    const targets=Array.from(new Set(steps.map(s=>s[1])))
    const options=targets.map(name=>html('span','',name))
    lanes.append(...options)
    view.append(lanes)
    const note=message(view)
    return i=>{
      const [origin,pick,why]=steps[i]
      label.textContent=pick
      source.textContent=origin
      const idx=targets.indexOf(pick)
      line.style.top=(idx+.5)*100/targets.length+'%'
      source.style.top=(idx+.5)*100/targets.length+'%'
      options.forEach((el,k)=>el.classList.toggle('picked',idx===k))
      note(why)
    }
  })
  add('P4.6 R3.16',({view,id})=>{
    const live=id==='P4.6'
    const label=title(view,'实时报价与已存标记')
    const rail=track(view,75,105,[[80,'80'],[90,'90'],[100,'100']])
    const observed=rail('point top-dot'),saved=rail('point lower-dot'),price=rail('reference-dash')
    price(live?90:100)
    const note=message(view)
    return i=>{
      const x=(live?[90,100,100,100,100]:[100,80,80,80,80])[i]
      const y=(live?[90,90,100,100,100]:[100,100,100,80,80])[i]
      label.textContent=x===y?'对齐':'尚未同步'
      observed(x)
      saved(y)
      note((live?['上方是实时观察，下方是已存标记','虚线挂价 90 尚未被清理','存下 100，普通单触发待撤','撤销确认后挂单才退出','换成只减仓，不在本次清理范围']:['虚线是挂价 100，蓝点是已存标记','上方实时观察已降到 80','拒绝旧版，蓝点没动','新标记生效，偏离 25%，普通单待撤','等待引擎结果，只减卖单仍保留'])[i])
    }
  })

  add('P7.1 R3.28',({view,id})=>{
    const bind=id==='P7.1'
    const label=title(view,'同一合约目标')
    const map=html('div','two-cells')
    const entries=['甲','乙'].map((name,i)=>{
      const row=html('div','')
      row.append(html('b','',i?'52':'90'),html('i','','→'),html('span','',name+' 单元'),html('strong',''))
      map.append(row)
      return row
    })
    view.append(map)
    const note=message(view)
    return i=>{
      label.textContent=(bind?['登记 52','登记 90','核对 90','重建两方']:['建立映射','买入 1','发两份','本地查单','相加为 0'])[i]
      entries.forEach((row,j)=>{
        const active=!bind||i===3||i===0&&j===1||(i===1||i===2)&&j===0
        row.classList.toggle('inactive',!active)
        row.lastChild.textContent=bind?(j?'流水 16':i?'流水 8':'未到'):[
          ['买家','卖家'],['主动','被动'],['方向买','方向买'],['本方买','本方卖'],['+1','−1']
        ][i][j]
      })
      note((bind?['52 属于乙，记录在它的流水 16','90 属于甲，8 仅在甲内有意义','重复核对，映射条数仍是 2','重启后按流水重建两条路']:['先按双方序号确定归属','事件方向来自主动方','两条消息都保留主动方买入','只有被动方需要翻转方向','计入两侧后，净仓变化相互抵消'])[i])
    }
  })
  add('P7.5',({view,nums})=>{
    const label=title(view,'三项各占自己上限的比例')
    const bars=['请求','权重','每秒'].map(name=>{
      const row=html('div','compare-funds')
      const rail=html('span','')
      rail.append(html('i','part0'))
      row.append(html('b','',name),rail,html('strong',''))
      view.append(row)
      return row
    })
    const note=message(view)
    return i=>{
      label.textContent=i===3?'退回名额':'各自计数'
      bars.forEach((row,j)=>{
        const n=nums[i][j],max=[4,80,100][j]
        row.lastChild.textContent=n+' / '+max
        const bar=row.children[1].firstChild
        bar.style.width=100*n/max+'%'
        bar.style.backgroundColor=i===3&&j===2?'var(--rust)':'var(--sea)'
      })
      note(['每一行各有上限','先多占一个并发名额','在途增加 65，尚未计入速率','50 + 65 超出 100，前两项一起退','改查 64 行，只消耗权重 2'][i])
    }
  })
  add('R0.3',({view})=>{
    const label=title(view,'一格代表 1 枚')
    const tray=html('div','unit-tray mini-units')
    const coins=many(10,i=>html('i','',i<2?'甲':i<5?'乙':i<9?'丙':'？'))
    tray.append(...coins)
    view.append(tray)
    const note=message(view)
    return i=>{
      const n=[0,2,5,9,9][i]
      label.textContent='已成 '+n+' / 10'
      coins.forEach((coin,k)=>{
        coin.className=k<n?'part0':k===9&&i===4?'removed':'concealed'
        coin.style.transitionDelay=(k%4)*60+'ms'
      })
      note(['买方需要 10 枚，卖单合计 9 枚','甲在 100 交付 2 枚','乙在 101 交付 3 枚','丙在 102 交付 4 枚','最后 1 枚撤销，不进入买侧队列'][i])
    }
  })
  add('R3.14',({view,nums})=>{
    const label=title(view,'历史授权与已成交')
    const tray=html('div','unit-tray')
    const coins=many(3,()=>html('i',''))
    tray.append(...coins)
    view.append(tray)
    const note=message(view)
    return i=>{
      const [auth,n]=nums[i]
      coins.forEach((coin,k)=>{
        coin.textContent=k<n?'已成':k>=auth?'未生效':i?'曾授权':'可成交'
        coin.className=k<n?'part0':k>=auth?'concealed':'part1'
      })
      label.textContent='历史总量 '+auth
      note(['两枚活动，改量请求仍在路上','先见撤单，预留已释放','补回授权到 3，活单没有复活','确认两枚，仍显示已取消','最后一枚也成了，改正终态'][i])
    }
  })


  add('R1.4 R1.13 R1.12',({view,id,frames})=>{
    const [name,keys,rows,help]=({
      'R1.4':['三项分别查错',['名义','买家费','卖家费'],
        [['???','待乘','看数量','看名义'],['×✓×','溢出','可算','缺名义'],['×✓×','占位 0','有效','占位 0'],['×✓×','None','有值','None']],
        ['买卖两侧的计算依据不同','名义失败，依赖它的卖家费也失败','看错误集合，不能只看数字','只有基础币费用仍有精确结果']],
      'R1.13':['从字节到可读位置',['日志分段','内存索引','写入回调'],
        [['???','留回退点','原状态','等待'],['✓??','逐块追加','未发布','等待'],['✓??','按策略','待登记','等待'],['✓✓✓','调用结束','可读','已收到']],
        ['保存旧长度以备失败回退','分段边界不能丢掉起始位置','按本机配置处理同步要求','回调成功的含义还取决于策略']],
      'R1.12':['提交键与事件留存',['提交键 K','执行序号','原始事件'],
        [['✓✓✓','有记录','0','完整'],['✓✓×','有记录','0','已出窗'],['✓✓×','重试命中','0','截断'],['???','可能淘汰','待查证','已出窗']],
        ['同键可找回原先的输出','提交键与事件的保留时间可不同','不会重新执行，历史内容却不完整','身份也可能遗失，需核对其他资料']]
    })[id]
    if(rows.length!==frames.length)throw Error(id)
    const label=title(view,name)
    const grid=html('div','gate-row')
    const boxes=keys.map(name=>{
      const el=html('div','')
      el.append(html('b','',name),html('span',''))
      grid.append(el)
      return el
    })
    view.append(grid)
    const note=message(view)
    return i=>{
      const [state,...text]=rows[i]
      label.textContent=state.includes('×')?'信息缺失':state.includes('?')?'仍需确认':'已记录'
      boxes.forEach((el,j)=>{
        el.className=state[j]==='✓'?'through':state[j]==='×'?'blocked':''
        el.lastChild.textContent=text[j]
      })
      note(help[i])
    }
  })
  add('R2.4',({view})=>{
    const label=title(view,'订单 100　·　毫秒')
    const rail=track(view,960,2160,[[1000,'1000'],[1500,'1500'],[2100,'2100']])
    const point=rail('point'),end=rail('reference-dash')
    const note=message(view)
    return i=>{
      label.textContent=['11 持有','12 被挡','11 续领','12 接手','已释放'][i]
      point([1000,1100,1100,1600,NaN][i])
      end([1500,1500,1600,2100,NaN][i])
      note(['虚线为截止，领取前 0 次，存下 1 次','再次抢领失败，没有增加计数','延长到 1600，领取计数从 1 变为 2','到期可接手，按同一 500 毫秒租期演示','绑定后只释放本单的租约'][i])
    }
  })
  // More diagrams
  globalThis.LessonScenes={mount,groups}
})()
