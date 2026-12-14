import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, RingGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
} from 'three';
import type { PlanetConfig } from '../core/toys';
import type { Orbit } from './layout';
import { glowTexture, planetTexture } from './textures';
import { randomFrom } from '../utils/random';

export interface Body {
  readonly id: string;
  readonly root: Group;
  readonly sphere: Mesh<SphereGeometry, MeshStandardMaterial>;
  readonly radius: number;
  readonly atmosphere: Sprite;
  readonly orbit: Orbit;
  angle: number;
}

export class BodyFactory {
  private readonly geometry = new SphereGeometry(1, 48, 28);
  private readonly glow = glowTexture();
  private readonly ringGeometry = new RingGeometry(1.35, 2.24, 104, 4);
  private readonly ringMap: CanvasTexture;
  private readonly maps = new Map<string, CanvasTexture>();
  private readonly width: number;

  constructor(count: number, low: boolean) {
    this.width = low || count > 24 ? 256 : 512;
    const position = this.ringGeometry.attributes.position;
    const uv = this.ringGeometry.attributes.uv;
    if (position && uv) {
      for (let i = 0; i < position.count; i++) {
        const radius = Math.hypot(position.getX(i), position.getY(i));
        uv.setXY(i, (radius - 1.35) / 0.89, 0.5);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const random = randomFrom(322);
      for (let i = 0; i < 512; i++) {
        const t = i / 512;
        const gap = t > 0.62 && t < 0.68 ? 0.21 : 1;
        const light = 0.12 + random() * 0.19 + Math.sin(i * 0.27) ** 2 * 0.37;
        const edge = Math.min(1, t * 19, (1 - t) * 17);
        ctx.fillStyle = 'rgba(255,246,226,' + (gap * light * edge) + ')';
        ctx.fillRect(i, 0, 1, 2);
      }
    }
    this.ringMap = new CanvasTexture(canvas);
    this.ringMap.colorSpace = SRGBColorSpace;
  }

  make({ id, config, orbit }: { id: string; config: PlanetConfig; orbit: Orbit }): Body {
    const random = randomFrom(config.seed);
    const radius = (config.type === 'gas' ? 2.65 : 1.65) + random() * 0.62;
    const root = new Group();
    const key = [config.type, config.color, config.seed].join('/');
    let map = this.maps.get(key);
    if (!map) {
      map = planetTexture({ config, width: this.width });
      this.maps.set(key, map);
    }
    const material = new MeshStandardMaterial({
      map, roughness: config.type === 'ocean' ? 0.67 : 0.98,
      emissive: config.type === 'lava' ? 0xa23310 : 0x41576e,
      emissiveMap: map, emissiveIntensity: config.type === 'lava' ? 0.44 : 0.17,
    });
    const sphere = new Mesh(this.geometry, material);
    sphere.scale.setScalar(radius);
    const axis = new Group();
    axis.rotation.z = config.ring ? 0.43 : random() * 0.38;
    sphere.rotation.y = random() * Math.PI * 2;
    axis.add(sphere);
    if (config.ring) {
      const ring = new Mesh(this.ringGeometry, new MeshBasicMaterial({
        map: this.ringMap, color: new Color(config.color).lerp(new Color('#efe1d0'), 0.52),
        side: DoubleSide, transparent: true, opacity: 0.79, depthWrite: false,
      }));
      ring.scale.setScalar(radius);
      ring.rotation.x = Math.PI / 2;
      axis.add(ring);
    }
    root.add(axis);
    const atmosphere = new Sprite(new SpriteMaterial({
      map: this.glow, color: config.color, blending: AdditiveBlending, depthWrite: false, opacity: 0.12,
    }));
    atmosphere.scale.setScalar(radius * 4.8);
    root.add(atmosphere);
    return { id, root, sphere, radius, atmosphere, orbit, angle: orbit.angle };
  }
}
