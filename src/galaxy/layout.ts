import { planetTypes } from '../core/toys';
import type { GalaxyObject, PlanetConfig, PlanetType } from '../core/toys';
import { hash, randomFrom } from '../utils/random';

const palettes: Record<PlanetType, string> = { rocky: '#b68d73', gas: '#d7b293', ice: '#a8d2dd', ocean: '#4b96bd', lava: '#c45a3a' };
const tau = Math.PI * 2;
const separation = 0.37;
const lanes = [10, 15.5, 21.5, 27, 32, 37.5, 43.5, 50.5];

export function planetConfig(toy: GalaxyObject): PlanetConfig {
  const seed = toy.planet?.seed ?? hash(toy.id);
  const random = randomFrom(seed);
  const type = toy.planet?.type ?? planetTypes[Math.floor(random() * planetTypes.length)] ?? 'rocky';
  return { type, seed, color: toy.planet?.color ?? palettes[type], ring: toy.planet?.ring ?? false };
}

export interface Orbit { readonly radius: number; readonly angle: number; readonly rate: number }

export function layoutOrbits(objects: readonly GalaxyObject[]) {
  const orbits = new Map<string, Orbit>();
  function reserve(id: string, radius: number, angle: number) {
    orbits.set(id, { radius, angle, rate: 0.016 * Math.sqrt(10 / radius) });
  }
  function clear(radius: number, angle: number) {
    for (const other of orbits.values()) {
      if (Math.abs(other.radius - radius) > 5.6) continue;
      const difference = Math.abs(other.angle - angle);
      if (Math.min(difference, tau - difference) < separation) return false;
    }
    return true;
  }

  for (const object of objects) {
    if ('orbit' in object) reserve(object.id, object.orbit.radius, object.orbit.angle);
    if (object.id === 'reaction-time') reserve(object.id, 27, 5.62);
  }

  const published = objects.filter(({ id }) => !orbits.has(id)).sort((a, b) => a.id.localeCompare(b.id, 'en'));
  for (const { id } of published) {
    const random = randomFrom(hash(id));
    const preferred = Math.floor(random() * lanes.length);
    const initial = random() * tau;
    let step = 0;
    while (!orbits.has(id)) {
      const sector = Math.floor(step / lanes.length);
      const angle = (initial + sector * 2.39996) % tau;
      const lane = lanes[(preferred + step) % lanes.length] ?? 50.5;
      const radius = sector < 10 ? lane : 57 + (sector - 10) * 6.5;
      if (clear(radius, angle)) reserve(id, radius, angle);
      step++;
    }
  }
  return orbits;
}
