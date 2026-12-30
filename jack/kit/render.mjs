// node render.mjs <composition dir> <out dir> [t1,t2,...]
// A list entry "cover" renders the designed cover (put it last: it hides the captions).
// No list: every frame, split across WORKERS processes (env WORKER / WORKERS / PORT). Frames are <out>/00000.jpg ...
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const [dir, out, list] = process.argv.slice(2);
const W = Number(process.env.WORKER || 0), WS = Number(process.env.WORKERS || 1), PORT = Number(process.env.PORT || 8765);
fs.mkdirSync(out, { recursive: true });
const srv = spawn('python3', [new URL('./serve.py', import.meta.url).pathname, String(PORT)], { cwd: dir, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
let code = 0;
try {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', m => { if (m.type() === 'error') { console.log('console:', m.text()); } });
  p.on('pageerror', e => { console.log('pageerror:', e.message); code = 3; });
  await p.goto(`http://127.0.0.1:${PORT}/index.html`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 60000 });
  const bad = await p.evaluate(() => window.__check ? window.__check() : []);
  if (bad.length) { console.log('integrity: ' + bad.join(' | ')); code = 4; }   // broken character: fail the render
  const D = await p.evaluate(() => window.__D), FPS = await p.evaluate(() => window.__FPS);
  const N = Math.floor(D*FPS);
  const jobs = list ? list.split(',').map(t => t === 'cover' ? ['cover', 'cover'] : [Number(t), `t${Number(t).toFixed(2)}`])
    : [...Array(N).keys()].filter(i => i % WS === W).map(i => [i/FPS, String(i).padStart(5, '0')]);
  const t0 = Date.now();
  let k = 0;
  for (const [t, name] of jobs) {
    await p.evaluate(t => t === 'cover' ? window.__cover() : window.__draw(t), t);
    await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 90 });
    if (++k % 200 === 0) console.log(`worker ${W}: ${k}/${jobs.length} ${((Date.now() - t0)/1000).toFixed(0)}s`);
  }
  await b.close();
} catch (e) { console.error(e); code = 1; }
srv.kill();
process.exit(code);
