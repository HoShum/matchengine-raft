// Lab controls are built from the same bounded parameter definitions exercised in Node.
window.mountLab = function mountLab(el,models) {
  'use strict'
  if(el.dataset.lab==='defense')return globalThis.DesignStudio.mountDefense(el)
  if (globalThis.TradingDesks?.[el.dataset.lab])return window.mountDesk(el,globalThis.TradingDesks[el.dataset.lab])
  const def=models[el.dataset.lab]
  if(!def)throw new Error('找不到实验 '+el.dataset.lab)
  const ui=el.querySelector('.lab-ui')
  const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const values={}
  ui.innerHTML='<div class="lab-header"><h3>'+esc(def.title)+'</h3><button class="reset" type="button">还原</button></div><div class="fields"></div><div class="result" aria-live="polite"></div>'
  const fields=ui.querySelector('.fields'),output=ui.querySelector('.result')
  const illustrate=globalThis.LessonScenes?.labIllustrations?.[el.dataset.lab]?.(fields)
  function render(){
    const result=def.run(values)
    illustrate?.(values,result)
    const {metrics,note,columns,rows,bars}=result
    output.innerHTML='<div class="numbers">'+Object.entries(metrics).map(([name,val])=>'<div>'+esc(name)+'<strong>'+esc(val)+'</strong></div>').join('')+'</div>'+
      (bars.length?'<div class="bars">'+bars.map(([label,x,max])=>'<div><span>'+esc(label)+'</span><i><b class="'+(x<0?'neg':'')+'" style="--size:'+Math.min(1,Math.abs(x)/(max||1))+'"></b></i><strong>'+esc(x)+'</strong></div>').join('')+'</div>':'')+
      (columns.length?'<div class="table"><table><thead><tr>'+columns.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((s,i)=>'<td data-label="'+esc(columns[i])+'">'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+
      '<p class="verdict">'+esc(note)+'</p>'
  }
  function reset(){
    fields.replaceChildren()
    for(const f of def.fields){
      const field=document.createElement('div')
      field.className='field'
      values[f.name]=f.value
      if(f.options){
        field.innerHTML='<div class="flabel">'+esc(f.label)+'</div><div class="options" role="group" aria-label="'+esc(f.label)+'"></div>'
        for(const [key,label] of Object.entries(f.options)){
          const btn=document.createElement('button')
          btn.type='button'
          btn.textContent=label
          btn.dataset.value=key
          btn.setAttribute('aria-pressed',String(key===f.value))
          btn.onclick=()=>{
            values[f.name]=key
            field.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
            render()
          }
          field.lastChild.append(btn)
        }
      }else{
        const id='lab-'+el.dataset.lab+'-'+f.name
        const bounds='min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+f.value+'"'
        // Keep the last valid result while a learner types, including intermediate
        // negatives or decimals. The range input uses the same grid as the editor.
        field.innerHTML='<div class="flabel precise"><label for="'+id+'">'+esc(f.label)+'</label>'+
          '<input id="'+id+'" aria-describedby="'+id+'-hint" type="number" required '+bounds+'></div>'+
          '<input aria-label="'+esc(f.label)+' · 滑块" type="range" name="'+f.name+'" '+bounds+'>'+
          '<small id="'+id+'-hint" class="input-hint" aria-live="polite"></small>'
        const slider=field.querySelector('[type=range]'),editor=field.querySelector('[type=number]')
        const hint=field.querySelector('.input-hint')
        const sync=()=>{
          editor.value=slider.value
          editor.removeAttribute('aria-invalid')
          hint.textContent=''
        }
        slider.oninput=()=>{
          values[f.name]=slider.valueAsNumber
          sync()
          render()
        }
        editor.oninput=()=>{
          if(!editor.validity.valid||!Number.isFinite(editor.valueAsNumber)){
            editor.setAttribute('aria-invalid','true')
            hint.textContent='请输入 '+f.min+' 至 '+f.max+'，步长 '+f.step+'。当前仍按 '+slider.value+' 计算。'
            return
          }
          editor.removeAttribute('aria-invalid')
          hint.textContent=''
          slider.value=editor.value
          values[f.name]=slider.valueAsNumber
          render()
        }
        editor.onkeydown=e=>{
          if(e.key==='Escape'){
            e.stopPropagation()
            sync()
          }
        }
      }
      fields.append(field)
    }
    render()
  }
  ui.querySelector('.reset').onclick=reset
  reset()
}

window.mountDesk=function mountDesk(el,desk){
  'use strict'
  const ui=el.querySelector('.lab-ui')
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  let history=[],index=0
  ui.innerHTML='<div class="lab-header"><h3>'+esc(desk.title)+'</h3><button type="button" class="preset">'+esc(desk.preset)+'</button></div>'+
    '<form class="desk">'+desk.fields.map(([k,label,opts,max,val,step])=>'<label>'+esc(label)+(Array.isArray(opts)?'<select name="'+k+'">'+opts.map(o=>'<option>'+esc(o)+'</option>').join('')+'</select>':'<input required type="number" name="'+k+'" min="'+opts+'" max="'+max+'" value="'+val+'" step="'+(step||1)+'">')+'</label>').join('')+'<button type="submit">提交操作</button></form>'+
    '<div class="desk-tools"><button class="undo">← 上一步</button><output></output><button class="redo">下一步 →</button><button class="clear">清空</button></div><div class="history"></div><div class="result" aria-live="polite"></div>'
  const one=q=>ui.querySelector(q),form=one('form')
  function get(){
    return Object.fromEntries([...form.querySelectorAll('input,select')].map(f=>[f.name,f.type==='number'?f.valueAsNumber:f.value]))
  }
  function adjust(){
    const hidden=desk.hide(get())
    for(const f of form.querySelectorAll('select,input'))f.disabled=f.parentElement.hidden=hidden.includes(f.name)
  }
  function render(){
    const state=history.slice(0,index).reduce(desk.apply,desk.start())
    const {metrics,tables}=desk.view(state)
    one('.result').innerHTML='<p class="verdict">'+esc(state.report)+'</p><div class="numbers">'+Object.entries(metrics).map(([k,v])=>'<div>'+esc(k)+'<strong>'+esc(v)+'</strong></div>').join('')+'</div>'+
      tables.map(([name,cols,rows])=>'<h4>'+esc(name)+'</h4>'+(rows.length?'<div class="table"><table><thead><tr>'+cols.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(d=>'<td>'+esc(d)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="empty-row">暂无记录</p>')).join('')
    one('output').textContent=index+' / '+history.length
    one('.undo').disabled=!index
    one('.redo').disabled=index===history.length
    one('.clear').disabled=history.length===0
    one('.history').innerHTML=history.map((c,i)=>'<button type="button" aria-pressed="'+(index===i+1)+'">'+(i+1)+' · '+esc(desk.describe(c))+'</button>').join('')
    one('.history').querySelectorAll('button').forEach((b,i)=>{b.onclick=()=>{index=i+1;render()}})
    one('[type=submit]').disabled=index>=200
    one('[type=submit]').textContent=index>=200?'已达 200 步':index<history.length?'从这里改写后续':'提交操作'
  }
  form.onchange=adjust
  form.onsubmit=event=>{
    event.preventDefault()
    if(index>=200)return
    history=history.slice(0,index)
    history.push(desk.parse(get()))
    index++
    render()
  }
  one('.preset').onclick=()=>{history=desk.example.slice();index=history.length;render()}
  one('.clear').onclick=()=>{history=[];index=0;render()}
  one('.undo').onclick=()=>{index--;render()}
  one('.redo').onclick=()=>{index++;render()}
  adjust()
  render()
}
