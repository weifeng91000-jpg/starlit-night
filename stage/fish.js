// 璃歌 · 潮光小鱼. Local metres, +X towards the mouth, +Y dorsal, +Z towards the reader.
import * as T from 'three'

import { packet } from './packs.js'

// Both passes use the same camera-space lights as the character, with a moving
// caustic on the crystal and a warm reflection on the raised gilt wires.
function glaze(crystal, phase) {
  return new T.ShaderMaterial({
    name: crystal ? '潮光 · 水晶' : '潮光 · 金与珍珠',
    uniforms: { phase },
    transparent: crystal,
    depthWrite: true,
    side: T.FrontSide,
    toneMapped: false,
    vertexShader: `
      attribute vec4 enamel;
      attribute vec3 finish;
      varying vec4 pigment;
      varying vec3 alloy, eye, facet, localPoint;
      #include <skinning_pars_vertex>
      void main() {
        vec3 transformed = position;
        vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vec4 p = modelViewMatrix * vec4(transformed, 1.);
        gl_Position = projectionMatrix * p;
        facet = normalMatrix * objectNormal;
        eye = -p.xyz;
        alloy = finish;
        localPoint = position;
        pigment = vec4(mix(enamel.rgb / 12.92, pow((enamel.rgb + .055) / 1.055, vec3(2.4)),
                            step(vec3(.04045), enamel.rgb)), enamel.a);
      }
    `,
    fragmentShader: `
      uniform float phase;
      varying vec4 pigment;
      varying vec3 alloy, eye, facet, localPoint;
      void main() {
        vec3 N = normalize(facet);
        vec3 V = isOrthographic ? vec3(0.,0.,1.) : normalize(eye);
        vec3 R = reflect(-V, N);
        float metal = alloy.r, polish = 1. - alloy.g;
        float facing = clamp(dot(N, V), 0., 1.);
        float rim = pow(1. - facing, 2.55);
        float key = dot(N, normalize(vec3(-.42, .71, .74)));
        float shade = .34 + .49 * smoothstep(-.42,.59,key) + .21 * max(0.,key);
        float broad = 1. - smoothstep(.07,.36, abs(R.y + .2*R.x - .48));
        float strip = 1. - smoothstep(.03,.17, abs(R.y + .21*R.x + .53));
        float gleam = pow(max(0., dot(N, normalize(vec3(-.34,.53,.84)))), 31. + 77.*polish);
        float metalLight = .33 + .31*shade + .99*broad + .77*strip;
        float sway = localPoint.x*76. + localPoint.y*37. + phase*2.;
        float flicker = pow(max(0., cos(sway + .6*sin(phase+localPoint.y*77.))), 12.);
        float pulse = .78 + .13*sin(phase*2.) + .22*flicker;
        vec3 g = pigment.rgb;
        vec3 light = mix(vec3(.83,.93,1.13), vec3(1.07,1.02,.96), smoothstep(-.2,.73,key));
        vec3 color = g*(light*mix(shade,metalLight,metal) + 2.*alloy.b*pulse);
        color += mix(vec3(.73,.96,1.),vec3(1.,.82,.46),metal) *
                 ((.67*gleam + .088*broad + .053*strip)*polish + rim*(.085 + .19*metal));
        float crystal = 1. - smoothstep(.955,1.,pigment.a);
        color += crystal*(rim*(.18 + .20*sin(phase)*sin(phase)) + .15*flicker)*vec3(.25,.82,1.);
        color = min(color,vec3(.86)) + .14*(1.-exp(-max(vec3(0.),color-.86)/.14));
        float alpha = mix(pigment.a, 1., min(1., rim*.62 + gleam*.47 + .14*flicker));
        gl_FragColor = vec4(color,alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}

function geometry({ bytes, offset, meta: m }) {
  const { n, unit, palette } = m
  const pos = new Int16Array(bytes, offset + m.p, n * 3)
  const normal = new Int8Array(bytes, offset + m.norm, n * 3)
  const color = new Uint8Array(bytes, offset + m.rgba, n * 4)
  const mat = new Uint8Array(bytes, offset + m.mat, n)
  const influence = new Uint8Array(bytes, offset + m.skin, n * 3)
  const index = new Uint16Array(bytes, offset + m.index, m.count).slice()
  for (let i = 1; i < index.length; i++) index[i] += index[i - 1]
  const paint = new Uint8Array(n * 3)
  const joints = new Uint8Array(n * 4)
  const weights = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    paint.set(palette[mat[i]], i * 3)
    joints[i * 4] = influence[i * 3]
    joints[i * 4 + 1] = influence[i * 3 + 1]
    weights[i * 4] = influence[i * 3 + 2]
    weights[i * 4 + 1] = 255 - weights[i * 4]
  }
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos, (v) => v / unit), 3))
  g.setAttribute('normal', new T.BufferAttribute(normal.slice(), 3, true))
  g.setAttribute('enamel', new T.BufferAttribute(color.slice(), 4, true))
  g.setAttribute('finish', new T.BufferAttribute(paint, 3, true))
  g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true))
  g.addGroup(0, m.solid, 0)
  g.addGroup(m.solid, m.count - m.solid, 1)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

export async function tideFish() {
  const data = await packet('tidefish.bin', '潮光小鱼')
  const {meta} = data
  if (meta.version !== 1 || meta.name !== 'tidefish' || meta.period !== 3 || meta.bones?.length !== 19)
    throw new Error('潮光小鱼数据不匹配')
  const node = new T.Group()
  node.name = 'tidefish'
  node.userData.label = '潮光小鱼'
  const joints = Object.create(null)
  const bones = []
  for (const [key, parent, position] of data.meta.bones) {
    const bone = new T.Bone()
    bone.name = key
    bone.position.fromArray(position)
    if (parent >= 0) bone.position.sub(bones[parent].userData.rest)
    bone.userData.rest = new T.Vector3().fromArray(position)
    bone.userData.origin = bone.position.clone()
    const owner = parent < 0 ? node : bones[parent]
    owner.add(bone)
    joints[key] = bone
    bones.push(bone)
  }
  node.updateMatrixWorld(true)
  const rig = new T.Skeleton(bones)
  const phase = { value: 0 }
  const materials = [glaze(false, phase), glaze(true, phase)]
  const mesh = new T.SkinnedMesh(geometry(data), materials)
  mesh.name = 'tidefish-shell'
  mesh.frustumCulled = false
  mesh.bind(rig, new T.Matrix4())
  node.add(mesh)
  let disposed = false
  const { sin, cos, PI } = Math
  const turn = (bone, x, y, z) => bone.rotation.set(x, y, z, 'ZYX')
  const smooth = T.MathUtils.smoothstep
  function swim(timeSeconds) {
    if (disposed) return
    const t = ((timeSeconds % 3) + 3) % 3
    const p = (phase.value = 2 * PI * t / 3)
    const beat = p * 5 + .24 * sin(p)
    const slow = p * 3 - .25 * cos(p)
    turn(joints.head, .053*sin(slow+.6), -.043*sin(beat+.21), .032*sin(p*2))
    turn(joints.spine, .017*sin(slow), .074*sin(beat-.3), -.012*sin(slow-.1))
    turn(joints.back, .026*sin(beat-.9), .129*sin(beat-.86), -.025*sin(p*2-.5))
    turn(joints.caudal, .049*sin(beat-1.28), .19*sin(beat-1.33), -.031*sin(slow-1.42))
    for (let s = -1; s <= 1; s += 2) {
      turn(s>0 ? joints.crest : joints.train, .093*s*sin(beat-2.04), .226*sin(beat-2.02-s*.088), s*.068*sin(beat-1.71))
      turn(s>0 ? joints.dorsal : joints.anal, s*.097*sin(beat-1.17), .083*sin(beat-1.33), s*.042*cos(slow-1.02))
      const wave = slow + s*.44
      turn(s>0 ? joints.wingL : joints.wingR, s*.29*sin(wave), s*.171*cos(wave-.38), .14*sin(wave-.79))
      turn(s>0 ? joints.wingTipL : joints.wingTipR, s*.26*sin(wave-.86), s*.139*cos(wave-1.3), .14*sin(wave-1.33))
      turn(s>0 ? joints.streamL : joints.streamR, .071*sin(slow+s*.2), .21*sin(beat-1.2), .08*cos(slow-1.7))
    }
    for (let i=0; i<5; i++) {
      const b = joints['bubble'+i]
      const u = (t/3*((i%2)+1)+.176*i+.067)%1
      b.position.set(-21*(u-.5)+4*sin(p+4*i), 53*(u-.5), 5*sin(p*2+i)).multiplyScalar(.001).add(b.userData.origin)
      b.scale.setScalar(Math.max(.001,smooth(u,.005,.18)*(1-smooth(u,.73,.995))))
    }
  }
  swim(0)
  return {
    node, swim,
    dispose() {
      if (disposed) return
      disposed = true
      node.removeFromParent()
      mesh.geometry.dispose()
      for (const material of materials) material.dispose()
      rig.dispose()
      node.clear()
    },
  }
}
