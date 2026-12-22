// Original vector illustrations. Gradients belong to individual SVGs so that
// an enemy, its intent card and its entry in the field guide can coexist.
;(() => {
  'use strict'
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const group = (t, s, cls = '') => `<g transform="${t}" class="${cls}">${s}</g>`
  const pair = (s) => s + group('scale(-1,1)', s)
  const at = (x, y, k, s) => group(`translate(${x} ${y}) scale(${k})`, s)
  const spin = (n, content) => many(n, (i) => group(`rotate(${(360 * i) / n})`, content))
  const star = 'M0-17Q2-2 13 0Q2 2 0 17Q-2 2-13 0Q-2-2 0-17Z'
  const glyphs = {
    水: 'M0-14C-3-8-11-1-11 4A11 11 0 0 0 11 4C11-1 4-8 0-14ZM-6 1Q-9 9 2 10Q-5 8-6 1Z',
    火: 'M-2-15Q1-9-5-5L-7-10Q-18 4-5 12Q-9 6-4 2Q-5 6-1 7Q5 3 2-2Q11 6 4 13Q17 7 9-8L7-3Q6-10-2-15Z',
    风: 'M-15-5Q-9-5 3-10C14-14 14-3 6-4C15-4 14-18 2-14Q-9-10-15-5ZM-13 1Q-6 1 4-3C16-8 17 4 8 4C13 3 13-3 5 1Q-6 5-13 1ZM-9 7C-2 10 5 2 8 7Q12 15 0 12C6 13 7 8 2 9Q-4 10-9 7Z',
    月: 'M6-12A13.2 13.2 0 1 0 13 6A11 11 0 0 1 6-12ZM8-8Q9-3 14-2Q9-1 8 4Q7-1 2-2Q7-3 8-8Z',
    光: 'M0-16L3-6L10-10L6-3L16 0L6 3L10 10L3 6L0 16L-3 6L-10 10L-6 3L-16 0L-6-3L-10-10L-3-6Z M0-6L-3 0L0 6L3 0Z',
    crown: 'M-12 6L-15-9L-6-3L0-14L6-3L15-9L12 6ZM-11 8H11V11H-11ZM0-7L-3 0L0 4L3 0Z',
    compass:
      'M0-16L4-4L16 0L4 4L0 16L-4 4L-16 0L-4-4ZM0-6L-4 0L0 6L4 0ZM-11-11L-5-8L-8-5ZM11-11L5-8L8-5ZM11 11L5 8L8 5ZM-11 11L-5 8L-8 5Z',
  }
  const glyph = (e, size = 21) =>
    `<svg class="ft-glyph" width="${size}" height="${size}" viewBox="-17 -17 34 34" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${glyphs[e] || star}"/></svg>`
  const trails = {
    火: '<path d="M-21 4Q-36-22 0-69Q-4-36 15-52Q9-30 24-36Q31 0 12 9Q17-3 7-16Q5-4-4 5Z"/><path fill="#fffdcf" d="M-5 0Q-20-24 0-42Q-4-18 7-20Q14-3-5 0Z"/>',
    风: '<path d="M-14 0Q-41-28 19-84Q-23-24 22 2L4-1Z"/><path d="M-21-3Q-46-34-1-68Q-39-33-21-3Z" fill="#fffdcf"/>',
    水: '<path d="M-13 0Q-44-11-4-71Q-5-38 16-58Q39-18 13 5Q17-15 3-14Q-9-15-13 0Z"/><circle cx="-27" cy="-53" r="5"/><circle cx="28" cy="-39" r="3"/>',
    月: '<path d="M-21-1A40 40 0 1 1 23-64A37 37 0 0 0-21-1Z"/><path fill="#fff5c7" d="M9-52Q10-33 26-33Q10-32 9-14Q8-32-7-33Q8-34 9-52Z"/>',
    光: '<path d="M0-87L7-45L25-34L8-32L14-12L0-20L-14-12L-8-32L-25-34L-7-45Z"/><path fill="#fff" d="M0-68L4-36L0-28L-4-36Z"/>',
  }
  const spell = (
    e,
  ) => `<svg class="ft-spell" viewBox="-96 -96 192 192" aria-hidden="true" fill="currentColor" stroke="#fff5df" stroke-width="1.2" stroke-linejoin="round">
    ${spin(e === '月' ? 3 : e === '光' ? 6 : 4, trails[e])}<path d="${star}" transform="scale(1.5)" fill="white"/>
    <circle r="80" stroke="currentColor" fill="none" stroke-dasharray="28 8 2 4"/>
    </svg>`
  const halo = `<svg class="ft-halo" viewBox="-170 -170 340 340" fill="none" stroke="currentColor" aria-hidden="true"><g>
    <circle r="153" stroke-dasharray=".6 6.08" stroke-width="4"/><circle r="145"/><circle r="140" stroke-width=".7"/>
    <circle r="123" stroke-dasharray="24 5 2 5" stroke-width="1.4"/>
    ${spin(12, '<path d="M0-139Q3-119 24-102Q8-112 0-127Q-8-112-24-102Q-3-119 0-139ZM-6-146L0-157L6-146L0-135Z"/>')}
    ${spin(4, '<path d="M0-169Q3-145 20-145Q3-145 0-112Q-3-145-20-145Q-3-145 0-169" fill="currentColor"/>')}
    </g></svg>`
  const palette = {
    moth: ['#fff1b4', '#ffad56', '#fc5a42', '#ad2842', '#55213a', '#210f2b'],
    shell: ['#ecfaff', '#8cf6ff', '#399dda', '#3159b2', '#232665', '#111039'],
    kite: ['#eaffcf', '#77f7c1', '#14af95', '#126a74', '#163254', '#13132f'],
    mirror: ['#fff3f9', '#d2b6ff', '#8b77fa', '#623eba', '#302361', '#130f2c'],
    knight: ['#fff6dd', '#ffe08c', '#b97744', '#73447c', '#292847', '#17172d'],
    dragon: ['#ffeaea', '#fe9fcb', '#fc4086', '#923a93', '#3c225f', '#130d2b'],
  }
  // Keep a family silhouette while giving recurring foes different plumage,
  // weapons, eyes and relics. Each row ends with the family's crowned form.
  const pigments = {
    2: ['#fff6b5', '#c09764', '#543c53'],
    3: ['#98effb', '#7a98ce', '#525497'],
    4: ['#ffc294', '#f55069', '#b21750'],
    6: ['#ffebdf', '#c197ff', '#8b5dc3'],
    7: ['#adf5ff', '#7d99b7', '#38567f'],
    8: ['#ff9b88', '#a7476e', '#6c3468'],
    9: ['#92fff1', '#488ac3', '#4b419d'],
    11: ['#9ddffa', '#4edca4', '#2d8e9c'],
    12: ['#e5f8ac', '#87b472', '#41726d'],
    13: ['#fff4b8', '#feaf61', '#685252'],
    14: ['#ffae85', '#ea4356', '#813153'],
    16: ['#ffddb0', '#dc8d60', '#784547'],
    17: ['#9bbaff', '#536cff', '#433598'],
    18: ['#d6f2ff', '#a8c2da', '#4b5d90'],
    19: ['#ffafdd', '#cc64c7', '#7635a5'],
    21: ['#e2feff', '#75b3f2', '#3d5687'],
    22: ['#ff9b84', '#cf394e', '#93294c'],
    23: ['#ffb25b', '#e47551', '#92433d'],
    24: ['#bacbed', '#828791', '#475272'],
    26: ['#c8beff', '#b686ee', '#7150c1'],
    27: ['#ffbd69', '#e94f3a', '#a32850'],
    28: ['#f3ffff', '#b4eaff', '#72a6d2'],
    29: ['#9ce3fb', '#699bf8', '#6839ab'],
  }
  let id = 0
  function foe(stage, mini = false, asset) {
    // One idle render costs far less to decode than an entire combat atlas.
    // Keep the original vector glyph for hosts without the asset resolver.
    const portrait = asset?.('form' + stage.id + '.webp')
    if (portrait)
      return `<img class="ft-foe ft-form${mini ? ' ft-mini' : ''}" alt="" draggable="false" src="${portrait}">`
    const uid = 'ftArt' + ++id
    const { art, boss } = stage,
      kind = (stage.id - 1) % 5
    const [shine, , , , dusk, ink] = palette[art]
    const [light, fire, core] = pigments[stage.id] || palette[art].slice(1)
    const paint = (s) => (!s || s === 'none' ? 'none' : s[0] === '#' ? s : `url(#${uid}${s})`)
    const path = (d, f, c, w = 1.6) =>
      `<path d="${d}" fill="${paint(f)}"${c ? ` stroke="${paint(c)}" stroke-width="${w}"` : ''}/>`
    const line = (d, c = 'gold', w) => path(d, 'none', c, w)
    const orb = (x, y, r, f, c) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${paint(f)}" stroke="${paint(c)}" stroke-width="1.8"/>`
    const grad = (k, colors, radial) => {
      const a = radial ? 'radialGradient' : 'linearGradient'
      return `<${a} id="${uid}${k}" ${radial ? 'cx=".37" cy=".29" r=".78"' : 'x1="0" y1="0" x2=".37" y2="1"'}>${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</${a}>`
    }
    const defs =
      grad('gold', ['#fffdcf', '#f8d68a', '#cc8a4f', '#965329', '#ffd885', '#fffbd3']) +
      grad('armor', [shine, light, core, dusk, ink, dusk]) +
      grad('wing', [shine, light, fire, core, dusk]) +
      grad('shadow', [core, dusk, ink, dusk]) +
      grad('crystal', ['#ffffee', shine, light, fire, core, dusk, light], true) +
      grad('silver', ['#fffdec', '#eef5f9', '#adc2e4', '#4f548c', '#d5dfea'])
    const jewel =
      path('M0-23L15 0L0 24L-15 0Z', 'crystal', 'gold', 2.6) +
      path('M0-19V18L-12 0Z', light) +
      at(-3, -4, 0.6, path(star, shine))
    const spark = (x, y, k) => at(x, y, k, path(star, '#fffbe2'))
    const tufts = (x, y, k) =>
      at(x, y, k, path('M0 0Q-12-2 2-16Q27-38 5-65Q55-29 33 8L25-6Q24 22-4 27Z', 'wing', 'gold'))
    const mask =
      pair(
        path('M0-26L-12-18L-39-28L-26-4L-29 7L0 29', 'armor', 'gold', 2) +
          path('M-30-20L-6-6L-4 5L-21-4Z', ink) +
          path('M-25-14L-7-5L-6 1L-16-4Z', shine) +
          line('M-23 7L-5 16L0 28'),
      ) + at(0, -14, 0.54, jewel)
    const crown =
      pair(
        path('M0 7L-27 12L-48-22L-26-9L-27-39L-10-20L0-54', 'gold', shine, 1.3) +
          path('M0-36L-9-11L-20-25L-16-2L-35-10L-26 7L0 3Z', dusk) +
          orb(-27, -38, 4, 'crystal', 'gold'),
      ) + at(0, -11, 0.72, jewel)
    const wing = (s) => pair(`<g class="ft-wing">${s}</g>`)
    const eye =
      orb(0, 0, 32, 'shadow', 'gold') +
      orb(0, 0, 22, 'crystal', shine) +
      group('translate(0 0)', path('M0-21Q12 0 0 21Q-12 0 0-21', ink) + spark(-9, -9, 0.6), 'ft-pupil')
    const lantern =
      line('M0-37V-18M0 16V33', '#ffda85', 3) +
      path('M-18-15L0-27L18-15L11 16H-11Z', 'gold', shine) +
      path('M-13-11H13L8 11H-8Z', 'crystal', ink) +
      spark(0, -2, 0.73) +
      at(0, 36, 0.28, jewel)
    const bell =
      path('M-19 9Q-12-1-12-9A12 12 0 0 1 12-9Q12 0 19 9Z', 'gold', shine) +
      orb(0, 13, 4, 'crystal', 'gold') +
      line('M-18 5H18', dusk) +
      spark(-7, -7, 0.46)
    const sword =
      path('M-6 61V17L-34 28L-42 0H-14L-17-142L0-195L17-142L14 0H42L34 28L6 17V61Z', 'gold', shine, 2) +
      path('M-10-6L-13-140L0-180L13-140L10-6Z', 'silver', dusk) +
      path('M0-166L0-13L9-17L10-134Z', core) +
      at(0, 4, 0.92, jewel)
    function moth() {
      const main =
        path('M-16-5C-38-63-139-136-230-124Q-221-9-160 2L-191 16Q-114 58-26 16Z', 'wing', 'gold', 3) +
        path(
          'M-24-8Q-90-122-223-122Q-189-66-136-55L-174-55Q-154-32-104-16L-147-16L-123-4L-151 6Q-96 31-24 5Z',
          'shadow',
          'gold',
        ) +
        path('M-39-14Q-132-37-199-113Q-83-79-39-14', 'wing') +
        path('M-160-106Q-104-88-70-52L-109-75L-103-63Q-147-83-160-106', shine) +
        line('M-221-111Q-209-22-128-9M-195-112Q-184-76-126-68M-208-77Q-117-17-30 8', shine) +
        at(-109, -40, 0.84, eye) +
        path(
          'M-28 4Q-147-17-148 66Q-129 55-109 72Q-96 132-188 140Q-72 172-66 72L-51 95Q-13 80-14 31Z',
          'armor',
          'gold',
          2.5,
        ) +
        path('M-41 17Q-136 1-136 54Q-82 31-90 97Q-77 80-71 42L-63 62Z', 'wing') +
        at(-84, 36, 0.52, eye) +
        line('M-155 142Q-89 140-82 81M-28 20Q-45 86-71 122', shine) +
        at(-74, 120, 0.61, jewel) +
        many(7, (i) => orb(-164 + i * 14, 14 - i * i * 0.19, 2 + (i % 3), 'gold')) +
        spark(-196, -84, 0.8) +
        spark(-55, -31, 0.5)
      return (
        wing(main) +
        pair(
          line('M-8-29C-78-132-108-69-63-68M-8 14Q-72 28-62 72M-17 8Q-46-11-68-4', 'gold', 3) +
            path('M-8-29Q-21-81-67-97Q-61-72-26-62L-45-57Z', 'gold') +
            at(-64, -69, 0.32, jewel),
        ) +
        path('M0-34Q62 6 20 73L0 115L-20 73Q-62 6 0-34Z', 'armor', 'gold', 2.7) +
        pair(line('M-19 50L0 69M-18 65L0 82M-11 83L0 94')) +
        at(0, -17, 1, mask) +
        at(0, 23, 1.15, jewel) +
        at(0, 114, 0.52, jewel)
      )
    }
    function shell() {
      return (
        pair(line('M-10 107C-178 141-264 48-191-22Q-151-41-174-5', light, 3) + tufts(-203, 77, 0.9)) +
        many(11, (i) =>
          group(
            `rotate(${(i - 5) * 15} 0 36)`,
            path('M0 53Q-68-117 0-148Q68-117 0 53Z', 'armor', 'gold', 2.1) +
              path('M0 12Q-29-65-14-112Q-20-87 0-132Q24-100 14-81L4-92Z', 'wing') +
              at(0, -98, 0.61, jewel),
          ),
        ) +
        path('M-163 38Q0-198 163 38Q74 123 0 121Q-74 123-163 38', 'shadow', 'gold', 4) +
        pair(
          path('M0 77Q-119 79-177 4L-152 70L-166 63Q-118 132 0 151', 'armor', 'gold', 3) +
            path('M0 101L-128 61L-81 111L-86 89L-30 129Z', 'wing') +
            many(6, (i) => orb(-22 - i * 24, 69 - i * i * 1.32, 9, 'silver', 'gold')),
        ) +
        at(0, 6, 1.77, eye) +
        at(0, 103, 1.13, jewel)
      )
    }
    function kite() {
      const feather =
        path('M-14 7Q-37-55 0-145L9-75L21-102Q30-41 8 2L-9 11Z', 'armor', 'gold', 2) +
        path('M-7 0L-5-94L0-125L5-63L16-73L7-20Z', 'wing') +
        line('M0-8L-1-117', shine)
      return (
        pair(group('rotate(156)', feather)) +
        wing(
          many(6, (i) => group(`translate(${-46 - i * 12} ${21 - i * 10}) rotate(${-122 + i * 15})`, feather)) +
            path('M-23-22L-118-66L-225-129Q-186-53-122-13L-156-12L-87 32L-53 62L-6 35', 'armor', 'gold', 3) +
            path('M-31-7L-193-105Q-130-37-57 6L-101-7L-51 38Z', 'wing') +
            at(-88, -15, 0.75, jewel),
        ) +
        pair(
          path('M0-39L-54-49L-40 14L-62 5L-21 68L0 96', 'silver', 'gold', 2) +
            path('M-12-37L-48-46L-68-89Q-35-76 0-35Z', 'wing', 'gold'),
        ) +
        at(0, -29, 1.28, mask) +
        path('M-12-14L0-29L12-14L0 15Z', 'gold', '#ffefbc') +
        at(0, 45, 1, jewel)
      )
    }
    function mirror() {
      return (
        wing(
          many(4, (i) =>
            group(
              `rotate(${-127 + 30 * i})`,
              path('M-11-77L-32-143L0-215L21-134L9-67Z', 'armor', 'gold', 2) +
                path('M-5-97L-21-145L0-197L10-138Z', 'silver') +
                at(-4, -130, 0.85, jewel),
            ),
          ),
        ) +
        path('M0-140Q158-10 0 159Q-158-10 0-140Z', 'shadow', 'gold', 3) +
        path('M0-111Q137-7 0 128Q-137-7 0-111Z', 'silver', 'gold', 5) +
        path('M0-97Q116-2 0 114Q-116-2 0-97Z', 'crystal', light, 2) +
        path('M20-53A58 58 0 1 0 37 39A49 49 0 0 1 20-53', 'shadow', 'gold', 2) +
        at(26, 2, 0.72, eye) +
        at(0, -109, 1, jewel) +
        at(0, 119, 0.87, jewel)
      )
    }
    function knight() {
      return (
        pair(
          path('M-8-58Q-101-41-159 128L-81 103L-118 152L0 127V-58Z', 'shadow', 'gold') +
            path('M-14-36L-124-58L-177 27L-105 19L-88 63L0 142Z', 'silver', 'gold', 3) +
            path('M0-12L-94-26L-62 57L0 123Z', 'armor', 'gold', 2) +
            path('M-39-16L-173-112L-160-75L-184-73L-122-15L-151-17L-64 18Z', 'armor', 'gold') +
            line('M-189-117L-115-51L-49-20M-84 2L0 55M-64 29L0 81', 'gold', 4) +
            at(-116, -2, 0.75, jewel) +
            path('M0-124L-49-100L-56-44L0-12', 'silver', 'gold', 3) +
            path('M-40-94L-81-130Q-74-57-22-47Z', 'wing', 'gold'),
        ) +
        at(0, -53, 1.51, mask) +
        at(0, 38, 1.29, jewel) +
        at(0, -99, 0.75, jewel)
      )
    }
    function dragon() {
      const wings = wing(
        path(
          'M-27-9L-111-112L-240-145Q-191-98-218-16L-183-43Q-179 33-224 101Q-133 27-81 100L-31 65Z',
          'wing',
          'gold',
          2.5,
        ) +
          path(
            'M-201 72Q-151-6-166-70L-181-62L-217-125L-109-97L-41 10L-141-52Q-119 18-154 44Z',
            'shadow',
            'gold',
          ) +
          line('M-42 9L-122-86L-223-129M-109-78L-162-74L-211-13M-102-53L-96 62', 'gold', 4) +
          at(-132, -82, 0.9, jewel),
      )
      if (stage.id === 29)
        return (
          wings +
          pair(path('M0 150Q-126 113-101-35L-64-43Q-53 75 0 71', 'armor', 'gold', 3)) +
          at(0, 68, 2.1, jewel)
        )
      return (
        wings +
        pair(
          path('M0-39L-82-83L-71-51L-141-32L-92 9L-122 28L-53 65L-64 87L0 157', 'armor', 'gold', 2.5) +
            path('M0-75L-119-148Q-113-82-67-51L-139-58L-83-10L-110 8L-38 31L0 92', 'shadow', 'gold', 2) +
            path('M-35-61L-103-126L-64-53L-82-28L-14-3Z', 'wing') +
            path('M-76-23L-20 0L-15 22L-51 3Z', shine, fire, 3) +
            line('M-54 10Q-124 71-179 35T-145 122M-13 34L-16 45', 'gold', 3) +
            tufts(-102, 68, 0.71),
        ) +
        at(0, -25, 1.18, jewel) +
        at(0, 102, 1, jewel)
      )
    }
    function regalia() {
      switch (stage.id) {
        case 1:
          return at(0, 113, 1.34, lantern) + pair(line('M-62 69Q-59 109 0 91', 'gold', 2.7))
        case 2:
          return pair(
            line('M0-34C-9-154-138-190-151-113Q-155-75-123-90Q-103-107-129-111', 'gold', 6) +
              at(-128, -112, 0.63, jewel),
          )
        case 3: {
          const flock =
            pair(
              path('M0 8Q-30 37-26 4Q-53-2-56-29Q-17-23 0 0Z', 'wing', 'gold') +
                orb(-29, -8, 7, 'crystal', 'gold'),
            ) + at(0, 1, 0.56, jewel)
          return pair(at(-180, 84, 0.91, flock) + at(-131, 112, 0.47, flock))
        }
        case 4:
          return pair(
            path('M-19 34Q-100 138-211 37L-199 72L-236 69Q-121 165-19 61Z', 'wing', 'gold', 2) +
              line('M-40 63Q-137 137-205 72', shine),
          )
        case 5:
          return pair(tufts(-204, 64, 1.12) + tufts(-58, -93, 0.92) + spark(-178, 94, 0.76))
        case 6:
          return (
            orb(0, 1, 56, 'silver', 'gold') +
            orb(0, 1, 46, 'crystal', shine) +
            spark(-11, -10, 1.67) +
            pair(orb(-71, 21, 16, 'crystal', 'gold'))
          )
        case 7:
          return pair(
            many(4, (i) =>
              group(`translate(${-80 - 22 * i} ${-82 + 17 * i}) rotate(${-8 - i * 16})`, at(0, 0, 1.17, jewel)),
            ),
          )
        case 8:
          return pair(
            many(4, (i) =>
              group(
                `translate(${-45 - 23 * i} ${-58 + i * 12}) rotate(-15)`,
                path('M-12 0L13-11L7 37Z', 'silver', 'gold'),
              ),
            ),
          )
        case 9:
          return pair(
            line('M-67 2Q-80-8-97 1T-134 4M-71 18Q-97 37-121 20M-61-19Q-87-35-111-15', shine, 3.8) +
              at(-112, -69, 1.3, lantern),
          )
        case 10:
          return pair(
            many(4, (i) => orb(-90 - 32 * i, 112 - i * i * 12, 7 + i * 2, 'crystal', shine)) +
              at(-121, 83, 0.86, eye),
          )
        case 11:
          return pair(
            line('M-41 112Q-160 140-180 58Q-186 29-202 46Q-205 62-187 63', light, 3) + spark(-152, 111, 0.78),
          )
        case 12:
          return pair(many(6, (i) => orb(-98 - 15 * i, -28 - 8 * i, 5 - i * 0.32, 'shadow', 'gold')))
        case 13:
          return (
            pair(line('M-118-5L-110 58Q-74 80-39 42', 'gold', 3) + at(-111, 62, 1.12, bell)) +
            at(0, 95, 1.43, bell)
          )
        case 14:
          return pair(
            many(3, (i) =>
              group(`translate(${-43 - 17 * i} 53)`, path('M0-12Q-18 27 4 47Q-32 42-17-17Z', 'wing', 'gold')),
            ),
          )
        case 15:
          return pair(group('rotate(-55)', at(0, -114, 0.58, sword)) + spark(-146, 76, 0.75))
        case 16:
          return (
            orb(0, 0, 61, 'shadow', 'gold') +
            spin(12, line('M0-51V-42', shine, 3)) +
            line('M0-37V0L26-20', light, 5) +
            at(0, 0, 0.54, jewel) +
            at(0, 125, 1.13, bell)
          )
        case 17:
          return (
            pair(line('M-151-135V68M-103-150V-25M-73-82V-157', 'gold', 2.4) + at(-151, 80, 0.87, lantern)) +
            at(0, 8, 1.39, mask)
          )
        case 18:
          return orb(0, -1, 58, 'shadow', 'silver') + at(0, -1, 1.4, mask) + pair(at(-121, 24, 0.96, eye))
        case 19:
          return pair(
            path('M-6 77Q-121 172-226 74Q-172 151-70 127L-87 155Z', 'wing', 'gold') + at(-97, 114, 0.74, jewel),
          )
        case 20:
          return pair(at(-146, 5, 1.28, eye) + at(-109, -80, 0.55, eye) + at(-105, 82, 0.65, eye))
        case 21:
          return pair(
            at(
              -118,
              48,
              0.99,
              path('M0 89Q-62 52-62-20L-26-48L0-61L26-48L62-20Q62 52 0 89', 'silver', 'gold', 3) +
                path('M0 67Q-51 33-45-17L0-42L45-17Q51 33 0 67Z', 'armor', 'gold', 2) +
                at(0, 5, 1.36, jewel),
            ),
          )
        case 22:
          return (
            line('M-152-133L-178 147', 'gold', 8) +
            at(-152, -135, 0.83, jewel) +
            path('M-154-117Q-203-141-241-78L-219-64L-240-3Q-211-43-162-11Z', 'wing', 'gold', 3) +
            at(-190, -76, 1.1, jewel)
          )
        case 23:
          return pair(at(-188, 45, 0.99, sword))
        case 24:
          return pair(
            at(-167, 64, 0.85, sword) +
              path('M-192-29L-147-53L-176-79L-151-91L-141-36L-172-13Z', 'shadow', 'gold'),
          )
        case 25:
          return pair(group('rotate(-29 -100 10)', at(-122, 63, 1.1, sword)))
        case 26:
          return (
            pair(many(5, (i) => spark(-31 - 40 * i, -118 + i * i * 12, 0.57 + (i % 2) * 0.47))) +
            at(0, 124, 1.8, path(star, shine))
          )
        case 27:
          return pair(tufts(-183, 53, 1.5) + tufts(-111, 104, 0.9) + tufts(-38, -98, 0.8))
        case 28:
          return (
            pair(
              path('M0 14L-69-40L-144-30L-97 0L-130 21L-64 42L-42 83L0 111', 'silver', 'gold', 2) +
                path('M-73-19L-13 2L-22 19L-52 9Z', ink, 'gold') +
                line('M-54-10L-27 4', light, 4),
            ) + at(0, 43, 0.82, jewel)
          )
        case 29:
          return pair(
            group(
              'translate(-87 -8) rotate(-10)',
              pair(
                path('M-8-18L-62-113L-71-58L-100-73L-74 2L0 73Z', 'shadow', 'gold', 2) +
                  line('M-46-38L-64-87L-57-24', light, 3),
              ) +
                at(0, 0, 2.29, mask) +
                at(0, -41, 0.78, jewel),
            ),
          )
        case 30:
          return (
            pair(at(-164, -68, 1.13, eye) + at(-157, 33, 0.64, eye) + at(-59, 68, 0.96, jewel)) +
            at(0, 96, 1.4, eye)
          )
      }
    }
    const body = { moth, shell, kite, mirror, knight, dragon }[art]()
    const plume = boss ? pair(many(kind, (i) => group(`rotate(${-27 - i * 14})`, at(0, -138, 0.52, jewel)))) : ''
    const crest = boss ? at(0, [-71, -104, -81, -103, -103, -86][stage.chapter - 1], 1.17, crown) : ''
    return `<svg class="ft-foe${mini ? ' ft-mini' : ''}" viewBox="-248 -180 496 360" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>${defs}</defs>${plume}${body}${regalia()}${crest}</svg>`
  }
  window.FrontierArt = { glyph, halo, foe, spell }
})()
