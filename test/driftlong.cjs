// Roda centenas de rearranjos e fotografa o mapa para checar se o relevo continua coerente.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 880 } });
  p.on('pageerror', e => console.log('pageerror', e.message, (e.stack || '').split('\n')[1]));
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.click('#g-empty');
  for (const [k, n] of [[1, 250], [2, 500]]) {
    await p.evaluate((n) => { const w = app.world; w.scaleIdx = 6; for (let i = 0; i < n; i++) w.step(); app.painter.paintBase(); app.painter.compose(true); app.togglePause(); document.querySelector('[data-layer=plates]').classList.contains('on') || document.querySelector('[data-layer=plates]').click(); }, n);
    await p.waitForTimeout(600);
    console.log(await p.evaluate(() => `${(app.world.years / 1e9).toFixed(2)} Ga · rearranjos ${app.world.driftVersion} · continentes ${app.world.tect.continents.map((c) => c.name + (c.super ? '*' : '') + '(' + c.n + ')').join(', ')}`));
    await p.screenshot({ path: `/tmp/claude-0/shots/32-driftlong-${k}.png` });
    await p.evaluate(() => app.togglePause());
  }
  await b.close();
})();
