// npm run bundle -- [course.html] [--zip]. Only the optional ZIP needs Python 3.
import {readFileSync,writeFileSync,existsSync,readdirSync,mkdirSync,lstatSync} from 'node:fs'
import {dirname,resolve,extname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {build,root,collect,evidence,labArticles} from './build.mjs'
import {revision} from './course.mjs'
const repo=resolve(root,'../..'),prefix='docs/tutorial/'
const text=file=>readFileSync(resolve(root,file),'utf8')
const read=file=>readFileSync(resolve(repo,file),'utf8')
const aux=['learning_roadmap','glossary','architecture','review','replay','expiry','recovery']
const filesOf=(path,pattern)=>readdirSync(resolve(root,path),{withFileTypes:true}).filter(d=>d.isFile()&&pattern.test(d.name)).map(d=>path+'/'+d.name).sort()
export function materials(){
  const cases=collect()
  const paths={},files={}
  const add=filename=>{files[prefix+filename]=text(filename)}
  const page=(key,base)=>{
    paths[key]=prefix+base+'.html'
    add(base+'.html')
    add(base+'.md')
  }
  for(const name of aux)page(name==='learning_roadmap'?'home':name,name)
  page('acceptance','design/acceptance')
  for(const l of cases)page(l.id,l.file.slice(0,-3))
  for(const name of ['options/workbook.md','delivery/workbook.md','design/workbook.md','design/README.md','perp/README.md','options/README.md','delivery/README.md','match_engine/README.md','spot/README.md','source/README.md'])add(name)
  if(existsSync(resolve(root,'README.md')))add('README.md')
  const rust=new Set()
  for(const l of [...cases,...labArticles()]){
    for(const [,ref] of l.source.matchAll(/\]\(([^)]+\.rs#L[^)]+)\)/g))rust.add(evidence(ref,l.file).path)
  }
  for(const path of [...rust].sort())files[path]=read(path)
  const fonts=filesOf('assets/fonts',/^[\w-]+\.(?:woff2|txt)$/)
  const license=['LICENSE',...fonts.filter(s=>s.endsWith('.txt')).map(s=>prefix+s)]
  files['LICENSES.txt']='Matchengine Raft '+revision+'\n\n'+license.map(path=>'--- '+path+' ---\n\n'+read(path)).join('\n\n')
  const assets=filesOf('assets',/^[a-z-]+\.(?:js|css)$/)
  const scripts=Object.fromEntries(assets.filter(s=>s.endsWith('.js')&&!s.endsWith('volume.js')).map(s=>[basename(s),text(s)]))
  const styles=text('assets/learn.css').replace(/url\((fonts\/[\w-]+\.woff2)\)/g,(_,name)=>{
    const font=readFileSync(resolve(root,'assets',name)).toString('base64')
    return 'url(data:font/woff2;base64,'+font+')'
  })
  const archive=new Set([...Object.keys(files).filter(s=>s!=='LICENSES.txt'),'LICENSE'])
  const other=['build.mjs','bundle.mjs','server.mjs','course.mjs','maps.mjs','routes.mjs','review.mjs','terms.mjs','package.json','index.html','start.sh']
  for(const file of [...other,...assets,...filesOf('assets',/^[a-z-]+\.svg$/),...fonts,...filesOf('tests',/^[\w.-]+\.(?:rs|cjs|mjs)$/)])archive.add(prefix+file)
  return {data:{styles,scripts,files,paths},archive:[...archive].sort(),sources:rust.size}
}

export function standalone(data){
  const gzip=obj=>gzipSync(Buffer.from(JSON.stringify(obj)),{level:9}).toString('base64')
  // Decode only one chapter at a time, even on browsers without native base64 support.
  const groups=new Map(),files={}
  for(const [name,source] of Object.entries(data.files)){
    const group=name.endsWith('.rs')||name.endsWith('.txt')?name:dirname(name)
    if(!groups.has(group))groups.set(group,{index:groups.size,content:{}})
    const {index,content}=groups.get(group)
    files[name]=index
    content[name]=source
  }
  const blocks=Array.from(groups.values(),group=>gzip(group.content))
  const shared=gzip({scripts:data.scripts,styles:data.styles})
  const payload=JSON.stringify({paths:data.paths,files,blocks,shared}).replaceAll('<','\\u003c')
  const loader=text('assets/volume.js')
  if(/<\/script\s*>/i.test(loader))throw Error('脚本标签不能嵌套')
  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'+
   '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; font-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">'+
   '<title>交易系统课 · 撮合、现货、永续、期权与交割</title></head><body><div style="max-width:680px;margin:15vh auto;font:20px/1.7 sans-serif;padding:25px"><strong>交易系统课</strong><p>正在打开本地课程与源码…</p><noscript>单文件版需要启用 JavaScript。也可以在目录包中直接阅读 Markdown 讲义。</noscript></div>'+
   '<script type="application/json" id="archive">'+payload+'</script><script>'+loader+'</script></body></html>\n'
}
const zipScript=String.raw`from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from pathlib import Path
import sys, json
args=json.load(sys.stdin)
base=Path(args['base']).resolve()
with ZipFile(args['zip'],'w',compression=ZIP_DEFLATED) as z:
    z.comment=args['signature'].encode('ascii')
    def add(name,content):
        obj=ZipInfo('trading-course/'+name,(2026,1,1,0,0,0))
        obj.create_system=3
        obj.external_attr=(0o100755 if name.endswith('start.sh') else 0o100644)<<16
        z.writestr(obj,content,compress_type=ZIP_DEFLATED,compresslevel=9)
    for name in args['archive']:
        file=(base/name).resolve()
        if file!=base/name or base not in file.parents:
            raise ValueError(name)
        add(name,file.read_bytes())
    add('index.html',Path(args['html']).read_bytes())
    add('README.md',args['readme'].encode('utf-8'))
with ZipFile(args['zip']) as z:
    if z.testzip() is not None:
        raise ValueError('ZIP integrity check failed')
`
export function writeBundle(output,zip=false){
  const html=resolve(output)
  if(extname(html)!=='.html')throw Error('请指定 .html 文件')
  const name=html.slice(0,-5)+'.zip'
  const signature='Matchengine Raft standalone tutorial'
  // A failed or accidental second invocation must never overwrite an unrelated document.
  const regular=path=>{
    const info=lstatSync(path,{throwIfNoEntry:false})
    if(info&&(!info.isFile()||info.nlink!==1))throw Error('拒绝覆盖链接或非文件 '+path)
    return !!info
  }
  if(regular(html)){
    const existing=text(html)
    if(!existing.startsWith('<!doctype html>')||!existing.includes('<script type="application/json" id="archive">')||!existing.includes('globalThis.courseVolume=true'))throw Error('不能覆盖其他 HTML 文件 '+html)
  }
  if(zip&&regular(name)){
    const bytes=readFileSync(name)
    if(!bytes.subarray(-signature.length).equals(Buffer.from(signature)))throw Error('不能覆盖其他 ZIP 文件 '+name)
  }
  build(true)
  const {data,archive,sources}=materials()
  const body=standalone(data)
  mkdirSync(dirname(html),{recursive:true})
  writeFileSync(html,body,{mode:0o644})
  const result={html,bytes:Buffer.byteLength(body),pages:Object.keys(data.paths).length,sources}
  if(zip){
    const readme='# 交易系统课\n\n先用新版浏览器打开 [单文件课程](index.html)，也可以打开[目录版首页](docs/tutorial/index.html)或[讲义路线](docs/tutorial/learning_roadmap.md)。\n\n从[期权](docs/tutorial/options/README.md)或[交割合约](docs/tutorial/delivery/README.md)进入，按原理、独立设计和源码走读的顺序学习。也可以直接试试[到期对照台](docs/tutorial/expiry.html)和[故障演练](docs/tutorial/recovery.html)。\n\n如需使用本地服务，在解压后的 trading-course 目录执行 '+String.fromCharCode(96)+'node docs/tutorial/server.mjs'+String.fromCharCode(96)+'，访问终端显示的地址。要求 Node.js 18 以上。更多方法见[使用说明](docs/tutorial/README.md)。\n\n课程对应 Matchengine Raft '+revision+'。本包附带走读引用的 '+sources+' 份 Rust 文件，保留原有目录层次，便于离线查阅。运行 Cargo 示例需要完整项目及所需工具链。本包不含正在运行的交易服务。项目许可见 [LICENSE](LICENSE)。\n'
    const proc=spawnSync(process.env.PYTHON||'python3',['-c',zipScript],{input:JSON.stringify({archive,base:repo,html,zip:name,readme,signature}),encoding:'utf8'})
    if(proc.error||proc.status)throw Error('生成 ZIP 需要 Python 3。'+(proc.error||proc.stderr))
    result.zip=name
    result.files=archive.length+2
  }
  return result
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const file=process.argv.slice(2).find(s=>!s.startsWith('--'))||resolve(root,'trading-course.html')
  console.log(writeBundle(file,process.argv.includes('--zip')))
}
