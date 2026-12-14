import type { Pose, Coordinates } from '../galaxy/camera';

export interface Preferences {
  readonly quality: 'auto' | 'low' | 'high';
  readonly reduced: boolean;
  readonly labels: boolean;
}

export interface ViewState {
  readonly pose?: Pose;
  readonly before?: Pose;
  readonly selected?: string;
  readonly paused: boolean;
  readonly angles?: Record<string, number>;
}

function read(storage: Storage, key: string): unknown {
  try { return JSON.parse(storage.getItem(key) ?? 'null'); }
  catch { return null; }
}

function write(storage: Storage, key: string, value: Preferences | ViewState) {
  try { storage.setItem(key, JSON.stringify(value)); }
  catch { return; }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function coordinates(value: unknown): value is Coordinates {
  return Array.isArray(value) && value.length === 3 && value.every(finite);
}

function pose(value: unknown): value is Pose {
  return record(value) && coordinates(value.position) && coordinates(value.target);
}

export const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

export function loadPreferences(): Preferences {
  const data = read(localStorage, 'orbit-ix:settings');
  const defaults: Preferences = { quality: 'auto', reduced: motionPreference.matches, labels: true };
  if (!record(data)) return defaults;
  return {
    quality: data.quality === 'low' || data.quality === 'high' ? data.quality : 'auto',
    reduced: typeof data.reduced === 'boolean' ? data.reduced : defaults.reduced,
    labels: typeof data.labels === 'boolean' ? data.labels : defaults.labels,
  };
}

export function savePreferences(preferences: Preferences) { write(localStorage, 'orbit-ix:settings', preferences); }

export function loadView(): ViewState {
  const data = read(sessionStorage, 'orbit-ix:view');
  if (!record(data)) return { paused: false };
  const angles = record(data.angles) ? Object.fromEntries(Object.entries(data.angles).filter((entry): entry is [string, number] => finite(entry[1]))) : {};
  return {
    paused: data.paused === true, angles,
    ...(pose(data.pose) ? { pose: data.pose } : {}),
    ...(pose(data.before) ? { before: data.before } : {}),
    ...(typeof data.selected === 'string' ? { selected: data.selected } : {}),
  };
}

export function saveView(view: ViewState) { write(sessionStorage, 'orbit-ix:view', view); }
