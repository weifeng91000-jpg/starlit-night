import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const {buildSync}=createRequire(import.meta.url)('esbuild')
const root=fileURLToPath(new URL('.',import.meta.url))
const js=buildSync({nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean),stdin:{contents:`
import * as T from 'three'
export {createHero,wardrobe} from './stage/model.js'
export {animate,duration} from './stage/rig.js'
export {ambient} from './stage/shoot.js'
export {T}`,resolveDir:root},format:'esm',write:false,platform:'node',bundle:true}).outputFiles[0].contents
const {T,createHero,animate,duration,ambient}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
globalThis.window={media:{}}
globalThis.fetch=async path=>new Response(read(root+path))
T.TextureLoader.prototype.loadAsync=async path=>{assert.ok(existsSync(root+path),path);return new T.Texture()}
const vector=()=>new T.Vector3()
let samples=0,variants=0,triangles=0,flips=0
for (const id of [1,2,3,4])for(const look of ['field','night','bunny','towel',...(id===1?['gala']:[])]){
 const h=await createHero(id,look)
 const joints=h.joints
 const feet=['Foot_L','Foot_R'].map(k=>joints[k].userData.rest)
 const dict=h.face.morphTargetDictionary
 assert.equal(Object.keys(dict).length,9)
 const fitted=(id===3&&look!=='bunny'&&look!=='towel')||((id===1||id===4)&&look==='night')
 assert.equal(!!h.folds.length,fitted)
 assert.ok(!h.folds.includes(h.face))
 const bending=new Set()
 assert.ok(h.parts.some(m=>m.name==='body')&&h.parts.some(m=>m.name==='coat'))
 assert.ok(h.friend,'四位三维角色均具备伴生灵宠唤灵互动')
 if(id===3)assert.ok(joints.SK_Ears_1_L && joints.SK_Ears_1_R && h.parts.some(p=>p.name==='tail'))
 if(look==='bunny'&&id!==3)assert.ok(joints['VB_ear_L.001'] && joints['VB_ear_R.001'] && h.parts.some(p=>p.name==='ears'))
 if(id===4)assert.ok(joints.Divine_Back_Sway && h.materials.blaze,'UR 焰姬专属中分微卷红发骨骼与材质已挂载')
 if(id===4&&look==='field')assert.ok(joints.Tail_Devil)
 if(id===4&&look==='night'){
  const sh={fragmentShader:'#include <opaque_fragment>',vertexShader:'#include <begin_vertex>',uniforms:{}}
  h.materials.velour.onBeforeCompile(sh)
  assert.ok(sh.fragmentShader.includes('vec3(3.15,.36,.64)'),'赤龙寝衣外套使用专属暗绯丝绒着色')
 }
 if(look==='bunny'){
  const bodyMesh=h.parts.find(m=>m.name==='body')
  assert.ok(bodyMesh.geometry.attributes.position.count>=9800,'兔女郎身体网格保留完整手腕体积无断层')
 }
 for(const p of h.parts){
  const g=p.geometry
  assert.ok(g.attributes.position.count>0)
  assert.ok(g.groups.length&&g.groups.every(gr=>p.material[gr.materialIndex]))
  const w=g.attributes.skinWeight.array
  const j=g.attributes.skinIndex.array
  for(let n=0;n<w.length;n+=4){
   assert.equal(w[n]+w[n+1]+w[n+2]+w[n+3],255)
   for(let k=n;k<n+4;k++)assert.ok(j[k]<p.skeleton.bones.length)
  }
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  assert.equal(g.attributes.occlusion.count,g.attributes.position.count)
  if(['face','body','luna','snow','sea','blaze'].includes(p.name))assert.ok(g.attributes.occlusion.array.some(v=>v!==0),p.userData.pack+" "+p.userData.label)
  triangles+=g.index.count/3
 }
 const posOf=k=>joints[k].getWorldPosition(vector())
 let low=10,high=-10,earDistance=0,restDistance=0,maxBlink=0
 for(const act of ['idle',...Object.keys(duration)]){
  for(let i=0;i<=(act==='idle'?90:36);i++){
   const age=i*(act==='idle'?6/90:duration[act]/36),time=age+.48
   animate(h,{time,age,act,mood:'neutral',handed:-1,voice:act==='idle'?0:.6},1/30,true)
   for(const layer of h.folds)for(const [key,j] of layer.userData.folds) {
     const amount=layer.morphTargetInfluences[j]
     assert.ok(amount>=0&&amount<=1,'袖口形变越界 '+key)
     if(amount>.25)bending.add(key)
     if(act==='idle')assert.equal(amount,0)
   }
   const right=posOf('Hand_R')
   assert.ok(Number.isFinite(right.y))
   if(act==='wave'){low=Math.min(low,right.y); high=Math.max(high,right.y)}
   if(act==='idle')maxBlink=Math.max(maxBlink,h.face.morphTargetInfluences[dict.blink])
   if(act==='heart'&&age>.4&&age<.75){
    const p=joints.Chest.worldToLocal(right).add(joints.Chest.userData.rest)
    assert.ok(p.z>.215,'抬手时必须绕过衣身 '+id+'/'+look+' '+p.z)
   }
   for(let k=0;k<2;k++){
    const foot=posOf(['Foot_L','Foot_R'][k])
    assert.ok(Math.abs(foot.y-feet[k].y)<.002,'脚底离地')
   }
   if(id===3){
    const pt=posOf('SK_Ears_1_L')
    const distance=joints.Head.worldToLocal(pt).length()
    if(!restDistance)restDistance=distance
    earDistance=Math.max(earDistance,Math.abs(distance-restDistance))
   }
   for(const b of Object.values(joints)) assert.ok(b.matrixWorld.elements.every(Number.isFinite))
   samples++
  }
 }
 assert.ok(high-low>.41,'招手抬升量不足')
 if(fitted)assert.ok(bending.has('elbowFold')&&bending.has('wideTurn')&&bending.has('raiseFold'))
 assert.ok(earDistance<.00005,'耳根离开头部')
 assert.ok(maxBlink>.83)
 for(const mood of ['smile','wink','laugh','shy','surprise','focus']){
  animate(h,{time:1.83,age:0,act:'idle',mood},.04,true)
  assert.ok(h.face.morphTargetInfluences[dict[mood]]>.85)
  flips++
 }
 const take=()=>{
   animate(h,{photo:true,act:'familiar',time:4.11-id*.55,age:2.54,mood:'smile'},0,true)
   assert.equal(h.face.morphTargetInfluences[dict.blink],0)
   return [posOf('Hand_R').toArray(),posOf('Head').toArray(),h.friend?.pivot.position.toArray()]
 }
 const frozen=take()
 animate(h,{act:'weapon',time:4.11-id*.55,age:1.82,mood:'focus'},.04,true)
 assert.ok(h.face.morphTargetInfluences[dict.blink]>.9)
 const again=take()
 for(let i=0;i<again.length;i++)again[i]?.forEach((v,j)=>assert.ok(Math.abs(v-frozen[i][j])<1e-6))
 const lights=h.materials['face'+h.id].userData
 const set={light:[1,.9,.825],edge:[.25,.11,.08]}
 ambient(h,set)
 assert.deepEqual(lights.locationLight.value.toArray(),set.light)
 assert.deepEqual(lights.edgeLight.value.toArray(),set.edge)
 ambient(h)
 assert.deepEqual(lights.locationLight.value.toArray(),[1,1,1])
 assert.deepEqual(lights.edgeLight.value.toArray(),[0,0,0])
 assert.ok(h.materials.skin.userData.dew.value>=0.2)
 if(look==='night'||look==='towel'){
  assert.equal(h.canPeel,true,'寝衣与私汤浴巾支持微褪/褪纱互动')
  animate(h,{time:1.0,age:0,act:'idle',mood:'shy',peel:true},0.016,true)
  assert.equal(h.peeled,1)
  if(look==='towel')assert.equal(h.peelLayer.morphTargetInfluences[h.peelLayer.morphTargetDictionary.peelA],1)
  if(look==='night')assert.ok(h.veilParts.every(vp=>!vp.visible))
  animate(h,{time:1.0,age:0,act:'idle',mood:'neutral',peel:false},0.016,true)
  if(look==='night')assert.ok(h.veilParts.every(vp=>vp.visible))
 }else assert.equal(h.canPeel,false)
 // Verify interactive bust spring jiggle responds on live frame & zeroes on photo freeze
 animate(h,{time:1.2,age:0,act:'idle',mood:'neutral'},0.016,false)
 const restBustX=joints.Breast_L.rotation.x
 h.jiggle(1.0,1)
 animate(h,{time:1.216,age:0.016,act:'idle',mood:'neutral'},0.016,false)
 assert.ok(Math.abs(joints.Breast_L.rotation.x-restBustX)>0.01,'胸部弹性物理响应')
 const frozenAfterJiggle=take()
 for(let i=0;i<frozenAfterJiggle.length;i++)frozenAfterJiggle[i]?.forEach((v,j)=>assert.ok(Math.abs(v-frozen[i][j])<1e-6))
 variants++; h.dispose()
}
console.log('真实蒙皮回归通过，'+variants+' 套装扮，'+triangles+' 三角面次，'+samples+' 个姿势，'+flips+' 组表情。已检查贴图、蒙皮权重、耳根、抬手弧线和脚底。')
