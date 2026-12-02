// Em escalas curtas, as espécies não devem sumir nem surgir em massa.
import { randomPlanet } from '../src/planet.js';
import { World } from '../src/sim.js';
import { presetGenome } from '../src/genome.js';
const p = randomPlanet(4); const w = new World(p);
const v = w.vents[0]; w.seed(presetGenome('micro', p), v.x, v.y, 14);
for (let s = 0; s < 1500; s++) w.step();
for (const [label, idx, n] of [['1 hora', 0, 2000], ['1 dia', 1, 2000], ['1 ano', 3, 2000]]) {
  w.scaleIdx = idx; w.housekeeping();
  const before = w.living, nSp = w.species.length, y0 = w.years;
  for (let s = 0; s < n; s++) w.step();
  w.housekeeping();
  const born = w.species.length - nSp, extinct = w.species.filter((x) => x.extinct != null && x.extinct >= y0).length;
  console.log(`${label.padEnd(7)} ${n} passos (${((w.years - y0) * 365.25).toFixed(0)} dias): vivas ${before} -> ${w.living}, surgiram ${born}, extintas ${extinct}`);
}
