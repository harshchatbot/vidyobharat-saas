// node render10.mjs <outdir> <from_s> <to_s> [dsf]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import fs from 'fs';
const [out, A, B, dsf = 1] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5] || 1)];
fs.mkdirSync(out, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8771'], { cwd: process.cwd(), stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: dsf });
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto('http://localhost:8771/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
await p.evaluate(() => document.fonts.ready);
const FPS = await p.evaluate(() => window.__FPS);
const n = Math.round((B - A) * FPS);
for (let i = 0; i < n; i++) { const t = A + i / FPS; await p.evaluate(t => window.__draw(t), t); await p.waitForTimeout(i === 0 ? 400 : 0);
  await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
await b.close(); srv.kill(); console.log('done', n);
