// Mede o custo de cada parte do quadro num mundo cheio.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 880 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.click('#g-empty');
  const r = await p.evaluate(() => {
    app.rollPlanet(4); const w = app.world; app.primordialSoup(); for (let k = 0; k < 6; k++) { const v = w.vents[k % w.vents.length]; w.seed(Float32Array.from(w.species[0].founder), v.x, v.y, 30); } for (let i = 0; i < 1500; i++) w.step();
    app.togglePause();
    const T = (f, n = 20) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t) / n).toFixed(2); };
    const opts = { displayYears: w.years, nightVisible: 0, tideVisible: 0, clouds: true, showMoons: true, interp: 0, filterSpecies: -1, paused: true };
    const out = { agentes: w.count, especies: w.living };
    out.tick = T(() => w.tick(1e6), 40);
    out.housekeeping = T(() => w.housekeeping(), 10);
    out.snapshot = T(() => w.snapshot(), 10);
    out.compose = T(() => app.painter.compose(true), 5);
    app.map.draw(0.016, opts); out.map2d_z1 = T(() => app.map.draw(0.016, opts), 10);
    app.map.zoom = 5; app.map.clampView(); for (let k = 0; k < 4; k++) app.map.draw(0.1, opts); out.map2d_z5 = T(() => app.map.draw(0.016, opts), 10);
    app.setView('3d', true); app.v3.dist = app.v3.targetDist = 2.0;
    out.v3_orgs = T(() => app.v3.updateOrganisms(opts, 2.0), 5);
    out.audioUpd = T(() => app.updateAudio(), 10);
    out.hud = T(() => app.updateHUD(w.years), 10);
    out.timeline = T(() => app.drawTimeline(), 10);
    return out;
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
