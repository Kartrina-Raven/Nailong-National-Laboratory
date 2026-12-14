import { site } from '../core/site';
import { icon } from './icons';
import type { IconName } from './icons';

function button({ id, glyph, label, text = false, hint = '' }: { id: string; glyph: IconName; label: string; text?: boolean; hint?: string }) {
  return '<button type="button" id="' + id + '" title="' + label + '" aria-label="' + label + '">' + icon(glyph) +
    (text ? '<span>' + label + '</span>' : '') + hint + '</button>';
}

export function mountShell(host: HTMLElement, counts: { planets: number; authors: number; demos: number }) {
  document.title = site.name;
  const logo = '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">' + site.logo + '</svg>';
  const favicon = document.querySelector<HTMLLinkElement>('#site-icon');
  if (favicon) favicon.href = 'data:image/svg+xml,' + encodeURIComponent(logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="#d7b991" '));
  host.innerHTML = `
    <main class="universe" aria-label="交互式星系">
      <div class="sky" aria-hidden="true"><canvas id="nebula" width="640" height="360"></canvas></div>
      <div id="space" class="space"></div>
      <div class="vignette" aria-hidden="true"></div>
      <div id="sky-labels" class="sky-labels" aria-label="可定位的天体"></div>
      <header class="topbar">
        <div class="brand"><span class="brand-mark">${logo}</span><div><h1>${site.name}</h1><p>${site.subtitle}</p></div></div>
        <nav class="navigation" aria-label="星系导航">
          ${button({ id: 'open-search', glyph: 'search', label: '搜索', text: true, hint: '<kbd aria-hidden="true">/</kbd>' })}
          ${button({ id: 'open-atlas', glyph: 'atlas', label: site.atlas, text: true })}
          ${button({ id: 'open-about', glyph: 'about', label: '关于', text: true })}
          ${button({ id: 'open-settings', glyph: 'settings', label: '设置' })}
        </nav>
      </header>
      <div class="map-title"><span class="map-dot" aria-hidden="true"></span><h2>星系总览</h2></div>
      <div id="fallback" class="fallback" hidden>
        <p>当前浏览器无法显示三维星系。</p>
        ${button({ id: 'fallback-atlas', glyph: 'atlas', label: '浏览作品', text: true })}
      </div>
      <footer class="footbar">
        <div class="overview">
          <div class="counts" aria-label="${counts.planets} 颗行星，${counts.authors} 位作者">
            <span><strong>${String(counts.planets).padStart(2, '0')}</strong> 行星</span>
            <span><strong>${String(counts.authors).padStart(2, '0')}</strong> 作者</span>
            ${counts.demos ? '<small>含 ' + counts.demos + ' 颗 Demo</small>' : ''}
          </div>
          <div class="instructions desktop-hints">${icon('mouse')}<span>拖动旋转</span><i></i><span>滚轮缩放</span><i></i><span>右键拖动平移</span></div>
          <div class="instructions touch-hints">${icon('touch')}<span>单指旋转</span><i></i><span>双指缩放 / 平移</span></div>
        </div>
        <div class="view-tools" aria-label="视角操作">
          ${button({ id: 'view-reset', glyph: 'reset', label: '视角复位' })}
          ${button({ id: 'view-pause', glyph: 'pause', label: '暂停公转' })}
          ${button({ id: 'view-fullscreen', glyph: 'fullscreen', label: '全屏' })}
        </div>
      </footer>
      <section id="panel" class="panel" aria-labelledby="panel-title" hidden>
        <header class="panel-header">
          <h2 id="panel-title" tabindex="-1"></h2>
          ${button({ id: 'panel-close', glyph: 'close', label: '关闭面板' })}
        </header>
        <div id="panel-content" class="panel-content"></div>
      </section>
      <div id="notice" class="notice" role="status" aria-live="polite"></div>
    </main>`;
}

export function element(id: string): HTMLElement {
  const target = document.getElementById(id);
  if (!target) throw new Error('Missing UI element: ' + id);
  return target;
}

export function syncButton(button: HTMLElement, name: string, glyph: IconName, active: boolean) {
  button.innerHTML = icon(glyph);
  button.title = name;
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-pressed', String(active));
}
