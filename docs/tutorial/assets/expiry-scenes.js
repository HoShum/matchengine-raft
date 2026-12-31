// Product-specific diagrams use the same typed frames as the printed step tables.
;(() => {
  'use strict'
  const groups=globalThis.LessonScenes.groups
  const add=(ids,make)=>ids.split(' ').forEach(id=>{
    if(groups.has(id))throw Error('重复的到期动画 '+id)
    groups.set(id,make)
  })
  const el=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
  const list=(n,f)=>Array.from({length:n},(_,j)=>f(j))
  const fmt=(v,d=4)=>String(+v.toFixed(d)).replace('-','−')
  const sign=n=>n>0?'+'+fmt(n,8):fmt(n,8)
  const meta=(view,name)=>{
    const title=el('div','viz-title'),body=el('div','x-board'),note=el('div','diagram-note')
    const key=el('strong','')
    title.append(el('span','',name),key)
    view.append(title,body,note)
    return {body,note,title,key,show:(state,detail)=>{key.textContent=state;note.textContent=detail}}
  }
  const sc=(tag,attrs={},text='')=>{
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v))
    n.textContent=text
    return n
  }
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
  const curve=(view,{name,min,max,low,high,axis,series,pivot,base=0,ticks=[],slope=false})=>{
    const {body,show}=meta(view,name)
    const svg=sc('svg',{viewBox:'0 0 360 158',class:'x-curve'})
    const x=u=>51+295*(u-min)/(max-min),y=v=>13+115*(high-v)/(high-low)
    const guide=(x1,y1,x2,y2,cls='x-line')=>svg.append(sc('line',{x1,y1,x2,y2,class:cls}))
    const text=(x,y,label,anchor='end',cls='')=>svg.append(sc('text',{x,y,'text-anchor':anchor,class:cls},label))
    for(const v of [low,high]){
      guide(x(min),y(v),x(max),y(v))
      text(44,y(v)+4,fmt(v,5))
    }
    if(base>low&&base<high){
      guide(x(min),y(base),x(max),y(base),'x-zero')
      if(Math.min(y(base)-13,128-y(base))>14)text(44,y(base)+4,fmt(base))
    }
    if(pivot!==undefined)guide(x(pivot),11,x(pivot),132,'x-pivot')
    for(const q of [min,...ticks,max])text(x(q),148,fmt(q),'middle',q===pivot?'x-focus':'')
    const band=sc('rect',{class:'x-shade',x:x(min),y:13,width:0,height:115,rx:2})
    svg.append(band)
    const lines=series.map((_,i)=>{
      const line=sc('polyline',{class:'x-series x-series'+i})
      svg.append(line);return line
    })
    const tangent=sc('path',{class:'x-slope'}),cursor=sc('line',{y1:10,y2:131,class:'x-zero'})
    if(slope)svg.append(tangent)
    svg.append(cursor)
    const dots=series.map((_,i)=>{
      const dot=sc('circle',{class:'x-pt x-pt'+i,r:6})
      svg.append(dot);return dot
    })
    body.append(svg)
    let anim,prev
    const data=(p,F=series)=>({p,ys:F.map(f=>list(121,i=>f(min+i*(max-min)/120)))})
    const paint=d=>{
      const pos=x(d.p)
      cursor.setAttribute('x1',pos);cursor.setAttribute('x2',pos)
      band.setAttribute('x',Math.min(x(pivot??min),pos))
      band.setAttribute('width',Math.abs(pos-x(pivot??min)))
      const part=clamp(120*(d.p-min)/(max-min),0,120)
      const a=Math.min(119,Math.floor(part))
      for(const [i,ys] of d.ys.entries()){
        const py=u=>clamp(y(u),3,133)
        lines[i].setAttribute('points',ys.map((v,j)=>(51+j*295/120).toFixed(2)+','+py(v).toFixed(2)).join(' '))
        const v=ys[a]+(ys[a+1]-ys[a])*(part-a)
        dots[i].setAttribute('cx',pos);dots[i].setAttribute('cy',py(v))
        if(!i&&slope){
          const dy=(y(ys[a+1])-y(ys[a]))*120/295
          const extent=Math.min(65,Math.abs(56/(dy||.01)))
          const left=Math.min(pos-51,extent),right=Math.min(346-pos,extent)
          tangent.setAttribute('d','M'+(pos-left)+' '+clamp(py(v)-left*dy,3,133)+' L'+(pos+right)+' '+clamp(py(v)+right*dy,3,133))
        }
      }
      prev=d
    }
    return (value,caption,detail,fns)=>{
      const target=data(value,fns)
      show(axis+' '+fmt(value,6)+'　'+caption,detail)
      if(anim)cancelAnimationFrame(anim)
      if(!prev||matchMedia('(prefers-reduced-motion: reduce)').matches)return paint(target)
      const start=performance.now(),old=prev
      const tween=t=>{
        const f=1-(1-clamp((t-start)/740,0,1))**3
        if(f===1){paint(target);return}
        const mix=(a,b)=>a+(b-a)*f
        paint({p:mix(old.p,target.p),ys:old.ys.map((line,i)=>line.map((n,j)=>mix(n,target.ys[i][j])))})
        anim=requestAnimationFrame(tween)
      }
      anim=requestAnimationFrame(tween)
    }
  }
  // Each row keeps one account or quantity. The zero line stays fixed even when the sign reverses.
  const scale=(view,name,names,values,unit='')=>{
    const {body,show}=meta(view,name)
    const positive=Math.max(0,...values.flat()),debit=Math.max(0,...values.flat().map(x=>-x)),total=positive+debit||1
    const origin=100*debit/total
    const rows=names.map(label=>{
      const line=el('div','x-lane'),track=el('div','x-bar'),bar=el('i',''),amount=el('b','')
      track.style.setProperty('--origin',origin+'%')
      track.append(bar);line.append(el('span','',label),track,amount);body.append(line)
      return {bar,amount}
    })
    return (i,key,note)=>{
      rows.forEach(({bar,amount},j)=>{
        const v=values[i][j]
        amount.textContent=fmt(v,8)+unit
        bar.classList.toggle('debit',v<0)
        bar.style.left=origin+100*Math.min(v,0)/total+'%'
        bar.style.width=100*Math.abs(v)/total+'%'
      })
      show(key,note)
    }
  }
  function bars(ids,name,labels,values,notes,key) {
    add(ids,ctx=>{
      const draw=scale(ctx.view,name,labels||ctx.head.slice(1,4),values||ctx.nums)
      return i=>draw(i,key?key[i]:ctx.frames[i][0],notes[i])
    })
  }
  // A grid activates existing cells, preserving the identity of each contract or account.
  function grid(view,name,cols,rows,cells){
    const {body,show}=meta(view,name)
    const board=el('div','x-grid')
    board.style.setProperty('--cols',cols.length)
    board.append(el('span',''))
    for(const col of cols)board.append(el('span','',col))
    const tiles=[]
    for(const [i,row] of rows.entries()){
      board.append(el('span','',row))
      for(const [j] of cols.entries()){
        const tile=el('b','',cells?.[i]?.[j]??'—')
        tiles.push(tile);board.append(tile)
      }
    }
    body.append(board)
    return (active,key,note,labels,muted=[])=>{
      for(const [n,t] of tiles.entries()){
        if(labels)t.textContent=labels[n]
        t.classList.toggle('on',active.includes(n));t.classList.toggle('muted',muted.includes(n))
      }
      show(key,note)
    }
  }
  const {bs,intrinsic,cdf}=globalThis.OptionMath
  add('O1.1',({view})=>{
    const {body,show}=meta(view,'一张看涨　×　100 份')
    const paper=el('div','x-stamp'),units=el('div','x-units'),calc=el('div','x-calc')
    const dots=list(100,()=>el('i',''))
    units.append(...dots);paper.append(units,calc);body.append(paper)
    return i=>{
      const n=[0,1,100,100,100][i]
      dots.forEach((a,j)=>{
        a.style.transitionDelay=(j<n?3*j:0)+'ms'
        a.classList.toggle('taken',j<n)
      })
      calc.textContent=['钱包 1,200','1 份 × 4','100 份 × 4','1,200 − 400','800 ＋ 权利'][i]
      show(['待报价','每份 4','共 400','支出 400','持仓 +1'][i],['每个小方格代表一份标的。','只读一格，尚未买到一张。','十行，每行十份，合起来才是一张。','权利金在成交时支付。','100 个格子只代表计算规模。'][i])
    }
  })
  add('O1.2 O1.3 O1.5 O1.6',({view,nums,id})=>{
    const put=id==='O1.3',both=id==='O1.5',net=id==='O1.6'
    const names=both?'绿 看涨　蓝 看跌':net?'到期净损益 · 美元':put?'看跌到账 · 美元':'看涨到账 · 美元'
    const a=s=>intrinsic(s,100,put?'put':'call')*(both?1:100)-(net?400:0)
    const show=curve(view,{name:names,min:put?60:80,max:120,low:net?-500:0,high:put?4000:both?20:2000,pivot:100,ticks:[100],axis:'标的',series:both?[a,s=>intrinsic(s,100,'put')]:[a]})
    return i=>{
      const s=nums[i][0],v=a(s)
      show(s,'',both?'结算价 '+s+'，'+(s===100?'两边都平值。':s<100?'看跌每份得 '+(100-s):'看涨每份得 '+(s-100)):net?'整张净损益 '+sign(v)+'，104 才能收回成本。':(put?'100 − '+s:s+' − 100')+'，正差额 × 100 = '+v)
    }
  })
  add('O1.4',({view,frames})=>{
    const paint=grid(view,'到期损益 · 美元',['买入开仓','卖出开仓'],['看涨','看跌'],[['−400','+400'],['+1600','−1600']])
    return i=>paint([i],frames[i][0],(i%2?'先收 400，':'先付 400，')+(i<2?'看涨到期差额为零。':i===2?'收到 2,000。':'交出 2,000。'))
  })
  add('O1.7',({view,nums})=>{
    const paint=grid(view,'同一标的　·　独立簿',['看涨','看跌'],['100','105'],[])
    return i=>{
      const [month,,id]=nums[i]
      paint([id%10-1],month+' 月','目标 Z-'+id+(id===31?' 可以找到甲的卖单。':' 找不到甲的卖单。'),list(4,j=>'Z-'+(month*10+j+1)))
    }
  })
  bars('O1.8','一张期权的现金与估值',['可用','持仓估值'],[[1200,0],[800,400],[800,600],[1400,0],[1400,0]],['最初只有现金。','按买入价暂估 400。','估值涨到 600，现金尚未增加。','卖出全部，收到 600。','已经退出，不再向这张票付钱。'])
  add('O2.1',({view,nums})=>{
    const draw=curve(view,{name:'剩余天数 → 每份价格',min:0,max:365,low:0,high:8,axis:'天数',ticks:[90,180,270],series:[days=>bs({rate:0,days}).value]})
    return i=>draw(nums[i][0],'','从右往左读，剩余 '+nums[i][0]+' 天。零利率，平值。')
  })
  add('O2.2',({view,nums})=>{
    const paint=grid(view,'两种未来',['上涨到 120','下跌到 80'],['看涨','本步'],[[20,0],[120,80]])
    return i=>paint([2,3],['一份','目标','半份','还款','做差'][i],['两端差 40','差额只需 20','两边各多 40','两条分支一一相等','第二行改为误差，均为零'][i],[20,0,...nums[i].slice(0,2)])
  })
  bars('O2.3','定价分解',['标的','行权','差额'],[[100,100,0],[100,95.1229,4.8771],[63.6831,53.2325,10.4506],[63.6831,53.2325,10.4506]],['每份比较两个 100','按利率折回今天','分别加权，再做减法','图仍按每份，整张见下方，共 1,045.06'],['原值','折现','加权','每份 × 100'])
  add('O2.4',({view,nums})=>{
    const {body,show}=meta(view,'候选波动率区间')
    const window=el('div','x-window'),point=el('b',''),band=el('i','')
    window.append(band,point);body.append(window)
    const a=[[0,500],[0,250],[0,62.5],[0,31.25],[15.625,31.25],[19.99,20.01]]
    return i=>{
      const [lo,hi]=a[i]
      point.style.left=nums[i][0]/5+'%'
      band.style.left=lo/5+'%';band.style.width=(hi-lo)/5+'%'
      show('约 '+lo+'% ～ '+hi+'%','圆点是本轮试值。竖线为目标附近的 20%。')
    }
  })
  add('O2.5 O2.6',({view,nums,id})=>{
    const gamma=id==='O2.6'
    const line=days=>s=>bs({s,days})[gamma?'delta':'value']
    const draw=curve(view,{name:gamma?'每份 Delta 曲线':'每份价格与局部斜率',min:90,max:110,low:0,high:gamma?1:20,pivot:100,ticks:[95,100,105],axis:'标的',slope:true,series:[line(365)]})
    return i=>{
      const days=gamma&&i>=3?7:365
      draw(nums[i][0],'',days+' 天　·　虚线斜率代表 '+(gamma?'Gamma':'Delta'),[line(days)])
    }
  })
  add('O2.7',({view,nums})=>{
    const draw=curve(view,{name:'波动率 → 每份价格',min:0,max:50,ticks:[10,20,30,40],low:0,high:25,pivot:20,axis:'IV %',slope:true,series:[p=>bs({vol:Math.max(.0001,p/100)}).value]})
    return i=>draw(nums[i][0],'','波动率提高到 '+nums[i][0]+'%，标的仍为 100。')
  })
  bars('O2.8','整张估值 · 美元',['起点','本步'],[[1045.06,1045.06],[1045.06,1043.30],[1045.06,1045.06],[1045.06,1098.95]],['固定年利率 5%','流逝一天，约少 1.76','回到原日期和利率','利率提高一点，约多 53.90'])
  add('O3.1',({view,frames})=>{
    const render=grid(view,'按到期、权利、行权价排队',['100 C','105 C','100 P','105 P'],['三月','四月'],[[31,33,32,34],[41,43,42,44]])
    return i=>render([[0,1],[2,3],[6,7],[],[6,7]][i],frames[i][0],['C 看涨，P 看跌','抹掉看涨，再数第一行','同一个版本才能按位置翻页','已经跳过全部合格合约','重设条件，从头读取'][i],null,i?[0,1,4,5,...(i===4?[2,3]:[])]:[])
  })
  bars('O3.2','买一、卖一与参考点',null,[[3.8,4.2,4],[4,4,4],[3.8,0,3.9],[3.8,0,3.8],[4.3,4.2,0]],['中点落在价差里面','两边刚好相等','改取最近一笔 3.9','唯一候选 3.8','倒挂被拒，清空参考点'])
  add('O3.3',({view,frames})=>{
    const paint=grid(view,'逐路筛选',['甲','乙','丙','丁'],['报价','年龄'],[[100,101,160,99],['0 秒','1 秒','2 秒','6 秒']])
    return i=>paint([[0,1,2,3],[4,5,6],[1],[0,1],[0,1]][i],frames[i][0],['按来源列出四个输入','第四列超时','三数居中的是 101','丙的偏差超过 200 个基点','中间两数平均为 100.5'][i],null,i>2?[2,3,6,7]:i?[3,7]:[])
  })
  add('O3.4',({view,frames})=>{
    const render=grid(view,'只有通过时上移基准',['本轮报价','已接受','待确认'],['数值','变化'])
    return i=>render([1,2,1,2,1].map(n=>[n,n+3])[i],frames[i][0],['第一份合格报价','120 先放在右侧','100.5 放行，清空右侧','120 再次成为候选','采用 120.6，清空候选'][i],[...frames[i].slice(1,4),'采集',i===1||i===3?'不变':'更新',i===1||i===3?'记入':'无'])
  })
  add('O3.5',({view})=>{
    const render=grid(view,'年化波动率切片',[90,100,110],['三月 C','四月 C','三月 P'])
    const vals=['26%','20%','24%','24%','22%','23%','28%','缺','25%']
    return i=>render([[0],[1],[0,1,2],[3,4,5],[6,8]][i],['首点','第二点','微笑','换月份','换权利'][i],['先固定行权价 90','平值处读数低六个百分点','两端高，中间低','固定列观察期限差异','留白，不能直接从上面复制'][i],vals.map((n,j)=>j<[1,2,3,6,9][i]?n:'—'))
  })
  add('O3.6',({view})=>{
    const k={rate:0,k:100,vol:.2,days:365,s:100}
    const data=OptionMath.stress(k).grid
    const draw=grid(view,'新增损失 · 美元（取整）',['80','90','100','110','120'],['20% 今','20% 明','30% 今','30% 明'])
    const cells=list(20,i=>fmt(data[i%5*4+Math.floor(i/5)].loss,0))
    return i=>draw([[2],[0],[12],[4],[14],[19,14]][i],['起点','跌两成','抬波动','涨两成','两项一起','多过一天'][i],['每列四种可能','便宜的买回成本不计新增损失','标的不动也会有风险','先看最右边第一格','两项叠加到 1747.50','时间再走一天，损失略有回落'][i],cells)
  })
  add('O3.7',({view,frames})=>{
    const paint=grid(view,'替换一整版风险表',['提交','保留'],['版本','合约'])
    return i=>paint([[0,1,2,3],[1,3],[1,3],[1,3],[1,3],[1,3]][i],frames[i][0],['载入第一张表','拒绝，保留第七版','重复行使整次写入失败','99 被过滤，32 没进新表','空输入被拦下','99 被过滤，结果可以为空'][i],[frames[i][1],frames[i][2],['31、32','31','31、31','31、99','空','99'][i],['31、32','31、32','31、32','31','31','空'][i]],[1,2,4].includes(i)?[0,2]:[])
  })
  bars('O3.8','缓存时钟 · 秒',['最近成功','当前时间','缓存年龄','宽限'],[[0,0,0,10],[0,4,4,10],[0,7,7,10],[0,10,10,10],[0,11,11,10],[13,13,0,10]],['刷新成功','缓存仍能接流量','刷新失败不会重置年龄','压线通过','降级缓存越过宽限','新结果到达，年龄清零'],['健康','降级','降级','仍就绪','不就绪','恢复'])
  bars('O4.1','同一笔 800 · 美元',null,null,['现货个人与产品可用合计 1200','800 在途，保留划转凭据','资产先转入托管','托管为额度提供支持','原号重试，余额不动'])
  bars('O4.2','买方钱包 · 美元',null,null,['准备一张限价买单','冻结时可用下降','没有实际支出','按真实价格与费率计算','释放 20.2，合计仍为 800'])
  add('O4.3',({view,nums})=>{
    const paint=curve(view,{name:'每张名义金额',min:60,max:130,low:9000,high:14000,pivot:100,ticks:[80,100,115],series:[x=>100*Math.max(x,100)],axis:'标的'})
    return i=>paint(nums[i][0],'','基准 '+nums[i][1]+' × 100 份 = '+nums[i][2])
  })
  add('O4.4',({view})=>{
    const render=grid(view,'按列取最大 · 每张',['初始 IM','维持 MM'],['压力','比例','杠杆','结果'])
    return i=>render([[0,1],[0,1],[4,1],[6,7],[6,7]][i],['加入压力','比较比例','比较杠杆','乘以系数','向上取整'][i],['压力值同源','两列比例项都更小','初始选 2000，维持选 1747.5','分别乘 1.1 与 0.8','开仓另加费用，维持项不重复冻结'][i],[1747.5,1747.5,i?1000:'—',i?800:'—',i>1?2000:'—','无',i>2?2200:'—',i>2?1398:'—'])
  })
  add('O4.5',({view,nums})=>{
    const render=curve(view,{name:'初始金额与杠杆项',min:2,max:8,low:1000,high:5800,axis:'倍数',ticks:[4,5,6],series:[x=>1.1*Math.max(10000/x,1747.5),x=>10000/x],pivot:5})
    return i=>render([2,4,5,6,8][i],'','蓝线为杠杆项，绿线取整后为 '+nums[i][2])
  })
  add('O4.6',({view,nums,frames})=>{
    const paint=grid(view,'逐项核对',['账户','合约空头','未平仓量'],['计入','上限'])
    return i=>paint([[0,1,2],[0,3],[1,4],[0,1,2],[0,1,2]][i],frames[i][0],['看清原有规模','账户名义超限','空头多一张','等于上限仍可通过','两张同时试，三项均超限'][i],[...nums[i],i<2?40000:41000,i<3?8:9,9])
  })
  add('O4.7',({view,nums})=>{
    const paint=grid(view,'两道独立比较',['预期','可接受','金额上限'],['版本','初始'])
    return i=>{
      const [expected,now,im]=nums[i]
      paint([[0,1,4,5],[0,1,4,5],[4,5],[0,1],[0,1],[4,5]][i],['同版本','边界放行','超额','过旧','未来','仅比金额'][i],['不是提前锁价','接受重算后的金额','金额高于用户上限','旧版本退出窗口','不能提前确认未来表','未指定预期，仍然重算'][i],[expected||'跳过',(now-5)+'～'+now,'—','—',im,2300])
    }
  })
  bars('O4.8','减仓名额 · 张',null,null,['还没有卖出承诺','预订只占额度','多订一张，整次拒绝','仓位和预订同步减一','未成交余量回到可平'])
  add('O4.9',({view,nums})=>{
    const {show,body}=meta(view,'每格容纳一张 · 2204')
    const group=el('div','x-lots')
    const fills=list(3,()=>{const cell=el('div',''),fill=el('i','');group.append(cell);cell.append(fill);return fill})
    body.append(group)
    return i=>{
      fills.forEach((f,j)=>{f.style.width=clamp(nums[i][0]/2204-j,0,1)*100+'%';f.classList.toggle('complete-lot',j<nums[i][1])})
      show('完整 '+nums[i][1]+' 张','绿色为整张，斜纹还差 '+(2204-nums[i][2])+' 才够下一张')
    }
  })
  // Move a single labelled token between durable stages. A fault can point it back to an earlier stage.
  function path(ids,name,stops,route,notes,keys){
    add(ids,({view,frames})=>{
      const {body,show}=meta(view,name)
      const rail=el('div','x-rail'),token=el('b','x-token')
      rail.style.setProperty('--stops',stops.length)
      const nodes=stops.map((label,index)=>{
        const n=el('div','x-stop')
        n.append(el('i','','0'+(index+1)),el('span','',label))
        rail.append(n);return n
      })
      rail.append(token);body.append(rail)
      return i=>{
        const at=route[i]
        token.style.left=(at+.5)*100/stops.length+'%'
        nodes.forEach((node,j)=>{node.classList.toggle('passed',j<at);node.classList.toggle('here',j===at)})
        show(keys?.[i]??frames[i][0],notes[i])
      }
    })
  }
  path('O5.1','一张合约的交易阶段',['交易','截止','只减仓','暂停','结算','已结算'],[0,1,2,3,4,5],['普通单和只减仓都可进入','时钟先拦下新风险','留给减仓的时间','状态层仍可接减仓','仓位现在由结算接管','只查结果'])
  add('O5.2',({view,frames})=>{
    const paint=grid(view,'检验合约地址',['合约','目标','品种'],['三月','四月','本次'])
    return i=>paint([[0,1,2],[3,4,5],[1,7],[0,6],[2,8],[6,7,8]][i],frames[i][0],['目标只服务一个合约','另一个到期月要分簿','701 已经被占用','31 已经有目标','检查内层订单的品种','三处对齐，继续检查条款'][i],[31,701,901,41,801,911,...frames[i].slice(1,4)],i===4?[8]:i===2||i===3?[7]:[])
  })
  path('O5.3','按客户订单号找回意图',['手机','接入','账本','回执'],[0,2,3,2,1],['三月计划一','写入订单，冻结 404','回执没到手机，账本已记住','原号查回已有意图','同键改价被拦下，原单保持'])
  add('O5.4',({view,nums,frames})=>{
    const {body,show}=meta(view,'领取资格 · 毫秒')
    const axis=el('div','x-lease'),a=el('span','','甲'),b=el('span','','乙'),pt=el('i','')
    axis.append(a,b,pt);body.append(axis)
    return i=>{
      pt.style.left=100*nums[i][0]/7000+'%'
      a.classList.toggle('on',i>0&&i<4);b.classList.toggle('on',i===4)
      show(frames[i][0],['还未分配','甲持有至 4000','失联不代表租约释放','到 4000 才可接手','乙获得下一段资格','完成后不再领取'][i])
    }
  })
  add('O5.5',({view})=>{
    const paint=grid(view,'同号不同目标',['目标','序号','账本订单'],['三月','四月'])
    return i=>paint([0,1,0,0,1][i]?[3,4,5]:[0,1,2],[ '写入','写入','重读','拒绝争用','命中'][i],['701 + 17 指向 501','801 + 17 指向 601','501 重试仍命中原卡','502 不能抢走三月的卡片','四月成交只找 601'][i],[701,17,501,...(i?[801,17,601]:['—','—','—'])])
  })
  add('O5.6',({view,frames})=>{
    const paint=grid(view,'同一张委托，两条寻址线',['17 旧','18 新','已成交'],['索引','价格','余量'])
    return i=>paint([[0,3,6],[4,7],[0,1],[0,2,5],[1,4,7]][i],frames[i][0],['按 4 买 2 张','5 元买 3 张的条件先放在旁边','旧序号仍能命中','先来的成交按每份 4 支付','切到 18，已成 1 加新余量 3'][i],[i===4?'撤下':'在',i>1?'在':'无',i>2?'1 张':'0 张',4,i?5:'—',i>2?4:'—',i>=3?1:2,i?3:'—','—'],i===4?[0,3,6]:[])
  })
  bars('O5.7','撤销时的两笔冻结',['尚未投递','可能已投'],[[800,800],[1500,1500],[800,1500],[800,1500],[0,0]],['初始都用 17','增加 700','先撤回尚未发送的修改','右侧改用 18 寻址','无成交，终态释放全部'])
  bars('O5.8','各自独立的一次尝试',['处理前','处理后','释放'],[[800,0,800],[800,0,800],[800,800,0],[1500,800,700],[800,0,800]],['提交失败，原单不能挂住','撤销结束，仍须核实迟到成交','只拒绝撤销这个动作','只退回修改多占的 700','确认没有成交才能快速结束'])
  bars('O6.1','现金变化 · 美元',null,null,['零点左右表示收付','买方付款，卖方收取','买方额外付 4','卖方少收 0.8','换成主动卖，费用随身份交换'])
  bars('O6.2','两张买单，原有 1000',null,null,['按两张上限一起冻结','已消耗 383.8，未释放余量','还没到终态','第二张实际花掉 400.8','原先多留的 23.4 退回'])
  add('O6.3',({view,nums})=>{
    const paint=grid(view,'按张数还原价格',['①','②','③','④'],['单价','均值'])
    return i=>paint(list(i+1,j=>j),nums[i][0]+' 张','总权利金 '+nums[i][1]+' ÷ '+100*nums[i][0]+' 份 = '+nums[i][2],[4,7,7,6].map((n,j)=>j<=i?n:'—').concat(list(4,j=>j<=i?nums[i][2]:'—')))
  })
  bars('O6.4','回购一张 · 美元',null,null,['旧保证金共 6600','买回款移入冻结','已花 400，接下来解除三分之一抵押','可用增加 2200','第三行是成绩，不能再加进钱包'])
  add('O6.5',({view,nums})=>{
    const render=grid(view,'沿净张数移动',['−2','−1','0','+1'],['位置','成本'],[['空','空','平','多'],['6','6','—','4']])
    return i=>render([2+nums[i][0],6+nums[i][0]],'净 '+sign(nums[i][0]),['旧仓一张','第一步只平旧仓','第二步新开一张','第三步再加一张','两张新义务，按每张 2200 留钱'][i])
  })
  bars('O6.6','两种口径 · 张',['多头','空头','较大边','视图累计'],[[2,2,2,4],[3,3,3,6],[3,3,3,6],[2,2,2,4],[2,1,2,3]],['两张配对，四张绝对量','两条腿各计三张','持有人变多，总量不变','平一对，累计减二','两边不齐，除二会误导'])
  bars('O6.7','先释放，再补保证金',['卖方可用','订单冻结','仓位保证金'],[[600,4400,0],[600,4400,0],[5000,0,0],[5400,0,0],[3200,0,2200]],['原单两张','账本还没看到成交','撤单回执先到','卖方收权利金 400','按一张重新留出 2200'])
  add('O6.8',({view,frames})=>{
    const paint=grid(view,'同一页的两个事件',['80.0','80.1'],['凭证','金额'])
    return i=>paint([[],[0,2],[1],[0],[1,3]][i],'进度 '+frames[i][1],['等待两个绑定','第一笔已有凭证','第二笔缺序号，进度留在原处','重读第一笔，跳过','第二笔完成，写入页末进度'][i],[i?'已记':'待办',i===4?'已记':i===2?'缺绑定':'待办',i?400:0,i===4?600:0])
  })
  bars('O7.1','风险权益的构成',['可用','持仓保证金','浮动项','权益'],[[500,0,0,500],[500,2200,0,2700],[500,2200,0,2700],[500,2200,-400,2300],[500,2200,-600,2100]],['从钱包可用开始','只加本仓对应的保证金','入场时没有浮亏','每份贵 4，空头少 400','每份贵 6，空头少 600'])
  bars('O7.2','固定阈值看权益',['权益','只减仓线','强平线'],[1260,1250,1100,1000,980].map(x=>[x,1250,1000]),['权益高于两条线','压到第一条线','禁止增加新风险','进入候选，尚未执行','确认仍在危险区'])
  bars('O7.3','分子和分母一起动',['风险权益','维持要求','只减仓线'],[[2300,1398,1747.5],[1900,1398,1747.5],[1900,2080,2600],[1900,1600,2000]],['原表约能覆盖 1.65 倍','价格先动，权益减少','压力上升，维持超过权益','维持回落，仍低于只减仓线'])
  bars('O7.4','实缴位置与总权益',null,null,['原始浮亏 400','内部移动，总权益不变','重读决定，不再动账','新增入金使权益增加 300','内部释放后总权益不变'])
  path('O7.5','共享两次成功额度',['31','32','33','31'],[0,0,1,2,3],['第一轮先查 31','用完两次，下一轮从 32 出发','32 用一次，余一次','33 扫过但没有扣减','绕回 31，用掉第二次'])
  bars('O7.6','释放冻结后重算',['权益','强平线','只减仓线'],[900,900,1300,1300,950].map(v=>[v,1000,1250]),['有挂单，先撤销','挂单仍占用 400','撤单确认，权益回到 1300','重新评估后无需处置','换个例子，只释放 50 仍触线'])
  add('O7.7',({view,frames})=>{
    const render=grid(view,'每格 0.05',['244','245','246','247'],['价格','与原始价'])
    return i=>render(i===2||i===3?[2,6]:i===1?[2,3]:[],frames[i][0],['原标记为 12.03','12.33075 处在 246 和 247 之间','保留 246 格，价格为 12.30','通过整数基点偏离检查','15 超过价带'][i],['12.20','12.25','12.30','12.35',...[12.2,12.25,12.3,12.35].map(x=>sign(Math.round((x-[12.03,12.33075,12.3,12.3,15][i])*1e5)/1e5))])
  })
  bars('O7.8','每一步之后 · 美元',null,null,['先释放全部保证金','回购还有 100 没付','另欠 10 手续费','未收罚金 20 也进入差额','保险出 80，剩下 50'])
  path('O8.1','从最后交易到取证',['交易','收紧','暂停','到期','约定','取价'],[0,1,2,3,4,5],['提前量尚未触发','85 分钟开始只减仓','90 分钟开始收尾','到期与支付分开','延时还未走完','满足时间条件，检查来源'])
  path('O8.2','三十秒后给尾单兜底',['发现','正常撤单','等回流','到期收尾','复查'],[0,1,2,3,3,4],['第一次发现尾单时开始计时','只释放真正终结的部分','第 29 秒仍走正常路径','触线后发到期命令','确认原冻结全部释放','重新读开放订单'])
  add('O8.3',({view,frames})=>{
    const paint=grid(view,'参与计算的来源',['甲','乙','丙'],['价格','状态'])
    return i=>paint([[0,1,2],[3,4,5],[1],[0,1],[0,1],[3,4,5]][i],frames[i][0],['取回三份','都够新','排序居中为 110.1','两路在范围内','参与平均的只有两路','摘要长度仍计三份样本'][i],[109.9,110.1,150,...(i<3?Array(3).fill(i?'新鲜':'取回'):['入选','入选','偏离'])],i>=3?[2]:[])
  })
  add('O8.4',({view,nums,frames})=>{
    const paint=grid(view,'按用户号推进',[7,9,12,18,30],['结算','基准'])
    return i=>paint([[],[0,1],[],[2,3],[4],[]][i],frames[i][0],['五位持仓者','记下第 9 号','改价失败，进度保持','跳过已处理用户','清空进度，保留记录','零人重复领取'][i],list(5,n=>n<nums[i][1]?'完成':'待办').concat(list(5,n=>n<nums[i][1]?110:'—')))
  })
  bars('O8.5','结算分录 · 美元',['买方','卖方','清算','手续费'],[[0,0,0,0],[990,0,-1000,10],[990,-1000,0,10],[990,-1010,0,20],[990,-1010,0,20]],['从结算开始计数','买方少收 10，清算先出 1000','卖方支付毛额，清算冲平','再收卖方 10','四栏变化相加为零'])
  bars('O8.6','未覆盖金额 · 美元',null,[[200,80,0],[900,80,0],[0,80,100],[0,80,110],[0,0,30]],['另有 700 支持持仓','释放后共有 900','应付金额还欠 100','应收未收的费用另算 10','保险支付 80，留下缺口 30'])
  add('O8.7',({view,frames})=>{
    const render=grid(view,'按优先级查找价格',['原记录','指定价','检查点'],['标的','资格'])
    return i=>render([[0],[1],[2],[],[0]][i],frames[i][0],['已有 110 优先','采用明确的 113','回到标的 108','过期，拒绝收尾','重试返回原结果'][i],[frames[i][1],frames[i][2],108,i===0||i===4?'锁定':'无',i===0||i===1||i===4?'有效':'未给',i===3?'过期':'有效'],i===3?[2,5]:[])
  })
  path('O8.8','终局不可倒退',['暂停','清单','结算中','已结算','已摘牌'],[0,1,2,3,4,4],['先退掉尾单','还剩两名持有人','价格已锁，继续下一位','收据齐全，允许正常摘牌','注意历史保留期限','迟到成交不能重开仓位'])
  add('O9.1',({view})=>{
    const paint=grid(view,'四张看跌产品卡',['行权 50','行权 55'],['六月','九月'])
    return i=>paint([[0],[1],[2,3],[0,2]][i],['第一张','第二张','另一期','禁止跨月'][i],['编号 61，目标 601','同月两个不同目标','九月保留独立身份','61 和 91 绝不交叉成交'][i],['61 → 601',i?'62 → 602':'—',i>=2?'91 → 901':'—',i>=2?'92 → 902':'—'])
  })
  path('O9.2','沿着凭据找原单',['定价','接入','账本','投递','撮合','回流'],[0,1,2,3,4,5],['表内有合约 61','原始委托名称 A','确认 501 及其冻结','目标是 601','得到独立序号 17','第 80 条日志第 0 项'])
  bars('O9.3','买卖两边还剩多少张',null,null,['两边各有两张委托','第一档只成交一张','重复送来，三个数都不变','撤余释放，两边仓位继续','最后一对完成支付'])
  path('O9.4','检查价格再发钱',['首批','买方','接班','卖方','完成'],[0,1,2,2,3,4],['未写入价格','已付 80','先检查原来的价格','读到 40 不能覆盖 42','卖方按 42 补上清算','重试不多付'])
  path('O9.5','九月看跌独立答辩',['钱包','撮合','撤余','锁价','收据'],[0,1,2,3,4],['各自准备三张','核对较优价与实际成交','余量和省下的价差','用标的价求正差额','持仓保证金也要释放'])
  bars('C1.1','小林的 BTC 总额',['原有资金','累计交割','钱包总数'],[[.05,0,.05],[.05,0,.05],[.05,0,.05],[.05,.01,.06],[.05,.01,.06]],['钱包中只有抵押币','合约开十张，币没有多十枚','等待正式结算价','执行差额，仓位归零','查询只是读回原记录'])
  add('C1.2',({view,nums})=>{
    const paint=curve(view,{name:'相同面值折合 BTC',min:10000,max:40000,low:0,high:.1,axis:'报价',series:[x=>100/x],ticks:[20000,30000]})
    return i=>paint([20000,20000,40000,10000][i],'','面值 '+nums[i][1]+' 美元，折合 '+nums[i][2]+' 枚',[x=>nums[i][1]/x])
  })
  bars('C1.3','同一个钱包的三个去处',null,null,['尚未占用','冻结归订单','成交转为仓位保证金','相同价格退出，保证金归还'])
  add('C1.4',({view,frames})=>{
    const render=grid(view,'到期月固定，别名切换',['六月 61','九月 91','十二月 121'],['角色','持仓'])
    return i=>render([[0,3],[1,2],[3],[4]][i],frames[i][0],['当季是六月','九月接替展示位置','旧合约办完，新月份不会自动开仓','另行交易才会有新仓'][i],i?['已到期','当季','次季',i===1?'待结算':'0 张',i===3?'新仓':'0 张','—']:['当季','次季','—','10 张','0 张','—'])
  })
  bars('C1.5','两位用户 · BTC',null,null,['两个钱包共 0.1','钱包不交换面额，另记 +10 和 −10','尚未兑现，两个钱包都不动','交割转移 0.01','若在 16000 交割，反向转移 0.0125'])
  add('C1.6',({view,nums})=>{
    const plot=curve(view,{name:'基差 = 期货 − 现货',min:19750,max:20550,low:-300,high:550,axis:'期货',series:[x=>x-20000],pivot:20000,ticks:[20000,20250]})
    return i=>plot(nums[i][1],'','现货参考固定 20000，基差 '+sign(nums[i][2]))
  })
  add('C1.7',({view,frames})=>{
    const paint=grid(view,'同一买入动作的四种结果',['现货','永续','期权','交割'],['取得','到期','资金费'],[['资产','仓位','权利','仓位'],['无','无','有','有'],['无','有','无','无']])
    return i=>paint([i,4+i,8+i],frames[i][0],['用报价资产换取标的','持续留意抵押和资金费','先付权利金','抵押和交割都用基础币'][i])
  })
  add('C2.1',({view,nums})=>{
    const plot=curve(view,{name:'一千美元折合 BTC',min:10000,max:40000,low:0,high:.1,axis:'价格',series:[x=>1000/x],ticks:[20000,30000]})
    return i=>plot(nums[i][0],'','这时可兑换 '+nums[i][2]+' 枚')
  })
  add('C2.2',({view,nums})=>{
    const plot=curve(view,{name:'双方 BTC 价差',min:15000,max:40000,low:-.03,high:.03,axis:'退出',series:[x=>.05-1000/x,x=>1000/x-.05],pivot:20000,ticks:[20000,30000]})
    return i=>plot(nums[i][0],'','绿线多头 '+sign(nums[i][1])+'，蓝线空头 '+sign(nums[i][2]))
  })
  add('C2.3',({view,nums})=>{
    const plot=curve(view,{name:'相同涨跌幅下的盈亏',min:16000,max:24000,low:-.013,high:.013,axis:'退出',series:[x=>.05-1000/x,x=>(x-20000)*.05/20000],pivot:20000,ticks:[20000]})
    return i=>plot(nums[i][0],'','绿线为实际币损益，蓝线为按入场价折算的参照')
  })
  add('C2.4',({view,nums})=>{
    const plot=curve(view,{name:'两种组合的美元价值',min:16000,max:40000,low:500,high:2000,axis:'退出',series:[()=>1000,x=>x*.05],pivot:20000,ticks:[20000,30000]})
    return i=>plot(nums[i][0],'','绿线加入空仓后为 1000，蓝线只持币为 '+nums[i][0]*.05)
  })
  add('C2.5',({view,nums})=>{
    const plot=curve(view,{name:'加仓后的平均价格',min:0,max:10,low:19000,high:26000,ticks:[5],axis:'新增张数',series:[x=>DeliveryMath.harmonic(10,20000,x,30000),x=>(200000+30000*x)/(10+x)]})
    return i=>plot(nums[i][0]-10,'',['绿线调和，蓝线算术，先从同一点出发','加五张，正确均价 22500','加十张，正确均价 24000','在 24000 退出，逐笔损益相抵'][i])
  })
  bars('C2.6','普通平仓，分开算三笔',null,null,['全仓实缴 0.01','释放 40%','再记 0.004 价差','全部关闭后的累计成绩是 0.01'])
  bars('C2.7','从空仓穿过零点',null,null,['空四张，未关仓','买两张，仍有空仓','第四张正好清空原仓','多出来的三张另开仓','六张新多头以 25000 开始'])
  add('C2.8',({view,nums})=>{
    const paint=grid(view,'放大最后三位',['百位','十位','个位'],['倒数','通分'])
    return i=>{
      const v=DeliveryMath.precision(nums[i][0]-30000),a=String(v.a).padStart(3,'0').slice(-3),b=String(v.b).padStart(3,'0').slice(-3)
      paint([0,1,2].filter(j=>a[j]!==b[j]).flatMap(j=>[j,j+3]),'差 '+String(v.b-v.a),'深色格标出不同位，差额用内部最小单位计',[...a,...b])
    }
  })
  bars('C3.1','以 BTC 核对托管',['现货托管','用户可用','用户冻结','用户合计'],[[.05,.05,0,.05],[.05,.04,.01,.05],[.08,.07,.01,.08],[.075,.07,.01,.08],[.08,.07,.01,.08]],['先从一个账户看起','冻结没有消灭负债','两人一起核算','少 0.005，不能继续新增风险','新一轮核实相符'])
  add('C3.2',({view,frames})=>{
    const paint=grid(view,'判断要不要补一聪',['整聪','补足','最终'],['聪数'])
    return i=>paint(i<2?[1,2]:[2],frames[i][0],['初始要求有尾数','费用另有尾数','两项补齐后相加','正好整除','零保留为零'][i],[frames[i][1],i<2?'+1':'+0',frames[i][3]])
  })
  add('C3.3',({view,nums})=>{
    const render=grid(view,'同时覆盖的档位',['甲','乙','丙'],['上界','倍数','资格'])
    return i=>{
      const n=nums[i][0]
      render([5,8],'规模 '+n,['三档取最低倍数','包含边界','甲不再覆盖','只有丙','没有覆盖行，回退到丙'][i],[.05,.1,.2,20,10,5,...[.05,.1,.2].map((x,j)=>n<=x?'覆盖':i===4&&j===2?'回退':'超出')],i>1?i===2?[0,3]:[0,1,3,4]:[])
    }
  })
  add('C3.4',({view,nums})=>{
    const {body,show}=meta(view,'超出末档时的初始 BTC')
    const board=el('div','x-columns')
    const cols=nums.map((row,j)=>{
      const col=el('div',''),bar=el('i','')
      bar.style.height=100*row[2]/.04+'%'
      const holder=el('div','')
      holder.append(bar)
      col.append(el('b','',row[2]),holder,el('span','',[.1,.19,.2,.21,.22][j]));board.append(col);return col
    })
    body.append(board)
    return i=>{
      cols.forEach((n,j)=>n.classList.toggle('picked',j===i))
      show('实际 '+nums[i][1]+' 倍','下方为名义币量，末档上界 0.20')
    }
  })
  add('C3.5',({view,nums})=>{
    const draw=curve(view,{name:'比例项与扣减后要求',min:10,max:50,low:0,high:.002,axis:'千美元',series:[x=>.02/x,x=>Math.max(0,.02/x-.0005)],ticks:[20,30,40],pivot:40})
    return i=>draw([10,20,25,40,50][i],'最低 '+fmt(nums[i][2],5),'第一条线按固定比例算。第二条线扣去常数，到四万美元后停在零。')
  })
  add('C3.6',({view,frames})=>{
    const draw=grid(view,'费率选择 · 基点',['挂单','吃单','交割'],['配置','收取'],[['−1','5','0'],['0','5','5']])
    return i=>draw([[1],[3],[4],[1,5],[2,5]][i],frames[i][3]+' 聪',['比较非负最大值。','非正值不产生返佣。','五基点乘以币名义量。','交割没有正值时回到吃单费率。','正的交割费率单独生效。'][i],['−1','5',i===4?'2':'0','0','5',i===4?'2':'5'])
  })
  bars('C3.7','可用上限 105 万聪',null,null,['申请比要求少 2,500。','刚好满足。','多锁的金额也要有余额。','先过最低要求，只收费用。','连费用也没有申报。'])
  bars('C3.8','订单 → 仓位 · 聪',null,null,['按限价冻结。','目标 1,052,632 聪。','费用从订单流出。','持仓接走剩余预留。','可用补入 40,000，仍差 12,764。'])
  bars('C4.1','整基点与闸门',['偏离','上限'],[[0,500],[450,500],[500,500],[500,500],[501,500]],['限价与标记一致。','相差 900 美元。','等于上限可以过。','半个基点被截掉。','多一个整基点就拒绝。'])
  path('C4.2','客户键 77 的去向',['客户端','账本','待办','回应'],[0,2,3,1,1,1],['先给操作固定名字。','受理、冻结、待办一次写入。','网络中断，之前的结果仍在。','命中旧订单。','不同条款不能复用。','仍可取回原意向。'])
  add('C4.3',({view,frames})=>{
    const draw=grid(view,'工作进程的租期',['100','199','200','220'],['甲','乙'],[['持有','持有','到期','—'],['—','等待','接手','完成']])
    return i=>draw([[0],[0],[1,5],[2,6],[7]][i],frames[i][0],['领到账本任务。','发送后回包丢失。','旧租约仍有效。','相等时可以接手。','绑定结果后结束。'][i])
  })
  add('C4.4',({view,frames})=>{
    const draw=grid(view,'联合反查表',['77 号','78 号'],['六月','九月'])
    return i=>draw([[],[0],[2],[0],[1]][i],frames[i][0],['等回执。','六月的七十七。','九月独立编号。','不能抢走已有映射。','另用七十八号。'][i],frames[i].slice(1,4).concat(['空']))
  })
  add('C4.5',({view,nums,frames})=>{
    const draw=grid(view,'一笔成交 · 两个账户',['张数','保证金聪','费用聪'],['甲','乙'])
    return i=>draw([[],[0,3],[2,5],[0,1,2,3,4,5],[]][i],frames[i][0],['两个绑定都在。','先不改正式账。','主动 5 基点，挂单 2 基点。','费用合计 '+nums[i][2]+' 聪。','重复回执无变化。'][i],i<3?['0','0',i===2?'待扣':'0','0','0',i===2?'待扣':'0']:['+4','400000','1000','−4','400000','400'])
  })
  add('C4.6',({view,nums,frames})=>{
    const draw=grid(view,'可平的十张',['1','2','3','4','5'],['前五','后五'])
    return i=>{
      const [total,used]=nums[i],gone=10-total
      const a=list(10,j=>j<gone?'已平':j<gone+used?'占':'余')
      draw(list(used,j=>gone+j),frames[i][0],['均可分配。','订走前七张。','余量还差四张。','剩三张被全部占用。','两张已平掉，待减数也变小。','还保留另一张单的三张额度。'][i],a,list(gone,j=>j))
    }
  })
  bars('C4.7','动作在确认时生效 · 张',null,null,['已成加未成等于十。','提议余五。','投递成功并未改量。','先处理旧条款的一张。','三加五才是最后的量。'])
  bars('C4.8','撤单与早先的成交 · 张',null,null,['十张排队。','三张已经入账。','等待撤销回应。','排队量清零。','仓位加二，排队量仍然为零。','同一事件不能再记。'])
  add('C5.1',({view,nums})=>{
    const draw=curve(view,{name:'成交、标记与窗口',min:1,max:5,low:19000,high:21500,axis:'轮次',ticks:[2,3,4],series:[0,1,2].map(j=>t=>{const k=Math.min(3,Math.floor(t)-1);return nums[k][j]+(nums[k+1][j]-nums[k][j])*(t-k-1)})})
    return i=>draw(i+1,'均价 '+nums[i][2],['绿线跟随成交，另两条从指数和窗口取得。','没有新成交，均价随样本改变。','窗口刚好回到两万。','这一轮只有成交变化。','最后的均价还没有锁定。'][i])
  })
  path('C5.2','有效指数才能入窗',['采集','核验','展示','入窗'],[3,2,1,3,3],['有来源、有正价。','旧值可见，状态不健康。','实盘拒绝模拟来源。','恢复真实正价。','第三个有效观察。'])
  add('C5.3',({view,frames})=>{
    const draw=grid(view,'跳变 750 基点',['入口','账本'],['比较期','本轮检查'])
    return i=>draw([[2,3],[2,3],[3],[3],[]][i],frames[i][0],['各自对比两万。','十秒也要比较。','入口刚超时。','账本仍会比较。','比较期都已过去。'][i],['10 秒','300 秒',i<2?'拒绝':'跳过',i<4?'拒绝':'跳过'])
  })
  add('C5.4',({view,frames})=>{
    const draw=grid(view,'标记 19200 · 限 500 基点',['甲','乙','丙','丁'],['偏离','类型'],[['677','677','677','364'],['普通','减仓','未绑','普通']])
    return i=>draw(i?[i-1,i+3]:[],frames[i][0],['新一轮检查。','只对甲提交撤销。','减仓单保留。','没绑定的不在本次范围。','偏离合规。'][i])
  })
  path('C5.5','卖出止损触发 20000',['等候','到线','待投递','簿内','成交'],[0,1,2,3,4],['观察标记。','满足条件。','再验仓位、轮次、额度。','限价 19900，买盘还太低。','有四张对手盘，成四张。'])
  // The highlighted interval moves with writes. Reading at a later time must not drop a sample.
  function rolling(id,points,steps){
    add(id,({view,nums,frames})=>{
      const {body,show}=meta(view,'指数样本 · 秒')
      const svg=sc('svg',{viewBox:'0 0 360 145',class:'x-curve'})
      const x=i=>30+i*300/(points.length-1)
      const span=sc('rect',{class:'x-shade',y:6,height:114,rx:9})
      svg.append(span)
      const dots=points.map(([ts,p],j)=>{
        const cx=x(j),cy=90-(p-19000)*.011
        const g=sc('g',{class:'x-observe'})
        g.append(sc('line',{x1:cx,y1:112,x2:cx,y2:cy,class:'x-line'}),sc('circle',{cx,cy,r:5,class:'x-pt x-pt0'}),sc('text',{x:cx,y:cy-10,'text-anchor':'middle'},String(p)),sc('text',{x:cx,y:137,'text-anchor':'middle'},ts))
        svg.append(g)
        return g
      })
      body.append(svg)
      return i=>{
        const [from,to,note]=steps[i]
        dots.forEach((d,j)=>d.style.opacity=j>=from&&j<=to?1:.17)
        span.setAttribute('x',x(from)-23)
        span.setAttribute('width',x(to)-x(from)+46)
        show(frames[i][0]+' · 均价 '+nums[i][2],note)
      }
    })
  }
  rolling('C5.6',[['0',19000],['1',20000],['2',24000],['3',22000],['4',20000]],[[0,0,'第一笔开始。'],[0,1,'左端还在零秒。'],[0,2,'相等的点仍在窗内。'],[1,3,'先丢掉 19000，再算三笔。'],[2,4,'换入同价点，笔数和均值未变。']])
  add('C5.7',({view,nums,frames})=>{
    const draw=scale(view,'样本数决定权重',['低价 %','高价 %'],nums.map(([a,b])=>[a*100/(a+b),b*100/(a+b)]))
    return i=>draw(i,frames[i][0],'均价 '+nums[i][2]+'。按持续时间的权重固定为 90% 和 10%。')
  })
  rolling('C5.8',[['0',19000],['1',20000],['2',24000],['⋯ 65',22000]],[[0,2,'横轴按采样顺序排，末格跨过 63 秒。'],[0,2,'零值被忽略。'],[0,2,'只读不移除样本。'],[0,2,'跨度检查不通过，旧点还在。'],[3,3,'新正价挤出全部旧点，最低笔数未满足。']])
  add('C6.1 C6.2 C6.3',({view,id,nums,frames})=>{
    const long=id!=='C6.3',from=id==='C6.1',risk=p=>DeliveryMath.inverseRisk(long?'long':'short',p)
    const draw=curve(view,{name:'权益与维持 · BTC',min:from||long?16000:20000,max:from?20000:long?17100:26000,axis:'标记',low:-.003,high:long&&!from?.002:.01,pivot:long?1010/.06:24750,ticks:from?[17000,18500]:long?[16667]:[23000,25000],series:[p=>risk(p).eq,p=>risk(p).mm]})
    return i=>{
      const p=from?Number(frames[i][0]):nums[i][0]
      draw(p,from?'健康度 '+fmt(nums[i][2],3):frames[i][0],'陡线为权益，缓线为维持要求。两者相差约 '+fmt(risk(p).eq-risk(p).mm,7)+' BTC。')
    }
  })
  add('C6.4',({view,frames})=>{
    const draw=grid(view,'两路候选 · 按距离',['第一位','第二位'],['多头','空头'],[['3 · 100','8 · 200'],['6 · 100','9 · 300']])
    return i=>draw([[0,2],[0],[2],[1],[3]][i],frames[i][0],['每一行的左边先到队首。','跨行平手，取用户三。','距离一百的另一位。','二百比三百近。','提高页上限才继续取。'][i],null,[[],[],[0],[0,2],[0,2,1]][i])
  })
  bars('C6.5','每一层的张数限制',null,null,['理想需求是 3.6 张。','向上取到四张。','单次只许三张。','已有八张在途。','无可用张数，不发单。'])
  add('C6.6',({view,frames})=>{
    const draw=grid(view,'卖 4 张 · 最低 15990',['16680','16000','15985'],['买盘','本单成交'])
    return i=>draw([[],[0,3],[1,4],[2],[3,4]][i],frames[i][0],['准备立即成交，撤销余量。','先拿一张。','再拿两张。','六张都不合价。','总共成交三张。'][i],['1','2','6',i>0?'1':'0',i>1?'2':'0','0'],i>2?[2,5]:[])
  })
  bars('C6.7','待配量与对手容量 · 张',null,null,['待卖十张。','获利方另有两张已占。','最多可买回四张。','以较小的一份账面资金为限。','剩三张未配，仍需实际撮合。'])
  bars('C6.8','处置差额 · 聪',null,null,['先对两种损益。','保险先补十万。','获利方抵押有限。','分摊也有上限。','未补四万，查清算账户。'])
  path('C7.1','合约时钟 · 秒',['交易','减仓','停盘','到期','结算'],[0,1,1,2,3,4],['新旧风险都可处理。','普通交易停止。','仍允许减仓。','所有用户交易停止。','等结算时刻。','检查尾单与证据。'])
  bars('C7.2','两类占用与本轮任务',null,null,['先数清两类。','条件单退出。','还剩一张。','再等一秒。','交给过期命令。','重新查到无单。'])
  path('C7.3','先查已经锁定的事实',['账本','窗口','备用','报错'],[0,1,3,2,1],['已有价格保持。','真实观测合格。','无备用条款。','明确标注静态来源。','首次锁价前优先真实观测。'])
  add('C7.4',({view,frames})=>{
    const draw=grid(view,'首份证据只写一次',['轮号','价格','样本'],['请求','已存'])
    return i=>draw([[2],[3,4,5],[1,4],[0,1,3,4],[2,5]][i],frames[i][0],['样本不足。','合约号下登记唯一条款。','24900 无法覆盖。','继续同一价格。','首份记录仍为三笔。'][i],['1',frames[i][1],frames[i][2],...(i?['1','25000','3']:['空','空','空'])])
  })
  add('C7.5',({view,frames,nums})=>{
    const draw=grid(view,'按用户号前进',['7','8','12','19','31'],['仓位','收据'])
    return i=>{
      const completed=nums[i][0]
      const cells=list(5,j=>j<completed?'—':'有').concat(list(5,j=>j<completed?'已结':'—'))
      draw(list(5,j=>j+(j<completed?5:0)),frames[i][0],['五人均未处理。','到用户八。','关掉进程，账本结果还在。','跨过八，从十二开始。','三十一是最后一位。','没有第六张收据。'][i],cells)
    }
  })
  bars('C7.6','用户可用与到账费用 · BTC',null,null,['各存 0.05 BTC。','各有一份抵押。','释放不增发。','损益相抵。','最终总共 0.1 BTC。'])
  bars('C7.7','未清的两部分 · 聪',null,null,['全部列入。','用户先承担一百万。','费用也在待付。','基金只够部分损失。','150000 加 3125。'])
  path('C7.8','账本状态与本地计时',['结清','等候','重启','重计','摘牌'],[0,1,2,3,4],['已存五份收据。','过了八秒。','完成事实仍在。','新进程观察九秒。','延迟届满。'])
  add('C8.1',({view,frames})=>{
    const draw=grid(view,'一条事件 · 两端凭据',['主动买','挂单卖'],['序号','单元','凭据'])
    return i=>draw([[0,1],[2,3],[4],[4,5],[4]][i],frames[i][0],['查双方绑定。','确定本地应记哪一端。','只看见多头。','同一事件在两边都有凭据。','去重后仍是两端。'][i],['77','78','甲','乙',i>1?'有':'无',i>2?'有':'无'])
  })
  add('C8.2',({view,frames})=>{
    const draw=grid(view,'跳到页末的代价',['40','41','42'],['提前','按序'])
    return i=>draw([[],[0,2,3],[1,4],[2,5],[1,4]][i],frames[i][0],['预期四张。','上路已把书签移到 42。','上路丢掉后到的 41。','游标相同，成交量不同。','复查每笔凭据。'][i],[i?'2 张':'—',i>=2?'跳过':'—',i?'到达':'—',i?'2 张':'—',i>=2?'2 张':'—',i>=3?'到达':'—'])
  })
  path('C8.3','根据证据选动作',['退避','等绑定','推进','保护'],[0,1,2,3,3],['网络尚无结果。','短暂未知。','整页被接受。','宽限已用完。','历史缺口需要核查。'])
  path('C8.4','同一单元的读取下限',['进度 99','100','101','102','重定向'],[0,1,2,3,4],['没追上。','继续等待。','到达下限。','比要求更新也可读。','另一副本仍停在 99。'])
  add('C8.5',({view,nums,frames})=>{
    const draw=scale(view,'请求成本与示例并发预算',['请求单位','可用单位'],nums.map(a=>[a[2],32]))
    return i=>draw(i,frames[i][0],['基础一加一。','正好一块。','再多一块。','共有四块。','一次请求就超限。','超出接口上限的部分先裁剪。'][i])
  })
  path('C8.6','从文件到可核验状态',['当前文件','检查','重建','回放','核对'],[0,1,2,3,3,4],['还不能判断可用。','服务、版本、校验。','快照覆盖到一百。','回放四条。','追到 107。','实查业务游标与资金。'])
  add('C9.1',({view,nums,frames})=>{
    const draw=scale(view,'各次测算 · 币名义',['BTC'],nums.map(([p,n,total])=>[total/p]))
    return i=>draw(i,frames[i][0],['卖方八张。','买方十二张。','价格下降，币需求变大。','金额相同，也不能跨簿成交。','两倍时初始已经超预算。'][i])
  })
  path('C9.2','一条回执的证据',['待投递','已绑一端','缺序号','已补齐','入账'],[0,1,2,3,4,4],['双方还没成交。','仅卖方绑定。','整页预演停止。','现在可重放。','记入八张。','重复不会新增。'])
  bars('C9.3','先数仓位，再数收据',null,null,['只有委托。','多空同时形成。','余量退出。','第一份收据。','已有收据保留。','多空都已结清。'])
  path('C9.4','从故障点继续',['撤余','等价格','结多','换机','结空'],[0,1,2,3,4],['活单未清。','尚缺一笔。','三笔锁价。','拒绝改价。','同价清空。'])
  bars('C9.5','九月独立验收 · 张',null,null,['面值按十五张。','实际按十二张。','归还三张。','退出仍按十二张。','仓位归零。'])
  // In a source walk the nth frame belongs to the nth code stop. File and line
  // are read from the embedded Rust evidence so the diagram cannot drift away.
  const sourceIds=['R4','R5'].flatMap(module=>list(32,i=>module+'.'+(i+1)))
  add(sourceIds.join(' '),({view,frames,id})=>{
    const sections=Array.from(document.querySelectorAll('.tour-step'))
    if(sections.length!==frames.length)throw Error(id+' 走读站数和动画不符')
    const {body,show}=meta(view,'本步源码')
    const marker=el('div','trail-caret','›')
    const listEl=el('div','trail-track')
    const cells=sections.map((s,i)=>{
      const path=s.querySelector('.source-link').dataset.path.split('/').pop()
      const lines=s.querySelectorAll('code .marked')
      const first=lines[0].querySelector('i').textContent
      const last=lines[lines.length-1].querySelector('i').textContent
      const box=el('div','trail-row')
      box.append(el('i','',String(i+1).padStart(2,'0')),el('span','',frames[i][0]),el('small','',path))
      listEl.append(box)
      return {box,label:path+' · '+first+(last===first?'':'–'+last),title:frames[i][0]}
    })
    listEl.append(marker)
    body.append(listEl)
    return i=>{
      for(const [j,x] of cells.entries()){
        x.box.classList.toggle('selected',i===j)
        x.box.classList.toggle('read-line',i>j)
      }
      marker.style.top=(i+.5)*100/cells.length+'%'
      show(cells[i].label,'第 '+(i+1)+' 站　'+cells[i].title)
    }
  })
  // Additional live diagrams for the two calculations where the transformation
  // itself is easier to follow than a list of intermediate numbers.
  function weights(fields){
    const holder=el('section','lab-figure bell-figure')
    fields.after(holder)
    holder.append(el('h4','','两列权重怎样读？'),el('p','','整座钟形下的面积算作 1。改变上方参数，读分界线左边的着色面积。'))
    const pair=el('div','bell-pair'),caption=el('p','figure-conclusion')
    holder.append(pair,caption)
    const points=list(161,i=>[12+i*1.6,82-74*Math.exp(-.5*((i-80)/20)**2)])
    const path='M'+points.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L')
    const halves=['标的','行权'].map((label,i)=>{
      const cell=el('div','bell-half'),line=el('div','bell-text'),value=el('strong','')
      const title=el('span','')
      line.append(title,value)
      const svg=sc('svg',{viewBox:'0 0 280 110','aria-hidden':'true'})
      const name='normal-window-'+i
      const defs=sc('defs'),clip=sc('clipPath',{id:name})
      const portion=sc('rect',{x:-268,y:0,width:268,height:84,class:'bell-window'})
      clip.append(portion)
      defs.append(clip)
      svg.append(defs,sc('path',{d:path+'V82H12Z','clip-path':'url(#'+name+')',class:'bell-area'}),
        sc('path',{d:'M12 82H268 M140 6V82',class:'bell-guide'}),sc('path',{d:path,class:'bell-outline'}))
      for(const j of [-4,-2,0,2,4])svg.append(sc('text',{x:140+32*j,y:103,'text-anchor':'middle'},fmt(j)))
      const cutoff=sc('line',{x1:0,x2:0,y1:5,y2:83,class:'bell-cut'})
      svg.append(cutoff)
      cell.append(line,svg)
      pair.append(cell)
      return (z,w,sign)=>{
        title.textContent=label+'　'+sign+'d'+(i?'₂':'₁')+' = '+fmt(z,3)
        value.textContent=fmt(w,6)
        // A finite window is enough for the plot. Use the untruncated CDF for the number.
        const offset='translateX('+clamp(140+32*z,12,268)+'px)'
        portion.style.transform=offset
        cutoff.style.transform=offset
      }
    })
    return ({s,k,v,rate,right},result)=>{
      const {d1,d2}=OptionMath.bs({s,k,vol:v/100,rate:rate/100,right})
      const isCall=right==='call'
      for(const [i,d] of [d1,d2].entries())halves[i](isCall?d:-d,result.rows[i][2],isCall?'':'−')
      const [first,second]=isCall?result.rows:[...result.rows].reverse()
      caption.textContent=(isCall?'看涨先算标的项':'看跌先算行权项')+'。'+first[3]+' − '+second[3]+' ≈ '+result.metrics['每份估值']+' 美元。'+
        (Math.max(Math.abs(d1),Math.abs(d2))>4?'分界超出图中范围时靠边显示，权重仍用完整数值。':'图中只画出中心左右各四个标准差。')
    }
  }

  function coinBasis(fields){
    const holder=el('section','lab-figure basis-figure')
    fields.after(holder)
    holder.append(el('h4','','哪一种均价能保住原来的币量？'),
      el('p','','每行都用同一个长度刻度。第一行把两批币量接起来，再看哪一行能对齐右端。'))
    const rails=el('div','basis-rails')
    const rows=['逐批相加','按调和均价','按算术均价','按退出价'].map((name,i)=>{
      const line=el('div','basis-row'),caption=el('div','basis-value'),value=el('strong','')
      caption.append(el('span','',name),value)
      const track=el('div','basis-track'),fill=el('i',''),extra=el('i','')
      track.setAttribute('aria-hidden','true')
      track.append(fill)
      if(i===0)track.append(extra)
      line.append(caption,track)
      rails.append(line)
      return (n,scale,next=0)=>{
        value.textContent=fmt(n+next,9)+' BTC'
        fill.style.width=100*n/scale+'%'
        extra.style.width=100*next/scale+'%'
      }
    })
    const parts=el('p',''),caption=el('p','figure-conclusion')
    holder.append(rails,parts,caption)
    return ({a,b,second,exit})=>{
      const total=100*(a+b)
      const first=100*a/20000,last=100*b/second
      const good=total/DeliveryMath.harmonic(a,20000,b,second)
      const wrong=total/((a*20000+b*second)/(a+b)),close=total/exit
      const scale=Math.max(first+last,close)
      rows[0](first,scale,last)
      rows[1](good,scale)
      rows[2](wrong,scale)
      rows[3](close,scale)
      parts.textContent='第一批 '+fmt(first,9)+'，第二批 '+fmt(last,9)+'。'+(second===20000?
        '两批入场价相同，两种均价在这里重合。':'用算术均价会少记 '+fmt(good-wrong,9)+' BTC。')
      caption.textContent='多头毛损益 = 入场合计 − 退出折币 ≈ '+sign(good-close)+' BTC。只改退出价时，两种算法之间的差额不变。'
    }
  }
  globalThis.LessonScenes.labIllustrations={opBS:weights,coinAverage:coinBasis}
})()
