// 大厅五个入口。每次生成独立渐变，便于多个导航同时展示。
;(() => {
  const palettes = {
    cards: ['#fff8bc', '#ffcd57', '#d67324', '#813444'],
    team: ['#d8ffff', '#77e7ff', '#279bda', '#23548c'],
    frontier: ['#fff8d1', '#ffc567', '#ea563d', '#932437'],
    blade: ['#fff1d7', '#ff9c7a', '#e84551', '#852640'],
    fitting: ['#fff8ef','#ff9eb3','#d94076','#852447'],
    book: ['#fff0ff', '#dfadff', '#a677ef', '#57419d'],
    crusade: ['#fff8c9', '#ffd15c', '#db3559', '#61132f'],
    cinema: ['#fff7dc', '#ffcf70', '#db3468', '#591233'],
  }
  const sparkle = (x, y, s = 1) =>
    `<path transform="translate(${x} ${y}) scale(${s})" fill="#ffefb8" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9"/>`
  const pair = (shape) => shape + `<g transform="translate(72 0) scale(-1 1)">${shape}</g>`
  let count = 0
  window.harborGlyph = (name) => {
    if (!Object.hasOwn(palettes, name)) return ''
    const prefix = 'harbor-glyph-' + ++count + '-'
    const gradient = (key, colors) =>
      `<linearGradient id="${prefix}${key}" x2="18%" y2="100%">${colors
        .map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`)
        .join('')}</linearGradient>`
    const ink = (key) => `url(#${prefix}${key})`
    const gold = ink('gold'),
      ivory = ink('ivory'),
      gem = ink('gem')
    const [ice, light, shade, dark] = palettes[name]
    let body
    if (name === 'cinema') {
      body = `
      <rect x="9" y="15" width="54" height="43" rx="6" fill="${dark}" stroke="${gold}" stroke-width="2.5"/>
      <rect x="13" y="19" width="46" height="35" rx="3.5" fill="${shade}" opacity=".45" stroke="${ivory}" stroke-width="1.2"/>
      <path d="M10 25H62M10 48H62" stroke="${gold}" stroke-width="1.6"/>
      <g fill="${ivory}">
        <rect x="15" y="18" width="5" height="4" rx="1"/><rect x="25" y="18" width="5" height="4" rx="1"/>
        <rect x="42" y="18" width="5" height="4" rx="1"/><rect x="52" y="18" width="5" height="4" rx="1"/>
        <rect x="15" y="51" width="5" height="4" rx="1"/><rect x="25" y="51" width="5" height="4" rx="1"/>
        <rect x="42" y="51" width="5" height="4" rx="1"/><rect x="52" y="51" width="5" height="4" rx="1"/>
      </g>
      <circle cx="36" cy="36.5" r="11.5" fill="${dark}" stroke="${gold}" stroke-width="2"/>
      <path d="M33 30.5L43 36.5L33 42.5Z" fill="${ivory}"/>
      <path d="M36 9C33 5 26 6 26 11.5C26 15.5 31 18.5 36 22C41 18.5 46 15.5 46 11.5C46 6 39 5 36 9Z" fill="${gem}" stroke="#fff3cf" stroke-width="1.6"/>
      ${sparkle(11, 12, 0.78)}${sparkle(62, 13, 0.72)}`
    } else if (name === 'crusade') {
      body = `
      <circle cx="36" cy="39" r="23" fill="${dark}" stroke="${gold}" stroke-width="2.4"/>
      <circle cx="36" cy="39" r="19.5" stroke="${ivory}" stroke-width="1.2" stroke-dasharray="2 4"/>
      ${pair(`<g transform="translate(21 53) rotate(42)">
        <path d="M-5 0L-4-42L0-56L4-42L5 0Z" fill="${ivory}" stroke="#65213c" stroke-width="3.2"/>
        <path d="M-5 0L-4-42L0-56L4-42L5 0Z" fill="${ivory}" stroke="#fff0bf" stroke-width="1.6"/>
        <path d="M-13-6Q0-2 13-6L10 1L0 5L-10 1Z" fill="${gold}" stroke="#fff1be" stroke-width="1.3"/>
      </g>`)}
      <path d="M19 23L24 9L31 17L36 5L41 17L48 9L53 23Z" fill="${gold}" stroke="#fff6cf" stroke-width="1.5"/>
      <path d="M36 29L43 39L36 49L29 39Z" fill="${gem}" stroke="#fff4d4" stroke-width="1.8"/>
      ${sparkle(11, 14, 0.82)}${sparkle(62, 16, 0.76)}`
    } else if (name === 'frontier') {
      body = `
      <circle cx="36" cy="36" r="25" fill="#6d2134" stroke="${gold}" stroke-width="2.5"/>
      <circle cx="36" cy="36" r="21.5" stroke="${ivory}" stroke-width="1.5" stroke-dasharray="2 4"/>
      <path d="M36 4 44 27 67 36 44 44 36 68 28 44 5 36 28 27Z" fill="${gold}" stroke="#ffe6a8" stroke-width="1.3"/>
      <path d="M57 12 41 41 14 59 30 30Z" fill="${gem}" stroke="#fff4ca" stroke-width="2"/>
      <path d="M57 12 36 36 30 30Z M36 36 14 59 41 41Z" fill="#fff8cc"/>
      <circle cx="36" cy="36" r="5.8" stroke="white" fill="${gem}" stroke-width="2"/>
      ${sparkle(12,14,.75)}${sparkle(60,55,.62)}`
    } else if (name === 'fitting') {
      body=`
      <path d="M23 9 Q28 9 36 21 Q44 9 49 9 L56 16 L44 31 Q44 40 63 55 Q38 71 9 55 Q27 40 28 31 L16 16Z" stroke="#fff0d8" stroke-width="2.4" fill="${gem}"/>
      <path d="M26 31 H46 M17 51 Q36 62 55 51 M25 12 Q36 34 47 12" stroke="${gold}" fill="none" stroke-width="3"/>
      ${pair(`<path d="M32 34 Q29 45 23 54 L30 57 L35 34 Z" fill="${ice}" opacity=".72"/>`)}
      <path d="M36 24 L42 32 L36 39 L30 32 Z" fill="${gold}"/>
      ${sparkle(59,20,.88)}${sparkle(12,33,.71)}`
    } else if (name === 'cards') {
      body = `
      <g transform="rotate(-21 27 36)">
        <rect x="10" y="10" width="35" height="51" rx="3.5" fill="${gold}" stroke="#ffefb6" stroke-width="2"/>
        <path fill="${dark}" d="M13 13H42V58H13Z"/>
        <path d="M21 15H35Q35 20 40 20V51Q35 51 35 56H21Q21 51 15 51V20Q21 20 21 15Z" stroke="#efb560" fill="${shade}" stroke-width="1.7"/>
        ${sparkle(20, 32, 0.7)}
      </g>
      <g transform="rotate(13 42 36)">
        <rect x="23" y="8" width="40" height="56" rx="4" fill="${dark}" stroke="#5c3548" stroke-width="4"/>
        <rect x="23" y="8" width="40" height="56" rx="4" fill="${gold}" stroke="#fff1bf" stroke-width="1.8"/>
        <path d="M26 11H60V61H26Z" fill="${dark}"/>
        <path d="M33 13H53Q53 18 58 18V54Q53 54 53 59H33Q33 54 28 54V18Q33 18 33 13Z" fill="${gem}" stroke="#ffd68c" stroke-width="1.3"/>
        <circle cx="43" cy="36" r="12.8" fill="${dark}" stroke="#fff0ad" stroke-width="1.3"/>
        <path d="M43 15L46 29L53 25L50 33L59 36L50 39L53 47L46 43L43 57L40 43L33 47L36 39L27 36L36 33L33 25L40 29Z" fill="${ivory}"/>
        <path d="M43 28L48 36L43 44L38 36Z" fill="${shade}"/>
        <path d="M43 30V42L40 36Z" fill="${light}"/>
      </g>
      ${sparkle(11, 10, 0.92)}${sparkle(66, 52, 0.64)}`
    } else if (name === 'team') {
      body = `
      <path d="M3 24Q22 21 36 31Q50 21 69 24V58Q51 56 39 64L36 67L32 64Q20 56 3 58Z" fill="${dark}" stroke="${gold}" stroke-width="3"/>
      ${pair(`<path d="M6 27Q20 23 36 34V61Q22 53 6 55Z" fill="${shade}"/>
        <path d="M7 22Q20 19 36 29V58Q23 50 7 51Z" fill="${ivory}" stroke="#d8a660" stroke-width="1.4"/>
        <path d="M10 16Q25 15 36 26V56Q25 44 10 47Z" fill="${ivory}" stroke="#ffedb8" stroke-width="1.8"/>
        <path d="M36 26L29 21L30 47L36 56Z" fill="#c69868" opacity=".35"/>`)}
      <path d="M15 25Q22 25 28 29M15 39Q21 38 28 42" stroke="#cb905e" stroke-width="2"/>
      <path d="M21 25L23 30L28 32L23 34L21 39L19 34L14 32L19 30Z" fill="${shade}"/>
      <path d="M36 28V56" stroke="#a66b44" stroke-width="2"/>
      <path d="M35 47Q39 23 46 16L46 24Q48 9 68 4Q67 14 62 19L66 18Q64 25 56 29L61 28Q55 39 41 42Z" fill="${gem}" stroke="${dark}" stroke-width="4"/>
      <path d="M35 47Q39 23 46 16L46 24Q48 9 68 4Q67 14 62 19L66 18Q64 25 56 29L61 28Q55 39 41 42Z" fill="${gem}" stroke="#fff7d7" stroke-width="2"/>
      <path d="M37 47Q42 32 63 10Q48 29 37 47Z" fill="${ice}" stroke="#fff9d7" stroke-width="1.8"/>
      <path d="M36 49L42 57L36 66L30 57Z" fill="${gem}" stroke="${gold}" stroke-width="2.5"/>
      ${sparkle(29, 11, 0.85)}`
    } else if (name === 'blade') {
      body =
        pair(`<g transform="translate(19 51) rotate(45)">
        <path d="M-7 0L-6-47L0-64L6-47L7 0Z" fill="${ivory}" stroke="#652d44" stroke-width="4"/>
        <path d="M-7 0L-6-47L0-64L6-47L7 0Z" fill="${ivory}" stroke="#ffedba" stroke-width="2"/>
        <path d="M0-60L4-46L5-4L0 1Z" fill="#e5ab89"/>
        <path d="M0-52L2-13L5-19L4-4L0 2L-4-4L-5-19L-2-13Z" fill="${gem}"/>
        <rect x="-3" width="6" height="17" rx="2" fill="${dark}" stroke="${gold}" stroke-width="2"/>
        <path d="M-3 8L3 6M-3 13L3 11" stroke="#ffda91" stroke-width="1.7"/>
        <path d="M0 12L5 17L0 22L-5 17Z" fill="${gem}" stroke="#ffe6a7" stroke-width="2"/>
        <path d="M-17-8Q-8-3 0-5Q8-3 17-8L14 0L6 2L0 6L-6 2L-14 0Z" fill="${gold}" stroke="#70353b" stroke-width="1.9"/>
        <path d="M-17-8Q-8-3 0-5Q8-3 17-8L14 0L6 2L0 6L-6 2L-14 0Z" fill="${gold}" stroke="#ffe8af" stroke-width="1.3"/>
        <path d="M0-10L6-2L0 6L-6-2Z" fill="${gem}" stroke="#fff3d2" stroke-width="2"/>
        <path d="M0-7V1L-3-2Z" fill="#fff"/>
      </g>`) +
        sparkle(36, 12, 0.96) +
        sparkle(36, 36, 0.95)
    } else {
      body = `
      <g transform="rotate(-10 33 35)">
        <rect x="9" y="9" width="49" height="54" rx="2" fill="${gold}" stroke="#ffedc0" stroke-width="2"/>
        <rect x="10" y="10" width="47" height="51" rx="1" fill="${ivory}"/>
        <rect x="14" y="14" width="39" height="35" fill="${gem}" stroke="${dark}" stroke-width="1.5"/>
        <circle cx="26" cy="26" r="6.5" fill="#fff7ca"/>
        <path d="M14 40L24 30L31 37L43 21L53 35V49H14Z" fill="${shade}"/>
        <path d="M33 35L43 21L50 31L44 28L41 32L40 30Z" fill="${ice}"/>
        <path d="M14 44L27 38L36 43L47 34L53 42V49H14Z" fill="${dark}"/>
        <path d="M17 55H30" stroke="#c5996c" stroke-width="2.5"/>
      </g>
      <g transform="rotate(9 52 51)">
        <path d="M52 66C45 61 35 54 35 46C35 37 46 33 52 41C58 33 69 37 69 46C69 54 59 61 52 66Z" fill="${gem}" stroke="#553367" stroke-width="5"/>
        <path d="M52 66C45 61 35 54 35 46C35 37 46 33 52 41C58 33 69 37 69 46C69 54 59 61 52 66Z" fill="${gem}" stroke="${gold}" stroke-width="3.2"/>
        <path d="M38 47L47 49L52 62L42 54Z" fill="${light}"/>
        <path d="M66 47L57 49L52 62L62 54Z" fill="${dark}" opacity=".8"/>
        <path d="M40 45Q42 40 47 42" stroke="white" stroke-width="3" fill="none"/>
      </g>
      ${sparkle(62, 14)}`
    }
    return `<svg class="harbor-glyph" width="52" height="52" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        ${gradient('gold', ['#fffadd', '#edb252', '#fff0bd', '#cd8155', '#ffe7a0'])}
        ${gradient('ivory', ['#fffdf0', '#fff9df', '#ffebc8'])}
        ${gradient('gem', [ice, light, shade, dark])}
      </defs>${body}
    </svg>`
  }
})()
