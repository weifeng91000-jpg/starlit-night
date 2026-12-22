import * as T from 'three'
import { starwing } from './starwing.js'
import { tideFish } from './fish.js'
import { paperFox } from './paperfox.js'
import { flameDragon } from './dragonling.js'

const kinds = [null, starwing, tideFish, paperFox, flameDragon]
export const sprites = [
  null,
  { name: '星弦蝶', color: 0xdbc1ff, greet: [
    '别动，翅膀上的星屑……我替你拂掉。',
    '它往哪儿落，我的箭就往哪儿去。这次我认输。',
    '它替我守了一整晚的花。我们去跳支舞吧。',
  ], answer: ['它肯停在你指尖了。我的手呢？','别笑。我也是第一回，连靶心都忘了看。'] },
  { name: '潮光小鱼', color: 0x8ffaff, greet: [
    '听，它把你上次哼走调的那句，学得一模一样。',
    '它的鳞片亮一次，我就说一句实话。你先问吧。',
  ], answer: ['它游向你了。嗯，我也一样。','它听见我的心跳了。你靠近点，也听听。'] },
  { name: '灯花纸狐', color: 0xffbf9b, greet: [
    '折这只狐狸，只用了半张签。另半张在你衣袋里。',
    '一碰就会露馅的。你猜，说的是谁？',
  ], answer: ['看见它摇尾巴了吗？不许回头看我。','嘘，别让它学去。那句话是说给你一个人听的。'] },
  { name: '绯焰幼龙', color: 0xff6e54, greet: [
    '这小家伙只认本王的龙火……奇怪，怎么主动蹭你的掌心了？',
    '它衔着本王寝宫的暗扣呢……敢伸手拿，今晚就别想下榻。',
  ], answer: ['别挠它角根……跟本王心脉相连，连本王腰都跟着麻了！','翅膀扇得这么欢……今晚让它守门外，屋里只留我们两个。'] },
]
const {sin,cos,PI} = Math
const {smoothstep:fade} = T.MathUtils
const v = (x,y,z) => new T.Vector3(x,y,z)
export async function visitor(id) {
  const make=kinds[id]
  if (!make) return null
  const guest=await make()
  const rack = new T.Group()
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(.0028),
    new T.MeshBasicMaterial({color:sprites[id].color, transparent:true, depthWrite:false, blending:T.AdditiveBlending}),18)
  const puppet=new T.Object3D()
  const pivot = guest.node
  rack.add(pivot,sparks)
  rack.name='guardian'
  sparks.frustumCulled=false
  const toModel=new T.Matrix4()
  const pos=v(), rest=v(), palm=v()
  let weight=0, pulse=0, elapsed=0, tapped=0, disposed=false
  function attach(h) {
    h.root.add(rack)
    rack.visible=false
    return { rack, pivot, tick, tease, dispose }
  }
  function tease(){tapped=1}
  function tick(h,a,dt,snap) {
    const {t, act, age:x}=a
    const call=act==='familiar', hold=call ? fade(x,.06,1.2)*(1-fade(x,5.05,6.49)) : 0
    const drift=call ? fade(x,.88,2.42)*(1-fade(x,3.27,4.95)) : 0
    const visit=act==='idle' || call || act==='head'
    weight = snap ? +visit : T.MathUtils.lerp(weight,+visit,1-Math.exp(-dt*(visit?6:17)))
    if(!visit||a.photo)tapped=0
    if(a.photo)pulse=0
    pulse=T.MathUtils.lerp(pulse,tapped,1-Math.exp(-dt*12))
    tapped=Math.max(0,tapped-dt*.84)
    rack.visible=weight>.025
    if (!rack.visible) return
    const rate=id===1?.7+.3*hold:1
    elapsed=snap?t*rate:elapsed+dt*rate*(1+pulse*.88)
    // Anchor in the same transformed hand as the actor, but keep free flight
    // independent of hand twist. Rotation of the entire scene still works.
    toModel.copy(h.root.matrixWorld).invert()
    palm.set(-.092,-.019,.004).applyMatrix4(h.joints.Hand_R.matrixWorld).applyMatrix4(toModel)
    palm.y+=.093
    palm.z+=.016
    if(id===1){
      rest.set(-.228+.03*sin(t*1.66),1.467+.055*cos(t*1.83),.16+.063*cos(t))
      guest.flutter(elapsed)
      pivot.rotation.set(1.07+.17*cos(2.63*t),-.14+.24*sin(1.56*t),.45+.18*sin(t*1.4)+drift*1.66)
    }else if(id===2){
      rest.copy(palm)
      rest.x+=.035*sin(1.5*t)
      rest.y+=.018*cos(2.05*t)
      rest.z+=.021*sin(2.56*t)
      guest.swim(elapsed)
      pivot.rotation.set(.18*sin(1.1*t),-.25+.26*cos(2.51*t)-(call?2*PI*fade(x,1.19,4.78):0),.08*cos(3.3*t)+.19*hold)
    }else if(id===3){
      rest.set(-.244+.018*sin(1.78*t),1.50+.016*sin(2.57*t),.175)
      guest.frolic(elapsed,pulse)
      pivot.rotation.set(-.065*cos(1.7*t),.31+.21*sin(t*1.72)+drift*.78,.069*sin(3.7*t))
    }else{
      rest.set(-.248+.026*sin(1.64*t),1.52+.028*cos(2.15*t),.182+.024*sin(1.22*t))
      guest.soar(elapsed,pulse)
      pivot.rotation.set(.09*sin(1.9*t),-1.18+.24*sin(t*1.58)+drift*1.12,.11*cos(2.8*t))
    }
    pos.copy(rest).lerp(palm,hold)
    if(call) {
      // One short orbit above her hand, clearing the wrist on the return.
      pos.y+=.104*sin(hold*PI)+drift*(.094+.031*sin(4.2*x))
      pos.x+=.017*sin(x*4)+drift*(.071-.105*cos((x-1.1)*2))
      pos.z+=drift*(.055+.061*sin(3*x))
    }
    pos.y+=pulse*.044
    pos.x+=pulse*.016*sin(t*11)
    pivot.position.copy(pos)
    pivot.scale.setScalar(weight*(id===2?.91: .82)+weight*(.19*hold+.09*pulse))
    const glow=Math.max(.26,hold,pulse)
    sparks.visible=glow>.01
    sparks.material.opacity=.76*glow*weight
    const count=call?18:7
    sparks.count=count
    for(let i=0;i<count;i++){
      const k=(.68*t+i*.67)%1,r=(.037+.013*(i%5))*(1+.41*k)
      const turn=2.35*i+t*(i%2?.69:-.69)
      puppet.position.copy(pos)
      puppet.position.x+=Math.sin(turn)*r
      puppet.position.z+=Math.cos(turn)*r
      puppet.position.y+=(k-.38)*.16
      const size=sin(PI*k)*weight*(i%4===1?1.38:.78)
      puppet.scale.set(size,size*2.22,size)
      puppet.rotation.y=turn
      puppet.updateMatrix()
      sparks.setMatrixAt(i,puppet.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    if(disposed) return
    disposed=true
    guest.dispose()
    sparks.geometry.dispose()
    sparks.material.dispose()
    sparks.dispose()
    rack.removeFromParent()
    rack.clear()
  }
  return {attach,dispose}
}

