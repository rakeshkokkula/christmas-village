// A slow music box playing "Silent Night" (Franz Gruber, 1818, public domain), synthesized with Web Audio.
// No audio files.

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 }
// [note, beats] in 3/4
const MELODY = [
  ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
  ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['B4', 3],
  ['C5', 2], ['C5', 1], ['G4', 3],
  ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
  ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
  ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
  ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1],
  ['C5', 3], ['E5', 3],
  ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1],
  ['C4', 6],
]
// a soft bass note per bar (C, G7, C, F, C ...)
const BASS = ['C', 'C', 'G', 'C', 'F', 'C', 'F', 'C', 'G', 'C', 'C', 'C']
const BASSF = { C: 130.81, F: 87.31, G: 98.0 }
const BEAT = 0.62

export function createMusic() {
  let ctx, master, wet, timer, on = false, loopAt = 0

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain(); master.gain.value = 0
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    const len = ctx.sampleRate * 3.5, ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.4 }
    const verb = ctx.createConvolver(); verb.buffer = ir
    wet = ctx.createGain(); wet.gain.value = 0.6
    wet.connect(verb).connect(master)
  }

  // music-box tine: fundamental + inharmonic partials, fast attack, long ring
  function tine(freq, when, gain = 0.16, dur = 2.8) {
    ;[[1, 1], [3.01, 0.22], [5.98, 0.07]].forEach(([mul, amp]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * 2 * mul
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, when)
      g.gain.linearRampToValueAtTime(gain * amp, when + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur / mul ** 0.5)
      o.connect(g); g.connect(master); g.connect(wet)
      o.start(when); o.stop(when + dur + 0.1)
    })
  }
  function pad(freq, when, dur) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.05, when + 0.4); g.gain.linearRampToValueAtTime(0, when + dur)
    o.connect(f).connect(g); g.connect(master); g.connect(wet)
    o.start(when); o.stop(when + dur + 0.1)
  }

  function playOnce(t0) {
    let t = t0
    for (const [n, b] of MELODY) { tine(NOTE[n], t, 0.15, Math.max(2.2, b * BEAT * 1.6)); t += b * BEAT }
    BASS.forEach((n, i) => { const w = t0 + i * 3 * BEAT; pad(BASSF[n], w, 3 * BEAT); tine(BASSF[n], w, 0.05, 2.5) })
    return t + 4 * BEAT // breathe before repeating
  }

  function schedule() { if (ctx.currentTime > loopAt - 2) loopAt = playOnce(loopAt) }

  return {
    get playing() { return on },
    async start() {
      if (!ctx) build()
      await ctx.resume()
      if (loopAt < ctx.currentTime) loopAt = ctx.currentTime + 0.3
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.75, ctx.currentTime, 0.6)
      clearInterval(timer); schedule(); timer = setInterval(schedule, 400)
      on = true
    },
    stop() {
      if (!ctx) return
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
      on = false
      setTimeout(() => { if (!on) { clearInterval(timer); ctx.suspend() } }, 1500)
    },
  }
}
