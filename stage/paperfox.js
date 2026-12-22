import * as T from 'three'
import { packet } from './packs.js'

// Rigid hinges, not stretchable skin. All thirteen folded-paper objects share
// one draw call and one palette. Each paper vertex follows exactly one bone.
function foil() {
  return new T.ShaderMaterial({
    name: '灯花 · 和纸描金',
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
      attribute vec3 pigment;
      attribute vec2 finish;
      varying vec3 point, dye;
      varying vec2 gild;
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        vec4 p = modelViewMatrix * vec4(transformed,1.);
        point=p.xyz;
        dye=pigment;
        gild=finish;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 point, dye;
      varying vec2 gild;
      void main(){
        vec3 N=normalize(cross(dFdx(point),dFdy(point)));
        vec3 V=isOrthographic?vec3(0.,0.,1.):normalize(-point);
        vec3 L=normalize(vec3(-.32,.75,1.));
        float edge=pow(1.-abs(dot(N,V)),3.);
        float shade=clamp(dot(N,L)*.52+.52,0.,1.);
        float glitter=pow(max(0.,dot(reflect(-V,N),L)),18.);
        float gloss=gild.x*(.18+.18*shade+.54*edge+1.48*glitter);
        vec3 warm=mix(vec3(.48,.35,.48),vec3(1.03,.93,.86),shade);
        vec3 paper=dye*(warm+gild.y*.53+gloss);
        paper+=edge*(dye*.24+vec3(.074,.045,.079))+gloss*.22;
        gl_FragColor=vec4(paper,1.);
        #include <colorspace_fragment>
      }`,
  })
}

const unit=1/40000
const { lerp }=T.MathUtils
export async function paperFox(){
  const {meta}=await packet('paperfox.bin','灯花纸狐')
  if(meta.v!==1||meta.name!=='paperfox'||meta.parts?.length!==13||meta.fps!==24||meta.frames!==96){
    throw new Error('纸狐动画与模型不匹配')
  }
  const node=new T.Group()
  node.name='灯花纸狐'
  const materials=meta.palette.map(([code,metal,light])=>({color:new T.Color(code),metal,light}))
  const joints=new Map(), keys=[], vertices=[], pigment=[], finish=[], joint=[], weights=[]
  for(const part of meta.parts) {
    const {name,parent,origin,pos,tri}=part
    const bone=new T.Bone()
    bone.name=name
    bone.position.fromArray(origin).multiplyScalar(unit)
    const parentNode=parent?joints.get(parent):node
    if(!parentNode||part.poses.length!==(meta.frames+1)*4)throw new Error('纸狐轴心缺失')
    parentNode.add(bone)
    joints.set(name,bone)
    const bind=bone.getWorldPosition(new T.Vector3())
    const index=keys.length
    keys.push({bone,part,home:bone.position.clone()})
    for(let i=0;i<tri.length;i+=4){
      const {color,metal,light}=materials[tri[i+3]]
      for(let k=0;k<3;k++){
        const v=tri[i+k]*3
        vertices.push(bind.x+pos[v]*unit,bind.y+pos[v+1]*unit,bind.z+pos[v+2]*unit)
        pigment.push(color.r,color.g,color.b)
        finish.push(metal,light)
        joint.push(index,0,0,0)
        weights.push(255,0,0,0)
      }
    }
  }
  node.updateMatrixWorld()
  const skeleton=new T.Skeleton([...joints.values()])
  const mesh=new T.SkinnedMesh(new T.BufferGeometry(),foil())
  mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  mesh.geometry.setAttribute('pigment',new T.Float32BufferAttribute(pigment,3))
  mesh.geometry.setAttribute('finish',new T.Float32BufferAttribute(finish,2))
  mesh.geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(joint,4))
  mesh.geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true))
  node.add(mesh)
  mesh.bind(skeleton)
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),.157)
  const Q=new T.Quaternion(), scratch=new T.Vector3()
  let disposed=false
  function frolic(t,pulse=0) {
    if(disposed)return
    const frame=(t*meta.fps)%meta.frames
    const k=frame|0,u=frame-k
    for(const {part,bone,home} of keys){
      const {name,poses,path,lids}=part
      bone.quaternion.fromArray(poses,4*k).normalize()
      bone.quaternion.slerp(Q.fromArray(poses,4*k+4).normalize(),u)
      if(path){
        bone.position.fromArray(path,k*3).lerp(scratch.fromArray(path,k*3+3),u)
        bone.position.multiplyScalar(unit).add(home)
      }
      if(lids)bone.scale.y=Math.max(.012,lerp(lids[k],lids[k+1],u)/255*(1-1.5*pulse))
      if(!pulse)continue
      const side=name.endsWith('.L')?1:-1
      if(name==='Body')bone.rotateX(-.146*pulse)
      if(name==='Head')bone.rotateZ(-.29*pulse)
      if(name.startsWith('Ear.'))bone.rotateZ(-side*.29*pulse)
      if(name.startsWith('Plume.'))bone.rotateZ(.16*Math.sin(9*t+Number(name.at(-1)))*pulse)
      if(name==='Paw.R'){
        bone.rotateZ(-.51*pulse)
        bone.rotateX(-.87*pulse)
      }
    }
  }
  frolic(0)
  return {node,frolic,dispose(){
    if(disposed)return
    disposed=true
    node.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
    skeleton.dispose()
    node.clear()
  }}
}
