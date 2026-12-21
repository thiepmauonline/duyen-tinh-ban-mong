let ctx: AudioContext | undefined,
  timer: number,
  index = 0,
  music = 0,
  fx = 0,
  theme = 0
function note(hz: number, duration: number, volume: number, delay = 0) {
  if (!ctx || !volume) return
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain()
  o.frequency.value = hz
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume * 0.00065, t + 0.04)
  g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + duration)
}
function loop() {
  let scale = [0, 4, 7, 9, 12, 7, 4, 2, 0, 2, 7, 4, 9, 12, 16, 7],
    base = [196, 220, 174, 146, 164][theme]
  note(base * 2 ** (scale[index % 16] / 12), 3, music)
  if (index % 4 === 0) note(base / 2, 5, music)
  index++
}
export function sound(on: boolean, m: number, f: number, t: number) {
  music = on ? m : 0
  fx = on ? f : 0
  theme = t
  try {
    if (on && !ctx) {
      ctx = new AudioContext()
      loop()
      timer = window.setInterval(loop, 680)
    }
    if (ctx && on) void ctx.resume()
    if (!on && ctx) {
      clearInterval(timer)
      void ctx.close()
      ctx = undefined
    }
  } catch {
    ctx = undefined
  }
}
export function ping(call = false) {
  note(660, 0.25, fx)
  if (call) {
    note(880, 0.5, fx, 0.2)
    note(990, 0.4, fx, 0.5)
  }
}
document.addEventListener('visibilitychange', () => {
  if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume())
})
export function atmosphere(bg: number) {
  if (!ctx || !fx || ctx.state !== 'running') return
  const t = ctx.currentTime
  const size = ctx.sampleRate * 3
  const buf = ctx.createBuffer(1, size, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1
  const filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    noise = ctx.createBufferSource()
  filter.type = 'lowpass'
  filter.frequency.value = bg === 3 ? 4500 : 480
  noise.buffer = buf
  noise.connect(filter).connect(gain).connect(ctx.destination)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(fx * 0.00045, t + 0.5)
  gain.gain.linearRampToValueAtTime(0, t + 3)
  noise.start()
  if ([0, 2, 20, 24].includes(bg)) {
    note(1650, 0.19, fx * 0.32, 0.45)
    note(1950, 0.28, fx * 0.25, 0.6)
  }
  if ([6, 13, 22].includes(bg)) {
    for (let i = 0; i < 4; i++) note(90 + (i % 2) * 13, 0.14, fx, i * 0.38)
  }
}
