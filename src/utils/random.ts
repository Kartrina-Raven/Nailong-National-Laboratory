export function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  return value >>> 0;
}

export function randomFrom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function mix(a: number, b: number, t: number) { return a + (b - a) * t; }
export function clamp(value: number, min = 0, max = 1) { return Math.min(max, Math.max(min, value)); }

export function noise(x: number, y: number, z: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), c = fz * fz * (3 - 2 * fz);
  const sample = (dx: number, dy: number, dz: number) => {
    const n = Math.imul(ix + dx, 374761393) ^ Math.imul(iy + dy, 668265263) ^ Math.imul(iz + dz, 1442695041) ^ seed;
    const h = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const near = mix(mix(sample(0, 0, 0), sample(1, 0, 0), a), mix(sample(0, 1, 0), sample(1, 1, 0), a), b);
  const far = mix(mix(sample(0, 0, 1), sample(1, 0, 1), a), mix(sample(0, 1, 1), sample(1, 1, 1), a), b);
  return mix(near, far, c);
}
