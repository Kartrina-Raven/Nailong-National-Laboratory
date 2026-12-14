import { clamp, noise, randomFrom } from '../utils/random';

function spine(u: number) { return 0.68 - u * 0.39 + 0.09 * Math.sin(u * 7); }

export function paintNebula(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width, v = y / height;
      const band = Math.exp(-((v - spine(u)) ** 2 * 29 + (u - 0.50) ** 2 * 3.0));
      const broad = noise(u * 6, v * 8, 0, 106);
      const clouds = 0.52 * broad + 0.25 * noise(u * 16 + broad, v * 19, 1, 147) + 0.17 * noise(u * 41, v * 36, 3, 37) + 0.06 * noise(u * 90, v * 75, 4, 21);
      const dust = clamp((clouds - 0.25) * 2.40) * band;
      const warm = Math.exp(-((u - 0.57) ** 2 * 25 + (v - 0.48) ** 2 * 30));
      const i = (y * width + x) * 4;
      image.data[i] = (22 + warm * 51) * dust;
      image.data[i + 1] = (47 + warm * 8) * dust;
      image.data[i + 2] = (72 - warm * 21) * dust;
      image.data[i + 3] = 248 * dust;
    }
  }
  ctx.putImageData(image, 0, 0);
  const random = randomFrom(12512);
  for (let i = 0; i < 550; i++) {
    const x = random();
    const y = spine(x) + (random() - random()) * 0.25;
    ctx.globalAlpha = 0.06 + random() * 0.2;
    ctx.fillStyle = random() > 0.84 ? '#dcc5ad' : '#94b8e4';
    const size = 0.32 + random() ** 3 * 0.52;
    ctx.fillRect(x * width, y * height, size, size);
  }
}
