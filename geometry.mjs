export const image = Object.freeze({ width: 1600, height: 1120 })
export const middle = Object.freeze({ x: image.width / 2, y: image.height / 2 })

const clamp = (x, min, max) => Math.max(min, Math.min(max, x))

// Camera centers and annotations live in image pixels. Only the transform
// converts to the CSS pixel coordinates of a particular panel.
export function camera(size, center = middle, zoom = 1) {
  const { width, height } = size
  if (!(width > 0 && height > 0)) throw new RangeError('Empty viewport')
  zoom = clamp(zoom, 1, 6)
  const scale = Math.min(width / image.width, height / image.height) * zoom
  function bound(c, span, source) {
    const half = Math.min(source / 2, span / (2 * scale))
    return clamp(c, half, source - half)
  }
  return {
    width, height, scale, zoom,
    x: bound(center.x, width, image.width),
    y: bound(center.y, height, image.height),
  }
}

export function project(view, point) {
  return {
    x: (point.x - view.x) * view.scale + view.width / 2,
    y: (point.y - view.y) * view.scale + view.height / 2,
  }
}

export function unproject(view, pixel) {
  return {
    x: (pixel.x - view.width / 2) / view.scale + view.x,
    y: (pixel.y - view.height / 2) / view.scale + view.y,
  }
}

export function contains(point) {
  return point.x >= 0 && point.x <= image.width && point.y >= 0 && point.y <= image.height
}

export function pan(view, dx, dy) {
  return camera(view, { x: view.x - dx / view.scale, y: view.y - dy / view.scale }, view.zoom)
}

export function zoomAt(view, pixel, zoom) {
  const anchor = unproject(view, pixel)
  const next = camera(view, view, zoom)
  const after = project(next, anchor)
  return pan(next, pixel.x - after.x, pixel.y - after.y)
}
