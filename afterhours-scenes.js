// Three districts of Star Harbor, from the last tram to low tide and dawn.
// Presets share geometry but the view from each room changes with the hour.
;(() => {
  'use strict'
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const round = Math.round
  let serial = 0
  function paint(id, chapter, end) {
    const uid = 'ah' + ++serial + '-'
    const dawn = id === 2 && chapter === 3
    const late = chapter >= 2
    const early = chapter === 0
    let seed = 107 + id,
      defs = ''
    const rnd = (n) => Math.floor(((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296) * n)
    const ref = (k) => 'url(#' + uid + k + ')'
    const group = (content, x = 0, y = 0, s = 1, a = 1, angle = 0) =>
      `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})" opacity="${a}">${content}</g>`
    const oval = (x, y, w, h, c, a = 1) =>
      `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" opacity="${a}"/>`
    const box = (x, y, w, h, c, a = 1, r = 0) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${a}"/>`
    const path = (d, c, a = 1) => `<path d="${d}" fill="${c}" opacity="${a}"/>`
    const pen = (d, c, w = 1, a = 1) =>
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`
    const ring = (x, y, r, c, w = 1, dash = '') =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"${dash ? ' stroke-dasharray="' + dash + '"' : ''}/>`
    function gradient(k, stops, type = 'v') {
      const tag = type === 'r' ? 'radialGradient' : 'linearGradient'
      const direction = type === 'v' ? ' x1="0%" y1="0%" x2="0%" y2="100%"' : ''
      const colors = stops.split(' ')
      defs +=
        `<${tag} id="${uid + k}"${direction}>` +
        colors
          .map((value, i) => {
            const [color, o = 1] = value.split('/')
            return `<stop offset="${round((100 * i) / (colors.length - 1))}%" stop-color="#${color}" stop-opacity="${o}"/>`
          })
          .join('') +
        `</${tag}>`
      return ref(k)
    }
    const sun = gradient('sun', 'fffef0 ffc978/.68 ff8452/.2 ffae52/0', 'r')
    const light = gradient(
      'light',
      dawn ? 'fff3cd ffd5b7/.62 ff91ad/0' : id === 2 ? 'edfdff 80eaf5/.38 48faff/0' : 'fff4e9 f5c2ff/.38 cd82ff/0',
      'r'
    )
    const brass = gradient('brass', '49213a d89258 ffe5a1 c78b5e 603042', 'h')
    const timber = gradient('timber', '401b33 5e313c 270f25 130c25 371727')
    const dark = '#160f26',
      cream = '#fff1ce',
      edge = '#ffce7f'
    const bright = id === 2 ? '#b5fcff' : id === 3 ? '#ffadb5' : '#eedaff'
    const glint = (x, y, s = 1) =>
      group(oval(0, 0, 22, 22, light, 0.67) + path('M-1 -10Q0-1-7 0Q0 1 0 10Q1 1 7 0Q1-1-1-10', cream), x, y, s)
    const lit = (x, y, r) => oval(x, y, r, r, sun, 0.83) + oval(x, y, 2, 2, cream)
    function harbor() {
      const skies = [
        '',
        early ? '1d1944 5f4788 ee8689 ffbd87' : '0d0c2a 272867 694a93 e9a6b1',
        dawn ? '303165 6590ae f09898 ffd99a' : '06142e 12386a 228ab3 99ece1',
        '220e36 51235b 9b476d ffa078',
      ]
      const x = id === 2 ? 1227 : id === 3 ? 1294 : 1060,
        y = dawn ? 379 : id === 3 ? 217 : 205
      let base = box(0, 0, 1600, 580, gradient('sky', skies[id]))
      base +=
        '<g class="ah-twinkle">' +
        repeat(dawn ? 45 : 197, (i) => {
          const sx = rnd(1600),
            sy = rnd(460)
          return i % 13 === 0
            ? glint(sx, sy, 0.68)
            : oval(sx, sy, i % 3 ? 0.8 : 1.5, i % 3 ? 0.8 : 1.5, bright, 0.35 + rnd(60) / 100)
        }) +
        '</g>'
      base += oval(x, y, 332, 332, light, 0.72) + oval(x, y, 61, 61, dawn ? '#fff6c9' : '#fff4de')
      if (!dawn) base += oval(x, y, 62, 62, light, 0.6) + ring(x, y, 71, '#ffdfb9', 0.65, '3 7')
      base += repeat(33, () => {
        const cx = rnd(1560),
          cy = 120 + rnd(330),
          w = 75 + rnd(216)
        return path(
          `M${cx} ${cy}q${round(w / 3)} -18 ${w} -4q-${round(w * 0.6)} 4 -${w} 4`,
          bright,
          0.06 + rnd(18) / 100
        )
      })
      const shades = id === 2 ? ['#4384a0', '#325276', '#163751'] : ['#786192', '#4b3b78', '#2c2152']
      base += shades
        .map((color, i) => {
          let d = 'M-40 550'
          for (let j = 0; j < 21; j++) d += 'L' + (j * 88 - 42) + ' ' + (364 + rnd(72) + i * 32)
          return path(d + 'V575H-40Z', color, dawn ? 0.48 : 0.65)
        })
        .join('')
      const town = repeat(39, (i) => {
        const tx = i * 44 - 31,
          h = 12 + rnd(48)
        return (
          box(tx, 536 - h, 43, h + 3, dark) +
          path('M' + tx + ' ' + (537 - h) + 'l21 -16 23 16Z', dark) +
          repeat(3, (j) => box(tx + 6 + j * 12, 540 - h, 5, 7, j % 2 ? cream : edge, 0.35 + rnd(64) / 100))
        )
      })
      base += group(town, 0, 0, 1, 0.68)
      base += box(
        0,
        537,
        1600,
        363,
        gradient(
          'water',
          dawn
            ? 'ecac8b 688b9d 33536d 13223e'
            : id === 2
              ? '489bbb 185174 0f2345 081329'
              : 'bc778c 4f3a78 242251 120c2c'
        )
      )
      base += oval(x, 556, 97, 97, light, 0.88)
      const ribbons = (count, close) =>
        pen(
          repeat(count, () => {
            const h = rnd(330),
              len = (close ? 5 : 10) + rnd(30)
            const px = close ? x + rnd(75 + h) - round((75 + h) * 0.5) : rnd(1600)
            return `M${px} ${540 + h}l${len} -1`
          }),
          close ? cream : bright,
          close ? 2.5 : 1.3,
          close ? 0.69 : 0.39
        )
      return base + '<g class="ah-ripples">' + ribbons(181, false) + ribbons(77, true) + '</g>'
    }

    function clock(x, y, r, time) {
      let dial =
        oval(0, 0, 135, 135, sun, 0.43) +
        oval(0, 0, 92, 92, dark) +
        oval(0, 0, 85, 85, brass) +
        oval(0, 0, 80, 80, '#f8ce89') +
        oval(0, 0, 78, 78, sun) +
        ring(0, 0, 77, '#651e39', 2) +
        ring(0, 0, 55, '#9c583f', 1.2)
      dial += repeat(60, (i) =>
        group(pen('M0-70v' + (i % 5 === 0 ? 11 : 5), dark, i % 5 === 0 ? 3 : 1), 0, 0, 1, 1, i * 6)
      )
      dial += group(path('M-3 8V-37L0-49 3-37V8Z', dark), 0, 0, 1, 1, time[0] * 30 + time[1] / 2)
      dial += group(path('M-2 12V-50L0-64 2-50V12Z', dark), 0, 0, 1, 1, time[1] * 6)
      return group(dial + oval(0, 0, 6, 6, '#6b2c32'), x, y, r / 92)
    }
    function rail() {
      const car = gradient('car', '704470 3b284b 10102e 5c284d 8a3c50 270e26')
      if (early) {
        const track = 'M-96 678Q640 91 1720 79'
        let s = pen(track, dark, 18) + pen(track, '#b47763', 3)
        s += pen('M-60 715Q603 133 1710 117', dark, 8)
        s += repeat(22, (i) => {
          const t = 0.39 + i * 0.028
          const x = round(-96 + 1472 * t + 344 * t * t),
            y = round(678 - 1174 * t + 575 * t * t)
          const bx = round(-60 + 1326 * t + 444 * t * t),
            by = round(715 - 1164 * t + 566 * t * t)
          return pen('M' + x + ' ' + y + 'L' + bx + ' ' + by, dark, 5)
        })
        const tram =
          box(-71, -101, 142, 17, dark, 1, 7) +
          box(-52, -94, 12, 57, brass) +
          box(41, -94, 12, 57, brass) +
          box(-145, -50, 290, 119, car, 1, 18) +
          box(-150, -49, 300, 11, brass, 1, 8) +
          repeat(
            6,
            (i) =>
              box(-132 + i * 45, -32, 38, 54, cream, 1, 7) +
              box(-129 + i * 45, -29, 32, 48, sun, 1, 6) +
              box(-114 + i * 45, -29, 2, 50, dark, 0.67)
          ) +
          box(-141, 33, 282, 3, edge) +
          box(-140, 39, 280, 1, edge) +
          lit(-144, 18, 29) +
          lit(144, 18, 29) +
          oval(0, 59, 28, 14, car) +
          glint(0, 53, 1.7)
        s += '<g class="ah-car">' + group(tram, 1260, 232, 0.85, 1, -7) + '</g>'
        s += path('M0 718 954 588 1600 687V907H0Z', timber) + pen('M0 730 955 600 1600 699', edge, 6)
        s += repeat(14, (i) => pen('M958 603L' + i * 161 + ' 927', '#b18079', 2, 0.26))
        s += pen('M1505-10V692', dark, 19) + pen('M1505 73Q1457 36 1407 77h104', dark, 9)
        s += box(1448, 61, 5, 140, brass) + clock(1450, 232, 62, [7, 26])
        return s
      }
      if (!late) {
        let s = box(0, 0, 1600, 61, timber) + box(0, 58, 1600, 8, brass)
        s += path('M823 17H1600V682H1550V241Q1550 88 1378 88H1060Q900 88 900 240V682H830Z', timber)
        s += pen('M906 673V237Q906 95 1068 95H1378Q1541 95 1541 240V674', edge, 4)
        s += path('M1010 96H1110L905 547V298ZM1168 96H1204L905 664V608Z', cream, 0.09)
        s += box(0, 670, 1600, 250, timber) + box(0, 675, 1600, 13, brass)
        s += repeat(5, (i) => {
          const tx = 952 + 133 * i
          return box(tx, 47, 5, 79, brass) + ring(tx + 2, 145, 21, '#915451', 6) + ring(tx + 3, 145, 18, '#f1b473', 2)
        })
        s += box(919, 715, 711, 177, gradient('cushion', '8d4360 471931 2d102d'), 1, 64)
        const chart =
          ring(0, 0, 140, '#ffe0a8', 2, '2 16') +
          ring(0, 0, 121, '#ffdf92', 1) +
          pen('M26 -103L-66-17 51 50 26-103', cream, 1.4) +
          glint(26, -103, 1.8) +
          glint(-66, -17, 1.3) +
          glint(51, 50, 1.6)
        return s + repeat(12, (i) => oval(967 + i * 58, 772, 6, 6, brass)) + group(chart, 1326, 258, 1.16, 0.7, 9)
      }
      let s = ''
      const wood = gradient('desk', '905041 5c2930 220f27')
      s += path('M810 0H1600V65L1353 121 846 68Z', timber) + pen('M869 76L1350 123 1600 68', brass, 7)
      s +=
        box(1380, 78, 245, 592, wood) +
        box(1404, 125, 205, 515, gradient('paper', 'a34e42 f5b462 ffe7a1 f9bc79 b26656'))
      s +=
        repeat(4, (i) => box(1400 + i * 64, 122, 7, 524, dark)) +
        repeat(9, (i) => box(1404, 124 + i * 64, 202, 5, dark))
      s += box(1368, 87, 15, 566, brass) + oval(1489, 372, 203, 373, sun, 0.59)
      s += box(760, 669, 897, 248, timber) + box(788, 652, 829, 22, wood)
      const target =
        repeat(2, (i) => pen('M0-65L' + (i ? 48 : -48) + ' 122', dark, 9)) +
        ['#f7d39e', '#7b3c4c', '#f7d39e', '#b54d50', '#ffcf76']
          .map((c, i) => oval(0, 0, 73 - i * 15, 73 - i * 15, c))
          .join('')
      s += group(target, 1212, 569, 0.8, 0.86)
      s += repeat(2, (i) => {
        const chair =
          box(-50, -107, 100, 59, wood, 1, 6) + pen('M-46-93V58M46-93V58', dark, 10) + box(-58, -15, 116, 18, wood)
        return group(chair, 899 + i * 139, 706, 1.1)
      })
      s += path('M1165 750H1600V918H1072Z', wood) + box(1201, 750, 393, 7, edge, 0.77)
      const bow =
        pen('M-170-32Q-134 16-88-4Q-45-21 0 0Q45-21 88-4Q134 16 170-32', '#cf884e', 9) +
        pen('M-170-32H170', cream, 1.7) +
        box(-25, -7, 50, 14, dark)
      s += group(bow, 1361, 813, 1.18, 1, -7)
      if (chapter === 3 && end === 0)
        s +=
          '<g class="ah-rain">' +
          pen(
            repeat(86, () => `M${850 + rnd(500)} ${117 + rnd(496)}l-5 19`),
            '#daceff',
            1.2,
            0.41
          ) +
          '</g>'
      return s
    }

    function tidehouse() {
      const patina = gradient('patina', '081932 133852 366879 b3916d 185164 0a1e39', 'h')
      const paint = gradient('lighthouse', '234567 f2d9b9 fcaa80 485368', 'h')
      let s = path('M1187 528L1264 489 1382 484 1464 533Z', '#102c48')
      const tower =
        path('M-22 0L-11-123H10L21 0Z', paint) +
        box(-19, -148, 38, 29, dark) +
        box(-17, -146, 34, 24, '#ffe499') +
        box(-2, -146, 4, 24, dark) +
        path('M-27-147 0-171 27-147Z', '#722341') +
        pen('M0-159V-187', dark, 3) +
        box(-25, -121, 50, 6, dark) +
        box(-4, -90, 8, 13, dark) +
        box(-4, -47, 8, 13, dark)
      s += group(tower, 1337, 499, 1.13)
      s +=
        path('M1337 349L1551 277V338Z', cream, 0.23) +
        path('M1337 349L916 217V328Z', cream, 0.15) +
        lit(1337, 348, 56)
      s += repeat(4, (i) => {
        const hull = path('M-60 0H52L27 16H-37Z', '#103148') + path('M-30-7 -9-86 -9-7ZM-4-82 37-7H-4Z', cream, 0.75)
        return group(hull, 914 + i * 157, 557 + rnd(65), 0.35 + rnd(42) / 100, 0.87)
      })
      if (dawn && end === 1) {
        return (
          s +
          path('M669 0H1600V81L798 150Z', timber) +
          pen('M1571 80V935', timber, 42) +
          pen('M1603 486Q1260 893 861 573', '#e2ae8c', 8) +
          path('M1603 486Q1260 893 861 573Q1292 1006 1603 486', '#97485c') +
          group(
            oval(0, 0, 86, 86, sun, 0.42) +
              path('M-83-33L72-74 42-31 109-41 68 4-8 29Z', cream) +
              path('M-49-17L69-71 27-14Z', '#d88c70'),
            1353,
            628,
            0.59
          )
        )
      }
      const stage = 'M769-18H1619V917H769ZM1577 389A398 398 0 1 1 781 389A398 398 0 1 1 1577 389Z'
      s += `<path fill="${patina}" fill-rule="evenodd" d="${stage}"/>`
      s +=
        ring(1179, 389, 382, '#09243b', 30) +
        ring(1179, 389, 365, '#ce9366', 9) +
        ring(1179, 389, 358, '#ffe2a1', 2) +
        ring(1179, 389, 385, '#f9d592', 6, '4 47')
      s += pen('M834 450Q785 153 1102 64 M1397 105Q1512 196 1517 327', cream, 16, 0.09)
      const pipes = repeat(
        3,
        (i) =>
          box(1542 + i * 26, 0, 24, 784, patina) +
          box(1539 + i * 26, 128, 30, 18, brass) +
          box(1539 + i * 26, 470, 30, 18, brass)
      )
      s += pipes
      if (chapter === 1 || chapter === 3) {
        const strand = repeat(5, (i) =>
          pen('M-180 ' + (46 + i * 13) + 'Q-27 ' + (-132 + i * 13) + ' 148 ' + (13 + i * 13), cream, 1, 0.67)
        )
        const note = oval(0, 0, 8, 5, cream) + pen('M7 0V-26H23', cream, 3)
        s += group(
          strand +
            group(note, -141, 57, 1, 1, -22) +
            group(note, -54, 1) +
            group(note, 35, -11, 1, 1, 8) +
            group(note, 97, 13),
          1208,
          173,
          1.14,
          0.87,
          -7
        )
      }
      const kelp = repeat(15, (i) =>
        group(
          path('M0 1Q-42-44-18-106Q7-83 5-58Q27-6 0 1', '#053247') + pen('M0 0Q4-53-12-87', '#2d8090', 1.5),
          0,
          0,
          0.65 + rnd(95) / 100,
          0.72,
          rnd(108) - 48
        )
      )
      s += group(kelp, 1462, 683, 1.5)
      const table = gradient('table', 'a1654d 573044 180f28 301a2c')
      s += box(744, 728, 875, 178, table) + box(830, 728, 790, 5, edge)
      const shell =
        path('M-66 18Q-86-42-35-63Q33-102 70-32Q97 27 56 56Q9 83-35 24L-74 45Z', patina) +
        pen('M-62 19C-92-70 25-113 64-39C107 42 12 91-10 36C-29-7 24-31 39-2C53 21 13 31 19 10', edge, 6) +
        repeat(9, (i) => group(pen('M-76 7Q-69-7-36-9', '#a6fdff', 2, 0.57), 0, 0, 1, 0.77, i * 18)) +
        path('M-63 12Q-116-7-144-61Q-162 33-105 63L-52 18Z', patina) +
        oval(-121, -2, 26, 58, '#07203a') +
        oval(-121, -2, 22, 45, light) +
        glint(-116, -5, 2)
      const gram =
        box(-133, 49, 267, 41, timber, 1, 9) +
        box(-137, 55, 275, 4, brass) +
        pen('M31-30Q86 37 43 55', brass, 18) +
        group(shell, 31, -46, 0.94, 1, 16) +
        oval(-50, 40, 78, 13, dark) +
        oval(-50, 39, 68, 9, '#276677') +
        oval(-50, 33, 16, 7, edge)
      s += group(gram, 1423, 708, 1.12)
      s += group(
        path('M-170 18L106-9 158 58-90 83Z', '#e6b48a') +
          repeat(10, (i) => pen('M-95 ' + (i * 5 + 19) + 'l177 -19', '#693641', 1.4)) +
          repeat(10, (i) => oval(-56 + i * 13, 41 + rnd(19) - i, 4, 3, dark)),
        1117,
        767,
        1.22
      )
      s +=
        '<g class="ah-bubbles">' +
        repeat(26, (i) => {
          const bx = 958 + rnd(576),
            by = 85 + rnd(550),
            r = 3 + rnd(7)
          return (
            ring(bx, by, r, dawn ? '#f9daa6' : '#aef6f7', 0.76) + oval(bx - 2, by - 2, r * 0.4, r * 0.31, cream, 0.69)
          )
        }) +
        '</g>'
      return s
    }

    function foxstreet() {
      const red = gradient('lacquer', '2b0e23 9c2c37 e85143 a22437 4e1028', 'h')
      const silk = gradient('silk', '922335 eb3e33 ff9155 e94937 72122f', 'h')
      const shrine = repeat(4, (i) => {
        const w = 193 - 24 * i
        return group(
          box(-w * 0.34, -52, w * 0.68, 55, '#592337') +
            repeat(5, (j) => box(-w * 0.3 + j * w * 0.13, -45, w * 0.08, 38, edge, 0.81)) +
            path('M-' + w / 2 + '-47Q0-65 0-101Q10-58 ' + w / 2 + '-47Q0-37 -' + w / 2 + '-47Z', dark) +
            pen('M-' + w / 2 + '-47Q0-38 ' + w / 2 + '-47', '#d87957', 2),
          0,
          -52 * i
        )
      })
      let s = group(shrine, 1247, 508, 0.77, 0.95) + pen('M1247 329V281', dark, 3)
      const lightBody =
        box(-26, -40, 52, 80, silk, 1, 20) +
        oval(0, 0, 29, 43, sun, 0.74) +
        repeat(9, (i) => pen('M-24 ' + (-27 + i * 7) + 'q23 4 48 0', '#8c2c37', 1.3, 0.67)) +
        box(-15, -43, 30, 6, dark) +
        box(-16, 37, 32, 6, dark) +
        box(-6, 43, 12, 8, brass) +
        path('M0 50L-6 77H7Z', '#e52943') +
        oval(0, 0, 94, 97, sun, 0.37)
      const lantern = (x, y, n) => pen('M' + x + '-12V' + y, dark, 2.4) + group(lightBody, x, y, n)
      s += pen('M784 134Q1210 382 1608 118', dark, 3)
      s += repeat(12, (i) => group(lightBody, 823 + i * 68, 283 - round((i - 5.5) ** 2 * 3.8), 0.49))
      const stall = gradient('stall', 'ba5544 481528 170c27')
      const panel =
        box(0, 0, 202, 529, stall) +
        box(12, 16, 177, 490, gradient('window', 'ac3a34 ff9150 ffd79a ec8149')) +
        repeat(7, (i) => box(8 + i * 29, 14, 5, 499, '#47132a')) +
        repeat(10, (i) => box(6, 18 + i * 53, 190, 6, '#47132a'))
      s += group(panel, 1427, 114) + group(panel, 732, 137)
      s += box(1399, 96, 30, 613, red) + box(935, 120, 25, 592, red)
      s +=
        path('M720-5H1614V94Q1245 134 717 75Z', timber) +
        pen('M706 76Q1150 132 1618 91', '#ed8054', 9) +
        repeat(18, (i) => group(box(-2, -15, 15, 115, dark, 0.81), 731 + i * 52, -3, 1, 1, 7))
      s += lantern(1009, 183, 1.05) + lantern(1448, 165, 1.43) + lantern(1538, 232, 1.27)
      if (!late) {
        const tag = group(
          box(-55, -92, 110, 184, timber, 1, 5) +
            box(-48, -85, 96, 170, red) +
            repeat(4, (i) => group(path('M-35-5H-7L0-12 9-5H36L25 3H-29Z', edge), 0, -58 + i * 37, 0.95)),
          1319,
          151,
          0.72
        )
        s += tag
      }
      s += box(692, 669, 942, 261, timber) + box(723, 678, 917, 68, stall) + box(723, 684, 900, 6, edge)
      const origami =
        path('M-27 4L-58-36 -43 8 -29 52 31 46 45 4 52-37 16-9Z', cream) +
        path('M-27 4L-52-29 -39 4M22-3L46-27 39 7', '#f37668') +
        path('M-29 52L-40 12 0 34 39 5 31 46Z', '#e5a88a') +
        path('M-34 5L-11 16 -20 16M12 14L34 3 24 15M-5 23H5L0 27', dark) +
        path('M-23 43L-99 5 -67 46 -29 53', '#fff9cf') +
        pen('M-40 19Q-8 54 35 17', '#8d2534', 4) +
        lit(0, 38, 12)
      s += group(origami, 1496, 620, 1.08, 1, -10)
      if (late) {
        const noodle =
          oval(0, 0, 78, 18, dark, 0.45) +
          path('M-64-38H64Q49 2 0 0Q-49 2-64-38', red) +
          oval(0, -38, 64, 14, cream) +
          oval(0, -38, 56, 9, '#de692b') +
          pen('M-55-46L80-36M-55-50L79-43', dark, 3) +
          '<g class="ah-bubbles">' +
          pen('M-23-56q30-27 0-51T-16-147M9-57q22-15 0-38T9-132', cream, 5, 0.49) +
          '</g>'
        s += group(noodle, 1087, 763, 1.1) + group(noodle, 1294, 807, 1.25)
      } else s += group(origami, 1246, 651, 0.84, 1, 5) + group(origami, 1131, 631, 0.76, 1, -6)
      if (chapter === 1) {
        const thread = repeat(5, (i) =>
          pen('M-275 ' + i * 9 + 'Q-82 ' + (13 + i * 8) + ' 103 ' + (-32 + i * 7), '#f23d42', 4)
        )
        const spool =
          box(-38, -39, 76, 78, '#a61c32') +
          box(-45, -42, 90, 10, brass) +
          box(-45, 34, 90, 10, brass) +
          repeat(13, (i) => pen('M-37 ' + (-26 + 5 * i) + 'l74 -5', '#fe7353', 1.75))
        s += group(thread + group(spool, 47, -19, 1.17, 1, 18), 1272, 778)
        const slip =
          box(-23, -5, 46, 119, cream, 1, 6) +
          path('M-17 17H17V19H-17Z', '#923438') +
          repeat(5, (i) => box(-10, 34 + 10 * i, 20 - rnd(12), 1.8, dark)) +
          pen('M0 0V-69', red, 2)
        s += repeat(5, (i) => group(slip, 1058 + 61 * i, 102 + rnd(18), 0.93, 0.92, (i % 2 ? -1 : 1) * (8 + rnd(8))))
      }
      if (chapter === 3 && end === 2) {
        const sign =
          path('M-142-2 0-68 142-2V99H-142Z', stall) +
          pen('M-136 0L0-62 136 0V94H-136Z', edge, 3) +
          group(origami, 3, 9, 0.92) +
          pen('M-63-35L0-129 63-35', edge, 3)
        s += group(sign, 1235, 215, 1.12, 1, -6)
      }
      const leaf = path('M0 0Q-12-10 0-22Q13-9 0 0', '#ff9caa') + path('M0 0L0-22Q14-6 0 0', '#ffd0b7')
      s +=
        '<g class="ah-petals">' +
        repeat(51, (i) =>
          group(leaf, 780 + rnd(885), rnd(929), 0.34 + rnd(71) / 100, 0.3 + rnd(63) / 100, rnd(355))
        ) +
        '</g>'
      return s
    }
    const view = harbor() + [null, rail, tidehouse, foxstreet][id]()
    const vignette = gradient('edge', '10091b/0 120d27/.06 0d081d/.34', 'r')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${view}${box(0, 0, 1600, 900, vignette)}</svg>`
  }
  window.afterhoursScene = paint
})()
