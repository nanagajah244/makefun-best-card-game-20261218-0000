// WebAudio synth: every sound is generated, no audio files. The context is
// created only after a user gesture (click/key), and M toggles mute.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(620, 0.07, 'triangle', 0.07),
  play: () => { tone(340, 0.12, 'triangle', 0.12, 0, 520); tone(880, 0.09, 'sine', 0.06, 0.05); },
  strike: () => { tone(180, 0.18, 'sawtooth', 0.1, 0, 70); tone(90, 0.22, 'sine', 0.16); },
  clash: () => { tone(240, 0.14, 'square', 0.07, 0, 120); tone(720, 0.1, 'triangle', 0.08, 0.02); },
  shield: () => tone(520, 0.16, 'sine', 0.1, 0, 780),
  heal: () => { tone(660, 0.14, 'sine', 0.09); tone(990, 0.18, 'sine', 0.09, 0.09); },
  combo: () => { tone(784, 0.12, 'triangle', 0.12); tone(1046, 0.14, 'triangle', 0.12, 0.08); tone(1318, 0.2, 'triangle', 0.12, 0.16); },
  burn: () => tone(300, 0.25, 'sawtooth', 0.06, 0, 520),
  freeze: () => tone(1560, 0.22, 'sine', 0.08, 0, 980),
  draw: () => tone(500, 0.06, 'triangle', 0.06, 0, 700),
  endTurn: () => tone(440, 0.1, 'triangle', 0.08, 0, 330),
  hurt: () => tone(140, 0.2, 'sawtooth', 0.1, 0, 90),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.12, i * 0.18)),
  denied: () => tone(200, 0.1, 'square', 0.05),
};
