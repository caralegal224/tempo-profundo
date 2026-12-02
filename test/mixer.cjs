const { chromium, devices } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ ...devices['iPhone 13'] });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.route('**/three.min.js', r => r.fulfill({ path: path.resolve('node_modules/three/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file://' + path.resolve('dist/play.html'));
  await p.waitForTimeout(1200);
  await p.tap('#g-empty');
  await p.waitForTimeout(500);
  await p.tap('#sound-btn');
  await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/claude-0/shots/50-mixer-open.png' });
  const info = await p.evaluate(() => {
    const r = document.querySelector('#sound-btn').getBoundingClientRect(), m = document.querySelector('#mixer').getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { btn: [r.x, r.y, r.width, r.height].map(Math.round), mixer: [m.x, m.y, m.width, m.height].map(Math.round), vh: innerHeight, noBotao: top && (top.id || top.className) };
  });
  console.log(JSON.stringify(info));
  await p.tap('#mixer-x');
  await p.waitForTimeout(300);
  console.log('mixer escondido depois do toque?', await p.evaluate(() => document.querySelector('#mixer').hidden));
  await b.close();
})();
