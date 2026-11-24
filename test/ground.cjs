const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 880 } });
  p.on('pageerror', e => console.log('pageerror', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(1000);
  await p.click('#g-empty');
  const info = await p.evaluate(() => {
    const w = app.world; app.primordialSoup();
    for (let i = 0; i < 2600; i++) w.step();
    app.painter.compose();
    const liv = w.species.filter(s => s.pop >= 5).sort((a, b) => b.mean[0] - a.mean[0]);
    return liv.slice(0, 6).map(s => `${s.common} ${s.kind} size=${s.mean[0].toFixed(2)} pop=${s.pop}`).join('\n') + '\nliving ' + w.living;
  });
  console.log(info);
  for (const pick of ['micro', 'big', 'animal']) {
    const ok = await p.evaluate((pick) => {
      const w = app.world;
      let liv = w.species.filter(s => s.pop >= 3);
      if (pick === 'animal') liv = liv.filter(s => s.kind === 'animal');
      liv.sort((a, b) => pick === 'micro' ? a.mean[0] - b.mean[0] : b.mean[0] - a.mean[0]);
      const sp = liv[0]; if (!sp) return 'nenhuma';
      let i = -1; for (let k = 0; k < 4200; k++) if (w.alive[k] && w.asp[k] === sp.id) { i = k; break; }
      app.selectAgent(i);
      const btn = [...document.querySelectorAll('#insp-body button')].find(b => b.textContent === 'Descer até aqui'); btn.click();
      app.deselect();
      return sp.common + ' ' + app.ground.scale.label + ' indiv=' + app.ground.indiv.length + ' ' + app.ground.info({ nightVisible: 0 }).note;
    }, pick);
    console.log(pick, ok);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `/tmp/claude-0/shots/20-ground-${pick}.png` });
  }
  await p.evaluate(() => app.exitGround());
  await p.waitForTimeout(300);
  await p.evaluate(() => { app.openAtlas(); document.querySelector('#atlas-mode [data-m=web]').click(); });
  await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/claude-0/shots/21-web.png' });
  await b.close();
})();
