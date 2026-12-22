// The rest-pose artwork defines the new bind pose. Envelopes are measured in art
// coordinates. Only labelled vertices follow bones, the scenery stays stationary.
;(() => {
  const outlines = {
    '1-night':
      'M187 36 Q257 -6 325 33 L376 92 Q375 152 405 231 L392 321 L454 346 L468 291 L448 224 L469 198 L509 211 L492 332 L486 360 Q518 438 440 474 L424 559 Q479 632 511 796 L528 943 H158 L208 718 L98 747 L114 699 Q17 656 49 493 Q16 367 137 307 L164 244 L152 169 Z',
    '2-night':
      'M166 60 Q215 -12 295 28 Q395 41 393 151 L404 207 Q464 233 453 321 Q523 388 458 451 L492 494 L486 618 Q558 662 551 755 L551 940 L56 934 L75 792 L4 818 L35 633 L4 557 Q-5 408 98 382 L138 310 L162 199 L137 188 Z',
    '3-night':
      'M184 36 L268 67 L313 2 L369 51 Q455 75 454 186 L497 301 L545 352 L554 490 L505 581 L554 814 V942 H12 L14 640 L111 419 L100 321 L98 278 L164 214 L205 219 L232 209 L207 167 L221 120 Z',
    '1-gala':
      'M146 101 Q224 -21 363 23 Q522 56 513 207 L476 324 L511 446 L572 474 L547 385 L563 337 L646 312 L685 378 L639 400 L748 564 Q834 693 765 812 L720 945 H0 V515 L48 376 Z',
    '1-field':'M220 44L321 62L386 13L495 0L558 26L626 198L684 440L802 626H120L166 478L99 323L181 300L259 148Z',
    '2-field':'M276 98L321 30L453 6L599 39L662 290L801 386L799 626H47L147 479L92 406L204 333L236 186Z',
    '3-field':'M305 0L437 35L523 0L612 94L642 280L826 426L942 626H63L94 431L125 233L242 213L302 157Z',
  }
  const cache = new Map()
  function weights(id, key, box, width, height) {
    const [x, , w, h] = box
    const name = [id, key, x, width, height].join('-')
    if (cache.has(name)) return cache.get(name)
    const mask = document.createElement('canvas')
    mask.width = width + 1
    mask.height = height + 1
    const c = mask.getContext('2d'),
      path = new Path2D(outlines[id + '-' + key])
    c.translate(0.5, 0.5)
    c.scale(width / w, height / h)
    if (key === 'gala') c.translate(459 - x, 0)
    if (key === 'field') c.translate(-x, 0)
    c.fillStyle = 'white'
    c.fill(path)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    // A decreasing series of inset rings avoids a hard seam at the rig boundary.
    c.globalCompositeOperation = 'source-atop'
    const inset = key === 'night' ? 42 : key === 'gala' ? 72 : 65
    for (let i = 16; i > 0; i--) {
      const t = i / 16
      c.lineWidth = t * inset * 2
      const alpha = Math.round(255 * t * t * (3 - 2 * t))
      c.strokeStyle = 'rgb(' + [alpha, alpha, alpha] + ')'
      c.stroke(path)
    }
    const p = c.getImageData(0, 0, width + 1, height + 1).data
    const field = new Float32Array(p.length / 4)
    for (let i = 0; i < field.length; i++) field[i] = ((p[i * 4] / 255) * p[i * 4 + 3]) / 255
    cache.set(name, field)
    return field
  }
  const { clips, hz, lid, faceKeys } = MotionTracks
  const routes = ['nod', 'lean', 'turn', 'wave', 'bow', 'sway']
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
  const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
  function sample(track, time, target) {
    const frame = clamp(time * hz, 0, track.length - 1),
      idx = Math.floor(frame)
    const a = track[idx],
      b = track[Math.min(idx + 1, track.length - 1)],
      t = frame - idx
    for (let i = 0; i < a.length; i++) target[i] = (a[i] + (b[i] - a[i]) * t) * 0.0001
  }
  // Hermite slopes in the local Unity close-eyes clip, evaluated at the retimed lid position.
  function closure(t) {
    const [a, b] = lid,
      d = b[0] - a[0]
    return clamp(
      (a[1] * (1 - smooth(t)) + b[1] * smooth(t) + d * (a[3] * t * (1 - t) ** 2 + b[2] * t * t * (t - 1))) * 0.01,
    )
  }
  function player(id, key, reduced) {
    let now = 0,
      elapsed = 0,
      which = -1,
      iteration = 0,
      text = '',
      targetX = 0,
      targetY = 0
    let gx = 0,
      gy = 0,
      lastLook = -10
    const freq = [1, 0.91, 0.83, 1.01][id]
    const view = new Float64Array(clips.idle[0].length),
      action = new Float64Array(view.length)
    const blended = new Float64Array(view.length)
    const channel = (name) => 21 + faceKeys.indexOf(name)
    const smile = channel('smile'),
      wink = channel('wink'),
      shy = channel('shy'),
      laugh = channel('laugh')
    // Keep the face clock independent from the speed of the body animation.
    let age=0, phase=0, nextBlink=1.35+id*.24
    let seq, speed = 1
    // Smoothly release the previous local lift even if a different target is tapped.
    const previous = {}
    const follow = Array.from({ length: 4 }, () => ({ angle: 0, speed: 0, base: 0 }))
    function trail(i, base, impulse, dt) {
      const spring = follow[i]
      const stiffness = [149, 170, 88, 77][i],
        damping = [13.7, 14, 9.2, 9][i]
      const speed = (base - spring.base) / Math.max(0.008, dt)
      spring.base = base
      for (let rem = dt; rem > 0; rem -= 0.008) {
        const h = Math.min(0.008, rem)
        spring.speed += (impulse - speed * 5.5 - stiffness * spring.angle - damping * spring.speed) * h
        spring.angle += spring.speed * h
      }
      return clamp(spring.angle, -4.5, 4.5)
    }
    function update(dt, write) {
      function set(name, ...values) {
        if (name === 'liftY' || name === 'accentY' || name === 'grip') {
          const state = (previous[name] ??= values.slice())
          const u = 1 - Math.exp(-dt * 14)
          for (let i = 0; i < state.length; i++) state[i] += (values[i] - state[i]) * u
          write(name, ...state)
        } else write(name, ...values)
      }
      now += dt * freq
      elapsed += dt
      const span = (clips.idle.length - 1) / hz
      sample(clips.idle, (now + (id - 1) * 1.37) % span, view)
      const t = elapsed * speed * freq
      if (seq) sample(seq, t, action)
      else action.fill(0)
      const moving = seq ? smooth(t / 0.46) * smooth(((seq.length - 1) / hz - t) / 0.63) : 0
      const mix = 1 - Math.exp(-dt * 12.4)
      for (let i = 0; i < action.length; i++) blended[i] += (action[i] * moving - blended[i]) * mix
      const a = blended,
        v = view
      const side = iteration % 2 ? -1 : 1
      const motion = reduced ? 0.16 : 1,
        idle = reduced ? 0 : 1
      const lean = which === 1,
        reach = which === 3,
        bow = which === 4 || which === 0
      const contact = now - lastLook < 1.65
      gx += ((contact ? targetX : 0) - gx) * (1 - Math.exp(-dt * 4.3))
      gy += ((contact ? targetY : 0) - gy) * (1 - Math.exp(-dt * 4.3))
      // The fitting-room rig can turn in 3D. A single painted view cannot.
      // Transfer only the vertical components that can be seen from this angle.
      const breathing = -v[6] * idle * 36
      const nod = bow ? clamp(-a[4] * 139, 0, 2.36) : lean ? 1.16 * a[shy] : 0
      const shrug = which === 2 ? clamp(-a[4] * 278, 0, 2.15) : 0
      const gain = key === 'field' ? 0.59 : id === 2 ? 0.2 : 1
      const shoulder = breathing - shrug * motion
      const skull = breathing * 0.44 + nod * motion
      const elbow = shoulder * 0.62 + (reach ? clamp(-a[16] * 19, -2.4, 0) * gain * motion : 0)
      const wrist = shoulder * (id === 2 ? 0.07 : 0.3) + (reach ? clamp(-a[13] * 14, -6, 0) * gain * motion : 0)
      const angle = reach ? a[19] * (key === 'field' ? 0.017 : 0.136) * motion * gain : 0
      set('liftY', shoulder, skull, elbow, wrist)
      set('grip', angle, 0)
      const ear = which === 0 ? -2.6 * a[smile] * Math.sin(t * 8.4) * Math.exp(-0.65 * t) : 0
      const belt = which === 5 ? -0.77 * a[laugh] : 0
      set('accentY', ear * motion, belt * motion)
      const [armY, headY, , palmY] = previous.liftY
      const flick = elapsed < 0.65 ? Math.sin((elapsed * Math.PI) / 0.65) * motion : 0
      const pull = (target) => (which === target ? flick : 0)
      set(
        'lag',
        trail(0, headY, 168 * pull(0) + 93 * pull(1), dt),
        trail(1, armY, 141 * pull(2) + 107 * pull(4), dt),
        trail(2, previous.accentY[1], 231 * pull(5), dt),
        trail(3, palmY + previous.grip[0] * 57, 67 * pull(3), dt),
      )
      // Use the controller's blend shape channels as weights, keeping illustrated lashes
      // and lips. Let a blink settle before another expression starts.
      age += dt
      if(age>=nextBlink+.235){
        nextBlink = age + 2.23 + .67*(1+Math.sin(++phase*2.44+id))
      }
      const ms=(age-nextBlink)*1000
      const baseline=window.StarBlink?.beat(ms) ?? (ms<72 ? smooth(ms/72) : smooth((224-ms)/113))
      const closed = reduced ? 0 : baseline
      const react = clamp(a[shy] + a[smile] + a[wink] + a[laugh])
      const tilt = bow ? clamp(a[9] * 1.24) : 0
      const shut = Math.max(closed, tilt * 0.29, (lean ? 0.14 : 0) * a[shy], a[laugh] * 0.2)
      const flutter = closure(smooth((t - 0.31) / 0.14) * smooth((0.81 - t) / 0.19))
      const eyes = lean && id !== 3 ? closure(smooth((t - 0.36) / 0.19) * smooth((1.07 - t) / 0.25)) : 0
      const one = (lean && id === 3) || (reach && id === 3) ? flutter : 0
      const happy = 0.62 * a[smile] + 0.69 * a[laugh] + 0.4 * a[shy] + 0.72 * a[wink]
      set(
        'expression',
        Math.max(shut, eyes, side > 0 ? one : 0),
        Math.max(shut, eyes, side < 0 ? one : 0),
        react * 0.4 + a[shy] * 0.32,
        happy,
      )
      const i = Math.floor(elapsed * 6.1),
        syllable = text[i]
      const talk =
        syllable && !/[，。！？、…\s「」]/.test(syllable) ? Math.sin(Math.PI * (elapsed * 6.1 - i)) ** 2 : 0
      set('voice', talk * (0.32 + (0.34 * ((text.charCodeAt(i) || 0) % 7)) / 6), happy, gx, gy + tilt * 0.86)
      set('clockTime', now * idle)
      set('flash', react * 0.45)
    }
    return {
      update,
      point(x, y) {
        lastLook = now
        targetX = x
        targetY = y
      },
      speak(part, line, n, plan) {
        seq = clips[plan?.clip ?? routes[part]]
        speed = plan?.speed ?? (part === 0 ? 1.56 : part === 1 ? 1.08 : part === 3 ? 1.12 : 1)
        elapsed = 0
        which = part
        iteration = n
        text = line
      },
    }
  }
  window.Retarget = { weights, player }
})()
