// Original layered backgrounds for the five venues. Everything is local to each
// SVG, so a chapter thumbnail can safely share the screen with a full scene.
;(() => {
  let serial = 0
  const cache = new Map()
  const TAU = Math.PI * 2,
    { sin, cos, round } = Math
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const at = (x, y) => round(x) + ' ' + round(y)
  const ref = (name) => 'url(#S_ID_' + name + ')'
  const ink = (name) => (name[0] === '@' ? ref(name.slice(1)) : name === 'none' ? 'none' : '#' + name)
  const op = (a) => (a < 1 ? ' opacity="' + a + '"' : '')
  const G = (transform, body, a = 1) => '<g transform="' + transform + '"' + op(a) + '>' + body + '</g>'
  const T = (x, y, s, body, a = 1, r = 0) =>
    G('translate(' + at(x, y) + ') rotate(' + r + ') scale(' + s + ')', body, a)
  const E = (x, y, w, h, color, a = 1) =>
    '<ellipse cx="' +
    round(x) +
    '" cy="' +
    round(y) +
    '" rx="' +
    w +
    '" ry="' +
    h +
    '" fill="' +
    ink(color) +
    '"' +
    op(a) +
    '/>'
  const B = (x, y, w, h, color, a = 1) =>
    '<rect x="' +
    round(x) +
    '" y="' +
    round(y) +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="' +
    ink(color) +
    '"' +
    op(a) +
    '/>'
  const P = (d, color, a = 1) => '<path d="' + d + '" fill="' + ink(color) + '"' + op(a) + '/>'
  const L = (d, color, w = 1, a = 1) =>
    '<path d="' +
    d +
    '" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
    w +
    '" stroke="' +
    ink(color) +
    '"' +
    op(a) +
    '/>'
  const O = (x, y, r, color, w = 1, a = 1) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="none" stroke-width="' +
    w +
    '" stroke="' +
    ink(color) +
    '"' +
    op(a) +
    '/>'
  const U = (name, x, y, s = 1, a = 1, r = 0) =>
    '<use xlink:href="#S_ID_' +
    name +
    '" transform="translate(' +
    at(x, y) +
    ') rotate(' +
    r +
    ') scale(' +
    s +
    ')"' +
    op(a) +
    '/>'
  const twin = (cx, p) => G('translate(' + cx + ' 0)', p + G('scale(-1 1)', p))
  const make = (key) => {
    let seed = 2558,
      defs = ''
    const rnd = (n = 1) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n
    const rn = (n) => Math.floor(rnd(n))
    function grad(name, colors, mode = 'v') {
      const tag = mode === 'r' ? 'radialGradient' : 'linearGradient'
      defs +=
        '<' +
        tag +
        ' id="S_ID_' +
        name +
        '" ' +
        (mode === 'r' ? '' : mode === 'v' ? 'x1="0" x2="0" y1="0" y2="1"' : 'x1="0" x2="1" y1="0" y2="0"') +
        '>' +
        colors
          .split(' ')
          .map((v, i, l) => {
            const [color, a = '1', u = i / (l.length - 1)] = v.split('/')
            return '<stop offset="' + u + '" stop-color="#' + color + '" stop-opacity="' + a + '"/>'
          })
          .join('') +
        '</' +
        tag +
        '>'
      return '@' + name
    }
    const def = (k, p) => {
      defs += '<g id="S_ID_' + k + '">' + p + '</g>'
    }
    const ray = (x, y, w, h, k = 'honey', a = 1) => E(x, y, w, h, '@' + k, a)
    const bed = (colors) => B(0, 0, 1600, 900, grad('base', colors))
    const flicker = (t, lo = 0.55) =>
      '<animate attributeName="opacity" values="1;' + lo + ';1" dur="' + t + 's" repeatCount="indefinite"/>'
    const metal = grad('metal', '744443 fdd999 fffbda ad6d49 724248 fabf71', 'h')
    const gold = grad('gold', 'ffdf90 ffeac5 ad6d49 6c373e f6b76d')
    const dark = grad('wood', '0d1025 422240 82445a 2a1835 150d25', 'h')
    grad('honey', 'fffad1 ffc162/.7 ff7544/.19 ff7343/0', 'r')
    grad('hot', 'ffffec fffd8b/.97 ffb736/.46 ff4a11/0', 'r')
    grad('mist', 'dfffff ffeaf8/.5 a286ff/.13 a286ff/0', 'r')
    grad('cool', 'd3feff 52f4ff/.47 258afb/.21 2279ff/0', 'r')
    grad('pink', 'ffdbf9 ff66ae/.5 ff2e7a/.13 ff469d/0', 'r')
    grad('shadow', '141536/0 0f1636/.04 090d26/.11 09091c/.38', 'r')
    def(
      'star',
      ray(0, 0, 26, 26, 'mist', 0.65) +
        P('M0-14Q.5-.7 9 0Q.5.7 0 14Q-.5.7-9 0Q-.5-.7 0-14', 'ffffeb') +
        E(0, 0, 1.9, 1.9, 'ffffff'),
    )
    def('spark', ray(0, 0, 20, 20) + E(0, 0, 2, 2, 'fffdd5'))
    def('light', ray(0, 0, 52, 52, 'hot') + B(-2, -9, 4, 10, 'fffedf'))
    function sky(n = 245, h = 550) {
      let s = ''
      for (let j = 0; j < 4; j++) {
        let d = ''
        for (let i = j; i < n; i += 4) d += 'M' + at(rnd(1600), rnd(h)) + 'h.1'
        s += L(d, 'fcfbff', j * 0.63 + 0.75, 0.8 - j * 0.04)
      }
      return (
        s +
        '<g>' +
        flicker(4.5) +
        times(28, () => U('star', rnd(1600), rnd(h), (0.2 + rnd(0.7)).toFixed(2))) +
        '</g>'
      )
    }
    function mountains(base, h, colors) {
      return colors
        .map((k, j) => {
          let a = base + j * h * 0.54,
            path = 'M-20 900'
          let fn = (x) =>
            a -
            h *
              (0.6 +
                0.3 * cos(x / 96 + j * 1.5) +
                0.15 * cos(x / 29 - 2 * j) +
                0.14 * cos(x / 17) +
                (0.41 * Math.abs(950 - x)) / 700)
          for (let x = 0; x <= 1610; x += 5) path += 'L' + at(x, fn(x) + rnd(h * 0.13))
          return P(path + 'V900Z', k)
        })
        .join('')
    }
    function moon(x, y, r) {
      const moonlight = grad('orb', 'edefff ffefcf fffad5')
      return T(
        x,
        y,
        r / 76,
        ray(0, 0, 380, 380, 'mist', 0.8) +
          ray(0, 0, 151, 151, 'mist') +
          O(0, 0, 116, 'fbecff', 0.8, 0.25) +
          E(0, 0, 76, 76, moonlight) +
          times(32, () => {
            const a = rnd(TAU),
              b = rnd(66)
            return E(cos(a) * b, sin(a) * b, 2 + rn(10), 2 + rn(5), 'e9c9ca', 0.16)
          }) +
          L('M-88 48q-24 4-134 8Q-81 56 94 39Q-50 46-88 48M-96 24l236-6l-108 6', 'ffeadd', 3, 0.5),
      )
    }
    function ripples(y, h, x, colors) {
      return colors
        .map((k, j) => {
          let d = ''
          for (let i = 0; i < 90; i++) {
            const t = rnd(),
              w = (1 + t) * rn(36)
            d += 'M' + at(x + (rnd() - rnd()) * (j ? 1450 : 200) - w * 0.5, y + t * h) + 'l' + at(w, -rn(3))
          }
          return L(d, k, j ? 1.5 : 2, j ? 0.36 : 0.64)
        })
        .join('')
    }
    function lantern() {
      const silk = grad('silk', '7d122e e63831 ff9442 ffba57 ee4228 8c1836', 'h')
      def(
        'lantern',
        ray(0, 2, 125, 131, 'honey', 0.74) +
          B(-15, -46, 30, 92, '151027') +
          P('M-18-39Q-35-34-32 5T-15 38H15Q36 36 32-8T15-39Z', silk) +
          E(0, 0, 32, 39, '@hot') +
          times(12, (i) =>
            L(
              'M' +
                at(-26 - 5 * sin(i * 0.28), i * 6 - 34) +
                'q29 6 ' +
                (52 + 10 * sin(i * 0.28)).toFixed(1) +
                ' 0',
              'a73a31',
              1,
              0.44,
            ),
          ) +
          B(-18, 38, 36, 5, '281331') +
          B(-18, -43, 36, 4, '281331') +
          B(-7, 44, 14, 2, 'fabc5a') +
          P('M0 46L-2 60L-7 84H6L2 60Z', 'd3353d') +
          E(0, 54, 4, 5, 'ffae54') +
          ray(-3, -4, 59, 56, 'honey', 0.53),
      )
    }
    function flower() {
      def(
        'rose',
        times(9, (i) =>
          T(
            0,
            0,
            1 - i * 0.065,
            P('M-20 -1Q-20-22 1-23T20 3Q-3-15-20-1', i % 2 ? 'bc1849' : '75163b') +
              L('M-17-12Q-8-26 9-21T20-4', 'ff6683', 1.8, 0.8),
            1,
            i * 102,
          ),
        ) + E(0, 0, 3, 3, 'ff827b'),
      )
      def('petal', P('M0 3Q2-14 22-7Q20 1 0 3', 'ffa7c1') + P('M0 3Q18-5 22-7Q20 2 0 3', 'b22b72'))
    }
    function petals(n = 26) {
      return (
        '<g>' +
        times(n, () => U('petal', rnd(1600), rnd(860), (0.2 + rnd(1.15)).toFixed(1), 0.89, rn(360))) +
        '<animateTransform attributeName="transform" type="translate" values="0 0;15 19;0 0" dur="8s" repeatCount="indefinite"/></g>'
      )
    }
    function festival() {
      lantern()
      flower()
      const vermilion = grad('ver', '37102d 99223a f84535 bb2333 640f30 350f2c', 'h')
      const roof = grad('roof', '9f4269 4e2054 271835 0e1023')
      let s = bed('060d36 272675 6550a1 ee8fad 4f2a5b 19152e') + sky() + ray(1010, 268, 643, 305, 'pink', 0.43)
      function blast(x, y, r, glow, color, offset) {
        let d = '',
          outside = '',
          specks = ''
        for (let i = 0; i < 74; i++) {
          const a = (TAU * i) / 74,
            length = (i % 2 ? 0.7 : 1) + rnd(0.14)
          const pt = (t) => at(t * 100 * cos(a), t * 100 * sin(a) + t * t * 15)
          d += 'M' + pt(0.12 + rnd(0.27)) + 'Q' + pt(length * 0.7) + ' ' + pt(length)
          outside += 'M' + pt(length) + 'L' + pt(length + 0.047)
          specks += 'M' + pt(length + rnd(0.19)) + 'h.5'
        }
        return T(
          x,
          y,
          r / 100,
          ray(0, 10, 181, 177, glow, 0.59) +
            ray(0, 0, 40, 40, glow) +
            L(d, color, 1.6, 0.64) +
            L(d, 'fff4cf', 0.56, 0.85) +
            L(outside, 'fffad7', 1.5) +
            L(specks, color, 1.8) +
            U('star', 0, 0, 1.8) +
            times(9, (i) => U('star', cos(i * 0.7) * 95, sin(i * 0.7) * 95 + 12, 0.32)) +
            '<animate attributeName="opacity" values=".9;1;.65;1;.9" begin="-' +
            offset +
            's" dur="5s" repeatCount="indefinite"/>',
        )
      }
      s +=
        blast(320, 200, 154, 'cool', '77f6ff', 1) +
        blast(625, 273, 81, 'pink', 'ff91a7', 3) +
        blast(1020, 165, 145, 'honey', 'ffc457', 4) +
        blast(1280, 230, 95, 'pink', 'ff8fc8', 2) +
        blast(802, 220, 65, 'cool', '86e7ff', 0)
      s +=
        mountains(520, 72, ['514483', '2a2859', '131730']) +
        B(0, 528, 1600, 372, grad('stone', '9d6874 54385a 312443 100f27'))
      for (let i = -8; i <= 8; i++) s += L('M966 528L' + at(966 + i * 174, 902), '281b3f', 2, 0.67)
      for (let i = 0; i < 19; i++) {
        let y = 533 + i * i * 1.06
        s += B(0, y, 1600, 4, '180f2c', 0.7) + B(0, y - 1, 1600, 1, 'eda27e', 0.35)
      }
      let gate = twin(
        0,
        B(187, 5, 42, 352, vermilion) +
          B(184, 277, 48, 97, '1e1229') +
          B(182, 276, 52, 6, gold) +
          B(182, 306, 52, 3, '9f4537') +
          B(181, 56, 54, 13, '310f23') +
          B(182, 94, 50, 5, 'f38544'),
      )
      gate +=
        B(-264, 64, 528, 23, '872139') +
        B(-264, 64, 528, 6, 'f45931') +
        B(-269, 75, 538, 6, '3f1934') +
        P('M-320-50 Q0 2 320-50L293-13Q0 38-293-13Z', roof) +
        L('M-319-50Q0 2 319-50', 'fa9866', 3) +
        P('M-291-12Q0 42 291-12L279 11Q0 63-279 11Z', 'a41b2e') +
        L('M-282 9Q0 61 282 9', 'f95630', 6)
      gate +=
        B(-15, 23, 30, 45, vermilion) +
        B(-28, 23, 56, 78, gold) +
        B(-23, 27, 46, 70, '1e152c') +
        U('star', 0, 63, 2) +
        L('M-192 81Q0 181 192 81', 'cea163', 8)
      gate += times(9, (i) =>
        T(
          (i - 4) * 42,
          130 - (i - 4) ** 2 * 2.32,
          0.85,
          P('M-4 0V12L-10 7V27L-16 22V44H-6V35L1 40V20L6 27V0Z', 'ffecd1'),
        ),
      )
      gate += twin(0, B(143, 81, 3, 52, '28122c') + U('lantern', 145, 172, 0.8))
      def('gate', gate)
      s += U('gate', 966, 402, 0.35, 0.83) + U('gate', 966, 373, 0.46, 0.9) + U('gate', 966, 297, 0.78)
      for (let i = 0; i < 20; i++) s += U('spark', 790 + rn(340), 450 + rn(110), 0.3 + rnd(0.7))
      for (let j = 0; j < 2; j++) {
        const side = G(
          'translate(966 0) scale(' + (j ? 1 : -1) + ' 1)',
          times(6, (i) => {
            const t = 0.28 + i * i * 0.061
            return T(
              120 + t * 300,
              524 + t * 84,
              t,
              B(0, -199, 191, 205, '2e1232') +
                B(10, -163, 155, 102, 'ff9e4a') +
                B(2, -79, 176, 83, '6e1b36') +
                B(10, -74, 174, 7, 'fa5732') +
                times(9, (n) => B(12 + n * 17, -169, 4, 110, '7d2530')) +
                P('M-45-154L25-237L254-218L292-148Z', roof) +
                L('M-44-156L213-150', 'fb532b', 7) +
                B(-13, -153, 11, 172, '2d0e2e') +
                U('lantern', 8, -109, 0.8) +
                U('lantern', 81, -108, 0.8) +
                U('lantern', 154, -107, 0.8) +
                ray(15, -4, 110, 92, 'honey', 0.26),
            )
          }),
        )
        s += side
      }
      s += L('M-80 54Q405 340 816 92M1262 70Q1420 184 1650 80', '16112c', 5)
      for (let i = 0; i < 11; i++) {
        let t = 0.065 + i * 0.083
        s += U(
          'lantern',
          -80 + 970 * t - 74 * t * t,
          54 + 572 * t - 534 * t * t + 39,
          (1.29 - t * 0.64).toFixed(2),
          1,
          rn(8) - 4,
        )
      }
      for (let i = 0; i < 4; i++)
        s += U('lantern', 1316 + 86 * i, 139 + (i === 1 || i === 2 ? 28 : 0), 0.73 + i * 0.12)
      s +=
        L('M100 0V280M1542 0V293', '291631', 5) +
        U('lantern', 87, 368, 2.25, 1, 7) +
        U('lantern', 1552, 333, 2.17, 1, -7)
      s += times(68, () => U('spark', rnd(1600), 215 + rn(610), (0.24 + rnd(0.73)).toFixed(1))) + petals(27)
      return s
    }
    function tower() {
      let s = bed('0b0523 191959 344bb3 af84ce d894a8 20182e')
      s += T(840, 209, '1 .28', ray(0, 0, 1050, 776, 'mist', 0.51), 1, -19)
      let d = ''
      for (let i = 0; i < 780; i++) {
        let x = rn(1600)
        d += 'M' + at(x, 478 - x * 0.34 + (rnd() - rnd()) * 117) + 'h.1'
      }
      s += L(d, 'fce4ff', 1.72, 0.67) + sky(361, 590) + moon(1219, 162, 73)
      s += P('M515 239L925 84L857 111Z', 'e8f4ff', 0.7) + U('star', 515, 239, 1.15)
      let constellation = [
        [775, 241],
        [813, 201],
        [924, 192],
        [942, 106],
        [1036, 166],
        [1120, 125],
        [1067, 51],
      ]
      s +=
        L('M' + constellation.map(([x, y]) => at(x, y)).join('L'), 'c2e7ff', 1, 0.68) +
        constellation.map(([x, y]) => U('star', x, y, 0.92) + O(x, y, 7, 'c2e7ff', 1, 0.55)).join('')
      s += mountains(530, 80, ['5d528c', '312962', '241934'])
      for (let k = 0; k < 62; k++) {
        const x = k * 26,
          y = 409 + rn(76),
          w = 25 + rn(27),
          h = 19 + rn(76)
        s +=
          B(x, y, w, 200, '151634') +
          P('M' + at(x - 4, y) + 'l' + at(w / 2 + 4, -h) + 'l' + at(w / 2 + 4, h) + 'Z', '16163c')
        for (let i = 0; i < 3; i++)
          s +=
            U('light', x + 6 + i * 7, y + 14 + rn(4) * 12, (0.22 + rnd(0.24)).toFixed(2), 0.73) +
            B(x + 6 + i * 7, y + 12 + rn(3) * 8, 3, 6, 'ffdb91', 0.84)
      }
      s += B(0, 576, 1600, 324, grad('stairs', '693f6c 2a2246 171127'))
      s += B(0, 567, 1600, 20, '150e23') + B(0, 574, 1600, 3, gold)
      def(
        'post',
        B(-10, 0, 20, 112, dark) +
          B(-19, 0, 38, 8, '221736') +
          B(-18, 100, 36, 12, '27162a') +
          E(0, 16, 15, 8, gold),
      )
      s +=
        times(32, (i) => U('post', i * 55, 459, 1.05)) + B(0, 455, 1600, 8, '170f25') + B(0, 452, 1600, 4, 'b67465')
      // Brass iris roof and its degree scale
      const arch = 'M-125 539C164 -193 1514 -193 1742 539'
      s +=
        L(arch, '130e27', 155) +
        L(arch, '423453', 121) +
        L(arch, gold, 113) +
        L(arch, '1c1535', 109) +
        L(arch, '483557', 76) +
        L(arch, gold, 69) +
        L(arch, '281b39', 65)
      s += G('translate(0 38)', L(arch, 'fdcf89', 4, 0.72))
      s +=
        '<path d="' +
        arch +
        '" stroke="#fdd088" fill="none" stroke-width="23" stroke-dasharray="2 24" opacity=".63"/>'
      s += twin(
        807,
        B(591, -20, 59, 679, dark) +
          B(572, 22, 18, 629, metal) +
          B(555, 164, 109, 28, gold) +
          B(575, 590, 88, 20, gold) +
          B(561, 612, 112, 34, '160e24') +
          B(555, 644, 124, 14, gold),
      )
      s +=
        G(
          'translate(968 676) scale(1 .3)',
          O(0, 0, 412, 'e8a165', 2, 0.35) +
            O(0, 0, 429, 'e8a165', 3, 0.53) +
            times(24, (i) => G('rotate(' + 15 * i + ')', P('M-12-396L0-270L12-396Z', 'efb366', 0.36))),
        ) + E(969, 703, 384, 37, '0e0d22', 0.47)
      // Tripod, worm-gear and long refractor
      s += T(
        966,
        483,
        1,
        twin(
          0,
          P('M17 0L49 4L167 218H148Z', '341935') +
            P('M28 8L36 14L157 213Z', 'cd8668') +
            P('M117 142L133 137L142 157L131 161Z', 'efb975') +
            L('M0 178L113 142', 'b07b58', 8),
        ) +
          B(-9, 0, 18, 241, metal) +
          B(-52, -25, 104, 38, dark) +
          B(-56, -13, 112, 9, gold) +
          B(-32, -95, 64, 72, metal),
      )
      let brass = grad('tube', '523349 efba77 ffeebe da9853 8c4a31 391c3a 572f47 ba7641')
      const tube = grad('tube2', '0a1531 3c4868 697a8f 242a48 100f24 100c1f 393957')
      s += T(
        951,
        388,
        1,
        B(-237, -10, 107, 20, brass) +
          B(-245, -17, 32, 34, tube) +
          B(-250, -19, 8, 38, brass) +
          B(-174, -21, 87, 42, tube) +
          B(-174, -25, 10, 50, brass) +
          B(-124, -39, 275, 78, tube) +
          B(114, -49, 180, 98, brass) +
          B(-127, -43, 18, 86, brass) +
          B(-101, -43, 5, 86, brass) +
          B(74, -44, 26, 88, brass) +
          B(107, -50, 8, 100, brass) +
          B(127, -50, 5, 100, tube) +
          B(247, -55, 54, 110, tube) +
          B(287, -57, 15, 114, brass) +
          E(303, 0, 10, 56, 'ffe1a0') +
          E(305, 0, 8, 52, '252044') +
          ray(303, -34, 55, 65, 'cool', 0.6) +
          U('star', 301, -40, 1.1) +
          B(28, -71, 19, 38, brass) +
          B(-12, -83, 127, 22, tube) +
          B(96, -87, 23, 30, brass) +
          B(-17, -86, 10, 28, brass) +
          B(-14, -48, 36, 96, brass),
        1,
        -27,
      )
      s += T(
        961,
        401,
        1,
        E(0, 0, 55, 55, '241c33') +
          O(0, 0, 51, 'fbb16f', 5) +
          O(0, 0, 35, 'c48b71', 2) +
          times(18, (i) => E(sin((i * TAU) / 18) * 43, cos((i * TAU) / 18) * 43, 2, 2, 'f5c17c')) +
          E(0, 0, 27, 27, gold) +
          U('star', 0, 0, 1.6),
      )
      s +=
        P('M1106 859L1202 629H1600V900H1154Z', '251329') +
        P('M1122 828L1215 633H1600V822Z', 'bb775c') +
        P('M1168 793L1248 646L1522 668L1497 802Z', 'f8d5a1')
      s += G(
        'translate(1343 720) skewX(-16) scale(1 .54)',
        O(0, 0, 103, '8f475a', 2) +
          O(0, 0, 83, '8f475a', 2) +
          times(10, (i) => G('rotate(' + 36 * i + ')', P('M-2 0L0-95L6 0', '945054'))),
      )
      s += T(
        1465,
        644,
        1,
        E(0, 66, 46, 10, gold) +
          B(-33, 5, 66, 59, metal) +
          E(0, 9, 42, 6, gold) +
          B(-24, -125, 48, 136, 'edc596') +
          E(0, -125, 24, 7, 'ffefb5') +
          ray(0, -142, 107, 115) +
          P('M0-121Q-23-124 4-177Q1-156 9-146Q17-126 0-121', 'ffffd8'),
      )
      return s + times(50, () => U('spark', rn(1600), rn(780), (0.2 + rnd(0.59)).toFixed(2)))
    }
    function sea() {
      let s = bed('39dcec 0c9fd1 056188 173e75 150d3c 04132e') + ray(914, -25, 806, 542, 'cool')
      s += times(31, (i) => {
        const x = rn(1520) + 10
        return P(
          'M' + at(x, -12) + 'l' + at(9 + rn(77), 0) + 'L' + at(x - 350 + rn(156), 780) + 'Z',
          'd4ffef',
          0.045 + rnd(0.12),
        )
      })
      for (let j = 0; j < 3; j++) {
        let d = ''
        for (let i = 0; i < 117; i++) d += 'M' + at(rn(1600), rn(136)) + 'l' + at(rn(101) + 1, -rn(9))
        s += L(d, 'c3fffa', j + 1, 0.21)
      }
      def(
        'fish',
        P('M-19-10L-8-3Q6-14 21-1Q8 9-8 1L-19 9L-16-1Z', '0c3770') +
          P('M-9-3Q6-14 20-2Q1-7-9-3', 'a1fcff') +
          E(12, -2, 1, 1, 'dcffff'),
      )
      s +=
        '<g>' +
        times(72, (i) =>
          U(
            'fish',
            656 + i * 10,
            255 - 67 * sin(0.083 * i) + rn(105),
            (0.31 + rnd(0.73)).toFixed(1),
            0.72,
            round(-20 * cos(0.083 * i)),
          ),
        ) +
        '<animateTransform attributeName="transform" type="translate" values="-50 0;42 24;-50 0" dur="29s" repeatCount="indefinite"/></g>'
      const whale =
        P(
          'M-229-6Q-201-26-166-7C-87 9-66-58 58-63Q188-71 202-3Q198 24 84 37Q45 111-30 126L22 39Q-37 49-162 0L-219 43Q-222 12-184-2Z',
          '073665',
        ) +
        P('M-128 10Q0 43 56 18Q134 23 200-2Q147 48 37 34L-75 26Z', '5aa2bf') +
        L('M-135-6Q40-93 155-45', '80eaff', 3, 0.48) +
        E(114, -14, 5, 4, 'baffff')
      s += T(973, 158, 0.71, whale, 0.72, -12)
      // Glass and blue-gold structure; the elliptical ribs converge underwater.
      for (let i = -3; i <= 3; i++) {
        const path = 'M800 -76Q' + at(815 + 256 * i, 65) + ' ' + at(820 + i * 429, 510)
        s += L(path, '10284d', 17) + L(path, '5791a1', 8) + L(path, '193456', 6)
      }
      s += L('M-80 265Q800 504 1680 265', '122443', 15) + L('M-80 259Q800 498 1680 259', 'b6ddd1', 3)
      const shell = grad('aqua', '0b1c49 345b7d 1f8d9e 13304e 131c3e', 'h')
      def(
        'col',
        B(-27, 0, 54, 338, shell) +
          B(-45, -29, 90, 16, gold) +
          B(-38, -11, 76, 25, shell) +
          B(-30, 14, 60, 9, gold) +
          B(-47, 316, 94, 31, shell) +
          B(-39, 310, 78, 10, gold) +
          O(0, 65, 20, 'daebcd', 2) +
          ray(0, 63, 90, 120, 'cool') +
          U('star', 0, 64, 1.56),
      )
      s += twin(
        880,
        times(5, (i) => {
          const x = 212 + i * 180
          const d = 'M0 210 Q-7 28 90-17Q195 42 180 210'
          return T(
            x,
            388 - i * 24,
            1,
            L(d, '071933', 39) + L(d, '65bdb7', 14) + L(d, '19233d', 7) + U('col', 0, 29),
          )
        }),
      )
      s +=
        L('M535 608C688 222 1080 222 1227 608', '132043', 49) +
        L('M535 608C688 222 1080 222 1227 608', 'b9976c', 21) +
        L('M535 608C688 222 1080 222 1227 608', '0d4a6d', 16)
      s += ray(884, 496, 381, 236, 'cool', 0.54) + B(0, 587, 1600, 313, grad('pool', '4995c6 264f8b 122447 130e2f'))
      s += ripples(581, 276, 891, ['71ffff', '5488cd', '68d8ee'])
      s += E(873, 596, 316, 43, '17132e') + E(873, 585, 328, 43, 'c39d6e') + E(873, 580, 328, 41, '243b60')
      // Ebony grand piano
      s += T(
        928,
        562,
        0.87,
        P('M-119-124L95-207L-17-115H-120Z', '181536') +
          L('M-119-124L95-207', 'c8bba2', 3) +
          L('M18-91V-158', '1e2743', 6) +
          P('M-120-116H66L85-94H171V-62H54L-109-69Z', '100e22') +
          B(78, -132, 13, 61, '171430') +
          B(90, -100, 61, 4, 'fcf3cc') +
          B(44, -79, 14, 86, '111023') +
          B(145, -79, 12, 86, '111023') +
          B(-101, -82, 11, 81, '111023') +
          B(180, -41, 68, 12, '110f28') +
          B(192, -35, 9, 41, '141223') +
          B(234, -35, 9, 41, '141223') +
          L('M-115-76H166', 'fbe99d', 1.5),
      )
      def(
        'seat',
        P('M-49 97V-27Q-49-58 0-61Q49-58 49-27V97Z', '10122c') +
          P('M-43 35V-27Q-43-54 0-56Q43-54 43-27V35Z', '3a416d') +
          P('M-39 36V-27Q-39-50 0-52Q39-50 39-27V36Z', '231c49') +
          U('star', 0, -26, 0.5, 0.72),
      )
      s += times(3, (j) =>
        times(20, (i) => {
          const n = i - 9.5
          return U(
            'seat',
            870 + n * (103 + j * 15) + Math.sign(n) * (67 + j * 22),
            719 + 94 * j - 7.6 * Math.abs(n),
            1.1 + j * 0.18,
          )
        }),
      )
      const bell = grad('jelly', 'fcfff3/.9 74edfe/.6 a081fb/.48 f1a8ff/.68')
      def(
        'jellyfish',
        ray(0, 0, 88, 74, 'cool', 0.61) +
          times(5, (i) => L('M' + at(-21 + i * 11, 0) + 'q17 19 1 47t-1 ' + (25 + rn(42)), 'bffaff', 1.4, 0.66)) +
          P('M-45 0C-45-70 45-70 45 0Q35 13 24 1Q12 18 0 0Q-13 16-24 1Q-36 11-45 0Z', bell) +
          E(-14, -32, 10, 5, 'e3fffc', 0.76),
      )
      s +=
        U('jellyfish', 482, 202, 1.2, 0.8, 19) +
        U('jellyfish', 1397, 210, 1.25, 0.92, 24) +
        U('jellyfish', 1291, 291, 0.69, 0.86, 31)
      return (
        s +
        '<g>' +
        times(66, () => O(rn(1600), rn(712), 2 + rn(7), 'a3fdfb', 0.85, 0.51)) +
        '<animateTransform attributeName="transform" type="translate" values="0 10;10 -17;0 10" dur="11s" repeatCount="indefinite"/></g>' +
        times(35, () => U('star', rn(1600), 280 + rn(367), (0.26 + rnd(0.41)).toFixed(1)))
      )
    }
    function ball() {
      flower()

      const curtain = grad('cloth', '571332 8a1933 bb1a37 9c1537 701136 340d2c')
      const marble = grad('marb', '431647 915887 f6baac d27b88 915385 46264f', 'h')
      let s = bed('120e33 380e35 55203c 8e4254 151228')
      const dusk = grad('dusk', '240d48 302058 61579b a65c8d f0a4b6')
      let glass = P('M-117 573V108Q-98 19 0-28Q99 24 117 108V573Z', dusk)
      glass += L('M-117 573V108Q-98 19 0-28Q99 24 117 108V573', 'cd935f', 10)
      glass += L('M-104 577V112Q-98 34 0-16Q99 44 104 112V577', 'f9d490', 3)
      glass += times(32, () => U('star', rn(190) - 95, 76 + rn(423), (0.1 + rnd(0.46)).toFixed(1), 0.8))
      glass +=
        times(7, (i) => B(-107 + i * 35, 126, 6, 451, '382247')) +
        times(7, (i) => L('M-104 ' + (130 + i * 68) + 'h209', '322247', 4))
      glass += O(0, 103, 72, 'f9ce88', 3) + O(0, 103, 62, 'f9ce88', 2)
      glass +=
        times(6, (j) => T(0, 103, 1, L('M0 0Q-23-17 0-57Q23-17 0 0', 'ffd28e', 2.4), 1, j * 60)) +
        U('star', 0, 103, 1.2) +
        ray(0, 331, 120, 258, 'pink', 0.29)
      def('glass', glass)
      def(
        'col',
        B(-31, 26, 62, 520, marble) +
          B(-24, 25, 4, 530, 'ffc78d') +
          B(24, 25, 4, 530, 'ffc78d') +
          times(4, (i) => B(-15 + i * 9, 18, 2, 525, '975366')) +
          times(2, (i) =>
            G(
              'translate(0 ' + i * 551 + ') scale(1 ' + (i ? -1 : 1) + ')',
              B(-50, 0, 100, 20, gold) +
                B(-42, 20, 84, 24, metal) +
                B(-36, 44, 72, 11, gold) +
                B(-49, -17, 98, 17, dark) +
                twin(0, L('M33 4c32 8 6 33-1 17q-3-11 9-8', 'ffe897', 3)) +
                T(0, 30, 0.48, P('M0 0Q-42-40 0-71Q42-40 0 0', '9f494d') + U('star', 0, -27, 1.8)),
            ),
          ),
      )
      for (let i = -3; i < 3; i++) {
        const x = 835 + 312 * i
        s += U('glass', x, 82, 1) + U('col', x + 156, 98)
      }
      s += B(0, 628, 1600, 272, grad('floor', 'e89887 985065 5b294d 321735'))
      for (let i = -3; i < 4; i++) {
        const x = 835 + i * 312
        s += T(x, 641, '1 -0.49', U('glass', 0, -574, 1), 0.22)
      }
      for (let i = 0; i < 7; i++) {
        let y = 628 + i * 2 + i * i * 1.54
        s += B(0, y, 1600, 7 + i * 2, '2b1234') + B(0, y, 1600, 3, 'e89978')
      }
      s +=
        P('M748 629H936L1326 900H328Z', '921837') +
        L('M345 900L760 630H925L1300 900', 'edaa69', 5) +
        G(
          'translate(823 834) scale(1 .22)',
          O(0, 0, 277, 'ffb65d', 7, 0.75) +
            O(0, 0, 251, 'ffdb8b', 2) +
            times(16, (i) => G('rotate(' + i * 22.5 + ')', L('M0 69Q66 117 0 249Q-66 117 0 69', 'ffbe72', 3))),
        )
      // Crystal pendants and flame cups
      def(
        'gem',
        P('M0-10L6 0L0 17L-5 2Z', 'ffeac3') + P('M0-10L0 17L-5 2Z', 'bc6476') + P('M0 0L6 0L0 17Z', 'ffba71'),
      )
      def(
        'candle',
        B(-3, -27, 6, 31, 'fff4ca') +
          B(-12, 0, 24, 5, gold) +
          P('M0-28Q-10-36 0-56Q12-40 0-28', 'fffad1') +
          ray(0, -34, 61, 65, 'hot', 0.95) +
          U('star', 1, -41, 0.71),
      )
      const side =
        L('M0 28Q53 8 58-67T135-123Q178-107 169-71Q156-26 129-54Q119-73 144-72', 'ffc67c', 5) +
        L(
          'M0 35Q107 72 140-18Q175-104 213-29Q240 39 155 56Q120 68 107 36Q103 11 136 20Q151 24 145 40',
          'cb7549',
          5,
        ) +
        L('M0-204Q25-40 161-53M0-198Q13-7 79 0Q161 16 195-26M0 110Q71 67 111 1Q221 143 241-23', 'ffc373', 2.3) +
        B(138, -135, 5, 63, metal) +
        U('candle', 141, -121, 1.13) +
        U('candle', 56, -46) +
        U('candle', 192, -46, 1.35) +
        times(18, (j) => U('gem', 12 * j, -9 + sin(j * 0.168) * 78, j % 2 ? 0.57 : 0.82)) +
        times(6, (j) => {
          let x = j * 33 + 14,
            y = 94 - rn(83)
          return L('M' + at(x, 6) + 'V' + y, 'ffb779', 1.6) + U('gem', x, y, 1.27)
        })
      def(
        'chand',
        L('M0-10V-620', 'bb7255', 7) +
          ray(0, -16, 330, 310, 'honey', 0.45) +
          twin(0, side) +
          B(-11, -246, 22, 317, metal) +
          times(7, (i) => E(0, -220 + i * 43, [21, 17, 32, 21, 34, 50, 73][i], 11, gold)) +
          P('M-57 45Q-32 96 0 114Q42 92 57 45Z', metal) +
          U('gem', 0, 129, 2.15) +
          ray(0, 117, 96, 112, 'honey') +
          U('star', 0, 117, 1.3),
      )
      s += U('chand', 303, 214, 0.6) + U('chand', 1463, 214, 0.65) + U('chand', 877, 242, 1.06)
      def(
        'sconce',
        G('scale(1 .45)', E(0, 0, 21, 75, metal)) +
          times(3, (i) => U('candle', (i - 1) * 18, Math.abs(i - 1) * 20 - 37, 1.13)),
      )
      s += times(5, (i) => U('sconce', 55 + 312 * i, 366, 0.89))
      const drape =
        P('M-70-7H283Q220 353 125 511L248 928H-70Z', curtain) +
        times(6, (i) =>
          L(
            'M' +
              at(i * 59, -50) +
              'Q' +
              at(i * 42, 270) +
              ' ' +
              at(80 + 9 * i, 462) +
              ' Q' +
              at(i * 19 + 127, 633) +
              ' ' +
              at(i * 56 - 10, 891),
            i % 2 ? 'e23e50' : '4c0b28',
            i % 2 ? 8 : 24,
            0.63,
          ),
        ) +
        P('M-32-5H582Q183 418-32 418Z', curtain) +
        times(6, (i) =>
          L(
            'M-10 ' + (394 - i * 59) + 'Q195 ' + (385 - i * 59) + ' ' + (540 - i * 33) + ' -11',
            i % 2 ? 'b11535' : '57122b',
            31,
            0.85,
          ),
        ) +
        L('M-10 412Q165 431 577-14M-10 422Q165 441 587-14', 'ffbf6b', 4) +
        B(0, 460, 151, 15, gold) +
        L('M143 471Q218 527 198 660', 'f0a45c', 9) +
        times(14, (i) => T(111 + rn(59), 450 + rn(47), (0.5 + rnd(0.71)).toFixed(2), U('rose', 0, 0), 1, rn(336)))
      s += twin(800, G('translate(-800 0)', drape))
      s += times(92, () => U('spark', rn(1580), rn(790), (0.25 + rnd(0.81)).toFixed(2))) + petals(42)
      return s
    }
    function spa() {
      lantern()
      flower()
      const lake = grad('lake', '3d82ad 313b80 191743')
      const woodpanel = grad('timber', '2a1029 6f2932 381530 2a1029')
      let s = bed('061033 493179 995577 ec9b7c 713a60 261832') + sky() + moon(1042, 213, 101)
      s += mountains(504, 110, ['80507a', '563c71', '272448', '141935'])
      s += B(0, 491, 1600, 409, lake) + ripples(491, 306, 1051, ['ffc2ab', 'a178b9', '997ac4'])
      // Lamps of the inns on the far shore
      s += times(31, (i) => {
        const x = rn(1620)
        return U('spark', x, 488 - rn(10), (0.36 + rnd(0.54)).toFixed(2)) + ray(x, 516, 9, 28, 'honey', 0.4)
      })
      // Open wooden screens
      const screen = grad('screen', '6b3058 f19a81 facb9c')
      let panel =
        B(-241, 0, 255, 685, woodpanel) + B(-216, 0, 207, 645, screen) + ray(-100, 507, 204, 327, 'honey', 0.63)
      panel +=
        times(6, (i) => B(-40 - i * 31, 0, 5, 653, '51203b')) +
        times(15, (i) => B(-223, i * 44 + 18, 229, 6, '501932'))
      panel += B(6, 0, 15, 686, '8e3c42') + B(12, 0, 11, 678, '391327')
      s += twin(800, G('translate(-554 0)', panel) + B(407, 0, 28, 668, woodpanel) + B(553, 0, 17, 679, woodpanel))
      s +=
        B(0, 0, 1600, 52, '180e22') +
        B(0, 40, 1600, 27, woodpanel) +
        B(0, 66, 1600, 4, 'c27053') +
        B(0, 84, 1600, 6, '351021')
      // Paper shades floating under the eaves
      for (let x of [331, 1269]) s += B(x - 1, 0, 3, 254, '251124') + U('lantern', x, 283, 0.83)
      // Late-blooming wisteria, anchored to the cedar transom
      def(
        'raceme',
        L('M0-8q5 91-9 159', '513353', 2) +
          times(69, (i) => {
            const y = rn(163),
              x = (rnd() - 0.5) * (47 - y * 0.24) - y * 0.04
            return T(
              x,
              y,
              (0.98 - y * 0.003).toFixed(2),
              P(
                'M0 0Q19-11 11 13L1 19Q-4 8 0 0',
                ['622975', '78377e', '9e5caa', 'be80c6', 'df9dd7', 'ffbdd7'][rn(6)],
              ),
              0.94,
              rn(56) - 28,
            )
          }),
      )
      s += times(28, (i) => {
        const x = i < 20 ? 218 + i * 31 : 1163 + (i - 20) * 32
        return U('raceme', x, 52 + rn(72), (0.36 + rnd(0.86)).toFixed(2), 0.95, rn(12) - 6)
      })
      s += times(90, (i) => {
        const x = i < 60 ? rn(792) : 1214 + rn(423)
        return T(
          x,
          51 + rn(74),
          1,
          P('M0 0Q14-53 73-53Q63-7 0 0', ['2a163c', '23172e', '451f41', '50254a'][rn(4)]),
          0.87,
          rn(128),
        )
      })
      s +=
        B(0, 559, 1600, 52, woodpanel) +
        B(0, 559, 1600, 5, 'd97157') +
        B(0, 592, 1600, 6, 'f67954') +
        B(0, 607, 1600, 314, grad('onsen', 'b8899d 518399 215578 432757 1a2347'))
      s += ray(1023, 667, 221, 73, 'honey', 0.55) + ripples(607, 274, 1027, ['ffe2e4', 'b5c4e2', '48d9e3'])
      const rocks = grad('rocks', 'bd7a87 653a68 25213e 15182e')
      def(
        'rock',
        P('M-69 0L-61-39L-39-62L26-55L65-27L71 3Z', rocks) + P('M-58-34L-39-62L26-55L2-42Z', 'ffd2b8', 0.41),
      )
      s += times(17, (i) => U('rock', i * 101, 620 + rn(17), (0.59 + rnd(0.58)).toFixed(2)))
      const candle =
        U('rock', 0, 32, 1.31) +
        B(-17, -55, 37, 27, gold) +
        B(-15, -42, 32, 43, 'ffe3b1') +
        E(0, -45, 18, 5, 'ffefd2') +
        ray(0, -49, 121, 122, 'hot', 0.91) +
        P('M0-40Q-15-45 3-86Q16-48 0-40', 'fffddb')
      def('votive', candle)
      for (let x of [191, 298, 638, 1190, 1251, 1354, 1475]) {
        s += U('votive', x, 596, (0.44 + rnd(0.81)).toFixed(2)) + ray(x, 661, 21, 72, 'honey', 0.42)
      }
      s += times(43, () => T(rn(1600), 652 + rn(253), '1 .39', U('petal', 0, 0, 1.18, 1, rn(352))))
      s += twin(
        800,
        times(6, (i) => U('rock', 813 - 79 * i, 761 + i * 32, 1.9)),
      )
      // A wooden wash tray and rolled towel
      s += T(
        1254,
        786,
        1,
        E(4, 13, 117, 29, '120f2b', 0.61) +
          B(-104, -10, 208, 24, woodpanel) +
          E(0, 8, 104, 16, '4a1e3a') +
          E(0, -11, 104, 17, 'a6524c') +
          E(0, -12, 97, 14, '7b2f38') +
          B(-77, -45, 101, 31, 'dfbac7') +
          E(22, -29, 18, 17, 'fce3d5') +
          O(22, -30, 11, 'daa8b4', 2) +
          B(-82, -21, 91, 10, 'fff1e4') +
          U('votive', 56, -20, 0.52),
      )
      const steam = grad('steam', 'f5e5fc/.62 d4d0ef/.29 adc8ed/0', 'r')
      s +=
        '<g>' +
        times(13, (i) => E(i * 134, 601 + rn(135), 171 + rn(80), 32 + rn(62), steam, 0.47)) +
        '<animateTransform attributeName="transform" type="translate" values="0 0;-32 -13;0 0" dur="9s" repeatCount="indefinite"/></g>'
      return s + petals(27) + times(29, () => U('spark', rn(1600), rn(740), 0.61))
    }
    const body = { festival, sea, tower, ball, spa }[key]()
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="display:block;pointer-events:none"><defs>' +
      defs +
      '</defs>' +
      body +
      B(0, 0, 1600, 900, '@shadow') +
      '</svg>'
    )
  }
  window.scenery = (key) => {
    if (!['festival', 'sea', 'tower', 'ball', 'spa'].includes(key)) return ''
    if (!cache.has(key)) cache.set(key, make(key))
    const svg = cache.get(key).replaceAll('S_ID_', 'scn-' + ++serial + '-')
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      return svg.replace(/<animate(?:Transform)?\s[^>]*\/>/g, '')
    return svg
  }
})()
