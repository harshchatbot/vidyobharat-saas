// JACK QA — DOM probe for HyperFrames-style compositions (index.html exposing window.__draw(t), __D, __FPS).
// Usage: node dom_probe.mjs <composition_dir> <out_dir> [step_s=0.5] [extra_css_file]
// Writes <out_dir>/dom.json and per-sample screenshots: f_<t>.jpg (normal) and b_<t>.jpg (all text hidden, for contrast).
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');

const [comp, out, stepArg, extraCss] = process.argv.slice(2);
const step = Number(stepArg || 0.5);
fs.mkdirSync(out, { recursive: true });
const port = 8800 + Math.floor(Math.random() * 900);
const srv = spawn('python3', [new URL('../../kit/serve.py', import.meta.url).pathname, String(port)], { cwd: comp, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const problems = { console: [], pageerror: [], failed: [] };
page.on('console', m => { if (m.type() === 'error') problems.console.push(m.text()); });
page.on('pageerror', e => problems.pageerror.push(e.message));
page.on('requestfailed', r => problems.failed.push({ url: r.url(), why: r.failure()?.errorText || '' }));
page.on('response', r => { if (r.status() >= 400) problems.failed.push({ url: r.url(), why: 'HTTP ' + r.status() }); });

try {
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  if (extraCss && fs.existsSync(extraCss)) await page.addStyleTag({ content: fs.readFileSync(extraCss, 'utf8') });
  await page.addStyleTag({ content: '.__qa_notext, .__qa_notext *{color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;fill-opacity:1} .__qa_notext svg text{fill-opacity:0!important;stroke-opacity:0!important}' });
  const D = await page.evaluate(() => window.__D);
  const fps = await page.evaluate(() => window.__FPS || 30);
  const fonts = await page.evaluate(() => [...document.fonts].map(f => ({ family: f.family, status: f.status })));
  const brokenImgs = await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));

  const samples = [];
  for (let t = 0; t < D - 0.01; t = Math.round((t + step) * 1000) / 1000) {
    await page.evaluate(t => window.__draw(t), t);
    const data = await page.evaluate(() => {
      const W = 1080, H = 1920;
      const stage = document.getElementById('stage') || document.body;
      const effOpacity = el => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
      const r2 = r => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
      const label = el => el.id ? '#' + el.id : (el.className && typeof el.className === 'string' ? el.tagName.toLowerCase() + '.' + el.className.split(' ')[0] : el.tagName.toLowerCase());
      const pathOf = el => { const p = []; for (let e = el; e && e !== stage && p.length < 4; e = e.parentElement) p.unshift(label(e)); return p.join(' > '); };
      const clipAncestor = el => { for (let e = el.parentElement; e && e !== stage; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflow !== 'visible' || cs.overflowX !== 'visible') return e; } return null; };
      const els = [];
      const charRe = /harsh|bit|char|avatar|hero|mascot|human|person/i;
      for (const el of stage.querySelectorAll('*')) {
        const tag = el.tagName.toLowerCase();
        if (['script', 'style', 'br', 'defs', 'lineargradient', 'radialgradient', 'stop'].includes(tag)) continue;
        const ownText = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
        if (el.hasAttribute('data-decor')) continue;   // the rupee mark printed on a drawn note, not text to read
        const isText = ownText.length > 0 && !(el instanceof SVGElement && tag !== 'text');
        const isChar = !!el.id && charRe.test(el.id) && !(el.parentElement && el.parentElement.closest && el.parentElement.closest('[id]') && charRe.test(el.parentElement.closest('[id]').id));
        const isImg = tag === 'img' || tag === 'image';
        if (!isText && !isChar && !isImg) continue;
        const op = effOpacity(el); if (op < 0.06) continue;
        const br = el.getBoundingClientRect(); if (br.width < 2 || br.height < 2) continue;
        const gEl = el.closest('[id]'); const hasBg = (() => { for (let e = el; e && e !== stage; e = e.parentElement) { const cs = getComputedStyle(e); const m = cs.backgroundColor.match(/[\d.]+/g); if ((m && (m.length < 4 || +m[3] > 0.5) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none') { const r = e.getBoundingClientRect(); return r.width < 1000 || r.height < 1800; } if (e === gEl) break; } return false; })(); const inChar = (() => { for (let e = el.parentElement; e && e !== stage; e = e.parentElement) if (e.id && charRe.test(e.id)) return true; return false; })(); const item = { hasBg, inChar, inScene: !!el.closest('.scene'), path: pathOf(el), id: el.id || null, group: gEl && gEl !== stage ? gEl.id : null, groupPos: gEl ? getComputedStyle(gEl).position : null, kind: isText ? 'text' : isChar ? 'character' : 'image', opacity: +op.toFixed(2), box: r2(br) };
        if (isText) {
          const rng = document.createRange(); rng.selectNodeContents(el);
          const tr = rng.getBoundingClientRect();
          const cs = getComputedStyle(el);
          item.text = ownText.slice(0, 160);
          item.fullText = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 200);
          item.textBox = r2(tr);
          item.fontSize = parseFloat(cs.fontSize);
          item.color = cs.color; item.strokeW = parseFloat(cs.webkitTextStrokeWidth) || 0; item.strokeColor = cs.webkitTextStrokeColor; item.shadowColor = (cs.textShadow.match(/rgba?\([^)]+\)/) || [null])[0]; item.shadow = cs.textShadow !== 'none' || (cs.webkitTextStrokeWidth && parseFloat(cs.webkitTextStrokeWidth) > 0);
          item.overflowX = el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && cs.overflowX !== 'visible';
          const ca = clipAncestor(el);
          if (ca) { const c = ca.getBoundingClientRect(); item.clipBox = r2(c); item.clipBy = label(ca); }
        }
        if (isImg && tag === 'img') item.broken = el.complete && el.naturalWidth === 0;
        els.push(item);
      }
      return els;
    });
    const key = t.toFixed(2);
    await page.screenshot({ path: path.join(out, `f_${key}.jpg`), type: 'jpeg', quality: 85 });
    await page.evaluate(() => (document.getElementById('stage') || document.body).classList.add('__qa_notext'));
    await page.screenshot({ path: path.join(out, `b_${key}.jpg`), type: 'jpeg', quality: 85 });
    await page.evaluate(() => (document.getElementById('stage') || document.body).classList.remove('__qa_notext'));
    samples.push({ t, els: data });
  }
  fs.writeFileSync(path.join(out, 'dom.json'), JSON.stringify({ duration: D, fps, step, fonts, brokenImgs, problems, samples }));
  console.log('probe done', samples.length, 'samples');
} catch (e) {
  fs.writeFileSync(path.join(out, 'dom.json'), JSON.stringify({ error: String(e), problems }));
  console.log('probe error', e.message);
} finally {
  await browser.close(); srv.kill();
}
