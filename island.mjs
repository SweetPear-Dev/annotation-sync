import { image } from './geometry.mjs'

// A fictional coastal town. Every landmark and control point is expressed in
// the same 1600 by 1120 coordinate space as the annotations.
const shoreline = new Path2D(
  'M-20 -20H1360 Q1348 72 1234 158 T1116 283 L1111 309 Q1074 355 1068 419' +
  'L1043 432 1023 532 1075 542 1061 612 1014 603 1003 655 1082 670 1073 718' +
  'L994 702 977 795 953 790 969 697 915 688 Q843 692 827 734' +
  'Q797 829 696 862 L569 900 587 945 553 959 536 912' +
  'L466 938 481 982 414 1005 399 959 335 982 Q181 1038 155 1140H-20Z' +
  'M1235 470 Q1278 433 1324 479 T1421 520 Q1489 490 1530 585' +
  'L1620 660V1046 Q1547 966 1511 890 Q1468 834 1353 843 Q1300 878 1254 828' +
  'L1258 754 1203 727 1212 663 1165 652 1178 610 1217 620 Q1190 514 1235 470Z'
)
const river = 'M343 -20C472 115 432 250 541 303 S552 434 664 496 S858 535 1019 565'

const parks = [
  'M-20 414C120 371 160 123 342 179L419 83 375 -30H-20Z',
  'M769 -30 Q756 95 845 106 T978 185 Q1042 230 1037 305 L1117 334 1441 -30Z',
  'M-10 807L176 752 267 851 352 867 365 928 205 1140H-10Z',
  'M714 282L877 244 904 361 739 398Z',
  'M399 387L483 362 510 458 423 483Z',
  'M549 714L634 686 670 790 579 818Z',
  'M1238 668L1383 634 1482 691 1605 666V1060H1197Z',
  'M1320 435L1210 451 1190 558 1257 562 1378 542Z'
]

// At closer zoom levels, parcels within each district have individual
// footprints. Clip the street pattern to the outline of the district.
const districts = [
  [-100, 432, 520, 460, -18], [206, 211, 404, 282, -13],
  [394, 29, 535, 397, -14], [690, 261, 431, 355, -14],
  [266, 632, 460, 364, -18], [740, 465, 314, 371, 11],
  [1227, 542, 397, 318, 19],
]

const mainRoads = [
  'M-25 778L695 524Q768 500 826 459Q863 432 912 454L1501 678Q1576 703 1620 700',
  'M625 -20L705 360Q729 484 681 588L553 921',
  'M462 937Q830 788 875 659L1067 122Q1104 48 1148 -10',
]
const streets = [
  'M-20 480L224 399 580 310 1129 184', 'M85 359L262 593 398 959',
  'M262 593L646 462 973 374 1064 374', 'M510 317L606 546 672 728',
  'M224 399L154 239 429 153 911 39', 'M646 462L611 314 560 127',
  'M313 190L425 510 503 695 553 921', 'M712 414L992 343 1094 305',
  'M100 801L630 629 802 671 1000 687', 'M411 83L602 50 740 269',
  'M537 545L441 280 382 181', 'M482 672L526 787 419 835',
  'M717 631L670 756 764 775', 'M674 587L779 622 853 617',
  'M1209 617L1266 508 1406 566 1501 678 1593 835', 'M1260 766L1393 637',
]
const waterfront = 'M233 991L675 836 Q788 801 812 733 T927 660 L974 671 1027 389Q1050 238 1176 175'
const buildings = [
  [686,404,43,51,-14], [752,412,14,31,-14], [919,374,38,30,11],
  [399,706,43,23,-18], [717,683,46,25,11], [761,675,17,46,11],
  [881,592,29,34,11], [1300,573,47,32,19], [525,803,35,40,-18],
]

function drawDistrict(ctx, x, y, width, height, degrees) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(degrees * Math.PI / 180)
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  ctx.fillStyle = '#f4f1eb'
  ctx.fillRect(0,0,width,height)
  ctx.fillStyle = '#fff'
  for (let i=0; i<width; i+=72) ctx.fillRect(i,0,8,height)
  for (let j=0; j<height; j+=49) ctx.fillRect(0,j,width,6)
  ctx.fillStyle = '#e3e1db'
  for (let i=14; i<width; i+=72) {
    for (let j=12; j<height; j+=49) {
      ctx.fillRect(i,j,29,12)
      ctx.fillRect(i,j+16,29,13)
      ctx.fillRect(i+34,j,16,29)
    }
  }
  ctx.restore()
}

function drawBase(ctx) {
  const line = (d, color, width) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(typeof d === 'string' ? new Path2D(d) : d)
  }
  const fill = (d,color) => {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
  }
  ctx.lineJoin = 'round'
  ctx.fillStyle = '#b5def6'
  ctx.fillRect(0,0,image.width,image.height)
  line(shoreline,'#89beda',3)
  ctx.save()
  ctx.clip(shoreline)
  ctx.fillStyle = '#ebefdd'
  ctx.fillRect(0,0,image.width,image.height)
  districts.forEach(d => drawDistrict(ctx,...d))
  parks.forEach(d => fill(d,'#b6deb2'))
  fill('M-20 324Q124 89 270 112L321 -10H-20Z M863 -10Q955 67 1052 141L1089 139 1264 -10Z M1273 849Q1419 654 1610 798V1060H1251Z','#96ce9e')
  fill('M752 329Q886 260 860 335T752 329','#a5d6f2')
  const footpath = 'M733 298L852 266 890 350 760 379Z M439 401L469 391 491 450 431 465Z M1312 721L1393 704 1493 765 1561 885'
  line(footpath, '#fcfbea', 5)
  for (const [x,y,w,h,deg] of buildings) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(deg * Math.PI / 180)
    ctx.fillStyle = '#c4d5e3'
    ctx.fillRect(0,0,w,h)
    ctx.restore()
  }
  line(shoreline, '#e8dabb', 13)
  line(river, '#c0e1b3', 65)
  line(river, '#fff', 42)
  line(river, '#abd9f4', 33)
  for (const street of [...streets,waterfront]) line(street,'#d0cfca',14)
  for (const street of [...streets,waterfront]) line(street,'#fff',11)
  ctx.restore()
  for (const road of mainRoads) line(road, '#c9aa71', 23)
  for (const road of mainRoads) line(road, '#ffe198', 19)
  const rail = 'M258 -20Q217 154 434 290L786 611Q877 694 949 702'
  line(rail, '#88939e', 9)
  ctx.setLineDash([12,8])
  line(rail, '#fbfcfd', 5)
  ctx.setLineDash([])
  line('M684 519L729 560', '#fff', 23)
  line('M684 519L729 560', '#3574a8', 17)
  line('M684 519L729 560', '#fff', 6)
}

// Staggered label levels preserve legibility when the two cameras differ.
// Draw type at viewport resolution so it stays crisp at any zoom.
const labels = [
  [187,129,'솔바람산','park'], [1058,105,'달빛공원','park'],
  [804,323,'해솔공원','park'], [1336,779,'바람섬','park'],
  [552,201,'해솔동','area',0], [435,721,'물빛동','area',0],
  [909,782,'해솔항','sea',0], [1257,296,'달 빛 만','sea',0],
  [1115,991,'남 쪽 해 협','sea',0], [166,563,'서해시장','place'],
  [250,896,'모래공원','park'], [673,563,'해솔역','station'],
  [435,417,'온길공원','park',.5], [717,695,'온길초등학교','place',.5],
  [933,394,'해솔중학교','place',.5], [886,640,'해양박물관','place',.55],
  [449,246,'해솔도서관','place',.55], [814,536,'솔개천','sea',.34],
  [1124,534,'바람대교','road',.6], [601,741,'달맞이공원','park',.6],
  [603,341,'온길교','road',.7], [817,458,'해솔로','road',.7],
  [996,259,'남항로','road',.7], [584,570,'수변길','road',.92],
]
const colors = { sea:'#285c89', park:'#22643b', area:'#485363', place:'#495866', road:'#6a543b', station:'#12599a' }

export function makeMap() {
  const map = document.createElement('canvas')
  // Cache the roads and buildings. Only the labels depend on the viewer's scale.
  map.width = image.width * 2
  map.height = image.height * 2
  const ctx = map.getContext('2d', { alpha:false })
  ctx.scale(2,2)
  drawBase(ctx)
  return function draw(canvas, origin, view) {
    const { scale } = view
    const width = image.width * scale, height = image.height * scale
    canvas.drawImage(map, origin.x, origin.y, width, height)
    canvas.save()
    canvas.beginPath()
    canvas.rect(origin.x, origin.y, width, height)
    canvas.clip()
    canvas.lineJoin = 'round'
    canvas.textAlign = 'center'
    canvas.textBaseline = 'middle'
    for (const [x,y,name,type,min=.24] of labels) {
      if (scale < min) continue
      const size = type === 'area' ? 16 : type === 'road' ? 13 : 14
      const left = origin.x + x*scale, top = origin.y + y*scale
      if (top < size || top > view.height - size) continue
      canvas.font = '700 ' + size + 'px "Pretendard GOV", "Malgun Gothic", sans-serif'
      const margin = canvas.measureText(name).width / 2 + 4
      if (left < margin || left > view.width - margin) continue
      if (left - margin < 120 && top > view.height - 46) continue
      canvas.lineWidth = 3
      canvas.strokeStyle = '#ffffffe0'
      canvas.fillStyle = colors[type]
      canvas.strokeText(name, left, top)
      canvas.fillText(name, left, top)
    }
    canvas.restore()
  }
}
