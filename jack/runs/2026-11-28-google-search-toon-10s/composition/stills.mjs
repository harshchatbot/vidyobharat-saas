import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
const ts = process.argv[2].split(',').map(Number), out = process.argv[3];
const srv = spawn('python3', ['-m', 'http.server', '8772'], { cwd: process.cwd(), stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto('http://localhost:8772/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(800);
for (const t of ts) { await p.evaluate(t => window.__draw(t), t); await p.waitForTimeout(100); await p.screenshot({ path: `${out}/s_${t}.jpg`, type: 'jpeg', quality: 85 }); }
await b.close(); srv.kill();
