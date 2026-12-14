import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export type Coordinates = [number, number, number];
export interface Pose { readonly position: Coordinates; readonly target: Coordinates }

function tuple(vector: Vector3): Coordinates {
  return [vector.x, vector.y, vector.z];
}

export class GalaxyCamera {
  readonly camera = new PerspectiveCamera(42, 1, 0.2, 950);
  readonly controls: OrbitControls;
  private transition: { from: Pose; to: Pose; elapsed: number } | undefined;
  private beforeFocus: Pose | undefined;

  constructor(canvas: HTMLCanvasElement) {
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.rotateSpeed = 0.61;
    this.controls.zoomSpeed = 0.72;
    this.controls.panSpeed = 0.72;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 345;
    this.controls.maxTargetRadius = 140;
    this.controls.addEventListener('start', () => { this.transition = undefined; });
  }

  read(): Pose {
    return { position: tuple(this.camera.position), target: tuple(this.controls.target) };
  }

  restore(pose: Pose, before: Pose | undefined) {
    this.beforeFocus = before;
    this.setPose(pose);
  }

  get returnPose() { return this.beforeFocus; }

  home(extent: number): Pose {
    const portrait = this.camera.aspect < 0.9;
    const distance = portrait ? Math.max(176, extent * 1.78 / this.camera.aspect) : Math.max(103, extent * 1.86);
    return { position: [0, distance * 0.63, distance * 0.78], target: [0, 0, 0] };
  }

  reset({ extent, immediate }: { extent: number; immediate: boolean }) {
    this.beforeFocus = undefined;
    this.move(this.home(extent), immediate);
  }

  focus({ point, radius, immediate }: { point: Vector3; radius: number; immediate: boolean }) {
    this.beforeFocus ??= this.read();
    const narrow = this.camera.aspect < 0.9;
    const aim = new Vector3().copy(point);
    const direction = new Vector3().subVectors(this.camera.position, this.controls.target).normalize();
    if (narrow) {
      const right = new Vector3().crossVectors(this.camera.up, direction).normalize();
      aim.addScaledVector(new Vector3().crossVectors(direction, right), -radius * 1.0);
    }
    const destination = aim.clone().addScaledVector(direction, Math.max(12, radius * 7.0));
    this.move({ position: tuple(destination), target: tuple(aim) }, immediate);
  }

  unfocus(immediate: boolean) {
    const previous = this.beforeFocus;
    this.beforeFocus = undefined;
    if (previous) this.move(previous, immediate);
  }

  setReduced(reduced: boolean) {
    this.controls.enableDamping = !reduced;
    if (reduced && this.transition) this.setPose(this.transition.to);
  }

  private setPose(pose: Pose) {
    this.transition = undefined;
    this.camera.position.set(...pose.position);
    this.controls.target.set(...pose.target);
    this.controls.update();
  }

  private move(pose: Pose, immediate: boolean) {
    if (immediate) this.setPose(pose);
    else this.transition = { from: this.read(), to: pose, elapsed: 0 };
  }

  step(delta: number) {
    const transition = this.transition;
    if (!transition) {
      this.controls.update(delta);
      return;
    }
    transition.elapsed += delta;
    const fraction = Math.min(1, transition.elapsed / 0.77);
    const progress = fraction * fraction * (3 - 2 * fraction);
    const { position, target } = transition.to;
    this.camera.position.set(...transition.from.position).lerp(new Vector3(...position), progress);
    this.controls.target.set(...transition.from.target).lerp(new Vector3(...target), progress);
    this.camera.lookAt(this.controls.target);
    if (fraction === 1) this.setPose(transition.to);
  }
}
