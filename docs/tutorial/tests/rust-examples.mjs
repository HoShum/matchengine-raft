// Use each product's own dependency graph. The default perp build includes the spot ledger and engine.
// Build tests outside Cargo's source tree. Only the temporary directory created here is removed.
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url))
const cwd=resolve(here,'../../..')
const env={CARGO_PROFILE_DEV_DEBUG:'0',...process.env}
function run(bin,args,json=false){
  const r=spawnSync(bin,args,{cwd,env,stdio:json?['ignore','pipe','inherit']:'inherit',encoding:'utf8',maxBuffer:96*1024*1024})
  if(r.error)throw r.error
  if(r.status!==0){
    if(json)for(const s of r.stdout.split('\n').filter(Boolean)){
      const diagnostic=JSON.parse(s).message?.rendered
      if(diagnostic)process.stderr.write(diagnostic)
    }
    throw Error(bin+' 未通过')
  }
  return r.stdout
}
const libs=new Map()
const worker=process.argv.includes('--worker')
const extra=['options','delivery'].filter(key=>process.argv.includes('--'+key))
if(extra.length>1||(extra.length&&worker))throw Error('每次选择一个服务或 --worker')
const product=extra[0]||'perp'
const required=extra.length?['matchengine_'+product+'_ledger','matchengine_raft']:['matchengine_perp_ledger','matchengine_ledger','matchengine_raft','futures','openraft','tokio']
if(worker)required.push('serde_json')
const result=run('cargo',['build','--lib',...(worker?['--bin','perp-funding']:[]),'--locked','--manifest-path',product+'_ledger/Cargo.toml','--message-format=json'],true)
for(const line of result.split('\n').filter(Boolean)){
  const o=JSON.parse(line),path=o.filenames?.find(f=>f.endsWith('.rlib'))
  if(worker&&o.target?.name==='perp-funding'&&o.executable) env.COURSE_WORKER=o.executable
  if(o.reason==='compiler-artifact'&&path&&required.includes(o.target.name))libs.set(o.target.name,path)
}
if(worker&&!env.COURSE_WORKER)throw Error('未找到 perp-funding')
for(const lib of required)if(!libs.has(lib))throw Error('未在本次构建中找到 '+lib)
const args=['--edition=2024','--test',...(worker?['--cfg','course_worker']:[]),'-L','dependency='+dirname(libs.get('matchengine_raft')),...[...libs].flatMap(([name,path])=>['--extern',name+'='+path])]
const tmp=mkdtempSync(join(tmpdir(),'matching-course-'))
env.COURSE_TMPDIR=tmp
try{
  for(const name of extra.length?extra:['engine','spot','perp']){
    const binary=join(tmp,name+(process.platform==='win32'?'.exe':''))
    run('rustc',[...args,join(here,name+'_examples.rs'),'-o',binary])
    run(binary,['--nocapture'])
  }
}finally{rmSync(tmp,{recursive:true,force:true})}
