import { randomPlanet } from '../src/planet.js';
import { World } from '../src/sim.js';
import { presetGenome, G, sizeMeters, fmtSize } from '../src/genome.js';
const seed = +(process.argv[2] || 4), steps = +(process.argv[3] || 4500);
const p = randomPlanet(seed); const w = new World(p);
const v = w.vents[0]; w.seed(presetGenome('micro', p), v.x, v.y, 14);
let u = 0.4, vv = 0.5; for (let t = 0; t < 9000; t++) { const x = Math.floor(Math.random() * 160), y = 25 + Math.floor(Math.random() * 30); const i = y * 160 + x; if (!w.land[i] && w.depth[i] < 0.12) { u = (x + .5) / 160; vv = (y + .5) / 80; break; } }
w.seed(presetGenome('micro', p), u, vv, 14, { speciesId: 0 });
const t0 = Date.now();
for (let s = 0; s < steps; s++) { w.step(); if ((s + 1) % 750 === 0) {
  const liv = w.species.filter((x) => x.pop >= 5); const k = {}; let big = 0, land = 0, euk = 0, maxS = 0, par = 0, mut = 0;
  for (const x of liv) { k[x.kind] = (k[x.kind] || 0) + 1; if (x.mean[G.size] > 0.45) big++; if (x.mean[G.terra] > 0.55) land++; if (x.mean[G.endo] > 0.5) euk++; if (x.mean[G.paras] > 0.5) par++; if (x.mean[G.symb] > 0.5) mut++; maxS = Math.max(maxS, x.mean[G.size]); }
  console.log(`${(w.years / 1e9).toFixed(1)} Ga vivas=${liv.length} ${JSON.stringify(k)} euc=${euk} >1cm=${big} terra=${land} paras=${par} mutual=${mut} maior=${fmtSize(sizeMeters(maxS))} o2=${(w.o2 * 100).toFixed(1)}%`); } }
console.log('tempo', ((Date.now() - t0) / 1000).toFixed(0), 's');
console.log(w.log.filter((l) => l.kind === 'marco').map((l) => `${(l.years / 1e9).toFixed(2)} Ga ${l.text}`).join('\n'));
const top = w.species.filter((x) => x.pop >= 5).sort((a, b) => b.mean[G.size] - a.mean[G.size]).slice(0, 10);
for (const x of top) console.log(fmtSize(sizeMeters(x.mean[G.size])).padEnd(8), w.binomial(x).padEnd(34), x.common, x.kind);
