// Visão de superfície: desce a um ponto do planeta e mostra as criaturas em escala real.
// Inclui o modo microscópio (campo escuro) para organismos microscópicos.
import { GW, GH, HW, HH, STARS } from './planet.js';
import { MAX, NP, P_ } from './sim.js';
import { G, NG, sizeMeters, fmtSize, kindOf } from './genome.js';
import { buildCreature } from './creature.js';
import { planetPalette } from './surface.js';
import { Noise3, RNG, clamp, lerp } from './util.js';
const THREE = window.THREE;

export const GROUND_SCALES = [
  { key: 'micro', label: 'Microscópio', width: 0.0008 },
  { key: 'lupa', label: 'Lupa', width: 0.04 },
  { key: 'solo', label: 'Solo', width: 3 },
  { key: 'paisagem', label: 'Paisagem', width: 120 },
];
const S = 40; // tamanho do terreno em unidades de cena
// escala em que um organismo de m metros ocupa uma fração confortável da vista
export const scaleFor = (m) => (m < 3e-4 ? 0 : m < 0.025 ? 1 : m < 1.5 ? 2 : 3);

function fmtLen(m) {
  if (m < 1e-3) return `${Math.round(m * 1e6)} µm`;
  if (m < 1e-2) return `${(m * 1e3).toFixed(m < 2e-3 ? 1 : 0)} mm`;
  if (m < 1) return `${Math.round(m * 100)} cm`;
  return `${m >= 10 ? Math.round(m) : m.toFixed(1)} m`;
}

export class GroundView {
  constructor(canvas, world, painter) {
    this.canvas = canvas; this.world = world; this.painter = painter;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true });
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(55, 1, 0.01, 400);
    this.yaw = 0.4; this.pitch = 0.32; this.dist = 18; this.targetDist = 18; this.vyaw = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 2); this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -S * 0.8, right: S * 0.8, top: S * 0.8, bottom: -S * 0.8, near: 1, far: 220 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.02;
    this.walk = false; this.player = { x: 0, z: 0, yaw: 0, pitch: -0.05, h: 0 }; this.keys = new Set(); this.walkTarget = null; this.center = { x: 0, z: 0 };
    this.detailTex = this.makeDetail();
    this.hemi = new THREE.HemisphereLight(0x9fb4c8, 0x3a3026, 0.6); this.scene.add(this.hemi);
    this.amb = new THREE.AmbientLight(0x404040, 0.3); this.scene.add(this.amb);
    this.env = new THREE.Group(); this.scene.add(this.env);
    this.life = new THREE.Group(); this.scene.add(this.life);
    this.indiv = []; this.templates = new Map(); this.t = 0; this.refreshT = 0;
    this.raycaster = new THREE.Raycaster();
    this.scaleIdx = 2;
  }

  resize(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  // textura de detalhe do chão (grãos, rachaduras), repetida
  makeDetail() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d'), img = ctx.createImageData(256, 256), n = new Noise3(42);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const a = x / 256 * Math.PI * 2, b = y / 256 * Math.PI * 2; // ruído periódico (sem emenda)
      const X = Math.cos(a), Y = Math.sin(a), Z = Math.cos(b), W = Math.sin(b);
      let v = n.fbm(X * 1.5 + Z * 0.7, Y * 1.5, W * 1.5 + Z, 5) * 0.5 + 0.5;
      v += (n.n(X * 9, Y * 9 + W * 3, Z * 9) > 0.55 ? -0.25 : 0);
      const k = (y * 256 + x) * 4, g = Math.max(0, Math.min(255, 150 + (v - 0.5) * 150));
      img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }

  get scale() { return GROUND_SCALES[this.scaleIdx]; }
  get k() { return S / this.scale.width; } // unidades de cena por metro

  // escolhe a escala que mostra a espécie mais comum por perto
  autoScale(u, v) {
    const near = this.nearbyAgents(u, v);
    const bySize = new Map();
    for (const i of near) { const sp = this.world.asp[i]; bySize.set(sp, (bySize.get(sp) || 0) + 1); }
    let best = null, bc = 0;
    for (const [sp, n] of bySize) { const s = this.world.species[sp]; const w = n * (1 + s.mean[G.size] * 4); if (w > bc) { bc = w; best = s; } }
    if (!best) return 2;
    return scaleFor(sizeMeters(best.mean[G.size]));
  }

  nearbyAgents(u, v, R = 1.6) {
    const w = this.world, gx = u * GW, gy = v * GH, out = [];
    for (let i = 0; i < MAX; i++) {
      if (!w.alive[i]) continue;
      let dx = Math.abs(w.ax[i] - gx); if (dx > GW / 2) dx = GW - dx;
      const dy = w.ay[i] - gy;
      if (dx * dx + dy * dy < R * R) out.push(i);
    }
    return out;
  }

  enter(u, v, scaleIdx, focusSid = -1) {
    this.u = u; this.v = v; this.focusSid = focusSid;
    const w = this.world;
    this.cell = Math.min(GH - 1, (v * GH) | 0) * GW + Math.min(GW - 1, (u * GW) | 0);
    this.water = !w.land[this.cell];
    this.scaleIdx = scaleIdx ?? this.autoScale(u, v);
    this.build();
  }

  setScale(i) { this.scaleIdx = i; this.build(); }

  clearGroup(g) { for (const c of [...g.children]) { g.remove(c); c.traverse?.((n) => { if (n.geometry && !n.userData.shared) n.geometry.dispose?.(); }); } }

  // ---------- Ambiente ----------
  build() {
    const w = this.world, p = w.planet, c = this.cell, sc = this.scale;
    this.clearGroup(this.env); this.clearGroup(this.life); this.indiv = []; this.templates.clear();
    this.skyMat = null; this.waterMat = null; this.dust = null; this.specks = null; this.abyss = false;
    this.terrain = null; this.groundMesh = null; this.cloudMat = null; this.cloudMesh = null; this.grass = null;
    const micro = sc.key === 'micro';
    this.micro = micro;
    const pal = planetPalette(p);
    const rng = new RNG((this.u * 1e6 | 0) ^ (this.v * 1e6 | 0) ^ sc.width * 1000);
    const noise = new Noise3(p.seed + (this.u * 997 | 0));
    // cor do chão: pixel da superfície pintada (inclui vegetação e gelo)
    const sctx = this.painter.surface.getContext('2d');
    const px = sctx.getImageData(Math.floor(this.u * this.painter.surface.width), Math.floor(this.v * this.painter.surface.height), 1, 1).data;
    let groundCol = new THREE.Color(px[0] / 255, px[1] / 255, px[2] / 255);
    const rock = new THREE.Color(...pal.midRock);
    if (this.water) groundCol = new THREE.Color(...pal.lowRock).lerp(new THREE.Color(0.55, 0.5, 0.42), 0.4);
    if (sc.key !== 'paisagem') groundCol.lerp(rock, 0.45);
    this.depthM = this.water ? 2 + w.depth[c] * 3500 : 0;
    const light = clamp(w.light[c] / 0.9, 0.04, 1.2);
    this.lightLvl = light;
    if (micro) {
      this.scene.background = new THREE.Color(0x05070a);
      this.scene.fog = null;
      this.sun.intensity = 2.4; this.sun.color.setRGB(1, 0.95, 0.88); this.sun.position.set(-30, 10, 20);
      this.hemi.intensity = 0.25; this.amb.intensity = 0.5;
      // partículas de fundo (detritos em suspensão)
      const n = 600, pos = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { pos[k * 3] = rng.range(-S / 2, S / 2); pos[k * 3 + 1] = rng.range(0, 14); pos[k * 3 + 2] = rng.range(-S / 2, S / 2); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8a8070, size: 0.07, transparent: true, opacity: 0.6 }));
      this.env.add(this.dust);
      this.surfaceY = null;
      this.groundH = () => 0;
    } else {
      this.tg = { amp: { lupa: 1.6, solo: 1.2, paisagem: 4.5 }[sc.key], freq: { lupa: 0.12, solo: 0.08, paisagem: 0.05 }[sc.key], noise, groundCol, rock, ice: w.ice[c], key: sc.key, seed: p.seed };
      const { amp, freq } = this.tg;
      this.groundH = (x, z) => noise.fbm(x * freq, 0.3, z * freq, 5) * amp + Math.abs(noise.n(x * freq * 4, 7, z * freq * 4)) * amp * 0.25;
      this.terrain = new THREE.Group(); this.env.add(this.terrain);
      this.buildTerrain(0, 0);
      if (this.water) this.buildWater(pal, light, rng);
      else this.buildSky(pal);
    }
    this.player = { x: 0, z: 0, yaw: this.yaw + Math.PI, pitch: -0.08, h: micro ? 5 : 0 }; this.walkTarget = null;
    this.populate(true);
    this.dist = this.targetDist = micro ? 16 : 20;
    this.pitch = micro ? 0.15 : 0.32;
  }

  // terreno, rochas e vegetação rasteira em torno de (cx, cz); refeito quando a sonda se afasta
  buildTerrain(cx, cz) {
    const T = this.tg, H = this.groundH, g = this.terrain;
    this.clearGroup(g); this.center = { x: cx, z: cz };
    const size = S * 2.5, geo = new THREE.PlaneGeometry(size, size, 160, 160); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), uv = geo.attributes.uv;
    const snow = new THREE.Color(0.86, 0.9, 0.95), cc = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = H(x, z);
      pos.setY(i, y);
      uv.setXY(i, x / 6, z / 6); // coordenadas do mundo: a textura não "escorrega" ao recentrar
      const t = T.noise.n(x * 0.9, 3, z * 0.9) * 0.5 + 0.5, slope = Math.abs(H(x + 0.5, z) - y) + Math.abs(H(x, z + 0.5) - y);
      cc.copy(T.groundCol).multiplyScalar(0.75 + t * 0.4).lerp(T.rock, Math.min(1, slope * 0.8));
      if (this.carpet) { const patch = clamp(0.5 + T.noise.n(x * 0.12, 11, z * 0.12) * 1.5); cc.lerp(new THREE.Color(...this.carpet.color).multiplyScalar(0.55 + t * 0.35), this.carpet.density * 0.75 * patch * (1 - Math.min(1, slope * 1.5))); }
      if (T.ice > 0.3) cc.lerp(snow, clamp((T.ice - 0.3) * 1.5) * (0.6 + t * 0.4) * (1 - Math.min(1, slope)));
      col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, map: this.detailTex, bumpMap: this.detailTex, bumpScale: 0.035 }));
    ground.receiveShadow = true; ground.userData.ground = true; g.add(ground); this.groundMesh = ground;
    // rochas determinísticas por célula de 5 unidades (voltam iguais quando você retorna)
    const cell = 5, R = Math.ceil(size / 2 / cell), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), list = [];
    const gx0 = Math.round(cx / cell), gz0 = Math.round(cz / cell);
    for (let gz = gz0 - R; gz <= gz0 + R; gz++) for (let gx = gx0 - R; gx <= gx0 + R; gx++) {
      const rr = new RNG(((gx * 73856093) ^ (gz * 19349663) ^ T.seed) >>> 0);
      const n = rr.next() < 0.45 ? 1 : rr.next() < 0.12 ? 2 : 0;
      for (let k = 0; k < n; k++) list.push([gx * cell + rr.next() * cell, gz * cell + rr.next() * cell, Math.pow(rr.next(), 3) * (T.key === 'lupa' ? 1.4 : 1.1) + 0.08, rr.next() * 3, rr.next() * 3, rr.next() * 3, rr.range(0.5, 1)]);
    }
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: T.rock.clone().multiplyScalar(0.8), roughness: 1, flatShading: true, map: this.detailTex }), Math.max(1, list.length));
    list.forEach(([x, z, sz, a1, a2, a3, sy], k) => { q.setFromEuler(e.set(a1, a2, a3)); m4.compose(new THREE.Vector3(x, H(x, z) + sz * 0.2, z), q, new THREE.Vector3(sz, sz * sy, sz)); rocks.setMatrixAt(k, m4); });
    rocks.castShadow = rocks.receiveShadow = true; g.add(rocks);
    // tapete de vegetação: produtores pequenos demais para esta escala viram relva/musgo/ervas marinhas
    const bh = this.carpet ? clamp(this.carpet.height * 4, 0, 1.2) : 0;
    if (this.carpet && this.carpet.density > 0 && bh > 0.06) {
      const n = Math.min(5000, Math.round(this.carpet.density * 5000));
      // tufo: cinco folhas finas e curvas
      const blade = new THREE.BufferGeometry(), vs = [];
      for (let b = 0; b < 5; b++) {
        const a = b / 5 * 6.283 + 0.3, lx = Math.cos(a), lz = Math.sin(a), px2 = -lz * 0.035, pz2 = lx * 0.035;
        const tip = [lx * 0.35, 1, lz * 0.35], mid = [lx * 0.12, 0.55, lz * 0.12];
        vs.push(px2, 0, pz2, -px2, 0, -pz2, mid[0], mid[1], mid[2], -px2 + mid[0] * 0.4, 0.1, -pz2 + mid[2] * 0.4, mid[0], mid[1], mid[2], ...tip);
      }
      blade.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); blade.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...this.carpet.color), roughness: 0.8, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(blade, mat, n), rr = new RNG(((Math.round(cx) * 31) ^ (Math.round(cz) * 17) ^ T.seed) >>> 0), c2 = new THREE.Color();
      for (let k = 0; k < n; k++) {
        const x = cx + (rr.next() - 0.5) * size * 0.85, z = cz + (rr.next() - 0.5) * size * 0.85;
        if (T.noise.n(x * 0.15, 11, z * 0.15) < -0.25) { m4.makeScale(0, 0, 0); im.setMatrixAt(k, m4); continue; } // clareiras
        const hgt = bh * (this.water ? 2 : 1) * (0.5 + rr.next());
        q.setFromEuler(e.set((rr.next() - 0.5) * 0.5, rr.next() * 6.28, (rr.next() - 0.5) * 0.5));
        m4.compose(new THREE.Vector3(x, H(x, z), z), q, new THREE.Vector3(hgt * 0.8, hgt, hgt * 0.8)); im.setMatrixAt(k, m4);
        c2.setRGB(...this.carpet.color).multiplyScalar(0.7 + rr.next() * 0.5); im.setColorAt(k, c2);
      }
      im.receiveShadow = true; g.add(im); this.grass = im;
    }
  }

  buildSky(pal) {
    const p = this.world.planet, sc = STARS[p.star].color;
    const atm = clamp(p.atmosphere / 2, 0.1, 1.5);
    const zen = { G: [0.2, 0.42, 0.78], K: [0.3, 0.45, 0.72], M: [0.42, 0.32, 0.4], F: [0.16, 0.36, 0.85] }[p.star];
    const hor = [lerp(0.75, sc[0], 0.3), lerp(0.78, sc[1], 0.3), lerp(0.82, sc[2], 0.3)];
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uZen: { value: new THREE.Color(...zen) }, uHor: { value: new THREE.Color(...hor) }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uStar: { value: new THREE.Color(...sc) }, uDay: { value: 1 }, uAtm: { value: atm } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uStar; uniform float uDay; uniform float uAtm; varying vec3 vD;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ float y = max(vD.y, 0.0); vec3 col = mix(uHor, uZen, pow(y, 0.55/uAtm));
          float sd = max(dot(vD, uSun), 0.0);
          col += uStar * (pow(sd, 900.0)*6.0 + pow(sd, 12.0)*0.35*uAtm);
          col *= uDay;
          vec3 night = vec3(0.01,0.015,0.03) + step(0.9965, h(floor(vD*300.0)))*0.8*(1.0-uDay);
          col = max(col, night*(1.0-uDay)+col*0.0);
          if (vD.y < 0.0) col = mix(col, uHor*uDay*0.6, clamp(-vD.y*4.0,0.0,1.0));
          gl_FragColor = vec4(col,1.); }`,
    });
    this.env.add(new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), this.skyMat));
    const ct = new THREE.CanvasTexture(this.painter.cloudsGray); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(2, 2);
    this.cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: ct, transparent: true, opacity: clamp(p.atmosphere / 2.4, 0.15, 0.75), depthWrite: false, fog: false });
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), this.cloudMat); cl.rotation.x = Math.PI / 2; cl.position.y = 55; this.env.add(cl); this.cloudMesh = cl;
    this.scene.background = null;
    this.scene.fog = new THREE.Fog(new THREE.Color(...hor), S * 1.1, S * 3.2 / atm);
    this.sun.color.setRGB(...sc); this.hemi.intensity = 0.55; this.amb.intensity = 0.15;
  }

  buildWater(pal, light, rng) {
    const deep = new THREE.Color(...pal.deep), shallow = new THREE.Color(...pal.shallow);
    const d = clamp(Math.log10(this.depthM + 1) / 3.5);
    const fogCol = shallow.clone().lerp(deep, d).multiplyScalar(0.06 + light * 0.95);
    this.abyss = light < 0.18;
    this.scene.background = fogCol;
    this.scene.fog = new THREE.FogExp2(fogCol, 0.03 + d * 0.03);
    this.sun.color.copy(shallow).lerp(new THREE.Color(1, 1, 1), 0.5); this.hemi.intensity = 0.1 + light * 0.4; this.amb.intensity = 0.08 + light * 0.2;
    // superfície vista de baixo, se estiver ao alcance
    const surfY = this.depthM * this.k;
    this.surfaceY = surfY < 30 ? surfY + 2 : null;
    if (this.surfaceY != null) {
      this.waterMat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, transparent: true,
        uniforms: { uT: { value: 0 }, uCol: { value: shallow.clone().multiplyScalar(1.6) } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform float uT; uniform vec3 uCol; varying vec2 vP;
          void main(){ float c = sin(vP.x*0.7+uT*1.3)*sin(vP.y*0.6-uT)+sin(vP.x*1.9-uT*0.7)*0.5; float b = smoothstep(0.6,1.3,c);
          gl_FragColor = vec4(uCol*(0.6+b*0.8), 0.75); }`,
      });
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(S * 6, S * 6, 1, 1), this.waterMat);
      sm.rotation.x = Math.PI / 2; sm.position.y = this.surfaceY; this.env.add(sm);
    }
    // feixes de luz
    if (light > 0.35) {
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xdff2ee, transparent: true, opacity: 0.018 * light, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, 40, 10, 1, true), beamMat); b.position.set(rng.range(-S / 2, S / 2), 18, rng.range(-S / 2, S / 2)); b.rotation.set(0.25, 0, 0.15); this.env.add(b); }
    }
    // neve marinha
    const n = 700, pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { pos[k * 3] = rng.range(-S, S); pos[k * 3 + 1] = rng.range(0, 20); pos[k * 3 + 2] = rng.range(-S, S); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // no abismo, a neve marinha dá lugar a pontos bioluminescentes
    this.dust = new THREE.Points(pg, this.abyss ? new THREE.PointsMaterial({ color: 0x6fe3d6, size: 0.12, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, fog: false }) : new THREE.PointsMaterial({ color: 0xd8e4de, size: 0.08, transparent: true, opacity: 0.45 }));
    this.env.add(this.dust);
  }

  // ---------- Vida ----------
  populate(full) {
    const w = this.world, sc = this.scale, k = this.k;
    const near = this.nearbyAgents(this.u, this.v);
    const bySp = new Map();
    for (const i of near) { const s = w.asp[i]; if (!bySp.has(s)) bySp.set(s, []); bySp.get(s).push(i); }
    const present = new Set();
    this.tooSmall = []; this.tooBig = [];
    let carpetW = 0, cr = 0, cg = 0, cb = 0, cs = 0;
    let budget = 220 - this.indiv.length;
    const specks = [];
    const order = [...bySp.entries()].sort((a, b) => (b[0] === this.focusSid) - (a[0] === this.focusSid));
    for (const [sid, agents] of order) {
      const sp = w.species[sid];
      const m = sizeMeters(sp.mean[G.size]);
      const rel = m / sc.width;
      if (rel < 1 / 600) {
        this.tooSmall.push(sp);
        const producer = sp.mean[G.photo] > 0.35 && !this.micro;
        if (producer && (!this.water || sp.mean[G.multi] > 0.3)) { const wgt = agents.length; carpetW += wgt; cr += sp.color[0] * wgt; cg += sp.color[1] * wgt; cb += sp.color[2] * wgt; cs += m * k * wgt; }
        else specks.push([sp, agents.length]);
        continue;
      }
      if (rel > (this.micro ? 0.5 : 2.5)) { this.tooBig.push(sp); continue; }
      present.add(sid);
      const have = this.indiv.filter((o) => o.sid === sid).length;
      const want = Math.min(40, Math.max(1, Math.round(agents.length * (this.micro ? 4 : 1.4) * clamp(0.03 / rel, 1, 10))));
      for (let n = have; n < want && budget > 0; n++, budget--) this.addIndividual(sp, agents[n % agents.length], m * k);
    }
    // tapete de vegetação: muda só quando a composição muda bastante
    const carpet = carpetW > 0 ? { color: [cr / carpetW, cg / carpetW, cb / carpetW], density: Math.min(1, carpetW / 12), height: cs / carpetW } : null;
    const changed = !!carpet !== !!this.carpet || (carpet && Math.abs(carpet.density - this.carpet.density) > 0.3);
    this.carpet = carpet;
    if (changed && this.terrain && !this.micro) this.buildTerrain(this.center.x, this.center.z);
    // remove espécies que saíram da área e indivíduos que ficaram para trás
    const px = this.walk ? this.player.x : 0, pz = this.walk ? this.player.z : 0;
    for (const o of this.indiv) if (!present.has(o.sid) || Math.hypot(o.obj.position.x - px, o.obj.position.z - pz) > S * 0.95) { this.life.remove(o.obj); o.dead = true; }
    this.indiv = this.indiv.filter((o) => !o.dead);
    // organismos pequenos demais: pontinhos em suspensão / película
    if (this.specks) { this.life.remove(this.specks); this.specks = null; }
    if (specks.length) {
      const n = Math.min(900, specks.reduce((a, [, c]) => a + c * 30, 0)), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      let idx = 0;
      for (const [sp, c] of specks) for (let j = 0; j < c * 30 && idx < n; j++, idx++) {
        const x = px + (Math.random() - 0.5) * S * 1.6, z = pz + (Math.random() - 0.5) * S * 1.6;
        const yy = this.water || this.micro ? Math.random() * 12 : this.groundH(x, z) + 0.05;
        pos[idx * 3] = x; pos[idx * 3 + 1] = yy; pos[idx * 3 + 2] = z;
        col[idx * 3] = sp.color[0]; col[idx * 3 + 1] = sp.color[1]; col[idx * 3 + 2] = sp.color[2];
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      this.specks = new THREE.Points(g, new THREE.PointsMaterial({ size: this.micro ? 0.12 : 0.1, vertexColors: true, transparent: true, opacity: 0.85 }));
      this.life.add(this.specks);
    }
  }

  template(sp) {
    const key = sp.id + ':' + sp.kind;
    let t = this.templates.get(key);
    if (!t) {
      const obj = buildCreature(sp.mean, sp.color, sp.id * 7 + 1);
      obj.userData.animate?.(0);
      const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
      t = { obj, norm: 1 / Math.max(size.x, size.y, size.z, 0.05), minY: box.min.y };
      this.templates.set(key, t);
    }
    return t;
  }

  addIndividual(sp, agent, sizeUnits) {
    const w = this.world, t = this.template(sp);
    const obj = t.obj.clone(true);
    const s = sizeUnits * t.norm;
    obj.scale.setScalar(s);
    const g = sp.mean;
    const sessile = g[G.motil] < 0.2;
    const swimmer = (this.water || this.micro) && (g[G.terra] < 0.5) && (!sessile || sp.kind === 'micro');
    // os primeiros ficam perto do centro; a área cresce conforme a cena enche
    const focus = sp.id === this.focusSid;
    const R = this.micro ? Math.min(9, 2 + this.indiv.length * 0.6) : Math.min(S * 0.65, (focus ? 2 : 4) + this.indiv.length * 0.7);
    const ang = Math.random() * 6.283;
    // andando: novos indivíduos surgem num anel ao redor, fora do campo próximo
    const rr = this.walk && this.indiv.length > 4 ? S * (0.45 + Math.random() * 0.4) : Math.sqrt(Math.random()) * R;
    const ox = this.walk ? this.player.x : 0, oz = this.walk ? this.player.z : 0;
    const x = ox + Math.cos(ang) * rr, z = oz + Math.sin(ang) * rr;
    const top = this.surfaceY != null ? this.surfaceY - 1 : 14;
    const y = swimmer ? (this.micro ? 5 + (Math.random() - 0.5) * 5 : lerp(1, Math.max(2, top), Math.random() * 0.6)) : this.groundH(x, z);
    obj.position.set(x, y - t.minY * s, z);
    obj.rotation.y = Math.random() * 6.283;
    obj.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    // velocidade: comprimentos de corpo por segundo, convertida para unidades de cena
    const blps = sp.kind === 'micro' ? 6 : 1.5;
    const speed = sessile ? 0 : g[G.motil] * blps * sizeUnits;
    const o = { obj, sid: sp.id, agent, aid: w.aid[agent], speed, swimmer, sessile, phase: Math.random() * 10, anim: makeAnimator(t.obj, obj), y0: obj.position.y, lift: -t.minY * s, size: sizeUnits, turn: 0 };
    obj.userData.ref = o;
    obj.traverse((n) => { n.userData.ref = o; });
    this.life.add(obj); this.indiv.push(o);
  }

  // ---------- Quadro ----------
  sunDir(opts) {
    const w = this.world;
    if (this.water || this.micro) return new THREE.Vector3(0.3, 1, 0.2).normalize();
    if (opts.nightVisible < 0.01) return new THREE.Vector3(0.45, 0.75, 0.3).normalize();
    const spin = w.spinAngle(opts.displayYears);
    const decl = (w.planet.tilt * Math.PI / 180) * Math.sin(w.seasonPhase(opts.displayYears) * Math.PI * 2);
    const sx = Math.cos(decl) * Math.cos(-spin), sy = Math.sin(decl), sz = Math.cos(decl) * Math.sin(-spin);
    const lat = (0.5 - this.v) * Math.PI, lon = this.u * Math.PI * 2;
    const up = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
    const east = [-Math.sin(lon), 0, Math.cos(lon)];
    const north = [-Math.sin(lat) * Math.cos(lon), Math.cos(lat), -Math.sin(lat) * Math.sin(lon)];
    const d = (a) => a[0] * sx + a[1] * sy + a[2] * sz;
    return new THREE.Vector3(d(east), d(up), d(north)).normalize();
  }

  localTime(opts) {
    const w = this.world, spin = w.spinAngle(opts.displayYears) / (Math.PI * 2);
    const hfrac = (((this.u + spin + 0.5) % 1) + 1) % 1;
    const hh = hfrac * w.planet.dayHours;
    return `${Math.floor(hh)}h${String(Math.floor((hh % 1) * 60)).padStart(2, '0')} de ${w.planet.dayHours.toFixed(0)}h`;
  }

  setWalk(on) {
    this.walk = on; this.walkTarget = null; this.keys.clear();
    if (on) { this.player.x = 0; this.player.z = 0; this.player.yaw = this.yaw + Math.PI; this.player.pitch = -0.08; }
    else if (this.terrain) this.buildTerrain(0, 0);
    this.refreshT = 99;
  }
  look(dx, dy) { this.player.yaw -= dx * 0.004; this.player.pitch = clamp(this.player.pitch - dy * 0.004, -1.3, 1.2); }

  eyeHeight() { return this.micro ? 0 : S * 0.05; }

  updateWalk(dt) {
    const P = this.player, k = this.keys;
    const run = k.has('shift') ? 3 : 1, sp = S * 0.14 * run * dt;
    let fx = 0, fz = 0;
    if (k.has('w') || k.has('arrowup')) fz += 1;
    if (k.has('s') || k.has('arrowdown')) fz -= 1;
    if (k.has('a') || k.has('arrowleft')) fx -= 1;
    if (k.has('d') || k.has('arrowright')) fx += 1;
    const dirx = -Math.sin(P.yaw), dirz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    if (fx || fz) { this.walkTarget = null; const l = Math.hypot(fx, fz); P.x += (dirx * fz + rx * fx) / l * sp; P.z += (dirz * fz + rz * fx) / l * sp; }
    else if (this.walkTarget) {
      const dx = this.walkTarget.x - P.x, dz = this.walkTarget.z - P.z, d = Math.hypot(dx, dz);
      if (d < sp * 1.5) this.walkTarget = null;
      else { P.x += dx / d * sp; P.z += dz / d * sp; const ty = Math.atan2(-dx, -dz); let dy = ty - P.yaw; dy -= Math.round(dy / 6.283) * 6.283; P.yaw += dy * Math.min(1, dt * 4); }
    }
    if (this.micro || this.water) { if (k.has('e') || k.has('pageup')) P.h += sp; if (k.has('q') || k.has('pagedown')) P.h -= sp; }
    const ceil = this.micro ? 14 : this.surfaceY != null ? this.surfaceY - 0.5 : 18;
    P.h = clamp(P.h, 0, ceil);
    if (this.terrain && Math.hypot(P.x - this.center.x, P.z - this.center.z) > S * 0.4) this.buildTerrain(Math.round(P.x), Math.round(P.z));
    const gy = this.micro ? 0 : this.groundH(P.x, P.z);
    this.cam.position.set(P.x, gy + this.eyeHeight() + P.h, P.z);
    this.cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
    this.sun.target.position.set(P.x, gy, P.z); this.sun.position.add(this.sun.target.position);
    if (this.cloudMesh) this.cloudMesh.position.set(P.x, 55, P.z);
  }

  walkTo(x, y, rect) {
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.cam);
    const hit = this.groundMesh ? this.raycaster.intersectObject(this.groundMesh)[0] : null;
    if (hit) this.walkTarget = { x: hit.point.x, z: hit.point.z };
    return !!hit;
  }

  render(dt, opts) {
    this.t += dt;
    const w = this.world;
    // câmera orbital
    this.yaw += this.vyaw * dt; this.vyaw *= Math.pow(0.05, dt);
    this.dist += (this.targetDist - this.dist) * (1 - Math.pow(0.003, dt));
    const minPitch = this.micro ? -1.2 : 0.04;
    this.pitch = clamp(this.pitch, minPitch, 1.45);
    const ty = this.micro ? 5 : this.groundH(0, 0) + 1.2;
    const cy = Math.max(ty + Math.sin(this.pitch) * this.dist, this.micro ? -50 : this.groundH(Math.sin(this.yaw) * this.dist, Math.cos(this.yaw) * this.dist) + 0.4);
    this.cam.position.set(Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist, cy, Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist);
    this.cam.lookAt(0, ty, 0);
    // luz do dia
    const sd = this.sunDir(opts);
    const day = this.water || this.micro ? 1 : clamp(sd.y * 4 + 0.25, 0.04, 1);
    this.sun.position.copy(sd).multiplyScalar(60); this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = !this.micro && day > 0.1;
    if (this.walk) this.updateWalk(dt);
    if (this.cloudMat) this.cloudMat.alphaMap.offset.set(this.t * 0.002, this.t * 0.001);
    this.sun.intensity = (this.micro ? 2.4 : 2.2 * (this.water ? 0.05 + this.lightLvl * 0.9 : 1)) * day;
    this.hemi.intensity = (this.micro ? 0.25 : 0.55) * (0.2 + day * 0.8);
    if (this.skyMat) { this.skyMat.uniforms.uSun.value.copy(sd); this.skyMat.uniforms.uDay.value = day; this.scene.fog.color.copy(this.skyMat.uniforms.uHor.value).multiplyScalar(0.15 + day * 0.85); }
    if (this.waterMat) this.waterMat.uniforms.uT.value = this.t;
    if (this.dust) { this.dust.position.y = Math.sin(this.t * 0.2) * 0.3; this.dust.rotation.y = this.t * 0.01; }
    // atualiza população a cada 2 s
    this.refreshT += dt;
    if (this.refreshT > 2) { this.refreshT = 0; this.populate(false); }
    // movimento local
    const half = S * 0.75, cxw = this.walk ? this.player.x : 0, czw = this.walk ? this.player.z : 0;
    const rate = opts.paused ? 0 : 1;
    for (const o of this.indiv) {
      const ob = o.obj;
      o.anim?.(this.t + o.phase);
      if (o.speed > 0 && rate) {
        o.turn += (Math.random() - 0.5) * dt * 2; o.turn *= 0.97;
        ob.rotation.y += o.turn * dt * 2;
        const v = o.speed * dt;
        ob.position.x += Math.sin(ob.rotation.y + Math.PI / 2) * v;
        ob.position.z += Math.cos(ob.rotation.y + Math.PI / 2) * v;
        if (Math.abs(ob.position.x - cxw) > half || Math.abs(ob.position.z - czw) > half) ob.rotation.y += Math.PI * dt * 2;
        if (o.swimmer) ob.position.y = o.y0 + Math.sin(this.t * 0.7 + o.phase) * o.size * 0.3;
        else ob.position.y = this.groundH(ob.position.x, ob.position.z) + o.lift;
        if (this.micro) { ob.position.x += (Math.random() - 0.5) * 0.02; ob.position.y += (Math.random() - 0.5) * 0.02; }
      }
    }
    this.r.render(this.scene, this.cam);
  }

  pick(x, y, rect) {
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.cam);
    const hits = this.raycaster.intersectObjects(this.life.children, true);
    for (const h of hits) { const ref = h.object.userData.ref; if (ref) return ref; }
    return null;
  }

  info(opts) {
    const w = this.world, c = this.cell;
    const lat = (0.5 - this.v) * 180, lon = this.u * 360 - 180;
    const place = this.water ? (this.depthM > 200 ? `oceano, ${Math.round(this.depthM)} m de profundidade` : `mar raso, ${Math.round(this.depthM)} m`) : 'terra firme';
    return {
      where: `${Math.abs(lat).toFixed(0)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(0)}°${lon >= 0 ? 'L' : 'O'} · ${place} · ${w.temp[c].toFixed(0)} °C`,
      time: this.water || this.micro || opts.nightVisible < 0.01 ? '' : this.localTime(opts),
      bar: fmtLen(this.scale.width / 4),
      note: [
        this.indiv.length ? `${new Set(this.indiv.map((o) => o.sid)).size} espécies visíveis` : 'Nenhum organismo desta escala por aqui',
        this.tooSmall.length ? `${this.tooSmall.length} pequenas demais (pontos)` : '',
        this.tooBig.length ? `${this.tooBig.length} grandes demais para esta escala` : '',
      ].filter(Boolean).join(' · '),
    };
  }
}

function makeAnimator(tpl, clone) {
  const a = [], b = [];
  tpl.traverse((n) => a.push(n)); clone.traverse((n) => b.push(n));
  const fn = tpl.userData.animate;
  if (!fn || a.length !== b.length) return null;
  return (t) => { fn(t); for (let k = 1; k < a.length; k++) { b[k].position.copy(a[k].position); b[k].rotation.copy(a[k].rotation); b[k].scale.copy(a[k].scale); } };
}
