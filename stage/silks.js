import * as T from 'three'
// Swatches refer to small, local GPU atlases. No dependence on Unity runtime shaders.
const swatches = {
 mantle:['flowers','mantle'],embroidery:['flowers','embroidery'],cord:['chant','cord'],lily:['lily','lily'],lilyMetal:['lily','lily'],
 velour:['sleeve','midnight'],satin:['satin','satin'],lining:[null,'lining'],lace:['lace','lace'],sheer:['sheer','sheer'],
 face1:['glance1','face'],face2:['glance2','face'],face3:['glance3','face'],face4:['glance4','face'],
 detail1:['glance1','detail'],detail2:['glance2','detail'],detail3:['glance3','detail'],detail4:['glance4','detail'],
 skin:['warmth','skin'],silver:['silver','hair','#fff5ff'],amethyst:['amethyst','violet'],amethyst2:['amethyst2','violet'],
 amethystJ:['amethystJ','trim'],lagoon:['lagoon','lagoon'],blaze:['blaze_hair','blaze'],ivory:['ivory','fur'],
 gold:[null,'metal','#ffd281'],garnet:[null,'metal','#dd2459'],aqua:[null,'metal','#3bcfdf'],pearl:[null,'metal','#fff8ee'],
 obsidian:[null,'obsidian','#21070f'],bunnySuit:['bunny_suit','bunnySuit'],bunnyEar:['bunny_suit','bunnyEar'],bunnySock:['bunny_sock','bunnySock'],
 towelSilk:['towel_silk','towelSilk'],
 blossom:['blossom','trim'],jewel:['blossom','metal'],ribbon:['knot','trim'],
 silk:['silk','silk'],sash:['sash','sash'],soles:['soles','shoe'],stocking:['soles','sock'],
 corset:['corset','midnight'],boot:['boot','midnight'],nylon:['stocking','nylon'],sleeve:['sleeve','midnight'],
 steps:['steps','brocade'],dress:['dress','brocade'],wave:['wave','wave'],foam:['foam','foam'],seaGlass:['seaGlass','seaGlass'],
}
swatches.tideSilk=swatches.seaGlass
const stitchMaps={corset:'arcana.webp',tideSilk:'tides.webp',dress:'delphinium.webp'}
const tex = new Map()
export function texture(name){
 if(tex.has(name))return tex.get(name)
 const reading=new T.TextureLoader().loadAsync(window.media?.[name]||'assets/'+name)
 .then(map=>{
  map.colorSpace=(name==='detail.png'||name==='dewdrops.webp'||Object.values(stitchMaps).includes(name))?T.NoColorSpace:T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.flipY=false
  map.anisotropy=4
  return map
 }).catch(err=>{if(tex.get(name)===reading)tex.delete(name);throw err})
 tex.set(name,reading)
 return reading
}
export function purge(used=new Set()){
 for(const [key,p]of tex)if(!used.has(key)){tex.delete(key);p.then(t=>t.dispose()).catch(()=>{})}
}
const dye = {
 sheer:'diffuseColor.a*=(1.-smoothstep(.767,.786,localV.y));',
 satin:'float motif = texture2D(map,vMapUv).a;d*=smoothstep(.12,1.,motif)*.58+.42;d+=vec3(.28,.17,.112)*pow(1.-motif,3.);',
 lace:'d=mix(d*.88,vec3(.55,.342,.125),1.-smoothstep(.03,.49,texture2D(map,vMapUv).g));',

 lily:'d=mix(d,vec3(.07,.52,.49)*(.6+l),step(.07,max(d.b-d.g,d.r-d.g)));',
 mantle:'d=vec3(.022,.007,.014)+d*vec3(1.21,.95,1.01);',
 embroidery:'d=d*1.27+.017;',
 cord:'d=d*1.18+vec3(.021,.003,.005);',
 lagoon:'d = mix(vec3(.052,.255,.295),vec3(.245,.79,.75),clamp((l-.16)*1.42,0.,1.)); d+=vec3(.21,.31,.29)*smoothstep(.70,.93,l);',
 blaze:'d = mix(vec3(.058,.002,.004),vec3(.75,.020,.026),clamp((l-.18)*1.55,0.,1.)); d+=vec3(.38,.082,.016)*smoothstep(.74,.96,l);',
 violet:'d=d*vec3(1.35,1.29,1.82)+vec3(.018,.006,.045);',
 hair:'d=d*vec3(.995,.986,1.018);',
 fur:'float isEar=step(1.55,localV.y); vec3 tailFur=mix(vec3(.76,.71,.84),vec3(1.,.98,.995),smoothstep(.01,.46,sqrt(max(l,.0)))); vec3 earFur=mix(vec3(.34,.28,.40),vec3(1.,.97,.99),sqrt(clamp(l*1.58,.0,1.))); d=mix(tailFur,earFur,isEar);',
 obsidian:'d=vec3(.042,.008,.018)+vec3(.18,.038,.062)*pow(sheen,13.)+vec3(.42,.21,.16)*pow(sheen,40.);',
 bunnySuit:'d=d*(.52+.62*l)+vec3(.28,.19,.24)*pow(sheen,22.)+vec3(.36,.28,.32)*pow(sheen,56.);',
 bunnyEar:'d=mix(d*(.55+.58*l),vec3(.98,.76,.82),.32*smoothstep(.45,.85,l))+vec3(.22,.16,.20)*pow(sheen,24.);',
 bunnySock:'d=d*.34+vec3(.095,.052,.115);',
 towelSilk:'diffuseColor.a=clamp(diffuseColor.a-.04-.17*dew,.54,.96); d=d*(.84+.22*l)+vec3(.20,.15,.18)*pow(sheen,26.);',
 silk:'d=mix(vec3(.009,.011,.044)+l*vec3(.33,.42,.69),d, smoothstep(.10,.36,l));',
 sash:'d=mix(vec3(.046,.034,.136)+l*vec3(.3,.4,.58),d, smoothstep(.20,.36,l));',
 shoe:'d+=vec3(.027,.018,.063);',
 sock:'d=d*3.5+vec3(.060,.031,.081);',
 midnight:'d=vec3(.004,.001,.011)+d*vec3(2.93,1.62,3.44);',
 crimsonVelvet:'d=vec3(.018,.001,.004)+d*vec3(3.15,.36,.64);',
 nylon:'d=d*.36+vec3(.11,.067,.155);',
 wave:'float blue=d.b-d.r; d=mix(vec3(.009,.045,.115)+vec3(.043,.185,.24)*sqrt(clamp(l*45.,0.,1.)),vec3(.99,.926,.795),smoothstep(.006,.024,l)); d=mix(d,vec3(.94,.68,.34),smoothstep(.052,.115,blue));',
 foam:'d=mix(vec3(.008,.155,.225),vec3(.93,.98,.99),smoothstep(.06,.55,sqrt(l)));',
 seaGlass:'d=mix(vec3(.04,.29,.41),vec3(.82,.965,1.),smoothstep(.005,.08,l));d+=.18*pow(max(0.,sin((localV.y+localV.x*.45)*117.)),36.);',
 brocade:'d=mix(vec3(.048,.013,.12),vec3(.62,.37,.84),l*l)*(.68+.52*l);',
}
export async function fabric(key,id,look,used){
 const spec=swatches[key]
 if(!spec)throw new Error('未配置材质 '+key)
 const [file,rawKind,tint]=spec
 const kind=id===4&&rawKind==='midnight'?'crimsonVelvet':rawKind
 const face=kind==='face'||kind==='detail',skin=kind==='skin',hair=['hair','lagoon','blaze','violet','fur'].includes(kind)
 const metal=kind==='metal',detail=kind==='detail'
 const alpha=['lace','mantle','cord','lily','hair','lagoon','blaze','violet','silk','foam','nylon','bunnySock'].includes(kind)
 if(file)used.add(file+'.webp')
 if(detail)used.add('detail.png')
 if(skin)used.add('dewdrops.webp')
 const motifName=stitchMaps[key]
 if(motifName)used.add(motifName)
 const [map,mask,motif,dewMap]=await Promise.all([file?texture(file+'.webp'):null,detail?texture('detail.png'):null,motifName?texture(motifName):null,skin?texture('dewdrops.webp'):null])
 const satin=['','#682488','#fff3de','#a10a22','#7d0a1e'][id]||'#682488'
 const bunnyTint=['','#461b68','#f5ebe2','#8d1129','#2a0711'][id]||'#461b68'
 const towelTint=['','#f4e6ff','#eaf9ff','#ffe6ef','#ffe3e6'][id]||'#f4e6ff'
 const custom={
  lace:['','#643474','#f9ecd6','#901327','#700d20'][id]||'#643474',satin,
  lining:satin,sheer:['','#3b1b54','#ffeada','#831128','#520918'][id]||'#3b1b54',
  bunnySuit:bunnyTint,bunnyEar:bunnyTint,towelSilk:towelTint
 }
 const sheer=kind==='sheer',wetTowel=kind==='towelSilk'
 const m=new T.MeshLambertMaterial({
   color:custom[kind]||tint||0xffffff,map,alphaMap:mask,side:face||skin||sheer||wetTowel?T.FrontSide:T.DoubleSide,alphaTest:alpha?.33:0,opacity:detail?.64:sheer?.46:1,
   depthWrite:!detail&&!sheer,transparent:detail||sheer||wetTowel
 })
 m.name=key
 m.userData.emotion={value:0}
 m.userData.dew={value:.24}
 m.userData.crest={value:['bunny','towel','night'].includes(look)?.52:0}
 m.userData.locationLight={value:new T.Vector3(1,1,1)}
 m.userData.edgeLight={value:new T.Vector3(0,0,0)}
 m.customProgramCacheKey=()=>(motifName||kind)+'-v3'
 m.onBeforeCompile=(s)=>{
  s.uniforms.rouge=m.userData.emotion
  s.uniforms.dew=m.userData.dew
  s.uniforms.crest=m.userData.crest
  s.uniforms.locationLight=m.userData.locationLight
  s.uniforms.edgeLight=m.userData.edgeLight
  s.fragmentShader='uniform vec3 locationLight, edgeLight;\n'+s.fragmentShader
  if(dewMap){
    s.uniforms.dewTex={value:dewMap}
    s.fragmentShader='uniform sampler2D dewTex;\n'+s.fragmentShader
  }
  if(motif){
    s.uniforms.goldwork={value:motif}
    s.fragmentShader='uniform sampler2D goldwork;\n'+s.fragmentShader
  }
  s.vertexShader='attribute float occlusion; varying float aoFactor; varying vec3 localV;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n aoFactor = occlusion; localV = position;')
  s.fragmentShader='varying float aoFactor; varying vec3 localV; uniform float rouge, dew, crest;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(vViewPosition);
   vec3 N=normalize(normal);
   float nL=dot(N,normalize(vec3(-.42,.71,.74)));
   float shade=.59*smoothstep(-.32,.58,nL)+.41*smoothstep(-.035,.085,nL);
   float edge=pow(max(0.,1.-max(0.,dot(v,N))),3.4);
   vec3 rim=mix(vec3(.4,.65,.93),vec3(1.,.72,.39),smoothstep(-.42,.42,N.x));
   float sheen=max(0.,dot(N,normalize(vec3(.17,.67,.93))));
   vec3 d=diffuseColor.rgb;
   float l=dot(d,vec3(.31,.58,.11));
   ${dye[kind]||''}
   ${motif?`
    // Keep the velvet dark under the embroidery. The raised thread catches
    // direct light and its lustre depends on the local weave and the view.
    vec3 silk=texture2D(goldwork,vMapUv).rgb;
    float grain=.38+.62*abs(dot(N,normalize(vec3(-.82,.23,.51))));
    d*=${key==='corset'?'vec3(.63,.52,.88)':key==='dress'?'vec3(.56,.61,.95)':'vec3(.75,.889,.956)'};
    d+=vec3(.069,.047,.175)*silk.b*grain;
    vec3 brass=mix(vec3(.49,.20,.05),vec3(1.,.78,.397),.32+.68*grain);
    brass+=vec3(.81,.67,.39)*pow(sheen,13.);
    d=mix(d,brass,min(1.,silk.r*1.52));
    d=mix(d,${key==='tideSilk'?'vec3(.018,.25,.34)':key==='dress'?'vec3(1.04,.92,.97)':'vec3(.56,.51,1.03)'},min(1.,silk.g*1.45));
   `:''}
   vec3 ramp=mix(vec3(.41,.323,.51),vec3(1.075,1.02,1.045),shade);
   ${face?`
    ramp=mix(ramp,vec3(1.015,.954,.933),.71);
    d=mix(d,d*vec3(1.04,.7,.72),rouge*max(0.,d.r-d.b+.06)*2.);
    outgoingLight=d*ramp+vec3(1.,.89,.86)*pow(sheen,58.)*.11*dew; `:skin?`
    vec3 dm=texture2D(dewTex,vMapUv).rgb;
    float drop=smoothstep(.08,.62,dm.r)*smoothstep(.26,.92,dew);
    float markMask=clamp(dm.g+dm.b,0.,1.)*crest;
    vec3 markCol=mix(vec3(.24,.03,.11),vec3(1.,.24,.58),smoothstep(.05,.65,dm.g));
    float chestFlush=smoothstep(1.15,1.31,localV.y)*(1.-smoothstep(1.43,1.52,localV.y))*smoothstep(.01,.13,localV.z);
    d=mix(d,d*vec3(1.04,.77,.79),rouge*chestFlush*.58);
    d=mix(d,markCol,markMask*.86);
    ramp=mix(vec3(.82,.54,.56),vec3(1.068,.986,.97),.47*shade+.53*smoothstep(-.71,.72,nL));
    float wetGlint=pow(sheen,54.)*.34+pow(max(0.,dot(N,normalize(vec3(-.28,.64,.71)))),70.)*.26;
    float dropSpec=(pow(sheen,24.)*.78+pow(max(0.,dot(N,normalize(vec3(-.32,.68,.66)))),32.)*.64+.22*edge)*drop;
    outgoingLight=d*ramp+vec3(1.,.59,.47)*pow(sheen,38.)*.073+vec3(1.,.91,.88)*wetGlint*dew*(1.-clamp(aoFactor*.65,0.,.6))+vec3(1.,.96,.95)*dropSpec+vec3(.95,.18,.52)*dm.g*crest*(.22+.28*dew)+rim*edge*(.075+.062*dew); `:metal?`
    float env= .35+.40*shade+.25*max(.0,N.y);
    env+=.86*pow(max(.0,cos(9.*N.y+.65)),12.);
    outgoingLight=d*env*vec3(1.4,1.10,.96)+.72*pow(sheen,17.)+vec3(.24,.13,.03)*edge; `:hair?`
    float band=pow(max(.0,1.-abs(N.y-.52)),14.);
    outgoingLight=d*(ramp*.913+.084)+(.02+.194*shade)*band*(d+.43)+rim*edge*.147;
    `:`
    outgoingLight=d*ramp+rim*edge*(.019+.08*max(N.y,.0))+pow(sheen,42.)*(.015+.068*l);`}
   float occ=clamp(aoFactor*.93,0.,.76);
   ${face?`
    // Keep eye highlights bright even in the shadow of the fringe.
    float sclera=step(.486,vMapUv.y);
    float lid=1.-smoothstep(1.571,1.63,localV.y);
    outgoingLight*=mix(vec3(1.),vec3(.79,.44,.53),occ*(1.-sclera)*(.55+.45*(1.-lid)));
    outgoingLight+=sclera*max(d.r-.72,.0)*.38;
   `:skin?`
    outgoingLight*=mix(vec3(1.),vec3(.59,.225,.245),occ);
    float sideLight=pow(max(.0,dot(N,normalize(vec3(.67,.23,-.33)))),3.);
    outgoingLight += (1.-occ)*vec3(.24,.109,.06)*sideLight;
   `:`
    outgoingLight*=mix(vec3(1.),vec3(.238,.172,.225),occ);
    outgoingLight+=vec3(.142,.078,.074)*pow(max(.0,dot(N,normalize(vec3(.76,.38,-.32)))),4.)*(1.-occ);
   `}
   outgoingLight*=locationLight;
   outgoingLight+=edgeLight*(.08+.92*smoothstep(-.82,.53,N.x))*edge*(1.-occ);
   vec3 hi=max(outgoingLight-.78,0.);
   outgoingLight=min(outgoingLight,.78)+hi/(1.+hi*1.35);
   #include <opaque_fragment>`)
 }
 return m
}
