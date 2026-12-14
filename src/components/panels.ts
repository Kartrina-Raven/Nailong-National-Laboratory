import { site } from '../core/site';
import type { Preferences } from '../core/preferences';
import type { GalaxyObject } from '../core/toys';
import { categoryLabel } from './catalog';
import { icon } from './icons';

export function showDetails({ host, object, goBack, save }: {
  host: HTMLElement; object: GalaxyObject; goBack: () => void; save: () => void;
}) {
  host.innerHTML = `
    <button type="button" class="text-button detail-back">${icon('back')}返回图鉴</button>
    <p class="detail-description"></p>
    <dl class="detail-meta">
      <div><dt>作者</dt><dd></dd></div><div><dt>分类</dt><dd></dd></div><div><dt>创建日期</dt><dd></dd></div>
    </dl>`;
  host.querySelector('.detail-back')?.addEventListener('click', goBack);
  const description = host.querySelector('.detail-description');
  if (description) description.textContent = object.description;
  [object.author, categoryLabel(object.category), object.createdAt].forEach((value, i) => {
    const element = host.querySelectorAll('dd')[i];
    if (element) element.textContent = value;
  });
  if ('entry' in object) {
    const link = document.createElement('a');
    link.className = 'primary-button';
    link.href = new URL(object.entry, new URL(import.meta.env.BASE_URL, location.href)).href;
    link.innerHTML = '进入作品' + icon('arrow');
    link.addEventListener('click', save);
    host.append(link);
  } else {
    const note = document.createElement('p');
    note.className = 'demo-note';
    note.textContent = 'Demo · 行星外观演示，暂无可进入的作品。';
    host.append(note);
  }
}

export function showAbout(host: HTMLElement) {
  host.innerHTML = '<p class="about-copy"></p><p class="about-copy">拖动、缩放星图，点选一颗行星查看作品。星系外围的引力奇点会随机带你前往一个正式作品。</p>';
  const intro = host.querySelector('.about-copy');
  if (intro) intro.textContent = site.about;
}

export function showSettings(host: HTMLElement, prefs: Preferences, update: (prefs: Preferences) => void) {
  host.innerHTML = `
    <label class="setting"><span><strong>渲染质量</strong><small>自动模式会根据设备调整星尘和分辨率。</small></span>
      <select aria-label="渲染质量"><option value="auto">自动</option><option value="low">低</option><option value="high">高</option></select>
    </label>
    <label class="setting"><span><strong>减少动态效果</strong><small>停止天体运动，相机直接切换视角。</small></span><input type="checkbox" name="reduced"></label>
    <label class="setting"><span><strong>显示行星名称</strong><small>隐藏时，悬停仍可查看名称。</small></span><input type="checkbox" name="labels"></label>`;
  const quality = host.querySelector('select');
  const reduced = host.querySelector<HTMLInputElement>('input[name="reduced"]');
  const labels = host.querySelector<HTMLInputElement>('input[name="labels"]');
  if (!quality || !reduced || !labels) return;
  quality.value = prefs.quality;
  reduced.checked = prefs.reduced;
  labels.checked = prefs.labels;
  const onChange = () => {
    const value = quality.value;
    update({ quality: value === 'low' || value === 'high' ? value : 'auto', reduced: reduced.checked, labels: labels.checked });
  };
  for (const control of [quality, reduced, labels]) control.addEventListener('change', onChange);
}
