const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.click('#g-empty');
  const r = await p.evaluate(() => {
    const w = app.world, T = w.tect, out = {};
    app.primordialSoup(); for (let i = 0; i < 300; i++) w.step();
    for (let k = 0; k < 3; k++) {
      let t = performance.now(); T.startJob(4); out.start = performance.now() - t;
      t = performance.now(); const J = T.job; T.finish = T.finish; // trabalho sem o final
      const fin = T.finish.bind(T); let tf = 0; T.finish = () => { const a = performance.now(); fin(); tf = performance.now() - a; };
      while (!T.work(1000)); out.work = performance.now() - t - tf; out.finish = tf; T.finish = fin;
      t = performance.now(); w.rebuildGrid(); out.rebuildGrid = performance.now() - t;
      t = performance.now(); T.identifyContinents(false); out.continents = performance.now() - t;
      t = performance.now(); app.painter.paintBase(); out.paintBase = performance.now() - t;
      t = performance.now(); app.painter.compose(true); out.compose = performance.now() - t;
      t = performance.now(); w.snapshot(); out.snapshot = performance.now() - t;
    }
    for (const k in out) out[k] = Math.round(out[k]);
    return out;
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
