// node cover.mjs <t> <out.jpg> : composition frame + cover title overlay
import { createRequire } from 'module'; const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
import { spawn } from 'child_process';
const [t, out] = [Number(process.argv[2]), process.argv[3]];
const srv = spawn('python3', ['-m', 'http.server', '8766'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.__ready);
await p.evaluate(() => document.fonts.ready);
await p.evaluate(t => { window.__draw(t); document.getElementById('cap').innerHTML = ''; document.getElementById('who').innerHTML = '';
  window.__bit(t, { mood: 'grin', wave: true, look: [7, 3], talk: .3 }); Object.assign(document.getElementById('bit').style, { left: '20px', top: '700px', transform: 'scale(1.15)' });
  for (const id of ['noNet','clock','sticky']) document.getElementById(id).style.opacity = 0;
  const g = document.createElement('div'); g.style.cssText='position:absolute;left:0;right:0;top:0;height:900px;background:linear-gradient(#000a,#0000);z-index:8'; document.getElementById('stage').appendChild(g);
  const c = document.createElement('div'); c.style.cssText='position:absolute;left:0;right:0;top:1330px;text-align:center;z-index:9'; c.innerHTML='<span style="display:inline-block;padding:22px 40px;border-radius:40px;background:#0d1117;border:5px solid #ffd166;font:900 64px/1 Inter;color:#fff">🦙 Ollama <span style="color:#ffd166">· 188K ★</span></span>'; document.getElementById('stage').appendChild(c);
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;right:0;top:210px;text-align:center;z-index:9';
  d.innerHTML = `<div style="display:inline-block;padding:14px 30px;border-radius:999px;background:linear-gradient(90deg,#ffd166,#ff8a5c);font:900 44px/1 Inter;color:#1d1433">⭐ GITHUB REPO OF THE WEEK</div>
   <div style="margin-top:34px;font:900 118px/1.02 Inter;color:#fff;text-shadow:0 8px 0 #2e2252,0 0 40px #000a;letter-spacing:-.02em">AI chalao<br><span style="color:#ffd166">BINA INTERNET</span><br>FREE mein 🦙</div>`;
  document.getElementById('stage').appendChild(d); }, t);
await p.screenshot({ path: out, type: 'jpeg', quality: 92 }); await b.close(); srv.kill();
