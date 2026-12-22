import {gzipSync} from 'node:zlib'
import {readFileSync as read, writeFileSync as write, readdirSync, mkdirSync, renameSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {extname, join, resolve, dirname} from 'node:path'
const dir = fileURLToPath(new URL('.', import.meta.url))
const get=f=>read(join(dir,f),'utf8')
const script=s=>s.replace(/<\/script/gi,'<\\/script')
const types = {'.pck':'application/octet-stream','.wasm':'application/wasm','.js':'text/javascript','.bin':'application/octet-stream','.mp4':'video/mp4','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.webm':'video/webm'}
const files=readdirSync(join(dir,'assets')).filter(f=>types[extname(f)])
const pack=Object.fromEntries(files.map(f=>[f,[types[extname(f)],read(join(dir,'assets',f)).toString('base64')]]))
pack['star.wasm.gz']=['application/gzip',gzipSync(read(join(dir,'web/star.wasm')),{level:9}).toString('base64')]
for(const name of ['star.pck','star.audio.worklet.js','star.audio.position.worklet.js']){
  pack[name]=[types[extname(name)],read(join(dir,'web',name)).toString('base64')]
}
// The official shell appends extensions to its base URL. Blob URLs already
// refer to exact files. Change only these lookups in the offline copy.
const loader=get('web/star.js')
  .replace('preloader.loadPromise(`${loadPath}.wasm`, size, true)',`fetch(window.media["star.wasm.gz"]).then(r=>{
    URL.revokeObjectURL(window.media["star.wasm.gz"])
    return new Response(r.body.pipeThrough(new DecompressionStream("gzip")),{headers:{"Content-Type":"application/wasm"}})
  })`)
  .replaceAll('`${loadPath}.audio.worklet.js`','window.media["star.audio.worklet.js"]')
  .replaceAll('`${loadPath}.audio.position.worklet.js`','window.media["star.audio.position.worklet.js"]')
if(!loader.includes('fetch(window.media["star.wasm.gz"]'))throw Error('Godot 加载器版本已变更，请检查离线资源路径')
// Keep garments and videos compressed until their first use. Assets work under
// file:// with no external service, CDN, model fetch or optional font download.
const init=`<script>
;(()=>{
 const source=${JSON.stringify(pack)}, media=window.media=Object.create(null)
 for(const key of Object.keys(source))Object.defineProperty(media,key,{
  enumerable:true,configurable:true,get(){
   const [type,encoded]=source[key],s=atob(encoded),b=new Uint8Array(s.length)
   for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)
   const url=URL.createObjectURL(new Blob([b],{type}))
   Object.defineProperty(media,key,{value:url,enumerable:true})
   delete source[key]
   return url
  }
 })
})()
</script>
<!-- ${['THREE','GODOT'].map(n=>get(n+'-LICENSE.txt').replace(/--/g,'—')).join('\n')} -->
<script>window.loadRoomBundle=()=>{${script(get('character.js'))}\n}</script>
`
// Put a real first paint *before* the large offline payload, including in
// browsers that parse scripts on the main thread. No asset or timer required.
const welcome=`<div id="voyage" role="status" lang="zh-CN">
<svg width="96" height="96" viewBox="-48 -48 96 96" aria-hidden="true">
 <defs><linearGradient id="vesper" x2=".5" y2="1"><stop stop-color="#fff4db"/><stop offset="1" stop-color="#ffad96"/></linearGradient></defs>
 <circle r="40" stroke="#dcc4a45c" fill="none" stroke-dasharray="2 7"/>
 <g fill="url(#vesper)"><path d="M-8 -32A33 33 0 1 0 31 10 29 29 0 0 1 -8 -32"/>
 <path d="M4 -24Q6 -4 23 -2Q6 0 4 19Q2 0 -15 -2Q2 -4 4 -24M26 -34L28 -28L34 -26L28 -24L26 -18L24 -24L18 -26L24 -28Z"/></g>
</svg><strong>绯色后宫</strong><span>星夜契约</span><small>正在打开离线星图…</small></div>`
const welcomeStyle=`<style>
#voyage{position:fixed;inset:0;display:grid;justify-items:center;align-content:center;gap:11px;z-index:999999;text-align:center;background:radial-gradient(ellipse at 38% 70%,#a638533e,transparent 47%),radial-gradient(ellipse at 65% 20%,#55376088,transparent 62%),#170e1d;color:#f9ddbc;font-family:"Songti SC","STSong",serif}
#voyage strong{font-size:clamp(34px,5vw,60px);font-weight:600;letter-spacing:.24em;text-indent:.24em}
#voyage span{display:flex;align-items:center;gap:13px;font-size:18px;letter-spacing:.32em}
#voyage span:before,#voyage span:after{content:"";background:#f3c88f73;height:1px;width:44px}
#voyage small{margin-top:20px;font:14px/1.5 system-ui;color:#f1ced2}
@media(prefers-reduced-motion:no-preference){#voyage circle{animation:vesper 12s linear infinite}@keyframes vesper{to{transform:rotate(360deg)}}}
</style>`
const code=get('index.html')
  .replace('<script src="web/star.js"></script>',()=>'<script>'+script(loader)+'</script>')
  .replace('</head>',()=>welcomeStyle+'</head>')
  .replace('<body>',()=>'<body>'+welcome)
  .replace('<script src="icons.js"></script>',entry=>'<!-- offline media -->'+entry)
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,file)=>'<style>'+get(file)+'</style>')
  .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+script(get(file))+'</script>')
  .replace('</body>',()=>`<script>
if(document.getElementById('app').hasChildNodes())document.getElementById('voyage').remove()
else document.querySelector('#voyage small').textContent='未能打开星图，请用新版浏览器重新打开完整文件。'
</script></body>`)
  .replace('<!-- offline media -->',()=>init)
if(!code.includes('const source={')||code.indexOf('<main id="app"')>code.indexOf('const source={'))throw Error('离线启动页未就绪')
if(/<script src=|<link rel="stylesheet"/.test(code))throw Error('存在未打包脚本或样式')
const dest=process.argv[2]?resolve(process.argv[2]):join(dir,'..','绯色后宫-星夜契约-星蚀版.html')
mkdirSync(dirname(dest),{recursive:true})
write(dest+'.tmp',code)
renameSync(dest+'.tmp',dest)
console.log('已打包',Object.keys(pack).length,'项本地资源', (Buffer.byteLength(code)/1048576).toFixed(2)+' MiB', dest)
