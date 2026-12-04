// audio.js — tiny synthesized survey sounds (WebAudio, no audio files).
// Everything is generated with oscillators, so the game needs no network.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Call once on the first user gesture so later beeps are allowed. */
export function unlockAudio() {
  audioCtx();
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function beep(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
  gain.gain.setValueAtTime(volume || 0.08, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration);
}

/** Short blip when a resource node or wisp is collected. */
export function playCollect() {
  beep(880, 0.12, 'sine', 0.07, 1320);
}

/** Two-note chime when a scan finishes and a world is charted. */
export function playDiscovery() {
  beep(523, 0.16, 'sine', 0.09);
  setTimeout(() => beep(784, 0.28, 'sine', 0.09), 130);
}

/** Low warning buzz when the hull takes a hit. */
export function playHit() {
  beep(160, 0.22, 'sawtooth', 0.06, 90);
}

/** Rising arpeggio when the survey is complete. */
export function playComplete() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'sine', 0.09), i * 140));
}

/** Rising sweep while a scan is running. */
export function playScanTick() {
  beep(1200, 0.06, 'sine', 0.03, 1500);
}
