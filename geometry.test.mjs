import test from 'node:test'
import assert from 'node:assert/strict'
import { camera, contains, image, middle, pan, project, unproject, zoomAt } from './geometry.mjs'

function close(actual, expected) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-8,
    JSON.stringify({ actual, expected }))
}

test('different aspect ratios, centers and scales preserve source coordinates', () => {
  for (const size of [image, { width: 216, height: 350 }, { width: 1000.2, height: 405.8 }]) {
    for (const zoom of [1, 2.4, 5.5]) {
      const view = camera(size, { x: 283.87, y: 401.5 }, zoom)
      for (const p of [{ x: 0, y: 0 }, middle, { x: 1600, y: 1120 }]) {
        close(unproject(view, project(view, p)), p)
      }
    }
  }
})

test('a click in A corresponds to the same landmark in a panned and zoomed B', () => {
  const a = camera({ width: 800, height: 560 })
  const b = pan(camera({ width: 400, height: 280 }, middle, 4), -40, 30)
  const landmark = unproject(a, { x: 450, y: 250 })
  close(landmark, { x: 900, y: 500 })
  close(project(b, landmark), { x: 260, y: 110 })
  close(project(camera({ width: 500, height: 350 }, b, b.zoom), landmark), { x: 325, y: 137.5 })
})

test('zoom anchors the cursor until a source edge constrains movement', () => {
  const a = camera({ width: 640, height: 448 })
  const pixel = { x: 107, y: 200 }
  const b = zoomAt(a, pixel, 3.25)
  close(unproject(a, pixel), unproject(b, pixel))
  assert.equal(zoomAt(b, pixel, 100).zoom, 6)
  assert.deepEqual(zoomAt(b, pixel, 0), a)
})

test('pan clamps to image edges and cannot displace a fully visible image', () => {
  const a = camera(image)
  assert.deepEqual(pan(a, 77, -33), a)
  close(pan(camera(image, middle, 2), -5000, 5000), { x: 1200, y: 280 })
})

test('letterbox areas reject clicks and hidden panels do not yield invalid transforms', () => {
  const view = camera({ width: 800, height: 900 })
  assert.equal(contains(unproject(view, { x: 400, y: 20 })), false)
  assert.equal(contains(unproject(view, { x: 400, y: 170 })), true)
  assert.throws(() => camera({ width: 0, height: 100 }), RangeError)
})

test('dragging a marker scales displacement across independent views', () => {
  const size = { width: 640, height: 448 }
  const a = camera(size)
  const b = camera(size, { x: 710, y: 449 }, 2.2)
  const start = project(a, b)
  const moved = unproject(a, { x: start.x + 40, y: start.y + 17 })
  close(project(b, moved), { x: 320 + 88, y: 224 + 37.4 })
})

test('a long sequence of zooms does not accumulate visible rounding error', () => {
  const anchor = { x: 100.3125, y: 200.625 }
  const initial = camera({ width: 568.9, height: 398.23 }, middle, 2)
  let view = initial
  for (let i = 0; i < 1000; i++) {
    view = zoomAt(zoomAt(view, anchor, 3.1), anchor, 2)
  }
  close(view, initial)
})
