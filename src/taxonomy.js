// Nomenclatura binomial gerada a partir de traços e sinapomorfias.
import { G, kindOf, innovationsOf, KINDS, sizeMeters } from './genome.js';

const PREFIX = {
  photo: ['Chloro', 'Helio', 'Phyco', 'Photo', 'Phaeo', 'Lampro'],
  chemo: ['Litho', 'Thio', 'Ferro', 'Chemo', 'Sidero', 'Methano'],
  pred: ['Phago', 'Sarco', 'Lyco', 'Thero', 'Harpago', 'Deino'],
  herb: ['Phyllo', 'Poeo', 'Botano', 'Phyto', 'Anthobo'],
  sapro: ['Sapro', 'Myco', 'Necro', 'Hypho', 'Thanato', 'Lysi'],
  motil: ['Tachy', 'Kineto', 'Dromo', 'Nauto', 'Okyo', 'Planeto'],
  sense: ['Ophthalmo', 'Opto', 'Sceno', 'Argo', 'Ommato', 'Aistheto'],
  armor: ['Ostraco', 'Phracto', 'Lorico', 'Aspido', 'Thyreo', 'Scuto'],
  camo: ['Crypto', 'Adelo', 'Lantho', 'Phasmo', 'Aphano'],
  symb: ['Symbio', 'Syno', 'Mutuo', 'Philo'],
  paras: ['Parasito', 'Helmintho', 'Phthiro', 'Myzo', 'Haemato'],
  terra: ['Geo', 'Chthono', 'Petro', 'Xero', 'Edapho', 'Oreo'],
  limbs: ['Polypo', 'Chiro', 'Arthro', 'Scelo', 'Dactylo', 'Podo'],
  branch: ['Clado', 'Dendro', 'Rhizo', 'Thallo', 'Hylo', 'Ptero'],
  toxin: ['Toxo', 'Pharmaco', 'Echid', 'Io', 'Acantho', 'Cnido'],
  big: ['Mega', 'Gigant', 'Macro', 'Titano', 'Brontо'.replace('о', 'o'), 'Colosso'],
  small: ['Micro', 'Nano', 'Lepto', 'Pico', 'Oligo', 'Brachy'],
  cold: ['Cryo', 'Psychro', 'Chiono', 'Kryo', 'Pago'],
  hot: ['Thermo', 'Pyro', 'Caumo', 'Hephaesto'],
  deep: ['Bathy', 'Bentho', 'Abysso', 'Scoto'],
  shore: ['Thalasso', 'Littoro', 'Psammo', 'Aigialo'],
  xeno: ['Xeno', 'Allo', 'Atopo', 'Crystallo', 'Paradoxo', 'Hyalo'],
};
const SUFFIX = {
  micro: ['coccus', 'monas', 'bacter', 'cystis', 'ella', 'plasma', 'spira', 'bacillus', 'vibrio', 'sphaera', 'discus', 'cyclus'],
  plant: ['phyton', 'phyllum', 'thallus', 'carpus', 'stachys', 'dendron', 'anthus', 'phora', 'caulon', 'xylon'],
  alga: ['phycus', 'thrix', 'nema', 'cladia', 'phyllon', 'sargum'],
  fungus: ['myces', 'spora', 'porus', 'cybe', 'mycena', 'derma', 'pilus', 'phyllia'],
  animal: ['zoon', 'pus', 'cephalus', 'morpha', 'gnathus', 'soma', 'urus', 'ops', 'stoma', 'dactylus', 'branchus', 'nyx'],
  bigAnimal: ['saurus', 'therium', 'odon', 'ceras', 'raptor', 'suchus', 'tops', 'gnathus', 'dromeus'],
  xeno: ['lithos', 'morpha', 'crystis', 'ode', 'gonon', 'hedron', 'prisma', 'lithon'],
};
const CLADE_SUFFIX = { micro: 'bionta', plant: 'phyta', fungus: 'mycota', animal: 'zoa', xeno: 'morpha' };

const ADJ = { // [masc, fem, neutro]
  ruber: ['ruber', 'rubra', 'rubrum'], aurant: ['aurantiacus', 'aurantiaca', 'aurantiacum'],
  flavus: ['flavus', 'flava', 'flavum'], viridis: ['viridis', 'viridis', 'viride'],
  caeruleus: ['caeruleus', 'caerulea', 'caeruleum'], violaceus: ['violaceus', 'violacea', 'violaceum'],
  purpureus: ['purpureus', 'purpurea', 'purpureum'], niger: ['niger', 'nigra', 'nigrum'],
  albus: ['albus', 'alba', 'album'], magnus: ['magnus', 'magna', 'magnum'],
  minimus: ['minimus', 'minima', 'minimum'], velox: ['velox', 'velox', 'velox'],
  marinus: ['marinus', 'marina', 'marinum'], terrestris: ['terrestris', 'terrestris', 'terrestre'],
  thermophilus: ['thermophilus', 'thermophila', 'thermophilum'], cryophilus: ['cryophilus', 'cryophila', 'cryophilum'],
  venenosus: ['venenosus', 'venenosa', 'venenosum'], armatus: ['armatus', 'armata', 'armatum'],
  oculatus: ['oculatus', 'oculata', 'oculatum'], ramosus: ['ramosus', 'ramosa', 'ramosum'],
  vorax: ['vorax', 'vorax', 'vorax'], abyssalis: ['abyssalis', 'abyssalis', 'abyssale'],
  littoralis: ['littoralis', 'littoralis', 'littorale'], hydrothermalis: ['hydrothermalis', 'hydrothermalis', 'hydrothermale'],
  primigenius: ['primigenius', 'primigenia', 'primigenium'], prolifer: ['prolifer', 'prolifera', 'proliferum'],
  mirabilis: ['mirabilis', 'mirabilis', 'mirabile'], gracilis: ['gracilis', 'gracilis', 'gracile'],
  phytophagus: ['phytophagus', 'phytophaga', 'phytophagum'], carnivorus: ['carnivorus', 'carnivora', 'carnivorum'],
  occultus: ['occultus', 'occulta', 'occultum'], spinosus: ['spinosus', 'spinosa', 'spinosum'],
  caecus: ['caecus', 'caeca', 'caecum'], longipes: ['longipes', 'longipes', 'longipes'],
  gigas: ['gigas', 'gigas', 'gigas'], pygmaeus: ['pygmaeus', 'pygmaea', 'pygmaeum'],
  maculatus: ['maculatus', 'maculata', 'maculatum'], striatus: ['striatus', 'striata', 'striatum'],
  robustus: ['robustus', 'robusta', 'robustum'], elegans: ['elegans', 'elegans', 'elegans'],
  tenuis: ['tenuis', 'tenuis', 'tenue'], socialis: ['socialis', 'socialis', 'sociale'],
  benthicus: ['benthicus', 'benthica', 'benthicum'], vulgaris: ['vulgaris', 'vulgaris', 'vulgare'],
  borealis: ['borealis', 'borealis', 'boreale'], australis: ['australis', 'australis', 'australe'],
  aequatorialis: ['aequatorialis', 'aequatorialis', 'aequatoriale'], socius: ['socius', 'socia', 'socium'], parasiticus: ['parasiticus', 'parasitica', 'parasiticum'], sessilis: ['sessilis', 'sessilis', 'sessile'],
};

function gender(genus) {
  if (/(a|is|ella|monas|cystis|spora|thrix|stachys|cybe|ode|morpha|spira|sphaera|mycena|derma|nyx|cladia|phyllia)$/.test(genus)) return 1;
  if (/(um|on|zoon|plasma|soma|nema|lithos|gonon|therium|dendron|phyllon|caulon|xylon|hedron|prisma|lithon|stoma|sargum)$/.test(genus)) return 2;
  return 0;
}

function hueAdj(g) {
  const l = g[G.pattern];
  if (l < 0.12) return 'niger';
  if (l > 0.9) return 'albus';
  const h = g[G.hue];
  const names = ['ruber', 'aurant', 'flavus', 'viridis', 'viridis', 'caeruleus', 'caeruleus', 'violaceus', 'purpureus', 'ruber'];
  return names[Math.floor(h * 9.999)];
}

function dominantTraits(g, ctx = {}) {
  const cand = [
    ['photo', g[G.photo]], ['chemo', g[G.chemo]], ['pred', g[G.pred] * (0.6 + g[G.diet] * 0.6)], ['sapro', g[G.sapro]],
    ['herb', g[G.pred] > 0.3 ? g[G.pred] * (1.1 - g[G.diet]) : 0],
    ['motil', g[G.motil] * 0.8], ['sense', g[G.sense] * 0.9], ['armor', g[G.armor] * 0.9], ['terra', g[G.terra] * 0.7],
    ['camo', g[G.camo] * 1.1], ['symb', g[G.symb] * 1.05], ['paras', g[G.paras] * 1.2], ['limbs', g[G.limbs] * 0.85], ['branch', g[G.branch] * 0.8], ['toxin', g[G.toxin]], ['xeno', g[G.xeno] * 1.2],
    ['big', (g[G.size] - 0.5) * 1.6], ['small', (0.15 - g[G.size]) * 4],
    ['cold', (0.25 - g[G.topt]) * 3], ['hot', (g[G.topt] - 0.62) * 3],
    ['deep', ctx.deep ? 0.55 : 0], ['shore', ctx.tidal ? 0.45 : 0],
  ];
  cand.sort((a, b) => b[1] - a[1]);
  return cand;
}

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function makeGenusName(g, rng, taken, ctx = {}) {
  const k = kindOf(g);
  const dom = dominantTraits(g, ctx);
  let sufKey = k;
  if (k === 'plant' && g[G.terra] < 0.4) sufKey = 'alga';
  if (k === 'animal' && g[G.size] > 0.62) sufKey = 'bigAnimal';
  for (let tries = 0; tries < 40; tries++) {
    const trait = dom[Math.min(dom.length - 1, Math.floor(rng.next() * (tries < 12 ? 3 : 6)))][0];
    let pre = rng.pick(PREFIX[trait]);
    let suf = rng.pick(SUFFIX[sufKey]);
    // elisão de vogais (Phago + odon -> Phagodon)
    if (/[aeiou]$/.test(pre) && /^[aeiou]/.test(suf)) pre = pre.slice(0, -1);
    const name = pre + suf;
    if (!taken.has(name)) return name;
  }
  const keys = Object.keys(PREFIX);
  for (let tries = 0; tries < 60; tries++) {
    let a = rng.pick(PREFIX[dom[Math.floor(rng.next() * 3)][0]]);
    let b = rng.pick(PREFIX[rng.pick(keys)]).toLowerCase();
    let suf = rng.pick(SUFFIX[sufKey]);
    if (/[aeiou]$/.test(b) && /^[aeiou]/.test(suf)) b = b.slice(0, -1);
    const name = a + b + suf;
    if (a.toLowerCase() !== b && !taken.has(name)) return name;
  }
  return rng.pick(PREFIX.xeno) + rng.pick(SUFFIX[sufKey]) + rng.int(2, 99);
}

// epíteto geográfico latinizado a partir do nome do continente (Panmoulur -> panmoulurensis)
export function placeEpithet(place) {
  let s = place.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
  s = s.replace(/(ia|ea|a|ae|is|us|um|e|o)$/, '');
  return s + 'ensis';
}

export function makeEpithet(genus, g, rng, ctx = {}) {
  const pool = [hueAdj(g)];
  const add = (k, n = 1) => { for (let i = 0; i < n; i++) pool.push(k); };
  if (g[G.size] > 0.6) add('magnus'); if (g[G.size] > 0.75) add('gigas');
  if (g[G.size] < 0.08) add('minimus'); if (g[G.size] < 0.3 && g[G.multi] > 0.6) add('pygmaeus');
  if (g[G.motil] > 0.6) add('velox'); if (g[G.motil] < 0.12) add('sessilis');
  if (g[G.terra] < 0.3) add('marinus'); if (g[G.terra] > 0.6) add('terrestris');
  if (g[G.topt] > 0.62) add('thermophilus'); if (g[G.topt] < 0.3) add('cryophilus');
  if (g[G.toxin] > 0.5) add(g[G.armor] > 0.4 ? 'spinosus' : 'venenosus');
  if (g[G.armor] > 0.5) add('armatus'); if (g[G.armor] > 0.4 && g[G.size] > 0.4) add('robustus');
  if (g[G.sense] > 0.5) add('oculatus'); if (g[G.sense] < 0.08 && g[G.multi] > 0.5 && g[G.motil] > 0.2) add('caecus');
  if (g[G.branch] > 0.5) add('ramosus');
  if (g[G.pred] > 0.6) add(g[G.diet] > 0.6 ? 'carnivorus' : 'vorax');
  if (g[G.pred] > 0.35 && g[G.diet] < 0.3) add('phytophagus');
  if (g[G.camo] > 0.5) add('occultus');
  if (g[G.symb] > 0.5) add('socius', 2);
  if (g[G.paras] > 0.5) add('parasiticus', 2);
  if (g[G.limbs] > 0.7) add('longipes');
  if (g[G.pattern] > 0.55 && g[G.pattern] < 0.75) add(rng.chance(0.5) ? 'maculatus' : 'striatus');
  if (g[G.size] < 0.3 && g[G.motil] > 0.3) add(rng.chance(0.5) ? 'gracilis' : 'elegans');
  if (g[G.size] < 0.3 && g[G.multi] < 0.4) add('tenuis');
  if (g[G.multi] > 0.18 && g[G.multi] < 0.45) add('socialis');
  if (g[G.fecund] > 0.75) add('prolifer');
  if (g[G.xeno] > 0.5) add('mirabilis');
  if (ctx.vent) add('hydrothermalis', 2);
  if (ctx.tidal) add('littoralis', 2);
  if (ctx.deep) add(rng.chance(0.5) ? 'abyssalis' : 'benthicus', 2);
  if (ctx.lat > 45) add('borealis'); if (ctx.lat < -45) add('australis'); if (ctx.lat != null && Math.abs(ctx.lat) < 12) add('aequatorialis');
  if (ctx.first) add('primigenius', 2);
  add('vulgaris');
  if (ctx.place && rng.chance(0.3)) return placeEpithet(ctx.place);
  const gen = gender(genus);
  const adj = ADJ[rng.pick(pool)] || ADJ.mirabilis;
  return adj[gen];
}

// --- Nome popular em português ---
const COLOR_PT = ['rubro', 'acobreado', 'dourado', 'esmeralda', 'verde', 'anil', 'azul', 'violáceo', 'púrpura', 'rubro'];
const FEM = { rubro: 'rubra', acobreado: 'acobreada', dourado: 'dourada', violáceo: 'violácea', negro: 'negra', pálido: 'pálida', venenoso: 'venenosa', listrado: 'listrada', pintado: 'pintada', espinhoso: 'espinhosa', cego: 'cega', saltador: 'saltadora', escondido: 'escondida', noturno: 'noturna', anão: 'anã', corredor: 'corredora' };
const FEM_NOUNS = /^(microalga|alga|arqueia|ameba|bactéria|levedura|colônia|erva|samambaia|árvore|medusa|diatomácea|cianobactéria|lesma|centopeia|enguia|lula|estrela|esponja|palmeira|cavalinha|trufa|orelha|água-viva|anêmona|sanguessuga|fera|aranha|formiga|mosca|lagosta|vespa|cobra|salamandra|planária|alga-gigante|protocélula|geoda)/;
export function makeCommonName(g, rng, ctx = {}) {
  const k = kindOf(g);
  const m = sizeMeters(g[G.size]);
  const terra = g[G.terra] > 0.5;
  const pick = (...a) => rng.pick(a);
  let noun;
  if (k === 'micro' && g[G.paras] > 0.5) noun = g[G.endo] > 0.5 ? 'protozoário-parasita' : 'micróbio-parasita';
  else if (k === 'animal' && g[G.paras] > 0.5) noun = terra ? (g[G.armor] > 0.4 ? 'carrapato' : 'verme-parasita') : 'sanguessuga';
  else if (k === 'animal' && g[G.symb] > 0.5 && g[G.motil] < 0.25 && !terra) noun = 'coral';
  else if (k === 'micro') {
    if (g[G.photo] > 0.4) noun = g[G.armor] > 0.4 ? 'diatomácea' : g[G.motil] > 0.4 ? 'dinoflagelado' : g[G.multi] > 0.2 ? pick('colônia-verde', 'cianobactéria') : 'microalga';
    else if (g[G.pred] > 0.35) noun = g[G.armor] > 0.4 ? 'foraminífero' : g[G.limbs] > 0.35 ? 'ciliado' : g[G.motil] > 0.4 ? 'flagelado' : 'ameba';
    else if (g[G.chemo] > 0.35) noun = g[G.ttol] > 0.6 ? 'extremófilo' : 'arqueia';
    else if (g[G.sapro] > 0.35) noun = g[G.branch] > 0.3 ? 'levedura' : g[G.motil] > 0.4 ? 'espirilo' : 'bactéria';
    else noun = 'protocélula';
  } else if (k === 'plant') {
    if (!terra) noun = m > 1 ? pick('alga-gigante', 'sargaço') : m > 0.05 ? pick('alga', 'fita-do-mar') : 'alga';
    else if (m < 0.02) noun = 'musgo';
    else if (g[G.toxin] > 0.5 && g[G.armor] > 0.4) noun = 'cacto';
    else if (m < 0.5) noun = g[G.branch] > 0.5 ? pick('samambaia', 'cavalinha') : pick('erva', 'capim', 'junco');
    else if (m < 3) noun = g[G.branch] > 0.6 ? 'arbusto' : pick('arbusto', 'cipó');
    else noun = g[G.branch] < 0.4 ? 'palmeira' : 'árvore';
  } else if (k === 'fungus') {
    if (g[G.photo] > 0.3) noun = 'líquen';
    else if (m < 0.01) noun = g[G.motil] > 0.15 ? 'bolor-limoso' : 'bolor';
    else if (!terra) noun = 'esponja-fúngica';
    else noun = g[G.branch] > 0.6 ? 'fungo-coral' : g[G.size] > 0.55 ? 'orelha-de-pau' : g[G.motil] < 0.05 && g[G.armor] > 0.3 ? 'trufa' : 'cogumelo';
  } else if (k === 'animal') {
    const limbs = g[G.limbs] > 0.5, armor = g[G.armor] > 0.55, bil = g[G.symm] > 0.5, tox = g[G.toxin] > 0.55;
    const carn = g[G.diet] > 0.6, motil = g[G.motil];
    if (!bil) {
      if (terra) noun = 'polipóide';
      else if (armor && tox) noun = 'ouriço';
      else if (motil < 0.25) noun = m > 0.02 ? pick('anêmona', 'esponja') : 'pólipo';
      else if (g[G.limbs] > 0.5 && m > 0.1) noun = 'lula';
      else noun = m > 0.05 ? pick('medusa', 'água-viva') : 'pólipo';
    } else if (!limbs) {
      if (terra) noun = armor ? 'caramujo' : motil < 0.3 ? 'lesma' : g[G.size] > 0.55 ? 'cobra' : pick('verme', 'planária');
      else if (motil > 0.55 && m > 0.03) noun = m > 1.5 && carn ? 'tubarão' : g[G.symm] > 0.85 && m > 0.2 ? 'enguia' : 'peixe';
      else noun = armor ? 'molusco' : 'verme';
    } else if (armor) {
      if (terra) noun = tox ? 'escorpião' : m > 0.1 ? 'tatuzão' : g[G.limbs] > 0.85 ? 'centopeia' : 'besouro';
      else noun = m > 0.2 ? 'lagosta' : 'crustáceo';
    } else if (terra) {
      if (m > 1) noun = carn ? pick('fera', 'predador') : pick('pastador', 'colosso');
      else if (m > 0.08) noun = g[G.camo] > 0.5 ? 'camaleão' : tox ? 'salamandra' : 'lagarto';
      else noun = carn ? (g[G.limbs] > 0.8 ? 'aranha' : 'aracnóide') : g[G.multi] > 0.8 && g[G.fecund] > 0.7 ? 'formiga' : 'grilo';
    } else noun = m > 1 ? 'leviatã' : m > 0.1 ? 'nadador' : 'camarão';
  } else noun = rng.pick(['cristalóide', 'litóvoro', 'geoda-viva', 'filamento-mineral', 'prisma-vivo']);

  const fem = FEM_NOUNS.test(noun);
  const agree = (w) => (fem && FEM[w] ? FEM[w] : w);
  const parts = [noun];
  const l = g[G.pattern];
  const cw = l < 0.12 ? 'negro' : l > 0.9 ? 'pálido' : l > 0.6 && l < 0.75 ? rng.pick(['listrado', 'pintado']) : COLOR_PT[Math.floor(g[G.hue] * 9.999)];
  if (rng.chance(0.75) && !noun.includes(cw)) parts.push(agree(cw));
  const tails = [];
  if (ctx.vent) tails.push('das-fontes');
  if (ctx.tidal) tails.push('das-marés');
  if (ctx.deep) tails.push('abissal');
  if (ctx.place) tails.push(`de-${ctx.place}`, `de-${ctx.place}`);
  if (g[G.size] > 0.72) tails.push('gigante');
  if (g[G.size] < 0.35 && k === 'animal' && g[G.multi] > 0.6) tails.push('anão');
  if (g[G.toxin] > 0.6) tails.push(g[G.armor] > 0.4 ? 'espinhoso' : 'venenoso');
  if (g[G.sense] > 0.6) tails.push('de-muitos-olhos');
  if (g[G.sense] < 0.08 && k === 'animal') tails.push('cego');
  if (g[G.camo] > 0.55) tails.push('escondido');
  if (g[G.limbs] > 0.75 && terra && k === 'animal') tails.push(g[G.motil] > 0.6 ? 'corredor' : 'saltador');
  if (g[G.topt] < 0.25) tails.push(terra ? 'da-tundra' : 'do-gelo');
  if (g[G.topt] > 0.7) tails.push('termal');
  if (ctx.dry && terra) tails.push('do-deserto');
  if (tails.length && rng.chance(0.75)) parts.push(agree(rng.pick(tails)));
  const s = parts.join('-');
  return s[0].toUpperCase() + s.slice(1);
}

export function cladeName(innovKey, kind, rootOverride, taken, rng) {
  const roots = {
    multi: 'Metacyto', camo: 'Crypto', endo: 'Eucaryo', symb: 'Symbio', paras: 'Parasito', photo: 'Chloro', chemo: 'Litho', pred: 'Phago', sapro: 'Hypho', motil: 'Kineto',
    sense: 'Ophthalmo', armor: 'Ostraco', terra: 'Geo', limbs: 'Arthro', branch: 'Clado', symm: 'Bilatero',
    toxin: 'Toxo', giant: 'Megalo', xtol: 'Extremo', xeno: 'Xeno',
  };
  let base = (rootOverride || roots[innovKey] || 'Neo') + CLADE_SUFFIX[kind];
  base = base.replace(/oa(?=bionta|phyta|mycota|zoa|morpha)/, 'o').replace(/([aeiou])([aeiou])(?=zoa)/, '$1');
  if (!taken.has(base)) return base;
  for (const p of ['Neo', 'Pseudo', 'Para', 'Allo', 'Eu', 'Proto', 'Hetero', 'Homo', 'Deutero', 'Trito', 'Meso', 'Pan', 'Hyper', 'Cryptо'.replace('о','o')]) {
    const nm = p + base.toLowerCase();
    if (!taken.has(nm)) return nm;
  }
  return base + rng.int(2, 99);
}

export function higherTaxa(genus, kind) {
  const stem = genus.replace(/(us|um|on|a|es|is|os|ys|x)$/, '').replace(/(ph|th|ch)$/, '$1');
  if (kind === 'animal') return { order: stem + 'iformes', family: stem + 'idae' };
  if (kind === 'plant') return { order: stem + 'ales', family: stem + 'aceae' };
  if (kind === 'fungus') return { order: stem + 'ales', family: stem + 'aceae' };
  return { order: stem + 'ales', family: stem + 'aceae' };
}

export const kingdomOf = (kind) => KINDS[kind].kingdom;
export { hashStr, innovationsOf };
