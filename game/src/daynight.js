// The day-night clock: what phase it is, how dark it is and what colour the dark has.
import { DAY_LENGTH, NIGHT_END, NIGHT_START } from './config.js';

export function dayPhase(time) {
  return (time % DAY_LENGTH) / DAY_LENGTH;
}

export function dayNumber(time) {
  return Math.floor(time / DAY_LENGTH) + 1;
}

export function isNight(time) {
  const p = dayPhase(time);
  return p >= NIGHT_START && p < NIGHT_END;
}

export function phaseName(time) {
  const p = dayPhase(time);
  if (p < 0.06 || p >= 0.97) return 'Dawn';
  if (p < 0.4) return 'Morning';
  if (p < 0.52) return 'Afternoon';
  if (p < NIGHT_START) return 'Dusk';
  return 'Night';
}

const ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));

/** How dark the world is, 0 at full day to about 0.9 at midnight. */
export function darkness(time) {
  const p = dayPhase(time);
  const fall = ramp(0.5, 0.68, p);
  const rise = 1 - ramp(0.93, 1.0, p);
  const dawnTail = 1 - ramp(0, 0.06, p);
  return 0.9 * Math.max(Math.min(fall, rise), dawnTail * 0.55);
}

/** The colour of the dark: warm amber at dusk, deep blue at night. Returns [r, g, b]. */
export function shadeColor(time) {
  const p = dayPhase(time);
  const dusk = 1 - Math.min(1, Math.abs(p - 0.58) / 0.09);
  const dawn = 1 - Math.min(1, Math.min(Math.abs(p - 0.99), Math.abs(p + 0.01)) / 0.06);
  const warm = Math.max(0, dusk, dawn * 0.7);
  return [Math.round(10 + 90 * warm), Math.round(14 + 30 * warm), Math.round(40 + 10 * warm)];
}
