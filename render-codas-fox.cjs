// Three paper couriers, an evening market, and the draft beneath the two words.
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
const { sin, cos, min, max, abs, pow, exp, sqrt } = Math
const bronze = ['#41152d', '#d96840', '#ffe49d', '#c1643a', '#531f30']
const red = ['#811b35', '#dc352b', '#ff9d58', '#ac192c', '#631329']
function paw(x, y, s, a, ink) {
  local(x, y, s, a, () => {
    for (let i = 0; i < 4; i++) oval(-13.5 + i * 9, abs(i - 1.5) * 5 - 13, 3.5, 5.2, ink, null, 1, (i - 1.5) * 0.24)
    oval(0, 5, 11, 8, ink)
    oval(-6, 8, 6, 5.4, ink)
    oval(6, 8, 6, 5.4, ink)
  })
}
function camellia(x, y, s, t) {
  local(x, y, s, t, () => {
    for (let k = 0; k < 3; k++) {
      const n = 8 - k
      for (let i = 0; i < n; i++)
        local(0, 0, 1, 0.62 * k + (T * i) / n, () => {
          const q = 1 - 0.236 * k
          oval(
            0,
            -10 * q,
            9 * q,
            13 * q,
            vert(-23 * q, 4 * q, k === 2 ? '#ffb179' : '#ff897d', '#eb3d49', '#821833'),
            '#952133',
            0.7
          )
          line(
            [
              [0, -3],
              [3, -18 * q],
            ],
            '#ffb18a6e',
            0.93
          )
        })
    }
    for (let i = 0; i < 12; i++) dot(4 * cos(i * 2.3), 4 * sin(i * 2.3), 1.5, '#ffc97a')
  })
}
function lantern(x, y, size, tilt, t, mark = '') {
  local(x, y, size, tilt, () => {
    const lamp = layer('lamp ' + mark, 186, 276, () => {
      pen().translate(93, 103)
      const ink = '#691333'
      oval(0, 0, 72, 87, horiz(-72, 72, ...red), ink, 3)
      oval(0, -4, 67, 78, radial(0, -3, 99, '#fff1ad', '#ff9952', '#ed342a', '#7d122d'))
      for (let i = -7; i <= 7; i++) {
        const h = i * 9.5,
          w = 71 * sqrt(1 - (h * h) / (87 * 87))
        curve([-w, h, w * -0.52, h + 10, 0.53 * w, h + 10, w, h], '#81223676', 1)
        curve([-w, h - 2, w * -0.52, h + 8, 0.53 * w, h + 8, w, h - 2], '#fff6ae46', 0.9)
      }
      for (let j of [-1, 1]) {
        box(-30, j * 77 - 8, 60, 14, horiz(-30, 30, ...bronze), ink, 1.3, 3)
        box(-19, j * 90 - 6, 38, 12, '#391426', '#ffbe6f', 1.5, 2)
        curve([0, j * 53, 48, j * 53, 65, j * 36, 66, j * 14], '#fffaba9a', 2)
        curve([0, j * 53, -48, j * 53, -65, j * 36, -66, j * 14], '#fffaba9a', 2)
      }
      if (mark) font(mark, 0, 1, 55, '#971f29')
      else paw(0, -3, 1.78, -0.23, '#a61f2b')
      dot(0, 103, 8, '#feb158', ink, 2)
      box(-8, 115, 16, 36, vert(115, 151, ...red), ink, 1.6, 3)
      for (let i = 0; i < 4; i++)
        line(
          [
            [-6 + i * 4, 119],
            [-6 + i * 4, 155 - i],
          ],
          '#ffab62',
          1.3
        )
    })
    glow(0, 0, 177 + sin(t * 5 + size) * 7, '#ff502f', 0.43)
    stamp(lamp, -93, -103)
    withBlend('screen', () => glow(0, -5, 93, '#ffb543', 0.15 + 0.038 * sin(9 * t + x)))
  })
}
function petals(t, n, speed) {
  const r = rng(712)
  for (let i = 0; i < n; i++) {
    const s = 0.45 + r() * 0.94,
      x = 1520 * fract(r() + t * 0.037 * s * speed) - 122 + 39 * sin(t * 0.83 + i)
    const y = 900 * fract(r() + t * (0.058 + r() * 0.038) * s * speed) - 102 + sin(t * 2 + i) * 19
    const rot = sin(t * 2 + i * 5) * 1.93,
      tilt = 0.14 + 0.86 * abs(cos(t * 3 + i * 11))
    local(
      x,
      y,
      s,
      rot,
      () => {
        const c = i % 3 === 1 ? '#ffd5ac' : '#fa7975'
        const g = pen()
        g.beginPath()
        g.moveTo(0, 11)
        g.bezierCurveTo(-12, 5, -8, -10, -3, -11)
        g.lineTo(0, -7)
        g.lineTo(3, -11)
        g.bezierCurveTo(8, -10, 12, 6, 0, 11)
        g.fillStyle = c
        g.fill()
        line(
          [
            [0, 9],
            [0, -6],
          ],
          '#bc304a80',
          1.2
        )
      },
      s * tilt
    )
  }
}
function market(t) {
  stamp(cosmos('market', 780, ['#141233', '#4a2960', '#c24b61', '#f79d68', '#ffa875']), -100, -7)
  glow(641, 291, 305, '#ffa955', 0.71)
  dot(718, 122, 58, '#ffc692')
  glow(718, 122, 109, '#ff956f', 0.66)
  stamp(
    layer('alley', W, H, () => {
      for (let j = 0; j < 3; j++) {
        const f = field(510 + j)
        const mountain = range(261, (i) => [
          i * 5,
          109 + j * 51 + f(i * 0.012, j) * 122 + 23 * sin((13 * i) / 180 + j),
        ])
        poly([...mountain, [1300, 458], [0, 458]], vert(100, 334, ['#6c345a', '#573053', '#421a42'][j], '#f47664'))
      }
      const p = rng(16)
      for (let i = 0; i < 3; i++) {
        const m = i - 1
        local(640 + m * 132, 345, i === 1 ? 0.93 : 0.52, 0, () => {
          line(
            [
              [0, -151],
              [0, -335],
            ],
            '#40203d',
            4
          )
          dot(0, -322, 6, '#ffd08d')
          for (let j = 0; j < 5; j++) {
            const y = -j * 52,
              w = 98 - j * 9
            box(-w * 0.64, y - 55, w * 1.28, 57, '#6d2940')
            for (let k = 0; k < 8; k++)
              box(w * ((k + 0.26) / 8 - 0.5), y - 32, w * 0.079, 26, p() > 0.6 ? '#ff995b' : '#ffca72')
            poly(
              [
                [-w * 1.17, y - 66],
                [-w * 0.67, y - 49],
                [0, y - 83],
                [w * 0.67, y - 49],
                [w * 1.17, y - 66],
                [w, y - 44],
                [0, y - 32],
                [-w, y - 44],
              ],
              '#321933',
              '#e0744a',
              1.5
            )
            for (let k of [-1, 1]) gem(k * w, y - 41, 6, '#ff9b4b')
          }
        })
      }
      for (let j = 0; j < 3; j++) {
        const y = 232 + 40 * j
        local(640, y, 1 + j * 0.23, 0, () => {
          for (const side of [-1, 1]) {
            box(side * 147 - 13, -10, 26, 197, '#932337', '#461631', 3)
            box(side * 147 - 20, 5, 40, 8, '#ffc973')
          }
          box(-179, 5, 358, 12, '#a1272d')
          poly(
            [
              [-204, -31],
              [-143, -22],
              [0, -19],
              [143, -22],
              [204, -31],
              [189, -12],
              [127, -7],
              [0, -4],
              [-127, -7],
              [-189, -12],
            ],
            '#411831',
            '#db7142',
            2
          )
        })
      }
      box(0, 342, W, 378, vert(342, 720, '#ffc076', '#a84446', '#5f2841', '#291531'))
    }),
    0,
    0
  )
  const camera = 135 * t
  const scale = (d) => 782 / max(118, 660 + d - camera)
  const point = (d, x, y) => [640 + x * scale(d), 342 + y * scale(d)]
  // An advancing projection drives the stones, lantern strings and shopfronts together.
  for (let j = 40; j >= -3; j--) {
    const d = j * 84
    if (d < camera - 390) continue
    const p = rng(355 + j),
      s = scale(d)
    for (let k = -4; k <= 4; k++) {
      const x = k * 126 + (j % 2 ? 64 : 0)
      const stone = [
        point(d, x - 62, 187),
        point(d + 80, x - 62, 187),
        point(d + 80, x + 62, 187),
        point(d, x + 62, 187),
      ]
      const c = p() > 0.4 ? '#41153338' : '#ab5e513d'
      poly(stone, c, '#ffa46c35', 0.78 * s)
      if (p() > 0.38) {
        const [xx, y] = point(d + 27, x, 187)
        oval(xx, y, s * (9 + p() * 23), s * 0.81, '#ffba794c')
      }
    }
  }
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1
    for (let i = 12; i >= -2; i--) {
      const d = i * 340,
        s = scale(d)
      if (d < camera - 667) continue
      const f = (z, x, y) => point(z, side * x, y)
      const panel = (x, y, w, h, col, edge, width = 1) =>
        poly([f(d, x, y), f(d + w, x, y), f(d + w, x, y + h), f(d, x, y + h)], col, edge, width)
      const tint = i % 2 ? '#60213a' : '#522035'
      panel(397, -690, 348, 876, tint, '#321227', 3 * s)
      panel(390, -293, 331, 322, '#ac4835')
      panel(382, -262, 320, 141, vert(...[f(d, 382, -262)[1], f(d, 382, -121)[1]], '#8a2436', '#f7844d'))
      panel(385, -110, 329, 207, vert(f(d, 385, -110)[1], f(d, 385, 97)[1], '#f78454', '#ffcb70', '#a9323b'))
      for (let k = 0; k < 11; k++) {
        const a = d + k * 29 + 9
        line([f(a, 383, -258), f(a, 383, 99)], '#6b2031', 4 * s)
      }
      for (let k = 0; k < 6; k++) panel(380, -260 + 67 * k, 332, 7, '#641832')
      for (let k = 0; k < 3; k++) {
        const y = -310 - k * 184
        poly(
          [f(d, 414, y - 75), f(d + 338, 414, y - 75), f(d + 338, 275, y), f(d, 275, y)],
          '#301531',
          '#8e3543',
          s * 3
        )
        line([f(d, 270, y), f(d + 332, 270, y)], '#da553c', s * 6)
        line([f(d, 270, y - 10), f(d + 332, 270, y - 10)], '#ffba77', s * 1.5)
      }
      panel(356, 75, 340, 115, vert(f(d, 356, 75)[1], f(d, 356, 190)[1], '#612036', '#371430', '#22122c'))
      line([f(d, 395, -321), f(d, 395, 180)], '#371429', 18 * s)
      line([f(d, 395, -321), f(d, 395, 180)], '#c24639', 9 * s)
      line([f(d, 372, -221), f(d, 265, -221)], '#38142a', 13 * s)
      line([f(d, 265, -221), f(d, 265, -157)], '#321322', 3 * s)
      const [lx, ly] = f(d, 265, -151)
      const tilt = sin(t * 2.3 + i * 1.84) * 0.096
      const marks = ['灯', '茶', '面', '', '', '', '']
      lantern(lx + sin(tilt) * 81 * s, ly, 0.72 * s, tilt, t, marks[(i + 7 + j * 2) % 7])
      // Wind-softened puddles retain streaks of light on the stone.
      const [u, v] = f(d, 253, 187)
      glow(u, v, 72 * s, '#ff7a49', 0.31, 118 * s)
      for (let k = 0; k < 9; k++)
        oval(u + sin(k * 2 + t) * 13 * s, v + k * k * 0.6 * s, abs(26 - k * 2) * s, s * 0.85, '#ff994871')
    }
  }
  for (let k = 1; k >= 0; k--) {
    const d = 1210 + k * 721,
      s = scale(d)
    const coeff = 1 + 0.04 * cos(t * 1.41 + k)
    const f = (a) => point(d, a, -305 + 88 * coeff * (1 - pow(a / 345, 2)))
    line(
      range(75, (i) => f((i - 37) * 9.32)),
      '#33132b',
      3.6 * s
    )
    for (let i = 0; i < 7; i++) {
      const [x, y] = f(93 * (i - 3))
      const tilt = sin(t * 2.2 + i * 0.66 + k) * 0.157
      lantern(x - 24 * s * sin(tilt), y + 35 * s, 0.38 * s, tilt, t)
    }
  }
  withBlend('screen', () => glow(640, 329, 346, '#ff9a4c', 0.71, 161))
  box(0, 0, W, H, radial(640, 342, 780, '#2e101a00', '#37122815', '#1a0b1e99'))
  motes(300, 103, t, '#ffdd84', 0.8)
}
// A folded, jointed courier in local xyz. Every vertex is projected from the animated
// pose; front legs, shoulders, ear seams and the two folds of the tail have distinct pivots.
function courier(x, y, s, t, yaw, coat, carry, stop) {
  const phase = t * T * 1.76,
    pace = 1 - stop,
    bounce = abs(sin(phase)) * 9 * pace
  const pale = coat === 1
  const palette = [
    ['#ffd69c', '#df362e', '#8f1734', '#ffc964', '#a11726'],
    ['#ffeab5', '#f8d5b6', '#d98781', '#fff4d5', '#a94352'],
    ['#dbc5cc', '#453550', '#211b39', '#716182', '#140f28'],
  ][coat]
  const [light, mid, low, hi, dark] = palette
  const [cs, sn] = [cos(yaw), sin(yaw)]
  const proj = (v) => {
    const [a, b, c] = v
    const z = cs * c - sn * a
    const q = 760 / (760 - z)
    return [(cs * a + sn * c) * q, (-b + z * 0.166) * q]
  }
  const triangle = (a, b, c, color) => poly([proj(a), proj(b), proj(c)], color, '#86294142', 0.78)
  const fold = (a, b, c, d, back, front) => {
    triangle(a, b, c, back)
    triangle(a, c, d, front)
  }
  local(x, y, s, 0, () => {
    const lift = bounce + 9
    // Tail sweeps and bends at the base and again at the white tip.
    const twist = sin(phase * 0.53) * 0.36 + sin(t * 7) * 0.111,
      tailDir = coat === 0 ? 1 : -1
    function tail(v) {
      const a = tailDir * ((coat === 0 ? 1.16 : 0.86) + twist)
      const x = sin(a) * v[1] + cos(a) * v[0],
        y = cos(a) * v[1] - sin(a) * v[0]
      return [x, lift + 47 + y, -62 - v[1] * 0.26 + v[2]]
    }
    const ta = tail([0, 0, 0]),
      tb = tail([-39, 113, 0]),
      tc = tail([-8, 193, 0]),
      td = tail([34, 112, 0]),
      te = tail([0, 100, 47])
    fold(ta, tb, te, td, mid, low)
    fold(tb, tc, td, te, light, hi)
    triangle(tb, te, tail([0, 148, 23]), mid)
    const leg = (side, front) => {
      const q = phase + (side > 0 ? PI : 0) + (front ? 0 : PI)
      const z = (front ? 37 : -47) + 20 * pace * sin(q)
      const foot = [side * 23, 4 + 21 * max(0, cos(q)) * pace, z + 12]
      const knee = [side * 32, lift + 31 + (front ? 4 : 0), z - 7]
      const hip = [side * 23, lift + 65, front ? 41 : -51]
      const ankle = [side * 17, foot[1] + 18, z - 6]
      fold(hip, knee, ankle, [side * 16, lift + 38, z + 19], mid, low)
      fold(knee, foot, [side * 27, foot[1], z + 34], ankle, light, hi)
      const tip = [side * 27, foot[1], z + 34]
      const instep = [side * 15, foot[1] + 10, z + 24]
      triangle(tip, foot, instep, dark)
      triangle([side * 13, foot[1] - 1, z + 32], tip, instep, low)
      triangle([side * 13, foot[1] - 1, z + 32], knee, instep, mid)
    }
    leg(-1, false)
    leg(1, false)
    const rear = [0, lift + 83, -72],
      chest = [0, lift + 88, 39],
      belly = [0, lift + 26, 13]
    for (const side of [-1, 1]) {
      const a = [side * 34, lift + 63, -47],
        b = [side * 32, lift + 66, 33]
      fold(rear, a, b, chest, mid, hi)
      fold(a, [side * 24, lift + 38, -53], belly, b, low, mid)
    }
    leg(-1, true)
    leg(1, true)
    fold([-34, lift + 67, 33], chest, [33, lift + 66, 32], belly, light, '#fbe2d8')
    triangle([33, lift + 66, 32], chest, belly, '#efb2a0')
    const shake = 0.045 * sin(t * 5 + coat) + 0.064 * sin(phase) * pace
    const h = (v) => {
      const [x, y, z] = v
      return [x * cos(shake) - y * sin(shake), lift + 99 + y * cos(shake) + x * sin(shake) + 0.3 * bounce, 49 + z]
    }
    const nose = h([0, -26, 55]),
      brow = h([0, 38, 12]),
      bridge = h([0, 14, 38])
    const cheek = (side) => h([side * 63, 0, 4])
    for (const side of [-1, 1]) {
      const ear = h([side * (58 + 5 * sin(t * 6 + side)), 82 + 4 * side * sin(phase * 0.5) * pace, -28])
      const crown = h([side * 12, 29, 6])
      fold(cheek(side), ear, crown, brow, mid, low)
      triangle(h([side * 50, 19, 8]), h([side * 53, 64, -12]), h([side * 23, 29, 11]), pale ? '#d74b51' : dark)
      triangle(h([side * 36, 25, 12]), h([side * 52, 57, -10]), h([side * 45, 25, 13]), '#ffbd89')
    }
    for (const side of [-1, 1]) {
      const jaw = h([side * 32, -25, 19])
      fold(cheek(side), brow, bridge, nose, mid, hi)
      triangle(bridge, nose, h([side * 29, 8, 28]), pale ? '#ffe8cd' : mid)
      triangle(cheek(side), nose, jaw, '#ffe5cd')
      triangle(h([side * 38, 18, 20]), h([side * 51, 1, 14]), h([side * 21, 5, 32]), low)
      triangle(h([side * 43, 9, 21]), h([side * 25, -3, 39]), h([side * 21, 1, 38]), '#321230')
      const pupil = proj(h([side * 29, 3, 35]))
      dot(...pupil, 1.53, '#fff3b3')
      for (let k = 0; k < 2; k++) {
        const a = h([side * (36 + 4 * k), -7 - 4 * k, 31])
        triangle(a, h([side * (49 + 6 * k), -3 - 6 * k, 18]), h([side * (39 + 3 * k), -9 - 6 * k, 27]), '#d13b35')
      }
    }
    triangle(h([-7, -22, 53]), h([7, -22, 53]), h([0, -30, 56]), '#33152d')
    const [fx, fy] = proj(h([0, 24, 29]))
    star(fx, fy, 7, pale ? '#c83339' : '#ffda85')
    const [nx, ny] = proj(nose)
    if (carry) {
      local(nx, ny + 3, 1, shake + sin(t * 5) * 0.013, () => {
        box(-34, 0, 68, 31, vert(0, 31, '#fff1c2', '#ffe7ad', '#ffbd86'), '#9c392a', 1.2, 1.4)
        poly(
          [
            [-34, 0],
            [34, 0],
            [0, 21],
          ],
          '#fff5d5',
          '#d9805d',
          1
        )
        dot(0, 18, 7.2, '#cd2b2c', '#a9202e', 1)
        paw(0, 18, 0.32, 0.19, '#ffdda1')
      })
    }
  })
}
function street(t) {
  market(t)
  petals(t, 44, 1.28)
  const slow = ease(3.32, 4.25, t),
    exit = ease(3.02, 4.57, t)
  const pan = sin(t * 1.85) * 41
  for (let k = 0; k < 3; k++) {
    const main = k === 2,
      side = k === 1 ? 1 : -1
    const d = main ? 0 : 0.72
    const q = 0.25 + 1.49 * ease(-0.38, 4.71, t - d)
    const depth = 1 / (7.5 - 6.15 * ease(-0.7, 3.85, t - d))
    const x = main ? 640 + pan : 640 + side * (44 + q * 193 + exit * 622) + pan * 0.35
    const y = main ? 378 + 304 * depth : 418 + q * 108 + 337 * exit
    const a = main ? 0.17 * sin(t * 3.16) + slow * 0.14 : side * (0.29 + 0.78 * exit) + 0.12 * sin(t * 5)
    const leap = main ? sin(PI * norm(2.88, 3.52, t)) * 79 : sin(PI * norm(3.51, 4.23, t)) * 80
    oval(x, y - 2, q * 101, q * 24, '#2f102d65')
    glow(x, y - 2, q * 92, '#391329', 0.86, q * 26)
    courier(x, y - leap, q, t + (main ? 0 : k * 0.31), a, [1, 2, 0][k], main, main ? slow : 0)
  }
  petals(t + 1, 21, 2.32)
}

function table(t) {
  stamp(
    layer('counter', W, H, () => {
      const r = rng(171),
        grain = field(86)
      texture(W, H, (x, y) => {
        const z = grain((x + y * 0.15) * 0.004, y * 0.082 + 0.71 * sin(0.005 * x))
        return [86 + 52 * z, 22 + 48 * z, 43 + 19 * z, 255]
      })
      for (let i = 0; i < 7; i++) {
        const y = i * 128 - 12
        line(
          [
            [0, y],
            [W, y - 37],
          ],
          '#401229',
          4
        )
        line(
          [
            [0, y + 3],
            [W, y - 34],
          ],
          '#b95e496e',
          2
        )
      }
      glow(261, 136, 668, '#ff7a35', 0.7)
      glow(974, 537, 653, '#c3442b', 0.55)
      for (let j = 0; j < 260; j++) {
        const x = r() * W,
          y = r() * H
        line(
          [
            [x, y],
            [x + 30 + r() * 90, y - r() * 3],
          ],
          '#ff973b14',
          r() * 2.1
        )
      }
      for (let i = 0; i < 2; i++) {
        local(i ? 1187 : 97, i ? 433 : 486, 1, i ? 0.24 : -0.31, () => {
          for (let j = 0; j < 8; j++) {
            const x = -124 + 2 * j,
              y = -143 - 5 * j
            box(x + 3, y + 9, 242, 304, '#320d20b3', null, 1, 4)
            box(x, y, 242, 304, vert(y, y + 304, '#f9c784', '#f4c195', '#d79979'), '#bc7159', 2, 4)
            box(x + 12, y + 12, 218, 280, null, '#bb6c4d', 2, 1.2)
            for (let k = 0; k < 11; k++)
              line(
                [
                  [x + 18, y + 27 + 24 * k],
                  [x + 223, y + 27 + 24 * k],
                ],
                '#bf895c',
                1.3
              )
          }
          paw(-48, -119, 2, 0.31, '#cc493b')
          font('失 物 单', 18, -112, 23, '#8f332c')
          box(-110, 5, 251, 13, vert(5, 18, ...red), '#65162c', 2, 1.5)
          box(2, -192, 12, 310, horiz(2, 14, ...red), '#65162c', 1.5, 2)
          for (let j of [-1, 1]) {
            oval(9 + j * 26, 12, 29, 14, null, '#b52230', 6, 0.22 * j)
            curve([5, 18, -2, 62, 31 + j * 62, 56, 23 + j * 56, 89], '#b32432', 5)
          }
          dot(9, 11, 15, '#e2592f', '#a62433', 4)
          gem(4, 6, 7)
        })
      }
      // An opened inkpad, a reed-handled seal and the loose ends of cord.
      local(1029, 123, 1, 0, () => {
        dot(0, 0, 106, '#3e0f20be')
        dot(0, -6, 94, '#521e2d', '#d18151', 8)
        dot(0, -6, 85, radial(-30, -52, 131, '#ed603b', '#a91c29', '#6e142b'), '#f0aa66', 3)
        paw(0, -8, 3.5, -0.26, '#e96a493d')
      })
      local(1172, 116, 1, 0.51, () => {
        box(-22, -134, 44, 218, horiz(-22, 22, ...bronze), '#571329', 3, 18)
        box(-56, 54, 112, 45, vert(54, 99, ...bronze), '#64192e', 3, 7)
        box(-53, 98, 106, 9, '#aa192a')
        for (let j = 0; j < 7; j++)
          line(
            [
              [-24, -32 + j * 5],
              [24, -28 + j * 5],
            ],
            '#751b29',
            3.5
          )
      })
      curve([0, 674, 224, 487, 268, 731, 483, 603], '#8d1127', 10)
      curve([0, 670, 224, 483, 268, 727, 483, 599], '#e64e3a', 3)
      for (let i = 0; i < 4; i++) {
        const px = 88 + i * 51,
          py = 637 + sin(i * 2) * 25
        oval(px, py, 76, 19, '#273626', '#aa6b52', 2, -1.1 + i * 0.5)
        camellia(px, py, 1.35 - i * 0.1, i)
      }
    }),
    0,
    0
  )
  lantern(128 + sin(t * 1.81) * 21, 93, 1.18, sin(t * 2.1) * 0.12, t, '灯')
  glow(129 + 17 * sin(t), 124, 322, '#ff7f31', 0.34 + 0.11 * sin(3 * t))
  for (let i = 0; i < 2; i++) {
    const r = 1 + sin(t * 4 + i) * 0.05
    glow(539 + i * 200, 362, 470 * r, '#ffb35a', 0.22)
  }
  motes(151, 53, t, '#ffe88d', 0.34)
}
function paperTexture() {
  return layer('washi', 836, 408, () => {
    const r = rng(828),
      noise = field(175)
    texture(836, 408, (x, y) => {
      const f = noise(x * 0.01, y * 0.01),
        v = 12 * (r() - 0.5)
      return [249 + 9 * f + v, 218 + 31 * f + v, 165 + 58 * f + v * 0.75, 255]
    })
    for (let i = 0; i < 1130; i++) {
      const x = r() * 836,
        y = r() * 408
      line(
        [
          [x, y],
          [x + r() * 10, y + 4 - r() * 8],
        ],
        r() < 0.5 ? '#ca805527' : '#fff3cd8c',
        r() * 0.91
      )
    }
    box(10, 9, 816, 390, null, '#ab5a43', 1.9)
    box(17, 16, 802, 376, null, '#be7756', 0.8)
    for (let j = 0; j < 4; j++) {
      const x = j % 2 ? 798 : 38,
        y = j > 1 ? 370 : 39
      dot(x, y, 14, null, '#b96c48', 1)
      star(x, y, 10, '#c57957')
      line(
        [
          [x, y],
          [x + (j % 2 ? -38 : 38), y],
        ],
        '#d28059',
        0.85
      )
    }
    for (let j of [136, 272]) {
      box(0, j - 18, 836, 36, vert(j - 18, j + 18, '#9c4f2f00', '#b7613e18', '#fff6ba00'))
      line(
        [
          [0, j],
          [836, j],
        ],
        '#c1744f4b',
        1.2
      )
    }
    for (let j = 0; j < 8; j++)
      oval(38 + r() * 65, 57 + r() * 230, 6 + r() * 24, 8 + r() * 18, '#bc602834', null, 1, r() * 3)
    for (let j = 0; j < 4; j++) oval(779 + r() * 44, 226 + r() * 141, 3 + r() * 16, 4 + r() * 12, '#a8602034')
  })
}
function letter(t) {
  table(t)
  const settle = ease(4.85, 6.08, t),
    zoom = 0.27 + 0.67 * settle + 0.02 * ease(6.2, 11.9, t)
  const x = 641 + 82 * (1 - settle),
    y = 316 + 151 * (1 - settle) + 8 * sin(t * 2.16) * (1 - settle)
  const a = -0.037 + 0.435 * (1 - settle)
  const openTop = ease(6.13, 7, t),
    openBottom = ease(7.11, 8.02, t)
  local(x, y, zoom, a, () => {
    const g = pen()
    const width = 836,
      h = 136
    const swingUp = cos(PI * openTop),
      swingDown = cos(PI * openBottom)
    const shadowH = h * (1 + max(0, -swingUp) + max(0, -swingDown))
    glow(0, 24, 615, '#330c1a', 0.69, shadowH * 0.8)
    const shift = -h * 0.5 * max(0, -swingUp) + h * 0.5 * max(0, -swingDown)
    g.save()
    g.shadowColor = '#2a061bce'
    g.shadowBlur = 46
    g.shadowOffsetY = 19
    box(-width / 2, shift - shadowH / 2, width, shadowH, '#6b3023', null, 1, 2)
    g.restore()
    const side = (j, front, shade) => {
      const left = -418
      if (front) {
        stamp(paperTexture(), 0, j * h, width, h, left, 0, width, h)
        const lines = ['好呀。', '既然谁找你都可以，', '为什么只有我得等到下回？']
        const sizes = [38, 45, 50]
        const sz = sizes[j]
        font(lines[j], j === 0 ? -37 : 0, j === 0 ? 79 : 64, sz, j === 2 ? '#721b24' : '#4b2330')
        if (!j) {
          paw(252, 81, 1.4, 0.3, '#c33c32')
          line(
            [
              [216, 107],
              [290, 107],
            ],
            '#da7458',
            1.5
          )
          line(
            [
              [-242, 79],
              [-142, 79],
            ],
            '#c3724f',
            1.2
          )
          line(
            [
              [82, 79],
              [181, 79],
            ],
            '#c3724f',
            1.2
          )
          star(-249, 79, 7, '#d78a5a')
          star(189, 79, 7, '#d78a5a')
        }
      } else {
        box(left, 0, width, h, vert(0, h, '#f8d99d', '#faca8a', '#f2c185'), '#9f4b3f', 2)
        box(left + 7, 7, width - 14, h - 14, null, '#c9693f', 1.6)
        if (!j) {
          poly(
            [
              [left, h],
              [418, h],
              [0, -21],
            ],
            '#ffefc2',
            '#b97251',
            2.3
          )
          dot(0, 43, 41, '#bf2434', '#8f242a', 3)
          dot(0, 43, 34, null, '#ffad68', 1.6)
          paw(0, 43, 1.62, 0.15, '#ffe79c')
        }
      }
      fade(shade, () => box(left, 0, width, h, '#612039'))
    }
    local(0, -68, 1, 0, () => side(1, true, 0))
    function flap(up, u) {
      const k = cos(PI * u)
      if (abs(k) < 0.005) return
      const hinge = up ? -68 : 68,
        sy = -k
      local(
        0,
        hinge,
        1,
        0,
        () => {
          if (up) g.translate(0, -h)
          side(up ? 0 : 2, k < 0, 0.37 * sin(PI * u))
        },
        sy
      )
    }
    flap(false, openBottom)
    flap(true, openTop)
    if (openBottom < 1)
      line(
        [
          [-418, 68],
          [418, 68],
        ],
        '#a5543b82',
        2
      )
    if (openTop < 1)
      line(
        [
          [-418, -68],
          [418, -68],
        ],
        '#a5543b82',
        2
      )
    const mark = ease(9.17, 9.28, t)
    fade(mark, () => {
      local(329, 136, 1, -0.18, () => {
        dot(0, 0, 47, null, '#c2312d', 4)
        dot(0, 0, 42, null, '#b9232c', 1.5)
        paw(0, 0, 2.08, 0, '#bd292a')
      })
    })
    const u = norm(9.18, 9.93, t)
    if (u > 0 && u < 1) {
      fade((1 - u) * 0.86, () => {
        dot(329, 136, 49 + 57 * u, null, '#ff7a31', 2.6 * (1 - u))
        for (let i = 0; i < 12; i++)
          gem(329 + (52 + 87 * u) * cos((i * T) / 12), 136 + (52 + 87 * u) * sin((i * T) / 12), 6, '#ffad58')
      })
    }
  })
  // The corner seal leaves a courier's paw, independent of the final answer.
  const enter = ease(8.47, 9.2, t),
    leave = ease(9.34, 9.92, t)
  if (enter > 0 && leave < 1) {
    const s = 1.61 - 0.64 * enter + 0.73 * leave
    local(
      962 + 422 * (1 - enter) + 356 * leave,
      435 - 454 * (1 - enter) - 575 * leave,
      s,
      0.2 * (1 - enter) + leave,
      () => {
        glow(0, 31, 123, '#331021', 0.77, 88)
        dot(0, 0, 58, radial(-26, -32, 88, '#fff4ae', '#dd793d', '#7f2f36'), '#46162b', 3)
        dot(0, 0, 50, null, '#893d34', 3)
        dot(-2, -7, 38, radial(-13, -31, 64, '#d05631', '#762330', '#44132d'), '#672336', 3)
        paw(-3, -9, 1.65, -0.17, '#f29856')
      }
    )
  }
  petals(t, 11, 0.61)
}
module.exports = (t) => {
  dissolve(t, 5.23, 0.62, street, letter)
  caption('有句话，我不想再说成笑话了。', t, 9.06)
}
