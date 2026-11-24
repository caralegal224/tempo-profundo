const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 880 } });
  const errs = new Set();
  p.on('pageerror', e => errs.add(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error') errs.add(m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.evaluate(() => app.rollPlanet(4));
  await p.click('#g-empty');
  // mundo com animais e plantas terrestres plantados em terra
  const where = await p.evaluate(() => {
    const w = app.world;
    let u = 0.5, v = 0.5; for (let t = 0; t < 9000; t++) { const x = Math.floor(Math.random() * 160), y = 25 + Math.floor(Math.random() * 30); const i = y * 160 + x; if (w.land[i] && w.moist[i] > 0.5) { u = (x + .5) / 160; v = (y + .5) / 80; break; } }
    const G = { size: 0, multi: 1, photo: 2, pred: 4, sapro: 5, motil: 6, sense: 7, armor: 8, topt: 9, ttol: 10, terra: 11, fecund: 12, hue: 14, pattern: 15, limbs: 16, branch: 17, symm: 18, diet: 21 };
    const mk = (f) => { const g = new Float32Array(23).fill(0.1); g[9] = Math.min(1, Math.max(0, (w.temp[Math.floor(v * 80) * 160 + Math.floor(u * 160)] + 40) / 120)); g[10] = 0.8; g[12] = 0.5; g[13] = 0.2; for (const k in f) g[G[k]] = f[k]; return g; };
    w.seed(mk({ photo: 0.9, multi: 0.7, size: 0.2, terra: 0.95, branch: 0.6, motil: 0, hue: 0.3 }), u, v, 40);
    w.seed(mk({ photo: 0.85, multi: 0.9, size: 0.62, terra: 0.95, branch: 0.85, motil: 0, hue: 0.32 }), u, v, 14);
    w.seed(mk({ pred: 0.7, diet: 0.15, multi: 0.85, size: 0.55, terra: 0.95, motil: 0.6, limbs: 0.6, sense: 0.6, symm: 0.9, hue: 0.08, pattern: 0.2 }), u, v, 10);
    w.seed(mk({ pred: 0.6, diet: 0.9, multi: 0.85, size: 0.5, terra: 0.95, motil: 0.7, limbs: 0.9, sense: 0.7, symm: 0.9, armor: 0.7, hue: 0.62, pattern: 0.45 }), u, v, 8);
    for (let i = 0; i < 30; i++) w.step(); app.togglePause();
    app.enterGround(u, v, 2);
    return [u, v];
  });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: '/tmp/claude-0/shots/40-ground-orbit.png' });
  await p.click('#gh-walk');
  await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/claude-0/shots/41-ground-walk.png' });
  await p.keyboard.down('w'); await p.waitForTimeout(3500); await p.keyboard.up('w');
  const box = await p.locator('#cground').boundingBox();
  await p.mouse.move(box.x + 700, box.y + 450); await p.mouse.down(); await p.mouse.move(box.x + 500, box.y + 470, { steps: 8 }); await p.mouse.up();
  await p.waitForTimeout(800);
  console.log(await p.evaluate(() => `jogador ${app.ground.player.x.toFixed(1)},${app.ground.player.z.toFixed(1)} centro ${app.ground.center.x},${app.ground.center.z} indiv ${app.ground.indiv.length} tapete ${JSON.stringify(app.ground.carpet)}`));
  await p.screenshot({ path: '/tmp/claude-0/shots/42-ground-walked.png' });
  await p.evaluate(() => { app.toggleWalk(false); app.ground.setScale(3); app.buildGroundScales(); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: '/tmp/claude-0/shots/43-ground-paisagem.png' });
  console.log([...errs].join('\n') || 'sem erros');
  await b.close();
})();
