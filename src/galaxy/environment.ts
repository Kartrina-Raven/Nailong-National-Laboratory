import {
  AdditiveBlending, AmbientLight, BufferGeometry, Color, Float32BufferAttribute, Group,
  HemisphereLight, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, Points,
  PointLight, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { randomFrom } from '../utils/random';
import { anomalyTexture, glowTexture, starTexture } from './textures';
import type { Orbit } from './layout';

const orbitMaterial = new LineBasicMaterial({ color: 0x8a9eb4, transparent: true, opacity: 0.145, depthWrite: false });
const orbitAccent = new LineBasicMaterial({ color: 0xd6bd9f, transparent: true, opacity: 0.42, depthWrite: false });

function orbitalPath(radius: number) {
  const points = Array.from({ length: 192 }, (_, i) => {
    const angle = i / 192 * Math.PI * 2;
    return new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  });
  return new LineLoop(new BufferGeometry().setFromPoints(points), orbitMaterial);
}

export function makeOrbits(orbits: ReadonlyMap<string, Orbit>) {
  const radii = new Set([...orbits.values()].map(({ radius }) => radius));
  if (radii.size > 0) for (const boundary of [49, 55]) radii.add(boundary);
  const paths = new Map([...radii].map((radius) => [radius, orbitalPath(radius)]));
  return {
    paths,
    highlight(radius: number | undefined) {
      for (const [value, line] of paths) line.material = radius === value ? orbitAccent : orbitMaterial;
    },
  };
}

export function makeCentralStar() {
  const star = new Group();
  const sphere = new Mesh(new SphereGeometry(3.1, 64, 36), new MeshBasicMaterial({ map: starTexture(), toneMapped: false }));
  star.add(sphere);
  const map = glowTexture();
  for (const halo of [
    { size: 44, color: 0xd78a43, opacity: 0.39 },
    { size: 19.5, color: 0xffbe72, opacity: 0.61 },
    { size: 9.8, color: 0xffe6b9, opacity: 0.54 },
  ]) {
    const light = new Sprite(new SpriteMaterial({ map, color: halo.color, opacity: halo.opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    light.scale.setScalar(halo.size);
    star.add(light);
  }
  star.add(new PointLight(0xffdcae, 57, 0, 0.63));
  star.add(new AmbientLight(0xa2b6ce, 0.42));
  star.add(new HemisphereLight(0xbcd5ef, 0x3f3b61, 0.70));
  return { star, sphere };
}

export function makeAnomaly(radius: number) {
  const object = new Sprite(new SpriteMaterial({ map: anomalyTexture(), depthWrite: false, toneMapped: false }));
  object.position.set(radius * 0.53, 2, radius * -0.84);
  object.scale.setScalar(12.6);
  return object;
}

export function makeStarfield() {
  const count = 6700;
  const random = randomFrom(9905);
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const luminosities: number[] = [];
  const palettes = [new Color('#b5cbeb'), new Color('#f5dcbe'), new Color('#7c9bbf'), new Color('#ecedf2')];
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const y = random() * 2 - 1;
    const spread = Math.sqrt(1 - y * y);
    const shell = 195 + random() * 420;
    positions.push(Math.cos(angle) * shell * spread, y * shell, Math.sin(angle) * shell * spread);
    const color = palettes[Math.floor(random() * 4)] ?? palettes[0] ?? new Color('white');
    colors.push(color.r, color.g, color.b);
    const aspect = random();
    sizes.push(1.3 + aspect ** 8 * 3.6);
    luminosities.push(0.15 + aspect ** 2 * 0.78);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('tint', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('diameter', new Float32BufferAttribute(sizes, 1));
  geometry.setAttribute('luminosity', new Float32BufferAttribute(luminosities, 1));
  const material = new ShaderMaterial({
    uniforms: { resolutionScale: { value: 1 } },
    vertexShader: `
      attribute vec3 tint;
      attribute float diameter;
      attribute float luminosity;
      uniform float resolutionScale;
      varying vec4 starColor;
      void main() {
        starColor = vec4(tint, luminosity);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = diameter * resolutionScale;
      }
    `,
    fragmentShader: `
      varying vec4 starColor;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        float light = exp(-r * r * 8.0) * (1.0 - smoothstep(0.50, 1.0, r));
        gl_FragColor = vec4(starColor.rgb, starColor.a * light);
        #include <colorspace_fragment>
      }
    `,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  return new Points(geometry, material);
}
