// All strokes are original vector paths. Coordinates for impacts are CSS pixels.
;(() => {
  const color = ['', '#c499ff', '#54e9ff', '#afffad', '#ff6836', '#ff315b', '#b787ff', '#40ffb5', '#ffd073']
  const gold = '#ffe6a3',
    white = '#fffdec'
  function weaponFx(id, x = innerWidth * 0.5, y = innerHeight * 0.46) {
    const el = document.createElement('canvas'),
      size = Math.min(devicePixelRatio || 1, 1.6),
      w = innerWidth,
      h = innerHeight,
      K = Math.min(w / 720, h / 535, 1.6)
    el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:58'
    el.width = w * size
    el.height = h * size
    document.body.append(el)
    const g = el.getContext('2d'),
      tint = color[id],
      tau = Math.PI * 2,
      pi = Math.PI,
      start = performance.now(),
      ease = (v) => 1 - (1 - clamp(v)) ** 3,
      clamp = (v) => Math.max(0, Math.min(1, v))
    const random = Array.from({ length: 38 }, (_, i) => [
      (i * tau) / 38 + 0.08 * Math.random(),
      60 + 110 * Math.random(),
      Math.random() * 3 + 1,
    ])
    const abs = Math.abs,
      cos = Math.cos,
      sin = Math.sin
    function path(d, c, sw = 2, fc) {
      let a = new Path2D(d)
      if (fc) {
        g.fillStyle = fc
        g.fill(a)
      }
      if (sw) {
        g.strokeStyle = c
        g.lineWidth = sw
        g.stroke(a)
      }
    }
    function circle(r, c, sw = 1.6, s = 0, e = tau) {
      g.beginPath()
      g.arc(0, 0, r, s, e)
      g.strokeStyle = c
      g.lineWidth = sw
      g.stroke()
    }
    function at(x, y, z, a, fn) {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.scale(z, z)
      fn()
      g.restore()
    }
    function gem() {
      path('M0 -13L7 0L0 13L-7 0Z', gold, 1.5, tint)
      path('M0 -9L2 0L0 4Z', white, 1, white)
    }
    function bright(sz) {
      const rad = g.createRadialGradient(0, 0, 0, 0, 0, sz)
      rad.addColorStop(0, '#ffffffde')
      rad.addColorStop(0.2, tint + 'b0')
      rad.addColorStop(1, tint + '00')
      g.fillStyle = rad
      g.fillRect(-sz, -sz, 2 * sz, 2 * sz)
    }
    function st(u) {
      path('M0 84L0 -90', gold, 7)
      path('M0 80L0 -87', tint, 3)
      at(0, -94, 1, u, () => {
        circle(23, gold, 2.4, 0, 5.4)
        circle(35, tint, 2, 2.7, 5)
        gem()
        bright(32)
      })
    }
    function knife() {
      path('M-95 -5L-24 -6L-12 -18L-11 -8Q39 -16 94 5Q55 1 -9 11L-15 20L-18 6L-95 4Z', gold, 2, '#ede9ff')
      path('M-90 0L-22 0', tint, 8)
      path('M-5 -3L69 3L-5 7Z', tint, 1, tint)
      at(-16, 0, 0.85, 0, gem)
    }
    function frame(now) {
      const t = (now - start) / 940
      if (t > 1) {
        el.remove()
        return
      }
      const q = clamp((t - 0.14) / 0.35),
        a = ease(q),
        r = clamp((t - 0.42) / 0.58),
        m = ease(r)
      g.setTransform(size, 0, 0, size, 0, 0)
      g.clearRect(0, 0, w, h)
      g.translate(x, y)
      g.scale(K, K)
      g.shadowColor = tint
      g.shadowBlur = 12
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.globalAlpha = clamp(t * 12) * clamp((1 - t) * 3.8)
      switch (+id) {
        case 1:
          at(x / K < 225 ? 220 : -220, 40, 1, x / K < 225 ? pi - 0.19 : -0.19, () => {
            g.save()
            g.globalAlpha *= 1 - m
            path('M-39 -104Q20 -82 8 -15L8 15Q20 82 -39 104L-12 67M-39 -104L-12 -67', gold, 4)
            path('M-30 -85Q-55 -37 0 -13L0 13Q-55 37 -30 85', tint, 2.5)
            gem()
            path('M-39 -104L' + (-96 + q * 57) + ' 0L-39 104', white, 1.4)
            g.restore()
            at(-5 + 232 * q, 0, 1, 0, () => {
              path('M-108 0H0L-19 -8L-13 0L-19 8L0 0', white, 3, tint)
              path('M-115 -7L-98 0L-115 7M-106 -7L-89 0L-106 7', tint, 3)
            })
          })
          break
        case 2:
          at(-130, 95, 1, 0.35 + 0.49 * q, () => st(-t * 3))
          for (let k = 0; k < 3; k++)
            at(0, 0, 0.4 + q * 0.55, (k * tau) / 3 + t * 6, () => {
              path('M-124 -7Q-89 -109 8 -92Q-50 -93 -101 9Q-116 26 -124 -7', white, 2, '#5cdfffad')
              circle(96, tint, 2, 0.22, 1.5)
            })
          at(0, 0, 0.25 + a, 0, () => {
            g.scale(1, 0.3)
            circle(87, white, 2)
            circle(105, tint, 4)
          })
          break
        case 3:
          at(-190 + 238 * q, 132 - 152 * q, 1, -0.58, () => {
            path('M-285 0L-45 0', gold, 7)
            path('M-275 0L-45 0', tint, 3)
            path('M-74 -33L-33 -13L51 0L-37 14L-74 33L-43 2Z', gold, 2.4, '#f5fff7')
            path('M-66 -22L25 0L-63 21L-28 0Z', tint, 1.5, '#35837c')
            at(-30, 0, 1.5, 0, gem)
            path('M-140 -24L-63 -21M-121 20L-195 23M-163 -14L-269 -12', white, 1.5)
          })
          for (let j = 0; j < 14; j++)
            at(130 * sin(j * 42 + t * 2), 98 * cos(j * 14 + t * 2), 1, j + t * 7, () =>
              path('M0 0Q-10 -4 0 -16Q12 -4 0 0', white, 0.6, '#ffbddf'),
            )
          break
        case 4:
          at(120, 113, 0.94, -0.6, () => {
            st(t * 5)
            path(
              'M0 -62Q60 -78 27 -149L20 -122L-21 -151L-16 -121L0 -114M29 -100L62 -125L54 -72L42 -98Z',
              gold,
              3,
              '#922d37',
            )
          })
          for (let j = -1; j < 2; j++)
            at(j * 52 + 140 * (1 - q), -319 * (1 - q) + j * 17, j ? 0.7 : 1, 0.44, () => {
              path('M0 -153Q65 17 0 24Q-62 19 0 -153', gold, 2, '#fb5325b0')
              bright(57)
              circle(18, white, 2)
            })
          break
        case 5:
          for (let j = 0; j < 10; j++)
            at(0, 0, 0.45 + 0.88 * a, (j * tau) / 10 + t * 0.8, () => {
              path('M0 10Q-40 -18 0 -100Q35 -12 0 10', gold, 2, '#ff214d9c')
              path('M0 -10Q-18 -22 0 -68Q21 -28 0 -10', white, 1, '#ffa66f')
            })
          bright(38 + 40 * a)
          break
        case 6:
          at(-116, 73, 1, 0.41, () => st(t * 2))
          at(0, 0, 0.1 + 0.9 * a, t * 2.5, () => {
            circle(105, tint, 4)
            circle(98, gold)
            path('M0 -98L85 49H-85ZM0 98L85 -49H-85Z', white, 1.6, '#9278fe66')
            path('M20 -58A60 60 0 1 0 53 33A54 54 0 0 1 20 -58Z', gold, 1.5, white)
            for (let j = 0; j < 6; j++) at(98 * cos((j * pi) / 3), 98 * sin((j * pi) / 3), 0.83, (j * pi) / 3, gem)
          })
          break
        case 7:
          for (let j = 0; j < 3; j++) {
            const k = clamp(t * 4.5 - j * 0.75)
            if (!k) continue
            at(0, 0, 1, [-0.6, 0.78, 3][j], () => {
              path('M-130 0Q-54 -11 ' + (-118 + 270 * k) + ' 0Q-66 10 -130 0', tint, 1.2, white)
              at(-192 + k * 348, 0, 0.83, 0, knife)
            })
          }
          break
        case 8:
          at(0, 80, 1, -1.56 + a * 1.8, () => {
            path('M0 57V-54', gold, 12)
            path('M0 52V-54', '#474789', 7)
            path('M0 -218L18 -153L13 -46H-13L-18 -153Z', gold, 2, '#fff8da')
            path('M0 -192L6 -117L0 -49L-6 -117Z', '#789cfd', 2, '#5582e3')
            path('M-59 -28Q-37 -60 0 -41Q37 -60 59 -28L12 -33L0 -17L-12 -33Z', gold, 3, '#654e60')
            at(0, -41, 1.6, 0, gem)
            circle(172, white, 5, -3.1, -1.45)
          })
          break
      }
      if (r > 0) {
        g.globalAlpha *= 1 - r
        bright(85 + m * 55)
        circle(24 + 105 * m, white, 3 * (1 - r))
        for (const [phi, b, z] of random)
          at(cos(phi) * m * b, sin(phi) * m * b, z / 2, phi, () => {
            path('M-13 0L0 1L6 0L-5 -1Z', tint, 0.5, white)
          })
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  window.weaponFx = weaponFx
})()
