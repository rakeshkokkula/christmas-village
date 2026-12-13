import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import '@fontsource/inter/500.css'
import '@fontsource/mountains-of-christmas/700.css'
import '@fontsource/mallanna/400.css'
import './style.css'
import { buildWorld, glowTex, rand } from './world.js'
import { createMusic } from './audio.js'
import { createPlayer } from './player.js'

const qs = new URLSearchParams(location.search)
const STILL = qs.has('still') // fixed frames for screenshots

// ---------- renderer / scene ----------
const canvas = document.getElementById('scene')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

const scene = new THREE.Scene()
scene.fog = new THREE.FogExp2('#30477a', 0.0036)

const camera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 62 : 48, innerWidth / innerHeight, 0.5, 2000)

// moonlight + sky fill
scene.add(new THREE.HemisphereLight('#8ea4e0', '#34405e', 1.15))
const moon = new THREE.DirectionalLight('#b0c2f2', 1.4)
moon.position.set(-60, 90, -70)
moon.castShadow = true
moon.shadow.mapSize.set(2048, 2048)
Object.assign(moon.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 300 })
const MOON_OFF = new THREE.Vector3(-60, 90, -70)
scene.add(moon.target)
moon.shadow.bias = -0.0005
moon.shadow.normalBias = 0.04
scene.add(moon)
const fill = new THREE.DirectionalLight('#8a9ed8', 0.7) // soft front fill so the camera side isn't black
fill.position.set(40, 35, 80)
scene.add(fill)

const world = buildWorld(scene)
const player = createPlayer(scene, world)

// ---------- falling snow ----------
const SNOW = 9000, BOX = { x: 180, y: 70, z: 180 }
const snowGeo = new THREE.BufferGeometry()
const sp = new Float32Array(SNOW * 3), sr = new Float32Array(SNOW)
for (let i = 0; i < SNOW; i++) { sp.set([(rand() - 0.5) * BOX.x, rand() * BOX.y, (rand() - 0.5) * BOX.z], i * 3); sr[i] = rand() }
snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
snowGeo.setAttribute('rnd', new THREE.BufferAttribute(sr, 1))
const snowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { t: { value: 0 }, box: { value: new THREE.Vector3(BOX.x, BOX.y, BOX.z) }, center: { value: new THREE.Vector3() }, px: { value: renderer.getPixelRatio() } },
  vertexShader: `uniform float t, px; uniform vec3 box, center; attribute float rnd; varying float vA;
    void main(){
      vec3 p = position;
      p.y = mod(p.y - t*(1.1 + rnd*1.3), box.y);
      p.x += sin(t*0.5 + rnd*20.0)*1.4 + t*0.35;
      p.z += cos(t*0.4 + rnd*13.0)*1.1;
      p.xz = mod(p.xz - center.xz + box.xz*0.5, box.xz) - box.xz*0.5 + center.xz;
      vec4 mv = modelViewMatrix*vec4(p,1.);
      gl_PointSize = min((0.7 + rnd*1.2) * px * 110.0 / -mv.z, 7.0*px);
      vA = smoothstep(0.0, 6.0, p.y) * (0.55 + rnd*0.45);
      gl_Position = projectionMatrix*mv;
    }`,
  fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1., 1., 1., vA*smoothstep(.5, .1, d)); }',
})
scene.add(new THREE.Points(snowGeo, snowMat))

// ---------- chimney smoke ----------
const smokeMat = new THREE.SpriteMaterial({ map: glowTex, color: '#b5c0d8', transparent: true, depthWrite: false, opacity: 0.25 })
const puffs = []
world.smokeSpots.forEach((s) => {
  for (let k = 0; k < 7; k++) {
    const sp = new THREE.Sprite(smokeMat.clone())
    sp.userData = { base: s, phase: k / 7, drift: rand() * 6.28 }
    scene.add(sp); puffs.push(sp)
  }
})

// ---------- post ----------
const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.55, 0.9)
composer.addPass(bloom)
composer.addPass(new OutputPass())

// ---------- camera: slow fly-in, then a gentle drift you can drag ----------
const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 7, 0)
controls.enableDamping = true
controls.dampingFactor = 0.05
controls.enablePan = false
controls.minDistance = 16
controls.maxDistance = 110
controls.minPolarAngle = 0.5
controls.maxPolarAngle = 1.45
controls.rotateSpeed = 0.45
controls.autoRotateSpeed = 0.22
controls.enabled = false

const START = new THREE.Vector3(10, 120, 230), END = new THREE.Vector3(26, 13, 50)
const FLY = 9
camera.position.copy(START)
camera.lookAt(controls.target)
let flyT = STILL ? FLY : 0

// ---------- greeting text ----------
const clean = (s) => (s || '').replace(/[<>]/g, '').trim().slice(0, 28)
const to = clean(qs.get('to')), from = clean(qs.get('from'))
if (to) document.getElementById('toName').textContent = to
if (from) document.getElementById('fromLine').textContent = `from ${from}`
if (to) document.title = `Merry Christmas, ${to}`

// ---------- UI ----------
const music = createMusic()
const musicBtn = document.getElementById('musicBtn')
musicBtn.onclick = () => {
  if (music.playing) music.stop(); else music.start()
  musicBtn.setAttribute('aria-pressed', String(music.playing))
}
let lightsOn = true
const lightsBtn = document.getElementById('lightsBtn')
lightsBtn.setAttribute('aria-pressed', 'true')
lightsBtn.onclick = () => { lightsOn = !lightsOn; lightsBtn.setAttribute('aria-pressed', String(lightsOn)) }
let lightK = 1

// ---------- modes: village (orbit) / walk / sled / skate ----------
let mode = 'village'
const modeBtns = [...document.querySelectorAll('#modes button')]
const hint = document.getElementById('hint')
const stick = document.getElementById('stick')
const touch = matchMedia('(pointer: coarse)').matches
const HINTS = {
  walk: touch ? 'Circle ni drag chesi nadavandi · screen drag = camera' : 'WASD / arrows tho nadavandi · Shift = run · drag = camera',
  sled: touch ? 'Left / right drag chesi steer cheyyandi' : 'A / D or arrows tho steer cheyyandi',
  skate: touch ? 'Circle ni drag chesi skate cheyyandi' : 'WASD / arrows tho push cheyyandi, ice meedha glide avthundhi',
}
let camFly = 0 // seconds since a mode switch, for a slow fly to the new place
function setMode(m) {
  mode = m
  modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
  document.body.classList.toggle('playing', m !== 'village')
  hint.textContent = HINTS[m] || ''
  hint.classList.toggle('show', m !== 'village')
  stick.classList.toggle('show', m !== 'village' && touch)
  camFly = 0
  if (m === 'village') { controls.enabled = false; controls.autoRotate = false }
  else { controls.enabled = false; controls.autoRotate = false; player.setMode(m); flyT = FLY }
}
modeBtns.forEach((b) => (b.onclick = () => setMode(b.dataset.mode)))

const keys = new Set()
addEventListener('keydown', (e) => { keys.add(e.code); if (mode !== 'village' && e.code.startsWith('Arrow')) e.preventDefault() })
addEventListener('keyup', (e) => keys.delete(e.code))
const stickV = { x: 0, y: 0 }
const knob = stick.querySelector('i')
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); moveStick(e) })
stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) moveStick(e) })
const endStick = () => { stickV.x = stickV.y = 0; knob.style.transform = '' }
stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick)
function moveStick(e) {
  const r = stick.getBoundingClientRect(), R = r.width / 2
  let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R
  const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d }
  stickV.x = dx / R; stickV.y = -dy / R
  knob.style.transform = `translate(${dx}px, ${dy}px)`
}
let dragYaw = 0, dragging = null
canvas.addEventListener('pointerdown', (e) => { if (mode !== 'village') { dragging = e.pointerId; canvas.setPointerCapture(e.pointerId) } })
canvas.addEventListener('pointermove', (e) => { if (dragging === e.pointerId) dragYaw -= e.movementX * 0.006 })
canvas.addEventListener('pointerup', () => (dragging = null))
function readInput() {
  const k = (...c) => c.some((x) => keys.has(x))
  let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0)
  let y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0)
  if (stickV.x || stickV.y) { x = stickV.x; y = stickV.y }
  const out = { x, y, run: k('ShiftLeft', 'ShiftRight') || Math.hypot(stickV.x, stickV.y) > 0.95, dragYaw }
  dragYaw = 0
  return out
}
const camLook = new THREE.Vector3(0, 7, 0)
const lookGoal = new THREE.Vector3()

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.fov = innerWidth < innerHeight ? 62 : 48
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer.setSize(innerWidth, innerHeight)
})

// ---------- loop ----------
const clock = new THREE.Clock()
const ease = (u) => 1 - (1 - u) ** 3
const tmp = new THREE.Color()
let t = 0, shown = false

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05)
  t += dt

  // fly-in along a soft curve
  if (flyT < FLY) {
    flyT += dt
    const u = ease(Math.min(flyT / FLY, 1))
    camera.position.lerpVectors(START, END, u)
    camera.position.x += Math.sin(u * Math.PI) * -40
    camera.lookAt(controls.target)
    if (flyT >= FLY) { controls.enabled = true; controls.autoRotate = true; controls.update() }
    camLook.copy(controls.target)
  } else if (mode === 'village') {
    if (!controls.enabled) {
      // fly back to the village view, then hand over to the slow orbit
      camFly += dt
      const k = 1 - Math.exp(-dt * 1.6)
      camera.position.lerp(END, k)
      camLook.lerp(controls.target, k)
      camera.lookAt(camLook)
      if (camFly > 2.6) { controls.enabled = true; controls.autoRotate = true }
    }
    if (controls.enabled) controls.update()
  } else {
    camFly += dt
    const goal = player.update(dt, readInput(), t)
    const live = player.mode === 'sled' ? 'sled' : player.mode === 'skate' ? 'skate' : 'walk'
    if (live !== mode && mode !== 'village') { mode = live; modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === live))); hint.textContent = HINTS[live] }
    if (goal) {
      const k = 1 - Math.exp(-dt * (camFly < 2.5 ? 1.8 : 6))
      camera.position.lerp(goal.pos, k)
      lookGoal.copy(goal.look)
      camLook.lerp(lookGoal, 1 - Math.exp(-dt * (camFly < 2.5 ? 2.2 : 9)))
      camera.lookAt(camLook)
    }
  }
  // keep the moon's shadow box around whatever we're looking at
  moon.target.position.set(camLook.x, 0, camLook.z)
  moon.position.copy(moon.target.position).add(MOON_OFF)
  if (!shown && (flyT > FLY * 0.55)) {
    shown = true
    document.getElementById('greeting').classList.remove('hidden')
    document.getElementById('controls').classList.remove('hidden')
  }

  // lights fade on/off, twinkle a little
  lightK += ((lightsOn ? 1 : 0) - lightK) * Math.min(1, dt * 3)
  const tw = (base, mesh, speed) => {
    for (let i = 0; i < base.length; i++) {
      const f = lightK * (0.75 + 0.25 * Math.sin(t * speed + i * 1.7))
      mesh.setColorAt(i, tmp.copy(base[i]).multiplyScalar(Math.max(f, 0.02)))
    }
    mesh.instanceColor.needsUpdate = true
  }
  tw(world.big.bulbBase, world.big.bulbs, 2.2)
  tw(world.strandBase, world.strands, 1.4)
  world.big.star.material.emissiveIntensity = 0.3 + lightK * (3.6 + Math.sin(t * 2) * 0.5)
  world.big.halo.material.opacity = lightK * (0.5 + Math.sin(t * 2) * 0.08)
  world.big.star.rotation.y = t * 0.4

  // smoke
  puffs.forEach((p) => {
    const { base, phase, drift } = p.userData
    const u = (t * 0.08 + phase) % 1
    p.position.set(base.x + Math.sin(drift + u * 3) * 0.8 + u * 3, base.y + u * 9, base.z + Math.cos(drift + u * 2) * 0.6)
    p.scale.setScalar(1.2 + u * 5)
    p.material.opacity = 0.28 * Math.sin(u * Math.PI)
  })

  snowMat.uniforms.t.value = t
  snowMat.uniforms.center.value.copy(camera.position)
  world.sky.stars.material.uniforms.t.value = t

  composer.render()
  requestAnimationFrame(frame)
}

document.fonts.ready.then(() => {
  frame()
  setTimeout(() => document.getElementById('loader').classList.add('gone'), 300)
})

// capture hooks
window.__xmas = { camera, controls, player, setMode, setLights: (v) => { lightsOn = v }, keys, stickV }
