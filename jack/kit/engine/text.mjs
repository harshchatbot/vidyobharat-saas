// Animated text (user, 27 Dec 2026: "Sona Test Centre text should come like an animation"). Titles, shop signs and
// line pops are split into letters; every letter is drawn from the clock, so frames stay repeatable.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const back = u => { const c = 1.9; return 1 + (c + 1)*(u - 1)**3 + c*(u - 1)**2; };
const seg = globalThis.Intl?.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
export const letters = s => seg ? [...seg.segment(s)].map(x => x.segment) : Array.from(s);   // keeps emoji and Hindi vowel signs whole
export const TEXT_STYLES = ['drop', 'type', 'wave', 'flip', 'rise'];

/** Wrap every letter below `el` in a span (words stay together when a line wraps). Returns the spans. */
export function split(el) {
  const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    if (!n.data.trim()) continue;
    const f = document.createDocumentFragment();
    for (const w of n.data.split(/(\s+)/)) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(' ')); continue; }
      const word = document.createElement('span'); word.style.cssText = 'display:inline-block;white-space:nowrap';
      for (const ch of letters(w)) { const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = ch; word.appendChild(s); out.push(s); }
      f.appendChild(word);
    }
    n.replaceWith(f);
  }
  return out;
}
/** Letters come in one after another from `at`; a small life stays in them afterwards. */
export function animate(spans, t, at, style) {
  const n = spans.length, step = Math.min(.045, .7/Math.max(1, n));
  spans.forEach((s, i) => {
    const k = clamp((t - at - i*step)/(style === 'type' ? .01 : .32)), e = back(k), w = Math.sin(t*4 - i*.55);
    s.style.opacity = style === 'type' ? (k > 0 ? 1 : 0) : clamp(k*3);
    s.style.transform = { drop: `translateY(${(1 - e)*-130}px) rotate(${(1 - k)*(i % 2 ? 24 : -24)}deg)`, type: `scale(${k > 0 ? 1 + .35*clamp(1 - (t - at - i*step)/.12) : 1})`,
      wave: `translateY(${(1 - e)*70 + (k >= 1 ? 5*w : 0)}px)`, flip: `perspective(500px) rotateX(${(1 - e)*-100}deg)`, rise: `translateY(${(1 - e)*90}px) scale(${.5 + .5*e})` }[style] ?? '';
  });
}
/** A shop sign on two ropes: drops in, swings, then its bulbs and letters light up one by one. */
export function signHtml({ text, y = 300, color = '#1f3b2c' }) {
  const s = String(text), px = Math.min(76, 1180/Math.max(8, s.length));
  return `<div class="abs sign" style="left:0;right:0;top:${y}px;transform-origin:50% -260px;text-align:center"><div style="position:absolute;left:300px;top:-400px;width:10px;height:410px;background:#5a3a22"></div><div style="position:absolute;right:300px;top:-400px;width:10px;height:410px;background:#5a3a22"></div>
    <div style="position:relative;display:inline-block;padding:26px 44px;border-radius:22px;background:${color};border:9px solid #c9a46a;box-shadow:0 14px 0 #0005,0 0 0 6px #1b1430"><div class="sgt" style="font:900 ${px}px/1.1 Inter;color:#fff7d6;white-space:nowrap">${s}</div>
    <div class="bulbs" style="position:absolute;inset:-5px">${Array.from({ length: 22 }, (_, i) => { const k = i/11, top = i < 11; return `<i style="position:absolute;left:${(top ? k : k - 1)*98 + .5}%;${top ? 'top:-4px' : 'bottom:-4px'};width:13px;height:13px;border-radius:50%;background:#ffd166"></i>`; }).join('')}</div></div></div>`;
}
export function drawSign(el, st, t, at) {
  const u = clamp((t - at)/.4), age = Math.max(0, t - at - .3), swing = Math.sin(age*6.5)*7*Math.exp(-age*1.7) + .5*Math.sin(t*1.3);
  el.style.transform = `translateY(${-(1 - u*u*(3 - 2*u))*820}px) rotate(${swing}deg)`;
  st.letters.forEach((s, i) => { const k = clamp((t - at - .4 - i*.05)/.12), buzz = k > 0 && k < 1 ? .5 + .5*Math.sin(t*90) : 1;
    s.style.opacity = .16 + .84*k*buzz; s.style.textShadow = k > 0 ? `0 0 ${18*k + 5*Math.sin(t*3 + i)}px #ffd166` : 'none'; s.style.transform = `scale(${1 + .3*k*(1 - k)*4})`; });
  st.bulbs.forEach((b, i) => { const on = u >= 1 && (Math.floor(t*6) + i) % 3 !== 0; b.style.opacity = on ? 1 : .35; b.style.boxShadow = on ? '0 0 14px #ffd166' : 'none'; });
}
/** Words slammed on the picture on one line ("pop": {text, at, style: slam | stamp | burst, y, color}). */
export function mountPop(host, p) {
  const el = document.createElement('div'); el.className = 'abs pop';
  const px = Math.min(168, 1500/Math.max(5, letters(p.text).length)), col = p.color ?? '#ffd166';
  el.style.cssText = `left:40px;right:40px;top:${p.y ?? 330}px;text-align:center;opacity:0;font:900 ${px}px/1.05 Inter;color:${col};-webkit-text-stroke:${Math.max(12, px*.14)}px #1b1430;paint-order:stroke fill;filter:drop-shadow(0 12px 0 #0006);white-space:nowrap`;
  el.innerHTML = (p.style === 'burst' ? `<svg viewBox="-300 -160 600 320" style="position:absolute;left:50%;top:50%;width:900px;height:480px;transform:translate(-50%,-50%);z-index:-1"><polygon points="${Array.from({ length: 28 }, (_, i) => { const a = i*Math.PI/14, r = i % 2 ? .74 : 1; return `${(Math.cos(a)*280*r).toFixed(0)},${(Math.sin(a)*145*r).toFixed(0)}`; }).join(' ')}" fill="#d7263d" stroke="#1b1430" stroke-width="10"/></svg>` : '') + `<span class="pt" style="display:inline-block;${p.style === 'stamp' ? `border:14px solid ${col};border-radius:24px;padding:4px 34px;outline:7px solid #1b1430` : ''}"></span>`;
  el.querySelector('.pt').textContent = p.text; host.appendChild(el);
  return { el, letters: p.style === 'burst' ? split(el.querySelector('.pt')) : [] };
}
export function drawPop(st, t, at, until, style = 'slam') {
  const on = t >= at && t < until + .2;
  st.el.style.opacity = on ? 1 - clamp((t - until)/.2) : 0;
  if (!on) return;
  const k = clamp((t - at)/.16), hit = Math.exp(-Math.max(0, t - at - .16)*9)*Math.sin((t - at)*60)*(k >= 1 ? 1 : 0);
  st.el.style.transform = `translate(${10*hit}px,${7*hit}px) rotate(${(style === 'stamp' ? -9 : -3) + 1.2*Math.sin(t*2.2)}deg) scale(${(3 - 2*k*k) + .025*Math.sin(t*5)})`;
  st.letters.forEach((s, i) => { s.style.transform = `translateY(${7*Math.sin(t*9 - i*.7)}px)`; });
}
