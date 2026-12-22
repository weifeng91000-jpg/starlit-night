// Starwing. The thorax is the origin, +X the head and +Y the dorsal side.
// The left pair shares the right pair's mesh buffers. Gold and stones write
// depth before the organza, so the crescent remains visible from either side.
import * as T from 'three'

import { packet } from './packs.js'

function surface(silk, bend, shimmer) {
  return new T.ShaderMaterial({
    name: silk ? '星绡' : '金弦与琉璃',
    side: T.DoubleSide,
    transparent: silk,
    depthWrite: !silk,
    forceSinglePass: true,
    toneMapped: false,
    uniforms: { bend, shimmer },
    vertexShader: `
      attribute vec3 pigment;
      attribute vec4 finish;
      uniform float bend;
      varying vec3 face, eye, dye;
      varying vec4 coat;
      varying vec2 grain;
      void main() {
        // A circular arc preserves the membrane length as the outer edge lags
        // behind the hinge. The bezel and the veins follow the same arc.
        float a = bend * position.z;
        float s = sin(a), c = cos(a);
        vec2 arc = abs(a) > .001 ? vec2(s, 1. - c) / a : vec2(1., .5 * a);
        vec3 p = vec3(position.x, arc.y * position.z + c * position.y, arc.x * position.z - s * position.y);
        vec3 n = vec3(normal.x, c * normal.y + s * normal.z, c * normal.z - s * normal.y);
        vec4 view = modelViewMatrix * vec4(p, 1.);
        face = normalMatrix * n;
        eye = -view.xyz;
        dye = mix(pigment / 12.92, pow((pigment + .055) / 1.055, vec3(2.4)), step(.04045, pigment));
        coat = finish;
        grain = position.zx * 1000.;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform float shimmer;
      varying vec3 face, eye, dye;
      varying vec4 coat;
      varying vec2 grain;
      void main() {
        vec3 V = isOrthographic ? vec3(0., 0., 1.) : normalize(eye);
        vec3 N = normalize(face);
        if (dot(N,V) < 0.) N = -N;
        vec3 R = reflect(-V, N);
        float rim = pow(clamp(1. - dot(N,V), 0., 1.), 2.);
        float sky = dot(N, normalize(vec3(-.39, .74, .84)));
        float key = smoothstep(-.44, .91, sky);
        float glint = pow(max(0., dot(N, normalize(vec3(-.27, .26, 1.)))), mix(115., 30., coat.y));
        vec3 color;
        float alpha = coat.w;
        if (alpha < .99) {
          // A travelling band of violet / blue interference over the dye. The
          // fine comb fades at distance so the wings stay calm at phone size.
          float u = grain.x, v = grain.y;
          float comb = (v - u * .27) * 3.7 / (1. + .016 * u);
          float resolved = 1. - smoothstep(.55, 2.9, fwidth(comb));
          float twill = .048 * cos(comb) * resolved;
          float band = sin(.067 * u - .034 * v + 1.63 * R.y + .65 * shimmer);
          float bloom = pow(.5 + .5 * band, 3.);
          vec3 sheen = mix(vec3(.39, .099, .88), vec3(.086, .51, 1.), smoothstep(-.72,.95, R.x + .54 * band));
          color = dye * (.79 + .23 * key + twill) + (.16 * bloom + .27 * rim) * sheen * dye.b;
          color += (.093 * glint + .033 * bloom) * vec3(.98,.78,1.) * dye.r;
          alpha = min(.98, alpha + .16 * rim);
        } else {
          float strip = 1. - smoothstep(.06, .39, abs(R.y + .25 * R.x - .5));
          float gleam = smoothstep(-.77, .69, R.y - .36 * R.x);
          float metal = coat.x;
          float polish = mix(.53 + .49 * key, .47 + .48 * gleam + .49 * strip + .23 * key, metal);
          color = dye * (polish + .72 * coat.z + .057 * shimmer);
          color += mix(vec3(.33,.44,.81), vec3(1.,.85,.58),metal) *
            (.45 * glint + .29 * rim + .12 * strip) * (.42 + .58 * max(dye.r, dye.b));
          color += vec3(.005,.002,.015);
        }
        color = min(color,vec3(.67)) + .33 * (1. - exp(-max(vec3(0.),color-.67) / .33));
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}

function unpack({ bytes: buffer, offset, meta }, layer) {
  const n = layer.count
  const g = new T.BufferGeometry()
  const p = new Int16Array(buffer, offset + layer.position, 3 * n)
  g.setAttribute(
    'position',
    new T.BufferAttribute(
      Float32Array.from(p, (x) => x / meta.unit),
      3
    )
  )
  for (const [name, Type, size] of [
    ['normal', Int8Array, 3],
    ['pigment', Uint8Array, 3],
    ['finish', Uint8Array, 4],
  ]) {
    const data = new Type(buffer, offset + layer[name], n * size)
    g.setAttribute(name, new T.BufferAttribute(data.slice(), size, true))
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer, offset + layer.index, layer.triangles * 3).slice(), 1))
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.019 // allow for flex beyond the rest pose
  return g
}

export async function starwing() {
  const data = await packet('starwing.bin', '星弦蝶')
  if (data.meta.version !== 1 || data.meta.parts?.length !== 3) throw new Error('星弦蝶数据不匹配')
  const node = new T.Group()
  node.name = '星弦蝶'
  const resources = [],
    wings = [],
    shimmer = { value: 0 }
  let body,
    disposed = false
  for (const { key, pivot, layers } of data.meta.parts) {
    const bend = { value: 0 }
    const parts = layers.map((layer) => {
      const geometry = unpack(data, layer)
      const material = surface(layer.silk, bend, shimmer)
      resources.push(geometry, material)
      return { geometry, material }
    })
    for (const side of key === 'body' ? [1] : [1, -1]) {
      const joint = new T.Group()
      joint.name = key + (key === 'body' ? '' : side === 1 ? '.R' : '.L')
      joint.position.set(pivot[0], pivot[1], side * pivot[2])
      joint.scale.z = side
      for (const { geometry, material } of parts) joint.add(new T.Mesh(geometry, material))
      node.add(joint)
      if (key === 'body') body = joint
      else wings.push({ joint, side, bend, hind: key === 'hind' })
    }
  }
  // Absolute time makes pausing and replay deterministic. All motion is below
  // the root, which is free to follow a hand or an independently animated path.
  function flutter(timeSeconds) {
    if (disposed) return
    const t = Number.isFinite(timeSeconds) ? Math.max(0, timeSeconds) : 0
    const phase = t * 21.55 + 0.54 * Math.sin(4.15 * t) + 0.18 * Math.sin(7.1 * t)
    const start = 1 - Math.exp(-34 * t)
    const strength = 0.92 + 0.08 * Math.cos(3.9 * t)
    shimmer.value = Math.sin(3.4 * t)
    body.rotation.z = 0.035 * Math.sin(phase)
    for (const { joint, side, bend, hind } of wings) {
      const a = phase - (hind ? 0.092 * start : 0)
      const s = Math.sin(a),
        c = Math.cos(a)
      const lift = strength * (0.45 * (1 - c) + 0.56 * s)
      const sweep = s * (hind ? 0.046 : 0.061)
      joint.rotation.set(-side * lift, side * sweep, 0.043 * s, 'YXZ')
      bend.value = -(hind ? 4.9 : 4.3) * strength * start * (0.45 * s + 0.56 * c)
    }
  }
  flutter(0)
  return {
    node,
    flutter,
    dispose() {
      if (disposed) return
      disposed = true
      node.removeFromParent()
      for (const r of resources) r.dispose()
    },
  }
}
