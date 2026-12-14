const paths = {
  search: '<circle cx="10.8" cy="10.8" r="5.7"/><path d="m15 15 4 4"/>',
  atlas: '<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="10" ry="3.7" transform="rotate(-35 12 12)"/>',
  about: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5m0-8h.01"/>',
  settings: '<path d="M5 6h14M5 12h14M5 18h14"/><path d="M9 4v4m6 2v4m-5 2v4"/>',
  reset: '<path d="M4 9V4m0 5h5"/><path d="M4.4 9a8 8 0 1 1 .7 7.5"/><circle cx="12" cy="12" r="1.8"/>',
  pause: '<path d="M9 6v12m6-12v12"/>',
  play: '<path d="m9 5 11 7-11 7z"/>',
  fullscreen: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  shrink: '<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>',
  mouse: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3"/>',
  move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
  touch: '<path d="M9 13V6a2 2 0 0 1 4 0v6l1-1a2 2 0 0 1 2 1 2 2 0 0 1 3 2v2a5 5 0 0 1-5 5h-2a4 4 0 0 1-3-1.4l-4-4.4a1.6 1.6 0 0 1 2-2.5l2 1.4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  arrow: '<path d="M5 12h13m-5-5 5 5-5 5"/>',
  back: '<path d="M19 12H6m5-5-5 5 5 5"/>',
  shuffle: '<path d="M4 7h2c4 0 5 10 9 10h5m-3-3 3 3-3 3M4 17h2c1.6 0 2.8-1.8 3.8-4m3.6-4.3c.7-1 1.5-1.7 2.6-1.7h4m-3-3 3 3-3 3"/>',
} as const;

export type IconName = keyof typeof paths;
export function icon(name: IconName) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}
