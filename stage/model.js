import {regalia} from './regalia.js'
import {armament} from './arms.js'
import {visitor} from './partner.js'
import * as T from 'three'
import {fabric} from './silks.js'
import {packet} from './packs.js'
const buffers=new Map()
export function unpack(name){
 if(!buffers.has(name)){
  const reading=packet(name+'.bin',name)
   .then(({bytes,offset,meta})=>({name,bytes,offset,...meta}))
   .catch(err=>{if(buffers.get(name)===reading)buffers.delete(name);throw err})
  buffers.set(name,reading)
 }
 return buffers.get(name)
}
export function trimBuffers(names){
 for(const key of buffers.keys())if(!names.includes(key))buffers.delete(key)
}
export function wardrobe(id,look){
 const parts=globalThis.StarportRules?.('wardrobe.parts',{id,look})
 if(parts)return parts
 const hair=['','luna','sea','snow','blaze'][id]
 if(look==='bunny')return ['frame','face'+id,hair,...(id===3?['fox']:['bunny_ears']),...(id===2?['lily']:[]),'bunny']
 if(look==='towel')return ['frame','face'+id,hair,...(id===3?['fox']:id===2?['lily']:[]),'towel']
 const set=look==='night'?'night':look==='gala'?'gala':['','hunt','ocean','spirit','dragon'][id]
 return ['frame','face'+id,hair,...(id===3?['fox']:id===2?['lily']:[]),set,...(set==='night'?[['','chiffon','mist','crimson','chiffon'][id]]:[])]
}
export async function createHero(id,look){
 const names=wardrobe(id,look)
 const packs=await Promise.all(names.map(unpack))
 const root=new T.Group(),joints={},parts=[],skins=[],used=new Set()
 // Only the split front panel of the tide dress receives the shell embroidery.
 const panel=(p,k)=>k==='seaGlass'&&p.label==='乳暖簾'?'tideSilk':k
 const allKeys=new Set(packs.flatMap(p=>p.meshes.flatMap(m=>m.groups.map(g=>panel(m,g[2])))))
 const materials=Object.fromEntries(await Promise.all(Array.from(allKeys,async k=>[k,await fabric(k,id,look,used)])))
 for(const {bones,meshes,bytes,offset,name} of packs){
  for(const [key,[parent,pos]]of Object.entries(bones)){
   if(joints[key])continue
   const b=new T.Bone()
   b.name=key
   b.userData.rest=new T.Vector3().fromArray(pos)
   b.position.copy(b.userData.rest)
   if(parent)b.position.sub(joints[parent].userData.rest)
   b.userData.origin=b.position.clone()
   ;(joints[parent]||root).add(b)
   joints[key]=b
  }
  if(!meshes.length)continue
  root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(Object.keys(bones).map(k=>joints[k]))
  skins.push(skeleton)
  for(const p of meshes){
   const geo=new T.BufferGeometry()
   const attr=(type,start,n,norm=false)=>new T.BufferAttribute(new type(bytes,offset+start,p.n*n),n,norm)
   geo.setAttribute('position',attr(Float32Array,p.p,3))
   geo.setAttribute('occlusion',p.ao===undefined?new T.BufferAttribute(new Uint8Array(p.n),1,true):attr(Uint8Array,p.ao,1,true))
   geo.setAttribute('uv',attr(Float32Array,p.uv,2))
   geo.setAttribute('normal',attr(Int8Array,p.nrm,3,true))
   geo.setAttribute('skinIndex',attr(Uint16Array,p.j,4))
   geo.setAttribute('skinWeight',attr(Uint8Array,p.w,4,true))
   geo.setIndex(new T.BufferAttribute(new (p.n<65536?Uint16Array:Uint32Array)(bytes,offset+p.i,p.count),1))
   if(Object.keys(p.keys).length){
    geo.morphTargetsRelative=true
    geo.morphAttributes.position=Object.entries(p.keys).map(([key,start])=>{
     const d=new Int16Array(bytes,offset+start,p.n*3)
     const a=new T.BufferAttribute(Float32Array.from(d,i=>i*1e-6),3)
     a.name=key
     return a
    })
   }
   const palette=p.groups.map(([start,count,k],i)=>{
    geo.addGroup(start,count,i)
    return materials[panel(p,k)]
   })
   const m=new T.SkinnedMesh(geo,palette)
   m.name=p.name
   m.userData={label:p.label,pack:name}
   m.frustumCulled=false
   m.bind(skeleton,new T.Matrix4())
   parts.push(m);root.add(m)
  }
 }
 const face=parts.find(p=>p.name==='face')
 if(!face||!parts.some(o=>o.name==='coat')||!parts.some(o=>o.name==='body'))throw new Error('装扮缺少部件')
 function dispose(){
  hero.friend?.dispose()
  hero.disposeDecor?.()
  root.removeFromParent()
  for(const m of Object.values(materials))m.dispose()
  for(const p of parts)p.geometry.dispose()
  for(const sk of skins)sk.dispose()
  root.clear()
 }
 // Cache corrective morph slots once. Facial expressions & towel-peel morphs have a different rig.
 const peelLayer=parts.find(p=>p.morphTargetDictionary?.peelA!==undefined)
 const veilParts=parts.filter(p=>['chiffon','mist','crimson'].includes(p.userData.pack))
 const canPeel=!!(peelLayer||veilParts.length)
 const folds=parts.filter(p=>p!==face&&p!==peelLayer&&p.morphTargetDictionary)
 for(const layer of folds)layer.userData.folds=Object.entries(layer.morphTargetDictionary)
 const hero={root,joints,face,folds,peelLayer,veilParts,canPeel,peeled:0,parts,skins,names,materials,used,id,look,dispose}
 // Keep the fitted character available even if an optional weapon is missing.
 const [arm,pet]=await Promise.all([
  armament(id).catch(err=>{console.warn('使用备用兵装',err);return null}),
  visitor(id).catch(err=>{console.warn('唤灵暂不可用',err);return null})
 ])
 regalia(hero,arm)
 hero.friend=pet?.attach(hero)
 return hero
}
