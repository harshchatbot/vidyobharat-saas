// node render.mjs <outdir> [t1,t2,...]   (no list = every frame)
import { createRequire } from 'module'; const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
import { spawn } from 'child_process';
import fs from 'fs';
const out = process.argv[2]; const list = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8765'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); }); p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 20000 });
await p.evaluate(() => document.fonts.ready);
const D = await p.evaluate(() => window.__D), FPS = await p.evaluate(() => window.__FPS);
const from = Number(process.env.FROM || 0); const times = list ? list.split(',').map(Number) : [...Array(Math.floor(D*FPS)).keys()].filter(i => i >= from).map(i => i/FPS);
let i = list ? 0 : from;
const t0 = Date.now();
for (const t of times) {
  await p.evaluate(t => window.__draw(t), t);
  await p.screenshot({ path: `${out}/${list ? 't' + t.toFixed(2) : String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  if (++i % 150 === 0) console.log(i, '/', times.length, ((Date.now()-t0)/1000).toFixed(0) + 's');
}
await b.close(); srv.kill(); console.log('done', times.length);
