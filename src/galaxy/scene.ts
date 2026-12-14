import { ACESFilmicToneMapping, MathUtils, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import type { GalaxyObject } from '../core/toys';
import type { Preferences, ViewState } from '../core/preferences';
import { anomalyTarget, site } from '../core/site';
import { BodyFactory } from './bodies';
import type { Body } from './bodies';
import { GalaxyCamera } from './camera';
import { makeAnomaly, makeCentralStar, makeOrbits, makeStarfield } from './environment';
import { SkyLabels } from './labels';
import { layoutOrbits, planetConfig } from './layout';

interface SceneOptions {
  readonly host: HTMLElement;
  readonly labels: HTMLElement;
  readonly objects: readonly GalaxyObject[];
  readonly prefs: Preferences;
  readonly initial: ViewState;
  readonly onSelect: (id: string | undefined) => void;
  readonly onContextLost: () => void;
}

export class GalaxyScene {
  private readonly world = new Scene();
  private readonly renderer: WebGLRenderer;
  private readonly view: GalaxyCamera;
  private readonly options: SceneOptions;
  private readonly starfield = makeStarfield();
  private readonly central = makeCentralStar();
  private readonly bodies = new Map<string, Body>();
  private readonly labels: SkyLabels;
  private readonly orbitLines: ReturnType<typeof makeOrbits>;
  private readonly anomaly: ReturnType<typeof makeAnomaly>;
  private readonly lightDevice = navigator.hardwareConcurrency <= 4 || matchMedia('(pointer: coarse)').matches;
  private readonly extent: number;
  private readonly pointer = new Vector2();
  private readonly ray = new Raycaster();
  private readonly down = new Map<number, Vector2>();
  private readonly projected = new Vector3();
  private quiet = false;
  private selected: string | undefined;
  private hovered: string | undefined;
  private prefs: Preferences;
  private paused: boolean;
  private pinch = false;
  private width = 1;
  private height = 1;
  private tick = 0;
  private slowFrames = 0;
  private frame: number | undefined;

  constructor(options: SceneOptions) {
    this.options = options;
    this.prefs = options.prefs;
    this.paused = options.initial.paused;
    this.renderer = new WebGLRenderer({ alpha: true, antialias: navigator.hardwareConcurrency > 4 && this.prefs.quality !== 'low', powerPreference: 'default' });
    this.renderer.setClearColor(0x03060c, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const canvas = this.renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    options.host.append(canvas);
    this.view = new GalaxyCamera(canvas);
    this.labels = new SkyLabels(options.labels);
    const orbits = layoutOrbits(options.objects);
    this.extent = Math.max(56, ...[...orbits.values()].map(({ radius }) => radius));
    this.orbitLines = makeOrbits(orbits);
    this.anomaly = makeAnomaly(63);
    this.world.add(this.starfield, this.central.star, this.anomaly, ...this.orbitLines.paths.values());
    const factory = new BodyFactory(options.objects.length, this.isLow);
    for (const object of options.objects) {
      const orbit = orbits.get(object.id);
      if (!orbit) continue;
      const config = planetConfig(object);
      const body = factory.make({ id: object.id, config, orbit });
      const previousAngle = options.initial.angles?.[object.id];
      body.angle = typeof previousAngle === 'number' ? previousAngle : orbit.angle;
      this.place(body);
      this.bodies.set(body.id, body);
      this.world.add(body.root);
      this.marker({ id: body.id, name: object.name, anchor: body.root, color: config.color, radius: body.radius * (config.ring ? 2.12 : 1) });
    }
    this.marker({ id: anomalyTarget, name: site.anomaly, anchor: this.anomaly, color: '#d6ae89', radius: 4.0 });
    this.resize();
    this.view.reset({ extent: this.extent, immediate: true });
    if (options.initial.pose) this.view.restore(options.initial.pose, options.initial.before);
    this.applyPreferences(options.prefs);
    this.bindEvents();
    this.frame = requestAnimationFrame(this.render);
  }

  private marker({ id, name, anchor, color, radius }: { id: string; name: string; anchor: Body['root'] | GalaxyScene['anomaly']; color: string; radius: number }) {
    const element = document.createElement('button');
    element.type = 'button';
    element.hidden = true;
    const anomaly = id === anomalyTarget;
    element.className = anomaly ? 'sky-label anomaly-label' : 'sky-label';
    element.dataset.planet = id;
    element.title = anomaly ? '随机探索一个作品' : name;
    element.setAttribute('aria-label', anomaly ? name + '，随机探索一个作品' : '定位' + name);
    element.style.setProperty('--planet-ink', color);
    element.textContent = name;
    element.addEventListener('click', () => this.options.onSelect(id));
    element.addEventListener('pointerenter', () => this.setHover(id));
    element.addEventListener('pointerleave', () => this.setHover(undefined));
    this.labels.add({ id, element, anchor, radius });
  }

  private get isLow() {
    return this.prefs.quality === 'low' || (this.prefs.quality === 'auto' && (this.lightDevice || this.quiet));
  }

  applyPreferences(prefs: Preferences) {
    this.prefs = prefs;
    this.view.setReduced(prefs.reduced);
    this.options.labels.classList.toggle('optional-labels', !prefs.labels);
    this.resize();
  }

  setPaused(paused: boolean) { this.paused = paused; }

  select(id: string, frame = true) {
    const body = this.bodies.get(id);
    if (!body) return;
    this.selected = id;
    this.options.labels.dataset.selected = id;
    this.orbitLines.highlight(body.orbit.radius);
    if (frame) this.view.focus({ point: body.root.position, radius: body.radius, immediate: this.prefs.reduced });
  }

  clearSelection() {
    this.selected = undefined;
    delete this.options.labels.dataset.selected;
    this.orbitLines.highlight(undefined);
    this.view.unfocus(this.prefs.reduced);
  }

  reset() { this.view.reset({ extent: this.extent, immediate: this.prefs.reduced }); }

  snapshot(): ViewState {
    const before = this.view.returnPose;
    return { paused: this.paused, pose: this.view.read(), ...(before ? { before } : {}),
      angles: Object.fromEntries([...this.bodies].map(([id, body]) => [id, body.angle])) };
  }

  private place(body: Body) {
    const { radius } = body.orbit;
    body.root.position.set(Math.cos(body.angle) * radius, 0, Math.sin(body.angle) * radius);
  }

  private resize = () => {
    const { clientWidth, clientHeight } = this.options.host;
    this.width = Math.max(1, clientWidth);
    this.height = Math.max(1, clientHeight);
    this.view.camera.aspect = this.width / this.height;
    this.view.camera.updateProjectionMatrix();
    const explicitLow = this.prefs.quality === 'low';
    const autoDowngrade = this.prefs.quality === 'auto' && this.quiet;
    const limit = explicitLow || autoDowngrade ? 1 : this.isLow ? 1.30 : 1.65;
    const pixels = Math.min(devicePixelRatio || 1, limit);
    this.starfield.material.uniforms.resolutionScale = { value: pixels };
    this.starfield.geometry.setDrawRange(0, this.isLow ? 4400 : 6700);
    this.renderer.setPixelRatio(pixels);
    this.renderer.setSize(this.width, this.height, false);
  };

  private setHover(id: string | undefined) {
    this.hovered = id;
    this.renderer.domElement.dataset.hovered = id ?? '';
  }

  private hit(event: PointerEvent): string | undefined {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    this.ray.setFromCamera(this.pointer, this.view.camera);
    const meshes = [...this.bodies.values()].map(({ sphere }) => sphere);
    const collision = this.ray.intersectObjects(meshes, false)[0];
    if (collision) return [...this.bodies.values()].find(({ sphere }) => sphere === collision.object)?.id;
    let closest: string | undefined;
    let distance = event.pointerType === 'touch' ? 23 : 15;
    for (const [id, object] of [[anomalyTarget, this.anomaly], ...[...this.bodies].map(([id, body]) => [id, body.root] as const)] as const) {
      const at = this.projected.copy(object.position).project(this.view.camera);
      const pixels = Math.hypot((this.pointer.x - at.x) * this.width * 0.5, (this.pointer.y - at.y) * this.height * 0.5);
      if (at.z < 1 && pixels < distance) { distance = pixels; closest = id; }
    }
    return closest;
  }

  private bindEvents() {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', (event) => {
      if (!this.down.size) this.pinch = false;
      this.down.set(event.pointerId, new Vector2(event.clientX, event.clientY));
      if (this.down.size > 1) this.pinch = true;
    });
    canvas.addEventListener('pointerup', (event) => {
      const from = this.down.get(event.pointerId);
      this.down.delete(event.pointerId);
      if (event.button === 0 && !this.pinch && from && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 6) {
        this.options.onSelect(this.hit(event));
      }
    });
    canvas.addEventListener('pointercancel', (event) => { this.down.delete(event.pointerId); });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') this.setHover(this.down.size ? undefined : this.hit(event));
    });
    canvas.addEventListener('pointerleave', () => this.setHover(undefined));
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.stop();
      this.options.onContextLost();
    });
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
      else if (!this.frame && !this.renderer.getContext().isContextLost()) this.frame = requestAnimationFrame(this.render);
    });
  }

  private stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.tick = 0;
  }

  private render = (time: number) => {
    this.frame = requestAnimationFrame(this.render);
    const elapsed = this.tick ? time - this.tick : 16.7;
    if (this.tick && this.isLow && elapsed < 29) return;
    this.tick = time;
    const delta = Math.min(elapsed / 1000, 0.05);
    if (this.prefs.quality === 'auto' && !this.isLow) {
      this.slowFrames = elapsed > 26 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
      if (this.slowFrames > 85) { this.quiet = true; this.resize(); }
    }
    for (const body of this.bodies.values()) {
      const active = body.id === this.hovered || body.id === this.selected;
      if (!this.paused && !this.prefs.reduced && !active) {
        body.angle = (body.angle + body.orbit.rate * delta) % (Math.PI * 2);
        this.place(body);
      }
      if (!this.prefs.reduced && !this.paused && !active) body.sphere.rotation.y += delta * 0.095;
      body.atmosphere.material.opacity = MathUtils.damp(body.atmosphere.material.opacity, active ? 0.34 : 0.12, 11, delta);
    }
    if (!this.prefs.reduced && !this.paused) this.central.sphere.rotation.y += delta * 0.035;
    this.view.step(elapsed / 1000);
    this.renderer.render(this.world, this.view.camera);
    this.labels.update({ camera: this.view.camera, width: this.width, height: this.height, active: this.selected, hover: this.hovered });
  };
}
