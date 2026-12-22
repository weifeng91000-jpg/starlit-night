// Supply a verified official single-thread Web template or use the local Godot defaults.
import {spawnSync} from 'node:child_process'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const cmd=process.env.GODOT_BIN||'godot'
const preset='godot/export_presets.cfg',original=read(preset,'utf8')
const template=process.env.GODOT_WEB_TEMPLATE
const run=(...args)=>{
 const r=spawnSync(cmd,['--headless','--path',resolve('godot'),...args],{encoding:'utf8'})
 if(r.error)throw r.error
 console.log(r.stdout)
 if(r.stderr)console.error(r.stderr)
 if(r.status!==0 || /SCRIPT ERROR:|ERROR:/.test(r.stderr+r.stdout))throw Error('Godot 构建失败')
}
mkdirSync('web',{recursive:true})
run('--import')
try{
 if(template){
  if(!existsSync(template))throw Error('找不到 Web 模板')
  write(preset,original.replace('custom_template/release=""','custom_template/release='+JSON.stringify(resolve(template))))
 }
 run('--export-release','Web',resolve('web/star.html'))
}finally{if(template)write(preset,original)}
for(const name of ['js','wasm','pck','audio.worklet.js','audio.position.worklet.js'])if(!existsSync('web/star.'+name))throw Error(name)
// Godot's default shell cannot supply the RPG controllers. Opening the
// generated subdirectory directly must lead to the same integrated game.
write("web/star.html", '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../index.html"><a href="../index.html">进入星港长夜</a>')
console.log('Godot Web 导出完成')
