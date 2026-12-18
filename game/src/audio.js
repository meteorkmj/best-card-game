// Emberhand sound: every effect is synthesised with WebAudio oscillators and
// filtered noise — no audio files, no network. Created lazily on first input
// so browsers never block it, and mutable from the table (M key / 🔊 button).

let context = null;
let muted = false;

export function setMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

// One shaped tone: pitch glide + gain envelope, the building block of all SFX.
function tone({ from = 440, to = from, seconds = 0.15, type = 'sine', gain = 0.12, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

// Short burst of filtered noise: card snaps, shield clangs, ember crackle.
function noise({ seconds = 0.12, gain = 0.08, delay = 0, cutoff = 2400 }) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export function playDrawSound() {
  noise({ seconds: 0.09, gain: 0.05, cutoff: 3200 });
  tone({ from: 660, to: 880, seconds: 0.08, type: 'triangle', gain: 0.04 });
}

export function playCardSound(suit) {
  const base = { ember: 220, tide: 330, thorn: 262, star: 523 }[suit] ?? 330;
  noise({ seconds: 0.07, gain: 0.09, cutoff: 4200 }); // the snap onto the table
  tone({ from: base, to: base * 1.5, seconds: 0.16, type: 'triangle', gain: 0.1, delay: 0.02 });
  tone({ from: base * 2, to: base * 2, seconds: 0.1, type: 'sine', gain: 0.05, delay: 0.05 });
}

export function playHitSound(amount = 3) {
  const weight = Math.min(1, amount / 8);
  tone({ from: 160 - weight * 60, to: 55, seconds: 0.22, type: 'sawtooth', gain: 0.1 + weight * 0.08 });
  noise({ seconds: 0.14, gain: 0.1, cutoff: 900 });
}

export function playShieldSound() {
  tone({ from: 520, to: 780, seconds: 0.18, type: 'sine', gain: 0.08 });
  tone({ from: 1040, to: 1040, seconds: 0.22, type: 'sine', gain: 0.04, delay: 0.04 });
}

export function playHealSound() {
  [523, 659, 784].forEach((freq, i) =>
    tone({ from: freq, to: freq, seconds: 0.22, type: 'sine', gain: 0.06, delay: i * 0.07 }));
}

export function playBurnSound() {
  noise({ seconds: 0.3, gain: 0.07, cutoff: 1400 });
  tone({ from: 196, to: 147, seconds: 0.28, type: 'triangle', gain: 0.06 });
}

export function playResonanceSound(chain = 2) {
  const step = Math.min(chain, 5);
  tone({ from: 440 * Math.pow(1.122, step), to: 440 * Math.pow(1.122, step + 2), seconds: 0.2, type: 'triangle', gain: 0.09 });
}

export function playTurnSound() {
  tone({ from: 392, to: 523, seconds: 0.14, type: 'triangle', gain: 0.07 });
}

export function playDeniedSound() {
  tone({ from: 180, to: 140, seconds: 0.14, type: 'square', gain: 0.05 });
}

export function playVictoryFanfare() {
  [523, 659, 784, 1047, 784, 1047].forEach((freq, i) =>
    tone({ from: freq, to: freq, seconds: 0.34, type: 'triangle', gain: 0.1, delay: i * 0.13 }));
  noise({ seconds: 0.5, gain: 0.03, cutoff: 6000, delay: 0.2 });
}

export function playDefeatDirge() {
  [392, 370, 349, 262].forEach((freq, i) =>
    tone({ from: freq, to: freq * 0.97, seconds: 0.42, type: 'sine', gain: 0.09, delay: i * 0.2 }));
}
