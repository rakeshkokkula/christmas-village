// A little villager you can walk around with, ride the sled run, or skate on the frozen rink.
// Modes: 'walk' (on snow; becomes skating when you step on the ice), 'sled'.
import * as THREE from 'three'
import { height, RINK, rinkY, TRACK, TRACK_W } from './world.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k }

function mat(c, r = 0.75) { return new THREE.MeshStandardMaterial({ color: c, roughness: r }) }

export function makeCharacter() {
  const root = new THREE.Group()
  const body = new THREE.Group() // everything above the feet, so we can lean
  root.add(body)
  const jacket = mat('#c43a2f', 0.8), trousers = mat('#2d3346'), boots = mat('#4a2e1e'), skin = mat('#d9a47c', 0.6)
  const knit = mat('#f2ead8', 0.9), mitten = mat('#2f6b4a', 0.9)

  const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o }
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, 0.92, 0)
    hip.add(mk(new THREE.CapsuleGeometry(0.11, 0.62, 4, 8), trousers, 0, -0.42, 0))
    hip.add(mk(new THREE.BoxGeometry(0.2, 0.16, 0.34), boots, 0, -0.86, 0.05))
    body.add(hip); return hip
  })
  body.add(mk(new THREE.CapsuleGeometry(0.27, 0.42, 6, 12), jacket, 0, 1.28, 0))
  body.add(mk(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 14), mat('#3a2518'), 0, 1.02, 0)) // belt
  const scarf = mk(new THREE.TorusGeometry(0.2, 0.08, 8, 16), knit, 0, 1.6, 0); scarf.rotation.x = Math.PI / 2; body.add(scarf)
  body.add(mk(new THREE.BoxGeometry(0.12, 0.34, 0.06), knit, 0.1, 1.42, 0.24)) // scarf tail
  const head = new THREE.Group(); head.position.set(0, 1.82, 0); body.add(head)
  head.add(mk(new THREE.SphereGeometry(0.2, 16, 12), skin, 0, 0, 0))
  for (const s of [-1, 1]) head.add(mk(new THREE.SphereGeometry(0.025, 6, 4), mat('#1a1410', 0.3), s * 0.07, 0.03, 0.18))
  head.add(mk(new THREE.SphereGeometry(0.035, 6, 4), mat('#c97a5e'), 0, -0.03, 0.2)) // nose
  const hat = mk(new THREE.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), jacket, 0, 0.04, 0); head.add(hat)
  const band = mk(new THREE.TorusGeometry(0.205, 0.05, 8, 18), knit, 0, 0.05, 0); band.rotation.x = Math.PI / 2; head.add(band)
  head.add(mk(new THREE.SphereGeometry(0.08, 10, 8), knit, 0, 0.27, 0))
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.34, 1.52, 0)
    sh.add(mk(new THREE.CapsuleGeometry(0.085, 0.42, 4, 8), jacket, 0, -0.26, 0))
    sh.add(mk(new THREE.SphereGeometry(0.09, 8, 6), mitten, 0, -0.55, 0))
    sh.rotation.z = s * 0.12
    body.add(sh); return sh
  })
  return { root, body, legs, arms, head }
}

function makeSled() {
  const g = new THREE.Group()
  const wood = mat('#9c5b2e', 0.7), runner = new THREE.MeshStandardMaterial({ color: '#2a2a30', metalness: 0.7, roughness: 0.35 })
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.7), runner); r.position.set(s * 0.3, 0.03, 0); g.add(r)
    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 10, Math.PI), runner); tip.rotation.y = Math.PI / 2; tip.position.set(s * 0.3, 0.19, 0.85); g.add(tip)
    for (const z of [-0.5, 0.1, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), wood); p.position.set(s * 0.3, 0.14, z); g.add(p) }
  }
  for (let i = 0; i < 5; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.22), mat(i % 2 ? '#b8692f' : '#a65d2a', 0.7)); sl.position.set(0, 0.27, -0.6 + i * 0.27); g.add(sl) }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return g
}

export function createPlayer(scene, world) {
  const ch = makeCharacter()
  ch.root.visible = false
  scene.add(ch.root)
  const sled = makeSled()
  const parkSled = () => {
    const p = TRACK.getPointAt(0.0), t = TRACK.getTangentAt(0)
    sled.position.set(p.x + t.z * 2.4, height(p.x, p.z) + 0.02, p.z - t.x * 2.4)
    sled.rotation.set(0, Math.atan2(t.x, t.z), 0)
  }
  parkSled(); scene.add(sled)

  const s = {
    mode: 'none', pos: V(0, 0, 38), vel: V(), heading: Math.PI, yaw: 0, phase: 0, onIce: false,
    sledU: 0, sledV: 0, sledOff: 0, sledEnd: 0, dragAt: -10, lean: 0,
  }
  const camPos = V(), camLook = V()

  function place(x, z, heading) { s.pos.set(x, height(x, z), z); s.vel.set(0, 0, 0); s.heading = heading; s.yaw = heading + Math.PI }

  function setMode(m) {
    ch.root.visible = true
    if (m === 'walk') {
      if (s.mode === 'none' || s.mode === 'sled') place(0, 38, Math.PI)
    } else if (m === 'skate') {
      const gapA = Math.atan2(-RINK.z, -RINK.x)
      place(RINK.x + Math.cos(gapA) * (RINK.r - 6), RINK.z + Math.sin(gapA) * (RINK.r - 6), gapA + Math.PI)
      s.heading = Math.atan2(-Math.cos(gapA), -Math.sin(gapA)); s.yaw = s.heading + Math.PI
      m = 'walk'
    } else if (m === 'sled') {
      s.sledU = 0.005; s.sledV = 0; s.sledOff = 0; s.sledEnd = 0; s.sledWait = 2.4 // sit at the top while the camera arrives
      const t = TRACK.getTangentAt(0); s.yaw = Math.atan2(t.x, t.z) + Math.PI
    }
    s.mode = m
  }

  function collide() {
    for (const c of world.colliders) {
      const dx = s.pos.x - c.x, dz = s.pos.z - c.z, d = Math.hypot(dx, dz)
      if (d < c.r && d > 1e-4) { s.pos.x = c.x + (dx / d) * c.r; s.pos.z = c.z + (dz / d) * c.r; if (s.onIce) s.vel.multiplyScalar(0.5) }
    }
    const r = Math.hypot(s.pos.x, s.pos.z)
    if (r > 160) { s.pos.x *= 160 / r; s.pos.z *= 160 / r }
  }

  function animateWalk(speed, dt) {
    s.phase += dt * (2 + speed * 1.6)
    const amp = Math.min(speed / 4, 1) * 0.6
    ch.legs[0].rotation.set(Math.sin(s.phase) * amp, 0, 0)
    ch.legs[1].rotation.set(-Math.sin(s.phase) * amp, 0, 0)
    ch.arms[0].rotation.set(-Math.sin(s.phase) * amp * 0.9, 0, -0.12)
    ch.arms[1].rotation.set(Math.sin(s.phase) * amp * 0.9, 0, 0.12)
    ch.body.position.y = Math.abs(Math.sin(s.phase)) * 0.05 * Math.min(speed / 3, 1)
    ch.body.rotation.set(0, 0, 0)
  }
  function animateSkate(speed, dt, turn) {
    s.phase += dt * (1.2 + speed * 0.35)
    const push = Math.sin(s.phase) * Math.min(speed / 5, 1)
    ch.legs[0].rotation.set(-0.15, 0, 0.12 + Math.max(push, 0) * 0.45)
    ch.legs[1].rotation.set(-0.15, 0, -0.12 + Math.min(push, 0) * 0.45)
    ch.arms[0].rotation.set(0.25 + push * 0.4, 0, -0.5)
    ch.arms[1].rotation.set(0.25 - push * 0.4, 0, 0.5)
    s.lean += (THREE.MathUtils.clamp(-turn * 0.5, -0.35, 0.35) - s.lean) * Math.min(1, dt * 4)
    ch.body.rotation.set(0.2, 0, s.lean)
    ch.body.position.y = 0
  }
  function sitPose() {
    ch.legs.forEach((l) => l.rotation.set(-1.45, 0, 0))
    ch.arms[0].rotation.set(-0.9, 0, -0.25); ch.arms[1].rotation.set(-0.9, 0, 0.25)
    ch.body.rotation.set(-0.15, 0, 0); ch.body.position.y = -0.62
  }

  // input: { x, y (forward), run }, dragYaw (radians this frame)
  function update(dt, input, t) {
    if (s.mode === 'none') return null
    if (input.dragYaw) { s.yaw += input.dragYaw; s.dragAt = t }
    const fwd = V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), right = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw))

    if (s.mode === 'walk') {
      const move = fwd.multiplyScalar(input.y).add(right.multiplyScalar(input.x))
      const mag = Math.min(move.length(), 1)
      if (mag > 0.01) move.normalize()
      const dRink = Math.hypot(s.pos.x - RINK.x, s.pos.z - RINK.z)
      const wasIce = s.onIce
      s.onIce = dRink < RINK.r - 0.3
      if (s.onIce && !wasIce) s.vel.copy(move).multiplyScalar(2)
      let turn = 0
      if (s.onIce) {
        // skating: push to accelerate, glide with little friction, bounce off the boards
        s.vel.addScaledVector(move, 9 * mag * dt)
        s.vel.multiplyScalar(Math.exp(-0.35 * dt))
        const sp = s.vel.length(); if (sp > 11) s.vel.multiplyScalar(11 / sp)
        s.pos.addScaledVector(s.vel, dt)
        const dx = s.pos.x - RINK.x, dz = s.pos.z - RINK.z, d = Math.hypot(dx, dz)
        const gapA = Math.atan2(-RINK.z, -RINK.x), a = Math.atan2(dz, dx)
        const inGap = Math.abs(lerpAngle(0, a - gapA, 1)) < 0.15
        if (d > RINK.r - 0.4 && !inGap) {
          const n = V(dx / d, 0, dz / d), vn = s.vel.dot(n)
          if (vn > 0) s.vel.addScaledVector(n, -1.6 * vn)
          s.pos.x = RINK.x + n.x * (RINK.r - 0.4); s.pos.z = RINK.z + n.z * (RINK.r - 0.4)
        }
        if (sp > 0.4) { const target = Math.atan2(s.vel.x, s.vel.z); turn = lerpAngle(0, target - s.heading, 1); s.heading = lerpAngle(s.heading, target, Math.min(1, dt * 5)) }
        s.pos.y = rinkY + 0.05
        animateSkate(sp, dt, turn)
      } else {
        const speed = (input.run ? 8 : 4.6) * mag
        s.pos.addScaledVector(move, speed * dt)
        collide()
        s.pos.y = height(s.pos.x, s.pos.z)
        if (mag > 0.05) s.heading = lerpAngle(s.heading, Math.atan2(move.x, move.z), Math.min(1, dt * 10))
        s.vel.copy(move).multiplyScalar(speed)
        animateWalk(speed, dt)
      }
      // camera follows behind the way you're moving unless you dragged it recently
      const moving = s.vel.lengthSq() > 0.5
      if (moving && t - s.dragAt > 1.5) s.yaw = lerpAngle(s.yaw, s.heading + Math.PI, Math.min(1, dt * 1.2))
      const dist = s.onIce ? 9 : 7.5
      camPos.set(s.pos.x + Math.sin(s.yaw) * dist, s.pos.y + 3.4, s.pos.z + Math.cos(s.yaw) * dist)
      camPos.y = Math.max(camPos.y, height(camPos.x, camPos.z) + 1.5)
      camLook.set(s.pos.x, s.pos.y + 1.4, s.pos.z)
      ch.root.position.copy(s.pos)
      ch.root.rotation.y = s.heading
      sled.visible = true
      return { pos: camPos, look: camLook }
    }

    if (s.mode === 'sled') {
      const L = world.trackLength
      const u = Math.min(s.sledU, 1)
      const p = TRACK.getPointAt(u), tan = TRACK.getTangentAt(u)
      const n = V(tan.z, 0, -tan.x).normalize()
      const du = 2 / L
      const p2 = TRACK.getPointAt(Math.min(u + du, 1))
      const h1 = height(p.x, p.z), h2 = height(p2.x, p2.z)
      const slope = u + du <= 1 ? (h2 - h1) / 2 : 0 // rise per metre (negative = downhill)
      if (s.sledWait > 0) { s.sledWait -= dt }
      else if (s.sledEnd === 0) {
        const g = 9.8 * 0.6, theta = Math.atan(slope)
        let acc = -g * Math.sin(theta) - 0.06 * g * Math.cos(theta) - 0.01 * s.sledV * s.sledV
        if (u > 0.86) acc -= 5 // brake on the flat at the bottom
        s.sledV = Math.max(u < 0.86 ? 1.5 : 0, s.sledV + acc * dt)
        s.sledU += (s.sledV * dt) / L
        s.sledOff = THREE.MathUtils.clamp(s.sledOff - input.x * dt * 4, -TRACK_W + 0.8, TRACK_W - 0.8)
        if (s.sledU >= 1 || (u > 0.86 && s.sledV <= 0.01)) s.sledEnd = t
      } else if (t - s.sledEnd > 1.6) {
        // hop off at the bottom and keep walking
        const q = p.clone().addScaledVector(n, s.sledOff + 1.6)
        place(q.x, q.z, Math.atan2(tan.x, tan.z))
        s.mode = 'walk'
        parkSled()
        return null
      }
      const q = p.clone().addScaledVector(n, s.sledOff)
      q.y = height(q.x, q.z) + 0.02
      sled.position.copy(q)
      sled.rotation.set(0, 0, 0, 'YXZ')
      sled.rotation.order = 'YXZ'
      sled.rotation.y = Math.atan2(tan.x, tan.z)
      sled.rotation.x = -Math.atan(slope)
      sled.rotation.z = -input.x * 0.12
      ch.root.position.copy(q).add(V(0, 0.28, 0))
      ch.root.rotation.copy(sled.rotation)
      sitPose()
      s.pos.copy(q)
      if (t - s.dragAt > 1.5) s.yaw = lerpAngle(s.yaw, Math.atan2(tan.x, tan.z) + Math.PI, Math.min(1, dt * 2.5))
      camPos.set(q.x + Math.sin(s.yaw) * 8, q.y + 3.8, q.z + Math.cos(s.yaw) * 8)
      camPos.y = Math.max(camPos.y, height(camPos.x, camPos.z) + 1.8)
      camLook.copy(q).addScaledVector(tan, 4).add(V(0, 1, 0))
      return { pos: camPos, look: camLook, speed: s.sledV }
    }
    return null
  }

  return { setMode, update, state: s, get mode() { return s.mode === 'walk' && s.onIce ? 'skate' : s.mode } }
}
