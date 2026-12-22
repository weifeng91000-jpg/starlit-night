import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI,min,max}=Math
const colors=['','#b58aff','#21e2fb','#ff547d','#ff3358'],ink=['','#372052','#084760','#440e2d','#29060e']
const gold='#ffc76b',pale='#ffecba',ivory='#fffffa',night='#2c203f'
const yAxis=vec(0,1,0)
function metal(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.customProgramCacheKey=()=> 'enamel'
 m.onBeforeCompile=s=>s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float k=dot(normal,normalize(vec3(-.44,.63,.58)));
  float l=dot(normal,normalize(vec3(.1,.6,.9)));
  float side=1.-abs(dot(normal,normalize(vViewPosition)));
  float light=.38+.52*smoothstep(-.27,.42,k)+.27*normal.y;
  light+=.74*pow(max(0.,cos(10.*normal.y+normal.x)),16.);
  outgoingLight=diffuseColor.rgb*vec3(1.21,1.22,1.16)*light+vec3(.74,.57,.39)*pow(max(l,.0),13.)+vec3(.13,.128,.21)*side*side;
  #include <opaque_fragment>`)
 return m
}
// Static goldsmith pieces are combined into one draw call for each attachment.
function workshop(){
 const bits=[]
 function add(g,tint,p=[0,0,0],s=[1,1,1],r=[0,0,0]){
  const color=new T.Color(tint)
  g.scale(...s)
  g.rotateX(r[0]);g.rotateY(r[1]);g.rotateZ(r[2])
  g.translate(...p)
  if(g.index)g=g.toNonIndexed()
  const attr=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<attr.length;i+=3){attr[i]=color.r;attr[i+1]=color.g;attr[i+2]=color.b}
  g.setAttribute('color',new T.BufferAttribute(attr,3))
  g.deleteAttribute('uv');bits.push(g)
 }
 function stone(p,s,c=ivory,angle=0,soft=false){
  add(soft?new T.SphereGeometry(1,12,9):new T.OctahedronGeometry(1,1),c,p,typeof s==='number'?[s,s,s]:s,[0,0,angle])
 }
 function hoop(x,y,z,r,w,c=gold,angle=0){
  add(new T.TorusGeometry(r,w,7,36),c,[x,y,z],[1,1,1],[0,angle,0])
 }
 function vein(points,r,c=gold){
  const list=points.map(p=>vec(...p))
  const curve=new T.CatmullRomCurve3(list)
  add(new T.TubeGeometry(curve,max(8,list.length*5),r,6,false),c)
 }
 function rod(a,b,ra,rb,c){
  const h=new T.CylinderGeometry(rb,ra,b-a,14)
  add(h,c,[0,(a+b)/2,0])
 }
 function jewel(p,s,c){
  stone(p,[s*.86,s*1.46,s*.69],gold)
  stone([p[0],p[1],p[2]+.26*s],[s*.71,s*1.22,s*.64],c)
  stone([p[0]-s*.19,p[1]+.5*s,p[2]+.81*s],s*.122,ivory)
 }
 function finish(){
  const geometry=mergeGeometries(bits)
  const mesh=new T.Mesh(geometry,metal())
  for(const g of bits)g.dispose()
  return mesh
 }
 return {add,stone,hoop,vein,rod,jewel,finish}
}
// An articulated cuff replaces the rigid bolero bridge. Each hoop follows
// the upper-arm twist; its loose mother-of-pearl skirt clears the elbow joint.
function cuff(h,side){
 const {id,look}=h
 const s=side
 const workshopPart=workshop()
 const {stone,vein,add,jewel,finish}=workshopPart
 function ring(x,r,wire,c){
  add(new T.TorusGeometry(r,wire,8,52),c,[s*x,0,0],[1,1,1],[0,PI*.5,0])
 }
 function wrap(x,x1,r,r1,color,scallop=0){
  const xyz=[],idx=[],steps=72
  for(let i=0;i<=steps;i++){
    const a=2*PI*i/steps
    const fl=sin(8*a)**2
    const r2=r1+scallop*fl*.28
    xyz.push(s*x,cos(a)*r,sin(a)*r,s*(x1+scallop*fl),cos(a)*r2,sin(a)*r2)
    const j=i*2;if(i<steps)idx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals()
  add(g,color)
 }
 const aqua=id===2
 const base=aqua?'#196880':'#462862'
 const shine=aqua?'#c9f4ff':'#bfa3ff'
 if(aqua){
  wrap(.097,.133,.048,.046,base)
  wrap(.096,.120,.0495,.064,ivory,.019)
  ring(.094,.049,.0023,gold)
  ring(.106,.056,.0018,pale)
  ring(.141,.0455,.002,gold)
  for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4
   const knots=[]
   for(let j=-4;j<=4;j++){
    const angle=a+j*PI/32
    const u=cos(j*PI/8)**2
    knots.push([s*(.12+.019*u),cos(angle)*(.064+.0055*u),sin(angle)*(.064+.0055*u)])
   }
   vein(knots,.0015,gold)
   const p=knots[4]
   stone(p,.0044,i%2===0?shine:colors[2],0,true)
  }
  jewel([s*.1,.037,.04],.011,colors[2])
 }else{
  wrap(.093,.136,.048,.044,base)
  for(const [x,r]of [[.092,.0495],[.101,.048],[.135,.0455]])ring(x,r,.0018,gold)
  for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4
   const path=[-.5,0,.5].map((d,j)=>[s*(j===1?.134:.101),cos(a+.785*d)*.048,sin(a+.785*d)*.048])
   vein(path,.0017,gold)
   stone([s*.111,cos(a)*.0475,sin(a)*.0475],.004,shine)
  }
  jewel([s*.113,.036,.036],.009,colors[id])
 }
 return finish()
}
function guard(side){
 const {stone,vein,add,jewel,finish}=workshop()
 const s=side,geometry=new T.CylinderGeometry(.031,.042,.137,36,2, true)
 add(geometry,'#34204e',[s*.129,0,0],[1,1,1],[0,0,-s*PI/2])
 for(const [x,r]of [[.061,.043],[.075,.042],[.176,.034],[.197,.032]])
  add(new T.TorusGeometry(r,.0027,8,40),gold,[s*x,0,0],[1,1,1],[0,PI*.5,0])
 for(let i=0;i<4;i++){
  const a=i*PI/2
  const at=(u,v)=>[s*u,cos(a+v)*(.05-.086*u),sin(a+v)*(.05-.086*u)]
  for(const sign of [-1,1])vein([at(.064,0),at(.114,.42*sign),at(.176,0)],.00175,pale)
  stone(at(.117,0),[.019,.005,.005],colors[1])
 }
 jewel([s*.106,0,.044],.012,'#b586ff')
 return finish()
}

function crown(h){
 const {id,joints,look}=h
 const {vein,stone,hoop,jewel,finish}=workshop()
 const col=colors[id],c=id===1?gold:pale
 const list=[]
 if(id===4){
  const wide=look==='bunny'?.022:0
  for(const s of [-1,1]){
   // Sweeping multi-pronged obsidian & royal-gold dragon horns
   const main=[[s*(.058+wide),.108,.038],[s*(.096+wide),.146,.018],[s*(.122+wide),.196,-.012],[s*(.106+wide),.248,-.036],[s*(.082+wide),.288,-.044]]
   vein(main,.0115,'#230710')
   vein(main.slice(1).map(([x,y,z],i)=>[x-s*.004,y+.004,z+.005*(1-i*.2)]),.0042,gold)
   const tine=[[s*(.094+wide),.152,.015],[s*(.134+wide),.178,.012],[s*(.154+wide),.216,-.004]]
   vein(tine,.0064,'#2b0914')
   stone([s*(.082+wide),.292,-.045],[.007,.022,.007],gold,-s*.24)
   stone([s*(.156+wide),.220,-.005],[.005,.016,.005],gold,-s*.48)
   for(const [hx,hy,hz,r] of [[.068+wide,.118,.032,.013],[.104+wide,.162,.008,.0105],[.116+wide,.212,-.020,.0082]]){
    hoop(s*hx,hy,hz,r,.0022,gold,s*.45)
   }
   const brow=[[0,.104,.096],[s*.034,.114,.086],[s*.064,.122,.058]]
   vein(brow,.0016,gold)
  }
  jewel([0,.102,.101],.0088,col)
  stone([0,.119,.099],[.0045,.013,.003],gold)
 }else if(id!==3){
  for(const s of [-1,1]){
   // Swept diadem with double strands following the slope of the fringe.
   let pts=[[0,.107,.087],[s*.032,.116,.08],[s*.062,.131,.056],[s*.079,.114,.024],[s*.084,.088,-.005]]
   pts=pts.map(([x,y,z])=>[x,y+(id===2?.006:0),z+(id===2?.018:.011)])
   vein(pts,.0014,c)
   vein(pts.map(([x,y,z])=>[x,y-.016*(1-Math.abs(x)/.086),z+.004]),.00082,gold)
   for(let i=1;i<8;i++){
    const f=i/8,fq=1-f
    const x=s*(.063*f),y=.107+.023*f-.016*fq
    stone([x,y+(id===2?.006:0),.103-.031*f*f+(id===2?.008:0)],i%3===0?.0028:.00152,i%2===0?col:ivory)
   }
   for(let j=0;j<3;j++)stone([s*(.014+.018*j),.112+.007*j+(id===2?.008:0),.099-.009*j+(id===2?.009:0)],[.004,.012-.002*j,.0026],c,-s*(.58+j*.13))
  }
  jewel([0,.095+(id===2?.005:0),.104+(id===2?.009:0)],.0074,col)
  if(id===1){
   for(let i=0;i<=10;i++){
    const a=i*PI/10-.4
    stone([-.067+.024*cos(a),.138+.026*sin(a),.046],[.0018,.0032*(1+sin(a)),.002],i%2?pale:gold,a-.98)
   }
   hoop(-.067,.138,.045,.024,.0017,gold,-.31)
  }
 }else{
  vein([[.071,.09,.04],[.057,.106,.073],[.038,.102,.087],[.014,.087,.093],[0,.079,.093]],.00095,gold)
  jewel([0,.079,.093],.0052,look==='night'?col:'#5375bf')
  for(let i=1;i<=5;i++)stone([.009*i,.079+i*.005,.093-.00044*i*i],.0019,i%2?pale:col)
 }
 list.push([joints.Head,finish()])
 const drops=[]
 if(id===1&&look==='field'){
  const w=workshop()
  w.hoop(0,0,0,.014,.0018,gold)
  for(let i=0;i<8;i++){
   const a=PI*i/4
   w.stone([sin(a)*.0135,cos(a)*.0135,.001],[.0022,i%2?.004:.009,.002],pale,-a)
  }
  w.jewel([0,0,.003],.0098,'#a783ff')
  const brooch=w.finish()
  brooch.position.set(0,.091,.156)
  list.push([joints.Chest,brooch])
  const chain=workshop()
  chain.vein([[0,-.018,.002],[0,-.03,.006],[0,-.043,.006]],.0013,gold)
  chain.stone([0,-.028,.005],.003,ivory)
  chain.jewel([0,-.05,.006],.0068,col)
  const drop=chain.finish()
  drop.position.copy(brooch.position)
  list.push([joints.Chest,drop]);drops.push(drop)
 }
 for(const s of [-1,1]){
  const arm=s===1?'L':'R'
  if((id===2&&look!=='towel'&&look!=='bunny') || (id===1&&look==='field'))list.push([joints['Upper_arm_'+arm],cuff(h,s)])
  if(id===1&&look==='field')list.push([joints['Lower_arm_'+arm],guard(s)])
  const e=workshop()
  const origin=[s*(id===3?.081:.074),.034,.023]
  e.stone([0,0,0],.0048,c)
  e.hoop(0,-.009,0,.007,.0011,gold,.48*s)
  e.vein([[0,-.015,0],[0,-.024,.002],[0,-.04,.003]],.00085,gold)
  e.stone([0,-.021,.002],.0032,pale)
  e.jewel([0,-.041,.003],.0078,col)
  const drop=e.finish();drop.position.fromArray(origin);drops.push(drop)
  list.push([joints.Head,drop])
  const w=workshop()
  // A rigid bangle sits above the joint and follows the forearm, not the palm.
  const radius=id===2?.026:.024
  for(let i=0;i<2;i++)w.add(new T.TorusGeometry(radius+i*.001,.0015,7,30),i?c:gold,[s*(.228-i*.01),0,.0085],[1,.99,1],[0,PI*.5,0])
  w.stone([s*.223,-radius,.009],[.0061,.0044,.0088],col)
  list.push([joints['Lower_arm_'+arm],w.finish()])
 }
 if(id===1||look==='night'||look==='towel'||id===2||id===4){
  const n=workshop()
  for(const s of [-1,1]){
   n.vein([[s*.059,.301,-.055],[s*.054,.298,-.011],[s*.027,.279,.026],[0,.252,.043]],.00155,gold)
   n.vein([[s*.053,.297,-.018],[s*.041,.292,.012],[s*.016,.282,.02],[0,.274,.029]],.00086,pale)
   for(let i=1;i<5;i++){
    const u=i/5
    n.stone([s*.04*u,.253+.04*u,.045-.03*u*u],i===2?.0037:.0025,ivory)
   }
  }
  n.jewel([0,.247,.046],.013,col)
  n.stone([0,.222,.055],[.004,.009,.004],gold)
  list.push([joints.Chest,n.finish()])
 }
 for(const [b,m]of list){b.add(m);m.name='jewelry'}
 return {list,drops}
}
function bow(){
 const {vein,stone,jewel,rod,hoop,finish}=workshop()
 rod(-.128,.128,.014,.014,ink[1])
 for(let j=-5;j<=5;j++)rod(j*.02-.002,j*.02+.002,.0149,.0149,gold)
 for(const s of [-1,1]){
  const p=[[0,s*.1,0],[.044,s*.18,0],[.036,s*.275,0],[-.062,s*.425,0],[-.128,s*.543,0],[-.116,s*.621,0]]
  vein(p,.017,ink[1])
  for(const r of [-1,1])vein(p.map(([x,y,z])=>[x+r*.012,y,z+.009]),.0048,gold)
  vein([[0,s*.095,.003],[.095,s*.215,.001],[.106,s*.334,0],[.044,s*.275,0]],.005,pale)
  vein([[.0,s*.13,.012],[-.078,s*.226,0],[-.119,s*.356,0],[-.055,s*.313,0],[.037,s*.204,0]],.005,gold)
  hoop(.013,s*.193,.016,.053,.005,gold)
  jewel([.012,s*.197,.023],.032,colors[1])
  for(let i=0;i<4;i++)stone([-.054-i*.021,s*(.326+i*.052),.013],[.012,.062,.009],i%2?pale:'#8256da',s*.36)
  stone([-.112,s*.64,0],[.017,.067,.013],pale,-s*.26)
  jewel([-.119,s*.557,.008],.018,colors[1])
 }
 return finish()
}
function wand(id){
 const {vein,stone,hoop,jewel,rod,finish}=workshop()
 const col=colors[id],trim=id===2?'#b8f8fa':'#d0d7ff'
 const end=id===2?.54:.565
 rod(-.92,end,.011,.015,ink[id])
 for(let i=-7;i<=6;i++)rod(i*.076-.0032,i*.076+.0032,.0145,.0157,gold)
 for(let i=0;i<4;i++){
  const k=[-.885,-.237,.26,.455][i]
  rod(k,k+.055,.0173,.024,gold)
  rod(k+.048,k+.057,.023,.022,trim)
 }
 stone([0,-.917,0],[.016,.078,.016],gold)
 if(id===2){
  for(let i=0;i<3;i++){
   hoop(0,.643,0,.101+i*.011,.0049,i===1?pale:gold,(i-1)*.86)
   stone([.107*sin(i*2),.643+.104*cos(i*2),0],.014,ivory)
  }
  stone([0,.643,0],.059,col,true,true)
  stone([-.022,.669,.045],.011,ivory)
  jewel([0,.785,.006],.025,col)
 }else{
  for(const z of [-1,1]){
   stone([0,.681,z*.002],[.055,.211,.021],gold)
   stone([0,.692,z*.008],[.048,.189,.025],trim)
   jewel([0,.566,z*.028],.031,col)
  }
  hoop(0,.556,0,.066,.006,gold)
 }
 for(const s of [-1,1]){
  const shape=[[0,.432,.01],[.061*s,.518,0],[.128*s,.57,0],[.169*s,.73,0],[.142*s,.673,.017]]
  vein(shape,.0076,gold)
  for(let i=0;i<3;i++){
   const x=(.086+.022*i)*s
   stone([x,.57+i*.029,0],[.013,.066,.014],i===1?gold:trim,-s*.55)
  }
  vein([[0,.436,0],[.064*s,.498,.02],[.079*s,.474,0],[.048*s,.457,0]],.0036,pale)
  jewel([.051*s,.442,0],.013,col)
 }
 return finish()
}
function foxTails(h){
 const source=h.parts.find(o=>o.name==='tail')
 if(!source)return []
 const orig=source.skeleton,base=h.joints.SK_Tail_Root
 const tails=[]
 for(const s of [-1,1])for(let j=0;j<4;j++){
  const mount=base.clone(true),map={}
  mount.traverse(b=>{map[b.name]=b})
  base.parent.add(mount)
  const sk=new T.Skeleton(orig.bones.map(b=>map[b.name]||b),orig.boneInverses.map(m=>m.clone()))
  const tail=new T.SkinnedMesh(source.geometry,source.material)
  tail.name='tail';tail.bind(sk,new T.Matrix4());tail.frustumCulled=false
  h.root.add(tail);h.skins.push(sk)
  tails.push({s,j,mount,tail,map})
 }
 h.extraTails=({t,aim,grip,ear,dance=0,allure=0})=>{
  const bloom=max(grip,allure*.92,dance*.76)
  for(const {s,j,mount,tail,map} of tails){
   const scale= j===0?.82+.17*max(aim,bloom):.95*bloom
   tail.visible=scale>.08
   if(!tail.visible)continue
   const open=.72+max(aim,bloom)*.26+.082*ear
   mount.scale.setScalar(scale)
   mount.rotation.set(.12+sin(t*1.25+j)*.057,-s*(.13+j*.06),s*((.45+j*.38)*open+.09*sin(t*1.29+s+j)))
   for(let i=1;i<=8;i++){
    const b=map['SK_Tail.00'+i]
    if(b)b.rotation.set(.081+.037*cos(t*1.7-i*.57),.016*s,s*(.074+.04*cos(t*1.72-i*.64+j)))
   }
  }
 }
 return tails
}
const v1=vec(),v2=vec(),v3=vec()
function connect(mesh,a,b,width){
 mesh.position.lerpVectors(a,b,.5)
 v3.subVectors(b,a)
 mesh.scale.set(width,v3.length(),width)
 mesh.quaternion.setFromUnitVectors(yAxis,v3.normalize())
}
function curve(a,b,t){
 const s=T.MathUtils.clamp((t-a)/(b-a),0,1)
 return s*s*(3-2*s)
}
function moonArrow(){
 const {stone,rod,add,finish}=workshop()
 rod(0,.84,.0037,.0041,'#aba0ff')
 rod(.768,.828,.0053,.006,gold)
 stone([0,.862,0],[.025,.078,.014],pale)
 stone([0,.853,.006],[.012,.055,.011],'#b99dff')
 for(let s of [-1,1]){
  add(new T.OctahedronGeometry(1,1),gold,[s*.019,.832,0],[.007,.052,.01],[0,0,s*.56])
  add(new T.OctahedronGeometry(1,1),'#d9bbff',[s*.011,.128,0],[.013,.061,.004],[0,0,s*.24])
 }
 rod(.082,.088,.006,.006,gold)
 return finish()
}
export function regalia(h,arm){
 const {id,joints,root}=h
 const props=crown(h),extras=foxTails(h),rack=new T.Group()
 root.add(rack)
 const item=arm?.node || (id===1?bow():wand(id))
 const ends=(arm?.string || [[-.116,.621,0],[-.116,-.621,0]]).map(x=>vec(...x))
 const bridge=ends[0].clone().lerp(ends[1],.5)
 const focus=vec(0,id === 2 ? .6404 : id === 4 ? .72 : .78,0)
 rack.add(item)
 const pool=[]
 function rod(color){
  const m=new T.Mesh(new T.CylinderGeometry(1,1,1,8),new T.MeshBasicMaterial({color}))
  pool.push(m);rack.add(m);return m
 }
 const thread=id===1?[rod('#ffdcf9'),rod('#ffdcf9'),moonArrow()]:[]
 if(thread.length)rack.add(thread[2])
 const aura=new T.Group()
 rack.add(aura)
 const rays=[]
 for(let i=0;i<3;i++){
  const g=new T.Mesh(new T.TorusGeometry(.2+i*.066,i===0?.0034:.0019,6,64),new T.MeshBasicMaterial({color:i===1?pale:colors[id],transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  aura.add(g);rays.push(g)
 }
 const sparkle=new T.InstancedMesh(new T.OctahedronGeometry(.0064),new T.MeshBasicMaterial({color:colors[id]}),30)
 aura.add(sparkle);sparkle.frustumCulled=false
 const dummy=new T.Object3D()
 const inverse=new T.Matrix4()
 const grip=(bone,s,x,y,z)=>vec(s*x,y,z).applyMatrix4(bone.matrixWorld).applyMatrix4(inverse)
 h.decorate=({age,t,act,aim,grip:hold,cast,thrust,wave,turn,attack,vel,ear})=>{
  props.drops.forEach((o,i)=>{o.rotation.z=.11*sin(t*1.73+i*.4)-.12*turn-.141*vel;o.rotation.x=-.06+.045*cos(t*2)})
  rack.visible=act==='weapon'&&age>.44&&age<3.06
  if(!rack.visible)return
  inverse.copy(root.matrixWorld).invert()
  const left=grip(joints.Hand_L,1,.078,-([0,.03165,.03345,.03590,.0345][id]||.034),0)
  const right=grip(joints.Hand_R,-1,.124,-.014,.01)
  const scale=curve(.42,.74,age)*(1-curve(2.61,3.08,age))
  item.position.copy(left);item.scale.setScalar(scale)
  if(id===1){
   const along=left.clone().sub(right).normalize(),normal=vec().crossVectors(along,yAxis).normalize()
   item.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along,vec().crossVectors(normal,along).normalize(),normal))
   const release=curve(1.86,2.08,age)
   const point=v=>v.clone().multiplyScalar(scale).applyQuaternion(item.quaternion).add(left)
   const nock=right.clone().lerp(point(bridge).addScaledVector(yAxis,.046),release)
   thread[0].visible=thread[1].visible=scale>.94
   connect(thread[0],point(ends[0]),nock,.0018)
   connect(thread[1],point(ends[1]),nock,.0018)
   const arrow=thread[2]
   arrow.visible=age>.71&&age<2.19
   const path=left.clone().addScaledVector(yAxis,.046).addScaledVector(normal,.018).sub(nock).normalize()
   arrow.position.copy(nock).addScaledVector(path,curve(1.91,2.19,age)*1.98)
   arrow.quaternion.setFromUnitVectors(yAxis,path)
   arrow.scale.setScalar(curve(.71,.95,age)*(1-curve(2.1,2.19,age)))
   aura.position.copy(left)
   aura.quaternion.copy(item.quaternion).multiply(new T.Quaternion().setFromAxisAngle(yAxis,PI*.5))
  }else{
   // The rendered grip must follow the smoothed pose, including at low frame
   // rates. Sampling the ideal target here would momentarily pierce the fingers.
   const shaft=vec(0,0,1).transformDirection(joints.Hand_L.matrixWorld).transformDirection(inverse)
   item.quaternion.setFromUnitVectors(yAxis,shaft)
   aura.position.copy(focus).multiplyScalar(scale).applyQuaternion(item.quaternion).add(left)
   aura.quaternion.copy(item.quaternion)
  }
  const power=curve(.78,1.64,age)*(1-curve(2.03,2.64,age))
  aura.visible=power>.02
  if(!aura.visible)return
  aura.scale.setScalar(.36+.75*power+.55*curve(1.83,2.45,age))
  rays.forEach((g,i)=>{g.rotation.set(.6*sin(t*1.92+i),i===1?.8:.17,age+i);g.material.opacity=power*.8})
  for(let i=0;i<30;i++){
   const turn=age*1.91+i*2.41,spread=.084+(i%6)*.061
   dummy.position.set(sin(turn)*spread,cos(turn)*spread,sin(i*2.4+age*2)*.09)
   dummy.scale.setScalar((1+.82*sin(age*5.1+i))*power*.86);dummy.scale.y*=2.4
   dummy.rotation.z=turn;dummy.updateMatrix();sparkle.setMatrixAt(i,dummy.matrix)
  }
  sparkle.instanceMatrix.needsUpdate=true
 }
 h.disposeDecor=()=>{
  arm?.dispose()
  for(const [,m]of props.list){m.geometry.dispose();m.material.dispose();m.removeFromParent()}
  rack.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}})
  for(const e of extras){e.mount.removeFromParent();e.tail.removeFromParent()}
  rack.removeFromParent()
 }
}
