import { randomPlanet } from '../src/planet.js';
import { World, MAX } from '../src/sim.js';
import { presetGenome } from '../src/genome.js';
const p = randomPlanet(4); const w = new World(p);
const v = w.vents[0]; w.seed(presetGenome('micro', p), v.x, v.y, 14);
for (let s = 0; s < 1500; s++) w.step();
w.scaleIdx = 0;
// conta mortes por quem chamou kill()
const causes = {}; const orig = w.kill.bind(w);
w.kill = (i, d) => { const st = new Error().stack.split('\n')[2].trim().replace(/\(.*\//, '(').slice(0, 60); causes[st] = (causes[st] || 0) + 1; return orig(i, d); };
const n0 = w.count; let births = 0; const sp0 = w.spawn.bind(w); w.spawn = (...a) => { births++; return sp0(...a); };
for (let s = 0; s < 500; s++) w.step();
console.log('organismos', n0, '->', w.count, 'nascimentos', births, 'bio', w.bio);
console.log(causes);
