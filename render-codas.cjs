// Three original, self-contained afterhours films. No game state, browser, images or samples.
// From this directory, with @napi-rs/canvas installed here or in ../../work and ffmpeg in PATH:
//   node render-codas.cjs preview 1 2 3
//   node render-codas.cjs frame 2 4.5
//   node render-codas.cjs render 1 2 3
//   node render-codas.cjs verify 1 2 3
const fs = require('node:fs')
const path = require('node:path')
const { once } = require('node:events')
const { spawn, execFileSync, spawnSync } = require('node:child_process')
const work = path.resolve(__dirname, '../../work/codas')
const { createCanvas } = require(require.resolve('@napi-rs/canvas', { paths: [__dirname, work] }))
const W = 1280,
  H = 720,
  fps = 24,
  duration = 12,
  PI = Math.PI,
  T = 2 * PI
const { sin, cos, min, max, floor, round, pow, sqrt } = Math
const canvas = createCanvas(W, H)
const planes = new Map()
let g = canvas.getContext('2d')
const pen = () => g
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const mix = (a, b, u) => a + (b - a) * u
const sat = (a) => max(0, min(1, a))
const norm = (a, b, v) => sat((v - a) / (b - a))
const ease = (a, b, v) => {
  let u = norm(a, b, v)
  return u * u * (3 - 2 * u)
}
const fract = (x) => x - floor(x)
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function paint(a) {
  if (a) {
    g.fillStyle = a
    g.fill()
  }
}
function ink(b, w = 1) {
  if (b && w > 0) {
    g.strokeStyle = b
    g.lineWidth = w
    g.stroke()
  }
}
function strokeFill(fill, stroke, width) {
  paint(fill)
  ink(stroke, width)
}
function poly(p, fill, stroke, width = 1, close = !!fill) {
  if (!p.length) return
  g.beginPath()
  g.moveTo(...p[0])
  for (let i = 1; i < p.length; i++) g.lineTo(...p[i])
  if (close) g.closePath()
  strokeFill(fill, stroke, width)
}
const line = (p, col, w = 1) => poly(p, null, col, w, false)
function curve(p, col, w = 1) {
  g.beginPath()
  g.moveTo(p[0], p[1])
  g.bezierCurveTo(...p.slice(2))
  ink(col, w)
}
function box(x, y, w, h, fill, stroke, width = 1, r = 0) {
  if (!stroke && !r) {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
    return
  }
  g.beginPath()
  if (r) g.roundRect(x, y, w, h, r)
  else g.rect(x, y, w, h)
  strokeFill(fill, stroke, width)
}
function oval(x, y, a, b, col, edge, w = 1, theta = 0) {
  g.beginPath()
  g.ellipse(x, y, max(0.0001, a), max(0.0001, b), theta, 0, T)
  strokeFill(col, edge, w)
}
const dot = (x, y, r, col, edge, w) => oval(x, y, r, r, col, edge, w)
function arc(x, y, r, start, end, col, w = 1) {
  g.beginPath()
  g.arc(x, y, r, start, end)
  ink(col, w)
}
function grad(b, colors) {
  colors.forEach((v, i) =>
    typeof v === 'string' ? b.addColorStop(i / (colors.length - 1), v) : b.addColorStop(...v)
  )
  return b
}
const linear = (x1, y1, x2, y2, ...colors) => grad(g.createLinearGradient(x1, y1, x2, y2), colors)
const vert = (y1, y2, ...colors) => linear(0, y1, 0, y2, ...colors)
const horiz = (x1, x2, ...colors) => linear(x1, 0, x2, 0, ...colors)
const radial = (x, y, r, ...colors) => grad(g.createRadialGradient(x, y, 0, x, y, r), colors)
function layer(key, w, h, draw) {
  if (!planes.has(key)) {
    const c = createCanvas(w, h),
      out = g
    g = c.getContext('2d')
    g.lineCap = 'round'
    g.lineJoin = 'round'
    draw(g)
    planes.set(key, c)
    g = out
  }
  return planes.get(key)
}
function stamp(c, ...args) {
  g.drawImage(c, ...args)
}
function local(x, y, s, angle, draw, sy = s) {
  g.save()
  g.translate(x, y)
  if (angle) g.rotate(angle)
  g.scale(s, sy)
  draw(g)
  g.restore()
}
function fade(alpha, draw) {
  if (alpha <= 0.0001) return
  const base = g.globalAlpha
  g.globalAlpha = base * sat(alpha)
  draw(g)
  g.globalAlpha = base
}
function withBlend(mode, fn) {
  const m = g.globalCompositeOperation
  g.globalCompositeOperation = mode
  fn()
  g.globalCompositeOperation = m
}
function glow(x, y, r, col, alpha = 1, ry = r) {
  if (alpha < 0.003 || r <= 0.001 || ry <= 0.001) return
  const flare = layer('flare' + col, 128, 128, () => {
    box(0, 0, 128, 128, radial(64, 64, 64, col, [0.23, col + '9c'], [0.54, col + '36'], col + '00'))
  })
  fade(alpha, () => stamp(flare, x - r, y - ry, r * 2, ry * 2))
}
function star(x, y, r, c = '#fff5d1', ratio = 1.3) {
  if (r < 1) {
    dot(x, y, r, c)
    return
  }
  poly(
    [
      [x, y - r * ratio],
      [x + r * 0.13, y - r * 0.13],
      [x + r, y],
      [x + r * 0.13, y + r * 0.13],
      [x, y + r * ratio],
      [x - r * 0.13, y + r * 0.13],
      [x - r, y],
      [x - r * 0.13, y - r * 0.13],
    ],
    c
  )
}
function gem(x, y, r, col = '#ffca90', alpha = 1) {
  if (alpha <= 0) return
  fade(alpha, () => {
    glow(x, y, r * 5, col, 0.25)
    glow(x, y, r * 1.7, col, 0.7)
    star(x, y, r, '#fffdf1')
    dot(x, y, r * 0.19, 'white')
  })
}
function font(txt, x, y, size, col, face = 'Songti SC', weight = 'bold', align = 'center') {
  g.font = weight + ' ' + size + 'px "' + face + '"'
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = col
  g.fillText(txt, x, y)
}
function caption(txt, t, start, end = 11.95) {
  fade(ease(start, start + 0.68, t) * ease(end, end - 0.62, t), () => {
    box(0, 451, W, H - 451, vert(451, 720, '#07091b00', '#09091a5c', '#07091bbc'))
    g.save()
    g.shadowColor = '#0b0618'
    g.shadowBlur = 8
    g.shadowOffsetY = 2
    font(txt, 640, 613, 40, '#fff6df')
    g.restore()
  })
}
// Slightly diffused sky clouds and mineral textures, evaluated once per layer.
function field(seed) {
  const random = rng(seed),
    a = Float32Array.from({ length: 65536 }, random)
  function sample(x, y) {
    const xx = floor(x),
      yy = floor(y)
    const f = (di, dj) => a[((xx + di) & 255) + (((yy + dj) & 255) << 8)]
    const u = ease(0, 1, x - xx),
      v = ease(0, 1, y - yy)
    return mix(mix(f(0, 0), f(1, 0), u), mix(f(0, 1), f(1, 1), u), v)
  }
  return (x, y) =>
    0.5 * sample(x, y) +
    0.26 * sample(2.1 * x + 17, 2.1 * y) +
    0.14 * sample(4.25 * x, 4.25 * y) +
    0.065 * sample(8.5 * x, 8.5 * y) +
    0.035 * sample(17 * x, 17 * y)
}
function texture(w, h, fn) {
  const im = g.createImageData(w, h),
    d = im.data
  let idx = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = fn(x, y)
      d[idx++] = c[0]
      d[idx++] = c[1]
      d[idx++] = c[2]
      d[idx++] = c[3]
    }
  g.putImageData(im, 0, 0)
}
function cosmos(key, seed, palette) {
  return layer(key, 1500, 790, () => {
    box(0, 0, 1500, 790, vert(0, 700, ...palette))
    stamp(
      layer(key + 'mist', 750, 395, () => {
        const noise = field(seed)
        texture(750, 395, (x, y) => {
          const u = x * 0.009,
            v = y * 0.019,
            n = noise(u, v),
            l = (1.5 * (y + 0.37 * x - 330)) / 175
          const dust = pow(sat(1 - Math.abs(l + 0.72 * (n - 0.5))), 1.7) * 1.6
          const m = pow(sat((noise(2 * u, n + 1.7 * v) - 0.29) * 2.1), 1.5)
          return [164 + 90 * n, 168 + 40 * m, 255, dust * (20 + 110 * m)]
        })
      }),
      0,
      0,
      1500,
      790
    )
    const r = rng(seed)
    for (let i = 0; i < 1850; i++) {
      const x = r() * 1500,
        y = r() * 620,
        rad = 0.25 + pow(r(), 5) * 1.45
      fade((0.26 + r() * 0.69) * ease(610, 300, y), () => dot(x, y, rad, r() > 0.5 ? '#e4defc' : '#ffeebb'))
      if (rad > 1.45) glow(x, y, 13, '#b5baff', 0.19)
    }
  })
}
function motes(seed, n, t, tint, speed = 1, top = 0, h = 720, x0 = 0, w = 1280) {
  const r = rng(seed)
  for (let i = 0; i < n; i++) {
    const z = pow(r(), 1.35)
    const x = x0 + w * fract(r() + ((t * (6 + 23 * z) + sin(t * 0.9 + r() * T) * 25) * speed) / w)
    const y = top + h * fract(r() - (t * (8 + 26 * z) * speed) / h + 0.011 * sin(t * 2 + z * 81))
    const a =
      (0.07 + 0.54 * pow(0.5 + 0.5 * sin(t * (1.5 + r()) + T * r()), 1.7)) *
      ease(0, 0.07, (y - top) / h) *
      ease(1, 0.9, (y - top) / h)
    const d = 0.4 + z * 2.7
    glow(x, y, d * 5, tint, a * 0.56)
    fade(a, () => dot(x, y, d, tint))
  }
}
function birds(x, y, s, t, n = 5) {
  for (let i = 0; i < n; i++) {
    const q = (i - 2) * 31,
      flap = sin(t * (5.1 + i * 0.17) + i) * 6
    local(x + q * s, y + (Math.abs(q) * 0.43 + sin(t * 2 + i) * 4) * s, s * (1 + i * 0.03), -0.07, () => {
      poly(
        [
          [-15, flap - 2],
          [-5, 0.26 * flap - 4],
          [0, -1],
          [6, 0.4 * flap - 5],
          [14, flap - 3],
          [5, 0.48 * flap - 1],
          [0, 3],
          [-5, 0.32 * flap],
        ],
        '#39253f'
      )
    })
  }
}
function dissolve(t, center, width, a, b) {
  const u = ease(center - width / 2, center + width / 2, t)
  if (!u) return a(t)
  if (u >= 1) return b(t)
  a(t)
  const image = layer('crossfade', W, H, () => {})
  image.getContext('2d').drawImage(canvas, 0, 0)
  b(t)
  fade(1 - u, () => stamp(image, 0, 0))
}
function finish(t, col) {
  const haze = layer('haze', 128, 72, () => {}),
    blur = haze.getContext('2d')
  blur.drawImage(canvas, 0, 0, 128, 72)
  withBlend('screen', () => fade(0.12, () => stamp(haze, 0, 0, W, H)))
  stamp(
    layer('shade', W, H, () =>
      box(0, 0, W, H, radial(640, 315, 765, '#06071900', [0.52, '#09071a00'], [0.8, '#06051a2c'], '#02031385'))
    ),
    0,
    0
  )
  fade(0.41 * ease(0.5, 0, t) + 0.84 * ease(11.47, 12, t), () => box(0, 0, W, H, col))
}
module.exports = {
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
}
const source = (id) => path.join(__dirname, 'assets', 'after' + id + '.mp4')
function renderer(id) {
  planes.clear()
  const film = require('./render-codas-' + ['', 'rail', 'tide', 'fox'][id] + '.cjs')
  return (t) => {
    g.save()
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.clearRect(0, 0, W, H)
    film(t)
    finish(t, ['', '#100c27', '#09142c', '#1a0c1b'][id])
    g.restore()
    return canvas
  }
}
function png(c, file) {
  fs.writeFileSync(path.join(work, file + '.png'), c.toBuffer('image/png'))
}
async function render(id) {
  const frame = renderer(id)
  const audio = require('./render-codas-audio.cjs')(id, duration)
  const pcm = path.join(work, 'after' + id + '.pcm')
  fs.writeFileSync(pcm, audio)
  const target = path.join(work, 'after' + id + '.mp4')
  const child = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      W + 'x' + H,
      '-r',
      String(fps),
      '-i',
      '-',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      pcm,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-vf',
      'scale=out_color_matrix=bt709',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-crf',
      '24',
      '-preset',
      'slow',
      '-threads',
      '4',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '144k',
      target,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const done = once(child, 'exit')
  console.time('after' + id)
  for (let i = 0; i < duration * fps; i++) {
    if (!child.stdin.write(frame(i / fps).data())) await once(child.stdin, 'drain')
  }
  child.stdin.end()
  const [code] = await done
  if (code !== 0) throw Error('ffmpeg exit ' + code)
  fs.copyFileSync(target, source(id))
  console.timeEnd('after' + id)
}
function verify(id) {
  const file = source(id)
  const probe = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file])
  )
  const [v, a] = probe.streams
  const bytes = fs.readFileSync(file)
  const info = {
    size: bytes.length,
    video: v.codec_name,
    width: v.width,
    height: v.height,
    fps: v.r_frame_rate,
    pixel: v.pix_fmt,
    frames: +v.nb_frames,
    duration: +v.duration,
    audio: a.codec_name,
    channels: a.channels,
    rate: +a.sample_rate,
    audioDuration: +a.duration,
    faststart: bytes.indexOf('moov') < bytes.indexOf('mdat'),
  }
  console.log('after' + id, info)
  if (
    info.video !== 'h264' ||
    info.width !== W ||
    info.height !== H ||
    info.fps !== fps + '/1' ||
    info.frames !== fps * duration ||
    info.duration !== duration ||
    info.pixel !== 'yuv420p' ||
    info.audio !== 'aac' ||
    info.channels !== 2 ||
    info.rate !== 48000 ||
    Math.abs(info.audioDuration - duration) > 0.03 ||
    !info.faststart
  )
    throw Error('stream check failed')
  const check = spawnSync(
    'ffmpeg',
    [
      '-nostats',
      '-hide_banner',
      '-xerror',
      '-i',
      file,
      '-vf',
      'blackdetect=d=0.22,freezedetect=d=0.3',
      '-af',
      'ebur128=peak=true:framelog=verbose',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  )
  const log = check.stderr
  fs.writeFileSync(path.join(work, 'verify-' + id + '.log'), log)
  if (check.status !== 0 || /black_start|freeze_start/.test(log)) throw Error(log)
  const LUFS = Number(log.match(/I:\s+(-?\d+(?:\.\d+)?) LUFS/)[1])
  const peak = Number(log.match(/Peak:\s+(-?\d+(?:\.\d+)?) dBFS/)[1])
  console.log({ LUFS, peak })
  if (peak > -0.8 || LUFS > -15 || LUFS < -28) throw Error('unexpected audio level')
}
async function main() {
  fs.mkdirSync(work, { recursive: true })
  const [mode = 'preview', ...keys] = process.argv.slice(2)
  if (mode === 'frame') {
    const id = Number(keys[0]),
      t = Number(keys[1])
    png(renderer(id)(t), 'after' + id + '-' + t)
    return
  }
  for (const id of keys.length ? keys.map(Number) : [1, 2, 3]) {
    if (mode === 'render') await render(id)
    else if (mode === 'verify') verify(id)
    else if (mode === 'preview') {
      const frame = renderer(id),
        sheet = createCanvas(1440, 1080),
        p = sheet.getContext('2d')
      const times = [0.5, 1.9, 3.1, 3.85, 4.6, 5.7, 6.6, 7.4, 8.3, 9.15, 10.2, 11.4]
      p.imageSmoothingQuality = 'high'
      times.forEach((v, i) => p.drawImage(frame(v), (i % 3) * 480, floor(i / 3) * 270, 480, 270))
      png(sheet, 'preview' + id)
    } else throw Error('Choose preview, frame, render or verify')
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
