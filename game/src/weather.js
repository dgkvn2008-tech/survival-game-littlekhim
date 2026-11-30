// Weather: rain rolls in and out on a slow noise curve the seed decides, so a seed always brings the same storms.
import { valueNoise } from './noise.js';

/** Rain strength 0 to 1 at a time. */
export function rainAt(seed, time) {
  const n = valueNoise(time / 70, 0.5, seed + 31) * 0.7 + valueNoise(time / 23, 3.5, seed + 32) * 0.3;
  return Math.max(0, Math.min(1, (n - 0.52) * 3.2));
}

/** Wind sway -1 to 1, which bends the rain and the trees. */
export function windAt(seed, time) {
  return valueNoise(time / 40, 9.5, seed + 33) * 2 - 1;
}
