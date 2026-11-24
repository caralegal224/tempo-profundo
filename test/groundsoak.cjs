const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = new Set();
  p.on('pageerror', e => errs.add(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error') errs.add(m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.click('#g-empty');
  await p.evaluate(() => { app.primordialSoup(); for (let i = 0; i < 1500; i++) app.world.step(); app.setSpeed(4); });
  for (let k = 0; k < 16; k++) {
    await p.evaluate((k) => {
      if (k % 4 === 0) { app.setView('ground'); app.executePending(Math.random(), 0.2 + Math.random() * 0.6); }
      else if (k % 4 === 3) app.exitGround();
      else { app.ground.setScale(k % 4); app.buildGroundScales(); }
    }, k);
    await p.waitForTimeout(900);
    if (k === 5) {
      const box = await p.locator('#cground').boundingBox();
      await p.mouse.move(box.x + 600, box.y + 400); await p.mouse.down(); await p.mouse.move(box.x + 700, box.y + 380, { steps: 5 }); await p.mouse.up();
      await p.mouse.click(box.x + 640, box.y + 420);
    }
  }
  console.log(await p.evaluate(() => `view=${app.view} indiv=${app.ground.indiv.length} steps=${app.world.stepN}`));
  console.log([...errs].join('\n') || 'sem erros');
  await b.close();
})();
