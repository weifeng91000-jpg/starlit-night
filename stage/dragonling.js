// UR 焰姬 · 绯焰幼龙. Articulated obsidian-gold & molten-ruby jewel wyrmling (~11 cm wingspan).
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo
  const c = new T.Color(hex)
  const n = g.attributes.position.count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < col.length; i += 3) {
    col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.deleteAttribute('uv')
  return g
}

function enamelMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'dragonling-enamel'
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float k = dot(normal, normalize(vec3(-.42, .71, .74)));
      float gl = dot(normal, normalize(vec3(.14, .64, .90)));
      float rim = pow(clamp(1. - abs(dot(normal, normalize(vViewPosition))), 0., 1.), 2.2);
      float shade = .42 + .54 * smoothstep(-.35, .55, k) + .22 * max(0., normal.y);
      outgoingLight = diffuseColor.rgb * vec3(1.24, 1.16, 1.12) * shade
        + vec3(1., .76, .42) * pow(max(gl, 0.), 16.) * .68
        + vec3(1., .36, .28) * rim * .38;
      #include <opaque_fragment>`)
  }
  return m
}

function flameWingMaterial() {
  return new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: T.NormalBlending,
  })
}

function buildWing(side) {
  const s = side
  const solid = []
  const membrane = []
  const push = (arr, geo, hex, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0]) => {
    geo.scale(...scl)
    geo.rotateX(rot[0]); geo.rotateY(rot[1]); geo.rotateZ(rot[2])
    geo.translate(...pos)
    arr.push(paint(geo, hex))
  }
  // Leading golden-obsidian wing spar + claw hook
  const lead = new T.CatmullRomCurve3([
    v(0, 0, 0),
    v(-.004, .014, s * .022),
    v(-.010, .022, s * .048),
    v(-.022, .012, s * .066),
  ])
  push(solid, new T.TubeGeometry(lead, 14, .0016, 6, false), '#ffc96d')
  const rib1 = new T.CatmullRomCurve3([v(-.010, .021, s * .046), v(-.028, .004, s * .048), v(-.042, -.011, s * .042)])
  const rib2 = new T.CatmullRomCurve3([v(-.004, .013, s * .022), v(-.022, -.002, s * .026), v(-.035, -.014, s * .021)])
  push(solid, new T.TubeGeometry(rib1, 8, .0009, 5, false), '#2a0812')
  push(solid, new T.TubeGeometry(rib2, 8, .0009, 5, false), '#2a0812')
  push(solid, new T.OctahedronGeometry(1, 0), '#ffe4a3', [-.010, .023, s * .047], [.0022, .0048, .0022])

  // Translucent molten-crimson dragon wing membrane fan
  const pts = [
    [0, 0, 0],
    [-.004, .013, s * .022],
    [-.010, .021, s * .046],
    [-.022, .012, s * .065],
    [-.042, -.011, s * .042],
    [-.035, -.014, s * .021],
    [-.022, -.009, s * .005],
  ]
  const tris = [
    [0, 1, 5], [0, 5, 6], [1, 2, 4], [1, 4, 5], [2, 3, 4],
  ]
  const xyz = [], cols = []
  const cInner = new T.Color('#ff3458'), cOuter = new T.Color('#ff9d47')
  for (const tri of tris) {
    for (const idx of tri) {
      const p = pts[idx]
      xyz.push(...p)
      const t = Math.min(1, Math.abs(p[2]) / .062)
      const c = cInner.clone().lerp(cOuter, t)
      cols.push(c.r, c.g, c.b)
    }
  }
  const mGeo = new T.BufferGeometry()
  mGeo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  mGeo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  mGeo.computeVertexNormals()
  membrane.push(mGeo)

  const gSolid = mergeGeometries(solid)
  const gMem = mergeGeometries(membrane)
  solid.forEach((g) => g.dispose())
  membrane.forEach((g) => g.dispose())
  return { gSolid, gMem }
}

export async function flameDragon() {
  const node = new T.Group()
  node.name = '绯焰幼龙'
  const matSolid = enamelMaterial()
  const matWing = flameWingMaterial()
  const disposables = [matSolid, matWing]

  const makePart = (pieces) => {
    const g = mergeGeometries(pieces)
    pieces.forEach((p) => p.dispose())
    disposables.push(g)
    return new T.Mesh(g, matSolid)
  }
  const part = (geo, hex, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0]) => {
    geo.scale(...scl)
    geo.rotateX(rot[0]); geo.rotateY(rot[1]); geo.rotateZ(rot[2])
    geo.translate(...pos)
    return paint(geo, hex)
  }

  // Sculpted Thorax + Molten Ruby Heart Core + Dorsal Gold Spines
  const bodyPieces = [
    part(new T.SphereGeometry(1, 14, 10), '#280711', [0, 0, 0], [.022, .014, .013]),
    part(new T.OctahedronGeometry(1, 1), '#ff2a55', [.005, -.002, 0], [.012, .010, .0105]),
    part(new T.TorusGeometry(.0125, .0016, 6, 20), '#ffd075', [.004, 0, 0], [1, 1, 1], [0, PI * .5, 0]),
    part(new T.OctahedronGeometry(1, 0), '#ffd27a', [.004, .015, 0], [.004, .007, .002], [0, 0, -.32]),
    part(new T.OctahedronGeometry(1, 0), '#ff6a4d', [-.008, .013, 0], [.0035, .006, .0018], [0, 0, -.42]),
  ]
  const thorax = makePart(bodyPieces)
  node.add(thorax)

  // Articulated Head + Twin Swept Obsidian-Gold Dragon Horns + Glowing Molten Amber Eyes
  const headPivot = new T.Group()
  headPivot.position.set(.024, .008, 0)
  const headPieces = [
    part(new T.SphereGeometry(1, 12, 9), '#2c0813', [.006, .002, 0], [.013, .0095, .0095]),
    part(new T.ConeGeometry(1, 1, 8), '#380b18', [.017, .0005, 0], [.0065, .014, .0065], [0, 0, -PI * .5]),
    part(new T.OctahedronGeometry(1, 0), '#ff3b64', [.009, .010, 0], [.003, .0045, .0025]),
  ]
  for (const s of [-1, 1]) {
    const horn = new T.CatmullRomCurve3([
      v(.003, .007, s * .005),
      v(-.008, .018, s * .011),
      v(-.021, .027, s * .014),
    ])
    headPieces.push(paint(new T.TubeGeometry(horn, 10, .0017, 6, false), '#ffc86b'))
    headPieces.push(part(new T.SphereGeometry(1, 8, 6), '#ffd84d', [.012, .0035, s * .0072], [.0024, .0019, .0018]))
  }
  const headMesh = makePart(headPieces)
  headPivot.add(headMesh)
  node.add(headPivot)

  // Left & Right Articulated Wings
  const wings = []
  for (const s of [-1, 1]) {
    const pivot = new T.Group()
    pivot.position.set(.002, .008, s * .008)
    const { gSolid, gMem } = buildWing(s)
    disposables.push(gSolid, gMem)
    pivot.add(new T.Mesh(gSolid, matSolid), new T.Mesh(gMem, matWing))
    node.add(pivot)
    wings.push({ pivot, s })
  }

  // 4-Segment Undulating Dragon Tail ending in a Crimson-Gold Flame Spade
  const tailSegments = []
  let parent = node
  for (let i = 0; i < 4; i++) {
    const seg = new T.Group()
    seg.position.set(i === 0 ? -.020 : -.015, i === 0 ? -.001 : 0, 0)
    const r = .0058 * (1 - i * .17)
    const pieces = [
      part(new T.CylinderGeometry(r * .78, r, .016, 8), i % 2 ? '#3a0b18' : '#260610', [-.007, 0, 0], [1, 1, 1], [0, 0, PI * .5]),
      part(new T.TorusGeometry(r * .95, .0009, 5, 14), '#ffc96d', [-.002, 0, 0], [1, 1, 1], [0, PI * .5, 0]),
    ]
    if (i === 3) {
      pieces.push(part(new T.OctahedronGeometry(1, 0), '#ff2e58', [-.019, 0, 0], [.009, .0055, .0018]))
      pieces.push(part(new T.OctahedronGeometry(1, 0), '#ffd875', [-.016, 0, 0], [.005, .0032, .0024]))
    }
    seg.add(makePart(pieces))
    parent.add(seg)
    parent = seg
    tailSegments.push(seg)
  }

  function soar(t, pulse = 0) {
    const beat = sin(t * 7.4)
    const flap = .48 * beat + .18 * pulse * sin(t * 15)
    for (const { pivot, s } of wings) {
      pivot.rotation.set(s * (.22 + flap), -s * .14 * cos(t * 7.4), .08 * beat)
    }
    headPivot.rotation.set(0, .14 * sin(t * 2.3), .10 * cos(t * 3.7) + .22 * pulse)
    thorax.position.y = -.0025 * beat
    for (let i = 0; i < tailSegments.length; i++) {
      const phase = t * 4.6 - i * .72
      tailSegments[i].rotation.set(0, .24 * sin(phase) * (1 + .5 * pulse), .13 * cos(phase * .8))
    }
  }
  soar(0)

  return {
    node,
    soar,
    dispose() {
      for (const d of disposables) d.dispose()
    },
  }
}
