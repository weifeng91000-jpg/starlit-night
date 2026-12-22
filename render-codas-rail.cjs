// A hanging carriage crosses the valley. Its punched passes unlock the same three stars
// that appear above the two seats at the old range, whichever ending was chosen.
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
  dissolve,
} = require('./render-codas.cjs')
const { sin, cos, min, max, abs, pow } = Math
const brass = ['#65394e', '#feca77', '#ffedb8', '#b77344', '#5a2e47']
const foil = ['#705179', '#d69564', '#fff6cd', '#ffc277', '#9d5a58']
function valley(t, night = false) {
  stamp(cosmos('hillsky', 482, ['#100f39', '#393576', '#8a60a9', '#ed98ab', '#ffdaad']), -90 - 3 * t, -30)
  const r = rng(72)
  withBlend('screen', () => {
    for (let i = 0; i < 75; i++) {
      const x = r() * 1470 - 100 - 3 * t,
        y = r() * 410 - 25
      gem(x, y, 1.5 + r() * 3, '#f7dfff', 0.45 + 0.38 * sin(t * 1.4 + i * 73))
    }
    glow(373 - 3 * t, 173, 308, '#baa6ff', 0.28)
  })
  local(373 - 3 * t, 173, night ? 0.58 : 1, 0, () => {
    for (let i = 0; i < 5; i++) dot(0, 0, 94 + i * i * 3, null, '#fffcfc30', 0.85)
    dot(0, 0, 86, radial(-30, -75, 160, '#ffffdf', '#ffedd8', '#f8bcdc'))
    const p = rng(13)
    pen().save()
    pen().clip()
    for (let j = 0; j < 54; j++) {
      const y = p() * 180 - 90
      oval(p() * 180 - 90, y, p() * 22, p() * 9, '#da95c713')
    }
    pen().restore()
    glow(0, 0, 162, '#ffd9e5', 0.48)
  })
  for (let i = 0; i < 20; i++)
    glow(320 + sin(i * 2.5) * 320 + t * 5, 212 + sin(i * 1.8) * 13, 190, '#ffe1e7', 0.13, 7)
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) * (j + 1),
      dx = (night ? 3.8 : 12.3) * t * k * 0.1
    stamp(
      layer('hill' + j, 1760, 600, () => {
        const q = rng(j + 200),
          noise = field(j * 313 + 30)
        const m = range(441, (i) => {
          const u = i / 440
          return [i * 4, 110 + sin(14 * u + j) * 23 + (noise(u * 7, j) - 0.52) * 180 - abs(u - 0.48) * 88]
        })
        const col = [
          ['#875da4', '#f3a6a8'],
          ['#60458a', '#e499b1'],
          ['#443174', '#a56d99'],
          ['#2e2057', '#675393'],
        ][j]
        poly([...m, [1760, 600], [0, 600]], vert(40, 250, ...col))
        for (let i = 0; i < 430; i++) {
          const [x, y] = m[i],
            s = (0.2 + q() * 0.8) * (j + 1) * 0.24
          poly(
            [
              [x - 5 * s, y + 7],
              [x, y - 21 * s],
              [x + 4 * s, y + 7],
            ],
            col[0] + '5a'
          )
        }
      }),
      -145 + dx,
      216 + j * 47 + (night ? 34 : 0)
    )
  }
  // Arched aqueducts and amber dormers recede into the evening haze.
  for (let j = 0; j < 3; j++) {
    const scale = 0.42 + 0.32 * j
    const dx = (night ? 9 : 28) * t * scale
    const town = layer('town' + j, 1950, 480, () => {
      const p = rng(9455 + j),
        dark = ['#624478', '#39285d', '#231b49'][j],
        ink = ['#855782', '#604478', '#403064'][j]
      const window = (x, y, w, h) => {
        box(x, y, w, h, p() > 0.4 ? '#ffd197' : '#ff9e88')
        if (w > 4) glow(x + w / 2, y + h / 2, w * 3, '#ffac6d', 0.47)
      }
      for (let a = 0; a < 2; a++) {
        let x = -40
        while (x < 1950) {
          const w = (30 + p() * 66) * scale,
            roof = (8 + p() * 21) * scale
          const y = 132 + sin(x * 0.008 + j) * 22 + 68 * a - p() * 72 * scale + sin(x * 0.006) * 32
          const tower = p() > 0.83,
            dy = tower ? 92 * scale : 0
          box(x, y - dy, w, 460, vert(y - 60, y + 160, ink, dark))
          box(x + w * 0.72, y - dy, w * 0.28, 420, dark)
          poly(
            [
              [x - w * 0.13, y - dy],
              [x + w * (tower ? 0.53 : 0.34), y - roof - dy * (tower ? 1.75 : 1)],
              [x + w * 1.09, y - dy],
            ],
            dark,
            ink,
            0.7
          )
          if (tower) {
            line(
              [
                [x + w * 0.53, y - roof - dy * 1.75],
                [x + w * 0.53, y - roof - dy * 1.97],
              ],
              dark,
              scale * 2.5
            )
            gem(x + w * 0.53, y - roof - dy * 1.97, 2.8 * scale, '#ffae89')
            oval(x + w * 0.48, y - dy + 15 * scale, w * 0.179, w * 0.179, dark, '#e2938d', 1)
            line(
              [
                [x + w * 0.48, y - dy + 10 * scale],
                [x + w * 0.48, y - dy + 15 * scale],
                [x + w * 0.57, y - dy + 15 * scale],
              ],
              '#ffcfaa',
              1
            )
          }
          for (let iy = 0; iy < (tower ? 7 : 5); iy++)
            for (let ix = 0; ix < 4; ix++) {
              if (p() < 0.62) continue
              window(
                x + (ix + 0.56) * w * 0.216,
                y + 11 * scale + iy * 17 * scale - dy * (tower ? 0.72 : 1),
                w * 0.093,
                (4 + p() * 6) * scale
              )
            }
          x += w * 0.95
        }
      }
      if (j < 2) {
        box(0, 142, 1950, 9, dark)
        for (let i = 0; i < 19; i++) {
          const x = i * 118
          arc(x + 59, 211, 57, PI, T, dark, 15)
          box(x - 9, 188, 18, 220, dark)
          window(x - 1.6, 130, 3.2, 5)
        }
      }
    })
    fade(night ? 0.65 : 0.65 + j * 0.153, () => stamp(town, -410 + dx, 320 + j * 78 + (night ? 19 : 0)))
  }
  if (night) box(0, 0, W, H, vert(0, 690, '#10125c3b', '#130c4a17', '#1309228a'))
}
function rail(t) {
  valley(t)
  const q = 2600 - 738 * t,
    scale = (d) => 930 / max(164, d + 451)
  const p = (d, x, h) => [1160 + (x - 654) * scale(d), 326 + (h - 300) * scale(d)]
  function span(d, e, x, h, bottom, fill, stroke, w) {
    poly([p(d, x, h), p(e, x, h), p(e, x, bottom), p(d, x, bottom)], fill, stroke, w)
  }
  for (let i = 5; i >= 0; i--) {
    const d = 2450 + i * 1250,
      ss = scale(d),
      [x, y] = p(d, 80, 30)
    local(x, y, ss, 0, () => {
      poly(
        [
          [80, -40],
          [150, -40],
          [214, 4850],
          [26, 4850],
        ],
        '#292049'
      )
      box(94, -45, 11, 4850, '#b16f80')
      poly(
        [
          [-265, -72],
          [185, -72],
          [199, 5],
          [98, 77],
          [88, 363],
          [6, 105],
          [-265, -19],
        ],
        '#271b43'
      )
      line(
        [
          [-248, -55],
          [170, -55],
        ],
        '#ffd896',
        7
      )
      dot(140, -141, 28, '#ffcd75')
      glow(140, -141, 140, '#ffa86d', 0.85)
      box(122, -118, 28, 78, '#271b43')
    })
  }
  for (const x of [-68, 62]) {
    span(-235, 24000, x, -35, 18, '#151331', '#c18889', 2)
    span(-235, 24000, x, -18, -2, '#866178')
    span(-235, 24000, x, 4, 11, '#f4b685')
  }
  for (let i = 27; i >= 1; i--) {
    const d = 224 * i - 250 + 43 * t
    const s = scale(d)
    line([p(d, -104, 17), p(d, 112, 17)], '#3b2546', s * 11)
    line([p(d, -100, 23), p(d, 112, 23)], '#bd7478', s * 3)
    if (i % 2 === 0) {
      const [x, y] = p(d, 101, 30)
      glow(x, y, 45 * s, '#ff995b', 0.8)
      oval(x, y, 10 * s, 6 * s, '#fff0bb')
    }
  }
  // The longitudinal axis is projected independently for each wheel, pane and light.
  function coach(d, number) {
    const e = d + 923,
      ss = scale(d),
      offset = sin(d * 0.003 + t * 3.2) * 2.4
    const s = (a, b, h, h2, c, k = 0) => span(a, b, 148 + k, h + offset, h2 + offset, c)
    for (const u of [d + 164, e - 130]) {
      const [x, y] = p(u, 0, 19)
      local(x, y, scale(u), 0, () => {
        box(-102, -9, 206, 57, '#261a37', '#bf8f8b', 3, 8)
        box(-77, 29, 154, 61, horiz(-77, 77, '#594060', '#180f32', '#cf9067'), '#0f0b24', 6, 6)
        for (let i = 0; i < 3; i++) dot(-73 + i * 73, 12, 19, '#1b1736', '#edb67f', 3)
      })
    }
    poly([p(d, -143, 123), p(e, -143, 123), p(e, 154, 123), p(d, 154, 123)], '#674669')
    s(d, e, 112, 495, '#37275a')
    s(d, e, 111, 150, '#130f32', 5)
    s(d, e, 149, 159, '#f9cc8e', 8)
    s(d, e, 366, 374, '#e8ad73', 3)
    s(d, e, 459, 485, '#140f34', 4)
    s(d, e, 454, 460, '#c7967c', 5)
    for (let i = 9; i >= 0; i--) {
      const u = d + 19 + 89 * i,
        v = u + 75,
        [x, y] = p(u, 149, 182),
        [x2, y2] = p(u, 149, 348)
      s(u - 3, v + 3, 170, 352, '#151333', 4)
      s(u, v, 174, 348, vert(y, y2, '#fff5b5', '#ffbb75', '#ad555c'), 5)
      s(u, v, 200, 204, '#925454', 6)
      s(u + 31, u + 35, 170, 350, '#864351', 6)
      s(u + 9, u + 21, 207, 346, '#fff5c53f', 6)
      s(u, v, 389, 439, '#ae7278', 5)
      s(u + 3, v - 3, 394, 434, '#4b345a', 6)
      const [xx, yy] = p(u + 44, 150, 414)
      star(xx, yy, 5 * scale(u), '#ffcc76')
      glow(x, y + 21 * scale(u), 70 * scale(u), '#ffb073', 0.3)
    }
    const [x, y] = p(d, 0, 300 + offset)
    local(x, y, ss, 0, () => {
      const edge = horiz(-148, 148, ...brass)
      box(-149, -195, 302, 388, vert(-200, 200, '#372252', '#624377', '#411f51', '#211636'), '#171231', 5, 52)
      box(-142, -187, 288, 373, null, edge, 5, 47)
      box(-132, -175, 268, 350, null, '#cb886b', 1.5, 37)
      box(-158, -194, 318, 44, vert(-191, -149, '#4f3262', '#221338'), '#a26971', 4, 21)
      box(-120, -133, 244, 166, '#140d31', '#da9670', 3, 25)
      box(-110, -123, 224, 146, vert(-124, 18, '#fcbe71', '#ffe4a4', '#c77467', '#74416a'), null, 1, 17)
      pen().save()
      pen().clip()
      for (let j = -1; j <= 1; j++) {
        const tx = j * 76
        box(tx - 7, -125, 13, 160, '#633452')
        poly(
          [
            [tx + 31, -124],
            [tx + 63, -124],
            [tx + 7, 32],
            [tx - 17, 32],
          ],
          '#fff2ce38'
        )
      }
      box(-119, -95, 242, 6, '#60334b')
      for (let j = 0; j < 4; j++) oval(-95 + j * 69, 22, 28, 9, '#53254d')
      pen().restore()
      glow(0, -96, 140, '#ffbd77', 0.29, 60)
      box(-78, -192, 156, 47, '#261732', '#ffc470', 3, 16)
      font(number === 7 ? '西 山  07' : '西 山', 1, -169, 25, '#ffe6b4')
      for (let side of [-1, 1]) {
        const cx = 83 * side
        line(
          [
            [0, 137],
            [cx, 89],
            [side * 143, 81],
          ],
          '#e6a670',
          7
        )
        line(
          [
            [0, 154],
            [cx, 107],
            [side * 143, 98],
          ],
          '#e6a670',
          1.5
        )
        dot(cx, 86, 29, '#140b2d', edge, 4)
        dot(cx, 86, 20, '#fff7cd', '#fdd585', 3)
      }
      dot(0, 87, 30, '#241735', edge, 3)
      star(0, 87, 19, '#f0b974')
      box(-150, 166, 308, 19, '#130e27', edge, 3, 8)
      box(-89, 178, 178, 23, '#130e27', edge, 2, 6)
      withBlend('screen', () => {
        for (let side of [-1, 1]) {
          glow(side * 83, 86, 123, '#ff9651', 0.78)
          glow(side * 83, 86, 45, '#fff9bd', 0.93)
          glow(side * 83, 86, 190, '#ffd48c', 0.48, 4)
        }
      })
    })
  }
  for (let i = 3; i >= 0; i--) coach(q + 1012 * i, 7 + i)
  motes(7, 48, t, '#ffe1c1', 1.2)
}
const angels = [-2.59, -1.51, -0.44],
  radii = [211, 179, 259]
const point = (i, add = 0) => [640 + cos(angels[i] + add) * radii[i], 312 + sin(angels[i] + add) * radii[i]]
function constellation(t, alpha = 1) {
  fade(alpha, () => {
    for (let i = 0; i < 3; i++) {
      const a = point(i),
        b = point((i + 1) % 3),
        k = ease(6.5 + 0.23 * i, 7 + 0.23 * i, t)
      if (k > 0) {
        const tip = [mix(a[0], b[0], k), mix(a[1], b[1], k)]
        line([a, tip], '#ffd2924a', 7)
        line([a, tip], '#ffebbc', 1.35)
        if (k < 0.999) gem(...tip, 7)
      }
    }
    for (let i = 0; i < 3; i++) {
      const [x, y] = point(i),
        s = ease(5.75 + i * 0.33, 6.17 + i * 0.33, t)
      gem(x, y, 8 + 8 * s + sin(t * 2 + i) * 2, '#ffce86')
      glow(x, y, 70 + 17 * s, '#ffaf62', 0.28 + 0.31 * s)
    }
  })
}
function ticket(t, front) {
  const slide = ease(3.62, 4.7, t),
    align = ease(4.81, 5.78, t),
    rise = ease(7.04, 7.95, t)
  const sign = front ? 1 : -1
  const x = 640 + sign * mix(210, 106, align) + sign * (1 - slide) * 191
  const y = 430 + (1 - slide) * 355 + sign * mix(57, 72, align) + rise * 285
  const angle = sign * (mix(0.208, 0.055, align) + 0.26 * rise)
  local(x, y, 0.92 + 0.07 * align, angle, () => {
    const pass = layer('ticket' + front, 560, 262, () => {
      const ink = front ? '#563561' : '#ffe3ac'
      const baked = front ? '#a76960' : '#ffca91'
      const bg = front
        ? linear(0, 0, 490, 241, '#d7aed3', '#fff0d3', '#ffdec7', '#c990af')
        : linear(0, 10, 490, 241, '#664975', '#462859', '#241c4d', '#604280')
      box(11, 11, 538, 240, bg, front ? '#ffe5bd' : '#ba836e', 4, 17)
      box(23, 23, 514, 216, null, baked, 2.5, 10)
      box(29, 29, 502, 204, null, baked, 1, 7)
      const r = rng(14)
      for (let i = 0; i < 850; i++) dot(29 + r() * 500, 32 + r() * 197, r() * 1.25, front ? '#8a533421' : '#eec28522')
      for (let i = 0; i < 2; i++) {
        const l = front ? '#bb706b' : '#edc083'
        for (let j = 0; j < 12; j++) {
          const v = j / 11
          curve(
            [
              58,
              192 - i * 127 + 12 * v,
              135,
              126 - i * 100 + 16 * v,
              237,
              224 - i * 169 + 13 * v,
              340,
              169 - i * 104 + 12 * v,
            ],
            l + '35',
            0.85
          )
        }
      }
      for (let i = 0; i < 14; i++)
        line(
          [
            [381, 36 + i * 14],
            [381, 43 + i * 14],
          ],
          baked,
          1.5
        )
      font('西 山 悬 轨', 201, 76, 30, ink)
      font('西 站    —    白 榆 巷', 201, 129, 32, ink)
      font('Nº  0 7    /    0 4    ·    0 4', 201, 183, 21, baked, 'Baskerville')
      font('月', 454, 88, 43, ink)
      font('票', 454, 140, 43, ink)
      dot(454, 113, 69, null, baked, 1.5)
      for (const sx of [42, 520]) for (const sy of [42, 220]) star(sx, sy, 9, baked)
      for (let i = 0; i < (front ? 1 : 9); i++) {
        const xx = 454 - (i > 0 ? 75 + i * 36 : 0),
          yy = 204
        dot(xx, yy, 9, '#381a36', '#f7c398', 2)
        withBlend('destination-out', () => dot(xx, yy, 7, 'black'))
      }
      for (const sx of [11, 549]) withBlend('destination-out', () => dot(sx, 131, 19, 'black'))
    })
    pen().save()
    pen().shadowBlur = 22
    pen().shadowOffsetY = 15
    pen().shadowColor = '#040316bb'
    stamp(pass, -280, -131)
    pen().restore()
    const z = ease(4.5, 5.08, t)
    if (z > 0.001) {
      glow(174, 73, 36, '#ffba74', z)
      gem(174, 73, 12, '#ffd180', z)
    }
  })
}
function wheel(t) {
  stamp(cosmos('carriage', 21, ['#131335', '#252664', '#4e3986', '#83598e', '#dd849a']), -20 * t, -22)
  glow(640, 323, 541, '#bd93ff', 0.29)
  const s = 1 + 0.035 * (t - 5.8)
  local(640, 312, s, 0, () => {
    const frame = layer('orrery', 1640, 1120, () => {
      const center = [820, 560]
      const metal = linear(310, 50, 1220, 780, ...foil)
      local(...center, 1, 0, () => {
        for (let i = 0; i < 12; i++)
          local(0, 0, 1, (i * T) / 12, () => {
            box(327, -27, 618, 54, vert(-26, 26, ...brass), '#1e1833', 4, 12)
            box(342, -16, 605, 32, '#382546', '#fec18a', 2, 7)
            for (let j = 0; j < 6; j++) star(403 + j * 78, 0, 9, '#ffcc89')
            for (let k of [-1, 1])
              local(
                0,
                0,
                1,
                0,
                () => {
                  curve([384, 21, 437, 105, 522, 17, 548, 159], metal, 6)
                  curve([397, 21, 449, 76, 522, 5, 548, 159], metal, 1.5)
                  dot(505, 63, 20, '#412343', metal, 4)
                  star(505, 63, 9, '#ffbd77')
                },
                k
              )
          })
        dot(0, 0, 374, '#140e28', metal, 22)
        for (let i = 0; i < 36; i++) {
          const u = (i * T) / 36
          dot(372 * cos(u), 372 * sin(u), 4.4, '#fce5ae', '#773d4d', 1.3)
        }
        dot(0, 0, 346, radial(0, 0, 343, '#514579', '#22173f'), metal, 17)
        for (let j = 0; j < 6; j++) dot(0, 0, 294 + j * 7, null, j % 2 ? '#dd966d' : '#7b464a', 1.5)
        for (let i = 0; i < 180; i++)
          local(0, 0, 1, (i * T) / 180, () =>
            line(
              [
                [295, 0],
                [i % 5 === 0 ? 333 : 308, 0],
              ],
              '#ffce89',
              i % 5 === 0 ? 3 : 1.5
            )
          )
        dot(0, 0, 289, null, metal, 5)
        withBlend('destination-out', () => dot(0, 0, 286, 'black'))
      })
    })
    stamp(frame, -820, -560)
  })
  for (let i = 0; i < 3; i++) {
    const a = ease(5.91 + i * 0.32, 4.26 + i * 0.35, t) * [2.7, -1.98, 1.88][i]
    const r = radii[i]
    dot(640, 312, r, null, '#ffdeb96e', 1.2)
    arc(640, 312, r, angels[i] - 0.12 + a, angels[i] + 0.12 + a, '#ffe5cc94', 3)
    const [x, y] = point(i, a)
    dot(x, y, 25, null, '#ebc495', 1.5)
    dot(x, y, 21, null, '#fff0b3', 0.75)
    gem(x, y, 13, '#c3e9ff')
    const z = norm(5.91 + i * 0.32, 6.78 + i * 0.32, t)
    if (z > 0 && z < 1) dot(x, y, z * 97, null, 'rgba(255,234,167,' + (1 - z) * 0.8 + ')', 3 * (1 - z))
  }
  for (let i = 0; i < 6; i++) {
    const a = t * 0.08 + (T * i) / 6
    line(
      [
        [640, 312],
        [640 + cos(a) * 283, 312 + sin(a) * 283],
      ],
      '#ffc0a535',
      1.3
    )
  }
  constellation(t)
  ticket(t, false)
  ticket(t, true)
  motes(12, 64, t, '#ffda87', 0.7)
}
function chair(x, y, side) {
  local(
    x,
    y,
    1,
    0,
    () => {
      const wood = vert(-155, 10, '#693e55', '#412739', '#28172e')
      for (const p of [-65, 65]) {
        box(p - 6, -90, 13, 95, wood, '#25152c', 2, 3)
        line(
          [
            [p - 4, -87],
            [p - 4, 2],
          ],
          '#dc8a60',
          1.5
        )
      }
      poly(
        [
          [-73, -56],
          [-69, -91],
          [69, -91],
          [73, -56],
        ],
        '#d38c5a',
        '#321827',
        4
      )
      for (let j = -2; j <= 2; j++)
        local(j * 25, -72, 1, j * 0.036, () => {
          box(-11, -97, 22, 108 - j * j, wood, '#29132d', 2, 5)
          line(
            [
              [-8, -92],
              [-8, -44],
            ],
            '#bc6a57',
            1.4
          )
        })
      for (const p of [-79, 79]) {
        line(
          [
            [p, -3],
            [p * 0.84, -165],
          ],
          '#26172e',
          20
        )
        line(
          [
            [p - 7, -3],
            [p * 0.84 - 7, -165],
          ],
          '#ae644e',
          1.7
        )
        dot(p * 0.84, -168, 11, '#472138', '#cf8559', 1.5)
        box(p - 17, -102, 33, 11, '#7c453c', '#231627', 2, 4)
        box(p - 15, -103, 30, 3, '#f2ab6b', null, 1, 2)
      }
      poly(
        [
          [-77, -159],
          [0, -179],
          [77, -159],
          [77, -137],
          [0, -153],
          [-77, -137],
        ],
        wood,
        '#281832',
        3
      )
      line(
        [
          [-77, -157],
          [0, -178],
          [77, -157],
        ],
        '#e6a26e',
        3
      )
      box(-80, -65, 160, 16, '#392032', '#251828', 2, 2)
      line(
        [
          [-77, -65],
          [77, -65],
        ],
        '#bd6850',
        2
      )
      star(0, -164, 8, '#ffbb78')
      if (side === 1) {
        // The bow and its still string lean against the seat.
        local(92, -8, 1, -0.25, () => {
          curve([0, 0, 55, -46, -2, -88, 9, -110], '#251329', 10)
          curve([9, -110, 19, -155, 54, -193, 2, -239], '#251329', 10)
          curve([0, 0, 55, -46, -2, -88, 9, -110], '#ef9e65', 3)
          curve([9, -110, 19, -155, 54, -193, 2, -239], '#ef9e65', 3)
          line(
            [
              [0, 0],
              [2, -239],
            ],
            '#f5dca6',
            1.35
          )
          line(
            [
              [8, -96],
              [13, -126],
            ],
            '#5e2e48',
            8
          )
          for (let i = 0; i < 6; i++)
            line(
              [
                [6 + i, -96 - i * 5],
                [11 + i, -98 - i * 5],
              ],
              '#ffcf92',
              1.6
            )
        })
      }
    },
    1
  )
}
function meadow(t) {
  valley(11 - t, true)
  constellation(t, ease(11.3, 9.25, t) * 0.9 + 0.1)
  for (let j = 0; j < 2; j++) {
    const z = norm(7.25 + 0.48 * j, 8.74 + 0.48 * j, t),
      x = 1043 - 653 * z,
      y = 15 + 244 * z + 54 * j
    const a = sin(PI * z)
    fade(a, () => {
      line(
        [
          [x, y],
          [x + 244, y - 91],
        ],
        linear(x, y, x + 244, y - 91, '#fff3cb', '#fff3cb00'),
        1.8
      )
      gem(x, y, 9)
    })
  }
  const zoom = 0.96 + 0.028 * (t - 8)
  local(640, 490, zoom, 0, () => {
    pen().translate(-640, -490)
    poly(
      [
        [-120, 480],
        [215, 457],
        [713, 495],
        [1096, 465],
        [1430, 436],
        [1430, 800],
        [-120, 800],
      ],
      vert(430, 694, '#473654', '#1e182f', '#111323')
    )
    glow(604, 542, 403, '#de8954', 0.41, 92)
    for (let j = 0; j < 2; j++) {
      const r = rng(81 + j)
      const grassy = layer('grass' + j, 1700, 348, () => {
        for (let i = 0; i < 3100; i++) {
          const x = r() * 1700,
            y = r() * 115 + 128 + (1 - j) * sin(x * 0.014) * 13
          const len = (5 + r() * 48) * (j + 0.68),
            sw = len * (r() - 0.4) * 0.8
          const col = ['#6a3f5b', '#25213b', '#9d5466', '#372644', '#26213c', '#22203c'][~~(r() * 6)]
          poly(
            [
              [x - 1.3, y],
              [x + sw, y - len],
              [x + 1.1, y],
            ],
            col
          )
          if (r() < 0.078) oval(x + sw, y - len, 1.9, 3.3, r() < 0.4 ? '#efe2d3' : '#b493e7')
        }
      })
      if (!j) {
        stamp(grassy, -180, 321)
        for (const p of [-1, 1]) {
          local(p < 0 ? 145 : 1129, p < 0 ? 404 : 394, p < 0 ? 0.97 : 0.7, p * 0.12, () => {
            for (let i of [0, 1]) {
              line(
                [
                  [0, -12],
                  [i ? 53 : -48, 143],
                ],
                '#221327',
                13
              )
            }
            for (let i = 0; i < 7; i++)
              dot(
                0,
                0,
                77 - 10 * i,
                ['#bc895e', '#e6c696', '#4d3655', '#ddaf93', '#a3434d', '#e2c079', '#af4d4b'][i],
                '#372139',
                2
              )
            for (let i = 0; i < (p < 0 ? 2 : 1); i++) {
              const y = p < 0 ? 16 * i - 7 : 22
              line(
                [
                  [5, y],
                  [-103, y - 35],
                ],
                '#241b35',
                3
              )
              poly(
                [
                  [-83, y - 28],
                  [-102, y - 39],
                  [-121, y - 45],
                  [-107, y - 34],
                ],
                '#d4b58f'
              )
            }
          })
        }
        chair(493, 555, -1)
        chair(732, 555, 1)
        box(606, 463, 20, 83, '#342136', '#ad5e54', 2)
        box(569, 449, 92, 15, '#4d2a3d', '#f1a769', 2, 4)
        const v = 1 + 0.03 * sin(t * 16) + 0.04 * sin(7 * t)
        box(595, 402, 40, 47, vert(402, 450, '#ffba50', '#fff6ba', '#ffb054'), '#5b2742', 4, 5)
        poly(
          [
            [589, 403],
            [611, 385],
            [620, 385],
            [642, 403],
          ],
          '#42233a',
          '#d88848',
          2
        )
        arc(615, 385, 7, PI, T, '#522540', 4)
        withBlend('screen', () => {
          glow(615, 425, 157 * v, '#ff924c', 0.67)
          glow(615, 425, 48 * v, '#ffe191', 0.82)
        })
      } else stamp(grassy, -210, 449)
    }
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 45; i++) {
        const u = sin(i * 52) * 0.5 + 0.5,
          x = (j ? 1165 : 110) + sin(2.5 * i) * 164
        const y = 601 + 108 * u,
          len = 108 + 82 * sin(i * 5.5),
          bend = 29 + 12 * sin(t * 2.2 + i * 0.08)
        curve([x, y, x, y - len * 0.33, x + bend * 0.45, y - len * 0.77, x + bend, y - len], '#211931', 2.4)
        oval(x + bend, y - len, 3.7, 19, i % 3 ? '#a36f97' : '#e0b08d', null, 1, 0.42)
      }
      local(
        j ? 1280 : 0,
        0,
        j ? -1 : 1,
        0,
        () => {
          const canopy = layer('elms', 560, 512, () => {
            const r = rng(141)
            curve([-61, 449, 151, 320, -67, 221, 68, -18], '#100e27', 44)
            for (let i = 0; i < 7; i++) {
              const x = i * 63
              curve([-18, 271, 129, 70, x, 180, x + 73, -45], '#161127', 16 - 1.4 * i)
              for (let k = 0; k < 360; k++) {
                const px = x + r() * 125,
                  py = -37 + r() * 178 - (101 * i) / 7 - 72 * sin(px * 0.03)
                oval(
                  px,
                  py,
                  6 + r() * 20,
                  6 + r() * 13,
                  ['#251937', '#18102c', '#302345', '#4d2b56'][~~(r() * 4)],
                  null,
                  1,
                  r() * 2
                )
              }
            }
          })
          stamp(canopy, -68 + 8 * sin(t), -45, 519, 413)
        },
        1
      )
    }
  })
  motes(42, 135, t, '#ffe490', 0.8, 310, 386)
}
module.exports = (t) => {
  if (t < 5.6) dissolve(t, 3.77, 0.39, rail, wheel)
  else dissolve(t, 7.85, 0.68, wheel, meadow)
  const flash = 1 - ease(0.02, 0.46, abs(t - 3.8))
  if (flash > 0) {
    glow(754, 305, 1540, '#ffbf89', flash, 0.9 * H)
    fade(flash * 0.29, () => box(0, 0, W, H, '#fff2bf'))
  }
  const flash2 = 1 - ease(0.04, 0.62, abs(t - 7.85))
  if (flash2 > 0) {
    fade(flash2 * 0.58, () => box(0, 0, W, H, radial(640, 176, 915, '#fff7d6', '#fecdc8', '#9762b2')))
    constellation(t)
  }
  caption('下个周四，你愿意再来吗？', t, 8.61)
}
