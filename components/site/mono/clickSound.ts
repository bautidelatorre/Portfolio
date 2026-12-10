// A short mechanical "tick", synthesized so no audio file is needed.
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function playClick() {
  if (!enabled) return;
  unlockAudio();
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;

  // Noise burst through a band-pass: the "click" body.
  const len = Math.floor(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3200;
  band.Q.value = 1.2;
  const nGain = ctx.createGain();
  nGain.gain.value = 0.35;
  noise.connect(band).connect(nGain).connect(ctx.destination);
  noise.start(t);

  // Tiny pitched tap underneath for a bit of weight.
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1400, t);
  osc.frequency.exponentialRampToValueAtTime(500, t + 0.03);
  const oGain = ctx.createGain();
  oGain.gain.setValueAtTime(0.12, t);
  oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  osc.connect(oGain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.05);
}
