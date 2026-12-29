// scarica.cjs W H nome : posa di ogni pezzo e della macchina da presa nei 60 istanti
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , w, h, n, da = 0, a = 60] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5233/?finitura=borgogna'); await p.waitForSelector('html[data-pronto]', { state: 'attached', timeout: 60000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { globalThis.__voglio = 1; }); const out = [];
  for (let k = +da; k < +a; k++) {
    const T = k / 59 * 1.45;
    await p.evaluate((t) => { globalThis.__dato = null; const f = document.querySelector('.film'); scrollTo(0, t / 13.1 * (f.offsetHeight - innerHeight) + 0.01); dispatchEvent(new Event('scroll')); }, T);
    await p.waitForFunction((t) => globalThis.__dato && Math.abs(globalThis.__dato.T - t) < 0.002, T, { timeout: 8000 }).catch(() => console.log('manca', k));
    out.push(await p.evaluate(() => globalThis.__dato));
  }
  fs.writeFileSync(`${__dirname}/bl/pose_${n}${+da || +a < 60 ? '_' + da : ''}.json`, JSON.stringify({ w: +w, h: +h, f: out })); console.log(n, out.filter(Boolean).length); await b.close();
})();
