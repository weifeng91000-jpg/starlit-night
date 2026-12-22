const { createCanvas } = require('@napi-rs/canvas'),
  fs = require('fs'),
  { spawn } = require('child_process'),
  { once } = require('events')
const W = 1088,
  H = 612,
  fps = 24,
  duration = 12,
  D = 'assets/'
const c = createCanvas(W, H),
  x = c.getContext('2d')
const { PI, sin, cos, min, max, pow, floor } = Math,
  tau = 2 * PI,
  rand = (() => {
    let s = 373
    return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
  })(),
  a = (n, f) => Array.from({ length: n }, (_, i) => f(i))
function dot(x0, y, r, col, g = x) {
  g.fillStyle = col
  g.beginPath()
  g.arc(x0, y, r, 0, tau)
  g.fill()
}
function area(p, col, g = x) {
  g.fillStyle = col
  g.beginPath()
  p.forEach(([i, j]) => g.lineTo(i, j))
  g.closePath()
  g.fill()
}
function line(p, col, w = 1, g = x) {
  g.strokeStyle = col
  g.lineWidth = w
  g.beginPath()
  p.forEach(([i, j]) => g.lineTo(i, j))
  g.stroke()
}
function glow(px, py, r, clr, g = x) {
  let b = g.createRadialGradient(px, py, 0, px, py, r)
  b.addColorStop(0, clr)
  b.addColorStop(1, clr.slice(0, 7) + '00')
  dot(px, py, r, b, g)
}
function grad(y, z, cl, g = x) {
  let b = g.createLinearGradient(0, y, 0, z)
  cl.forEach((q, i) => b.addColorStop(i / (cl.length - 1), q))
  return b
}
const stars = a(530, () => [rand() * W, rand() * 386, rand() ** 3 * 1.7 + 0.3, rand() * 7])
const wave = a(1350, () => [rand() * W, rand() * 211, rand(), rand() * 8])
const lantern = a(56, () => [rand() * W, rand() * 710, rand() * 1.6 + 0.3])
const palettes = [
  ['#060827', '#24216b', '#735fbe', '#ec9ec8'],
  ['#070620', '#38184d', '#922e67', '#f8969c'],
  ['#070f3a', '#263873', '#376fb9', '#ffc1af'],
]
function city(k) {
  let cc = createCanvas(W, H),
    g = cc.getContext('2d'),
    p = palettes[k]
  g.fillStyle = grad(0, 400, p, g)
  g.fillRect(0, 0, W, 400)
  g.fillStyle = grad(400, 609, [p[2], p[1], p[0]], g)
  g.fillRect(0, 399, W, 214)
  for (let i = 0; i < 900; i++) {
    let u = rand() * W,
      v = rand() * 100 + u * 0.26 - 60
    glow(u, v, rand() * 60 + 1, k === 1 ? '#fb638012' : '#b0a4ff17', g)
  }
  glow(770, 148, 237, '#cab1ffad', g)
  glow(770, 148, 104, '#faf5ffbb', g)
  dot(770, 148, 76, grad(72, 228, ['#fffefd', '#e6dfff', '#d1c2ff'], g), g)
  g.save()
  g.clip()
  for (let i = 0; i < 110; i++) glow(rand() * 153 + 690, 72 + rand() * 152, rand() * 26, '#9781de33', g)
  g.restore()
  g.save()
  g.scale(1, 0.18)
  for (let i = 0; i < 400; i++) {
    let u = rand() * W,
      v = rand() * 80 + 248 + sin(u * 0.025) * 17
    glow(u, v / 0.18, rand() * 140 + 2, '#fff2ff17', g)
  }
  g.restore()
  function tower(u, v, w, h, col) {
    g.fillStyle = col
    g.fillRect(u - w * 0.5, v - h, w, h + 1)
    area(
      [
        [u - w * 0.7, v - h + 2],
        [u, v - h - w * 1.65],
        [u + w * 0.7, v - h + 2],
      ],
      col,
      g,
    )
    line(
      [
        [u, v - h - w * 2.3],
        [u, v - h],
      ],
      col,
      1,
      g,
    )
    dot(u, v - h - w * 2, 0.95, '#ffe6af', g)
    for (let i = v - h + 6; i < v - 2; i += 9)
      for (let j = u - w * 0.5 + 3; j < u + w * 0.5 - 2; j += 5)
        if (rand() > 0.63) {
          g.fillStyle = rand() > 0.3 ? '#ffc381' : '#ffefe1'
          g.fillRect(j, i, 1.6, 4)
          glow(j, i, 7, '#ff9f6360', g)
        }
  }
  for (let j = 0; j < 3; j++) {
    let col = ['#544882', '#2b2862', '#15133a'][j],
      u = 0
    while (u < W) {
      let w = rand() * 16 + 5 + j * 4,
        h = (0.92 - j * 0.15) * (15 + (30 + 50 * rand()) * (1 + sin(u / 54)) * rand())
      tower(u, 399, w, h, col)
      u += w * (0.5 + rand() * 0.65)
    }
  }
  for (let i = 0; i < 9; i++)
    tower(175 + i * 21, 399, 24 + rand() * 10, 115 + rand() * 46 + 80 * cos((i - 4) * 0.45), '#221b52')
  for (let i = 0; i < 6; i++) tower(927 + i * 20, 399, 22, 80 + rand() * 70, '#261b4a')
  for (let i = 0; i < 52; i++) {
    let u = rand() * W
    glow(u, 395, 25, '#ffbb7544', g)
    dot(u, 396, 1.5, '#fff2ae', g)
  }
  return cc
}
function sky(t, k, bg) {
  x.drawImage(bg, 0, 0)
  for (let [u, v, r, s] of stars) {
    x.globalAlpha = 0.6 + 0.36 * sin(t * 2 + s)
    dot(u, v, r, '#f4f5ff')
    if (r > 1.76) {
      line(
        [
          [u - 4, v],
          [u + 4, v],
        ],
        '#fffdda',
      )
      line(
        [
          [u, v - 6],
          [u, v + 6],
        ],
        '#fffdda',
      )
      glow(u, v, 14, '#d7e1ff77')
    }
  }
  for (let [u, v, r, s] of wave) {
    x.globalAlpha = 0.3 + 0.25 * sin(t * 2 + s)
    let q = u + sin(s + t) * 9,
      w = r * (v * 0.12 + 7)
    line(
      [
        [q, 399 + v],
        [q + w, 399 + v],
      ],
      Math.abs(u - 765) < 60 * r + v * 0.37 ? '#efdfff' : r < 0.17 ? '#ffc782' : '#9b94ea',
      r * 2,
    )
  }
  x.globalAlpha = 1
  for (let i = 0; i < 4; i++) {
    let u = 1030 - ((t * 0.24 + 0.25 * i) % 1) * 1180,
      v = 30 + ((0.5 * i) % 1) * 50 + (1030 - u) * 0.22
    let b = x.createLinearGradient(u, v, u + 168, v - 37)
    b.addColorStop(0, 'white')
    b.addColorStop(1, '#fff0')
    line(
      [
        [u, v],
        [u + 168, v - 37],
      ],
      b,
      1.3,
    )
    glow(u, v, 14, '#decaff')
    dot(u, v, 2, 'white')
  }
}
function front(t, k) {
  x.save()
  for (let i = 0; i < 2; i++) {
    if (i) {
      x.translate(W, 0)
      x.scale(-1, 1)
    }
    let d = '#0b0921'
    x.fillStyle = d
    x.fillRect(0, 0, 48, H)
    for (let j = 0; j < 5; j++) {
      x.fillRect(8, j * 15 + 58, 76 - j * 5, 9)
      x.fillRect(0, 422 + j * 13, 51 + j * 5, 9)
    }
    area(
      [
        [0, 0],
        [245, 0],
        [189, 9],
        [141, 24],
        [90, 47],
        [48, 85],
        [0, 85],
      ],
      d,
    )
    line(
      [
        [34, 222],
        [34, 390],
      ],
      '#78648b',
    )
    x.fillRect(0, 491, 205, 15)
    x.fillRect(187, 478, 37, 150)
    for (let j = 0; j < 6; j++) x.fillRect(j * 30, 501, 12, 125)
    glow(205, 452, 61, '#ff9c4a99')
    dot(205, 460, 16, '#d59464')
    dot(205, 457, 13, '#ffe5ae')
    glow(205, 453, 40, '#fff99488')
  }
  x.restore()
  for (let [u, v, r] of lantern) {
    let y = 440 - ((v + t * 11 * r) % 500)
    u += sin(v + t * 0.6) * 13
    if (k === 2) {
      glow(u, y, 15 * r, '#ff813acf')
      area(
        [
          [u - r * 4, y - r * 6],
          [u + r * 4, y - r * 6],
          [u + r * 3, y + r * 5],
          [u - r * 3, y + r * 5],
        ],
        grad(y - 6 * r, y + 5 * r, ['#f37354', '#ffffa6']),
      )
    } else {
      dot(u, y, r * 1.2, '#ffdb9e')
      glow(u, y, 10 * r, '#ff964688')
    }
  }
}
function sigil(t, k) {
  x.save()
  x.translate(544, 226 + sin(t * 1.6) * 8)
  x.rotate(0.26 * t)
  let b = 1 + sin(t) * 0.04
  x.scale(b, b)
  let color = ['#fbda93', '#ff608e', '#ffdda4'][k]
  glow(0, 0, 186, color + '77')
  dot(0, 0, 103, '#150d36a8')
  for (let r of [97, 102, 119]) {
    x.strokeStyle = color
    x.lineWidth = 1.25
    x.beginPath()
    x.arc(0, 0, r, 0, tau)
    x.stroke()
  }
  for (let i = 0; i < 60; i++) {
    x.rotate(tau / 60)
    line(
      [
        [0, 104],
        [0, i % 5 ? 107 : 117],
      ],
      color,
      1.3,
    )
  }
  for (let i = 0; i < 6; i++) {
    x.rotate(tau / 6)
    dot(0, 119, 4, '#fff6d9')
    line(
      [
        [0, 97],
        [84, -48],
        [-84, -48],
        [0, 97],
      ],
      color,
      0.7,
    )
  }
  x.rotate(-0.52 * t)
  for (let j = 0; j < 4; j++) {
    x.rotate(PI / 2)
    area(
      [
        [-10, 10],
        [0, 75],
        [10, 10],
        [31, 31],
        [9, 0],
        [0, 0],
      ],
      color,
    )
  }
  glow(0, 0, 56, '#ffffff')
  dot(0, 0, 10, 'white')
  x.restore()
}
const scripts = [
  [
    '紫弦   ·   第十三声钟',
    '潮水载着碎光回到海里，钟楼重新走时。',
    '你肩上一轻，紫弦取下了你的值夜徽章。',
    '「从现在起，我们有一整晚。」',
  ],
  [
    '璃歌   ·   退潮后的秘密',
    '当晚霞漫过港湾，回音礁的潮水悄悄褪去。',
    '石阶尽头，一扇沉睡了二十七年的门缓缓打开。',
    '「答应我。今晚，让我坐在台下。」',
  ],
  [
    '绯雪   ·   神社的结缘签',
    '纸狐化为一地碎花，灯火重新漫上石阶。',
    '她把一根红线绕到你指尖，又松开了。',
    '「没有这根线，你还会跟我走吗？」',
  ],
]
function frame(t, k, bg, clean) {
  x.save()
  let z = clean ? 1 : 1.1 - 0.008 * t
  x.translate(544, 306)
  x.scale(z, z)
  x.translate(-544, -306)
  sky(t, k, bg)
  front(t, k)
  x.restore()
  if (clean) return
  x.globalAlpha = max(0, min(1, (t - 2) * 2, (9.4 - t) * 1.5))
  sigil(t, k)
  x.globalAlpha = 1
  if (k > 0) {
    glow(
      544,
      228,
      420,
      '#ffe0a4' +
        floor(max(0, 1 - Math.abs(8.8 - t)) * 230)
          .toString(16)
          .padStart(2, '0'),
    )
  }
  x.fillStyle = grad(355, 612, ['#07051c00', '#090524bb', '#05041b'])
  x.fillRect(0, 355, W, 257)
  let i = t < 2.2 ? 0 : t < 5.3 ? 1 : t < 8.5 ? 2 : 3
  let op = min(1, (t - [0, 2.2, 5.3, 8.5][i]) * 3, ([2.2, 5.3, 8.5, 12][i] - t) * 3)
  x.textAlign = 'center'
  x.globalAlpha = op
  x.shadowColor = '#0c042f'
  x.shadowBlur = 10
  x.fillStyle = i ? 'white' : '#ffe6ac'
  x.font = i ? 'bold 27px "Songti SC"' : 'bold 44px "Songti SC"'
  x.fillText(scripts[k][i], 544, i ? 534 : 474)
  x.shadowBlur = 0
  x.globalAlpha = 1
  x.fillStyle = '#06041a'
  x.globalAlpha = max(0, 1 - min(t, 12 - t) * 2)
  x.fillRect(0, 0, W, H)
  x.globalAlpha = 1
}
function music(k) {
  const sr = 44100,
    buf = Buffer.alloc(sr * duration * 2),
    mel = [
      [76, 79, 83, 86, 83, 78, 74, 71, 72, 76, 79, 83, 81, 78, 74, 69, 71, 76, 78, 79],
      [76, 78, 79, 83, 82, 78, 74, 71, 72, 76, 78, 81, 80, 77, 74, 68, 69, 71, 75, 78],
      [79, 83, 86, 88, 86, 83, 79, 76, 74, 76, 78, 81, 83, 86, 91, 90, 88, 83, 79, 76],
    ][k]
  let arr = new Float32Array(sr * duration)
  function note(n, at, v, s) {
    let f = tau * 440 * 2 ** ((n - 69) / 12)
    for (let j = 0; j < sr * 4 && j + at < arr.length; j++) {
      let t = j / sr
      arr[at + j] +=
        v *
        min(1, t * 14) *
        Math.exp(-t * s) *
        (sin(f * t) + 0.5 * sin(f * t * 1.002) + 0.22 * sin(2.003 * f * t) + 0.08 * sin(3.01 * f * t))
    }
  }
  mel.forEach((n, i) => {
    note(n, (sr * i) / 2, 0.13, 1.8)
    note(n, (sr * i) / 2 + 14112, 0.045, 2)
    if (i % 4 === 0) {
      let b = [40, 43, 36, 38, 40][i / 4]
      note(b, (sr * i) / 2, 0.12, 0.8)
      note(b + 7, (sr * i) / 2, 0.075, 0.92)
    }
  })
  arr.forEach((v, i) => buf.writeInt16LE(30000 * v * min(1, (arr.length - i) / sr), 2 * i))
  return buf
}
async function build() {
  for (let k = 0; k < 3; k++) {
    let bg = city(k)
    const pcm = music(k)
    let p = spawn(
      'ffmpeg',
      (
        '-loglevel error -y -f rawvideo -pix_fmt rgba -s ' +
        W +
        'x' +
        H +
        ' -r 24 -i - -f s16le -ar 44100 -i pipe:3 -vcodec libx264 -pix_fmt yuv420p -crf 22 -preset fast -movflags +faststart -acodec aac -b:a 96k ' +
        D +
        'story' +
        k +
        '.mp4'
      ).split(' '),
      { stdio: ['pipe', 'inherit', 'inherit', 'pipe'] },
    )
    p.stdio[3].end(pcm)
    for (let i = 0; i < fps * duration; i++) {
      frame(i / fps, k, bg)
      if (!p.stdin.write(c.data())) await once(p.stdin, 'drain')
    }
    p.stdin.end()
    const [code] = await once(p, 'exit')
    if (code !== 0) throw new Error('ffmpeg error ' + code)
    console.log('rendered', k)
  }
}
build()
