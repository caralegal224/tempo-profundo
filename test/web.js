import { randomPlanet } from '../src/planet.js';
import { World } from '../src/sim.js';
import { presetGenome, G, sizeMeters, fmtSize } from '../src/genome.js';
const p = randomPlanet(+(process.argv[2]||2)); const w = new World(p);
let u=0.4,v=0.5;
for(let t=0;t<9000;t++){ const x=Math.floor(Math.random()*160), y=25+Math.floor(Math.random()*30); const i=y*160+x; if(!w.land[i]&&w.depth[i]<0.12){u=(x+.5)/160;v=(y+.5)/80;break;} }
w.seed(presetGenome('micro',p), u, v, 12);
for (let s=0;s<4000;s++) w.step();
const liv = w.species.filter(s=>s.pop>=5).sort((a,b)=>b.tl-a.tl);
const bins={}; for (const s of liv) { const b=Math.round(s.tl*2)/2; bins[b]=(bins[b]||0)+1; }
console.log('níveis tróficos', JSON.stringify(bins), 'arestas', w.web.edges.length, 'pop real total', w.realPop.toExponential(2));
for (const s of liv.slice(0,8)) console.log(s.tl.toFixed(2), w.binomial(s), '|', s.common, s.kind, 'dieta', s.mean[G.diet].toFixed(2), fmtSize(sizeMeters(s.mean[G.size])), 'sim', s.pop, 'real', s.popReal.toExponential(1), 'presas', (s.prey||[]).map(id=>w.species[id].common).slice(0,3).join(', '));
