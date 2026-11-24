// Mede quadros longos do laço principal e quantos nós de áudio são criados por segundo.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.addInitScript(() => {
    window.__nodes = 0;
    const AC = window.AudioContext;
    for (const m of ['createOscillator', 'createBufferSource', 'createGain', 'createBiquadFilter', 'createStereoPanner', 'createWaveShaper']) {
      const orig = AC.prototype[m]; AC.prototype[m] = function (...a) { window.__nodes++; return orig.apply(this, a); };
    }
    window.__long = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(e.duration); }).observe({ entryTypes: ['longtask'] });
  });
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(800);
  await p.click('#g-empty');
  await p.evaluate(() => { app.primordialSoup(); for (let i = 0; i < 1800; i++) app.world.step(); });
  for (const [label, scale, speed] of [['1 Ma ×16', 6, 5], ['100 Ma ×4', 8, 3], ['1 dia ×2', 1, 2]]) {
    await p.evaluate(([sc, sp]) => { app.world.scaleIdx = sc; app.setSpeed(sp); app.map.zoom = 4; app.map.clampView(); window.__nodes = 0; window.__long = []; }, [scale, speed]);
    await p.waitForTimeout(6000);
    const r = await p.evaluate(() => { const l = window.__long; return { nodesPerSec: (window.__nodes / 6).toFixed(0), longTasks: l.length, maxMs: Math.round(Math.max(0, ...l)), over100: l.filter(x => x > 100).length }; });
    console.log(label.padEnd(10), JSON.stringify(r));
  }
  await b.close();
})();
