// Original score for Star Harbor. Each bar is rendered to a short stereo
// AudioBuffer ahead of its downbeat. No samples, fetches, or worklet URLs.
;(() => {
  'use strict'
  const rate = 24000,
    tableSize = 16384,
    mask = tableSize - 1
  const wave = Float32Array.from({ length: tableSize }, (_, i) => Math.sin((2 * Math.PI * i) / tableSize))
  const hz = (key) => 440 * 2 ** ((key - 69) / 12)
  const { round, min, max, sqrt, exp, abs } = Math
  const clamp = (x) => min(1, max(0, x))
  const level = (n, prior) => (Number.isFinite(n) ? clamp(n) : prior)
  // Chord tones use MIDI pitches. The first pitch is a separate bass line.
  const chords = {
    d: [38, 53, 57, 60, 64],
    d6: [38, 53, 57, 59, 62],
    f: [41, 52, 57, 60, 65],
    c: [36, 52, 55, 60, 62],
    ce: [40, 55, 60, 62, 64],
    g: [43, 50, 55, 59, 64],
    ag: [43, 52, 57, 60, 64],
    as: [33, 52, 57, 62, 67],
    e: [40, 52, 56, 59, 63],
    eb: [35, 52, 56, 59, 66],
    fs: [42, 52, 57, 61, 66],
    A: [45, 52, 56, 61, 64],
    b: [35, 51, 57, 59, 66],
    bs: [35, 52, 57, 61, 66],
    cs: [37, 52, 56, 59, 64],
    ac: [37, 52, 57, 59, 64],
    D: [38, 54, 57, 62, 64],
    gb: [35, 50, 55, 57, 62],
    em: [40, 50, 55, 59, 64],
    bm: [35, 54, 57, 62, 66],
    cd: [38, 52, 55, 60, 64],
    am: [45, 52, 57, 60, 67],
    df: [42, 50, 57, 62, 64],
    es: [40, 52, 57, 59, 64],
    B: [35, 51, 54, 57, 62],
    cm: [36, 51, 55, 60, 62],
    gs: [43, 55, 57, 62, 64],
    ds: [38, 55, 57, 60, 62],
    gm: [31, 50, 55, 58, 62],
    bb: [34, 50, 53, 57, 62],
    ef: [39, 51, 55, 58, 62],
  }
  // The lead is written on an eighth-note grid. Empty places let a note
  // ring out. There is a new answering phrase on the second pass.
  const pieces = {
    bow: {
      bpm: 76,
      beats: 8,
      voice: 'reed',
      hand: 'harp',
      changes: 'd g f ce d c g as d6 f ag g ce d6 as d',
      lead: [
        [0, 69, 0, 65, 64, 0, 72, 69],
        [67, 0, 0, 0, 0, 62, 0, 64],
        [65, 0, 0, 69, 72, 0, 76],
        [74, 0, 0, 0, 67],
        [69, 0, 65, 0, 64, 0, 62],
        [0, 60, 0, 64, 67],
        [0, 71, 69, 67, 0, 0, 62],
        [],
        [0, 69, 0, 74, 71, 0, 69],
        [72, 0, 0, 76, 0, 72, 69],
        [67, 0, 64, 0, 0, 60, 62],
        [59, 0, 0, 0, 0, 67],
        [64, 0, 67, 0, 72, 0, 71],
        [69, 0, 0, 65, 64, 0, 62],
        [0, 64, 0, 0, 67, 0, 69],
        [62],
      ],
    },
    tide: {
      bpm: 82,
      beats: 6,
      voice: 'glass',
      hand: 'felt',
      changes: 'A eb cs bs A e fs b e ac fs A cs eb bs e',
      lead: [
        [64, 0, 73, 69, 0, 64],
        [66, 0, 0, 0, 0, 68],
        [71, 0, 0, 68, 0, 64],
        [61],
        [64, 0, 73, 76, 0, 73],
        [71, 0, 0, 68, 0, 0],
        [69, 0, 0, 64, 66],
        [],
        [0, 59, 64, 68, 0, 71],
        [73, 0, 0, 69, 0, 64],
        [66, 0, 69, 73, 0, 76],
        [68, 0, 0, 0, 69],
        [68, 0, 0, 64, 0, 61],
        [59, 0, 0, 66, 0, 68],
        [64, 0, 61, 59, 0, 66],
        [64],
      ],
    },
    fox: {
      bpm: 100,
      beats: 7,
      voice: 'lute',
      hand: 'harp',
      changes: 'gs am g em c gb ds gs em bm c am gb D cd g',
      lead: [
        [74, 0, 67, 71, 0, 69, 67],
        [64, 0, 0, 0, 72, 69],
        [71, 0, 67, 62, 0, 0, 67],
        [64, 0, 0, 0, 0, 59],
        [60, 0, 64, 67, 0, 72, 74],
        [71, 0, 0, 62, 64, 67],
        [69, 0, 67, 0, 0, 62],
        [],
        [71, 0, 64, 67, 0, 71, 74],
        [78, 0, 0, 74, 0, 0, 71],
        [72, 0, 67, 64, 67],
        [69, 0, 0, 0, 64, 60],
        [62, 0, 67, 71, 0, 0, 74],
        [69, 0, 66, 62, 0, 69],
        [67, 0, 64, 60, 62, 64],
        [67],
      ],
    },
    road: {
      bpm: 96,
      beats: 6,
      voice: 'horn',
      hand: 'harp',
      changes: 'D gs em D bm g as D g df c g em as D gs',
      lead: [
        [62, 0, 69, 0, 66, 64],
        [67, 0, 0, 62, 0, 0],
        [64, 0, 67, 71, 0, 69],
        [66],
        [0, 59, 62, 66, 0, 71],
        [74, 0, 0, 71, 69, 67],
        [69, 0, 64, 0, 0, 62],
        [],
        [67, 0, 74, 76, 0, 71],
        [69, 0, 66, 62],
        [64, 0, 67, 72, 0, 74],
        [71, 0, 0, 67, 62],
        [64, 0, 59, 62, 0, 67],
        [69, 0, 0, 64, 0, 69],
        [66, 0, 64, 62],
        [],
      ],
    },
    duel: {
      bpm: 98,
      beats: 8,
      voice: 'horn',
      hand: 'lute',
      changes: 'em c es bm em gb am B em D c as em c bm es',
      lead: [
        [0, 0, 59, 0, 64, 0, 0, 66],
        [67, 0, 0, 64],
        [],
        [0, 62, 0, 59, 0, 0, 54],
        [55, 0, 59, 64, 0, 0, 59],
        [62],
        [0, 0, 57, 0, 60, 0, 64],
        [],
        [67, 0, 0, 66, 64, 0, 59],
        [0, 62, 0, 0, 57],
        [60, 0, 0, 55, 0, 59, 60],
        [57],
        [59, 0, 64, 0, 67, 0, 0, 71],
        [72, 0, 0, 67, 0, 0, 64],
        [62, 0, 59, 0, 0, 54, 59],
        [],
      ],
    },
    chief: {
      bpm: 111,
      beats: 10,
      voice: 'horn',
      hand: 'lute',
      changes: 'gm ef gm cm bb ef cm ds gm bb ef cm gm ef ds gm',
      lead: [
        [55, 0, 0, 0, 62, 0, 58, 0, 53],
        [51, 0, 0, 0, 55, 0, 0, 0, 58],
        [62, 0, 0, 55, 0, 0, 0, 0, 53],
        [],
        [50, 0, 0, 57, 0, 58, 62, 0, 0, 65],
        [67, 0, 0, 63, 0, 0, 58],
        [60, 0, 0, 55, 0, 0, 51, 0, 55],
        [],
        [67, 0, 62, 0, 0, 58, 0, 0, 62],
        [65, 0, 0, 62, 0, 0, 58],
        [0, 0, 63, 0, 62, 0, 0, 0, 58],
        [55],
        [50, 0, 55, 0, 62, 0, 0, 0, 67],
        [63, 0, 0, 58, 0, 0, 55],
        [57, 0, 60, 0, 62, 0, 0, 0, 55],
        [],
      ],
    },
    ink: {
      bpm: 70,
      beats: 6,
      voice: 'glass',
      hand: 'harp',
      changes: 'g em c ds gb c am gs',
      lead: [[0, 0, 74, 71, 0, 67], [64], [], [0, 0, 69, 0, 67], [62, 0, 0, 71], [72, 0, 0, 67, 64], [69, 0, 64], []],
    },
  }
  for (const p of Object.values(pieces)) p.changes = p.changes.split(' ')

  // Regional instrumentation follows the same three campaign themes.
  // A change of chapter changes the orchestration, never a hand or round.
  const regions = [
    null,
    { shift: 0 }, // harbor
    { shift: 2, wind: 'reed', pluck: 'felt', space: 0.23 }, // salt bay
    { shift: 5, wind: 'lute', pluck: 'harp' }, // mountain pass
    { shift: -2, pluck: 'felt', space: 0.2 }, // clock tower
    { shift: 3, space: 0.22 }, // sun court
    { shift: 0, space: 0.18 }, // last letter
  ]
  function selection(mode, hero, detail) {
    if (mode === 'film' || mode === 'video') return ''
    const region =
      Number.isInteger(detail?.chapter) && regions[detail.chapter] && detail.chapter !== 1 ? ':' + detail.chapter : ''
    if (detail === 'boss' || detail?.boss || mode === 'boss') return 'chief' + region
    if (['battle', 'practice', 'assist', 'fight'].includes(mode) || detail === 'battle' || detail?.battle)
      return 'duel' + region
    if (['frontier', 'campaign', 'map', 'prep'].includes(mode)) return 'road' + region
    if (['summon', 'ritual'].includes(mode)) return 'ink'
    const theme = ['', 'bow', 'tide', 'fox'][hero] || 'bow'
    return theme + (['afterhours', 'tryst', 'read', 'end','concert'].includes(mode) ? '-soft' : '')
  }

  // Attack, exponential decay, end release (seconds), overtone balance,
  // and the slight detuning of the second string or air column.
  const colors = {
    harp: [0.005, 0.62, 0.18, 0.4, 0.18, 0.047, 0.0012],
    felt: [0.011, 0.83, 0.24, 0.22, 0.083, 0.02, 0.0008],
    lute: [0.003, 0.31, 0.092, 0.47, 0.26, 0.13, 0.0024],
    glass: [0.009, 0.66, 0.3, 0.23, 0.031, 0.145, 0.0026],
    reed: [0.079, 2, 0.23, 0.112, 0.165, 0.023, 0.0006],
    horn: [0.071, 1.8, 0.22, 0.45, 0.19, 0.073, 0.0014],
    silk: [0.25, 4, 0.56, 0.18, 0.115, 0.041, 0.0026],
    bass: [0.032, 1.6, 0.25, 0.28, 0.142, 0.025, 0.0005],
  }
  function canvas(ctx, seconds) {
    const buf = ctx.createBuffer(2, Math.ceil(rate * seconds), rate)
    const l = buf.getChannelData(0),
      r = buf.getChannelData(1)
    let seed = 58203
    function note(kind, key, time, duration, strength, pan = 0) {
      const [attack, decay, release, h2, h3, h4, detune] = colors[kind]
      const start = round(time * rate),
        end = min(buf.length - start, round(duration * rate))
      const rise = 1 / min(attack * rate, end * 0.31),
        fall = 1 / min(release * rate, end * 0.46)
      const speed = (hz(key) * tableSize) / rate
      const sustain = exp(-1 / (rate * decay)),
        color = exp(-1 / (rate * (kind === 'silk' ? 0.85 : 0.22)))
      const gain = strength / (1 + 0.45 * (h2 + h3 + h4))
      const L = gain * sqrt(0.5 - pan * 0.44),
        R = gain * sqrt(0.5 + pan * 0.44)
      const slow = kind === 'reed' || kind === 'horn' || kind === 'silk'
      let amp = 1,
        edge = 1,
        phase = 0
      for (let i = 0; i < end; i++) {
        const env = min(1, i * rise, (end - i - 1) * fall)
        const flutter = wave[(i * 3.25) & mask]
        phase += speed * (slow ? 1 + 0.0024 * flutter * (1 - edge) : 1 + 0.002 * edge)
        const tone =
          wave[phase & mask] * 0.86 +
          wave[(phase * (1 + detune)) & mask] * 0.14 +
          (0.34 + 0.66 * edge) *
            (h2 * wave[(phase * (2 + detune)) & mask] +
              h3 * wave[(phase * 3.004) & mask] +
              h4 * wave[(phase * (kind === 'glass' ? 4.19 : 4.008)) & mask])
        const v = tone * amp * env * (2 - env)
        l[start + i] += v * L
        r[start + i] += v * R
        amp *= sustain
        edge *= color
      }
    }
    function drum(time, gain, base = 63) {
      const start = round(time * rate),
        n = min(buf.length - start, round(rate * 0.48))
      let phase = 0,
        amp = 1,
        sweep = 1
      for (let i = 0; i < n; i++) {
        phase += (tableSize / rate) * (base + 94 * sweep)
        const v = (wave[phase & mask] + 0.17 * wave[(phase * 2) & mask]) * amp * min(1, i / 68) * gain
        l[start + i] += v
        r[start + i] += v
        amp *= 0.9995
        sweep *= 0.9984
      }
    }
    function breath(time, duration, gain, pan = 0) {
      const start = round(time * rate),
        n = min(buf.length - start, round(duration * rate))
      let color = 0,
        body = 0
      for (let i = 0; i < n; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        color += 0.51 * (seed / 2147483648 - 1 - color)
        body += 0.23 * (color - body)
        const t = i / n
        const v = (color - body) * min(1, t * 10) * (1 - t) * (1 - t) * gain
        l[start + i] += v * (1 - pan * 0.6)
        r[start + i] += v * (1 + pan * 0.6)
      }
    }
    // Four diffuse reflections with independent path lengths. Each return is
    // low-pass filtered. The feedback matrix sends a little to the other ear.
    function finish(room, limit) {
      const delay = [809, 1031, 1453, 1871].map((n) => new Float32Array(n))
      const [a, b, c, d] = delay
      let A = 0,
        B = 0,
        C = 0,
        D = 0,
        peak = 0
      for (let i = 0; i < buf.length; i++) {
        const j = i % a.length,
          k = i % b.length,
          m = i % c.length,
          n = i % d.length
        A += 0.43 * (a[j] - A)
        B += 0.47 * (b[k] - B)
        C += 0.37 * (c[m] - C)
        D += 0.4 * (d[n] - D)
        const sum = (A + B + C + D) * 0.5
        a[j] = l[i] + 0.56 * (sum - A)
        b[k] = r[i] + 0.56 * (sum - B)
        c[m] = r[i] + 0.55 * (sum - C)
        d[n] = l[i] + 0.55 * (sum - D)
        l[i] += room * (A + 0.67 * C)
        r[i] += room * (B + 0.67 * D)
        peak = max(peak, abs(l[i]), abs(r[i]))
      }
      const trim = min(1, limit / peak)
      for (let i = 0; i < buf.length; i++) {
        const scale = trim * min(1, (buf.length - i - 1) / 680)
        l[i] *= scale
        r[i] *= scale
      }
      return buf
    }
    return { note, drum, breath, finish, l, r }
  }
  function measure(ctx, key, number) {
    const [motif, zone] = key.split(':')
    const region = regions[+zone] || regions[1]
    const [name, soft] = motif.split('-')
    const { bpm, beats, changes, hand, voice, lead } = pieces[name]
    const bar = number % changes.length
    const turn = Math.floor(number / changes.length) % 2
    const chord = chords[changes[bar]]
    const chief = name === 'chief',
      duel = chief || name === 'duel',
      march = name === 'road'
    const slot = (30 / bpm) * (soft ? 1.13 : 1)
    const length = slot * beats
    const air = name === 'tide' || name === 'ink'
    const gain = soft ? 0.77 : name === 'ink' ? 0.7 : chief ? 1.18 : duel ? 1.09 : 1
    const out = canvas(ctx, length + 1.36)
    const play = (color, pitch, beat, count, amp, pan = 0) =>
      out.note(color, pitch + region.shift, beat * slot, count * slot, amp * gain, pan)
    const bass = chord[0]
    const leadTone = soft && voice !== 'reed' ? 'felt' : march && region.wind ? region.wind : voice
    const lift = name === 'fox' ? 3 : Math.floor(beats / 2)
    play('bass', bass, 0, duel ? 2.12 : lift + 1.35, 0.043)
    if (duel || march || bar % 2 === 1) play('bass', duel ? bass : bass + 7, lift, duel ? 1.72 : 2.48, 0.026)
    for (let i = 1; i <= 3; i++)
      play('silk', chord[i], 0.019 * i, beats + 1.48, duel ? 0.015 : 0.019, [-0.25, -0.66, 0.17, 0.55][i])
    const pattern = chief
      ? [1, 0, 3, 1, 0, 2, 0, 4, 1, 2]
      : duel
        ? [1, 0, 3, 2, 0, 1, 4, 0]
        : name === 'fox'
          ? [1, 0, 3, 2, 0, 4, 0]
          : beats === 6
            ? [1, 2, 4, 0, 3, 2]
            : [1, 0, 3, 4, 0, 2, 0, 3]
    for (let i = 0; i < beats; i++) {
      const ix = pattern[i]
      if (!ix || (soft && i === beats - 1) || (bar % 4 === 3 && i >= beats - 2)) continue
      const pitch = chord[ix] + (turn && ix === 3 && !duel ? 12 : 0)
      play(
        soft ? 'felt' : region.pluck || hand,
        pitch,
        i + (i % 2 ? 0.055 : 0.015),
        duel ? 1.48 : 3.25,
        (i === 0 ? 0.034 : 0.023) * (1 + (((number * 13 + i * 17) % 11) - 5) * 0.033),
        i % 2 ? 0.48 : -0.4
      )
    }
    const notes = lead[bar]
    for (let i = 0; i < notes.length; i++) {
      if (!notes[i]) continue
      let span = 1
      while (i + span < beats && !notes[i + span]) span++
      const length = voice === 'lute' ? 2.3 : air ? 4 : span + 0.33
      const tone = turn && bar % 4 === 2 && !duel ? 'felt' : leadTone
      play(
        tone,
        notes[i],
        i + 0.032,
        min(beats - i + 1.4, length),
        (duel ? 0.043 : air ? 0.053 : 0.05) * (i === 0 ? 1 : 0.88),
        air ? 0.15 : -0.1
      )
    }
    if ((bar % 4 === 3 || (turn && bar % 2 === 1)) && !duel) {
      play(soft ? 'harp' : 'glass', chord[2] + 12, beats - 2.45, 2.95, 0.022, 0.4)
      if (!soft) play('felt', chord[1] + 12, beats - 1.5, 2.25, 0.019, -0.32)
    }
    if (duel || march) {
      out.drum(0, chief ? 0.058 : 0.042, chief ? 56 : 67)
      out.drum(lift * slot, chief ? 0.044 : 0.027, 76)
      if (chief) out.drum(8 * slot, 0.033, 61)
      out.breath((lift - 0.02) * slot, 0.153, 0.047, -0.18)
      if (duel && bar % 4 !== 3) out.breath((beats - 1) * slot, 0.085, 0.034, 0.38)
    }
    if (name === 'fox' && !soft) {
      out.drum(0.03, 0.023, 105)
      out.breath(3 * slot, 0.108, 0.033, 0.48)
      if (bar % 4 === 1) out.breath(5 * slot, 0.081, 0.04, -0.28)
    }
    if (zone === '2' && bar % 2 === 0) {
      play('glass', chord[2] + 12, 1.5, 2.8, 0.019, 0.55)
      play('glass', chord[1] + 12, beats - 1.5, 2.5, 0.022, -0.42)
    } else if (zone === '3') {
      play('lute', chord[3], 1.5, 1.8, 0.025, -0.52)
      if (!march) play('lute', chord[2], lift + 0.5, 1.7, 0.026, 0.49)
    } else if (zone === '4') {
      play('glass', chord[1], 0, beats, 0.037, -0.4)
      play('glass', chord[3] + 12, lift, 3.5, 0.021, 0.41)
    } else if (zone === '5') {
      play('silk', chord[4], 0.4, beats, 0.023, 0.4)
      if (bar % 2) play('horn', chord[2], lift, beats - lift + 0.8, 0.028, -0.34)
    } else if (zone === '6') {
      if (bar % 2 === 0) {
        play('felt', chord[2] + 12, 0, 2.6, 0.032, -0.23)
        play('felt', chord[3] + 12, 0.5, 2.6, 0.028, 0.28)
      }
      out.drum((chief ? 6.5 : 1.5) * slot, 0.031, 52)
    }
    return { buffer: out.finish(region.space || (soft ? 0.21 : duel ? 0.105 : 0.165), 0.24), length }
  }

  // Contact sounds use the same stereo buffer, room and peak trim as the score.
  // Clip duration is in seconds. Layer offsets and spans are in milliseconds.
  // Pan runs from -1 to +1. Brush crest is the fractional time of peak force.
  function foley(seconds, room, draw) {
    return (ctx) => {
      const { l, r, finish } = canvas(ctx, seconds)
      const frames = (ms) => round((rate / 1000) * ms)
      const pole = (frequency) => 1 - exp(-2 * Math.PI * frequency / rate)
      let seed = 438779
      // A damped resonant mode. A short pitch bend gives a stretched string,
      // steel or a bubble a different attack from a sustained musical note.
      function ring(delay, span, from, to, gain, pan = 0, attack = 3) {
        const start = frames(delay), n = min(frames(span), l.length - start)
        const left = gain * sqrt(1 - pan * 0.82), right = gain * sqrt(1 + pan * 0.82)
        const rise = 1 / frames(attack), decay = exp(-4.5 / n), relax = exp(-8 / n)
        const pitch = to * tableSize / rate
        let bend = (from - to) * tableSize / rate, phase = 0, amp = 1
        for (let i = 0; i < n; i++) {
          const env = min(1, i * rise, (n - i - 1) / 145)
          const v = wave[phase & mask] * amp * env * env * (3 - 2 * env)
          l[start + i] += v * left
          r[start + i] += v * right
          phase += pitch + bend
          bend *= relax
          amp *= decay
        }
      }
      // A moving band of friction. Two low-pass stages soften the noise;
      // the slower one follows the body so the gust stays clear of the bass.
      function brush(delay, span, from, to, gain, startPan, endPan, crest) {
        const start = frames(delay), n = min(frames(span), l.length - start)
        const rise = 1 / (n * crest), fall = 1 / (n * (1 - crest))
        let k = pole(from), pan = startPan * 0.62, x = 0, y = 0, body = 0
        const drift = (pole(to) - k) / n, sweep = (endPan - startPan) * 0.62 / n
        for (let i = 0; i < n; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          x += k * (seed / 2147483648 - 1 - x)
          y += k * (x - y)
          body += k * 0.23 * (y - body)
          const env = min(i * rise, (n - i - 1) * fall)
          const v = (y - body) * gain * env * env * (3 - 2 * env)
          l[start + i] += v * (1 - pan)
          r[start + i] += v * (1 + pan)
          k += drift
          pan += sweep
        }
      }
      draw(ring, brush)
      return finish(room, 0.25)
    }
  }

  // In the summoning ritual the wax seal breaks before the constellation
  // ignites. Each reveal has a different contour and register.
  const cues = {
    tap: [0.16, [72, 65], 'felt', 0.043, 0.049],
    page: [0.18, [62], 'lute', 0.03, 0.05],
    hit: [0.56, [40, 35], 'lute', 0.077, 0.042],
    magic: [0.93, [69, 76, 71, 81], 'glass', 0.063, 0.067],
    win: [1.78, [62, 69, 74, 78, 76, 81], 'harp', 0.082, 0.108],
    letter: [0.64, [55, 62], 'felt', 0.061, 0.14],
    seal: [0.79, [50, 69, 76], 'lute', 0.068, 0.065],
    shimmer: [1.04, [71, 79, 74, 81, 86], 'glass', 0.054, 0.077],
    corona: [1.37, [55, 67, 78, 74, 79, 83, 86], 'glass', 0.071, 0.071],
    SR: [0.95, [67, 74, 71], 'harp', 0.078, 0.117],
    SSR: [1.44, [59, 66, 71, 78, 74, 83], 'glass', 0.079, 0.099],
    UR: [2.02, [50, 62, 69, 78, 74, 81, 86], 'harp', 0.088, 0.103],
    tide0: [0.74, [64], 'glass', 0.095, 0.36],
    tide1: [0.74, [69], 'glass', 0.095, 0.36],
    tide2: [0.74, [73], 'glass', 0.095, 0.36],
    tideDemo0: [1.8, [64, 73, 69, 64], 'glass', 0.095, 0.36],
    tideDemo1: [1.8, [73, 64, 69, 73], 'glass', 0.095, 0.36],
    duet121: [1.95, [62,69,73,76,81,78], 'harp', .064, .165],
    duet122: [1.95, [81,78,76,69,73,74], 'glass', .055, .165],
    duet131: [1.8, [64,71,74,76,79,83], 'harp', .063, .142],
    duet133: [1.8, [83,86,83,79,74,76], 'lute', .078, .142],
    duet232: [2.02, [67,71,74,78,81,83], 'glass', .053, .184],
    duet233: [2.02, [74,76,79,86,83,79], 'lute', .077, .184],
    // 紫弦 · 弦振在左，箭羽破风后在右侧落靶。
    weapon1: foley(0.555, 0.105, (ring, brush) => {
      ring(0, 385, 488, 319, 0.063, -0.41, 2.3)
      ring(0, 251, 842, 640, 0.034, -0.37, 2.3)
      ring(1, 196, 1293, 965, 0.024, -0.42, 2)
      ring(38, 265, 331, 316, 0.019, -0.34, 7)
      brush(1, 156, 4000, 1170, 0.105, -0.7, 0.85, 0.33)
      brush(32, 144, 2100, 540, 0.071, -0.2, 0.72, 0.39)
      brush(54, 46, 1900, 690, 0.112, 0.41, 0.52, 0.1)
      ring(56, 195, 236, 146, 0.094, 0.42)
      ring(61, 270, 192, 103, 0.064, 0.25, 4.5)
    }),
    // 璃歌 · 杖端入水，气泡由大到小，伴随反向的回流。
    weapon2: foley(0.63, 0.15, (ring, brush) => {
      ring(0, 340, 171, 77, 0.121, -0.24, 6)
      brush(0, 296, 740, 2700, 0.119, -0.52, 0.58, 0.18)
      brush(13, 438, 2300, 442, 0.093, 0.55, -0.5, 0.19)
      ring(12, 178, 278, 432, 0.062, -0.48, 4)
      ring(57, 128, 439, 693, 0.049, 0.45, 2.6)
      ring(111, 130, 666, 1036, 0.037, 0.54, 2.2)
      ring(167, 126, 476, 814, 0.038, -0.36)
      ring(246, 103, 902, 1321, 0.026, 0.43)
      ring(92, 465, 604, 621, 0.021, -0.24, 24)
    }),
    // 绯雪 · 先扫枪，随后的两枚铃铛错开。
    weapon3: foley(0.695, 0.14, (ring, brush) => {
      ring(0, 195, 473, 265, 0.088, 0.28, 2)
      ring(0, 310, 197, 101, 0.097, 0.3)
      brush(0, 124, 1350, 4850, 0.105, 0.72, -0.55, 0.33)
      brush(5, 76, 3600, 850, 0.131, 0.12, -0.45, 0.07)
      ring(36, 590, 1777, 1768, 0.027, -0.51, 1.8)
      ring(37, 392, 2825, 2821, 0.012, -0.59, 2.3)
      ring(72, 596, 1290, 1286, 0.035, -0.17, 2.1)
      ring(74, 460, 2018, 2013, 0.018, 0.17, 2.1)
      ring(134, 402, 2191, 2186, 0.016, 0.35, 2.8)
    }),
    // 焰姬 · 龙炎深处的低吼和零散的爆裂声。
    weapon4: foley(0.645, 0.105, (ring, brush) => {
      ring(0, 512, 139, 58, 0.101, -0.15, 6)
      ring(5, 398, 235, 92, 0.054, -0.17, 5)
      ring(0, 174, 331, 188, 0.039, 0.29, 4)
      brush(0, 467, 1450, 246, 0.139, -0.54, 0.7, 0.2)
      brush(8, 302, 2550, 390, 0.107, 0.4, -0.32, 0.14)
      brush(102, 398, 510, 210, 0.106, 0.68, -0.1, 0.16)
      for (const t of [54, 117, 153, 226, 312])
        brush(t, 31, 3180, 877, 0.052, t % 2 ? -0.45 : 0.42, 0, 0.13)
    }),
    // 绛雪 · 合掌、按印，再溅出两点短促的火星。
    weapon5: foley(0.41, 0.083, (ring, brush) => {
      ring(0, 210, 282, 152, 0.113, -0.12, 2.3)
      ring(0, 99, 562, 322, 0.061, 0.25, 1.9)
      brush(0, 66, 3450, 1250, 0.149, -0.57, 0.27, 0.08)
      brush(29, 198, 1810, 415, 0.137, 0.36, -0.41, 0.14)
      ring(36, 208, 183, 88, 0.096, 0.39, 4.4)
      brush(105, 35, 4800, 840, 0.071, -0.39, 0.1, 0.11)
      brush(140, 24, 3800, 880, 0.063, 0.37, 0.2, 0.14)
    }),
    // 瑶光 · 镜面泛音，两次偏离原频率的反射分落左右。
    weapon6: foley(0.73, 0.18, (ring, brush) => {
      ring(0, 258, 226, 129, 0.072, 0, 4)
      ring(0, 487, 741, 695, 0.059, -0.12, 4.2)
      ring(0, 565, 1086, 1042, 0.037, 0.18, 5.1)
      ring(0, 380, 2416, 2420, 0.015, 0.24, 4.2)
      brush(0, 207, 1400, 3820, 0.051, -0.39, 0.42, 0.2)
      brush(40, 305, 4100, 810, 0.036, 0.47, -0.56, 0.27)
      ring(24, 620, 708, 700, 0.023, 0.29, 10)
      ring(7, 407, 1850, 1841, 0.016, -0.18, 7)
      ring(96, 550, 692, 687, 0.035, 0.65, 6.6)
      ring(213, 455, 1032, 1041, 0.028, -0.65, 4.7)
    }),
    // 夜莺 · 左手横切，右手补刺，同一个缓存里精确错开两击。
    weapon7: foley(0.462, 0.078, (ring, brush) => {
      brush(0, 94, 3540, 1340, 0.123, -0.78, 0.08, 0.18)
      ring(0, 121, 536, 297, 0.061, -0.39, 1.9)
      ring(4, 117, 1104, 735, 0.034, -0.34, 1.7)
      ring(1, 124, 259, 149, 0.058, -0.4, 2.5)
      ring(3, 118, 1660, 1446, 0.015, -0.47, 2)
      brush(104, 123, 2050, 4600, 0.11, 0.74, -0.13, 0.16)
      ring(109, 207, 396, 217, 0.084, 0.37, 2.4)
      ring(109, 182, 1276, 938, 0.032, 0.46, 2.8)
      ring(120, 143, 257, 94, 0.051, 0.3, 3.6)
      ring(112, 248, 1511, 1485, 0.019, 0.37)
    }),
    // 艾琳 · 重剑格挡，宽刃擦过后留下低频金属余振。
    weapon8: foley(0.65, 0.145, (ring, brush) => {
      ring(0, 437, 146, 68, 0.099, -0.24, 4)
      ring(0, 501, 220, 164, 0.052, -0.18)
      ring(3, 606, 349, 342, 0.041, 0.5, 2.1)
      ring(0, 572, 682, 676, 0.028, 0.4, 1.9)
      ring(0, 486, 1068, 1056, 0.021, -0.6, 1.8)
      ring(3, 568, 1512, 1506, 0.016, 0.36, 2.2)
      ring(4, 320, 2482, 2472, 0.012, 0.35, 2)
      ring(25, 487, 1312, 1280, 0.021, 0.56, 2)
      brush(0, 96, 3950, 1030, 0.125, -0.45, 0.4, 0.12)
      brush(26, 260, 1655, 504, 0.092, 0.73, -0.48, 0.13)
    }),
    // 争牌 · 纸边掠过桌面。确认时另加一声落印。
    draftPick: foley(0.198, 0.047, (ring, brush) => {
      brush(0, 91, 2700, 950, 0.107, -0.43, 0.46, 0.17)
      ring(21, 133, 685, 498, 0.045, 0.21, 1.6)
      ring(20, 129, 323, 270, 0.052, 0.27, 1.9)
      brush(36, 46, 3200, 1030, 0.062, 0.16, 0.38, 0.06)
    }),
    draftLock: foley(0.335, 0.083, (ring, brush) => {
      ring(0, 184, 380, 174, 0.075, -0.09, 1.6)
      brush(0, 77, 2660, 642, 0.127, -0.5, 0.31, 0.08)
      ring(43, 262, 799, 787, 0.049, 0.18, 3.4)
      ring(45, 235, 1199, 1177, 0.027, 0.14, 3.1)
      brush(41, 86, 3210, 1023, 0.07, 0.41, -0.2, 0.13)
    }),
  }
  function effect(ctx, event) {
    if (typeof cues[event] === 'function') return cues[event](ctx)
    const [duration, keys, kind, power, step] = cues[event]
    const { note, drum, breath, finish } = canvas(ctx, duration)
    keys.forEach((key, i) => {
      const t = i * step + (event.startsWith('tide') ? 0.03 : 0)
      note(
        kind,
        key,
        t,
        min(duration - t, step === 0.36 ? (keys.length === 1 ? 0.58 : 0.4) : 1.22),
        power,
        (i % 2 ? 0.29 : -0.3) * (step === 0.36 ? 0.16 : 1)
      )
    })
    if (event.startsWith('duet')) {
      const [first,second,lead]=event.slice(4).split('')
      const reply=lead===first?second:first
      const voice={1:'harp',2:'glass',3:'lute'}[reply]
      const bass=[62,64,67][Number(first+second)===12?0:Number(first+second)===13?1:2]
      ;[0,7,12,7].forEach((offset,i)=>note(voice,bass+offset,i*step*1.5+.056,.83,.046,.45))
      note('silk',bass-12,.088,1.44,.048,-.32)
    }
    if (event === 'page' || event === 'letter') {
      breath(0, 0.16, 0.063, -0.66)
      breath(0.046, 0.119, 0.05, 0.69)
      if (event === 'letter') breath(0.213, 0.285, 0.064, 0.18)
    }
    if (event === 'seal' || event === 'hit') {
      drum(0.001, event === 'seal' ? 0.072 : 0.139, event === 'seal' ? 93 : 53)
      breath(0.012, 0.14, 0.14, 0.15)
    }
    if (event === 'win' || event === 'corona' || event === 'SSR' || event === 'UR') {
      const root = event === 'corona' ? 43 : event === 'SSR' ? 47 : 50
      note('horn', root, 0.03, duration * 0.85, 0.054, -0.06)
      note('silk', root + 19, 0.09, duration * 0.79, 0.049, 0.23)
      if (event === 'UR' || event === 'win') {
        drum(0.005, 0.065)
        note('horn', root + 16, 0.34, duration * 0.62, 0.053, -0.22)
      }
      if (event === 'UR') {
        breath(0.53, 0.77, 0.067, 0.16)
        note('glass', 81, 0.84, 1.15, 0.078, 0.31)
        note('glass', 78, 1.065, 0.92, 0.066, -0.35)
      }
    }
    return finish(event === 'tap' || event === 'page' ? 0.05 : step === 0.36 ? 0.106 : 0.182, 0.32)
  }

  function create() {
    let ctx, musicBus, fxBus, track, front, timer, waitForScene, waitForSleep
    let enabled = true,
      music = 0.7,
      effects = 0.8,
      paused = false,
      dead = false
    let theme = 'bow'
    const listeners = window.document
    const fxCache = new Map()
    const positions = new Map()
    const sources = new Set()
    const silent = () => !enabled || paused || listeners?.hidden || !theme || !(music || effects)

    function bus(destination, volume) {
      const node = ctx.createGain()
      node.gain.value = volume
      node.connect(destination)
      return { node, from: volume, to: volume, t: 0, end: 0, users: 0 }
    }
    // Evaluate the old ramp before replacing it. A second switch during a
    // crossfade starts from the audible level, not the previous target.
    function fade(h, to, seconds) {
      if (h.to === to) return
      const now = ctx.currentTime
      const k = now >= h.end ? 1 : clamp((now - h.t) / (h.end - h.t))
      h.from += (h.to - h.from) * k
      h.t = now
      h.end = now + seconds
      h.to = to
      const a = h.node.gain
      a.cancelScheduledValues(now)
      a.setValueAtTime(h.from, now)
      a.linearRampToValueAtTime(to, h.end)
    }
    function launch(buffer, target, time) {
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(target.node)
      sources.add(src)
      target.users++
      src.onended = () => {
        src.disconnect()
        sources.delete(src)
        target.users--
        if (!target.users && target !== track?.bus) target.node.disconnect()
      }
      src.start(time)
      return src
    }
    function tail(t, duration) {
      if (!t) return
      if (!t.bus.users) return t.bus.node.disconnect()
      fade(t.bus, 0, duration)
      for (const src of t.notes) if (sources.has(src)) src.stop(ctx.currentTime + duration + 0.005)
    }
    function clearTrack(duration) {
      clearTimeout(timer)
      clearTimeout(waitForScene)
      timer = waitForScene = null
      if (!track) return
      positions.set(track.theme, track.bar)
      tail(track, duration)
      track = null
    }
    function fill() {
      timer = null
      if (!track || dead) return
      // A browser can interrupt an AudioContext while wall-clock timers
      // continue. Never queue extra bars against a stopped audio clock.
      if (ctx.state !== 'running' || track.next - ctx.currentTime > 0.47) {
        timer = setTimeout(fill, 170)
        return
      }
      const bar = measure(ctx, track.theme, track.bar++)
      const time = max(track.next, ctx.currentTime + 0.012)
      track.notes = track.notes.filter((src) => sources.has(src))
      track.notes.push(launch(bar.buffer, track.bus, time))
      track.next = time + bar.length
      timer = setTimeout(fill, max(60, (track.next - ctx.currentTime - 0.42) * 1000))
    }
    function begin() {
      waitForScene = null
      if (dead || silent() || music === 0 || track?.theme === theme) return
      const seconds = track ? 0.52 : 0.27
      clearTrack(seconds)
      track = {
        theme,
        bar: positions.get(theme) || 0,
        next: ctx.currentTime + 0.04,
        bus: bus(musicBus.node, 0),
        notes: [],
      }
      fade(track.bus, 1, seconds)
      fill()
    }
    function cancelCue() {
      if (!front) return
      tail(front, 0.017)
      front = null
    }
    function update() {
      if (dead || !ctx) return
      clearTimeout(waitForSleep)
      const off = silent()
      fade(musicBus, off ? 0 : music, 0.095)
      fade(fxBus, off ? 0 : effects, 0.057)
      if (off || !music) clearTrack(0.098)
      if (off || !effects) cancelCue()
      if (off) {
        // An earlier scene can still be fading out. Release its sources too
        // before suspending the audio clock, even if the video starts mid-fade.
        for (const src of sources) src.stop(ctx.currentTime + 0.105)
        waitForSleep = setTimeout(() => {
          if (!dead && silent() && ctx.state === 'running') {
            ctx
              .suspend()
              ?.then(() => {
                if (!dead && !silent()) update()
              })
              .catch(() => {})
          }
        }, 136)
        return
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume()?.catch(() => {})
      if (music && track?.theme !== theme && !waitForScene) waitForScene = setTimeout(begin, 28)
    }
    function set(values = {}) {
      if (values.enabled !== undefined) enabled = !!values.enabled
      music = level(values.music, music)
      effects = level(values.effects, effects)
      update()
    }
    function scene(mode, id = 1, detail = {}) {
      const next = selection(mode, id, detail)
      if (theme === next) return
      theme = next
      if (front?.event.startsWith('tide')) cancelCue()
      update()
    }
    function pause(value) {
      paused = !!value
      update()
    }
    function play(event = 'tap') {
      if (dead || silent()) return
      if (event === 'tideStop') {
        if (front?.event.startsWith('tide')) cancelCue()
        return
      }
      if (!ctx) {
        const Native = window.AudioContext || window.webkitAudioContext
        if (!Native) return
        try {
          ctx = new Native()
          musicBus = bus(ctx.destination, music)
          fxBus = bus(ctx.destination, effects)
        } catch {
          ctx?.close()?.catch(() => {})
          ctx = null
          return
        }
        update()
      } else if (ctx.state !== 'running') update()
      if (event === 'unlock' || !effects || !Object.hasOwn(cues, event)) return
      const now = ctx.currentTime
      const ui = event === 'tap' || event === 'page'
      const rarity = ['', 'SR', 'SSR', 'UR'].indexOf(event)
      if (front && now < front.end) {
        const age = now - front.at
        if (ui && (!front.ui || age < 0.075)) return
        const followDemo =
          front.event.startsWith('tideDemo') && event.startsWith('tide') && !event.startsWith('tideDemo')
        const promotion = rarity > 0 && rarity > front.rarity
        if (!front.ui && !promotion && !followDemo && age < (front.rarity > 0 ? 0.15 : 0.057)) return
        if (front.event === event && age < 0.075) return
      }
      let buffer = fxCache.get(event)
      if (!buffer) {
        buffer = effect(ctx, event)
        fxCache.set(event, buffer)
      }
      cancelCue()
      const target = bus(fxBus.node, 1)
      const at = ctx.currentTime + 0.002
      const source = launch(buffer, target, at)
      front = { bus: target, notes: [source], event, at, end: at + buffer.duration, ui, rarity }
    }
    function dispose() {
      if (dead) return
      dead = true
      listeners?.removeEventListener('visibilitychange', update)
      clearTimeout(waitForSleep)
      clearTrack(0.02)
      cancelCue()
      for (const src of sources) {
        src.onended = null
        src.disconnect()
      }
      sources.clear()
      fxCache.clear()
      ctx?.close()?.catch(() => {})
    }
    listeners?.addEventListener('visibilitychange', update)
    return { scene, play, set, pause, dispose }
  }
  window.Score = { create }
})()
