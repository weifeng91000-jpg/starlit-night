// Bind each visible prop to a physical anchor. Points are local to each costume's
// unscaled artwork. The first point of a flexible path is its fixed attachment.
;(() => {
  const groups = { ear: 0, arm: 1, belt: 2, grip: 3 }
  // [parent, radius, flexible, x0,y0, ...]. A rigid steel shaft shares the entire
  // transform of the holding hand, a chain has zero free displacement at its root.
  const rigs = {
    '1-night': [
      ['ear', 17, 0, 153, 88, 187, 27, 214, 68, 253, 32, 318, 37, 354, 68, 389, 91],
      ['ear', 57, 0, 217, 96, 273, 92, 323, 109],
      ['ear', 21, 0, 177, 95, 171, 157, 193, 197],
      ['ear', 12, 1, 240, 204, 242, 237, 242, 256],
      ['ear', 8, 1, 346, 182, 346, 203],
      ['arm', 14, 0, 307, 399, 348, 386, 374, 397],
      ['arm', 11, 1, 347, 386, 348, 430],
      ['belt', 13, 1, 373, 587, 400, 651, 402, 725],
      ['belt', 9, 1, 388, 617, 359, 660, 302, 699, 272, 707],
      ['grip', 26, 0, 480, 210, 482, 239, 479, 278, 473, 315],
      ['grip', 12, 1, 464, 307, 482, 315, 489, 332],
      ['grip', 12, 1, 472, 204, 517, 220, 528, 268, 519, 321, 539, 363, 549, 440],
      ['grip', 8, 1, 462, 199, 441, 207, 414, 262, 398, 287],
    ],
    '2-night': [
      ['ear', 42, 0, 191, 80, 221, 55, 283, 57, 319, 71],
      ['ear', 33, 0, 318, 69, 358, 71, 363, 111],
      ['ear', 17, 0, 338, 109, 363, 150],
      ['ear', 11, 1, 337, 148, 338, 190, 338, 220],
      ['ear', 6, 1, 361, 141, 361, 178, 357, 202],
      ['arm', 14, 0, 184, 358, 222, 360, 242, 372],
      ['arm', 12, 1, 192, 359, 193, 389],
      ['arm', 13, 1, 338, 267, 347, 292, 357, 321],
      ['belt', 14, 1, 236, 535, 296, 557, 334, 594, 350, 622],
      ['belt', 11, 1, 346, 610, 313, 608, 271, 614],
      ['grip', 24, 0, 162, 632, 147, 686, 137, 714, 117, 798, 104, 838],
      ['grip', 10, 1, 129, 681, 145, 689, 154, 708, 147, 727],
    ],
    '3-night': [
      ['ear', 14, 0, 177, 18, 194, 69, 209, 106],
      ['ear', 27, 0, 209, 80, 218, 66, 258, 72],
      ['ear', 19, 0, 339, 0, 333, 48, 374, 55],
      ['ear', 33, 0, 357, 53, 334, 61, 313, 90],
      ['ear', 32, 0, 392, 75, 408, 85, 429, 102],
      ['ear', 14, 0, 392, 126, 427, 118, 442, 139],
      ['ear', 54, 0, 251, 125, 301, 120, 360, 125],
      ['ear', 11, 1, 399, 175, 403, 213, 405, 247],
      ['ear', 14, 1, 419, 147, 425, 204, 431, 262],
      ['arm', 13, 1, 389, 267, 397, 303, 405, 336],
      ['belt', 12, 0, 253, 602, 286, 606, 320, 603],
      ['belt', 14, 1, 286, 605, 294, 646, 295, 665],
      ['belt', 6, 1, 292, 606, 338, 625, 390, 637],
      ['grip', 23, 0, 117, 329, 117, 289, 157, 240, 193, 227, 227, 222],
      ['grip', 9, 1, 104, 325, 119, 331, 137, 340, 137, 353],
      ['grip', 5, 1, 185, 222, 183, 257, 171, 301, 154, 352],
    ],
    '1-gala': [
      ['ear', 24, 0, 104, 218, 153, 137, 150, 67, 208, 28, 263, 57, 365, 24, 463, 80, 517, 129],
      ['ear', 60, 0, 154, 177, 227, 141, 320, 102, 407, 136],
      ['ear', 28, 0, 99, 182, 78, 234, 124, 251],
      ['ear', 19, 1, 284, 303, 285, 395, 285, 420],
      ['ear', 9, 1, 140, 272, 123, 328, 116, 380],
      ['arm', 18, 0, 335, 575, 389, 541, 435, 534],
      ['belt', 25, 1, 700, 724, 716, 800, 715, 862],
      ['grip', 36, 0, 631, 455, 595, 403, 568, 384, 603, 330, 665, 357],
      ['grip', 17, 1, 616, 444, 675, 478, 695, 522],
    ],
    '1-field': [
      ['ear',35,0,339,77,389,28,463,40,508,78,518,100],
      ['ear',52,0,389,134,440,109,478,121],
      ['ear',9,1,478,127,478,160,480,186],['ear',9,1,387,168,389,197],
      ['arm',12,0,366,269,397,256,467,226,532,257],
      ['belt',13,1,468,491,498,533,523,557,554,534],
      ['grip',22,0,196,0,136,89,125,161,146,259,162,339,209,453,259,542,293,625],
      ['grip',11,1,128,164,90,216,95,264],
    ],
    '2-field': [
      ['ear',42,0,299,98,357,49,473,23,533,91,575,110],
      ['ear',62,0,375,204,453,167,530,143],
      ['ear',10,1,529,197,534,233,536,278],['ear',9,1,566,158,575,201,550,231],
      ['arm',14,0,332,355,368,346,427,380],
      ['belt',14,1,637,488,638,536,637,558,645,621],
      ['grip',39,0,153,386,236,410,312,432,329,444],
      ['grip',15,1,303,394,321,455,313,491],
    ],
    '3-field': [
      ['ear',36,0,318,28,351,56,375,101,411,128],
      ['ear',36,0,495,0,501,30,491,82],['ear',54,0,381,178,471,157,567,104],
      ['ear',23,1,571,104,615,161,621,218,614,283],
      ['ear',11,1,556,209,557,248,560,296],['arm',17,0,327,368,374,377,397,416],
      ['belt',15,1,668,503,666,541,673,615],
      ['grip',27,0,96,0,126,140,156,306,185,438,223,625],
      ['grip',12,1,98,106,85,246,76,338,66,434],
    ],
  }
  const cache = new Map()
  // Seek the nearest segment once at bind time. A chain may bend without changing
  // the socket's position. Weights are shared by the foreground shading and motion.
  function bind(id, key, box, w, h) {
    const label = id + '-' + key
    const token = [label, box[0], w, h].join('/')
    if (cache.has(token)) return cache.get(token)
    const shift = key === 'gala' ? 459 - box[0] : key === 'field' ? -box[0] : 0
    const sx = w / box[2],
      sy = h / box[3]
    const packed = new Float32Array((w + 1) * (h + 1) * 8)
    for (const [kind, r, flex, ...points] of rigs[label]) {
      const index = groups[kind]
      let total = 0,
        walked = 0
      for (let k = 2; k < points.length; k += 2)
        total += Math.hypot(points[k] - points[k - 2], points[k + 1] - points[k - 1])
      for (let k = 2; k < points.length; k += 2) {
        const x0 = points[k - 2] + shift,
          y0 = points[k - 1],
          x1 = points[k] + shift,
          y1 = points[k + 1]
        const dx = x1 - x0,
          dy = y1 - y0,
          len = Math.hypot(dx, dy)
        const fade = Math.min(37, Math.max(18, r * 1.32)),
          pad = r + fade
        const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - pad) * sy))
        const j1 = Math.min(h, Math.ceil((Math.max(y0, y1) + pad) * sy))
        const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - pad) * sx))
        const i1 = Math.min(w, Math.ceil((Math.max(x0, x1) + pad) * sx))
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const x = i / sx - x0,
              y = j / sy - y0
            const f = Math.min(1, Math.max(0, (x * dx + y * dy) / (len * len)))
            const distance = Math.hypot(x - f * dx, y - f * dy)
            const t = Math.min(1, Math.max(0, (pad - distance) / fade))
            const weight = t * t * (3 - 2 * t)
            const n = (j * (w + 1) + i) * 8 + index
            packed[n] = Math.max(packed[n], weight)
            if (flex) {
              const u = (walked + len * f) / total
              packed[n + 4] = Math.max(packed[n + 4], weight * u * u)
            }
          }
        walked += len
      }
    }
    cache.set(token, packed)
    return packed
  }
  window.Links = { bind, rigs }
})()
