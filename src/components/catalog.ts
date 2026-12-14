import { categoryNames } from '../core/toys';
import type { GalaxyObject } from '../core/toys';
import { planetConfig } from '../galaxy/layout';
import { icon } from './icons';

export function categoryLabel(category: string) { return categoryNames.get(category) ?? category; }

function planetSample(object: GalaxyObject) {
  const { color, type, ring } = planetConfig(object);
  const sample = document.createElement('span');
  sample.className = 'planet-sample';
  sample.dataset.type = type;
  sample.style.setProperty('--sample', color);
  if (ring) sample.classList.add('ringed');
  sample.setAttribute('aria-hidden', 'true');
  return sample;
}

export class Catalog {
  private query = '';
  private category = '';
  private author = '';
  private readonly objects: readonly GalaxyObject[];
  private readonly selectObject: (id: string) => void;
  private readonly random: () => void;

  constructor({ objects, selectObject, random }: { objects: readonly GalaxyObject[]; selectObject: (id: string) => void; random: () => void }) {
    this.objects = objects;
    this.selectObject = selectObject;
    this.random = random;
  }

  mount(host: HTMLElement) {
    const filters = document.createElement('div');
    filters.className = 'catalog-filters';
    filters.innerHTML = `
      <label class="search-field">${icon('search')}<input type="search" aria-label="搜索作品、作者或分类" placeholder="搜索作品、作者或分类" autocomplete="off"></label>
      <div class="filter-row"><select aria-label="分类筛选"></select><select aria-label="作者筛选"></select></div>`;
    const search = filters.querySelector('input');
    const [category, author] = filters.querySelectorAll('select');
    if (!search || !category || !author) return;
    const setOptions = (select: HTMLSelectElement, options: Map<string, string>) => {
      for (const [value, label] of options) select.add(new Option(label, value));
    };
    const categories = new Map([['', '全部分类']]);
    const authors = new Map([['', '全部作者']]);
    for (const object of this.objects) {
      categories.set(object.category, categoryLabel(object.category));
      authors.set(object.author, object.author);
    }
    setOptions(category, categories);
    setOptions(author, authors);
    category.value = this.category;
    author.value = this.author;
    search.value = this.query;

    const summary = document.createElement('div');
    summary.className = 'catalog-summary';
    const count = document.createElement('span');
    count.setAttribute('role', 'status');
    const random = document.createElement('button');
    random.type = 'button';
    random.className = 'text-button';
    random.innerHTML = icon('shuffle') + '随机探索';
    random.addEventListener('click', this.random);
    summary.append(count, random);
    const rows = document.createElement('ul');
    rows.className = 'catalog-list';
    host.append(filters, summary, rows);

    const update = () => {
      this.query = search.value;
      this.category = category.value;
      this.author = author.value;
      const query = this.query.trim().normalize('NFKC').toLocaleLowerCase();
      const shown = this.objects.filter((object) =>
        (!this.category || object.category === this.category) && (!this.author || object.author === this.author) &&
        [object.name, object.id, object.author, object.category, categoryLabel(object.category), object.description].some((part) => part.normalize('NFKC').toLocaleLowerCase().includes(query)),
      );
      count.textContent = shown.length + ' 颗行星';
      rows.replaceChildren(...shown.map((object) => this.row(object)));
      if (!shown.length) {
        const empty = document.createElement('li');
        empty.className = 'empty';
        empty.textContent = this.objects.length ? '未找到符合条件的行星。试试其他关键词或筛选。' : '星系正在等待第一件作品。';
        rows.append(empty);
      }
    };
    search.addEventListener('input', update);
    category.addEventListener('change', update);
    author.addEventListener('change', update);
    update();
  }

  private row(object: GalaxyObject) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-row';
    button.dataset.id = object.id;
    const copy = document.createElement('span');
    copy.className = 'catalog-copy';
    const name = document.createElement('strong');
    name.textContent = object.name;
    const meta = document.createElement('small');
    meta.textContent = object.author + ' · ' + categoryLabel(object.category);
    copy.append(name, meta);
    button.append(planetSample(object), copy);
    if (!('entry' in object)) {
      const badge = document.createElement('span');
      badge.className = 'demo-chip';
      badge.textContent = 'Demo';
      button.append(badge);
    }
    button.insertAdjacentHTML('beforeend', icon('next'));
    button.addEventListener('click', () => this.selectObject(object.id));
    row.append(button);
    return row;
  }
}
