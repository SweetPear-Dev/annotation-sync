import { camera, contains, image, middle, pan, project, unproject, zoomAt } from './geometry.mjs'
import { makeMap } from './island.mjs'

const $ = selector => document.querySelector(selector)
const drawMap = makeMap()
const pad = id => String(id).padStart(2, '0')
const coords = p => 'X ' + p.x.toFixed(1) + ' · Y ' + p.y.toFixed(1)
const panels = []
const points = new Map()
let nextId, selected, adding

function setMode(canAdd) {
  adding = canAdd
  $('#add').setAttribute('aria-pressed', adding)
  $('#move').setAttribute('aria-pressed', !adding)
  $('#panels').classList.toggle('move', !adding)
}

function select(id, reveal = true) {
  selected = id
  const point = points.get(id)
  for (const panel of panels) {
    if (point && reveal) panel.reveal(point)
    panel.render()
  }
  for (const item of $('.items').children) {
    const active = Number(item.value) === selected
    item.setAttribute('aria-pressed', active)
    if (active && reveal) {
      const list = item.parentNode
      list.scrollLeft += item.getBoundingClientRect().left - list.getBoundingClientRect().left
        - (list.clientWidth - item.offsetWidth) / 2
    }
  }
  $('#source').replaceChildren()
  if (point) {
    const title = document.createElement('strong')
    title.textContent = '원본 좌표'
    $('#source').append(title, coords(point))
  } else {
    $('#source').textContent = '지점을 추가하세요'
  }
  $('#delete').disabled = !point
}

function updateList(id) {
  const items = []
  for (const key of points.keys()) {
    const button = document.createElement('button')
    button.value = key
    button.textContent = pad(key)
    button.setAttribute('aria-label', '지점 ' + key + ' 선택')
    button.onclick = () => select(key)
    items.push(button)
  }
  $('.items').replaceChildren(...items)
  $('#count').textContent = points.size
  for (const panel of panels) panel.syncMarkers()
  select(id)
}

function addPoint(point) {
  if (!contains(point)) return
  points.set(nextId, point)
  updateList(nextId++)
}

function reset() {
  points.clear()
  points.set(1, { x: 710, y: 449 })
  points.set(2, { x: 919, y: 589 })
  points.set(3, { x: 480, y: 607 })
  nextId = 4
  setMode(true)
  panels[0].reset(middle, 1)
  panels[1].reset(points.get(1), 2.2)
  updateList(1)
}

function createPanel(label, title) {
  const root = $('#panel').content.firstElementChild.cloneNode(true)
  $('#panels').append(root)
  const find = selector => root.querySelector(selector)
  find('h2').textContent = title + ' (' + label + ')'

  root.setAttribute('aria-label', '화면 ' + label)
  const stage = find('.stage')
  const ctx = find('canvas').getContext('2d')
  const markers = new Map()
  let moving, lastView
  function moveMarker(event) {
    if (!moving || moving.pointer !== event.pointerId) return
    const cursor = local(event)
    const dx = cursor.x - moving.start.x, dy = cursor.y - moving.start.y
    if (!moving.changed && Math.hypot(dx, dy) < 4) return
    const point = {
      x: moving.origin.x + dx / view.scale,
      y: moving.origin.y + dy / view.scale,
    }
    if (!contains(point)) return
    moving.changed = true
    points.set(moving.key, point)
    // Hold the current camera steady while dragging, even near the edges.
    select(moving.key, false)
  }
  stage.setAttribute('aria-label', '지도 ' + label + '. 방향키로 이동, 더하기와 빼기로 확대 및 축소, Enter로 중앙에 지점 추가')
  let view = camera(stage.getBoundingClientRect())

  function syncMarkers() {
    for (const [key, marker] of markers) {
      if (!points.has(key)) {
        marker.remove()
        markers.delete(key)
      }
    }
    for (const key of points.keys()) {
      if (markers.has(key)) continue
      const marker = document.createElement('button')
      marker.className = 'pin'
      marker.textContent = pad(key)
      marker.setAttribute('aria-label', '화면 ' + label + ' 지점 ' + key)
      marker.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return
        marker.setPointerCapture(event.pointerId)
        moving = { key, pointer: event.pointerId, start: local(event), origin: points.get(key) }
      }
      marker.onpointermove = moveMarker
      marker.onlostpointercapture = event => {
        if (moving?.pointer !== event.pointerId) return
        if (moving.changed && points.has(key)) select(key)
        moving = undefined
      }
      marker.onclick = () => select(key)
      find('.markers').append(marker)
      markers.set(key, marker)
    }
  }

  function render(forceMap = false) {
    // The canvas backing store is in device pixels. Marker buttons, pointer
    // events and camera calculations always use CSS pixels.
    const { width, height, scale, zoom } = view
    const sx = ctx.canvas.width / width, sy = ctx.canvas.height / height
    const origin = project(view, { x: 0, y: 0 })
    if (view !== lastView || forceMap) {
      ctx.setTransform(sx, 0, 0, sy, 0, 0)
      ctx.clearRect(0, 0, width, height)
      drawMap(ctx, origin, view)
      // In this example only, one source pixel represents one metre.
      const meters = [500, 200, 100, 50, 20, 10].find(length => length * scale <= 96) ?? 1
      find('.scale').style.width = meters * scale + 'px'
      find('.scale').textContent = meters + ' m'
      lastView = view
    }
    const output = find('.readout output')
    output.textContent = '—'
    for (const [key, point] of points) {
      const marker = markers.get(key)
      const position = project(view, point)
      marker.style.left = position.x + 'px'
      marker.style.top = position.y + 'px'
      marker.hidden = position.x < 0 || position.x > width || position.y < 0 || position.y > height
      marker.setAttribute('aria-pressed', key === selected)
      if (key === selected) output.textContent = marker.hidden ? '화면 밖' : coords(position)
    }
    find('.zoom output').textContent = Math.round(zoom * 100) + '%'
    find('.minus').disabled = zoom <= 1
    find('.plus').disabled = zoom >= 6
  }

  function reveal(point) {
    const { x, y } = project(view, point)
    if (x < 20 || x > view.width - 20 || y < 20 || y > view.height - 20) {
      view = camera(view, point, view.zoom)
    }
  }

  function resize() {
    const size = stage.getBoundingClientRect()
    if (!size.width || !size.height) return
    view = camera(size, view, view.zoom)
    ctx.canvas.width = Math.round(view.width * devicePixelRatio)
    ctx.canvas.height = Math.round(view.height * devicePixelRatio)
    render()
  }
  new ResizeObserver(resize).observe(stage)
  resize()

  function local(event) {
    const rect = stage.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  function zoomBy(factor, cursor = { x: view.width / 2, y: view.height / 2 }) {
    view = zoomAt(view, cursor, view.zoom * factor)
    render()
  }
  find('.plus').onclick = () => zoomBy(1.25)
  find('.minus').onclick = () => zoomBy(0.8)
  find('.fit').onclick = () => { view = camera(view); render() }
  stage.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.deltaY || drag || moving) return
    event.preventDefault()
    zoomBy(event.deltaY < 0 ? 1.13 : 1 / 1.13, local(event))
  }, { passive: false })

  let drag
  stage.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return
    stage.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, start: local(event), view, moved: false }
  }
  stage.onpointermove = event => {
    if (drag?.id !== event.pointerId) return
    const p = local(event)
    const dx = p.x - drag.start.x, dy = p.y - drag.start.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    stage.classList.add('drag')
    view = pan(drag.view, dx, dy)
    render()
  }
  stage.onpointerup = event => {
    if (drag?.id !== event.pointerId) return
    if (!drag.moved && adding) addPoint(unproject(view, local(event)))
  }
  stage.onlostpointercapture = event => {
    if (drag?.id !== event.pointerId) return
    drag = undefined
    stage.classList.remove('drag')
  }
  stage.onkeydown = event => {
    if (event.target !== stage || event.ctrlKey || event.metaKey) return
    const directions = { ArrowLeft: [48, 0], ArrowRight: [-48, 0], ArrowUp: [0, 48], ArrowDown: [0, -48] }
    if (directions[event.key]) view = pan(view, ...directions[event.key])
    else if (event.key === '+' || event.key === '=') zoomBy(1.25)
    else if (event.key === '-') zoomBy(0.8)
    else if (event.key === 'Enter' && adding) addPoint({ x: view.x, y: view.y })
    else return
    event.preventDefault()
    render()
  }

  return {
    syncMarkers, render, reveal,
    reset(center, zoom) {
      stage.style.removeProperty('height')
      stage.style.removeProperty('width')
      view = camera(stage.getBoundingClientRect(), center, zoom)
    },
  }
}

panels.push(createPanel('A', '기준 지도'), createPanel('B', '비교 지도'))
$('#delete').onclick = () => {
  points.delete(selected)
  updateList([...points.keys()].at(-1))
}
$('#reset').onclick = reset
$('#add').onclick = () => setMode(true)
$('#move').onclick = () => setMode(false)
reset()

// The first paint may use the system font. Refresh labels once web fonts
// finish loading, leaving any existing marker selection and camera intact.
document.fonts.ready.then(() => {
  for (const panel of panels) panel.render(true)
})
