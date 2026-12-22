// Local WebGL portrait rig. Positive Z is toward the camera, +Y is down in art space.
// Paint coordinates are stable through projection, skinning, lighting and face animation.
;(() => {
  const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 coord;
layout(location=1) in float skin;
layout(location=2) in vec4 socket;
layout(location=3) in vec4 trailing;
uniform vec4 lag;
uniform vec2 grip;
uniform vec4 earTips;
uniform vec2 size,scale;
uniform vec4 head,body,hair;
uniform vec3 jewel;
uniform vec2 neck,upperArm,elbow,hand;
uniform vec4 liftY;
uniform vec2 accentY;
uniform float clockTime,unit,fox;
out vec2 uv;
out float gloss;
out vec3 position;
float sq(vec2 v){return dot(v,v);}
float mass(vec2 p,vec4 box){return sq((p-box.xy)/box.zw);}
float limb(vec2 p,vec2 a,vec2 b,out float t){
 vec2 axis=b-a;
 t=clamp(dot(p-a,axis)/max(.01,dot(axis,axis)),0.,1.);
 return length(p-(a+t*axis))/unit;
}
void main(){
 vec2 p=coord*size;
 uv=p;
 float cap=mass(p,head),core=mass(p,body),locks=mass(p,hair);
 float fw=1.-smoothstep(.77,1.53,cap);
 float trunk=1.-smoothstep(.82,1.94,core);
 float flow=1.-smoothstep(.23,1.48,locks);
 float fore,upper;
 float wrist=1.-smoothstep(18.,64.,limb(p,elbow,hand,fore));
 float sleeve=1.-smoothstep(20.,68.,limb(p,upperArm,elbow,upper));
 float palm=1.-smoothstep(.35,1.63,sq((p-hand)/(vec2(58.,63.)*unit)));
 wrist=max(wrist,palm);
 float dropWeight=(1.-smoothstep(.10,1.13,sq((p-jewel.xy)/vec2(jewel.z,unit*58.)-vec2(0.,.71))))*smoothstep(jewel.y,jewel.y+unit*22.,p.y);
 // The body has no lateral channel or rotational transform. Crown, bangs,
 // flower and both ears share an identical local frame with the face.
 float edge=smoothstep(0.,.064,min(min(coord.x,1.-coord.x),min(coord.y,1.-coord.y)));
 float activeWeight=skin*edge;
 float depth=(fw*(31.+61.*exp(-.87*cap))+trunk*(17.+45.*exp(-.89*core))+wrist*26.+flow*12.+dropWeight*8.)*unit;
 float collar=1.-smoothstep(neck.y+18.*unit,body.y+body.w*.22,p.y);
 float headBind=max(fw*activeWeight,socket.x);
 float shoulderBind=max(trunk*collar*activeWeight,socket.y);
 float gripBind=max(wrist*activeWeight,socket.w);
 float handBind=max(palm*activeWeight,socket.w);
 float foreRatio=max(handBind,smoothstep(0.,1.,fore));
 float armSlide=mix(liftY.z*smoothstep(0.,1.,upper)*sleeve*activeWeight,
                    mix(liftY.z,liftY.w,foreRatio),gripBind);
 float bodyY=mix(liftY.x*shoulderBind,liftY.y,headBind);
 float y=bodyY*(1.-gripBind)+armSlide;
 // The grip and its rigid object have the same pivot, with a constrained
 // wrist angle. A planted arm inherits almost no displacement.
 float r=grip.x;
 vec2 axis=p-hand;
 vec2 wristDelta=vec2((cos(r)-1.)*axis.x-sin(r)*axis.y,
                        sin(r)*axis.x+(cos(r)-1.)*axis.y)*handBind;
 vec2 tips=(p-earTips.xy)/unit;
 vec2 tipsR=(p-earTips.zw)/unit;
 float earTip=fox*max(1.-smoothstep(6.,57.,length(tips)),1.-smoothstep(6.,53.,length(tipsR)));
 y+=earTip*accentY.x+accentY.y*socket.z;
 // At every fastener trailing = 0. The free end moves after its parent stops.
 vec2 offset=vec2(dot(lag,trailing),y)*unit+wristDelta;
 float protect=smoothstep(0.,4.,min(min(p.x,size.x-p.x),min(p.y,size.y-p.y)));
 vec2 screen=p+offset*protect;
 position=vec3(screen,depth);
 gl_Position=vec4((screen.x-size.x*.5)*scale.x,1.-screen.y*scale.y,0.,1.);
 gloss=activeWeight*max(fw,trunk)*.56;
}`
  const fragment = `#version 300 es
precision highp float;
uniform sampler2D painting;
uniform vec4 region;
uniform vec4 leftEye,rightEye,lip,expression,voice;
uniform vec2 glint;
uniform float unit,clockTime,flash;
in vec2 uv;
in vec3 position;
in float gloss;
out vec4 color;
vec3 ink(vec2 at){return texture(painting,region.xy+at*region.zw).rgb;}
mat2 spin(float r){return mat2(cos(r),sin(r),-sin(r),cos(r));}
float falloff(vec2 p){return exp(-dot(p,p));}
float band(float x,float a,float b){return 1.-smoothstep(a,b,abs(x));}
vec3 eye(vec3 rgb,vec4 organ,float outer,float lid){
 vec2 q=spin(-organ.w)*(uv-organ.xy)/organ.z;
 float x=q.x*outer, y=q.y;
 if(abs(x)>1.65||abs(y)>1.4)return rgb;
 // Natural blush below the eyes.
 float cheek=falloff((q-vec2(.17*outer,.92))*vec2(1.17,2.35));
 rgb=mix(rgb,vec3(1.,.26,.33),cheek*expression.z*.36);
 float margin=1.-smoothstep(.75,1.06,abs(x));
 float almond=margin*band(y,.178,.42);
 float delta=1.-lid;
 if(almond>.0&&delta>.01){
  vec2 glance=vec2(voice.z,voice.w)*.052;
  vec3 gaze=ink(uv-spin(organ.w)*glance*organ.z);
  rgb=mix(rgb,gaze,almond*delta);
  rgb+=vec3(.65,.84,1.)*falloff((q-vec2(-.08,-.09)-glance)*vec2(14.,13.))*delta*.28;
 }
 if(lid<.014)return rgb;
 float arch=1.-x*x;
 float upper=-.28*arch-.018-.045*x;
 float bottom=.302*arch+.053;
 float shut=.231*arch+.047-expression.w*.31*arch-.043*x;
 float edge=mix(upper,shut,lid);
 float pad=smoothstep(0.,.42,lid);
 // Close from the upper orbital rim. Retain the original iris and the lower lid until covered.
 float inside=band(x,.82,1.14)*smoothstep(upper-.25,upper-.073,y)*
   (1.-smoothstep(mix(edge-.02,bottom+.058,smoothstep(.58,1.,lid)),mix(edge+.07,bottom+.23,smoothstep(.58,1.,lid)),y));
 vec2 skinSample=vec2(clamp(x,-.55,.49)*outer,.60+.08*arch);
 vec3 skin=ink(organ.xy+spin(organ.w)*skinSample*organ.z);
 vec3 warm=ink(organ.xy+spin(organ.w)*vec2(0.,.61)*organ.z);
 skin=mix(warm,skin,.32);
 skin=mix(clamp(skin,vec3(.67,.40,.36),vec3(1.,.84,.82)),vec3(.98,.65,.63),.24);
 skin*=vec3(.97,.91,.93)+vec3(.026,.046,.034)*smoothstep(-.26,.24,y);
 skin-=vec3(.04,.096,.067)*band(y-edge+.105,.012,.1);
 rgb=mix(rgb,skin,pad*inside);
 float k=clamp(x*.5+.5,0.,1.);
 float thick=.027+.073*sin(k*2.52);
 float ridge=band(y-edge,thick*.49,thick+.051)*band(x,.85,1.105);
 float wing=band(y-(edge-.135*(x-.52)),.015,.065)*smoothstep(.48,.75,x)*(1.-smoothstep(.91,1.16,x));
 vec3 mascara=mix(vec3(.23,.068,.133),vec3(.32,.117,.164),1.-k);
 rgb=mix(rgb,mascara,max(ridge,wing)*pad*.96);
 return rgb;
}
vec3 lips(vec3 rgb){
 vec2 p=spin(-lip.w)*(uv-lip.xy)/lip.z;
 if(abs(p.x)>1.36||abs(p.y)>1.02)return rgb;
 // Reuse the existing lip contour and highlights. No solid-colour mouth opening.
 float corner=smoothstep(.03,.92,abs(p.x))*.099*voice.y;
 float gap=.165*voice.x*(1.-smoothstep(.02,.85,abs(p.x)));
 vec2 sampleAt=vec2(p.x*(1.-.021*voice.y),p.y/(1.+gap)+corner);
 vec3 base=ink(lip.xy+spin(lip.w)*sampleAt*lip.z);
 return mix(rgb,base,band(p.x,.69,1.16)*band(p.y,.32,.76));
}
void main(){
 vec3 rgb=ink(uv);
 rgb=eye(rgb,leftEye,-1.,expression.x);
 rgb=eye(rgb,rightEye,1.,expression.y);
 rgb=lips(rgb);
 vec3 n=normalize(cross(dFdy(position),dFdx(position)));
 float l=dot(n,normalize(vec3(-.42,-.6,1.)));
 rgb*=1.+(.035*l-.019)*gloss;
 float g=length(uv-glint)/unit;
 float sparkle=pow(max(0.,sin(clockTime*1.83)),10.);
 rgb+=vec3(1.,.84,.63)*(sparkle*.24+flash*.85)*(exp(-g*.079)+.63*exp(-g*.29));
 color=vec4(rgb,1.);
}`
  let device
  function init() {
    const canvas = document.createElement('canvas')
    canvas.className = 'motion-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    })
    if (!gl) return null
    const program = gl.createProgram()
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const w = 176,
      h = 240,
      vertices = [],
      triangles = []
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        vertices.push(i / w, j / h)
        if (i < w && j < h) {
          const a = j * (w + 1) + i,
            b = a + w + 1
          triangles.push(a, a + 1, b, b, a + 1, b + 1)
        }
      }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const groups = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, groups)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0)
    const links = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, links)
    for (let k = 0; k < 2; k++) {
      gl.enableVertexAttribArray(2 + k)
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 32, k * 16)
    }
    const bind = (id, key, box) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, links)
      gl.bufferData(gl.ARRAY_BUFFER, Links.bind(id, key, box, w, h), gl.STATIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, groups)
      gl.bufferData(gl.ARRAY_BUFFER, Retarget.weights(id, key, box, w, h), gl.STATIC_DRAW)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const uniforms = {}
    const set = (name, ...values) => {
      const ref = (uniforms[name] ??= gl.getUniformLocation(program, name))
      gl['uniform' + values.length + 'f'](ref, ...values)
    }
    return { canvas, gl, set, bind, count: triangles.length }
  }
  const cached = new Map()
  function source(asset, id, key) {
    const url = asset(key === 'night' ? 'rendezvous.png' : key === 'gala' ? 'moon.png' : id === 1 ? 'moonrise.png' : 'shores.png')
    if (!cached.has(url)) {
      const im = new Image()
      im.src = url
      cached.set(url, im)
    }
    return cached.get(url)
  }
  function mount(parent, { asset, id, key, board, pose, active = () => true, still = false }) {
    const { head, body, hair, neck, eyes, lip, arm, jewel, glint } = pose
    let alive = true,
      raf,
      last = 0
    const actor = Retarget.player(id, key, still || matchMedia('(prefers-reduced-motion: reduce)').matches)
    const [x, y, w, h] = board
    let view
    function frame(now) {
      if (!alive || !view) return
      raf = requestAnimationFrame(frame)
      if (!active() || !parent.isConnected || document.hidden || now - last < 1000 / 67) return
      const dt = last ? Math.min((now - last) / 1000, 0.069) : 0
      last = now

      const { gl, canvas, set, count } = view
      if (gl.isContextLost()) {
        canvas.classList.remove('ready')
        return
      }
      if (canvas.parentElement !== parent || device.owner !== parent) {
        device.owner = parent
        view.bind(id, key, board)
        parent.appendChild(canvas)
        const im = source(asset, id, key)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
        gl.generateMipmap(gl.TEXTURE_2D)
        set('size', w, h)
        set('region', x / im.width, y / im.height, 1 / im.width, 1 / im.height)
        set('leftEye', ...eyes[0])
        set('rightEye', ...eyes[1])
        set('lip', ...lip)
        set('head', ...head)
        set('neck', ...neck)
        set('body', ...body)
        set('hair', ...hair)
        set('upperArm', arm[0], arm[1])
        set('elbow', arm[2], arm[3])
        set('hand', arm[4], arm[5])
        set('earTips', ...(key === 'field' ? [313-x, 3, 518-x, 4] : [177, 18, 337, 6]))
        set('jewel', ...jewel.slice(0, 3))
        set('glint', ...glint)
        set('unit', head[2] / 120)
        set('fox', id === 3 ? 1 : 0)
      }
      const px = parent.clientWidth,
        py = parent.clientHeight
      if (!px || !py) return
      const res = Math.min(2, devicePixelRatio || 1, 1920 / py, 3380 / px)
      const cw = Math.round(px * res),
        ch = Math.round(py * res)
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
        gl.viewport(0, 0, cw, ch)
      }
      const mul = Math.max(px / w, py / h)
      set('scale', (2 * mul) / px, (2 * mul) / py)
      actor.update(dt, set)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
      canvas.classList.add('ready')
    }
    const im = source(asset, id, key)
    im.decode()
      .then(() => {
        if (!alive) return
        if (device?.gl.isContextLost()) device = null
        view = device ??= init()
        if (view) raf = requestAnimationFrame(frame)
      })
      .catch((e) => console.warn('角色动态绘制不可用，保留原画。', e))
    return {
      point: actor.point,
      speak: actor.speak,
      dispose() {
        alive = false
        cancelAnimationFrame(raf)
        if (view?.owner === parent) {
          view.canvas.remove()
          view.owner = null
        }
      },
    }
  }
  window.PortraitRig = { mount }
})()
