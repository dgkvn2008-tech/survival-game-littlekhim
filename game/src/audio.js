// Sound, synthesised with Web Audio on the fly (no sound files): a short voice for each event, and wind and fire beds.
import { EV_CRAFT, EV_DAWN, EV_DEATH, EV_DENY, EV_EAT, EV_FUEL, EV_GATHER, EV_HIT, EV_HURT, EV_KILL, EV_NIGHT, EV_PLACE } from './effects.js';

let ac = null;
let master = null;
let windGain = null;

export function startAudio() {
  if (ac) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ac = new Ctx();
  master = ac.createGain();
  master.gain.value = 0.5;
  master.connect(ac.destination);
  // A soft wind bed from filtered noise.
  const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 6;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  windGain = ac.createGain();
  windGain.gain.value = 0.08;
  src.connect(filter).connect(windGain).connect(master);
  src.start();
}

function tone(freq, dur, type = 'sine', vol = 0.3, slide = 1) {
  if (!ac) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Plays the voices for a step's EV_ flags; `rain` and `dark` (0 to 1) shape the wind bed. */
export function playEvents(events, rain, dark) {
  if (!ac) return;
  if (windGain) windGain.gain.value = 0.05 + rain * 0.2 + dark * 0.05;
  if (events & EV_GATHER) tone(180 + Math.random() * 40, 0.09, 'square', 0.12, 0.6);
  if (events & EV_HIT) tone(320, 0.12, 'sawtooth', 0.18, 0.4);
  if (events & EV_KILL) tone(520, 0.3, 'triangle', 0.25, 0.3);
  if (events & EV_HURT) tone(110, 0.25, 'sawtooth', 0.3, 0.5);
  if (events & EV_CRAFT) {
    tone(440, 0.12, 'triangle', 0.2);
    setTimeout(() => tone(660, 0.18, 'triangle', 0.2), 90);
  }
  if (events & EV_PLACE) tone(150, 0.18, 'square', 0.18, 0.7);
  if (events & EV_EAT) tone(260, 0.15, 'sine', 0.25, 1.4);
  if (events & EV_FUEL) tone(90, 0.4, 'triangle', 0.25, 2);
  if (events & EV_DENY) tone(140, 0.1, 'square', 0.1, 0.9);
  if (events & EV_NIGHT) tone(220, 1.6, 'sine', 0.25, 0.5);
  if (events & EV_DAWN) tone(330, 1.2, 'sine', 0.2, 1.5);
  if (events & EV_DEATH) tone(200, 1.5, 'sawtooth', 0.3, 0.2);
}
