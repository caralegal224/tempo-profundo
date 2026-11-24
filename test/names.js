import { randomPlanet } from '../src/planet.js';
import { World } from '../src/sim.js';
import { presetGenome } from '../src/genome.js';
const p = randomPlanet(+(process.argv[2] || 5)); const w = new World(p);
const v = w.vents[0]; w.seed(presetGenome('micro', p), v.x, v.y, 12);
for (let s = 0; s < 2500; s++) w.step();
const liv = w.species.filter((s) => s.pop >= 4).sort(() => Math.random() - 0.5).slice(0, 22);
for (const s of liv) console.log(w.binomial(s).padEnd(38), '|', s.common);
console.log('gêneros', w.genera.length, 'espécies', w.species.length, 'espécies por gênero', (w.species.length / w.genera.length).toFixed(1));
