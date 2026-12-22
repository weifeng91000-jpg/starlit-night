// A single indexed mesh per weapon. Local metres, Y up, looking along -Z.
// The bow has two nocks. Its moving string belongs to the character rig.
import * as T from 'three'

import { packet } from './packs.js'

// Camera-space studio reflections give the metal and enamel the same lights
// in the catalogue and in the dressing room, without loading a cubemap.
function enamel() {
  return new T.ShaderMaterial({
    name: 'Enamel and gilt',
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
      attribute vec3 pigment;
      attribute vec4 finish;
      varying vec3 facet, eye, albedo;
      varying vec4 surface;
      varying float height;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        eye = -p.xyz;
        facet = normalMatrix * normal;
        surface = finish;
        height = position.y;
        albedo = mix(pigment / 12.92, pow((pigment + .055) / 1.055, vec3(2.4)), step(.04045, pigment));
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec3 facet, eye, albedo;
      varying vec4 surface;
      varying float height;
      float band(float x, float centre, float halfWidth, float falloff) {
        return 1. - smoothstep(halfWidth, halfWidth + falloff, abs(x - centre));
      }
      void main() {
        vec3 V = isOrthographic ? vec3(0.,0.,1.) : normalize(eye);
        vec3 N = normalize(facet);
        if (dot(N, V) < 0.) N = -N;
        vec3 R = reflect(-V, N);
        float metal = surface.x, rough = surface.y, glow = surface.z * 2., ao = surface.w;
        float edge = pow(max(0., 1. - dot(V, N)), 3.);
        float key = dot(N, normalize(vec3(-.46, .69, .62)));
        float fill = max(0., dot(N, normalize(vec3(.80, -.12, .59))));
        float shade = .24 + .49 * smoothstep(-.32, .43, key) + .17 * max(key, 0.) + .14 * fill;
        float h = R.y + .23 * R.x + .34 * height * metal;
        float soft = .07 + .63 * rough;
        float roof = band(h, .55, .11, soft);
        float strip = band(h, -.45, .036, soft * .78);
        float edgeLight = band(R.x - .34 * R.y, -.64, .046, soft);
        float mirror = .22 + .23 * shade + .34 * smoothstep(-.19, .66, h)
                     + .79 * roof + .65 * strip + .55 * edgeLight;
        mirror *= 1. - .36 * band(h, -.16, .025, .145);
        float shine = pow(max(0., dot(N, normalize(vec3(-.29, .47, .83)))), mix(139., 22., rough));
        float rim = pow(max(0., dot(N, normalize(vec3(.69, .42, .59)))), 41.);
        vec3 daylight = mix(vec3(.91,.93,1.12), vec3(1.06,1.01,.96), smoothstep(-.18,.64,key));
        vec3 base = albedo * (daylight * mix(shade, mirror, metal) * ao + .61 * glow);
        vec3 highlights = vec3(1.,.87,.57) * (shine * .86 + roof * .16)
                        + vec3(.54,.74,1.) * (rim * .66 + strip * .13);
        vec3 pigmentReflection = mix(vec3(1.), .44 + .56 * albedo, metal);
        vec3 color = base + highlights * pigmentReflection * ao * (1.12 - rough)
                   + edge * (vec3(.075,.088,.129) + .26 * albedo) * ao;
        color = min(color, vec3(.82)) + .18 * (1. - exp(-max(vec3(0.), color - .82) / .18));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

export async function armament(id) {
  id = Number(id)
  if (!Number.isInteger(id) || id < 1 || id > 8) throw new RangeError('未知兵装')
  const file = 'steel' + id + '.bin'
  const { bytes, offset: start, meta: m } = await packet(file, '兵装模型')
  if (m.version !== 1 || m.id !== id) throw new Error('兵装数据不匹配')
  const n = m.count
  const xyz = new Int16Array(bytes, start + m.position, n * 3)
  const normal = new Int8Array(bytes, start + m.normal, n * 3)
  const alloy = new Uint8Array(bytes, start + m.alloy, n)
  const ao = new Uint8Array(bytes, start + m.ao, n)
  const indices = new (n < 65536 ? Uint16Array : Uint32Array)(bytes, start + m.indices, m.triangles * 3)
  const pigment = new Uint8Array(3 * n)
  const finish = new Uint8Array(4 * n)
  const position = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    const p = m.palette[alloy[i]]
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = xyz[i * 3 + k] / m.unit
      pigment[i * 3 + k] = p[k]
      finish[i * 4 + k] = p[k + 3]
    }
    finish[4 * i + 3] = ao[i]
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normal.slice(), 3, true))
  geometry.setAttribute('pigment', new T.BufferAttribute(pigment, 3, true))
  geometry.setAttribute('finish', new T.BufferAttribute(finish, 4, true))
  geometry.setIndex(new T.BufferAttribute(indices.slice(), 1))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  const material = enamel()
  const node = new T.Mesh(geometry, material)
  node.name = 'steel' + id
  node.userData.label = m.name
  let disposed = false
  return {
    node,
    string: m.string?.map((p) => p.slice()),
    dispose() {
      if (disposed) return
      disposed = true
      node.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}
