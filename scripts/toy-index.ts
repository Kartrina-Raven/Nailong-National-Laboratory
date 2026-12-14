import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { planetTypes } from '../src/core/toys.ts';
import type { PlanetConfig, PublishedToy } from '../src/core/toys.ts';

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const planetKeys = new Set(['type', 'color', 'ring', 'seed']);
const toyKeys = new Set(['id', 'name', 'author', 'description', 'category', 'createdAt', 'planet']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectUnknown(record: Record<string, unknown>, keys: ReadonlySet<string>, prefix = '') {
  for (const key of Object.keys(record)) {
    if (!keys.has(key)) throw new Error(`未知字段 ${prefix}${key}`);
  }
}

function readPlanet(value: unknown): Partial<PlanetConfig> | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new Error('planet 必须是对象');
  rejectUnknown(value, planetKeys, 'planet.');
  const { color, ring, seed } = value;
  const type = planetTypes.find((type) => type === value.type);
  if (value.type !== undefined && type === undefined) throw new Error(`planet.type 必须是 ${planetTypes.join('、')} 之一`);
  if (color !== undefined && (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color))) throw new Error('planet.color 必须采用 #RRGGBB 格式');
  if (ring !== undefined && typeof ring !== 'boolean') throw new Error('planet.ring 必须是布尔值');
  if (seed !== undefined && (typeof seed !== 'number' || !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)) throw new Error('planet.seed 必须是 0 至 4294967295 的整数');
  return { ...(type === undefined ? {} : { type }), ...(color === undefined ? {} : { color }), ...(ring === undefined ? {} : { ring }), ...(seed === undefined ? {} : { seed }) };
}

function regularFile(folder: string, filename: string) {
  const path = join(folder, filename);
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) throw new Error(`缺少普通文件 ${filename}`);
  return path;
}

function parseToy(value: unknown, directory: string): PublishedToy {
  if (!isRecord(value)) throw new Error('meta.json 必须包含一个对象');
  rejectUnknown(value, toyKeys);
  function requiredText(key: string, limit: number): string {
    const field = valueRecord[key];
    if (typeof field !== 'string' || !field.trim() || field.length > limit || field !== field.trim()) {
      throw new Error(`${key} 必须是 1 至 ${limit} 字符且首尾无空白的文本`);
    }
    return field;
  }
  const valueRecord = value;
  const id = requiredText('id', 64);
  if (!slug.test(id) || id.startsWith('demo-')) throw new Error('id 需为小写字母、数字和连字符组成的 slug，demo- 为保留前缀');
  const category = requiredText('category', 32);
  if (!slug.test(category)) throw new Error('category 需为小写字母、数字和连字符组成的 slug');
  const createdAt = requiredText('createdAt', 10);
  const date = new Date(`${createdAt}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(createdAt) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== createdAt) {
    throw new Error('createdAt 必须是真实日期，格式 YYYY-MM-DD');
  }
  const planet = readPlanet(value.planet);
  return {
    id, name: requiredText('name', 64), author: requiredText('author', 48),
    description: requiredText('description', 360), category, createdAt,
    ...(planet ? { planet } : {}), entry: `toys/${directory}/index.html`,
  };
}

export function scanToys(root: string): { toys: PublishedToy[]; errors: string[] } {
  const toys: PublishedToy[] = [];
  const errors: string[] = [];
  const previous = new Map<string, string>();
  if (!lstatSync(root, { throwIfNoEntry: false })) return { toys, errors };
  const entries = readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || (!entry.isDirectory() && !entry.isSymbolicLink())) continue;
    const folder = join(root, entry.name);
    try {
      if (!entry.isDirectory() || !slug.test(entry.name)) throw new Error('目录必须是普通目录，名称需为小写字母、数字和连字符组成的 slug');
      const raw: unknown = JSON.parse(readFileSync(regularFile(folder, 'meta.json'), 'utf8'));
      const toy = parseToy(raw, entry.name);
      const original = previous.get(toy.id);
      if (original) throw new Error(`ID ${toy.id} 与 public/toys/${original}/ 重复`);
      previous.set(toy.id, entry.name);
      regularFile(folder, 'index.html');
      toys.push(toy);
    } catch (error) {
      errors.push(`public/toys/${entry.name}/ — ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { toys, errors };
}
