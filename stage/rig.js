import * as T from 'three'
const {sin,cos,min,max,abs,sqrt,PI,exp}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Q=()=>new T.Quaternion()
const rotation=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'ZYX'))
const clamp=x=>max(0,min(1,x))
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const phase=(t,start,rise,fall,end)=>ease(start,rise,t)*(1-ease(fall,end,t))
const blend=(a,b,t)=>a+(b-a)*t
const directions=[[-1,'R'],[1,'L']]
const bind=(b)=>b.userData.rest
const rest=(b)=>b.userData.origin
const down=V(0,-1,0),up=V(0,1,0),forward=V(0,0,1)
// Metric two-bone solution. The pole selects an elbow/knee plane and the end point
// is clamped before solving so that a long reach never stretches the fingers.
function solve(origin,target,pole,lenA,lenB){
 const ray=target.clone().sub(origin),length=ray.length()
 ray.normalize()
 const reach=T.MathUtils.clamp(length,abs(lenA-lenB)+.0001,lenA+lenB-.00018)
 const midpoint=(reach*reach+lenA*lenA-lenB*lenB)/(2*reach)
 const altitude=sqrt(max(0,lenA*lenA-midpoint*midpoint))
 const transverse=pole.clone().addScaledVector(ray,-ray.dot(pole)).normalize()
 const elbow=ray.clone().multiplyScalar(midpoint).addScaledVector(transverse,altitude)
 const wrist=ray.multiplyScalar(reach)
 return [elbow.normalize(),wrist.addScaledVector(elbow,-lenA).normalize()]
}
function limb(axis,palm,side){
 const x=axis.clone().normalize().multiplyScalar(side)
 const z=V().crossVectors(palm,x)
 if(z.lengthSq()<1e-6)z.crossVectors(forward,x)
 z.normalize()
 const y=V().crossVectors(z,x).normalize()
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function legs(b,hipsQ,step,balance,load){
 const hips=b.Hips,plans=[]
 let drop=0
 for(const [s,k]of directions){
  const leg=b['Upper_leg_'+k],shin=b['lower_leg_'+k],ankle=b['Foot_'+k]
  const hip=rest(leg).clone().applyQuaternion(hipsQ).add(hips.position)
  const foot=bind(ankle).clone()
  // Plant the weight-bearing foot and set the other a half step in front.
  // All three ankle targets stay fixed through a breath or a head movement.
  const support=s===balance
  foot.x=s*blend(.098,support?.079:.061,load)
  foot.z+=blend(s*step,support?-.009:.101,load)
  const reach=rest(shin).length()+rest(ankle).length()
  const v=hip.clone().sub(foot)
  drop=max(drop,v.y-sqrt(max(0,reach*reach-v.x*v.x-v.z*v.z))+.0009)
  plans.push({s,k,leg,shin,ankle,hip,foot,support})
 }
 hips.position.y-=drop
 for(const {s,k,leg,shin,ankle,hip,foot,support} of plans){
  hip.y-=drop
  const turnout=blend(.085,support?.18:.095,load)
  const [a,c]=solve(hip,foot,V(turnout*s,0,1),rest(shin).length(),rest(ankle).length())
  const q1=Q().setFromUnitVectors(rest(shin).clone().normalize(),a)
  const q2=Q().setFromUnitVectors(rest(ankle).clone().normalize(),c)
  leg.quaternion.copy(hipsQ).invert().multiply(q1)
  shin.quaternion.copy(q1).invert().multiply(q2)
  ankle.quaternion.copy(q2).invert().multiply(rotation(0,turnout*s,0))
 }
}
// Curl measured in the three local phalanges. The grip diameters are
// 28.3, 30.9 and 34.8 mm. One clenched-fist pose would crush the fingertips
// into the staff and, more visibly, through the spear in mid-thrust.
const wraps = [
 null,
 [[1.117,1.269,.700],[1.249,1.173,.669],[1.052,1.239,.700],[.804,1.199,.616]],
 [[1.077,1.191,.670],[1.197,1.103,.647],[1.034,1.159,.636],[.793,1.104,.541]],
 [[1.080,1.061,.557],[1.177,1.012,.530],[1.053,1.015,.535],[.764,.987,.444]],
 [[1.077,1.191,.670],[1.197,1.103,.647],[1.034,1.159,.636],[.793,1.104,.541]]
]
const thumbCurl=[[-.286,.172,-.599],[-.363,.501,-.581],[-.18,.11,-.38]]
function arm(h,s,k,a,alpha){
 const {joints:b,id,look}=h
 const {t,wave,beat,reach,turn,bend,offer,grip,aim,cast,thrust,draw,flinch,handed,heart,dance,allure=0}=a
 // Room for cuffs, loose brocade and the longest part of the skirt.
 const spread0=look==='gala'?.37:look==='night'?[0,.375,.285,.365][id]||.32:[0,.301,.286,.366][id]||.30
 const upper=b['Upper_arm_'+k],lower=b['Lower_arm_'+k],hand=b['Hand_'+k]
 const waveArm=s*handed>0?wave:0
 const giving=s*handed>0?offer:0
 const holding=s>0?grip:0
 const pulling=s<0&&id===1?grip:0
 const near=s<0?heart:0
 const seduce=allure
 const raise=waveArm+.4*giving+.35*holding+.32*(s<0?seduce:0)
 const shoulder=b['Shoulder_'+k]
 const draped=id===3||(id===1||id===4)&&look==='night'
 shoulder.rotation.set(.0,-s*(bend*.052+.067*raise),s*(.01*sin(t*1.7)+.106*raise+.17*flinch))
 const origin=rest(upper).clone().applyQuaternion(shoulder.quaternion).add(bind(shoulder))
 const drift=.007*sin(t*1.43+s)+.014*s*turn
 let wrist=V(s*(spread0+.007*(s===1)+drift+.025*dance),.968+.019*s+.007*sin(t*1.57+s),.127+.034*s+.078*bend)
 if(id===3){
  wrist.x+=s*.093*bend
  wrist.y+=.067*bend
  wrist.z+=.045*bend
 }
 let palm=V(-s,-.13,.13),fingers=V(-s*.11,-1,.024)
 let pole=V(s*1.09,-.74,-.76)
 // The shape of a sleeve determines how far a resting forearm can settle.
 // Fade to the common approach pose before lifting a hand or drawing a weapon.
 const restPose=1-ease(.018,.56,max(grip,bend,dance,waveArm,giving,near,seduce))
 if(restPose){
  const coat=look==='gala'||look==='night'&&id!==2||id===3
  const slide=.006*sin(t*1.22+s*1.12)
  const raised=id===2?s<0:s>0
  const sweep=s*(look==='gala'?.067:coat?.135:0)
  let destination=V(s*(look==='night'&&id===1?.358:coat?.326:id===1?.288:.268)+drift,.958+slide+(coat?.032:0),.146+.014*sin(t*1.08))
  let curve=V(-.14*s,-1,.068)
  let facing=V(-s,-.08,-.21)
  if(raised&&id===1){
   destination=V(.229+sweep+drift,(look==='night'?1.038:1.108)+slide,(look==='gala'?.237:coat?.211:.181)+.006*sin(t))
   curve=coat?V(-.17,-1,.027):V(-.36,-1,-.18)
   facing=V(-.56,.04,-.88)
  }else if(raised&&id===2){
   destination=V(-.354+drift,1.073+slide,.274+.009*cos(t*1.24))
   curve=V(-.82,.06,1)
   facing=V(.22,.97,.05)
  }else if(raised){
   destination=V(.348+drift,1.066+slide,.201+.008*cos(t))
   curve=V(-.31,-1,.18)
   facing=V(-.8,-.13,-.61)
  }
  wrist.lerp(destination,restPose)
  wrist.x+=s*.017*flinch
  wrist.y+=.024*flinch
  wrist.z+=.013*flinch
  palm.lerp(facing,restPose)
  fingers.lerp(curve,restPose)
  pole.lerp(V(s*(raised?1.02:.86),-.63,raised?-.74:-.86),restPose)
 }
 if(look==='gala'&&s>0)wrist.z+=.052*sin(PI*restPose)*bend**.25
 // Arc to the side of the face. A short roll in the wrist follows the elbow.
 if(waveArm){
  wrist.lerp(V(s*(.402+.014*beat),1.52+.028*cos(beat),.207),waveArm)
  wrist.z+=.096*sin(waveArm*PI)
  palm.lerp(V(-s*.13,.087,1),waveArm)
  fingers.lerp(V(.39*beat+s*.1,1,.14),waveArm)
  fingers.x+=s*.43*sin(waveArm*PI)
  pole.lerp(V(s*.3,-1,-.15),waveArm)
 }
 if(giving){
  wrist.lerp(V(s*(.285+.048*turn+(draped?.065:0)),1.214+.034*reach,.392+.053*reach),giving)
  // The free forearm must travel outside the bell sleeve. The fox
  // instead meets the palm beside the hip ribbon.
  if(s>0&&look==='night')wrist.x+=(id===1?.061:id===3?-.06:0)*giving
  pole.lerp(V(1.18*s,-.91,-.06),giving)
  palm.lerp(V(-.26*s,.97,.18),giving)
  fingers.lerp(V(-.24*s,.24,1),giving)
 }
 if(near){
  // The hand follows an outward arc around the ribs before it folds in.
  const clearance=id===2?.30:look==='night'?.35:id===3?.301:.263
  wrist.lerp(V(-.063,1.391,clearance),near)
  wrist.z+=.173*sin(near*PI)
  wrist.x-=.031*sin(near*PI)
  pole.lerp(V(-1.22,-.94,.12),near)
  palm.lerp(V(.1,-.35,-1),near)
  fingers.lerp(V(.7,.58,-.31),near)
 }
 if(dance){
  wrist.lerp(V(s*.511,1.197+s*.138*cos(t*2.2),.241+s*.102*sin(t*2)),dance)
  pole.lerp(V(s*.28,-1,-.22),dance)
  palm.lerp(V(-.07*s,.82,.55),dance)
  fingers.lerp(V(s,.33*cos(t*2+s),.21),dance)
 }
 if(seduce){
  if(s<0){
   const clearZ=look==='night'?.285:id===3?.265:.242
   wrist.lerp(V(-.205+.016*sin(t*2.1),1.465+.022*cos(t*1.9),clearZ),seduce)
   wrist.z+=.095*sin(seduce*PI)
   pole.lerp(V(-1.12,-.78,-.08),seduce)
   palm.lerp(V(.42,-.18,-.89),seduce)
   fingers.lerp(V(.48,.84,-.24),seduce)
  }else{
   const hipX=draped?.335:.255
   wrist.lerp(V(hipX+.014*sin(t*1.8),1.005+.016*cos(t*1.8),.178),seduce)
   pole.lerp(V(.98,-.62,-.68),seduce)
   palm.lerp(V(-.88,-.28,-.38),seduce)
   fingers.lerp(V(-.24,-1,.16),seduce)
  }
 }
 if(holding){
  const leftTarget=id===1?V(.505+.093*draw,1.227+.203*aim,.201+.051*aim):
     (id===2||id===4)?V(.39+.043*cast,1.143+.276*cast,.241+.103*cast):
     V(.424-.017*thrust,1.13+.17*aim,.222+.308*thrust)
  wrist.lerp(leftTarget,holding)
  pole.lerp(V(.47,id===3?-1.01:-1,id===3?-.04:-.112),holding)
  palm.lerp(V(-1,.068,.05),holding)
  fingers.lerp(V(.05,.023,1),holding)
  if(id!==1){
    // Convert the attack vector from the room into the animated shoulder's
    // parent space. Roll both the wrist and its elbow pole before solving IK.
    const axis=(id===2||id===4)?V(.15-.34*cast,.97,.11+.19*cast):V(.23-.56*thrust,1-.72*thrust,.06+1.7*thrust)
    const local=shoulder.parent.getWorldQuaternion(Q()).invert().multiply(h.root.getWorldQuaternion(Q()))
    axis.normalize().applyQuaternion(local)
    const old=V().crossVectors(palm,fingers).normalize()
    const rotation=Q().identity().slerp(Q().setFromUnitVectors(old,axis),ease(.24,.9,holding))
    palm.applyQuaternion(rotation)
    fingers.applyQuaternion(rotation)
    if(id===3){pole.lerp(V(.77,-.67,-.208),thrust);wrist.x-=.0255*holding}
  }
 }
 if(pulling){
  // Nock on the outside of the bodice. Keep a continuous follow-through after
  // release; reaching across the string would put the elbow through the ribs.
  wrist.lerp(V(-.083-.134*draw,1.248+.18*aim,.354-(draped?.027:.066)*draw),pulling)
  wrist.z+=.117*sin(pulling*PI)
  wrist.x-=.073*sin(pulling*PI)
  pole.lerp(V(-1.4,-.61+.99*draw,.41),pulling)
  palm.lerp(V(.16,-.1,-1),pulling)
  fingers.lerp(V(1,.08,.09),pulling)
 }
 const length=rest(lower).length()
 const [a1,a2]=solve(origin,wrist,pole,length,rest(hand).length())
 // Preserve bone lengths while keeping an outer corridor for each sleeve.
 // The hand may fall a few millimetres short of an unreachable target. The
 // prop is attached to that actual hand, never to the IK target.
 const forwardReach=ease(.03,.25,a1.z*length)
 const space=id===3?.029*bend+.066*holding+.018*a.offer:0
 const clearance=space+(draped ? .61 : id===2 ? .404 : .47)+forwardReach*(draped?.175:.135)
 const adjust=clearance-a1.x*s
 if(adjust>0){
  const d=adjust<.09?adjust*ease(0,.09,adjust):adjust
  const x=clamp(a1.x*s+d)
  const scale=sqrt((1-x*x)/max(1e-7,1-a1.x*a1.x))
  a1.set(x*s,a1.y*scale,a1.z*scale).normalize()
  a2.copy(wrist).sub(origin).addScaledVector(a1,-length).normalize()
 }
 let palmU=V(-s,.04,.18)
 let palmL=V(-s,.11,.12).lerp(palm,.7)
 if(abs(palmU.dot(a1))>.92)palmU.z=.66
 if(abs(palmL.clone().normalize().dot(a2))>.91)palmL.y-=.49
 const qU=limb(a1,palmU,s),qL=limb(a2,palmL,s),qH=limb(fingers,palm,s)
 if(id===2||draped){
  const hinge=Q().setFromUnitVectors(a1,a2).multiply(qU)
  // Transport the elbow plane into the forearm. The wrap follows
  // the remaining palm roll at the hand instead of inverting the cuff.
  const carry=id===2 ? .83*dance+.54*near+.19*bend :
    id===3 ? .27*dance+.45*near+.073*bend+.34*waveArm+.679*holding :
    .60*dance+.60*near+.46*pulling+.28*waveArm
  qL.slerp(hinge,carry)
 }
 // Keep the fingers with the forearm while lifting the palm. Transport
 // the hand's roll in the plane of the hinge. Only limit lateral bend
 // during the transition, so the raised palm can still wave freely.
 if(waveArm>0 && waveArm<1){
  const ray=V(s,0,0).applyQuaternion(qH)
  const angle=ray.angleTo(a2)
  const lift=ease(.015,.19,waveArm)*(1-ease(.71,.99,waveArm))
  if(angle>.42){
   const limit=.42+.235*Math.tanh((angle-.42)/.235)
   const swing=Q().setFromUnitVectors(ray,a2)
   qH.premultiply(Q().slerp(swing,lift*(1-limit/angle)))
  }
 }
 const jq=Q()
 upper.quaternion.slerp(jq.copy(shoulder.quaternion).invert().multiply(qU),alpha)
 lower.quaternion.slerp(jq.copy(qU).invert().multiply(qL),alpha)
 hand.quaternion.slerp(jq.copy(qL).invert().multiply(qH),alpha)
 const wristTwist=hand.quaternion.x
 for(const tag of ['Lower_arm_Twist_','Lower_arm_Cloth_Twist_'])if(b[tag+k])b[tag+k].rotation.x=.61*wristTwist
 const wrap=holding+.38*pulling
 for(const [i,f]of ['Index','Middle','Ring','Little','Thumb'].entries()){
  const curled=(.163+.077*i+.04*restPose+.023*sin(t*2.13+i))*(1-.94*waveArm-.42*giving-.48*dance-.52*near)
  const spread=(i-1.5)*(.021+.10*waveArm+.043*dance+.052*giving)*(1-wrap)
  for(const [j,section]of ['Proximal','Intermediate','Distal'].entries()){
   const finger=b[f+' '+section+'_'+k]
   const hook=blend(curled*[.85,1.1,.64][j],wraps[id][i]?.[j] ?? 0,wrap)
   const desired=i===4?rotation(-.52*wrap,s*(.11+.13*wrap),-s*(.106+.41*wrap)):
    rotation(0,j===0?s*spread:0,-s*hook)
   if(i===4&&holding)desired.slerp(rotation(...thumbCurl[j]),holding)
   finger.quaternion.slerp(desired,alpha)
  }
 }
}
function addition(h,a){
 const {root,joints:b,id}=h
 const {t,wave,turn,bend,beat,flinch,ear,vel,combat,dance}=a
 const float=sin(t*1.75),wind=sin(t*1.18-.32)
 function rot(k,x=0,y=0,z=0){
  if(b[k])b[k].rotation.set(x,y,z,'ZYX')
 }
 const q=Q()
 function hang(k,tilt,twist,spread,scale=1,damping=1){
  const joint=b[k]
  if(!joint)return
  joint.parent.getWorldQuaternion(q)
  q.invert().multiply(root.quaternion).multiply(rotation(tilt,twist,spread))
  joint.quaternion.identity().slerp(q,damping)
  joint.scale.setScalar(scale)
 }
 // Keep the ear bases, hair roots and pins on the head bone. Only the flexible tips lag.
 const swing=.033*wind-.077*turn-.071*vel
 rot('KM_PonyTail_Hair',.02+.06*float+.14*bend,.078*wind+turn*.18,.071*wind+.17*vel)
 rot('KM_PonyTail_Hair_Cover',.049*sin(t*1.73-1)+bend*.14,.0,-.041*sin(t*2-.5)+.12*vel)
 rot('KM_Acc_01_Root',.008*float,0,.018*wind)
 rot('Back',.071+.013*float+.22*bend,.035*turn,swing*.42)
 rot('Divine_Back_Sway',.048+.015*float+.18*bend,.03*turn,swing*.38)
 rot('Side_2',.016*float-.08*bend,.01*turn,swing*.35)
 rot('P_BackHair_Root',.022*float,0,swing*.34)
 rot('P_SideHair1_Root',.014*float,0,swing*.37)
 rot('P_ForeHair1_Root',.008*float,0,swing*.13)
 // Draw the brocade panel and both tassels ahead of the leading knee.
 const step=1-ease(.025,.92,max(a.grip,dance,bend))
 // The train is sewn to a waist band. It should not keep the spine's
 // forward angle as she bows or follow the full turn of her upper body.
 rot('Skirt_Root',-.175*bend,-.064*turn,.014*wind+.09*turn)
 const ribbon=b.NeckRibbon_Const
 if(ribbon){
  ribbon.quaternion.identity().slerp(q.copy(b.Neck.quaternion).invert(),.84)
  ribbon.position.copy(rest(ribbon))
  ribbon.position.z-=.013*a.aim
 }
 for(const edge of ['F','R','L'])rot('Curtain_'+edge+'_1_1',-.105*step-.027-.042*bend,0,.019*wind)
 for(const strand of ['005','006']){
  rot('SK_ObiRibbon1.'+strand+'_1_1',-.149*step-.047-.092*bend,0,.041*step+.013*wind)
  for(let i=2;i<=9;i++)rot('SK_ObiRibbon1.'+strand+'_1_'+i,.018*sin(t*1.82-.5*i),0,.016*sin(t*1.46-.45*i)-.015*vel)
 }
 for(let i=0;i<3;i++)hang('NiY_HeadpieceString'+(i?i+1:''),.006,.014,swing*(1+.15*i),1,.73)
 hang('SK_ Kanzashi2_Deco',.017*float,0,swing*1.8,1,.77)
 hang('SK_ KanzashiDeco',0,.05*float,swing*.86,1,.58)
 for(const [s,k] of directions){
  const flutter=.104+.067*sin(t*1.81+s)-.07*s*turn
  const lift=s===a.handed?wave:0
  const fold=s<0?max(a.heart,a.allure||0):0
  // A wide sleeve turns around the forearm under gravity. Do not roll its
  // upper seam through the inside of the arm when the palm faces upwards.
  if(id===3){
   const gravity=V(0,-1,0).applyQuaternion(b['Lower_arm_'+k].getWorldQuaternion(q).invert())
   const roll=Math.atan2(-gravity.z,-gravity.y)
   const liftSleeve=ease(1.28,2.33,roll)*(1-ease(.88,.994,abs(gravity.x)))
   rot('SK_Lower_arm.'+k,1.58*liftSleeve)
   rot('SK_Upper_arm.'+k,.54*liftSleeve)
   rot('NiY_SodeLow_'+k,1.05*liftSleeve*(1-.72*fold))
   const outer=b['SK_Lower_arm.'+k]
   if(outer)outer.scale.x=.958-.107*max(dance,fold,lift,a.offer,a.thrust)
  }
  for(const sleeve of ['SK_SodeLow_','SK_SodeUp_']){
   hang(sleeve+k,.31+.24*bend-.239*a.thrust-.52*fold-.17*lift+.075*a.offer,.067*wind,s*(flutter+.08+.15*fold),.82+.12*lift+.06*dance,.74+.19*max(lift,fold))
  }
  for(const sleeve of ['NiY_SodeRootLow_','NiY_SodeRootUP_']){
   hang(sleeve+k,.085+.18*bend-.14*fold-.14*lift+.06*a.offer,.055*wind,s*(.115+.048*sin(t*1.81+s)+.175*fold-.05*s*turn),.84+.10*lift+.05*dance,.93+.05*max(lift,fold))
  }
  for(let n=1;n<=3;n++) hang('arm_tentacle_'+n+'_'+k,.04*float,0,s*(.27+.041*sin(t*1.71+n)),.76)
  const cuff=b['Cardigan_Hand_1_'+k]
  if(cuff){
   const rise=max(fold,lift,a.grip,dance,a.offer)
   cuff.position.copy(rest(cuff))
   cuff.position.x-=s*(.022+.024*rise-.024*a.grip)
   const gravity=V(0,-1,0).applyQuaternion(b['Lower_arm_'+k].getWorldQuaternion(q).invert())
   const roll=Math.atan2(-gravity.z,-gravity.y)
   cuff.rotation.set(ease(.72,2.5,roll)*1.05-.1*fold,.08*fold*s,-.04*s*fold,'ZYX')
   b['Cardigan_Hand_2_'+k].scale.y=1-.25*rise-.22*a.grip
   b['Cardigan_Hand_3_'+k].scale.y=1-.17*rise
   // The right bell sleeve folds toward the forearm as the wrist turns.
   // Keep the cuff's child cords on this same transform throughout the draw.
   if(k==='R'){
    const raise=a.grip*ease(.13,.88,a.aim),close=ease(.21,.88,fold)
    cuff.position.x+=.01948*close-.01137*raise
    cuff.position.y+=0.02721*raise-0.01458*close
    cuff.position.z+=0.03658*raise+0.01583*close
    cuff.rotation.x+=0.55297*raise+0.38606*close
    cuff.rotation.y+=0.07695*raise+0.09975*close
    cuff.rotation.z-=.18289*raise+.02908*close
    b['Cardigan_Hand_2_'+k].scale.y+=0.04616*raise-0.04196*close
   }
  }
  // The front shoulder cord falls inward. The forearm cord clears
  // the hand on the outside and relaxes when both arms extend.
  if(cuff)for(let i=1;i<=2;i++)for(const section of ['Upper','Lower','Hand']){
   const upper=i===2&&section==='Upper',lower=i===2&&section==='Lower'
   // The second drawstring swings forward while the right wrist crosses the chest.
   const lean=upper?.32:lower?-.3*(1-dance)+.31*sin(PI*fold):0
   const outward=upper?-.235:lower?-.41*(1-dance):0
   hang('Cardigan_'+section+'_String_'+i+'_1_'+k,-.23*(i===1?-1:1)-.025*bend-.48*fold-.23*dance+lean,.03*wind,s*(.16+flutter+.015*i+outward+(upper||i===2?0:.12*a.offer)),.85)
  }
  const ribbonOpen=.18*max(dance,a.combat,a.allure||0)
  rot('SK_SodeTail_1_'+k,.035-.086*bend+.032*float,.039*sin(t*1.55+s),-s*(.235-ribbonOpen)+s*.032*float+.085*turn)
  for(let i=2;i<=9;i++){
   rot('SK_SodeTail_'+i+'_'+k,.015*sin(t*1.72-.48*i+s),.012*cos(t*1.38-.34*i),-s*.013+.022*sin(t*1.52-.52*i+s*.7)-.016*vel)
  }
  const twitch=ear*(.26+.16*sin(t*14+s))
  rot('SK_Ears_1_'+k,.036*float-.142*ear,.044*sin(t*1.52+s),-s*(.024*wind+twitch+.09*flinch+.047*wave))
  rot('SK_Ears_2_'+k,.055*sin(t*1.82+s)+.10*twitch,0,-s*(.083*ear+.02*float))
  rot('VB_ear_'+k+'.001',.045*float-.16*ear+.05*dance,.05*sin(t*1.6+s),-s*(.04+.035*wind+twitch*1.1+.08*(a.allure||0)))
  rot('VB_ear_'+k+'.002',.07*sin(t*1.95+s)+.12*twitch,0,-s*(.06*ear+.03*float+.05*dance))
  // Keep the embroidered loop sewn to the shoulder, let its last two
  // pieces hang down when the sleeve swings out during the dance.
  const cord='NiY_ArmString_'+k
  if(b[cord]){
   rot(cord,.045*float,s*.37,s*(.16+.034*wind))
   const hangCord=(key,factor)=>{
    const strand=b[key], axis=V(s,0,0)
    const drop=V(s*(.15+.062*wind),-1,.06*float-.067)
     .applyQuaternion(root.quaternion).applyQuaternion(strand.parent.getWorldQuaternion(q).invert()).normalize()
    axis.lerp(drop,factor).normalize()
    strand.quaternion.setFromUnitVectors(V(s,0,0),axis)
   }
   hangCord(cord+'.001',.26)
   hangCord(cord+'.002',.42)
   // As her right elbow sweeps inward, move both tassel links together
   // about the stitched pivot. Keep their free fall on the initial step.
   if(k==='R'&&dance>0){
    const sweep=dance*ease(1.57,2.37,a.age)
    b[cord+'.001'].quaternion.multiply(Q().setFromEuler(new T.Euler(.395*sweep,.196*sweep,.36*sweep,'XYZ')))
   }
  }
  rot('NiY_WRString1_'+k,0,-s*.32,s*.84)
  rot('NiY_WRString2_'+k,0,s*.18,s*1.16)
 }
 rot('SK_Tail_Root',.14+.081*float+.06*bend,.168*wind+.22*turn,-.27+.157*wind)
 for(let i=1;i<=8;i++)rot('SK_Tail.00'+i,-.027+.032*sin(t*1.92-.6*i),0,-.105+.054*sin(t*1.62-.47*i)-.042*ear)
 rot('VB_tail.001',.06*sin(t*3.2)+.08*dance,.09*cos(t*2.7),0)
 rot('VB_tail.002',.08*sin(t*3.2-.6),0,.07*sin(t*2.9))
 rot('Tail_Devil',.18+.06*float,.14*wind+.18*turn,.12*sin(t*1.5))
 for(let i=1;i<=6;i++)rot('Tail_Devil.00'+i,.06+.045*sin(t*1.85-.55*i),0,.085*sin(t*1.55-.48*i))
 rot('BackRibbon',.02*wind,0,.057*float)
 if(h.extraTails)h.extraTails(a)
}
function bustPhysics(h,a,state,delta,snap){
 const b=h.joints
 if(!b.Breast_L||!b.Breast_R)return
 const {t,age:x,dance,heart,bend,flinch,ear,turn,vel,attack,allure=0}=a
 let spring=h.bust
 if(!spring){
  spring=h.bust={px:0,vx:0,py:0,vy:0,prevTurn:turn,prevAct:a.act}
  h.jiggle=(power=1,side=0)=>{
   spring.vx-=power*2.15
   spring.vy+=(side||1)*power*1.25
  }
 }
 if(!state.photo&&!snap&&delta>0){
  const dt=min(delta,.05)
  if(spring.prevAct!==a.act){
   spring.prevAct=a.act
   if(a.act!=='idle')spring.vx-=.85
  }
  const dTurn=turn-spring.prevTurn
  spring.prevTurn=turn
  spring.vy+=clamp(-vel*2.4-dTurn*9.5,-2.8,2.8)*dt*14
  spring.vx-=abs(vel)*1.35*dt*10
  const omega=21.5,damp=2*.23*omega
  spring.vx+=(-omega*omega*spring.px-damp*spring.vx)*dt
  spring.px=T.MathUtils.clamp(spring.px+spring.vx*dt,-.13,.13)
  spring.vy+=(-omega*omega*spring.py-damp*spring.vy)*dt
  spring.py=T.MathUtils.clamp(spring.py+spring.vy*dt,-.11,.11)
 }
 const jx=state.photo?0:spring.px
 const jy=state.photo?0:spring.py
 const breath=sin(1.83*t-.63*h.id)
 const posePitch=-.015*breath-.038*dance*sin(x*4.4)-.032*allure*sin(x*3.1)+.036*bend-.044*flinch*cos(x*14)-.042*sin(attack*PI)-.018*ear
 const poseSway=-.026*turn+.024*dance*cos(x*2.2)+.022*allure*cos(x*2.4)
 for(const [s,k] of directions){
  const bone=b['Breast_'+k]
  if(!bone)continue
  const lag=s>0?1:.88
  const pitch=T.MathUtils.clamp(posePitch+jx*lag-.014*(s<0?heart:0),-.15,.15)
  const sway=T.MathUtils.clamp(poseSway+jy*lag-s*.018*heart,-.12,.12)
  bone.position.copy(rest(bone))
  bone.position.y+=-pitch*.014
  bone.rotation.set(pitch,sway,s*pitch*.18,'ZYX')
 }
}
function expressions(h,a,dt,alpha){
 const {t,mood,age,voice,flinch,ear,wave,offer,heart,dance,combat,bend,allure=0}=a
 const f=h.face
 const beat=(t+h.id*.55)%5.47
 const blink=Math.max(phase(beat,.84,.927,.974,1.115),phase(beat,4.036,4.088,4.144,4.257),bend*.93)
 const talk=voice>0?ease(0,.16,voice):0
 const m={smile:.13+.12*sin(t*.91+h.id)+.43*wave+.32*offer+.34*allure,wink:.0,laugh:dance*.38,
  shy:.63*heart+.52*allure,surprise:.44*flinch+.29*ear,focus:combat*.58}
 if(mood in m)for(const key in m)m[key]=key===mood?1:0
 const closed=m.laugh>.52||m.wink>.55
 m.blink=closed||a.photo?0:blink
 m.say=talk*(.13+.47*Math.pow(sin(t*11.73+sin(t*3.18)),2))
 m.round=talk*(.45+.32*cos(t*14.9))*(.5+.5*sin(t*5.36))
 const sum=Object.values(m).reduce((a,b)=>a+b,0)-m.blink-m.say-m.round
 for(const [key,i]of Object.entries(f.morphTargetDictionary)){
  const desired=key==='blink'?m.blink: key==='say'||key==='round'?m[key]*(1-.9*m.laugh-.72*m.surprise):
   m[key]/max(1,sum)*(1-.94*m.blink)*(1-.36*talk)
  f.morphTargetInfluences[i]+= (desired-f.morphTargetInfluences[i])*(key==='blink'?1-exp(-51*dt):alpha)
 }
 const blush=max(h.touchBlush||0,m.shy,heart*.6,allure*.65,flinch*.4)
 if(h.materials['face'+h.id])h.materials['face'+h.id].userData.emotion.value=blush
 if(h.materials.skin)h.materials.skin.userData.emotion.value=blush
}
export const duration={wave:3.35,offer:3.6,bow:3.46,dance:4.8,heart:3.35,allure:4.2,weapon:3.62,head:2.54,shoulder:2.37,waist:2.69,cheek:2.9,familiar:6.65}
export function animate(h,state,delta,snap=false){
 const {joints:b,id}=h
 const {time:t,act,mood,age:x,gazeX=0,gazeY=0,vel=0,handed=-1,voice=0}=state
 const alpha=snap?1:1-exp(-14.3*delta)
 const action=(name,begin,rise,fall,end)=>act===name?phase(x,begin,rise,fall,end):0
 const attend=action('familiar',.06,1.2,5.05,6.49)
 const wave=action('wave',.03,.68,2.42,3.21),offer=action('offer',.08,1.04,2.59,3.49)+attend
 const bend=action('bow',.14,1.18,1.78,3.15)
 const heart=action('heart',0,.92,2.36,3.22)+action('cheek',.19,.99,1.81,2.8)*.72
 const allure=action('allure',.08,1.05,3.15,4.08)
 const dance=action('dance',.16,1.09,3.6,4.63)
 const flinch=action('shoulder',.03,.23,.51,1.71)+action('waist',0,.24,.51,1.56)*.87
 const ear=action('head',.01,.22,1.11,2.13)
 const grip=action('weapon',.04,.73,2.74,3.52)
 const aim=action('weapon',.53,1.31,2.14,2.73)
 const draw=action('weapon',.49,1.69,1.87,2.31)
 const thrust=action('weapon',1.36,1.79,1.89,2.32)
 const cast=action('weapon',.77,1.61,1.97,2.52)
 const attack=id===1?draw:id===2||id===4?cast:thrust
 const turnToPalm=handed>0&&h.look==='night'?(id===1?-.52:id===3?0:.52):.52
 const turn=sin((x-.64)*1.9)*dance+.32*sin((x-.4)*2.1)*allure+turnToPalm*offer+.24*wave-.64*flinch
 const sway=sin(.92*t+.41*id),breath=sin(1.83*t-.63*id),tilt=sin(1.29*t+.17*id)
 const yaw=[0,-.245,.215,-.196,-.21][id]||-.2
 const bodyTurn=(yaw+.037*sway-.42*turn)*(1-grip)+(id===1?-.87*aim:id===2||id===4?.36*cast:.47*aim-.89*thrust)
 const hips=b.Hips
 hips.position.copy(bind(hips))
 const balance=id===2?1:-1
 const load=1-ease(.025,.92,max(grip,dance,bend))
 hips.position.x+=balance*blend(.021,.046,load)+.006*sway+.03*turn-balance*.034*allure*(.65+.35*sin(x*2.4))
 hips.position.y-=.002+.012*flinch+.011*bend+.008*dance*(1+cos(x*4))+.006*allure+.042*thrust*(id===3)
 const poise=load*balance
 hips.quaternion.copy(rotation(0,bodyTurn*.21,blend(-hips.position.x*.48,.046*balance,load)+balance*.052*allure))
 legs(b,hips.quaternion,.022,balance,load)
 const lean=.026+.008*breath+.347*bend+.084*heart+.067*offer-.032*allure+.13*(id===3?thrust:0)
 b.Spine.rotation.set(lean*.58,bodyTurn*.33,.021*sway-.074*turn-.09*poise,'ZYX')
 b.Chest.rotation.set(lean*.42-.025-.012*breath-.038*allure,bodyTurn*.46,.013*breath-.053*turn+.037*flinch+.024*poise-.035*balance*allure,'ZYX')
 const tiltHead=.027*tilt+.063*wave+.114*offer-.114*heart+.135*allure+.073*turn-.069*ear+.055*flinch
 const headPitch=.008+.025*breath+.14*bend+.085*heart+.048*allure-.056*offer-.072*ear-.062*gazeY+attend*(.227+.042*sin(1.58*x))
 const headYaw=-bodyTurn*.88+.055*cos(t*.95)+.14*gazeX-.25*flinch+.115*heart+.08*allure+.34*attack*(id===1?1:-.4)-attend*(.45+.085*sin(1.8*x))
 for(const [name,weight]of [['Neck',.38],['Head',.62]]){
  b[name].quaternion.slerp(rotation(headPitch*weight,headYaw*weight,tiltHead*weight),alpha)
 }
 for(const k of ['LeftEye','RightEye'])b[k].rotation.set(-gazeY*.019+.012*heart+.01*allure,gazeX*.036,0)
 const a={t,age:x,act,mood,voice,photo:state.photo,wave,offer,bend,dance,heart,allure,flinch,ear,grip,combat:grip,aim,cast,thrust,draw,attack,
   beat:sin((x-.77)*7.3),reach:sin(x*1.68-.86),turn,vel,handed}
 for(const [s,k] of directions)arm(h,s,k,a,alpha)
 // Relative folds and sleeve seam clearance, driven by the same muscle envelopes as IK.
 const folds={elbowFold:ease(.19,.92,max(heart,allure*.82)),drawFold:grip*ease(.08,.96,aim),raiseFold:grip,
  openSleeve:max(offer,bend,allure*.5),wideTurn:max(dance,allure*.45),greeting:wave}
 for(const layer of h.folds){
  const weights=layer.morphTargetInfluences
  for(const [key,index] of layer.userData.folds)weights[index]=folds[key]??0
 }
 const targetPeel=state.peel?1:0
 h.peeled=snap||state.photo?targetPeel:blend(h.peeled||0,targetPeel,min(1,delta*7.5))
 if(h.peelLayer){
  const d=h.peelLayer.morphTargetDictionary,inf=h.peelLayer.morphTargetInfluences
  if(d.peelA!==undefined)inf[d.peelA]=h.peeled
  if(d.peelB!==undefined)inf[d.peelB]=h.peeled
 }
 if(h.veilParts?.length){
  for(const vp of h.veilParts)vp.visible=h.peeled<.45
 }

 addition(h,a)
 bustPhysics(h,a,state,delta,snap)
 expressions(h,a,snap?1:delta,alpha)
 h.root.updateMatrixWorld(true)
 h.decorate?.(a)
 h.friend?.tick(h,a,delta,snap)
 return a
}
