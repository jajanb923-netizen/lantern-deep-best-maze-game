// Lantern Deep — procedural WebAudio: soft footsteps in stone corridors, key
// chimes, shard sparkles, wisp warnings and a low drone that deepens per depth.
// No audio files; everything is oscillators and filtered noise, made on the fly.

let context = null;
let master = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(context.destination);
  return context;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, seconds, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const env = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(env).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst(seconds, gain = 0.1, filterFreq = 900) {
  if (!context || muted) return;
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const env = context.createGain();
  env.gain.value = gain;
  source.connect(filter).connect(env).connect(master);
  source.start();
}

export function playEvent(event) {
  if (!context || muted) return;
  if (event === 'shard') { tone(1318, 0.16, 'sine', 0.12); tone(1975, 0.2, 'sine', 0.08, null, 0.05); }
  else if (event === 'key') { tone(880, 0.14, 'triangle', 0.16); tone(1174, 0.18, 'triangle', 0.16, null, 0.09); tone(1568, 0.3, 'triangle', 0.14, null, 0.18); }
  else if (event === 'oil') tone(520, 0.22, 'sine', 0.12, 780);
  else if (event === 'ink') { tone(659, 0.2, 'sine', 0.12); tone(987, 0.26, 'sine', 0.1, null, 0.08); }
  else if (event === 'flare' || event === 'flare-pickup') { noiseBurst(0.35, 0.14, 2600); tone(740, 0.3, 'sawtooth', 0.05, 1480); }
  else if (event === 'chalk') noiseBurst(0.08, 0.06, 3200);
  else if (event === 'bump') tone(140, 0.09, 'square', 0.05, 90);
  else if (event === 'locked') { tone(220, 0.16, 'square', 0.09); tone(185, 0.22, 'square', 0.09, null, 0.13); }
  else if (event === 'hurt') { tone(392, 0.3, 'sawtooth', 0.14, 130); noiseBurst(0.2, 0.12, 700); }
  else if (event === 'clear') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, null, i * 0.11));
  else if (event === 'over') [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.14, null, i * 0.16));
}

export function footstep(dashing) {
  noiseBurst(0.05, dashing ? 0.05 : 0.028, dashing ? 1100 : 700);
}

/** A quiet two-oscillator drone; call again per depth to retune it deeper. */
export function startDrone(depthIndex) {
  if (!context || muted) return;
  stopDrone();
  const base = 82 - depthIndex * 6;
  const gain = context.createGain();
  gain.gain.value = 0.028;
  const oscA = context.createOscillator();
  const oscB = context.createOscillator();
  oscA.type = 'sine'; oscA.frequency.value = base;
  oscB.type = 'sine'; oscB.frequency.value = base * 1.5 + 1.5;
  oscA.connect(gain); oscB.connect(gain);
  gain.connect(master);
  oscA.start(); oscB.start();
  droneNodes = { oscA, oscB, gain };
}

export function stopDrone() {
  if (!droneNodes) return;
  try { droneNodes.oscA.stop(); droneNodes.oscB.stop(); } catch { /* already stopped */ }
  droneNodes = null;
}
