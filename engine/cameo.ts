export type Medal = { id: number; captain: boolean; key: string }
const faceX = [0, .48, .483, .514, .483, .491, .488, .486, .508]
const jewels = ['', '#b687ff', '#57ebfa', '#ff8ab1', '#ff714c', '#fa4259', '#bb9bff', '#4dead0', '#ffd869']
const TAU = 2 * Math.PI

// A single rigid enamel mount for each role. The original vertical portrait
// stays at its native aspect ratio and is only needed for this first draw.
export function cameo(image: HTMLImageElement, { id, captain }: Medal) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 416
  const g = canvas.getContext('2d')
  if (!g || !image.width || !image.height) return null
  const jewel = jewels[id]!, ink = '#21142e'
  g.translate(208, 208)
  const metal = g.createLinearGradient(-77, -154, 75, 158)
  for (const [t, color] of [[0, '#fffbd9'], [.14, '#efb65e'], [.28, '#fff3ab'], [.48, '#985227'],
    [.58, '#ffc465'], [.69, '#ffedac'], [.88, '#a35726'], [1, '#ffda89']] as const) metal.addColorStop(t, color)
  const oval = (r: number) => {
    g.beginPath()
    g.ellipse(0, 0, r, r + 12, 0, 0, TAU)
  }
  const shape = (points: number[], fill: string | CanvasGradient, stroke: string | CanvasGradient, width: number) => {
    g.beginPath()
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i]!, points[i + 1]!)
    g.closePath()
    g.fillStyle = fill
    g.fill()
    g.lineWidth = width
    g.strokeStyle = stroke
    g.stroke()
  }
  g.lineJoin = 'round'
  g.shadowColor = '#120d27dc'
  g.shadowBlur = 12
  g.shadowOffsetY = 5
  oval(165)
  g.fillStyle = ink
  g.fill()
  g.shadowBlur = g.shadowOffsetY = 0
  g.shadowColor = 'transparent'
  for (const [r, w, col] of [[159, 7, metal], [153, 2, jewel], [148, 3, '#fff0ba']] as const) {
    oval(r)
    g.lineWidth = w
    g.strokeStyle = col
    g.stroke()
  }
  g.save()
  oval(146)
  g.clip()
  const w = image.width * .27, h = w * 158 / 146
  g.drawImage(image, image.width * faceX[id]! - w / 2, 0, w, h, -146, -158, 292, 316)
  const shade = g.createRadialGradient(0, -16, 80, 0, 0, 161)
  shade.addColorStop(0, '#11052100')
  shade.addColorStop(.64, '#11052119')
  shade.addColorStop(1, '#1303249d')
  g.fillStyle = shade
  g.fillRect(-150, -160, 300, 320)
  g.restore()
  // Short mirrored wings and three enamel settings remain legible at 48 px.
  for (const direction of [-1, 1]) {
    g.save()
    g.scale(direction, 1)
    shape([146, -49, 177, -79, 169, -28, 196, 0, 169, 28, 177, 79, 146, 49, 157, 0], metal, ink, 3)
    shape([148, 0, 164, -48, 173, -14, 190, 0, 173, 14, 164, 48], ink, metal, 3)
    shape([153, 0, 166, -23, 181, 0, 166, 23], jewel, '#fff4b8', 3)
    shape([153, 0, 166, -23, 166, 0], '#ffffffaa', jewel, 1)
    shape([0, 155, 68, 142, 113, 111, 92, 146, 37, 169, 0, 178], ink, metal, 4)
    shape([9, 163, 83, 140, 55, 156], jewel, metal, 2)
    g.restore()
  }
  if (captain) {
    const crown = [-57,-187, -25,-165, 0,-202, 25,-165, 57,-187, 42,-147, 0,-139, -42,-147]
    shape(crown, metal, ink, 4)
    shape([-37,-164, -20,-156, 0,-187, 20,-156, 37,-164, 30,-149, 0,-145, -30,-149], ink, '#fff1b3', 3)
    shape([-12,-165, 0,-184, 12,-165, 0,-147], jewel, metal, 3)
    shape([-12,-165, 0,-184, 0,-165], '#fff8dc', '#fff8dc', 1)
  }
  shape([0,131, 32,156, 0,194, -32,156], metal, ink, 3)
  shape([0,134, 26,156, 0,185, -26,156], ink, '#fff1bb', 3)
  shape([0,141, 19,156, 0,178, -19,156], jewel, metal, 2)
  shape([0,141, 0,158, -19,156], '#ffffffcc', jewel, 1)
  shape([0,178, 0,158, 19,156], '#23114977', jewel, 1)
  return canvas
}
