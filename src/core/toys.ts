export const planetTypes = ['rocky', 'gas', 'ice', 'ocean', 'lava'] as const;
export type PlanetType = typeof planetTypes[number];

export interface PlanetConfig {
  readonly type: PlanetType;
  readonly color: string;
  readonly ring: boolean;
  readonly seed: number;
}

export interface ToyMetadata {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly description: string;
  readonly category: string;
  readonly createdAt: string;
  readonly planet?: Partial<PlanetConfig>;
}

export interface PublishedToy extends ToyMetadata {
  readonly entry: string;
}

export interface DemoPlanet extends ToyMetadata {
  readonly orbit: { readonly radius: number; readonly angle: number };
}

export type GalaxyObject = PublishedToy | DemoPlanet;

export const categoryNames = new Map([
  ['game', '小游戏'], ['simulation', '互动模拟'], ['experiment', '趣味实验'],
  ['test', '趣味测试'], ['tool', '实用工具'], ['other', '其他'],
]);
