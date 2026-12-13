// The snowy village, all drawn in code: terrain with a sledding hill and a frozen rink, half-timbered
// and plank houses, pine forest, mountains, the big tree in the square, lamp posts and string lights.
// No model or image files.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ---------- helpers ----------
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const pick = (a) => a[Math.floor(rand() * a.length)]
const ss = THREE.MathUtils.smoothstep
const PLAZA = 34

export const RINK = { x: -52, z: -24, r: 15 }
const HILL = { x: 116, z: -74, r: 34, h: 26 }

function baseHeight(x, z) {
  const r = Math.hypot(x, z)
  const k = ss(r, PLAZA, PLAZA + 50)
  const hills = Math.sin(x * 0.045) * 3 + Math.cos(z * 0.05) * 3 + Math.sin((x + z) * 0.018) * 6 + Math.cos(x * 0.11 - z * 0.07) * 1.2
  const mound = HILL.h * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / (2 * HILL.r ** 2))
  return k * (hills + (r - PLAZA) * 0.16) + mound
}
const RINK_Y = baseHeight(RINK.x, RINK.z)
export function height(x, z) {
  const b = baseHeight(x, z)
  const w = 1 - ss(Math.hypot(x - RINK.x, z - RINK.z), RINK.r + 3, RINK.r + 16)
  return b + (RINK_Y - b) * w
}
export const rinkY = RINK_Y

// sledding track: from the hilltop down towards the village
export const TRACK = new THREE.CatmullRomCurve3(
  [[112, -70], [97, -63], [86, -48], [72, -36], [58, -30], [46, -22]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false, 'catmullrom', 0.5,
)
export const TRACK_W = 4

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 4
  return t
}

const plankTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, w, h)
  const rows = 8
  for (let i = 0; i < rows; i++) {
    const y = (i * h) / rows
    const v = 205 + rand() * 45
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(0, y, w, h / rows)
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgba(80,60,40,${rand() * 0.08})`
      g.fillRect(rand() * w, y + rand() * (h / rows), 20 + rand() * 60, 1)
    }
    g.fillStyle = 'rgba(40,25,15,.5)'; g.fillRect(0, y, w, 2)
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y + 2, w, 1)
  }
})
const plasterTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#eee'; g.fillRect(0, 0, w, h)
  for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${rand() * 0.06})`; g.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 4) }
})
const shingleTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h)
  const rows = 10, cols = 8
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols + 1; c++) {
    const x = ((c + (r % 2) * 0.5) * w) / cols, y = (r * h) / rows
    const v = 170 + rand() * 70
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, y + 1, w / cols - 2, h / rows - 2)
  }
})

export const glowTex = canvasTex(128, 128, (g, w) => {
  const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd; g.fillRect(0, 0, w, w)
})
glowTex.wrapS = glowTex.wrapT = THREE.ClampToEdgeWrapping

const M = {
  snow: new THREE.MeshStandardMaterial({ color: '#e9eff9', roughness: 0.8 }),
  trim: new THREE.MeshStandardMaterial({ color: '#f4eee2', roughness: 0.7 }),
  beam: new THREE.MeshStandardMaterial({ color: '#4a2e1e', roughness: 0.9 }),
  darkWood: new THREE.MeshStandardMaterial({ color: '#5a3a26', roughness: 0.9 }),
  fence: new THREE.MeshStandardMaterial({ color: '#efe7d8', roughness: 0.8 }),
  stone: new THREE.MeshStandardMaterial({ color: '#86827c', roughness: 0.95 }),
  iron: new THREE.MeshStandardMaterial({ color: '#23232a', roughness: 0.5, metalness: 0.6 }),
  window: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45c', emissiveIntensity: 2.6 }),
  lantern: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc27a', emissiveIntensity: 3.2 }),
  door: new THREE.MeshStandardMaterial({ color: '#5a2f1c', roughness: 0.8 }),
  pine: new THREE.MeshStandardMaterial({ color: '#37704f', roughness: 0.9 }),
  wreath: new THREE.MeshStandardMaterial({ color: '#24563a', roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: '#c0262f', roughness: 0.6 }),
  ice: new THREE.MeshStandardMaterial({ color: '#b9d6ee', roughness: 0.12, metalness: 0.25 }),
}
const shutterMats = ['#2f5d46', '#8a2a2a', '#2c4a6e', '#3b3b3b'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }))

function glowDecal(color, size, opacity = 0.5) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  )
  m.rotation.x = -Math.PI / 2
  m.userData.keep = true
  return m
}
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m }

// Merge every static mesh under `root` into one mesh per material (far fewer draw calls).
function bake(root) {
  root.updateMatrixWorld(true)
  const groups = new Map(), keep = []
  root.traverse((o) => {
    if (o.userData.keep) { keep.push(o); return }
    if (!o.isMesh) return
    if (o.parent && o.parent.userData.keep) return
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    if (g.index) g = g.toNonIndexed()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    g.clearGroups()
    const key = o.material.uuid
    if (!groups.has(key)) groups.set(key, { mat: o.material, geos: [] })
    groups.get(key).geos.push(g)
  })
  const out = new THREE.Group()
  for (const { mat, geos } of groups.values()) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat)
    m.castShadow = !mat.emissive || mat.emissiveIntensity < 1
    m.receiveShadow = true
    out.add(m)
  }
  for (const k of keep) { const p = k.getWorldPosition(new THREE.Vector3()); const q = k.getWorldQuaternion(new THREE.Quaternion()); const s = k.getWorldScale(new THREE.Vector3()); k.removeFromParent(); k.position.copy(p); k.quaternion.copy(q); k.scale.copy(s); out.add(k) }
  return out
}

// ---------- sky ----------
function makeSky() {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color('#071230') }, mid: { value: new THREE.Color('#1c3670') }, bot: { value: new THREE.Color('#4f6ea8') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, mid, bot; varying vec3 vP;
        void main(){ float h = vP.y; vec3 c = mix(bot, mid, smoothstep(-0.02, 0.2, h)); c = mix(c, top, smoothstep(0.2, 0.8, h)); gl_FragColor = vec4(c,1.); }`,
    }),
  ))
  const n = 1500, pos = new Float32Array(n * 3), sz = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const th = rand() * Math.PI * 2, y = 0.2 + rand() * 0.8, r = Math.sqrt(1 - y * y)
    pos.set([Math.cos(th) * r * 850, y * 850, Math.sin(th) * r * 850], i * 3)
    sz[i] = 0.6 + rand() ** 3 * 2.6
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  sg.setAttribute('size', new THREE.BufferAttribute(sz, 1))
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: `attribute float size; uniform float t; varying float vA;
      void main(){ vA = (0.5 + 0.45*sin(t*1.3 + position.x*0.07 + position.z*0.05)) * smoothstep(150., 500., position.y); gl_PointSize = size*2.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.97,.9), vA*smoothstep(.5,.0,d)); }',
  }))
  g.add(stars)
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#fff4dc', fog: false, toneMapped: false, depthWrite: false }))
  moon.scale.setScalar(150); moon.position.set(-330, 300, -520)
  const disc = new THREE.Mesh(new THREE.CircleGeometry(20, 40), new THREE.MeshBasicMaterial({ color: '#fffaf0', fog: false, toneMapped: false }))
  disc.position.copy(moon.position); disc.lookAt(0, 0, 0)
  g.add(moon, disc)
  return { group: g, stars }
}

// ---------- terrain, paths, mountains ----------
function makeTerrain() {
  const geo = new THREE.PlaneGeometry(900, 900, 260, 260)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  geo.computeVertexNormals()
  const ground = new THREE.Mesh(geo, M.snow)
  ground.receiveShadow = true

  const g = new THREE.Group()
  g.add(ground)
  const pathMat = new THREE.MeshStandardMaterial({ color: '#d3dbe8', roughness: 0.95, transparent: true, opacity: 0.85, depthWrite: false })
  const ring = new THREE.Mesh(new THREE.RingGeometry(9, 14, 64), pathMat)
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(5, 26), pathMat)
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.03, 26)
  g.add(ring, lane)

  const mtnMat = new THREE.MeshStandardMaterial({ color: '#dbe4f4', roughness: 1, flatShading: true })
  const rockMat = new THREE.MeshStandardMaterial({ color: '#5b6d90', roughness: 1, flatShading: true })
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.2, R = 330 + rand() * 120
    const hgt = 90 + rand() * 130, rad = 80 + rand() * 70
    const m = new THREE.Group()
    m.add(new THREE.Mesh(new THREE.ConeGeometry(rad, hgt, 7, 1), rockMat))
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.52, hgt * 0.52, 7, 1), mtnMat)
    cap.position.y = hgt * 0.24 + 0.5
    m.add(cap)
    m.position.set(Math.cos(a) * R, hgt / 2 - 12, Math.sin(a) * R)
    m.rotation.y = rand() * 3
    g.add(m)
  }
  return g
}

// ---------- sled run ----------
function makeSledRun(world) {
  const g = new THREE.Group()
  const N = 160, L = TRACK.getLength()
  const pos = [], idx = []
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = TRACK.getPointAt(u), t = TRACK.getTangentAt(u)
    const n = new THREE.Vector3(t.z, 0, -t.x).normalize()
    for (const s of [-1, 1]) {
      const q = p.clone().addScaledVector(n, s * (TRACK_W + 0.6))
      pos.push(q.x, height(q.x, q.z) + 0.06, q.z)
    }
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals()
  const run = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d6e1f2', roughness: 0.45, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }))
  run.receiveShadow = true
  g.add(run)
  // red/white poles along both sides
  const poleMats = [M.red, M.trim]
  const markers = new THREE.Group()
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, p = TRACK.getPointAt(u), t = TRACK.getTangentAt(u)
    const n = new THREE.Vector3(t.z, 0, -t.x).normalize()
    for (const s of [-1, 1]) {
      const q = p.clone().addScaledVector(n, s * (TRACK_W + 1.2))
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), poleMats[i % 2])
      pole.position.set(q.x, height(q.x, q.z) + 0.8, q.z)
      markers.add(pole)
    }
  }
  // start hut
  const s0 = TRACK.getPointAt(0), t0 = TRACK.getTangentAt(0)
  const hut = new THREE.Group()
  hut.add(box(4, 0.3, 4, M.darkWood, 0, 0.15, 0))
  for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) hut.add(box(0.2, 3, 0.2, M.darkWood, x, 1.5, z))
  hut.add(box(4.6, 0.3, 4.6, M.darkWood, 0, 3.1, 0), box(4.4, 0.35, 4.4, M.snow, 0, 3.4, 0))
  const lamp = box(0.4, 0.5, 0.4, M.lantern, 0, 2.6, 0)
  hut.add(lamp)
  const bk = new THREE.Vector3(t0.z, 0, -t0.x).normalize().multiplyScalar(-(TRACK_W + 6)) // beside the start, out of the camera's way
  hut.position.set(s0.x + bk.x, height(s0.x + bk.x, s0.z + bk.z), s0.z + bk.z)
  const pool = glowDecal('#ffc07a', 10, 0.45); pool.position.set(hut.position.x, hut.position.y + 0.1, hut.position.z)
  g.add(markers, hut, pool)
  world.trackLength = L
  return g
}

// ---------- ice rink ----------
function makeRink() {
  const g = new THREE.Group()
  const ice = new THREE.Mesh(new THREE.CircleGeometry(RINK.r, 64), M.ice)
  ice.rotation.x = -Math.PI / 2; ice.position.y = 0.05
  ice.receiveShadow = true
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RINK.r + 0.3, 0.45, 8, 64), M.snow)
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.1
  g.add(ice, rim)
  // low wooden boards with a gap facing the village
  const gapA = Math.atan2(-RINK.z, -RINK.x)
  const boards = new THREE.Group()
  const bulbs = []
  const n = 48
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    let d = Math.abs(((a - gapA + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI)
    if (d < 0.17) continue
    const seg = (Math.PI * 2 * (RINK.r + 0.6)) / n
    const b = box(seg + 0.05, 0.9, 0.15, M.darkWood, Math.cos(a) * (RINK.r + 0.6), 0.45, Math.sin(a) * (RINK.r + 0.6))
    b.rotation.y = -a + Math.PI / 2
    const top = box(seg + 0.05, 0.12, 0.3, M.snow, b.position.x, 0.96, b.position.z); top.rotation.y = b.rotation.y
    boards.add(b, top)
    if (i % 4 === 0) {
      const post = box(0.12, 2.6, 0.12, M.darkWood, Math.cos(a) * (RINK.r + 0.85), 1.3, Math.sin(a) * (RINK.r + 0.85))
      boards.add(post)
    }
  }
  // lights hanging between posts
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2
    if (Math.abs(((a - gapA + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) < 0.3) continue
    const sag = Math.abs(Math.sin(((a * n) / 8)))
    bulbs.push({ p: new THREE.Vector3(Math.cos(a) * (RINK.r + 0.85), 2.55 - sag * 0.5, Math.sin(a) * (RINK.r + 0.85)), c: ['#ffcf7a', '#ff7a5e', '#ffe3a8', '#9fdcff'][i % 4] })
  }
  g.add(boards)
  const pool = glowDecal('#ffd8a0', RINK.r * 2.6, 0.22); pool.position.y = 0.08
  g.add(pool)
  g.position.set(RINK.x, RINK_Y, RINK.z)
  bulbs.forEach((b) => b.p.add(g.position))
  return { group: g, bulbs }
}

// ---------- pine trees ----------
function pineGeometry(snowy) {
  const parts = []
  const layers = [[2.6, 3.2, 2.2], [2.1, 2.8, 3.8], [1.6, 2.4, 5.2], [1.05, 2.0, 6.5]]
  for (const [r, h, y] of layers) {
    if (snowy) { const c = new THREE.ConeGeometry(r * 0.86, h * 0.42, 9, 1, true); c.translate(0, y + h * 0.29, 0); parts.push(c) }
    else { const c = new THREE.ConeGeometry(r, h, 9); c.translate(0, y, 0); parts.push(c) }
  }
  if (!snowy) { const t = new THREE.CylinderGeometry(0.28, 0.38, 1.6, 6); t.translate(0, 0.8, 0); parts.push(t) }
  return mergeGeometries(parts)
}

function makeForest(avoid) {
  const g = new THREE.Group()
  const spots = []
  const ok = (x, z, minGap) => avoid.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > ar) && spots.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > minGap)
  for (let tries = 0; spots.length < 1000 && tries < 30000; tries++) {
    const a = rand() * Math.PI * 2
    const r = spots.length < 30 ? 28 + rand() * 5 : 74 + rand() ** 0.8 * 210
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (z > 0 && Math.abs(x) < 9) continue
    if (ok(x, z, r < 60 ? 6 : 3.2)) spots.push([x, z, r < 40 ? 0.6 + rand() * 0.3 : 0.7 + rand() * 0.9])
  }
  const green = new THREE.InstancedMesh(pineGeometry(false), M.pine, spots.length)
  const snow = new THREE.InstancedMesh(pineGeometry(true), M.snow, spots.length)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3()
  spots.forEach(([x, z, k], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28)
    s.set(k, k * (0.9 + rand() * 0.35), k)
    p.set(x, height(x, z) - 0.2, z)
    m.compose(p, q, s)
    green.setMatrixAt(i, m); snow.setMatrixAt(i, m)
  })
  green.castShadow = true; green.receiveShadow = true; snow.receiveShadow = true
  g.add(green, snow)
  return { group: g, spots }
}

// ---------- houses ----------
// [wall colour, style]
const LOOKS = [
  ['#9a3029', 'plank'], ['#efe6d3', 'timber'], ['#c79a4f', 'plank'], ['#2f5e62', 'plank'],
  ['#f1e9d8', 'timber'], ['#7a2430', 'plank'], ['#e9dcc4', 'timber'], ['#4a6440', 'plank'], ['#a85f37', 'plank'], ['#f2ead9', 'timber'],
]
const ROOFS = ['#4a3328', '#353b44', '#5a2d24', '#33463d']

function makeHouse({ w = 7, d = 6, h = 4.2, wall, style, roof, big, lights }) {
  const house = new THREE.Group()
  const wallMat = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.88 })
  wallMat.map = (style === 'timber' ? plasterTex : plankTex).clone()
  wallMat.map.repeat.set(w / 4, h / 3); wallMat.map.needsUpdate = true
  const shutter = pick(shutterMats)

  house.add(box(w + 0.3, 0.7, d + 0.3, M.stone, 0, 0.35, 0))
  house.add(box(w, h, d, wallMat, 0, 0.7 + h / 2, 0))
  const rh = w * 0.5, top = 0.7 + h
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)])
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), wallMat)
  gable.position.set(0, top, -d / 2)
  house.add(gable)

  // timber framing on the front, back and sides
  if (style === 'timber') {
    const bt = 0.22
    for (const face of [1, -1]) {
      const z = face * (d / 2 + 0.05)
      for (const x of [-w / 2 + bt / 2, w / 2 - bt / 2, -w * 0.18, w * 0.18]) house.add(box(bt, h, 0.1, M.beam, x, 0.7 + h / 2, z))
      house.add(box(w, bt, 0.1, M.beam, 0, 0.7 + h * 0.5, z), box(w + 0.1, bt, 0.1, M.beam, 0, top - bt / 2, z))
      for (const sx of [-1, 1]) { // braces in the lower corners
        const br = box(bt, h * 0.62, 0.1, M.beam, sx * w * 0.34, 0.7 + h * 0.25, z); br.scale.y = 0.8; br.rotation.z = sx * 0.55; house.add(br)
      }
      // gable beams
      house.add(box(bt, rh * 0.85, 0.1, M.beam, 0, top + rh * 0.42, z))
      for (const sx of [-1, 1]) { const gb = box(bt, Math.hypot(w / 2, rh) * 0.98, 0.1, M.beam, sx * w / 4, top + rh / 2, z); gb.rotation.z = sx * Math.atan2(w / 2, rh); house.add(gb) }
    }
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 + 0.05)
      for (const z of [-d / 2 + 0.11, d / 2 - 0.11, 0]) house.add(box(0.1, h, bt, M.beam, x, 0.7 + h / 2, z))
      house.add(box(0.1, bt, d, M.beam, x, 0.7 + h * 0.5, 0))
    }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) house.add(box(0.3, h, 0.3, M.trim, sx * (w / 2), 0.7 + h / 2, sz * (d / 2))) // corner boards
  }

  // roof: shingled slopes with thick snow, bargeboards on the gables
  const over = 0.8, slope = Math.atan2(rh, w / 2), L = Math.hypot(w / 2, rh) + over
  const roofMat = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.8, map: shingleTex })
  for (const sgn of [-1, 1]) {
    const cx = sgn * (w / 4 + (over / 2) * Math.cos(slope) * 0.6), cy = top + rh / 2 - (over / 2) * Math.sin(slope) * 0.6
    const panel = box(L, 0.28, d + 1.4, roofMat, cx, cy, 0)
    panel.rotation.z = -sgn * slope
    const n = new THREE.Vector3(sgn * Math.sin(slope), Math.cos(slope), 0)
    const snow = box(L - 0.25, 0.42, d + 1.2, M.snow); snow.rotation.z = -sgn * slope
    snow.position.copy(panel.position).addScaledVector(n, 0.32)
    house.add(panel, snow)
    // icicle-ish snow lip along the eave
    const eave = new THREE.Vector3(cx, cy, 0).addScaledVector(new THREE.Vector3(sgn * Math.cos(slope), -Math.sin(slope), 0), L / 2 - 0.1)
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, d + 1.2, 8), M.snow)
    lip.rotation.x = Math.PI / 2; lip.position.copy(eave).addScaledVector(n, 0.3)
    house.add(lip)
    for (const face of [1, -1]) {
      const bb = box(L, 0.3, 0.12, M.trim, cx, cy - 0.05, face * (d / 2 + 0.72)); bb.rotation.z = -sgn * slope
      house.add(bb)
    }
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, d + 1.3, 8), M.snow)
  ridge.rotation.x = Math.PI / 2; ridge.position.y = top + rh + 0.32
  house.add(ridge)

  // chimney
  const cx = w * 0.22, chimY = top + rh * (1 - cx / (w / 2)) + 0.9
  house.add(box(0.9, 2.6, 0.9, M.stone, cx, chimY, -d * 0.18), box(1.15, 0.35, 1.15, M.snow, cx, chimY + 1.45, -d * 0.18))
  const smokeAt = new THREE.Vector3(cx, chimY + 1.8, -d * 0.18)

  // windows with shutters and flower boxes
  const win = (ww, wh, withShutters = true, flowerBox = false) => {
    const g = new THREE.Group()
    g.add(box(ww + 0.3, wh + 0.3, 0.12, M.trim))
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), M.window); glass.position.z = 0.07
    g.add(glass, box(0.08, wh, 0.05, M.trim, 0, 0, 0.09), box(ww, 0.08, 0.05, M.trim, 0, 0, 0.09))
    g.add(box(ww + 0.5, 0.14, 0.35, M.snow, 0, -wh / 2 - 0.2, 0.15))
    if (withShutters) for (const sx of [-1, 1]) {
      const s = box(ww * 0.5, wh + 0.2, 0.08, shutter, sx * (ww / 2 + 0.15 + ww * 0.25), 0, 0.06)
      g.add(s, box(ww * 0.5, 0.1, 0.12, M.snow, s.position.x, wh / 2 + 0.15, 0.08))
    }
    if (flowerBox) {
      g.add(box(ww + 0.2, 0.32, 0.4, M.darkWood, 0, -wh / 2 - 0.42, 0.25), box(ww + 0.1, 0.12, 0.36, M.snow, 0, -wh / 2 - 0.22, 0.25))
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), M.red); b.position.set(-ww / 2 + 0.1 + (i / 5) * (ww - 0.2), -wh / 2 - 0.16, 0.42); g.add(b) }
    }
    return g
  }
  const front = d / 2 + 0.02
  const winY = 0.7 + h * (big ? 0.28 : 0.52)
  // door with porch roof + lantern
  const door = new THREE.Group()
  door.add(box(1.6, 2.5, 0.08, M.trim, 0, 0, -0.03), box(1.3, 2.3, 0.12, M.door))
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 20), M.wreath); wreath.position.set(0, 0.55, 0.1)
  const bow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M.red); bow.position.set(0, 0.25, 0.16)
  door.add(wreath, bow)
  door.position.set(0, 0.7 + 1.15, front)
  house.add(door, box(2, 0.3, 1.2, M.stone, 0, 0.55, front + 0.5))
  const porchY = 0.7 + 2.75
  for (const sgn of [-1, 1]) {
    const pr = box(1.5, 0.12, 1.6, roofMat, sgn * 0.62, porchY, front + 0.75); pr.rotation.z = -sgn * 0.5
    const ps = box(1.45, 0.16, 1.55, M.snow, sgn * 0.6, porchY + 0.13, front + 0.75); ps.rotation.z = -sgn * 0.5
    house.add(pr, ps, box(0.12, 0.12, 1.5, M.beam, sgn * 1.15, porchY - 0.35, front + 0.75))
  }
  const lantern = box(0.28, 0.4, 0.28, M.lantern, 1.15, 0.7 + 2.0, front + 0.15)
  house.add(lantern)

  for (const sx of [-1, 1]) { const wv = win(1.2, 1.3, true, true); wv.position.set(sx * w * 0.3, winY, front); house.add(wv) }
  if (big) {
    for (const sx of [-1, 1]) { const wv = win(1, 1.1, true); wv.position.set(sx * w * 0.3, 0.7 + h * 0.76, front); house.add(wv) }
    // balcony across the upper floor
    const by = 0.7 + h * 0.56, bz = front + 0.75
    house.add(box(w * 0.85, 0.18, 1.5, M.darkWood, 0, by, bz), box(w * 0.85, 0.2, 1.45, M.snow, 0, by + 0.17, bz))
    house.add(box(w * 0.85, 0.12, 0.12, M.darkWood, 0, by + 1.0, bz + 0.7), box(w * 0.85, 0.12, 0.16, M.snow, 0, by + 1.1, bz + 0.7))
    for (let i = 0; i <= 12; i++) house.add(box(0.07, 0.95, 0.07, M.darkWood, -w * 0.425 + (i / 12) * w * 0.85, by + 0.5, bz + 0.7))
    for (const sx of [-1, 1]) house.add(box(0.07, 0.95, 1.4, M.darkWood, sx * w * 0.425, by + 0.5, bz))
    for (const sx of [-1, 1]) house.add(box(0.12, by - 0.7, 0.12, M.darkWood, sx * w * 0.4, (by + 0.7) / 2, bz + 0.6))
  }
  const gw = win(0.9, 0.9, false); gw.position.set(0, top + rh * 0.36, front); house.add(gw)
  for (const sx of [-1, 1]) { const wv = win(1.1, 1.2, true); wv.rotation.y = sx * Math.PI / 2; wv.position.set(sx * (w / 2 + 0.02), winY, 0); house.add(wv) }
  const back = win(1.2, 1.3, true); back.rotation.y = Math.PI; back.position.set(0, winY, -d / 2 - 0.02); house.add(back)

  // picket fence around the front yard with a gate gap
  const yard = 4.2
  const fenceRun = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.45)), ang = Math.atan2(z1 - z0, x1 - x0)
    for (let i = 0; i <= n; i++) { const u = i / n; const p = box(0.1, 0.9, 0.06, M.fence, x0 + (x1 - x0) * u, 0.45, z0 + (z1 - z0) * u); p.rotation.y = -ang; house.add(p) }
    for (const y of [0.3, 0.68]) { const r = box(len, 0.08, 0.05, M.fence, (x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.y = -ang; house.add(r) }
    const cap = box(len, 0.1, 0.16, M.snow, (x0 + x1) / 2, 0.95, (z0 + z1) / 2); cap.rotation.y = -ang; house.add(cap)
  }
  const fx = w / 2 + 0.6, fz = front + yard
  fenceRun(-fx, front - 1, -fx, fz); fenceRun(fx, front - 1, fx, fz)
  fenceRun(-fx, fz, -1.2, fz); fenceRun(1.2, fz, fx, fz)

  // eave lights along the front roof edge
  const bulbs = []
  if (lights) for (let i = 0; i <= 12; i++) {
    const x = -w / 2 - 0.6 + (i / 12) * (w + 1.2)
    bulbs.push(new THREE.Vector3(x, top + rh * (1 - Math.abs(x) / (w / 2 + over)) - 0.3, front + 0.8))
  }

  const pool = glowDecal('#ffb766', 10, 0.32); pool.position.set(0, 0.06, d / 2 + 2.6)
  house.add(pool)
  return { group: house, smokeAt, bulbs, radius: Math.hypot(w / 2 + 1, d / 2 + yard) }
}

// ---------- the big tree ----------
function makeBigTree() {
  const g = new THREE.Group()
  const S = 2.3
  const tree = new THREE.Mesh(pineGeometry(false), M.pine); tree.scale.setScalar(S); tree.castShadow = true
  const snow = new THREE.Mesh(pineGeometry(true), M.snow); snow.scale.setScalar(S)
  g.add(tree, snow)
  const n = 260
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n)
  const cols = ['#ffcf7a', '#ffcf7a', '#ff6b5e', '#7fd4ff', '#ffe9b8'].map((c) => new THREE.Color(c).multiplyScalar(3))
  const m = new THREE.Matrix4(), bulbBase = []
  for (let i = 0; i < n; i++) {
    const u = i / n, y = (1.8 + u * 5.4) * S, r = (2.7 - u * 2.15) * S * 0.98, a = u * Math.PI * 2 * 7.5
    m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); bulbs.setMatrixAt(i, m)
    const c = cols[i % cols.length]; bulbs.setColorAt(i, c); bulbBase.push(c.clone())
  }
  g.add(bulbs)
  const ornGeo = new THREE.SphereGeometry(0.34, 14, 10)
  const ornMats = ['#c3262f', '#d8a93a', '#2f62c9', '#c3262f', '#e8e2d5'].map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: 0.25 }))
  for (let i = 0; i < 46; i++) {
    const u = rand() * 0.92, y = (1.9 + u * 5.2) * S, r = (2.6 - u * 2.1) * S * 0.92, a = rand() * 6.28
    const o = new THREE.Mesh(ornGeo, pick(ornMats)); o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(o)
  }
  const pts = []
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1.1, a = (i / 10) * Math.PI * 2 + Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)) }
  const starGeo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 })
  starGeo.center()
  const star = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd36b', emissiveIntensity: 4 }))
  star.position.y = 8.25 * S
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffcc66', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }))
  halo.scale.setScalar(9); halo.position.copy(star.position)
  g.add(star, halo)
  const light = new THREE.PointLight('#ffb35c', 60, 40, 1.6); light.position.set(0, 9, 0); g.add(light)
  const pool = glowDecal('#ffbf70', 26, 0.4); pool.position.y = 0.07; g.add(pool)
  const giftCols = ['#b3202a', '#1f5f3a', '#d8a93a', '#2f62c9', '#e8e2d5']
  for (let i = 0; i < 9; i++) {
    const s = 0.7 + rand() * 0.8, a = (i / 9) * 6.28 + rand() * 0.3, r = 4.2 + rand() * 1.6, hh = s * (0.7 + rand() * 0.5)
    const b = box(s, hh, s, new THREE.MeshStandardMaterial({ color: giftCols[i % 5], roughness: 0.6 }), Math.cos(a) * r, hh / 2, Math.sin(a) * r)
    b.rotation.y = rand() * 3; b.castShadow = true
    b.add(box(s * 1.02, hh * 1.02, s * 0.16, new THREE.MeshStandardMaterial({ color: '#f3e3b0', roughness: 0.4 })))
    g.add(b)
  }
  return { group: g, star, halo, bulbs, bulbBase }
}

// ---------- small props ----------
function makeLamp() {
  const g = new THREE.Group()
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.2, 8), M.iron); post.position.y = 2.1
  g.add(post, box(0.1, 0.1, 0.9, M.iron, 0, 4.05, 0.35), box(0.5, 0.65, 0.5, M.lantern, 0, 3.7, 0.75))
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.35, 4), M.iron); cap.position.set(0, 4.2, 0.75); cap.rotation.y = Math.PI / 4
  const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.2, 4), M.snow); capSnow.position.set(0, 4.36, 0.75); capSnow.rotation.y = Math.PI / 4
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffbb66', transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }))
  halo.scale.setScalar(3.2); halo.position.set(0, 3.7, 0.75); halo.userData.keep = true
  g.add(cap, capSnow, halo)
  const pool = glowDecal('#ffc07a', 8, 0.38); pool.position.set(0, 0.06, 0.75)
  g.add(pool)
  return g
}
function makeBench() {
  const g = new THREE.Group()
  g.add(box(2.4, 0.12, 0.6, M.darkWood, 0, 0.55, 0), box(2.4, 0.5, 0.1, M.darkWood, 0, 0.95, -0.28), box(2.3, 0.1, 0.55, M.snow, 0, 0.66, 0))
  for (const x of [-1, 1]) g.add(box(0.1, 0.55, 0.55, M.iron, x * 1.05, 0.27, 0))
  return g
}
function makeStrand(a, b, sag, count, colors) {
  const out = []
  for (let i = 0; i <= count; i++) {
    const u = i / count, p = new THREE.Vector3().lerpVectors(a, b, u)
    p.y -= Math.sin(u * Math.PI) * sag
    out.push({ p, c: colors[i % colors.length] })
  }
  return out
}

// ---------- build everything ----------
export function buildWorld(scene) {
  const world = {}
  const sky = makeSky()
  scene.add(sky.group, makeTerrain(), makeSledRun(world))
  const rink = makeRink()
  scene.add(rink.group)

  const props = new THREE.Group()
  const smokeSpots = [], strandBulbs = [...rink.bulbs], houseSpots = [], colliders = []
  const inner = 10
  for (let i = 0; i < inner; i++) {
    const a = Math.PI / 2 + ((i + 0.5) / inner) * Math.PI * 2 * 0.86 + Math.PI * 0.14
    houseSpots.push({ x: Math.cos(a) * (25 + rand() * 2), z: Math.sin(a) * (25 + rand() * 2), big: i % 3 === 1 })
  }
  const trackPts = TRACK.getSpacedPoints(40)
  const nearTrack = (x, z, d) => trackPts.some((p) => Math.hypot(p.x - x, p.z - z) < d)
  for (let i = 0; houseSpots.length < 24 && i < 200; i++) {
    const a = rand() * Math.PI * 2, R = 76 + rand() * 40
    const x = Math.cos(a) * R, z = Math.sin(a) * R
    if (z > 0 && Math.abs(x) < 12) continue
    if (houseSpots.some((s) => Math.hypot(s.x - x, s.z - z) < 16) || nearTrack(x, z, 16) || Math.hypot(x - RINK.x, z - RINK.z) < 28) continue
    houseSpots.push({ x, z, big: rand() < 0.3, far: true })
  }
  const avoid = []
  houseSpots.forEach((s, i) => {
    const [wall, style] = LOOKS[i % LOOKS.length]
    const big = s.big
    const w = big ? 8.5 + rand() * 1.2 : 6.4 + rand() * 1.4
    const { group, smokeAt, bulbs, radius } = makeHouse({ w, d: 5.6 + rand() * 1.4, h: big ? 5.6 : 3.9 + rand() * 0.6, wall, style, roof: pick(ROOFS), big, lights: !s.far })
    group.position.set(s.x, s.far ? height(s.x, s.z) - 0.4 : 0, s.z)
    group.rotation.y = Math.atan2(-s.x, -s.z)
    props.add(group)
    group.updateMatrixWorld()
    smokeSpots.push(smokeAt.clone().applyMatrix4(group.matrixWorld))
    bulbs.forEach((b, k) => strandBulbs.push({ p: b.clone().applyMatrix4(group.matrixWorld), c: ['#ffcf7a', '#ff6b5e', '#ffcf7a', '#8fd8ff'][k % 4] }))
    avoid.push([s.x, s.z, radius + 2])
    // body collider sits a little behind the yard centre
    colliders.push({ x: s.x, z: s.z, r: Math.hypot(w, 6) / 2 + 0.3 })
  })
  avoid.push([0, 0, 16], [RINK.x, RINK.z, RINK.r + 8])
  trackPts.forEach((p) => avoid.push([p.x, p.z, TRACK_W + 5]))
  const forest = makeForest(avoid)
  scene.add(forest.group)
  forest.spots.forEach(([x, z, k]) => colliders.push({ x, z, r: 1.6 * k }))

  const big = makeBigTree()
  scene.add(big.group)
  colliders.push({ x: 0, z: 0, r: 6.4 })

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const l = makeLamp(); l.position.set(Math.cos(a) * 15.2, 0, Math.sin(a) * 15.2); l.rotation.y = Math.atan2(-l.position.x, -l.position.z)
    props.add(l)
  }
  for (const z of [22, 32]) for (const x of [-3.6, 3.6]) {
    const l = makeLamp(); l.position.set(x, height(x, z), z); l.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2
    props.add(l)
  }
  for (let i = 0; i < 6; i++) { // lamps around the rink
    const a = (i / 6) * Math.PI * 2 + Math.atan2(-RINK.z, -RINK.x) + Math.PI / 6
    const l = makeLamp(); l.position.set(RINK.x + Math.cos(a) * (RINK.r + 3), RINK_Y, RINK.z + Math.sin(a) * (RINK.r + 3))
    l.rotation.y = Math.atan2(RINK.x - l.position.x, RINK.z - l.position.z)
    props.add(l)
  }
  const lampLights = []
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 8
    const pl = new THREE.PointLight('#ffb870', 14, 16, 1.8); pl.position.set(Math.cos(a) * 15.2, 4, Math.sin(a) * 15.2)
    scene.add(pl); lampLights.push(pl)
  }
  const rinkLight = new THREE.PointLight('#ffd2a0', 16, 34, 1.5); rinkLight.position.set(RINK.x, RINK_Y + 10, RINK.z); scene.add(rinkLight)

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const b = makeBench(); b.position.set(Math.cos(a) * 8.6, 0, Math.sin(a) * 8.6); b.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI
    props.add(b)
  }
  scene.add(bake(props))

  // string lights from the tree top out to the houses around the square
  const top = new THREE.Vector3(0, 17, 0)
  const warm = ['#ffcf7a', '#ffe3a8', '#ff7a5e', '#ffcf7a', '#9fdcff']
  const wirePts = []
  houseSpots.filter((s) => !s.far).forEach((s) => {
    const seg = makeStrand(top, new THREE.Vector3(s.x * 0.8, 6.4, s.z * 0.8), 2.6, 26, warm)
    strandBulbs.push(...seg)
    for (let i = 0; i < seg.length - 1; i++) wirePts.push(seg[i].p, seg[i + 1].p)
  })
  const strands = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), strandBulbs.length)
  const strandBase = [], mm = new THREE.Matrix4()
  strandBulbs.forEach(({ p, c }, i) => {
    mm.makeTranslation(p.x, p.y, p.z); strands.setMatrixAt(i, mm)
    const col = new THREE.Color(c).multiplyScalar(2.6); strands.setColorAt(i, col); strandBase.push(col)
  })
  scene.add(strands)
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#111', transparent: true, opacity: 0.5 })))

  return Object.assign(world, { sky, big, smokeSpots, strands, strandBase, lampLights, colliders })
}

export { rand }
