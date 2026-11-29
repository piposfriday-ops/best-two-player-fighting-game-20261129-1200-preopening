// Ember Clash — all sound is synthesized with WebAudio, no audio files.
// One job: turn game events (punch, kick, block, jump, KO, bell) into
// short sounds. AudioContext starts on the first user gesture.

let ctx = null;
let master = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // No audio on this browser: the game still plays silently.
  }
}

function tone(freq, endFreq, dur, type, vol, when = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

export const sfx = {
  punch() { noise(0.09, 0.5, 900); tone(180, 70, 0.1, 'sine', 0.5); },
  kick() { noise(0.14, 0.6, 500); tone(120, 45, 0.16, 'sine', 0.65); },
  block() { tone(1200, 900, 0.06, 'square', 0.18); tone(2400, 1800, 0.05, 'square', 0.1); },
  whiff() { noise(0.06, 0.15, 2400); },
  jump() { tone(300, 520, 0.12, 'sine', 0.12); },
  land() { noise(0.05, 0.2, 400); },
  bell() { tone(880, 880, 0.5, 'triangle', 0.4); tone(1320, 1320, 0.4, 'triangle', 0.25, 0.02); },
  ko() { noise(0.5, 0.7, 300); tone(90, 30, 0.6, 'sine', 0.7); tone(55, 28, 0.8, 'sawtooth', 0.3, 0.05); },
  select() { tone(660, 990, 0.09, 'triangle', 0.3); },
};
