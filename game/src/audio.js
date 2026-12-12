// Sound for Frostbite Peaks: WebAudio oscillators only.
// One job: short synthesized sounds for slides, crystals, campfires,
// blizzards and the summit fanfare. No audio files are loaded.
let ctx = null;
let enabled = true;

function audioCtx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, kind, gainValue, delay) {
  if (!enabled) return;
  const ac = audioCtx();
  if (!ac) return;
  const start = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = kind;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export function setSoundEnabled(value) {
  enabled = value;
}

export function soundEnabled() {
  return enabled;
}

export function soundSlide() {
  tone(320, 760, 0.22, 'sine', 0.08, 0);
}

export function soundBump() {
  tone(140, 70, 0.12, 'triangle', 0.07, 0);
}

export function soundCrystal() {
  tone(880, 1320, 0.18, 'sine', 0.09, 0);
  tone(1320, 1760, 0.22, 'sine', 0.07, 0.08);
}

export function soundCampfire() {
  tone(220, 330, 0.3, 'triangle', 0.08, 0);
  tone(330, 440, 0.3, 'triangle', 0.06, 0.12);
}

export function soundBlizzard() {
  tone(180, 90, 0.7, 'sawtooth', 0.035, 0);
}

export function soundFrostbite() {
  tone(420, 110, 0.45, 'square', 0.05, 0);
}

export function soundWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((note, i) => tone(note, note, 0.28, 'sine', 0.09, i * 0.13));
}

export function soundClick() {
  tone(660, 520, 0.07, 'sine', 0.05, 0);
}
