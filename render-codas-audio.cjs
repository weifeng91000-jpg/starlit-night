// Offline stereo at 48 kHz. New through-composed cues and foley, generated solely from
// oscillators, filtered noise and short delays. No sound card access or sample library.
const { PI, sin, cos, exp, round, sqrt, max, min, tanh } = Math
const T = PI * 2,
  sr = 48000
const timbres = {
  silk: [
    0.23,
    0.55,
    0.15,
    [
      [1, 0.68],
      [1.0038, 0.32],
      [2, 0.11],
      [3, 0.055],
    ],
  ],
  wood: [
    0.014,
    0.16,
    1.35,
    [
      [1, 0.79],
      [2.002, 0.21],
      [3.009, 0.078],
      [5.07, 0.033],
    ],
  ],
  chime: [
    0.011,
    0.41,
    1.86,
    [
      [1, 0.76],
      [2.003, 0.26],
      [3.017, 0.12],
      [4.15, 0.045],
      [5.358, 0.024],
    ],
  ],
  harp: [
    0.007,
    0.28,
    2.15,
    [
      [1, 0.82],
      [2.01, 0.32],
      [3.007, 0.14],
      [4.012, 0.06],
      [6.03, 0.038],
    ],
  ],
  wind: [
    0.087,
    0.32,
    0.21,
    [
      [1, 0.7],
      [2, 0.095],
      [3, 0.097],
      [4, 0.021],
    ],
  ],
  low: [
    0.054,
    0.42,
    0.59,
    [
      [1, 0.91],
      [2, 0.14],
      [3, 0.058],
    ],
  ],
  click: [
    0.002,
    0.027,
    26,
    [
      [1, 0.7],
      [1.61, 0.4],
      [2.2, 0.18],
      [3.6, 0.07],
    ],
  ],
}
module.exports = function cue(id, seconds) {
  const n = sr * seconds
  const left = new Float32Array(n),
    right = new Float32Array(n)
  let seed = 17651 + id
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1
  function add(at, length, gain, pan, fn) {
    const start = round(sr * at),
      limit = min(n - start, round(sr * length))
    if (start < 0 || limit < 1) return
    const l = gain * sqrt(0.5 - 0.5 * pan),
      r = gain * sqrt(0.5 + 0.5 * pan)
    for (let i = 0; i < limit; i++) {
      const a = fn(i / sr, i / limit)
      left[start + i] += l * a
      right[start + i] += r * a
    }
  }
  function tone(what, midi, at, hold, gain, pan = 0, offset = 0) {
    const [attack, tail, decay, parts] = timbres[what]
    const freq = 440 * 2 ** ((midi - 69) / 12)
    const vib = what === 'wind' || what === 'silk'
    let phase = 0
    const detune = random() * 0.0009
    add(at, hold + tail, gain, pan, (t) => {
      const attackAmp = 1 - exp((-4 * t) / attack)
      const release = max(0, 1 - max(0, t - hold) / tail)
      const bend = offset * exp(-t * 12) + (vib ? 0.0032 * sin(T * t * 5.43) * min(1, t * 3) : 0.003 * exp(-t * 33))
      phase += (T * freq * (1 + detune + bend)) / sr
      let x = 0
      for (let k = 0; k < parts.length; k++) {
        const [ratio, amp] = parts[k]
        x += amp * sin(phase * ratio + k * 0.16) * exp(-decay * t * (1 + 0.31 * k))
      }
      return x * attackAmp * release * release
    })
  }
  function air(at, len, amp, pan, lowPass = 0.15, highPass = 0.01, decay = 0) {
    let lp = 0,
      base = 0
    add(at, len, amp, pan, (t, u) => {
      lp += lowPass * (random() - lp)
      base += highPass * (lp - base)
      return (lp - base) * exp(-decay * t) * sin(PI * u) ** (decay ? 0.39 : 1.36)
    })
  }
  function notes(what, seq, start, step, len, gain, pan) {
    seq.forEach((note, i) => {
      if (note > 0) tone(what, note, start + step * i, len, gain * (1 + 0.09 * random()), pan * (i % 2 ? 1 : -1))
    })
  }
  function chord(t, len, notes) {
    tone('low', notes[0], t, len * 0.92, 0.104)
    notes.slice(1).forEach((note, i) => tone('silk', note, t + 0.021 * i, len + 0.04, 0.044, (i - 1) * 0.51))
  }
  if (id === 1) {
    const changes = [
      [38, 50, 57, 65],
      [34, 50, 58, 65],
      [41, 53, 60, 69],
      [36, 52, 55, 62],
      [31, 50, 58, 65],
      [38, 50, 57, 64],
    ]
    changes.forEach((c, i) => {
      chord(i * 2, 1.96, c)
      const seq = [c[1], c[2], c[3], c[2], c[3] + 3, c[2], c[1] + 12, c[2]]
      // A suspended seventh opens up into the two notes of a bowstring.
      seq[4] = [69, 69, 72, 67, 69, 69][i]
      notes('harp', seq, i * 2 + 0.037, 0.25, 0.72, 0.049, 0.48)
    })
    notes('wood', [69, 0, 72, 74, 77, 0, 76, 72], 0.05, 0.5, 1.25, 0.142, 0.19)
    tone('wind', 69, 0.35, 1.17, 0.068, 0.26)
    tone('wind', 74, 1.86, 1.39, 0.062, 0.12)
    air(0.1, 4, 0.29, 0.32, 0.034, 0.004)
    air(2.35, 1.65, 0.22, -0.48, 0.057, 0.008)
    for (let i = 0; i < 10; i++) {
      const t = 0.13 + i * 0.455 - 0.011 * i * i
      tone('click', 44, t, 0.08, 0.078, 0.35 - 0.071 * i)
      tone('click', 50, t + 0.103, 0.058, 0.049, 0.32 - 0.065 * i)
      air(t, 0.09, 0.08, 0.22 - 0.05 * i, 0.29, 0.06, 16)
    }
    for (const t of [4.34, 4.86]) {
      tone('click', 66, t, 0.06, 0.142, 0.16)
      air(t, 0.07, 0.23, -0.23, 0.61, 0.14, 18)
    }
    notes('wood', [72, 74, 77, 0], 4.05, 0.5, 0.95, 0.131, 0.17)
    for (let i = 0; i < 3; i++) tone('chime', [76, 79, 86][i], 5.91 + i * 0.32, 1.87, 0.123, -0.4 + i * 0.4)
    air(6.9, 1.95, 0.135, 0.12, 0.19, 0.01)
    notes('harp', [82, 81, 77, 74, 69], 7.37, 0.125, 1.31, 0.083, 0.33)
    notes('wood', [74, 0, 77, 79, 76, 74], 8.02, 0.51, 1.4, 0.131, 0.16)
    tone('wind', 65, 8.13, 1.16, 0.078, -0.28)
    tone('wind', 64, 9.65, 1.54, 0.068, -0.28)
    tone('harp', 81, 10.51, 1.13, 0.084, 0.12)
    tone('chime', 86, 10.81, 0.97, 0.053, 0.26)
  } else if (id === 2) {
    const chords = [
      [33, 52, 57, 61],
      [42, 52, 57, 61],
      [38, 50, 57, 64],
      [40, 52, 57, 62],
      [33, 52, 57, 61],
      [38, 50, 57, 64],
      [33, 52, 57, 61],
    ]
    chords.forEach((c, i) => {
      chord(i * 1.68, 1.74, c)
      notes('wood', [c[1], c[2], c[3], c[2]], i * 1.68 + 0.06, 0.42, 1.23, 0.064, 0.38)
    })
    // Both interactive four-note patterns from the shell answer one another.
    const melody = [64, 73, 69, 64],
      reply = [73, 64, 69, 73]
    melody.forEach((key, i) => {
      const start = 0.84 + i * 0.84
      tone('chime', key, start, 1.37, 0.18, -0.38)
      tone('chime', key + 12, start + 0.62, 1.15, 0.067, 0.36)
      air(start, 0.62, 0.086, -0.2, 0.109, 0.022)
    })
    notes('harp', [57, 61, 64, 69, 73, 76, 81], 4.05, 0.21, 1.26, 0.078, 0.39)
    tone('wind', 76, 4.94, 0.83, 0.118, 0.13)
    tone('wind', 74, 5.87, 0.52, 0.121, -0.12)
    tone('wind', 71, 6.38, 0.39, 0.102, -0.22)
    for (let i = 0; i < 4; i++) {
      air(4.33 + i * 1.31, 3.84, 0.47, i % 2 ? -0.72 : 0.68, 0.038, 0.002)
      air(4.73 + i * 1.39, 3.55, 0.066, i % 2 ? 0.64 : -0.68, 0.174, 0.028)
    }
    tone('chime', 81, 6.89, 1.77, 0.116, 0.06, -0.5)
    tone('click', 50, 6.89, 0.09, 0.176, 0.1, 0.32)
    air(6.887, 0.82, 0.33, 0.09, 0.19, 0.041, 4)
    for (let i = 0; i < 8; i++)
      tone('click', 73 + random() * 13, 6.95 + i * 0.069, 0.1, 0.04 + 0.013 * random(), random() * 0.7, -0.32)
    notes('wind', reply, 7.08, 0.84, 0.79, 0.144, 0.17)
    notes('chime', reply, 7.42, 0.84, 1.3, 0.06, 0.4)
    tone('wind', 76, 10.5, 0.78, 0.102, 0.18)
    tone('harp', 69, 10.93, 0.95, 0.098, -0.32)
  } else {
    const chords = [
      [36, 48, 55, 64],
      [33, 48, 57, 64],
      [38, 50, 57, 65],
      [31, 50, 55, 62],
      [36, 52, 55, 64],
      [41, 53, 60, 69],
      [38, 50, 57, 65],
      [36, 52, 55, 64],
    ]
    chords.forEach((c, i) => {
      const t = i * 1.5
      chord(t, 1.48, c)
      notes('harp', [c[1], c[2], c[3], c[2], c[3] + 7, c[2]], t + 0.036, 0.25, 0.7, i < 4 ? 0.079 : 0.049, 0.52)
    })
    notes(
      'wood',
      [67, 72, 74, 76, 0, 72, 69, 72, 0, 76, 79, 0, 77, 76, 74, 69, 0, 72, 67, 0, 69, 67],
      0.068,
      0.25,
      0.58,
      0.117,
      0.17
    )
    for (let i = 0; i < 15; i++) {
      const at = 0.27 + i / (2 * 1.76)
      const amp = 0.053 + i * 0.006
      tone('click', i % 2 ? 55 : 49, at, 0.044, amp, i % 2 ? 0.34 : -0.34)
      air(at, 0.089, amp * 0.78, i % 2 ? 0.27 : -0.32, 0.52, 0.11, 14)
    }
    air(2.91, 0.63, 0.175, 0, 0.23, 0.024)
    tone('chime', 79, 3.33, 0.77, 0.097, 0.32)
    for (const at of [4.95, 6.16, 7.13]) {
      air(at, 0.71, 0.096, -0.29, 0.35, 0.17)
      air(at + 0.29, 0.39, 0.126, 0.27, 0.61, 0.19)
      for (let j = 0; j < 4; j++) air(at + 0.22 + j * 0.069, 0.069, 0.073, 0.28, 0.61, 0.24, 14)
      tone('click', 66, at + 0.72, 0.056, 0.067, 0.24)
    }
    notes('wood', [72, 0, 76, 74, 0, 72, 0, 69, 0, 0, 0, 67], 6.08, 0.25, 0.8, 0.109, 0.18)
    tone('wind', 65, 6.46, 0.87, 0.089, 0.2)
    tone('wind', 69, 7.54, 1.02, 0.079, 0.2)
    tone('click', 40, 9.19, 0.095, 0.32, 0.23, 0.54)
    tone('click', 53, 9.19, 0.094, 0.215, 0.3)
    air(9.183, 0.14, 0.27, 0.28, 0.15, 0.015, 14)
    tone('chime', 81, 9.26, 0.93, 0.088, 0.22)
    notes('wood', [74, 72, 69, 0, 72, 0, 76], 9.11, 0.32, 1.01, 0.113, 0.26)
    tone('chime', 79, 10.57, 1.14, 0.068, -0.31)
  }
  function delay(src, dest, delaySec, feedback, amount) {
    const offset = round(delaySec * sr)
    const buf = new Float32Array(offset)
    let low = 0
    for (let i = 0; i < n; i++) {
      const j = i % offset
      low += 0.31 * (buf[j] - low)
      buf[j] = src[i] + feedback * low
      dest[i] += amount * low
    }
  }
  const a = left.slice(),
    b = right.slice()
  delay(a, right, 0.091, 0.39, 0.12)
  delay(a, left, 0.147, 0.32, 0.114)
  delay(b, left, 0.106, 0.37, 0.136)
  delay(b, right, 0.173, 0.33, 0.099)
  delay(a, right, 0.339, 0.23, 0.072)
  delay(b, left, 0.29, 0.24, 0.065)
  let power = 0
  for (let i = 0; i < n; i++) power += left[i] * left[i] + right[i] * right[i]
  const gain = 0.065 / sqrt(power / (n * 2))
  const pcm = Buffer.alloc(n * 4)
  let peak = 0
  for (let i = 0; i < n; i++) {
    const fade = min(1, i / (0.03 * sr), (n - i) / (0.66 * sr))
    for (let ch = 0; ch < 2; ch++) {
      const sample = 0.73 * tanh(((ch ? right : left)[i] * gain) / 0.73) * fade
      peak = max(peak, Math.abs(sample))
      pcm.writeInt16LE(round(sample * 32767), 4 * i + 2 * ch)
    }
  }
  console.log('after' + id + ' PCM peak ' + (20 * Math.log10(peak)).toFixed(2) + ' dBFS')
  return pcm
}
