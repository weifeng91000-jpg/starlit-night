// Model silver nacre on a logarithmic spiral, then follow the four-note reply into the surf.
const {
  W,
  H,
  PI,
  T,
  range,
  mix,
  sat,
  norm,
  ease,
  fract,
  rng,
  pen,
  poly,
  line,
  curve,
  box,
  oval,
  dot,
  arc,
  linear,
  vert,
  horiz,
  radial,
  layer,
  stamp,
  local,
  fade,
  withBlend,
  glow,
  star,
  gem,
  font,
  caption,
  field,
  texture,
  cosmos,
  motes,
  birds,
  dissolve,
} = require('./render-codas.cjs')
const { sin, cos, min, max, abs, pow, exp, hypot, sqrt } = Math
const copper = ['#392642', '#8a4951', '#ef9c63', '#fff1b1', '#b36553', '#3c2239']
const silver = ['#344779', '#91bbdc', '#faffe9', '#afdcea', '#627bc8', '#38447a']
const pulse = [0.84, 1.68, 2.52, 3.36]
const spread = (n, a, b, f) => range(n, (i) => f(mix(a, b, i / (n - 1))))
function bubble(x, y, r, alpha) {
  fade(alpha, () => {
    dot(x, y, r, '#a9cafa19', '#a0fcffaa', Math.min(2, 0.12 * r))
    arc(x, y, r * 0.83, 3.49, 4.51, '#ecfeff', r * 0.14)
    arc(x, y, r * 0.7, 0.7, 1.64, '#ffd4dd', r * 0.11)
  })
}
function hall(t) {
  stamp(
    layer('salon', 1540, 840, () => {
      const navy = '#151833'
      box(0, 0, 1540, 840, linear(560, 32, 612, 652, '#419fbf', '#21619c', '#233780', '#0e1645', '#08203c'))
      glow(1114, 130, 580, '#5dffd5', 0.47)
      const r = rng(230)
      for (let k = 0; k < 45; k++) {
        const x = r() * 1450
        poly(
          [
            [x, -25],
            [x + 20 + r() * 70, -25],
            [x - 160 - r() * 150, 580],
            [x - 267 - r() * 150, 580],
          ],
          vert(0, 550, '#b6fff73a', '#e4e2ff00')
        )
      }
      for (let i = 0; i < 3; i++) {
        let x = 20
        while (x < 1500) {
          const z = 0.4 + i * 0.33
          const w = (21 + r() * 50) * z,
            y = 320 + r() * 192 + i * 77
          const ink = ['#1c5784', '#1b3c70', '#111c48'][i]
          box(x, y, w, 550, ink)
          poly(
            [
              [x - 0.15 * w, y],
              [x + w * 0.54, y - r() * 168 * z],
              [x + w * 1.13, y],
            ],
            ink
          )
          for (let j = 0; j < 5; j++)
            if (r() > 0.35) {
              box(x + w * 0.2, y + 14 + j * 19, w * 0.13, 6, '#8be4eaa1')
              box(x + w * 0.57, y + 14 + j * 19, w * 0.13, 6, '#8be4eaa1')
            }
          x += w * 0.96
        }
      }
      for (let i = 0; i < 230; i++)
        glow(r() * 1540, 413 + r() * 200, 6 + r() * 31, r() > 0.5 ? '#ffb483' : '#8efafb', 0.16 + r() * 0.48)
      for (let j = 0; j < 6; j++) {
        const x = -110 + 370 * j
        arc(x, 259, 181, PI, T, navy, 32)
        arc(x, 259, 167, PI, T, '#be885d', 3)
        box(x + 168, 246, 35, 505, horiz(x + 168, x + 203, ...copper))
        box(x + 148, 242, 77, 30, vert(242, 272, ...copper), navy, 3, 4)
        for (let side of [-1, 1]) {
          local(
            x + side * 132,
            192,
            side,
            0,
            () => {
              curve([-90, -85, -52, -47, -13, -69, 22, 116], '#233055', 6)
              curve([-95, -87, -52, -44, -12, -65, 18, 120], '#e4a874', 2)
            },
            1
          )
        }
        star(x, 116, 16, '#ffce89')
      }
      // The brass speaking tubes run out to the lamps of the port.
      for (let j = 0; j < 7; j++) {
        const y = 18 + j * 17,
          x = 219 - j * 31
        curve([x - 438, y + 295, x - 311, y + 8, x - 79, y + 94, x + 170, y - 256], navy, 34)
        curve([x - 438, y + 295, x - 311, y + 8, x - 79, y + 94, x + 170, y - 256], '#985855', 27)
        curve([x - 438, y + 293, x - 311, y + 6, x - 79, y + 92, x + 170, y - 258], '#fbba75', 9)
        curve([x - 438, y + 287, x - 311, y, x - 79, y + 86, x + 170, y - 264], '#ffecc8', 2)
      }
      box(0, 524, 1540, 316, vert(524, 778, '#5e3762', '#241e3c', '#0d102c'))
      box(0, 522, 1540, 13, vert(522, 536, ...copper))
      for (let j = 0; j < 46; j++) {
        const x = r() * 1540,
          y = 540 + r() * 246
        line(
          [
            [x, y],
            [x + r() * 280, y],
          ],
          '#eb87942c',
          1 + r() * 2
        )
      }
    }),
    -98 + 9 * sin(t * 0.41),
    -21
  )
  for (let i = 0; i < 18; i++) {
    const u = i * 18.44,
      x = i * 83 + 45,
      y = 36 + 55 * sin(u) + 12 * cos(u)
    const v = sin(t * 1.4 + u) * 0.042
    local(x, -38, 0.84, v, () => {
      line(
        [
          [0, 0],
          [0, y + 34],
        ],
        '#efb981',
        1.5
      )
      for (let k = 0; k < 3; k++) dot(0, y + k * 11 + 8, k === 1 ? 4 : 3, ['#fbcec3', '#acc9d8', '#ffedbc'][k])
      const h = y + 56
      poly(
        [
          [0, h - 23],
          [9, h],
          [0, h + 44],
          [-9, h],
        ],
        vert(h - 23, h + 44, ...silver),
        '#b7f3fa',
        1
      )
      line(
        [
          [0, h - 23],
          [0, h + 34],
        ],
        '#ffffff',
        1.4
      )
      gem(0, h + 41, 4 + sin(t * 3 + i) * 2, '#b7e5fa')
    })
  }
  motes(57, 88, t, '#bef1ff', 0.46, 18, 569)
}
function conch() {
  const end = 0.7,
    pitch = 0.166,
    base = 257
  const ratio = exp(-T * pitch)
  const image = layer('nacre', 780, 780, () => {
    texture(780, 780, (x, y) => {
      const u = (x - 390) / 1.5,
        v = (y - 390) / 1.5,
        r = hypot(u, v) + 0.0001
      const theta = Math.atan2(v, u),
        start = T * fract((end - theta) / T)
      const bound = base * exp(-pitch * start)
      if (r > bound) return [0, 0, 0, 0]
      const turns = Math.floor(Math.log(bound / r) / (T * pitch))
      const radius = bound * pow(ratio, turns)
      const offset = start + turns * T
      const a = (r / radius - ratio) / (1 - ratio)
      const rho = 2 * a - 1,
        depth = sqrt(max(0, 1 - rho * rho))
      const rib = (offset + sin(a * PI) * 0.18 + 0.07 * rho) * 17.6,
        shadow = 0.55 + 0.45 * sin(rib)
      const nx = cos(theta) * rho + sin(theta) * (0.08 + 0.06 * shadow),
        ny = sin(theta) * rho - cos(theta) * 0.11
      const light = sat((-0.44 * nx - 0.65 * ny + 0.62 * depth) * 0.94 + 0.06)
      const pearl = sat(1 - abs(depth * 0.93 + 0.52 * ny - 0.32 * nx - 0.94) * 11)
      const p = 0.16 * cos(rib * 2.11) + 0.18 * cos(rib * 5.15) + 0.21 * sin(r * 0.31 + offset * 5)
      const c = 0.13 + 0.58 * light + 0.09 * shadow + 0.025 * p + 0.19 * pearl
      const shimmer = sin(r * 0.11 + theta * 8) * 0.47 + 0.53
      const tint = rho * 0.5 + 0.5
      return [
        40 + 222 * c + 24 * shimmer - 38 * tint,
        60 + 207 * c + 24 * tint - 23 * shimmer,
        111 + 166 * c - 29 * shimmer,
        255,
      ]
    })
  })
  stamp(image, -260, -260, 520, 520)
  const outer = (z) => base * exp(-pitch * z)
  const at = (z, scale = 1) => [outer(z) * scale * cos(end - z), outer(z) * scale * sin(end - z)]
  const gold = linear(-200, -160, 214, 210, ...copper)
  for (let m = 1; m < 53; m++) {
    const z = (m * T) / 18
    const [x, y] = at(z),
      [x1, y1] = at(z + 0.19, 0.91),
      [x2, y2] = at(z + 0.31, 0.58),
      [x3, y3] = at(z, ratio)
    const w = outer(z) * 0.012
    curve([x, y, x1, y1, x2, y2, x3, y3], '#334276a8', w * 1.3)
    curve([x + 1, y, x1 + 1, y1, x2 + 2, y2, x3, y3], m % 3 === 1 ? '#fce4b0' : '#e9fdff88', w * 0.67)
  }
  for (let i = 0; i < 3; i++)
    line(
      spread(400, 0, 5 * T, (a) => at(a, 1 - i * 0.022)),
      ['#323558', gold, '#fceabc'][i],
      7 - i * 2.8
    )
  for (let i = 1; i < 80; i++) {
    const a = i * 0.13
    const [x, y] = at(a, 0.938),
      r = outer(a) * 0.014
    dot(x, y, r, '#fdf5cf', '#885653', r * 0.34)
  }
  dot(0, 0, 12, '#162e6a', '#efbd7e', 3)
  gem(0, 0, 11, '#acf0ff')
  const cx = 139,
    cy = 97
  local(cx, cy, 1, 0.53, () => {
    const edge = linear(-91, -61, 83, 79, ...silver)
    oval(0, 0, 98, 72, edge, '#47437c', 4)
    oval(0, 0, 91, 65, edge, gold, 3)
    oval(0, 0, 83, 58, radial(-10, -6, 87, '#0d123c', '#22395e', '#6dbcbc', '#f7f8ff'), '#ffeace', 3)
    for (let j = 0; j < 6; j++) oval(0, -6, 14 + j * 11, 8 + j * 8, null, '#a9f6fe40', 1.5)
    for (let j = 0; j < 28; j++) dot(89 * cos((T * j) / 28), 63 * sin((T * j) / 28), 2.2, '#fff7ef')
  })
}
function bottle(t, charge) {
  const g = pen()
  const vessel = () => {
    g.beginPath()
    g.moveTo(-48, -184)
    g.bezierCurveTo(-42, -103, -151, -75, -151, 51)
    g.bezierCurveTo(-151, 125, -119, 161, -87, 182)
    g.lineTo(87, 182)
    g.bezierCurveTo(119, 161, 151, 125, 151, 51)
    g.bezierCurveTo(151, -75, 42, -103, 48, -184)
    g.closePath()
  }
  const edge = horiz(-152, 152, ...silver)
  vessel()
  g.fillStyle = horiz(-155, 155, '#79bee99b', '#90fef549', '#3d9ebe21', '#9adeff45', '#8bcbfb97')
  g.fill()
  g.strokeStyle = '#c6f9ff'
  g.lineWidth = 4
  g.stroke()
  g.save()
  g.clip()
  const water = (u) => 50 - 22 * charge + 7 * sin(t * 3.6 + u * 0.043) + 4 * cos(t * 2.5 + u * 0.081)
  poly(
    [[-160, 220], ...spread(92, -160, 160, (x) => [x, water(x)]), [160, 220]],
    vert(10, 204, '#a1fcfcbf', '#44c4e39f', '#174278bd', '#26205b')
  )
  line(
    spread(92, -160, 160, (x) => [x, water(x)]),
    '#dcfff4',
    2
  )
  glow(0, 44, 166, '#72fff7', 0.24 + 0.62 * charge)
  for (let j = 0; j < 34; j++) {
    const x = sin(j * 714.2) * 133 + sin(t * 3 + j) * 9
    const y = 184 - fract(j * 0.26 + t * (0.09 + 0.05 * sin(j * 12))) * 341
    bubble(x, y, 3.1 + sin(81.1 * j) * 2.6, 0.46 + 0.18 * cos(t * 2 + j))
  }
  for (let k = 0; k < 19; k++) {
    const u = t * 0.45 + k * 0.25
    const r = 140 - k * 2
    const q = sin(u + k * 0.14)
    const y = 88 + cos(u * 2) * 34
    line(
      spread(36, 0, PI, (x) => [r * cos(x), y + 0.12 * r * sin(x) + 11 * cos(4 * x + u * 7)]),
      '#aff6e439',
      1.2 + q * 0.6
    )
  }
  g.restore()
  for (let s of [-1, 1]) {
    local(
      0,
      0,
      s,
      0,
      () => {
        curve([41, -124, 68, -49, 168, -37, 124, 110], '#aff8fe61', 16)
        curve([41, -119, 80, -43, 138, -32, 135, 31], '#efffffcb', 7)
        curve([136, 53, 134, 121, 118, 120, 101, 135], '#ffefdc86', 4)
      },
      1
    )
  }
  box(-59, -187, 118, 23, vert(-187, -164, ...silver), '#365787', 3, 6)
  box(-51, -155, 102, 15, vert(-155, -140, ...copper), '#271339', 2, 5)
  oval(0, -185, 57, 12, '#17315e', edge, 5)
  oval(0, -184, 44, 7, '#162149', '#76c5da', 1.8)
  for (let k = 0; k < 36; k++) {
    const u = k * 0.29 + t * 0.67
    const x = cos(u) * (38 + k * 3.1),
      y = -112 + k * 7.3 + sin(u) * 17
    fade(0.5 + 0.42 * sin(u), () => dot(x, y, 1.5 + k * 0.047, '#e4ffff'))
  }
  oval(0, 174, 106, 22, '#293265', edge, 9)
  box(-112, 177, 224, 27, vert(177, 204, ...copper), '#342536', 2, 10)
  oval(0, 187, 24, 16, '#382141', '#ffdb96', 3)
  star(0, 187, 10, '#c5ffff')
  gem(89, -57, 10 + 5 * sin(t * 3), '#c6fdff')
}
function instrument(t) {
  hall(t)
  const power = pulse.reduce((a, at) => a + ease(at, at + 0.52, t) * 0.25, 0)
  const push = ease(4.1, 5.93, t),
    s = 1 + t * 0.012 + 0.43 * push
  local(640 - 300 * push, 355 + 144 * push, s, 0, () => {
    pen().translate(-640, -355)
    oval(637, 608, 500, 65, '#050b278c')
    oval(632, 601, 492, 65, vert(537, 662, ...copper), '#120e2a', 3)
    oval(632, 594, 477, 51, '#2c2441', '#f5bb83', 3)
    for (let j = 0; j < 6; j++) {
      const m = j * 28
      curve([223 + m, 480, 92 + m, 608, 491 + m, 572, 680 + m, 490], '#100c28', 27)
      curve([223 + m, 480, 92 + m, 608, 491 + m, 572, 680 + m, 490], '#c27854', 20)
      curve([223 + m, 475, 92 + m, 603, 491 + m, 567, 680 + m, 485], '#ffda8d', 4)
    }
    for (let j = 0; j < 3; j++) {
      const q = [530 + j * 12, 428, 506, 620 - j * 24, 871 - j * 22, 646 - j * 28, 836 + j * 19, 450]
      curve(q, '#1d1937', 32)
      curve(q, vert(430, 577, ...copper), 23)
      curve(
        q.map((v, i) => (i % 2 ? v - 6 : v)),
        '#ffcd89',
        3
      )
    }
    box(239, 512, 290, 55, vert(512, 567, ...copper), '#20112c', 4, 18)
    box(277, 488, 204, 42, vert(488, 530, ...silver), '#1f193a', 3, 8)
    for (let j = 0; j < 3; j++) {
      const x = 309 + j * 62
      box(x - 15, 405, 30, 85, horiz(x - 15, x + 15, ...copper), '#242240', 3, 8)
      box(x - 24, 467, 48, 22, vert(467, 489, ...copper), '#271d34', 2, 6)
      for (let k = 0; k < 3; k++)
        line(
          [
            [x - 11, 443 + k * 6],
            [x + 11, 443 + k * 6],
          ],
          '#754046',
          1.75
        )
    }
    box(282, 522, 204, 34, '#382443', '#f39a61', 2, 12)
    font('潮 声 馆', 383, 539, 22, '#ffdc90')
    local(360, 322, 1.04, -0.021, conch)
    local(870, 374, 1, 0, () => bottle(t, power))
    for (let i = 0; i < 4; i++) {
      const d = t - pulse[i],
        on = ease(0, 0.08, d) * ease(1.35, 0.31, d)
      const x = 463 + i * 110
      box(x - 45, 567, 90, 59, vert(567, 626, ...copper), '#1b1330', 2, 12)
      box(x - 40, 569, 80, 45, vert(569, 614, ...silver), '#152744', 2, 11)
      dot(x, 590, 14, '#327498', '#fef7ce', 2.4)
      star(x, 590, 9, '#d1fffe')
      glow(x, 590, 58, '#a1ffee', on * 0.92)
      if (d < 0 || d > 1.6) continue
      glow(506, 417, 168, '#6ff6ff', on * 0.84)
      fade(on, () => {
        for (let j = 0; j < 3; j++) {
          const u = norm(0.07 * j, 1.05 + 0.07 * j, d)
          oval(506, 417, u * 189, u * 137, null, '#c5ffffa9', 2.5 * (1 - u), 0.5)
        }
      })
      const step = norm(0, 0.66, d)
      const point = (u) => [506 + 364 * u, 417 - 212 * sin(u * PI) - 52 * u]
      for (let k = 0; k < 12; k++) {
        const [x, y] = point(max(0, step - 0.021 * k))
        fade(on * (1 - k / 12), () => dot(x, y, 4 - k * 0.28, '#c6fffc'))
      }
      gem(...point(step), 16, '#9ff8fc', on)
    }
    const rise = ease(3.85, 5.75, t)
    local(870 + sin((t - 3.8) * 6) * 12 * (1 - rise), 427 - 314 * rise, 1 + rise * 0.45, 0, () => {
      withBlend('screen', () => {
        glow(0, 0, 112, '#8cf8ff', 0.23 + 0.61 * power)
        glow(0, 0, 42, '#fffddd', 0.59 * power)
      })
      dot(
        0,
        0,
        9 + 16 * power,
        radial(-7, -10, 34, '#fffdf2', '#ffebee', '#a6defb', '#759ed2', '#a6ffea'),
        '#d3ffea',
        1.5
      )
      gem(-10, -13, 7 + 4 * sin(t * 4.6), '#dffbfc')
    })
  })
  for (let j = 0; j < 22; j++) {
    const u = fract(t * (0.058 + 0.017 * sin(j * 8)) + j * 0.2564)
    const x = (j % 2 ? 1110 : 126) + 208 * sin(j * 63.713) + sin(t * 2 + j) * 12
    bubble(x, 655 - u * 735, 10.6 + 9.4 * Math.cos(j * 12.671), sin(PI * u) * 0.64)
  }
}

const horizon = 329
function coast(t, day) {
  const r = rng(17),
    sky = layer('harbor dusk', 1520, 400, () => {
      box(0, 0, 1520, 400, vert(0, 330, '#132450', '#303978', '#71579a', '#ea96af', '#ffb591'))
      for (let i = 0; i < 442; i++) dot(r() * 1520, r() * 270, r() * 1.35, '#f2e7ffba')
    })
  stamp(sky, -105, 0)
  fade(day, () => box(0, 0, W, 400, vert(0, 333, '#3165a1', '#79b9cd', '#f7abb4', '#ffd199', '#fff5c8')))
  const sy = 357 - 122 * day
  withBlend('screen', () => {
    glow(715, sy, 358, '#ffd989', 0.42 + 0.51 * day)
    glow(715, sy, 142, '#ffc16e', 0.66 + 0.34 * day)
  })
  dot(715, sy, 63, '#fff9dc')
  for (let j = 0; j < 2; j++) {
    const wisps = layer('wisps' + j, 1652, 265, () => {
      const noise = field(j + 798)
      texture(1652, 265, (x, y) => {
        const u = x * 0.0036,
          v = y * 0.017
        const body = noise(u * 1.9, noise(u, v) * 3 + v)
        const density = sat((body - 0.4) * 2.95) * sat(sin(y * 0.012))
        return [230 + 24 * body, 146 + 72 * body, 190 + 43 * body, density * 154]
      })
    })
    fade(0.86 - j * 0.13, () => stamp(wisps, -188 + 8 * t * (j ? -1 : 1), j * 179 - 32, 1652, j ? 172 : 266))
  }
  for (let i = 0; i < 3; i++) {
    const near = layer('coast' + i, 1520, 220, () => {
      const m = field(118 + i)
      const edge = (x) => sat(abs(x - 810) / 515) ** 1.4
      const p = range(381, (k) => [
        k * 4,
        212 - edge(k * 4) * (95 + 91 * m(k * 0.036, i * 2) + sin(k * 0.12 + i) * 18) * (1 - i * 0.26),
      ])
      const ink = ['#8e72a0', '#564b82', '#363156'][i]
      poly([...p, [1520, 240], [0, 240]], vert(39, 207, ink, '#635684'))
      const random = rng(i + 25)
      if (i === 2) {
        for (let k = 0; k < 192; k++) {
          const [x, y] = p[~~(random() * 380)],
            s = random() * edge(x)
          if (s < 0.12) continue
          local(x, y, s, 0, () => {
            box(-11, -19, 24, 22, ink)
            poly(
              [
                [-14, -18],
                [0, -34],
                [15, -18],
              ],
              '#43375f'
            )
            box(-7, -14, 5, 8, '#ffc081')
            if (random() > 0.68) glow(-5, -12, 18, '#ffac72', 0.69)
          })
        }
      }
    })
    stamp(near, -120 + (t - 9) * (i + 1) * 1.1, 115 + i * 5)
  }
  // Two rooflines on Echo Reef and the rotating beacon.
  local(281 - (t - 8) * 3, 327, 1, 0, () => {
    const wall = horiz(-41, 41, '#342746', '#685070', '#bd7779', '#ffc899')
    const trim = '#311e3a'
    poly(
      [
        [-237, 15],
        [-151, -9],
        [-117, -38],
        [-40, -45],
        [6, -52],
        [81, -39],
        [155, 0],
        [188, 11],
      ],
      '#252540'
    )
    poly(
      [
        [-46, -33],
        [-23, -171],
        [23, -171],
        [46, -33],
      ],
      wall,
      trim,
      2
    )
    poly(
      [
        [-42, -61],
        [-38, -88],
        [32, -120],
        [36, -94],
      ],
      '#9a3f52'
    )
    poly(
      [
        [-34, -117],
        [-30, -143],
        [21, -162],
        [27, -139],
      ],
      '#a8435c'
    )
    for (let k = 0; k < 3; k++) {
      const x = -7 + 4 * k,
        y = -75 - k * 34
      box(x, y, 10, 16, '#ffe69f', trim, 2, 4)
    }
    box(-30, -198, 60, 34, wall, trim, 4)
    box(-20, -194, 40, 28, '#ffdf86')
    for (let i = -1; i <= 1; i++) box(i * 19 - 1, -194, 2, 31, trim)
    box(-43, -165, 86, 9, '#59415b', trim, 2, 3)
    poly(
      [
        [-41, -197],
        [-2, -226],
        [41, -197],
      ],
      '#833e4f',
      trim,
      3
    )
    line(
      [
        [0, -220],
        [0, -249],
      ],
      trim,
      3
    )
    dot(0, -248, 4, '#ffe0ad')
    for (let s of [-1, 1])
      local(s * 62, -34, 0.83, -0.02, () => {
        box(-31, -32, 64, 40, wall, trim, 2)
        poly(
          [
            [-41, -32],
            [0, -54],
            [38, -32],
          ],
          '#643044',
          trim,
          2
        )
        for (let j = -1; j <= 1; j++) box(j * 17 - 4, -22, 8, 14, '#ffdf8d', trim, 1.4)
      })
    const q = sin((t - 5.87) * 1.28)
    const x = 1300 * q,
      y = -46 - 155 * cos(t * 1.28)
    withBlend('screen', () => {
      fade(ease(0.05, 0.42, abs(q)), () =>
        poly(
          [
            [0, -187],
            [x, y - 96],
            [x, y + 96],
            [0, -174],
          ],
          linear(0, -182, x, y, '#fff1b8b8', '#ffe49800')
        )
      )
      glow(0, -181, 66, '#fbb475', 0.85)
      gem(0, -181, 16, '#ffdf9a')
    })
  })
}
function boats(t) {
  const random = rng(287)
  for (let j = 0; j < 32; j++) {
    const width = 182 * (1 - j / 32) + 32
    oval(281 - (t - 8) * 3 + 6 * sin(j * 3 + t), 330 + j * 1.63, width * (0.49 + random() * 0.32), 0.8, '#392f5491')
    oval(281 - (t - 8) * 3 + 6 * sin(j * 3 + t), 330 + j * 1.63, 19 * random(), 0.8, '#ffcc8376')
  }
  for (let j = 0; j < 3; j++) {
    const x = 927 + j * 85 - (t - 6) * 8,
      y = 357 - j * 9 + 1.2 * sin(t * 3 + j)
    local(x, y, 1 - j * 0.16, 0.06 * sin(t * 2 + j), () => {
      for (let k = 0; k < 10; k++)
        oval(sin(k * 3 + t * 2) * 4, 2 + k * 2.2, random() * 26 + 7, 1, k % 2 ? '#68365572' : '#ffc59786')
      poly(
        [
          [-32, -7],
          [32, -7],
          [24, 1],
          [-22, 1],
        ],
        '#40254a'
      )
      line(
        [
          [2, -52],
          [2, -7],
        ],
        '#582f49',
        1.5
      )
      poly(
        [
          [0, -50],
          [0, -10],
          [-26, -12],
        ],
        j === 1 ? '#ee987c' : '#fce7bc',
        '#b6818a',
        1.5
      )
      poly(
        [
          [5, -44],
          [24, -13],
          [5, -9],
        ],
        '#ffbf99'
      )
    })
  }
}
function ocean(t) {
  const day = ease(6.2, 10.7, t)
  coast(t, day)
  // Gerstner-style rows. The recorded pearl reaches the surface at 6.89 s.
  const d = t - 6.89,
    wave = (k) => sin(k * 4.23 - t * 2) * 0.5 + 0.5
  const water = vert(horizon, 721, '#ecb9b9', '#697eb0', '#426697', '#214979', '#18305c')
  box(0, horizon, W, 405, water)
  fade(day, () => box(0, horizon, W, 405, vert(330, 712, '#ffcea1', '#9cbed5', '#499eb4', '#175981', '#17386d')))
  glow(715, 366, 288, '#ffc899', 0.58, 239)
  const r = rng(831)
  for (let j = 0; j < 71; j++) {
    const u = j / 70,
      depth = 0.044 + 0.956 * pow(u, 1.69),
      y = horizon + 441 * pow(u, 1.72)
    const width = depth * 165 + 30
    const height = (i) => {
      const x = i * 14
      const pv = x / width
      const z = hypot(x - 714, (y - 486) * 4.6)
      const ring =
        Math.max(0, 1 - abs(z - d * 224) * 0.009) *
        sin(z * 0.048 - d * 11) *
        6 *
        ease(0, 0.43, d) *
        ease(3.58, 1.74, d) *
        ease(0, 120, y - horizon)
      return [
        x + 4 * sin(j * 2 + t),
        y +
          depth *
            (8 * sin(pv * 1.15 + t * 2.3 + j * 0.41) +
              6 * cos(pv * 1.76 - t * 2.7 + j * 0.33) +
              2.5 * sin(pv * 6.5 + t + j * 0.86)) +
          ring,
      ]
    }
    const path = range(96, (i) => height(i - 2))
    const shadow = j % 4 === 3 ? '#ebf9ff25' : j % 3 === 2 ? '#1c356547' : '#13246b29'
    poly([...path, [1340, y + 8 + depth * 20], [-40, y + 5 + depth * 26]], shadow)
    line(path, '#aeedff32', 0.65 + depth * 1.2)
    for (let k = 0; k < 12; k++) {
      const [x, yy] = path[~~(r() * 94)]
      const a = wave(k * 18 + j * 2 + 0.57 * r()),
        len = 3 + r() * 67
      if (a > 0.24) {
        oval(x, yy, 2 + len * a * depth, 1.6 * depth + 0.3, k > 7 ? '#ffc4b275' : '#e0faff5c')
      }
    }
    const shine = 719 + sin(t * 1.9 + j) * 88 * depth
    for (let k = 0; k < 5; k++) {
      const x = shine + (r() - 0.5) * (114 + 379 * depth)
      const len = (6 + 18 * depth + r() * 70) * wave(k + j)
      const yy = y + sin(j * 2 + t) * 8 * depth
      fade((0.24 + 0.55 * day) * (0.15 + r() * 0.85) * ease(1, 0.1, u), () => {
        oval(x, yy, len, 1 + 1.9 * depth, '#fff5c7')
        if (k === 2) glow(x, yy, len * 1.6, '#ffcf9e', 0.53, 12)
      })
    }
  }
  for (let i = 0; i < 72; i++) {
    const h = r(),
      x = 715 + (r() - 0.5) * (205 + 457 * h),
      y = 334 + 289 * h
    const a = pow(sat(wave(i * 58)), 3)
    if (a > 0.2) gem(x, y, 2 + 7 * h, '#fff2bc', a * 0.82)
  }
  boats(t)
  if (d < 0) {
    const z = norm(5.68, 6.89, t),
      y = 145 + 341 * z * z
    const x = 714 + 12 * sin(PI * z)
    const r = mix(49, 16, z)
    glow(x, y, r * 4, '#8cf9ff', 0.72)
    dot(
      x,
      y,
      r,
      radial(x - r * 0.36, y - r * 0.4, r * 1.51, '#fffdf7', '#ffefee', '#a7deff', '#74ace4', '#aaffed'),
      '#ccfffa',
      2
    )
    gem(x - r * 0.35, y - r * 0.36, r * 0.34, '#dcffff')
    for (let j = 1; j < 8; j++) {
      const k = sat(z - j * 0.035)
      fade((1 - j / 8) * z, () => dot(714 + 12 * sin(PI * k), 145 + 341 * k * k, r * 0.29 * (1 - j / 9), '#bdfcff'))
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const q = max(0, d - 0.143 * j)
      const rad = (1 - exp(-q * 0.45)) * 841
      const alpha = ease(0, 0.06, q) * ease(3.35, 1.36, q)
      if (alpha < 0.02) continue
      const h = 0.225 * rad
      fade(alpha, () => {
        const wave = spread(176, 0, T, (u) => [
          714 + rad * cos(u),
          486 + h * sin(u) + 3 * sin(7 * u - t * 2) + sin(24 * u - 8 * t),
        ])
        line(wave, '#7ceffe42', 11)
        line(wave, '#e1fff0bb', 2.1)
        for (let k = j; k < 175; k += 21) gem(...wave[k], 5, '#dcffff', sat(0.5 + 0.5 * sin(k + t * 4)))
      })
    }
    for (let i = 0; i < 64; i++) {
      const x = 714 + (r() - 0.5) * 514 * d
      const h = 120 + 228 * r(),
        y = 486 - h * d + 272 * d * d,
        rad = 2 + r() * 8
      if (y < 486) bubble(x, y, rad, 0.9 * ease(1.24, 0.52, d))
    }
    glow(714, 486, 153, '#a0fff1', ease(1, 0.04, d), 86)
    motes(491, 63, t, '#ffebcd', 0.89, 107, 387)
  }
  birds(356 + (t - 5.9) * 93, 85 + sin(t * 0.71) * 25, 1.08, t, 5)
  birds(991 + (t - 5.9) * 31, 201 + sin(t * 1.02) * 14, 0.55, t * 1.22, 4)
}
module.exports = (t) => {
  dissolve(t, 5.68, 0.65, instrument, ocean)
  const hit = 1 - ease(0.03, 0.64, abs(t - 5.68))
  if (hit > 0.001) withBlend('screen', () => glow(714, 144, 1229, '#9ffff6', hit * 0.84))
  caption('天亮以前，你留在这里陪我好吗？', t, 8.54)
}
