// Zero-dependency Web Audio API fitness timer cues (works 100% offline on mobile)

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function unlockAudio(): void {
  getCtx()
}

function playTone(freq: number, durationMs: number, type: OscillatorType = 'sine', volume = 0.14, delayMs = 0) {
  const ctx = getCtx()
  if (!ctx) return
  const start = ctx.currentTime + delayMs / 1000
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, start)

  gain.gain.setValueAtTime(0.001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.001, start + durationMs / 1000)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(start)
  osc.stop(start + durationMs / 1000 + 0.02)
}

export function playCountdownTick(): void {
  playTone(580, 90, 'triangle', 0.12)
}

export function playWorkStart(): void {
  playTone(660, 110, 'sine', 0.16, 0)
  playTone(880, 180, 'sine', 0.18, 110)
}

export function playRestStart(): void {
  playTone(520, 140, 'sine', 0.13, 0)
  playTone(392, 200, 'sine', 0.12, 130)
}

export function playWorkoutComplete(): void {
  playTone(523.25, 130, 'sine', 0.15, 0)
  playTone(659.25, 130, 'sine', 0.16, 120)
  playTone(783.99, 150, 'sine', 0.17, 240)
  playTone(1046.5, 320, 'sine', 0.18, 370)
}
