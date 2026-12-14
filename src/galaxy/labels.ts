import { Vector3 } from 'three';
import type { PerspectiveCamera, Object3D } from 'three';

interface Marker {
  readonly id: string;
  readonly element: HTMLElement;
  readonly anchor: Object3D;
  readonly radius: number;
}

export class SkyLabels {
  private readonly projected = new Vector3();
  private readonly relative = new Vector3();
  private readonly markers: Marker[] = [];
  private readonly host: HTMLElement;

  constructor(host: HTMLElement) { this.host = host; }

  add(marker: Marker) {
    this.markers.push(marker);
    this.host.append(marker.element);
  }

  update({ camera, width, height, active, hover }: { camera: PerspectiveCamera; width: number; height: number; active: string | undefined; hover: string | undefined }) {
    const occupied: { x: number; y: number }[] = [];
    const dense = this.markers.length > 15;
    const focal = height / (2 * Math.tan(camera.fov * Math.PI / 360));
    for (const marker of this.markers) {
      const { element } = marker;
      const at = this.projected.copy(marker.anchor.position).project(camera);
      const x = (at.x * 0.5 + 0.5) * width, y = (0.5 - at.y * 0.5) * height;
      const selected = active === marker.id;
      const inFrame = at.z > -1 && at.z < 1 && x > 16 && x < width - 16 && y > 114 && y < height - 102;
      const overlaps = occupied.some((point) => Math.abs(point.x - x) < (width < 600 ? 58 : 73) && Math.abs(point.y - y) < 27);
      const emphasized = selected || hover === marker.id;
      const visible = inFrame && (!active || emphasized) && (emphasized || !overlaps) && (!dense || occupied.length < 13 || emphasized);
      element.hidden = !visible;
      if (!visible) continue;
      element.toggleAttribute('data-active', emphasized);
      occupied.push({ x, y });
      const depth = -this.relative.copy(marker.anchor.position).applyMatrix4(camera.matrixWorldInverse).z;
      const edge = Math.min(145, marker.radius * focal / depth) + 5;
      const left = x + edge > width - 124;
      element.toggleAttribute('data-left', left);
      const offset = left ? -edge : edge;
      element.style.transform = 'translate(' + Math.round(x + offset) + 'px,' + Math.round(y) + 'px)' + (left ? ' translateX(-100%)' : '');
    }
  }
}
