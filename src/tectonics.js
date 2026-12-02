// Tectônica de placas: cada placa guarda sua crosta no próprio referencial (a "base") e gira
// como um corpo rígido. O mapa é recomposto a partir da base intacta, então o erro não se acumula.
// Quando as placas já giraram demais, o mapa atual vira a nova base e surgem novas placas
// (como um ciclo de supercontinentes). Também nomeia os continentes.
import { HW, HH, GW, GH, seaLevelFor } from './planet.js';
import { RNG, Noise3, clamp, lonLatToXYZ } from './util.js';

const SYL = ['va', 'lor', 'the', 'sar', 'kan', 'dri', 'mo', 'ne', 'ul', 'ra', 'ze', 'tal', 'or', 'phe', 'in', 'gu', 'ar', 'bel', 'ys', 'cor'];
const END = ['ia', 'a', 'ea', 'or', 'ur', 'ae', 'is', 'an', 'ora', 'ica'];

function rotMat(ax, ang) {
  const [x, y, z] = ax, c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
const STEP_MA = 2;      // recomposição a cada ~2 milhões de anos acumulados
const REBASE_DEG = 40;  // giro máximo antes de reorganizar as placas

export class Tectonics {
  constructor(world) { this.world = world; }

  init(planet) {
    this.rng = new RNG(planet.seed * 13 + 5);
    this.acc = 0; this.job = null; this.version = 0; this.cycles = 0;
    this.continents = []; this.contMap = new Int16Array(GW * GH).fill(-1); this.nameSet = new Set();
    this.hotspots = []; this.boundary = null;
    this.id = new Uint8Array(HW * HH);
    this.rebase(true);
    this.identifyContinents(true);
  }

  get speed() { return this.world.planet.tectonics ?? 1; }

  // o mapa atual vira a base; novas placas com novos movimentos
  rebase(first = false) {
    const w = this.world, rng = this.rng, planet = w.planet;
    const n = Math.round(6 + (planet.volcanism || 0.5) * 6);
    const noise = new Noise3(planet.seed + 77 + this.cycles * 1013);
    this.plates = [];
    for (let k = 0; k < n; k++) {
      const u = rng.next(), v = Math.acos(2 * rng.next() - 1) / Math.PI;
      const ax = lonLatToXYZ(rng.next(), Math.acos(2 * rng.next() - 1) / Math.PI);
      this.plates.push({ c: lonLatToXYZ(u, v), axis: ax, rate: rng.range(0.12, 0.5) * (rng.chance(0.5) ? 1 : -1), angle: 0 });
    }
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      const [X, Y, Z] = lonLatToXYZ((x + 0.5) / HW, (y + 0.5) / HH);
      const wx = X + noise.fbm(X * 2, Y * 2, Z * 2, 3) * 0.35, wy = Y + noise.fbm(X * 2 + 5, Y * 2, Z * 2, 3) * 0.35, wz = Z + noise.fbm(X * 2, Y * 2 + 9, Z * 2, 3) * 0.35;
      let best = 0, bd = -9;
      for (let k = 0; k < n; k++) { const p = this.plates[k].c, d = wx * p[0] + wy * p[1] + wz * p[2]; if (d > bd) { bd = d; best = k; } }
      this.id[y * HW + x] = best;
    }
    this.base = { elev: Float32Array.from(w.elevHi), id: Uint8Array.from(this.id), sea: w.sea };
    this.boundary = null;
    if (!first) { this.cycles++; this.job = null; }
  }

  // relevo editado à mão: a base passa a ser o mapa atual, mantendo as placas e seus movimentos
  bake() {
    const w = this.world;
    this.job = null;
    for (const p of this.plates) p.angle = 0;
    this.base = { elev: Float32Array.from(w.elevHi), id: Uint8Array.from(this.id), sea: w.sea };
  }

  advance(dy) {
    if (!this.plates || this.speed <= 0 || (this.hold && performance.now() - this.hold < 600)) return;
    this.acc += dy / 1e6;
    if (!this.job && this.acc >= STEP_MA) { this.startJob(Math.min(this.acc, 25)); this.acc = 0; }
  }

  startJob(ma) {
    const w = this.world;
    const inc = this.plates.map((p) => p.rate * ma * this.speed * Math.PI / 180);
    this.plates.forEach((p, k) => { p.angle += inc[k]; });
    this.job = {
      ma, row: 0,
      inv: this.plates.map((p) => rotMat(p.axis, -p.angle)),
      fwd: this.plates.map((p, k) => rotMat(p.axis, inc[k])),
      elev: new Float32Array(HW * HH), id: new Uint8Array(HW * HH), div: [], conv: [],
      near: this.nearBoundary(Math.max(...inc.map(Math.abs)) * 180 / Math.PI),
    };
  }

  // pixels perto de uma borda podem mudar de placa; os demais só testam a placa atual
  nearBoundary(maxDeg) {
    const R = Math.ceil(maxDeg * HW / 360) + 2;
    const ID = this.id, near = new Uint8Array(HW * HH);
    let front = [];
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      const i = y * HW + x, r = y * HW + (x + 1) % HW, d = Math.min(HH - 1, y + 1) * HW + x;
      if (ID[i] !== ID[r] || ID[i] !== ID[d]) { near[i] = 1; front.push(i); }
    }
    for (let k = 0; k < R && front.length; k++) {
      const nf = [];
      for (const i of front) {
        const x = i % HW, y = (i / HW) | 0;
        const a = y * HW + (x + 1) % HW, b = y * HW + (x + HW - 1) % HW;
        if (!near[a]) { near[a] = 1; nf.push(a); }
        if (!near[b]) { near[b] = 1; nf.push(b); }
        if (y > 0 && !near[i - HW]) { near[i - HW] = 1; nf.push(i - HW); }
        if (y < HH - 1 && !near[i + HW]) { near[i + HW] = 1; nf.push(i + HW); }
      }
      front = nf;
    }
    const pole = Math.ceil(HH * 0.07);
    near.fill(1, 0, pole * HW); near.fill(1, (HH - pole) * HW);
    return near;
  }

  work(budgetMs) {
    const J = this.job; if (!J) return false;
    const B = this.base, BE = B.elev, BI = B.id, P = this.plates.length, sea = this.world.sea, ID = this.id;
    const t0 = performance.now();
    while (J.row < HH) {
      const y = J.row++;
      const lat = (0.5 - (y + 0.5) / HH) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let x = 0; x < HW; x++) {
        const lon = (x + 0.5) / HW * Math.PI * 2;
        const X = cl * Math.cos(lon), Y = sl, Z = cl * Math.sin(lon);
        const i = y * HW + x, only = J.near[i] ? -1 : ID[i];
        let n = 0, best = -9, bestP = -1, second = -9;
        for (let p = only < 0 ? 0 : only; p < (only < 0 ? P : only + 1); p++) {
          const m = J.inv[p];
          const sx = m[0] * X + m[1] * Y + m[2] * Z, sy = m[3] * X + m[4] * Y + m[5] * Z, sz = m[6] * X + m[7] * Y + m[8] * Z;
          const fv = Math.acos(clamp(sy, -1, 1)) / Math.PI * HH - 0.5;
          let fu = Math.atan2(sz, sx) / (Math.PI * 2); if (fu < 0) fu += 1; fu = fu * HW - 0.5;
          const yi = clamp(Math.round(fv), 0, HH - 1), xi = ((Math.round(fu) % HW) + HW) % HW;
          if (BI[yi * HW + xi] !== p) continue;
          // elevação por interpolação bilinear a partir da base intacta
          const x0 = Math.floor(fu), y0 = clamp(Math.floor(fv), 0, HH - 2), tx = fu - x0, ty = clamp(fv - y0, 0, 1);
          const xa = ((x0 % HW) + HW) % HW, xb = (xa + 1) % HW;
          const e = (BE[y0 * HW + xa] * (1 - tx) + BE[y0 * HW + xb] * tx) * (1 - ty) + (BE[(y0 + 1) * HW + xa] * (1 - tx) + BE[(y0 + 1) * HW + xb] * tx) * ty;
          n++;
          if (e > best) { second = best; best = e; bestP = p; } else if (e > second) second = e;
        }
        if (n === 0) { // as placas se afastaram: nova crosta oceânica (dorsal)
          J.elev[i] = sea - 0.14 - ((x * 7 + y * 13) % 5) * 0.004; J.id[i] = 255;
          if ((x + y * 7) % 23 === 0) J.div.push(i);
        } else {
          let e = best;
          if (n > 1) { // colisão: a crosta mais alta cavalga e forma montanhas
            if (second > sea - 0.03) e = Math.min(1, e + 0.12 + Math.max(0, second - sea) * 0.4);
            else e = Math.min(1, e + 0.03);
            if ((x + y * 5) % 31 === 0) J.conv.push(i);
          }
          J.elev[i] = e; J.id[i] = bestP;
        }
      }
      if (performance.now() - t0 > budgetMs) return false;
    }
    this.finish();
    return true;
  }

  // fendas recebem a placa vizinha (as duas bordas crescem); salpicos isolados são absorvidos
  cleanIds(id) {
    let front = [];
    for (let i = 0; i < id.length; i++) if (id[i] === 255) front.push(i);
    let guard = 0;
    while (front.length && guard++ < 400) {
      const rest = [], set = [];
      for (const i of front) {
        const x = i % HW, y = (i / HW) | 0;
        const nb = [y * HW + (x + 1) % HW, y * HW + (x + HW - 1) % HW, y > 0 ? i - HW : -1, y < HH - 1 ? i + HW : -1];
        let got = 255;
        for (const j of nb) if (j >= 0 && id[j] !== 255) { got = id[j]; break; }
        if (got !== 255) set.push(i, got); else rest.push(i);
      }
      for (let k = 0; k < set.length; k += 2) id[set[k]] = set[k + 1];
      front = rest;
    }
    for (const i of front) id[i] = 0;
  }

  finish() {
    const J = this.job, w = this.world;
    this.cleanIds(J.id);
    w.elevHi.set(J.elev); this.id.set(J.id);
    w.sea = seaLevelFor(w.elevHi, w.planet.water);
    // seres vivos viajam com a sua placa
    for (let i = 0; i < w.alive.length; i++) {
      if (!w.alive[i]) continue;
      const u = w.ax[i] / GW, v = w.ay[i] / GH;
      const k = Math.min(HH - 1, (v * HH) | 0) * HW + Math.min(HW - 1, (u * HW) | 0);
      const m = J.fwd[this.id[k]] || J.fwd[0];
      const [X, Y, Z] = lonLatToXYZ(u, v);
      const sx = m[0] * X + m[1] * Y + m[2] * Z, sy = m[3] * X + m[4] * Y + m[5] * Z, sz = m[6] * X + m[7] * Y + m[8] * Z;
      let nu = Math.atan2(sz, sx) / (Math.PI * 2); if (nu < 0) nu += 1;
      w.ax[i] = ((nu * GW) % GW + GW) % GW; w.ay[i] = clamp(Math.acos(clamp(sy, -1, 1)) / Math.PI * GH, 0.3, GH - 0.3);
    }
    // fontes termais: pontos quentes fixos no manto + fontes nas bordas de placa
    const rng = this.rng;
    if (!this.hotspots.length) { this.hotspots = w.vents.filter((_, k) => k % 2 === 0).map((v) => ({ ...v })); this.nBoundaryVents = Math.max(4, w.vents.length - this.hotspots.length - 2); }
    const nb = this.nBoundaryVents || 6, pool = J.div.length ? J.div : J.conv, bv = [];
    for (let k = 0; k < nb && pool.length; k++) { const i = pool[Math.floor(rng.next() * pool.length)]; bv.push({ x: (i % HW + 0.5) / HW, y: (Math.floor(i / HW) + 0.5) / HH, power: rng.range(0.6, 1.1) }); }
    if (J.conv.length) for (let k = 0; k < 2; k++) { const i = J.conv[Math.floor(rng.next() * J.conv.length)]; bv.push({ x: (i % HW + 0.5) / HW, y: (Math.floor(i / HW) + 0.5) / HH, power: 0.9 }); }
    w.vents = [...this.hotspots, ...bv];
    this.job = null; this.version++; this.boundary = null;
    // giraram demais: o mapa atual vira a nova base e nasce um novo arranjo de placas
    if (Math.max(...this.plates.map((p) => Math.abs(p.angle))) * 180 / Math.PI > REBASE_DEG) this.rebase();
    w.elevVersion++; w.driftVersion = (w.driftVersion || 0) + 1;
    w.rebuildGrid(); w.updateClimate();
    this.identifyContinents(false);
  }

  // ---------- Continentes ----------
  makeName(prefix = '') {
    const rng = this.rng;
    for (let t = 0; t < 30; t++) {
      let s = prefix + rng.pick(SYL) + (rng.chance(0.6) ? rng.pick(SYL) : '') + rng.pick(END);
      s = s[0].toUpperCase() + s.slice(1).toLowerCase();
      if (!this.nameSet.has(s)) { this.nameSet.add(s); return s; }
    }
    return 'Terra ' + (this.nameSet.size + 1);
  }

  identifyContinents(first) {
    const w = this.world, N = GW * GH, label = new Int16Array(N).fill(-1), comps = [];
    for (let i = 0; i < N; i++) {
      if (!w.land[i] || label[i] >= 0) continue;
      const id = comps.length, q = [i]; label[i] = id; let n = 0, sx = 0, sy = 0, cx = 0, cy = 0;
      for (let h = 0; h < q.length; h++) {
        const c = q[h], x = c % GW, y = (c / GW) | 0; n++;
        const a = x / GW * 6.283; sx += Math.cos(a); sy += Math.sin(a); cy += y;
        const nb = [y * GW + (x + 1) % GW, y * GW + (x + GW - 1) % GW, y > 0 ? c - GW : -1, y < GH - 1 ? c + GW : -1];
        for (const j of nb) if (j >= 0 && w.land[j] && label[j] < 0) { label[j] = id; q.push(j); }
      }
      cx = ((Math.atan2(sy, sx) / 6.283) + 1) % 1;
      comps.push({ id, n, u: cx, v: cy / n / GH, cells: q });
    }
    const totalLand = comps.reduce((a, c) => a + c.n, 0) || 1;
    const big = comps.filter((c) => c.n >= 35).sort((a, b) => b.n - a.n);
    const prev = this.continents, prevMap = this.contMap;
    const used = new Set();
    const next = [];
    for (const c of big) {
      // herda o nome do continente anterior com maior sobreposição
      const votes = new Map();
      for (const cell of c.cells) { const p = prevMap[cell]; if (p >= 0) votes.set(p, (votes.get(p) || 0) + 1); }
      let heir = null, hv = 0;
      for (const [p, v] of votes) if (v > hv && !used.has(p)) { hv = v; heir = p; }
      const share = c.n / totalLand;
      let name;
      const merged = [...votes.keys()].filter((p) => votes.get(p) > 8).length;
      const cool = w.years - (this.lastSuper ?? -1e12) > 3e8; // no máximo um supercontinente anunciado a cada 300 Ma
      if (!first && share > 0.72 && merged >= 2 && !prev.find((p) => p.super) && cool) {
        this.lastSuper = w.years;
        name = this.makeName('Pan');
        w.addLog('marco', `Os continentes se fundem: nasce o supercontinente ${name}.`);
        w.emit('milestone', 'supercontinent');
        next.push({ name, n: c.n, u: c.u, v: c.v, super: true, idx: c.id });
        if (heir != null) used.add(heir);
        continue;
      }
      if (heir != null && hv > c.n * 0.25) { used.add(heir); name = prev[heir].name; }
      else {
        name = this.makeName();
        if (!first && heir != null && prev[heir] && c.n >= 120 && prev[heir].n >= 300) w.addLog('marco', `${prev[heir].name} se parte; surge o continente ${name}.`);
      }
      next.push({ name, n: c.n, u: c.u, v: c.v, super: share > 0.72, idx: c.id });
    }
    const map = new Int16Array(N).fill(-1);
    next.forEach((c, k) => { for (const cell of comps[c.idx].cells) map[cell] = k; delete c.idx; });
    this.continents = next; this.contMap = map;
  }

  continentAt(gx, gy) { const k = this.contMap[Math.min(GH - 1, gy | 0) * GW + Math.min(GW - 1, gx | 0)]; return k >= 0 ? this.continents[k] : null; }

  // máscara de bordas de placa para desenhar no mapa
  boundaryCanvas() {
    if (this.boundary) return this.boundary;
    const c = document.createElement('canvas'); c.width = HW; c.height = HH;
    const ctx = c.getContext('2d'), img = ctx.createImageData(HW, HH), ID = this.id;
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      const i = y * HW + x, r = y * HW + (x + 1) % HW, d = Math.min(HH - 1, y + 1) * HW + x;
      if (ID[i] !== ID[r] || ID[i] !== ID[d]) { const k = i * 4; img.data[k] = 240; img.data[k + 1] = 140; img.data[k + 2] = 80; img.data[k + 3] = 200; }
    }
    ctx.putImageData(img, 0, 0);
    return (this.boundary = c);
  }

  snapshot() {
    return { nbv: this.nBoundaryVents, id: Uint8Array.from(this.id), base: this.base, cycles: this.cycles, acc: this.acc,
      plates: this.plates.map((p) => ({ ...p })), continents: this.continents.map((c) => ({ ...c })), contMap: Int16Array.from(this.contMap), hotspots: this.hotspots.map((h) => ({ ...h })) };
  }
  restore(s) {
    this.id.set(s.id); this.base = s.base; this.cycles = s.cycles || 0; this.acc = s.acc || 0;
    this.plates = s.plates.map((p) => ({ ...p })); this.continents = s.continents.map((c) => ({ ...c })); this.contMap.set(s.contMap);
    this.hotspots = s.hotspots.map((h) => ({ ...h })); this.nBoundaryVents = s.nbv; this.job = null; this.boundary = null; this.version++;
  }
}
