// Optional QA with Playwright. Build, static study and the teaching server need no packages.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {existsSync,readFileSync}=require('node:fs')
const {resolve}=require('node:path')
const diagnostic=[]
const metrics={pages:0,frames:0,stops:0,controls:0,desks:0}
const launch=async()=>chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  headless:true
})
function watch(page){
  page.setDefaultTimeout(8000)
  page.on('pageerror',err=>diagnostic.push(page.url()+' '+err.stack))
  page.on('response',r=>{if(r.status()>=400)diagnostic.push(r.url()+' '+r.status())})
  return page
}
async function scan(page,base,lessons){
  for(const lesson of lessons){
    await page.goto(base+'/'+lesson.page)
    const result=await page.evaluate(async id=>{
      const all=sel=>[...document.querySelectorAll(sel)],one=sel=>document.querySelector(sel)
      const errors=[],check=(ok,msg)=>{if(!ok)errors.push(msg)}
      const valid=()=>check(!/NaN|undefined|null|Infinity/.test(one('.lab-ui').textContent),'invalid lab result')
      await document.fonts.ready
      check(document.body.dataset.id===id,'wrong lesson')
      check(!!one('.player .next')&&!!one('.lab .lab-ui')&&one('.lab-ui').children.length>0,'no player or lab')
      const map=one('.map-scroll svg')
      if(map){
        const {width,height}=map.viewBox.baseVal
        for(const line of map.querySelectorAll('text')){
          const {x,y,width:w,height:h}=line.getBBox()
          check(x>=0&&y>=0&&x+w<=width&&y+h<=height,'cropped diagram '+line.textContent)
        }
        const button=one('.enlarge-map'),panel=one('.map-scroll')
        button.click()
        check(button.getAttribute('aria-pressed')==='true'&&panel.scrollWidth>panel.clientWidth,'zoom failure')
        check(document.body.scrollWidth<=innerWidth+1,'zoom overflow')
        button.click()
        check(button.getAttribute('aria-pressed')==='false'&&panel.scrollWidth<=panel.clientWidth+1,'unzoom failure')
      }
      const spec=JSON.parse(one('.player').dataset.frames)
      const frames=all('.player .dot'),stops=all('.stop'),desk=one('form.desk')
      check(spec.length===frames.length+1,'wrong frame count')
      for(const [idx,dot] of frames.entries()){
        dot.click()
        const row=spec[idx+1]
        check(dot.getAttribute('aria-pressed')==='true'&&one('.caption').textContent===row[4],'wrong caption '+idx)
        check(one('.flag').textContent===row[0],'wrong title')
        const text=all('.meter-cell strong,.cell strong,.state-field strong').map(el=>el.textContent)
        check(text.length===3&&text.every((s,j)=>s===row[j+1]),'bad readouts '+idx+' '+text)
        check(!/NaN|undefined|Infinity/.test(one('.stage').innerHTML),'diagram error '+idx)
        check(document.body.scrollWidth<=innerWidth+1,'horizontal overflow '+document.body.scrollWidth+' at '+idx)
        const clipped=all('.stage,.canvas,.controls,.caption,.diagram,.meter-cell,.cell,.state-field,.viz-title,.viz-ticket,.sweep-grid,.window-strip,.travel-pass,.risk-ruler,.unit-tray,.module-pips').filter(node=>node.scrollWidth>node.clientWidth+3)
        check(!clipped.length,'clip '+clipped.map(n=>n.className+' '+n.scrollWidth+'/'+n.clientWidth).join(' '))
      }
      one('.back').click()
      check(one('.flag').textContent===spec.at(-2)[0],'back failed')
      one('.player .play').click()
      check(one('.player .play').textContent==='暂停','play failed')
      one('.player .play').click()
      if(id.startsWith('R'))check(stops.length>=4,'missing source walk')
      for(const [k,button] of stops.entries()){
        button.click()
        check(all('.tour-step:not([hidden])').length===1&&!!one('#stop-'+(k+1)+' .marked'),'wrong walk')
      }
      if(stops.length){
        one('.show-all').click()
        check(all('.tour-step:not([hidden])').length===stops.length,'unfold all')
        one('.show-all').click()
      }
      let controls=0
      valid()
      for(const control of all('.field button,.field input')){
        if(control.type==='range'){
          const editor=control.closest('.field').querySelector('input[type=number]')
          check(editor.validity.valid&&editor.valueAsNumber===control.valueAsNumber,'mismatched default '+control.name)
          for(const v of [control.min,control.max]){
            control.value=v
            control.dispatchEvent(new Event('input'))
            check(editor.valueAsNumber===control.valueAsNumber,'editor is stale '+control.name)
            valid()
          }
        }else if(control.type==='number'){
          const slider=control.closest('.field').querySelector('input[type=range]')
          const before=one('.result').textContent
          control.value=''
          control.dispatchEvent(new Event('input'))
          check(control.getAttribute('aria-invalid')==='true'&&one('.result').textContent===before,'bad input reset '+slider.name)
          control.value=control.min
          control.dispatchEvent(new Event('input'))
          check(!control.hasAttribute('aria-invalid')&&slider.valueAsNumber===control.valueAsNumber,'slider is stale '+slider.name)
          valid()
        }else control.click()
        controls++
      }
      if(one('.reset'))one('.reset').click()
      if(desk){
        one('.preset').click()
        const content=one('.lab-ui .result').textContent
        one('.undo').click();one('.redo').click()
        check(one('.lab-ui .result').textContent===content,'redo mismatch')
        one('.clear').click()
        check(one('.desk-tools output').textContent==='0 / 0','clear failed')
        desk.requestSubmit()
        check(one('.desk-tools output').textContent==='1 / 1','manual desk submit')
      }
      check(all('.quiz').length>=2,'missing quiz')
      check(all('.proof .marked').length>0,'missing source')
      check(!all('.source-link').some(a=>!a.href.includes('/source-view/')),'local sources')
      check(!all('a[href^="#"]').some(a=>!document.getElementById(a.hash.slice(1))),'orphan anchor')
      if(DesignStudio.bookFor(id))check(!!one('#draft textarea'),'missing design editor')
      valid()
      return {errors:[...new Set(errors)],frames:frames.length,stops:stops.length,controls,desks:Number(!!desk)}
    },lesson.id).catch(err=>({errors:[String(err)]}))
    for(const message of result.errors)diagnostic.push(page.viewportSize().width+' '+lesson.id+' '+message)
    for(const key of ['frames','stops','controls','desks'])metrics[key]+=result[key]||0
    metrics.pages++
    if(metrics.pages%100===0)console.log(metrics)
  }
}
async function interactions(browser,base,lessons) {
  const page=watch(await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}))
  const go=async id=>page.goto(base+'/'+lessons.find(lesson=>lesson.id===id).page)
  const text=sel=>page.locator(sel).first().innerText()
  await page.goto(base+'/')
  await page.waitForURL('**/learning_roadmap.html')
  assert.equal(await page.locator('a[data-lesson]').count(),lessons.length)
  await page.click('.enlarge-map')
  assert.ok(await page.locator('.map-scroll').evaluate(el=>el.scrollWidth>el.clientWidth))
  await page.click('.enlarge-map')
  await page.click('#start')
  assert.equal(await page.locator('body').getAttribute('data-id'),'F1.1')
  await page.click('.complete')
  assert.equal(await page.locator('.complete').getAttribute('aria-pressed'),'true')
  await page.click('.brand')
  assert.match(await text('#start'),/F1\.2/)
  await page.keyboard.press('/')
  await page.fill('#search','R3.32')
  assert.equal(await page.locator('#results a').count(),1)
  await page.click('#results a')
  await page.click('.tour-step:not([hidden]) .tour-next')
  assert.equal(await page.locator('.tour-step:visible').getAttribute('id'),'stop-2')
  await page.click('#stop-2 .source-link')
  await page.waitForSelector('.source-view .line.marked')
  assert.equal(await page.locator('.marked').first().getAttribute('id'),'L478')
  await go('D1.1')
  await page.fill('#draft textarea','例题 X 与 Y 的账本')
  await page.check('#draft [name=primary]')
  await page.check('#draft [name=extra]')
  assert.match(await text('#draft .score'),/10 \/ 100/)
  await go('D1.10')
  assert.match(await text('#draft .score'),/10 \/ 100/)
  for(const [i,v] of [3,144,101,356,48,28.8,1.2,-1.8,15.2].entries())await page.fill('.exam [name=q'+i+']',String(v))
  await page.click('.exam button')
  assert.match(await text('.lab .verdict'),/9 \/ 9/)
  const dl=page.waitForEvent('download')
  await page.click('.save-md')
  const download=await dl
  assert.match(readFileSync(await download.path(),'utf8'),/例题 X 与 Y 的账本/)
  await go('D1.1')
  assert.equal(await page.inputValue('#draft textarea'),'例题 X 与 Y 的账本')
  await page.goto(base+'/replay.html#case-lost')
  await page.click('.trace-end')
  assert.match(await text('.trace-total'),/200 \+ 0 \+ 300 = 500/)
  await page.click('[data-preset="long"]')
  await page.click('.trace-end')
  assert.match(await text('.trace-total'),/440 \+ 0 \+ 60 = 500/)
  await page.click('.trace-options summary')
  await page.selectOption('.trace-options select[name=symbol]','Y')
  await page.fill('.trace-options input[name=qty]','4')
  await page.click('.trace-options button')
  await page.click('.trace-end')
  assert.match(await text('.trace-total'),/470\.6 \+ 0 \+ 29\.4 = 500/)
  await page.close()
}
async function companionTools(browser,base,lessons){
  const page=watch(await browser.newPage({viewport:{width:1160,height:800},reducedMotion:'reduce'}))
  const lesson=id=>base+'/'+lessons.find(l=>l.id===id).page
  await page.goto(lesson('R1.11'))
  await page.click('.frame-table tr:nth-child(3) .read-step')
  assert.match(await page.innerText('.scene-step'),/^03/)
  await page.selectOption('.speed','2')
  await page.click('.jump-scene')
  assert.equal(await page.locator('.play').getAttribute('aria-pressed'),'true')
  await page.click('.play')
  await page.goto(lesson('R3.5')+'#stop-3')
  assert.equal(await page.locator('.tour-step:visible').getAttribute('id'),'stop-3')
  assert.equal(await page.inputValue('.speed'),'2')
  await page.click('#stop-3 .wrap-code')
  assert.equal(await page.locator('#stop-3 .raw-lines').count(),1)
  await page.click('#stop-3 .wrap-code')
  assert.equal(await page.locator('#stop-3 .raw-lines').count(),0)
  // Deliberately fail clipboard access to exercise keyboard-friendly manual selection.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}))
  const selected=await page.locator('#stop-3 .marked .rs-text').allTextContents()
  await page.click('#stop-3 .copy-text')
  assert.equal(await page.inputValue('#stop-3 .manual-copy'),selected.join('\n'))
  await page.click('.cli-command button')
  assert.match(await page.inputValue('.cli-command .manual-copy'),/^cargo test --locked /)
  await page.evaluate(()=>document.activeElement.blur())
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.lastCopied=s}}}))
  await page.click('#stop-3 .copy-text')
  assert.equal(await page.evaluate(()=>window.lastCopied),selected.join('\n'))
  await page.goto(base+'/glossary.html')
  assert.equal(await page.locator('.definition:visible').count(),183)
  await page.selectOption('#term-group',{label:'读 Rust 与检验设计'})
  assert.equal(await page.locator('.definition:visible').count(),5)
  await page.fill('#word','仓位持仓量余额')
  assert.equal(await page.locator('.term-empty:visible').count(),1)
  await page.click('#all-terms')
  await page.fill('#word','资金费索引')
  assert.ok(await page.locator('.definition:visible').count()>0)
  await page.goto(base+'/review.html#check-S2')
  assert.equal(await page.inputValue('.review-tools select'),'S2')
  assert.equal(await page.locator('.check-pack:visible').count(),1)
  const results=await page.evaluate(()=>{
    const answers=JSON.parse(document.querySelector('#reviews').dataset.answers)
    const problems=[...document.querySelectorAll('.check-question')]
    const out=[]
    for(const [i,entry] of answers.entries()){
      const form=problems[i]
      const field=form.elements.namedItem('guess')
      field.value=entry.choice?String((entry.answer+1)%3):String(entry.answer+100)
      form.requestSubmit()
      if(!form.classList.contains('missed')||form.querySelector('.explain').hidden)out.push('missed '+entry.key)
      field.value=String(entry.answer)
      form.requestSubmit()
      if(!form.classList.contains('correct')||form.querySelector('.explain').hidden)out.push('correct '+entry.key)
    }
    if(!document.querySelector('#review-score').textContent.includes('129 / 129'))out.push('invalid score')
    return out
  })
  assert.deepEqual(results,[])
  await page.selectOption('.review-tools select','P3')
  await page.waitForSelector('#check-P3:visible')
  await page.click('#practice')
  assert.equal(await page.inputValue('#check-P3 input[type=text]'),'')
  await page.click('#check-P3 .check-next')
  await page.waitForSelector('#check-P4:visible')
  await page.goto(base+'/architecture.html')
  for(const width of [1280,375,320]){
    await page.setViewportSize({width,height:810})
    const d=await page.evaluate(w=>{
      const errs=[],root=document.getElementById('network'),all=s=>[...root.querySelectorAll(s)],one=s=>root.querySelector(s)
      const map=one('.map-scroll svg')
      if(map){
        const {width,height}=map.viewBox.baseVal
        for(const line of map.querySelectorAll('text')){
          const {x,y,width:w,height:h}=line.getBBox()
          check(x>=0&&y>=0&&x+w<=width&&y+h<=height,'cropped diagram '+line.textContent)
        }
        const button=one('.enlarge-map'),panel=one('.map-scroll')
        button.click()
        check(button.getAttribute('aria-pressed')==='true'&&panel.scrollWidth>panel.clientWidth,'zoom failure')
        check(document.body.scrollWidth<=innerWidth+1,'zoom overflow')
        button.click()
        check(button.getAttribute('aria-pressed')==='false'&&panel.scrollWidth<=panel.clientWidth+1,'unzoom failure')
      }
      const spec=JSON.parse(root.dataset.map)
      for(const [j,r] of spec.routes.entries()){
        all('[data-route]')[j].click()
        for(const [i,step] of r.steps.entries()){
          all('.path-dots button')[i].click()
          const actual=one('.actor.arriving,.actor.stalled')
          if(!actual||actual.dataset.name!==step.to||one('.actor.sending')?.dataset.name!==step.from||one('.path-task p').textContent!==step.why)errs.push(r.key+' / '+i)
          const path=one('.live-path')
          if(!path||path.getTotalLength()<=4||path.getAttribute('d').includes('NaN'))errs.push(r.key+' edge '+i)
          const boxes=all('.actor').filter(b=>![step.from,step.to].includes(b.dataset.name)).map(b=>({
            left:b.offsetLeft,top:b.offsetTop,right:b.offsetLeft+b.offsetWidth,bottom:b.offsetTop+b.offsetHeight
          }))
          const length=path.getTotalLength()
          for(let pos=0;pos<length;pos+=3){
            const {x,y}=path.getPointAtLength(pos)
            if(boxes.some(box=>x>box.left-1&&x<box.right+1&&y>box.top-1&&y<box.bottom+1)){
              errs.push(w+' '+r.key+' hidden arrow at '+i)
              break
            }
          }
          const clips=all('.actor,.path-choices a').filter(e=>e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)
          if(clips.length||document.body.scrollWidth>innerWidth+1)errs.push(w+' '+r.key+' clip '+i+' '+clips.map(el=>el.innerText).join(' '))
          one('#predict').click()
          if(one('.live-path'))errs.push('answer leaked')
          actual.click()
          if(!one('.path-origin').textContent.includes('选对了'))errs.push('wrong guess')
          one('#predict').click()
        }
      }
      return errs
    },width)
    assert.deepEqual(d,[])
  }
  await page.click('.path-play')
  await page.click('.path-play')
  await page.click('#path-cells summary')
  await page.click('[data-path=cells][data-stop="2"]')
  assert.equal(await page.locator('path.failed-hop').count(),1)
  await page.close()
}


async function motionAndFallback(browser,base,lessons){
  const url=id=>base+'/'+lessons.find(l=>l.id===id).page
  const page=watch(await browser.newPage({viewport:{width:1150,height:820},reducedMotion:'no-preference'}))
  await page.goto(url('F1.1'))
  await page.evaluate(()=>document.fonts.ready)
  await page.selectOption('.speed','2')
  // A unit must move through at least one intermediate position on its way to the buyer.
  const result=await page.evaluate(async ()=>{
    const node=document.querySelector('.sweep-atom')
    const pixel=()=>node.getBoundingClientRect().left
    const at=pixel()
    document.querySelector('.next').click()
    const transition=node.getAnimations().find(a=>a.transitionProperty==='left')
    if(!transition)return null
    transition.pause()
    transition.currentTime=transition.effect.getTiming().duration/2
    const mid=pixel()
    transition.finish()
    return {at,mid,end:pixel(),count:document.querySelectorAll('.sweep-atom.taken').length}
  })
  assert.ok(result&&result.at<result.mid&&result.mid<result.end&&result.count===2)
  await page.click('.play')
  await page.waitForFunction(()=>document.querySelector('.scene-step').textContent==='03 / 04')
  assert.equal(await page.locator('.sweep-atom.taken').count(),3)
  await page.waitForFunction(()=>document.querySelector('.play').textContent==='重播')
  await page.click('.play')
  assert.equal(await page.locator('.sweep-atom.taken').count(),0)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('.play').getAttribute('aria-pressed'),'false')
  assert.equal(await page.locator('.sweep-atom.taken').count(),2)
  await page.click('.play')
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
  await page.waitForFunction(()=>document.querySelector('.play').getAttribute('aria-pressed')==='false')
  await page.goto(url('P4.1'))
  const curve=await page.evaluate(()=>{
    const curtain=document.querySelector('.curtain')
    const coord=()=>new DOMMatrix(getComputedStyle(curtain).transform).e
    const at=coord()
    document.querySelectorAll('.dot')[2].click()
    const transition=curtain.getAnimations().find(a=>a.transitionProperty==='transform')
    if(!transition)return null
    transition.pause()
    transition.currentTime=transition.effect.getTiming().duration/2
    const mid=coord()
    transition.finish()
    const end=coord()
    document.querySelector('.back').click()
    curtain.getAnimations().forEach(a=>a.finish())
    return {at,mid,end,back:coord()}
  })
  assert.ok(curve&&curve.at<curve.mid&&curve.mid<curve.end&&curve.at<curve.back&&curve.back<curve.end,JSON.stringify(curve))
  await page.goto(base+'/architecture.html#path-lost')
  await page.waitForSelector('.live-path',{state:'attached'})
  await page.click('.path-next')
  const dist=await page.evaluate(()=>{
    const svg=document.querySelector('.actor-board svg')
    const line=svg.querySelector('.live-path'),dot=svg.querySelector('.path-bead')
    const animation=dot.querySelector('animateMotion')
    svg.pauseAnimations()
    const t=svg.getCurrentTime()
    svg.setCurrentTime(t+.9)
    const point=line.getPointAtLength(line.getTotalLength()*(line.hasAttribute('stroke-dasharray') ? .5 : 1))
    return [Math.hypot(dot.getCTM().e-point.x,dot.getCTM().f-point.y),animation.getAttribute('dur')]
  })
  assert.ok(dist[0]<1)
  assert.equal(dist[1],'.72s')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.click('.path-next')
  assert.equal(await page.locator('.path-bead').count(),0)
  await page.close()
  const paper=watch(await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:720}}))
  await paper.goto(url('F1.1'))
  assert.equal(await paper.locator('.no-script:visible').count(),1)
  assert.equal(await paper.locator('.player:visible').count(),0)
  assert.equal(await paper.locator('article tbody tr:visible').count(),4)
  await paper.click('.quiz:first-of-type summary')
  assert.ok(await paper.locator('.quiz .answer:visible').count())
  await paper.goto(url('R2.14'))
  assert.ok(await paper.locator('.tour-step:visible .marked').count()>4)
  await paper.goto(base+'/review.html')
  assert.equal(await paper.locator('noscript details').count(),129)
  await paper.locator('noscript details summary').first().click()
  assert.ok(await paper.locator('noscript details p:visible').count())
  await paper.close()
}

async function acceptance(browser,base){
  const page=watch(await browser.newPage({viewport:{width:1280,height:890},reducedMotion:'reduce'}))
  await page.goto(base+'/design/acceptance.html#plan-spot')
  assert.equal(await page.locator('[data-bench][aria-current=page]').getAttribute('data-bench'),'spot')
  const valid=[[1,2,0,1],[2,1,2,0],[0,2,1,1],[1,0,1,2],[1,2,1,0]]
  for(const width of [1280,375,320]){
    await page.setViewportSize({width,height:810})
    const errors=await page.evaluate(valid=>{
      const all=s=>Array.from(document.querySelectorAll(s)),one=s=>document.querySelector(s)
      const err=[]
      const go=(el,k)=>{el.value=k;el.dispatchEvent(new Event('change'))}
      const report=(v,name)=>{if(!v)err.push(name)}
      for(const [k,b] of all('[data-bench]').entries()){
        b.click()
        one('.policy-reset').click()
        for(const [n,c] of all('.case-btn').entries()){
          c.click()
          const model=DesignPolicies.parts[k]
          const result=DesignPolicies.verify(model,model.start).rows[n]
          report(one('.proof-input').textContent===result.input,'wrong case')
          if(result.miss>=0)report(one('.proof-title').textContent.endsWith(model.labels[result.miss]),'first miss')
          for(const [j,f] of all('.proof-steps button').entries()){
            f.click()
            const [a,w]=all('.split-proof strong').map(x=>x.textContent)
            report(a===result.frames[j].actual&&w===result.frames[j].expected,'mismatch')
            const clipped=all('.split-proof div,.pick-list,.policy-frame,.proof-input,.policy-buttons,.policy-nav,.proof-cases button').filter(x=>x.scrollWidth>x.clientWidth+2)
            report(!clipped.length&&document.body.scrollWidth<=innerWidth+1,innerWidth+' '+k+' '+n+' '+j+' clip '+clipped.map(x=>x.className))
          }
          if(result.miss>=0)one('.first-miss').click()
        }
        for(const [i,x] of all('.pick-list select').entries())go(x,valid[k][i])
        report(one('.group-result').textContent==='6 / 6 通过','invalid tally')
        one('.policy-reset').click()
        report(one('.group-result').textContent!=='6 / 6 通过','reset')
        one('.policy-undo').click()
        report(one('.group-result').textContent==='6 / 6 通过','undo')
      }
      return [...new Set(err)]
    },valid)
    assert.deepEqual(errors,[])
  }
  await page.reload()
  assert.match(await page.innerText('.overall'),/30 \/ 30/)
  const file=page.waitForEvent('download')
  await page.click('.policy-export')
  assert.match(readFileSync(await (await file).path(),'utf8'),/已通过 30 \/ 30/)
  await page.click('#plan-position summary')
  await page.click('[data-fixture=position][data-row="3"]')
  assert.match(await page.innerText('.proof-input'),/按 90 卖 5/)
  await page.click('.bench-next')
  await page.click('.bench-back')
  await page.click('.bench-play')
  await page.click('.bench-play')
  await page.click('.to-picks')
  await page.click('.to-results')
  await page.click('.policy-draft')
  assert.equal(await page.locator('body').getAttribute('data-id'),'D1.6')
  await page.click('.studio a[href*="acceptance"]')
  assert.equal(await page.locator('[data-bench][aria-current=page]').getAttribute('data-bench'),'risk')
  await page.click('.proof-lesson')
  assert.equal(await page.locator('body').getAttribute('data-id'),'P4.1')
  await page.close()
}


async function records(browser,base,lessons){
  const context=await browser.newContext({reducedMotion:'reduce'})
  const first=watch(await context.newPage())
  const other=watch(await context.newPage())
  const url=id=>base+'/'+lessons.find(l=>l.id===id).page
  await first.goto(url('F1.1'))
  await other.goto(url('F1.2'))
  await first.click('.complete')
  await other.click('.complete')
  await first.waitForFunction(()=>document.getElementById('progress').textContent.includes('已学 2 /'))
  await other.close()
  await first.goto(url('D1.1'))
  await first.fill('#draft textarea','我的第 1 份设计 <strong>笔记</strong>')
  await first.check('#draft [name=primary]')
  await first.selectOption('.speed','2')
  await first.goto(base+'/review.html#check-F1')
  await first.fill('#check-F1 input[type=text]','55')
  await first.click('#check-F1 button[type=submit]')
  await first.goto(base+'/learning_roadmap.html#study')
  assert.match(await first.innerText('.study-info'),/待复习 1 题/)
  assert.match(await first.innerText('.study-suggestions'),/回看错题相关课 F1\.1/)
  const download=first.waitForEvent('download')
  await first.click('.study-save')
  const buffer=readFileSync(await (await download).path())
  const saved=JSON.parse(buffer.toString('utf8'))
  assert.deepEqual(saved.done,['F1.1','F1.2'])
  assert.equal(saved.drafts[0].primary,true)
  assert.equal(saved.speed,'2')
  assert.equal(saved.answers['F1-1'],'55')
  await context.close()
  const second=watch(await browser.newPage({reducedMotion:'reduce',viewport:{width:320,height:740},colorScheme:'dark'}))
  await second.goto(base+'/learning_roadmap.html#study')
  const load=async data=>{
    const chooser=second.waitForEvent('filechooser')
    await second.click('.study-load')
    await (await chooser).setFiles({name:'备份.json',mimeType:'application/json',buffer:data})
  }
  await load(Buffer.from('not json'))
  await second.waitForFunction(()=>document.querySelector('.backup-note').textContent.includes('格式有误'))
  assert.equal(await second.locator('.confirm-merge:visible').count(),0)
  await load(buffer)
  await second.waitForSelector('.confirm-merge:visible')
  assert.match(await second.innerText('.backup-note'),/2 课已完成/)
  assert.match(await second.innerText('.progress-text'),/已学 0 /)
  await second.click('.cancel-merge')
  assert.equal(await second.locator('.confirm-merge:visible').count(),0)
  await load(buffer)
  await second.click('.confirm-merge')
  assert.match(await second.innerText('.progress-text'),/已学 2 /)
  assert.match(await second.innerText('.study-info'),/已写设计稿 1 /)
  assert.match(await second.innerText('#F1 summary'),/2 \/ 6 课/)
  assert.ok(await second.evaluate(()=>document.body.scrollWidth<=innerWidth))
  assert.equal(await second.locator('.done').count(),2)
  await second.locator('.study-suggestions a').nth(2).click()
  await second.waitForURL('**/review.html#check-F1',{waitUntil:'load'})
  assert.equal(await second.inputValue('#check-F1 input[type=text]'),'55')
  await second.goto(url('D1.1')+'#draft')
  assert.equal(await second.inputValue('#draft textarea'),'我的第 1 份设计 <strong>笔记</strong>')
  assert.equal(await second.inputValue('.speed'),'2')
  assert.equal(await second.locator('#draft [name=primary]').isChecked(),true)
  await second.close()
}
async function derivatives(browser,base,lessons) {
  const page=watch(await browser.newPage({reducedMotion:'reduce',viewport:{width:1280,height:850}}))
  const text=sel=>page.locator(sel).first().innerText()
  const url=id=>base+'/'+lessons.find(x=>x.id===id).page
  const current=async id=>page.waitForSelector('body[data-id="'+id+'"] .brand')
  const fit=async (name,selector)=>{
    const problems=await page.evaluate(async s=>{
      await document.fonts.ready
      const errors=[]
      if(document.body.scrollWidth>innerWidth)errors.push('body')
      for(const el of document.querySelectorAll(s)){
        if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)errors.push(el.className+' '+el.scrollWidth+'>'+el.clientWidth)
        if(/NaN|undefined|Infinity/.test(el.textContent))errors.push('bad value in '+el.className)
      }
      return errors
    },selector)
    assert.deepEqual(problems,[],name+' '+page.viewportSize().width+'px '+problems.join(', '))
  }
  const paired='.due-paper,.due-value,.due-samples,.due-ledger,.due-bar,.due-modes,.due-fine'
  const incident='.fault-nav,.fault-display,.fault-ledgers,.fault-actions,.fault-report,.fault-half,.fault-decision,.fault-links'
  for(const width of [1280,900,782,375,320]){
    await page.setViewportSize({width,height:815})
    await page.emulateMedia({colorScheme:width<400?'dark':'light'})
    await page.goto(base+'/learning_roadmap.html#track-O')
    await fit('home','.product-shortcuts')
    assert.equal(await page.locator('.product-shortcuts a').count(),6)
    await page.click('#track-O .product-shortcuts a:first-child')
    await current('O1.1')
    await page.click('.practice a[href*="expiry.html"]')
    await current('expiry')
    assert.equal(await text('.due-option .due-value strong'),'−200')
    assert.equal(await text('.due-coin .due-value strong'),'+0.00098039')
    await fit('expiry',paired)
    await page.click('[data-example="4"]')
    assert.equal(await text('.due-option .due-value strong'),'+2071')
    assert.equal(await text('.due-coin .due-value strong'),'+0.009955')
    await page.click('[data-key="usd"][data-pick="true"]')
    assert.equal(await text('.due-coin .due-value strong'),'+248.88')
    await page.locator('#change-move').press('ArrowLeft')
    assert.equal(await text('#price-move'),'+24%')
    await page.click('[data-pick="put"]')
    await page.click('[data-pick="sell"]')
    await page.click('[data-pick="short"]')
    await page.locator('#change-premium').press('End')
    await page.locator('#change-k').press('End')
    await page.locator('#change-move').press('Home')
    assert.equal(await text('.due-option .due-value strong'),'−3050')
    await fit('changed',paired)
    await page.click('.due-reset')
    await page.locator('.due-chart svg').last().scrollIntoViewIfNeeded()
    const [start,end]=await page.locator('.due-chart svg').last().evaluate(svg=>[125,365].map(x=>{
      const pt=new DOMPoint(x,80).matrixTransform(svg.getScreenCTM())
      return {x:pt.x,y:pt.y}
    }))
    await page.mouse.move(start.x,start.y)
    await page.mouse.down()
    await page.mouse.move(end.x,end.y,{steps:5})
    await page.mouse.up()
    assert.equal(await text('#price-move'),'+20%')
    assert.equal(await text('.due-option .due-value strong'),'+1600')
    assert.equal(await text('.due-coin .due-value strong'),'+0.00833333')
    await page.click('.due-reset')
    await page.click('.due-go')
    assert.equal(await text('#price-move'),'−30%')
    if(width===1280)await page.waitForFunction(()=>document.querySelector('#change-move').value==='-20')
    await page.click('.due-go')
    assert.equal(await text('.due-go'),'播放涨跌')
    await page.goto(base+'/recovery.html#fault-lock')
    assert.equal(await page.locator('[data-fault][aria-current=page]').getAttribute('data-fault'),'lock')
    await fit('recovery',incident)
    await page.click('.fault-play')
    assert.equal(await text('.fault-play'),'暂停')
    await page.click('.fault-play')
    const checked=await page.evaluate(()=>{
      const one=s=>document.querySelector(s),click=s=>one(s).click()
      let decisions=0,frames=0
      for(const c of RecoveryLab.cases){
        click('[data-fault="'+c.key+'"]')
        if(location.hash!=='#fault-'+c.key)throw Error('missing fault URL')
        const check=(ok,what)=>{if(!ok)throw Error(c.key+' '+what)}
        check(one('.fault-links').children.length===c.links.length+1,'links')
        for(const [i,r] of c.steps.entries()){
          check(one('.fault-report h2').textContent===r.name,'step '+i)
          for(const half of ['coin','option']){
            const values=[...document.querySelectorAll('.fault-'+half+' dd')].map(n=>n.textContent)
            check(values.join('|')===r[half].join('|'),'values '+i)
          }
          frames++
          if(r.decision){
            const choose=j=>click('[data-choice="'+j+'"]')
            choose((r.decision.correct+1)%r.decision.answers.length)
            check(one('.fault-tip').textContent.startsWith('再试一次'),'mistake')
            check(one('.fault-play').disabled&&one('.fault-next').disabled,'blocked')
            click('.fault-next')
            check(one('.fault-report h2').textContent===r.name,'no early movement')
            choose(r.decision.correct)
            check(!one('.fault-next').disabled&&one('.fault-tip').textContent.startsWith('判断正确'),'retry')
            decisions++
          }
          if(i+1<c.steps.length)click('.fault-next')
        }
        click('.fault-prev')
        click('.fault-next')
        check(one('.fault-actions output').textContent==='判断 2 / 2','count')
        check(one('.fault-next').disabled,'done')
      }
      click('[data-fault="unbound"]')
      if(one('.fault-actions output').textContent!=='判断 2 / 2')throw Error('lost progress')
      click('.fault-reset')
      if(one('.fault-actions output').textContent!=='判断 0 / 2')throw Error('reset')
      click('.fault-next')
      click('.fault-next')
      return {decisions,frames}
    })
    assert.deepEqual(checked,{decisions:12,frames:32})
    await fit('decision',incident)
    await page.locator('.fault-links a').filter({hasText:'R4.19'}).click()
    await current('R4.19')
    await page.click('.practice a[href*="fault-unbound"]')
    assert.equal(await page.locator('[data-fault][aria-current=page]').getAttribute('data-fault'),'unbound')
  }
  for(const [chapter,label,numbers] of [
    ['O9','期权',[550,121,56,120,363,50,328,180,510,390]],
    ['C9','交割',[.06,.015,.00003,.003006,.012,.000024,-.002,.000025,.037951,.041951]]
  ]){
    await page.goto(url(chapter+'.1'))
    assert.equal(await page.inputValue('#draft textarea'),'')
    await page.fill('#draft textarea',label+'分批结算的恢复凭据')
    await page.check('#draft [name=primary]')
    await page.check('#draft [name=extra]')
    assert.match(await text('#draft .score'),/20 \/ 100/)
    await page.goto(url(chapter+'.3'))
    await page.locator('.preset').first().click()
    assert.doesNotMatch(await text('.desk-tools output'),/^0 \/ 0/)
    await page.goto(url(chapter+'.5'))
    assert.match(await text('#draft .score'),/20 \/ 100/)
    for(const [i,v] of numbers.entries())await page.fill('.exam [name=q'+i+']',String(i?v:0))
    await page.click('.exam button')
    assert.match(await text('.lab .verdict'),/9 \/ 10/)
    await page.fill('.exam [name=q0]',String(numbers[0]))
    await page.click('.exam button')
    assert.match(await text('.lab .verdict'),/10 \/ 10/)
    const download=page.waitForEvent('download')
    await page.click('.save-md')
    const data=readFileSync(await (await download).path(),'utf8')
    assert.ok(data.includes('我的'+label+'服务设计稿')&&data.includes(label+'分批结算的恢复凭据'))
    assert.ok(!data.includes((chapter==='O9'?'交割':'期权')+'分批结算的恢复凭据'))
  }
  await page.goto(url('O9.1'))
  assert.equal(await page.inputValue('#draft textarea'),'期权分批结算的恢复凭据')
  await page.goto(url('O1.1'))
  const ticket=()=>page.locator('.numbers strong').allTextContents()
  await page.fill('#lab-opTicket-qty','3')
  assert.deepEqual(await ticket(),['300','1200','0'])
  await page.fill('#lab-opTicket-p','4.5')
  assert.deepEqual(await ticket(),['300','1350','余额不足'])
  await page.click('.field [data-value="10"]')
  assert.deepEqual(await ticket(),['30','135','1065'])
  await page.goto(url('O4.4'))
  const precise='#lab-opFloors-loss'
  await page.fill(precise,'2000.1')
  await page.fill('#lab-opFloors-qty','3')
  assert.deepEqual(await ticket(),['6603','4803','6601'])
  for(const value of ['4000.1','2000.15','-1','']){
    await page.fill(precise,value)
    assert.equal(await page.getAttribute(precise,'aria-invalid'),'true')
    assert.match(await text('.input-hint'),/步长 0.1。当前仍按 2000.1/)
    assert.equal(await page.inputValue('.field [type=range][name=loss]'),'2000.1')
    assert.deepEqual(await ticket(),['6603','4803','6601'])
    await page.press(precise,'Escape')
    assert.equal(await page.inputValue(precise),'2000.1')
  }
  await page.click('.reset')
  assert.equal(await page.inputValue(precise),'1747.5')
  assert.deepEqual(await ticket(),['2200','1398','2200'])

  await page.goto(url('O2.3'))
  const weights=()=>page.locator('.bell-text strong').allTextContents()
  assert.deepEqual(await weights(),['0.636831','0.559618'])
  const positions=()=>page.locator('.bell-cut').evaluateAll(lines=>lines.map(l=>l.getCTM().e))
  const start=await positions()
  await page.fill('#lab-opBS-s','110')
  assert.ok((await positions()).every((x,i)=>x>start[i]))
  await page.fill('#lab-opBS-s','100')
  await page.click('.field [data-value="put"]')
  assert.deepEqual(await weights(),['0.363169','0.440382'])
  assert.match(await text('.figure-conclusion'),/看跌先算行权项/)
  await page.fill('#lab-opBS-s','125')
  await page.fill('#lab-opBS-k','80')
  await page.fill('#lab-opBS-v','5')
  assert.match(await text('.figure-conclusion'),/靠边显示/)
  await fit('normal weights','.bell-text,.bell-half,.lab-figure')
  await page.goto(url('C2.5'))
  const widths=()=>page.locator('.basis-track').evaluateAll(tracks=>tracks.map(t=>[...t.children].reduce((n,e)=>n+e.getBoundingClientRect().width,0)))
  const bars=await widths()
  assert.ok(Math.abs(bars[0]-bars[1])<.1&&bars[1]>bars[2]&&Math.abs(bars[3]-bars[1])<.1)
  await page.fill('#lab-coinAverage-exit','40000')
  assert.match(await text('.figure-conclusion'),/0\.03333333 BTC/)
  assert.match(await text('.basis-figure'),/少记 0\.003333333/)
  await page.fill('#lab-coinAverage-second','20000')
  assert.match(await text('.basis-figure'),/重合/)
  assert.ok((await widths()).slice(0,3).every((x,i,a)=>Math.abs(x-a[0])<.1))
  await fit('combined costs','.basis-value,.lab-figure')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(url('O2.3'))
  const cutoff=await page.evaluate(()=>{
    const read=()=>document.querySelector('.bell-cut').getCTM().e
    const first=read()
    document.querySelector('[data-value="put"]').click()
    const line=document.querySelector('.bell-cut')
    const animation=line.getAnimations().find(a=>a.transitionProperty==='transform')
    if(!animation)return []
    animation.pause()
    animation.currentTime=animation.effect.getTiming().duration/2
    const midway=read()
    animation.finish()
    return [first,midway,read()]
  })
  assert.ok(cutoff[0]>cutoff[1]&&cutoff[1]>cutoff[2],'normal cutoff moves smoothly')
  await page.goto(url('O1.6'))
  const movement=await page.evaluate(async()=>{
    const pos=()=>+document.querySelector('.x-curve .x-pt0').getAttribute('cx')
    const a=pos()
    document.querySelector('.player .next').click()
    const b=pos()
    await new Promise(r=>setTimeout(r,950))
    return [a,b,pos()]
  })
  assert.ok(movement[0]===movement[1]&&movement[1]<movement[2],'animated movement')
  await page.close()
  const paper=watch(await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:680}}))
  await paper.goto(base+'/expiry.html')
  assert.match(await paper.innerText('#manual'),/权利金/)
  await paper.goto(base+'/recovery.html')
  assert.equal(await paper.locator('#ledger-notes>details').count(),6)
  await paper.click('#fault-unbound>summary')
  await paper.locator('#fault-unbound .quiz summary').first().click()
  assert.match(await paper.innerText('#fault-unbound'),/正确/)
  await paper.close()
}

async function main(){
  const {start}=await import('../server.mjs'),{collect}=await import('../build.mjs')
  const server=start(0)
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port,lessons=collect()
  let browser
  try{
    browser=await launch()
    if(!process.argv.includes('--quick')){
      const sizes=[{width:1280,height:900},{width:375,height:820}]
      if(process.argv.includes('--narrow'))sizes.push({width:320,height:680})
      await Promise.all(sizes.map(async viewport=>{
        const p=watch(await browser.newPage({viewport,reducedMotion:'reduce',colorScheme:viewport.width<380?'dark':'light'}))
        await scan(p,base,lessons)
        await p.close()
      }))
    }
    await derivatives(browser,base,lessons)
    await interactions(browser,base,lessons)
    await companionTools(browser,base,lessons)
    await motionAndFallback(browser,base,lessons)
    await acceptance(browser,base)
    await records(browser,base,lessons)
  }finally{
    if(browser)await browser.close()
    server.close()
    server.closeAllConnections?.()
    if(diagnostic.length)console.error(diagnostic.join('\n'))
  }
  assert.equal(diagnostic.length,0,'see browser diagnostics')
  console.log('Browser checks passed',metrics)
}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1})
module.exports={launch,watch,diagnostic}
