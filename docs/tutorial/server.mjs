// Read-only companion for local study. No directory listings or unrestricted repository routes.
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile, realpath } from 'node:fs/promises'
import { extname, relative, resolve, sep } from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { escape, root, collect, rustLine, labArticles } from './build.mjs'
import { revision } from './course.mjs'

const repo=resolve(root,'../..')
const checkout=existsSync(resolve(repo,'match_engine/src/order_book/book.rs'))&&existsSync(resolve(repo,'ledger/src/state.rs'))&&existsSync(resolve(repo,'perp_ledger/src/state.rs'))
const types={'.svg':'image/svg+xml; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'}
const paths=new Set(['index.html','README.md','architecture.html','architecture.md','review.html','review.md','recovery.html','recovery.md','glossary.html','glossary.md','replay.md','replay.html','learning_roadmap.html','learning_roadmap.md','match_engine/README.md','spot/README.md','perp/README.md','options/README.md','delivery/README.md','design/README.md','options/workbook.md','delivery/workbook.md','design/workbook.md','design/acceptance.html','design/acceptance.md','source/README.md'])
const files=new Set()
const lessons=collect()
for(const lesson of [...lessons,...labArticles()]){
  paths.add(lesson.file)
  paths.add(lesson.page)
  for(const m of lesson.source.matchAll(/\]\(([^)]+\.rs)#L/g)){
    const abs=resolve(root,lesson.dir,m[1])
    const relativePath=relative(repo,abs).split(sep).join('/')
    if(checkout)files.add(relativePath)
    if(abs.startsWith(resolve(root,'tests')+sep))files.add('docs/tutorial/tests/'+abs.split(sep).pop())
  }
}

function viewer(title,text,rust=false) {
  const body=rust?text.split('\n').map((line,i)=>rustLine(line,i+1,false,true)).join('') : escape(text)
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><link rel="stylesheet" href="/assets/learn.css"></head><body class="source-view '+(rust?'rust-source':'md-source')+'"><header class="top"><div class="wrap"><a class="brand" href="/">交易系统课</a><span class="sections">'+escape(title)+'</span><a href="?raw=1">原文</a></div></header><main><pre><code>'+body+'</code></pre></main><script src="/assets/reader.js"></script><script src="/assets/source-view.js"></script></body></html>'
}
async function readSafe(base,path) {
  const file=await realpath(resolve(base,path))
  if(!file.startsWith(base+sep)||file!==resolve(base,path))throw Error('unknown file')
  return readFile(file)
}
export function serve(req,res){
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
  const reply=(code,type,data)=>{
    res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-cache'})
    res.end(req.method==='HEAD'?undefined:data)
  }
  const missing=()=>reply(404,types['.txt'],'找不到文件')
  async function route(){
    if(!['GET','HEAD'].includes(req.method))return reply(405,types['.txt'],'只支持读取')
    const url=new URL(req.url,'http://localhost')
    const path=decodeURIComponent(url.pathname.slice(1))||'index.html'
    const raw=url.searchParams.get('raw')==='1'
    if(path==='api/health')return reply(200,'application/json',JSON.stringify({status:'ok',lessons:lessons.length,modules:new Set(lessons.map(l=>l.dir)).size,source:revision}))
    if(path.startsWith('source-view/')){
      const source=path.slice(12)
      if(!files.has(source))return missing()
      const text=(await (source.startsWith('docs/tutorial/tests/')?readSafe(root,source.slice('docs/tutorial/'.length)):readSafe(repo,source))).toString()
      return reply(200,raw?types['.txt']:types['.html'],raw?text:viewer(source,text,true))
    }
    if(!paths.has(path)&&!/^assets\/(?:[a-z-]+\.(?:css|js|svg)|fonts\/[\w-]+\.(?:woff2|txt))$/.test(path))return missing()
    const data=await readSafe(root,path)
    const ext=extname(path)
    if(ext==='.html')return reply(200,types[ext],data.toString().replace('<head>','<head><meta name="tutorial-server" content="'+(checkout?'repo':'course')+'">'))
    if(ext==='.md'&&!raw)return reply(200,types['.html'],viewer(path,data.toString()))
    return reply(200,types[ext],data)
  }
  return route().catch(missing)
}
export function start(port,host='127.0.0.1',open=false){
  if(!Number.isInteger(port)||port<0||port>65535)throw Error('端口应为 0 到 65535 的整数')
  const server=createServer(serve)
  let candidate=port
  server.on('error',err=>{
    if(err.code==='EADDRINUSE' && candidate<Math.min(port+20,65535))server.listen(++candidate,host)
    else throw err
  })
  server.on('listening',()=>{
    const url='http://'+(host.includes(':')?'['+host+']':host)+':'+server.address().port+'/'
    console.log('交易系统课  '+url)
    if(open){
      const bin=process.platform==='darwin'?'open':process.platform==='win32'?'explorer':'xdg-open'
      spawn(bin,[url],{stdio:'ignore',detached:true}).on('error',()=>console.log('请在浏览器中打开上面的地址。')).unref()
    }
  })
  server.listen(port,host)
  return server
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2), i=args.indexOf('--port')
  const port=i>=0?args[i+1]:args.find(s=>/^\d+$/.test(s))??process.env.PORT??4173
  start(Number(port),process.env.HOST||'127.0.0.1',args.includes('--open')||process.env.OPEN==='1')
}
