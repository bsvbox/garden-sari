// Sari's Garden — sound: every effect is synthesized with WebAudio, no
// audio files. A gentle pentatonic music loop plays while the garden is open.

let ctx = null;
let musicOn = true;
let musicTimer = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur, vol, when = 0, lowpass = 1200) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(520, 0.09, 'sine', 0.16); tone(780, 0.12, 'sine', 0.12, 0.06); },
  water() { noise(0.28, 0.14, 0, 900); tone(300, 0.2, 'sine', 0.05, 0, 180); },
  harvest() { tone(523, 0.1, 'triangle', 0.18); tone(659, 0.1, 'triangle', 0.18, 0.08); tone(784, 0.16, 'triangle', 0.2, 0.16); },
  coin() { tone(988, 0.08, 'sine', 0.14); tone(1319, 0.14, 'sine', 0.14, 0.07); },
  weed() { noise(0.12, 0.12, 0, 700); tone(220, 0.1, 'sawtooth', 0.05, 0, 140); },
  spray() { noise(0.18, 0.1, 0, 2400); },
  error() { tone(180, 0.16, 'square', 0.07, 0, 120); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.09)); },
  dayend() { tone(392, 0.2, 'sine', 0.12); tone(523, 0.3, 'sine', 0.12, 0.15); },
  click() { tone(700, 0.05, 'sine', 0.08); },
};

// A slow music-box loop: C major pentatonic, one soft note every half second.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 523, 659, 784, 1047, 880, 784, 659, 523];
export function startMusic() {
  if (!musicOn || musicTimer !== null) return;
  let i = 0;
  musicTimer = window.setInterval(() => {
    if (!musicOn || muted) return;
    tone(MELODY[i % MELODY.length], 0.5, 'sine', 0.045);
    if (i % 4 === 0) tone(MELODY[i % MELODY.length] / 2, 0.9, 'sine', 0.03);
    i++;
  }, 480);
}
export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
export function setMuted(m) {
  muted = m;
  if (m) stopMusic();
  else startMusic();
}
export function isMuted() { return muted; }
export function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn) startMusic();
  else stopMusic();
  return musicOn;
}
