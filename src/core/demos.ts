import type { DemoPlanet } from './toys';

const dates = { author: 'Orbit IX', createdAt: '2026-12-14' };

export const demos: readonly DemoPlanet[] = [
  { ...dates, id: 'demo-kepler', name: '开普勒', category: 'simulation', description: '岩石行星演示。明暗交界逐渐掠过砂砾和古老撞击盆地。', planet: { type: 'rocky', color: '#c89373', seed: 32 }, orbit: { radius: 9.5, angle: 2.44 } },
  { ...dates, id: 'demo-pelagia', name: '澄蓝', category: 'experiment', description: '海洋行星演示。云带在海洋和零散的陆地上方交织。', planet: { type: 'ocean', color: '#408cb8', seed: 94 }, orbit: { radius: 21.5, angle: 0.39 } },
  { ...dates, id: 'demo-ember', name: '余烬', category: 'experiment', description: '熔岩行星演示。炽热的岩浆沿着冷却外壳上的裂隙流动。', planet: { type: 'lava', color: '#dc714f', seed: 67 }, orbit: { radius: 15.4, angle: 4.12 } },
  { ...dates, id: 'demo-glacia', name: '霜原', category: 'simulation', description: '冰冻行星演示。冰盖中分布着由微小色差勾勒的裂隙。', planet: { type: 'ice', color: '#a8d2dd', seed: 14 }, orbit: { radius: 31.5, angle: 3.04 } },
  { ...dates, id: 'demo-cassini', name: '卡西尼', category: 'simulation', description: '带环巨行星演示。尘埃和碎冰在赤道外形成疏密相间的环。', planet: { type: 'gas', color: '#cda98b', ring: true, seed: 51 }, orbit: { radius: 36, angle: 0.72 } },
  { ...dates, id: 'demo-zephyr', name: '长风', category: 'simulation', description: '气态巨行星演示。不同纬度的云带以深浅各异的色调环绕球体。', planet: { type: 'gas', color: '#a796c2', seed: 72 }, orbit: { radius: 43.5, angle: 2.36 } },
];
