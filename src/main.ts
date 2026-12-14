import published from 'virtual:toys';
import { demos } from './core/demos';
import { anomalyTarget, site } from './core/site';
import type { GalaxyObject } from './core/toys';
import { loadPreferences, loadView, savePreferences, saveView } from './core/preferences';
import type { Preferences } from './core/preferences';
import { Catalog } from './components/catalog';
import { showAbout, showDetails, showSettings } from './components/panels';
import { element, mountShell, syncButton } from './components/shell';
import { paintNebula } from './galaxy/nebula';
import type { GalaxyScene } from './galaxy/scene';
import './styles/shell.css';
import './styles/panel.css';

const objects: readonly GalaxyObject[] = site.showDemos ? [...published, ...demos] : published;
const byId = new Map(objects.map((object) => [object.id, object]));
const initial = loadView();
let prefs = loadPreferences();
let paused = initial.paused;
let selected: GalaxyObject | undefined;
let scene: GalaxyScene | undefined;
let current: 'atlas' | 'detail' | 'about' | 'settings' | undefined;
let opener: HTMLElement | undefined;
let noticeTimer: number | undefined;

mountShell(element('app'), {
  planets: objects.length, authors: new Set(published.map(({ author }) => author)).size,
  demos: site.showDemos ? demos.length : 0,
});
const panel = element('panel');
const panelTitle = element('panel-title');
const panelContent = element('panel-content');
const close = element('panel-close');
const nebula = element('nebula');
if (nebula instanceof HTMLCanvasElement) paintNebula(nebula);

function announce(message: string) {
  const notice = element('notice');
  window.clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = window.setTimeout(() => { notice.textContent = ''; }, 3600);
}

function persist() {
  saveView({ ...(scene?.snapshot() ?? { paused }), ...(selected ? { selected: selected.id } : {}) });
}

function preferences(next: Preferences) {
  prefs = next;
  savePreferences(next);
  scene?.applyPreferences(next);
  document.documentElement.classList.toggle('reduce-motion', next.reduced);
}

function deselect() {
  if (!selected) return;
  selected = undefined;
  scene?.clearSelection();
}

function hidePanel(restoreFocus = true) {
  if (current === 'detail') deselect();
  current = undefined;
  panel.hidden = true;
  if (restoreFocus && opener) (opener.hidden ? element('open-atlas') : opener).focus({ preventScroll: true });
  opener = undefined;
  for (const id of ['open-search', 'open-atlas', 'open-about', 'open-settings']) element(id).setAttribute('aria-expanded', 'false');
}

function openPanel(mode: NonNullable<typeof current>, title: string, trigger?: HTMLElement) {
  if (mode !== 'detail') deselect();
  current = mode;
  if (trigger) opener = trigger;
  panel.dataset.mode = mode;
  panel.hidden = false;
  panelTitle.textContent = title;
  panelContent.replaceChildren();
  panelContent.scrollTop = 0;
  for (const id of ['open-search', 'open-atlas', 'open-about', 'open-settings']) {
    const expanded = (id === 'open-' + mode) || (id === 'open-search' && mode === 'atlas' && opener?.id === id);
    element(id).setAttribute('aria-expanded', String(expanded));
  }
}

const catalog = new Catalog({ objects, selectObject: select, random: surprise });

function showAtlas({ trigger, search = false, restoreItem }: { trigger?: HTMLElement; search?: boolean; restoreItem?: string } = {}) {
  openPanel('atlas', site.atlas, trigger);
  catalog.mount(panelContent);
  const row = restoreItem ? panelContent.querySelector<HTMLElement>('[data-id="' + restoreItem + '"]') : undefined;
  if (row) row.focus();
  else if (search) panelContent.querySelector('input')?.focus();
  else panelTitle.focus();
}

function select(id: string, frame = true, trigger?: HTMLElement) {
  const object = byId.get(id);
  if (!object) return;
  selected = object;
  scene?.select(id, frame);
  openPanel('detail', object.name, trigger);
  showDetails({ host: panelContent, object, save: persist, goBack: () => showAtlas({ restoreItem: object.id }) });
  panelTitle.focus({ preventScroll: true });
}

function surprise() {
  if (!published.length) { announce('还没有可随机探索的正式作品。'); return; }
  const choices = published.length > 1 ? published.filter(({ id }) => id !== selected?.id) : published;
  const choice = choices[Math.floor(Math.random() * choices.length)];
  if (choice) select(choice.id);
}

function selectFromSky(id: string | undefined) {
  if (id === anomalyTarget) surprise();
  else if (id) {
    const marker = element('sky-labels').querySelector<HTMLElement>('[data-planet="' + id + '"]');
    select(id, true, marker ?? element('open-atlas'));
  } else if (current === 'detail') hidePanel();
}

for (const id of ['open-search', 'open-atlas', 'open-about', 'open-settings']) {
  element(id).setAttribute('aria-controls', 'panel');
  element(id).setAttribute('aria-expanded', 'false');
}
element('open-search').addEventListener('click', () => showAtlas({ trigger: element('open-search'), search: true }));
element('open-atlas').addEventListener('click', () => {
  if (current === 'atlas') hidePanel();
  else showAtlas({ trigger: element('open-atlas') });
});
element('fallback-atlas').addEventListener('click', () => showAtlas({ trigger: element('fallback-atlas') }));
element('open-about').addEventListener('click', () => {
  if (current === 'about') { hidePanel(); return; }
  openPanel('about', '关于 ' + site.name, element('open-about'));
  showAbout(panelContent);
  panelTitle.focus();
});
element('open-settings').addEventListener('click', () => {
  if (current === 'settings') { hidePanel(); return; }
  openPanel('settings', '设置', element('open-settings'));
  showSettings(panelContent, prefs, preferences);
  panelTitle.focus();
});
close.addEventListener('click', () => hidePanel());
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && current) {
    event.preventDefault();
    hidePanel();
  }
  const editable = event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]');
  if (!editable && (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'))) {
    event.preventDefault();
    showAtlas({ trigger: element('open-search'), search: true });
  }
});

element('view-reset').addEventListener('click', () => {
  if (current === 'detail') hidePanel(false);
  scene?.reset();
});
const pauseButton = element('view-pause');
function refreshPauseButton() {
  syncButton(pauseButton, paused ? '恢复公转' : '暂停公转', paused ? 'play' : 'pause', paused);
}
refreshPauseButton();
pauseButton.addEventListener('click', () => {
  paused = !paused;
  scene?.setPaused(paused);
  refreshPauseButton();
});
const fullscreen = element('view-fullscreen');
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
    else announce('当前浏览器不支持全屏。');
  } catch { announce('当前无法切换全屏。'); }
});
document.addEventListener('fullscreenchange', () => {
  const full = Boolean(document.fullscreenElement);
  syncButton(fullscreen, full ? '退出全屏' : '全屏', full ? 'shrink' : 'fullscreen', full);
});
window.addEventListener('pagehide', persist);
document.documentElement.classList.toggle('reduce-motion', prefs.reduced);

function useFallback() {
  scene = undefined;
  element('space').hidden = true;
  element('sky-labels').hidden = true;
  element('fallback').hidden = false;
  element('view-reset').hidden = true;
  pauseButton.hidden = true;
  document.documentElement.classList.add('fallback-mode');
  if (!current) showAtlas();
}

try {
  const { GalaxyScene } = await import('./galaxy/scene');
  scene = new GalaxyScene({
    host: element('space'), labels: element('sky-labels'), objects, prefs, initial,
    onSelect: selectFromSky, onContextLost: useFallback,
  });
  scene.setPaused(paused);
  if (initial.selected && !current) select(initial.selected, !initial.pose);
} catch {
  useFallback();
  if (initial.selected) select(initial.selected, false);
}
