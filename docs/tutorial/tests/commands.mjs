// Run precisely the locked Cargo filters printed in the source walkthroughs.
// No shell or general-purpose snippet evaluation. Requires the full repository.
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collect, root } from '../build.mjs'

export function walkCommands(lessons){
  const cases=new Map()
  for(const {source,id} of lessons)for(const m of source.matchAll(/^\x60(cargo test [^\x60\n]+)\x60$/gm)){
    if(!/^cargo test --locked --manifest-path (?:match_engine|ledger|perp_ledger|options_ledger|delivery_ledger|order_system)\/Cargo\.toml (?:--lib|--(?:test|bin) [\w-]+) \w+$/.test(m[1]))throw Error(id+' 检查命令格式')
    if(!cases.has(m[1]))cases.set(m[1],[])
    cases.get(m[1]).push(id)
  }
  return cases
}

export function verifyCommand(command,output){
  const filter=command.split(' ').at(-1)
  const hits=output.split('\n').filter(s=>s.startsWith('test ')&&s.includes(filter)&&s.trim().endsWith(' ... ok'))
  if(!hits.length||!/test result: ok\. [1-9]\d* passed/.test(output))throw Error('没有运行通过的匹配测试 '+command)
  return hits.length
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const cases=walkCommands(collect()),env={MATCHENGINE_TEST_TIMEOUT_SCALE:'2',...process.env}
  let passed=0,n=0
  for(const [command,ids] of cases){
    console.log('['+(++n)+'/'+cases.size+'] '+ids.join(', ')+' '+command)
    const result=spawnSync('cargo',command.split(' ').slice(1),{cwd:resolve(root,'../..'),env,encoding:'utf8',maxBuffer:16*1024*1024})
    if(result.error)throw result.error
    if(result.status!==0)throw Error(result.stderr+'\n'+result.stdout)
    try{passed+=verifyCommand(command,result.stdout)}
    catch(error){console.error(result.stdout);throw error}
  }
  console.log('已核验 '+cases.size+' 条命令，累计 '+passed+' 次匹配测试通过。')
}
