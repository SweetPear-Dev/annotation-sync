import { image } from './geometry.mjs'

// All terrain is synthetic. Smooth, seeded lattice noise makes the coast
// repeatable across both views without fetching any map tiles.
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  const smooth = t => t * t * (3 - 2 * t)
  const u = smooth(x - i), v = smooth(y - j)
  function sample(a, b) {
    let h = Math.imul(a, 277803737) ^ Math.imul(b, 2891336453)
    h = Math.imul(h ^ (h >>> 13), 1597334677)
    return (h ^ (h >>> 16)) / 2147483648
  }
  return (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v)
    + (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v
}

function elevation(x, y) {
  const hill = (cx, cy, rx, ry) => Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
  const peaks = hill(674, 476, 320, 385) * 0.94 + hill(872, 583, 294, 231) * 0.71
    + hill(420, 722, 326, 236) * 0.84 + hill(480, 514, 164, 300) * 0.54
    + hill(1354, 284, 198, 190) * 0.93 + hill(1230, 414, 206, 149) * 0.56
    + hill(1031, 918, 103, 103) * 0.68 + hill(1180, 952, 69, 57) * 0.52
    + hill(236, 342, 67, 88) * 0.69 + hill(237, 218, 37, 36) * 0.55
    + hill(1448, 760, 78, 56) * 0.68 + hill(686, 885, 98, 114) * 0.53
  return peaks - 0.33 + noise(x / 148, y / 148) * 0.21 + noise(x / 55, y / 55) * 0.1
    + noise(x / 21, y / 21) * 0.043 + noise(x / 6, y / 6) * 0.022
}

const palette = [
  [-1, 23, 87, 118], [-0.55, 31, 106, 141], [-0.32, 49, 137, 164],
  [-0.22, 76, 169, 182], [-0.08, 130, 211, 201], [-0.02, 183, 230, 206],
  [0, 255, 248, 221], [0.07, 251, 226, 166], [0.19, 230, 222, 156],
  [0.38, 168, 204, 130], [0.62, 103, 171, 117], [0.97, 46, 121, 99],
  [1.8, 22, 83, 80],
]

function terrain(ctx) {
  const { width, height } = image
  const pixels = ctx.createImageData(width, height)
  const above = new Float32Array(width)
  for (let y = 0; y < height; y++) {
    let left = -0.3
    for (let x = 0; x < width; x++) {
      const z = elevation(x, y)
      const slope = z * 2 - left - above[x]
      const step = z < 0 ? 0.1 : 0.064
      const band = Math.floor(z / step)
      const contour = Math.floor(left / step) !== band || Math.floor(above[x] / step) !== band
      const shade = Math.max(0.78, Math.min(1.18, 1 + slope * 4))
        * (contour ? (z < 0 ? 1.075 : 0.84) : 1)
      let i = 1
      while (i < palette.length - 1 && z > palette[i][0]) i++
      const a = palette[i - 1], b = palette[i], t = (z - a[0]) / (b[0] - a[0])
      const offset = (y * width + x) * 4
      for (let c = 0; c < 3; c++) {
        pixels.data[offset + c] = (a[c + 1] * (1 - t) + b[c + 1] * t) * shade
      }
      pixels.data[offset + 3] = 255
      above[x] = left = z
    }
  }
  ctx.putImageData(pixels, 0, 0)
}

function printDetails(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.27)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  for (let x = 120; x < image.width; x += 170) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, image.height)
  }
  for (let y = 70; y < image.height; y += 140) {
    ctx.moveTo(0, y)
    ctx.lineTo(image.width, y)
  }
  ctx.stroke()
  const route = new Path2D('M322 787 C435 751 471 665 480 607 S602 509 649 451 S733 447 777 505 S871 515 908 573 S1004 672 1041 640')
  ctx.lineWidth = 10
  ctx.strokeStyle = '#fff6c6'
  ctx.stroke(route)
  ctx.lineWidth = 4
  ctx.setLineDash([12, 8])
  ctx.strokeStyle = '#c66438'
  ctx.stroke(route)
  ctx.setLineDash([])
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  for (const [x, y, text, sea] of [
    [639, 340, '솔 바 람 섬'], [821, 641, '솔개천'], [260, 723, '서쪽 해변'],
    [1287, 396, '작은여울섬'], [148, 518, '모 래 만', true], [826, 981, '남 쪽 해 협', true],
    [1356, 644, '동 쪽 수 로', true], [967, 183, '달 빛 만', true],
  ]) {
    ctx.font = 'bold 27px sans-serif'
    ctx.lineWidth = 5
    ctx.strokeStyle = sea ? '#206783aa' : '#fff9daaf'
    ctx.fillStyle = sea ? '#e0f4f2' : '#244635'
    ctx.strokeText(text, x, y)
    ctx.fillText(text, x, y)
  }
}

export function makeMap() {
  const canvas = Object.assign(document.createElement('canvas'), image)
  const ctx = canvas.getContext('2d', { alpha: false })
  terrain(ctx)
  printDetails(ctx)
  return canvas
}
