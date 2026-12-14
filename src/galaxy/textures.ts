import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import type { PlanetConfig } from '../core/toys';
import { clamp, mix, noise, randomFrom } from '../utils/random';

function textureCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  return { canvas, ctx };
}

function coloredTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

interface Sample {
  readonly broad: number;
  readonly medium: number;
  readonly fine: number;
  readonly lat: number;
  readonly lon: number;
}

function surface(type: PlanetConfig['type'], { broad, medium, fine, lat, lon }: Sample): [number, number, number] {
  switch (type) {
    case 'gas': {
      const flow = lat + 0.083 * (broad - 0.5) + 0.022 * Math.sin(lon * 5 + lat * 12);
      const bands = Math.sin(flow * 41) * 0.22 + Math.sin(flow * 91) * 0.10 + Math.sin(flow * 195) * 0.036;
      const storm = Math.exp(-((lat + 0.23) ** 2 * 130 + (Math.cos(lon + 1.4) + 1) * 6));
      const light = 0.72 + bands + medium * 0.27 + storm * Math.sin(medium * 32) * 0.18;
      return [light * 1.08, light * 0.99, light * 0.91 + fine * 0.12];
    }
    case 'ice': {
      const veins = 1 - clamp(Math.abs(medium + 0.21 * broad - 0.61) * 48);
      const light = 0.81 + broad * 0.36 + fine * 0.18 - veins * 0.28;
      return [light * 0.90, light, light * 1.13];
    }
    case 'ocean': {
      const continental = broad + medium * 0.18 + fine * 0.06;
      const land = clamp((continental - 0.66) * 14);
      const cloud = clamp((medium + 0.2 * fine + 0.09 * Math.sin(lat * 33 + broad * 42) - 0.68) * 4) * 0.77;
      const cap = clamp((Math.abs(lat) - 1.24 + (fine - 0.5) * 0.2) * 4);
      return [mix(mix(0.34 + broad * 0.43, 1.24, land), 2.6, Math.max(cloud, cap)),
        mix(mix(0.57 + broad * 0.32, 0.92 + fine * 0.35, land), 1.42, Math.max(cloud, cap)),
        mix(mix(0.81 + broad * 0.28, 0.52, land), 1.10, Math.max(cloud, cap))];
    }
    case 'lava': {
      const vein = clamp(1 - Math.abs(broad + medium * 0.24 - 0.62) * 26) ** 1.7;
      const rock = 0.21 + medium * 0.22 + fine * 0.20;
      return [rock + vein * 1.22, rock * 0.76 + vein * 1.04, rock * 0.83 + vein * 0.15];
    }
    case 'rocky': {
      const light = 0.33 + broad * 0.53 + medium * 0.37 + fine * 0.26;
      return [light * 1.09, light * 0.95, light * 0.92];
    }
  }
}

export function planetTexture({ config, width }: { config: PlanetConfig; width: number }) {
  const height = width / 2;
  const { canvas, ctx } = textureCanvas(width, height);
  const image = ctx.createImageData(width, height);
  const tint = new Color(config.color).getHex();
  const red = (tint >> 16) & 255, green = (tint >> 8) & 255, blue = tint & 255;
  const random = randomFrom(config.seed);
  const craters = Array.from({ length: config.type === 'rocky' ? 22 : 0 }, () => {
    const y = random() * 2 - 1, lon = random() * Math.PI * 2, flat = Math.sqrt(1 - y * y);
    return { x: Math.cos(lon) * flat, y, z: Math.sin(lon) * flat, area: 0.002 + random() ** 2 * 0.033 };
  });
  for (let row = 0; row < height; row++) {
    const lat = (0.5 - (row + 0.5) / height) * Math.PI, y = Math.sin(lat), flat = Math.cos(lat);
    for (let col = 0; col < width; col++) {
      const lon = col / width * Math.PI * 2, x = Math.cos(lon) * flat, z = Math.sin(lon) * flat;
      const medium = noise(x * 11, y * 13, z * 11, config.seed + 17);
      const fine = noise(x * 45, y * 48, z * 45, config.seed + 63);
      const broad = noise(x * 3 + medium * 0.24, y * 3.8, z * 3, config.seed);
      const [r, g, b] = surface(config.type, { broad, medium, fine, lat, lon });
      let relief = 1;
      for (const crater of craters) {
        const distance = (1 - (x * crater.x + y * crater.y + z * crater.z)) / crater.area;
        if (distance < 1) relief -= 0.31 * (1 - distance);
        if (distance > 0.72 && distance < 1.2) relief += 0.13 * Math.sin((distance - 0.72) / 0.48 * Math.PI);
      }
      const i = (row * width + col) * 4;
      image.data[i] = red * r * relief;
      image.data[i + 1] = green * g * relief;
      image.data[i + 2] = blue * b * relief;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return coloredTexture(canvas);
}

export function starTexture() {
  const { canvas, ctx } = textureCanvas(256, 128);
  const image = ctx.createImageData(canvas.width, canvas.height);
  const random = randomFrom(79);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const texel = (y * canvas.width + x) * 4;
      const granulation = noise(x / 5, y / 3.3, 0, 87) * 0.56 + random() * 0.44;
      image.data[texel] = 249 + granulation * 6;
      image.data[texel + 1] = 174 + granulation * 79;
      image.data[texel + 2] = 87 + granulation * 139;
      image.data[texel + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return coloredTexture(canvas);
}

export function glowTexture() {
  const { canvas, ctx } = textureCanvas(192, 192);
  const gradient = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, 'rgba(255,255,255,.84)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,.30)');
  gradient.addColorStop(0.59, 'rgba(255,255,255,.075)');
  gradient.addColorStop(0.85, 'rgba(255,255,255,.018)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 192, 192);
  return coloredTexture(canvas);
}

export function anomalyTexture() {
  const { canvas, ctx } = textureCanvas(256, 256);
  const image = ctx.createImageData(256, 256);
  for (let row = 0; row < 256; row++) {
    for (let col = 0; col < 256; col++) {
      const u = (col - 128) / 128, v = (row - 128) / 128;
      const x = u * 0.91 - v * 0.415, y = u * 0.415 + v * 0.91;
      const r = Math.hypot(x, y), disc = Math.hypot(x, y * 4.2);
      const wave = noise(x * 8, y * 34, 7, 451);
      const band = Math.exp(-((disc - 0.53) ** 2 * 38)) * (0.54 + 0.46 * Math.sin(disc * 83 + wave * 2.7) ** 2);
      const lens = Math.exp(-((r - 0.265) ** 2 * 3500)) * (y < 0 ? 0.95 : 0.38);
      const obscured = r < 0.244 && y < 0.035;
      const light = obscured ? 0 : clamp(band * (0.6 + wave * 0.55) + lens);
      const alpha = r < 0.244 ? 1 : clamp(light + Math.exp(-(r ** 2) * 5) * 0.12) * (1 - clamp((r - 0.79) * 5));
      const i = (row * 256 + col) * 4;
      image.data[i] = light * 245;
      image.data[i + 1] = light * 169;
      image.data[i + 2] = light * 118 + (1 - light) * 22;
      image.data[i + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return coloredTexture(canvas);
}

