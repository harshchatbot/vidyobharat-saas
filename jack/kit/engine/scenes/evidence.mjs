// evidence: detective board. Photos, objects and notes get pinned one by one, red string joins them, then a stamp lands.
// Best for scams, "kisne kiya", myth busting, how a trick works. params:
//   title: "Case #27"   cards (2-5): [{who | object | icon, object_text, mood, label, at, x, y}]   links: [[0,1],...] (default chain)
//   stamp: {text: "SCAM!", at, color}
const SPOT = { 2: [[290, 620], [760, 960]], 3: [[270, 590], [770, 720], [330, 1080]], 4: [[270, 590], [770, 620], [280, 1060], [740, 1110]],
  5: [[230, 590], [560, 700], [840, 500], [270, 1090], [720, 1110]] };
export default {
  companion: { x: 850, y: 1180 },
  mount(el, p, api) {
    const cards = p.cards ?? [], spots = SPOT[Math.min(5, Math.max(2, cards.length))], sh = api.TAG_SHIFT ?? 0, W = 300;
    el.innerHTML = `<div class="abs" style="inset:-60px;background:#a8743f"></div>
      <div class="abs" style="inset:-60px;background:radial-gradient(#7d5129 2px,transparent 3px) 0 0/34px 30px,radial-gradient(#c8935a 2px,transparent 3px) 15px 13px/26px 38px;opacity:.6"></div>
      <div class="abs" style="inset:0;background:radial-gradient(circle at 50% 42%,#0000 35%,#1a0d05cc 100%)"></div>
      ${p.title ? `<div class="abs" style="left:60px;top:${sh ? 325 : 230}px;background:#fff7d6;color:#1b1430;font:900 50px/1 Inter;padding:18px 28px;transform:rotate(-2deg);box-shadow:0 8px 14px #0006">${p.title}</div>` : ''}`;
    const items = cards.map((c, i) => {
      const x = c.x ?? spots[i][0], y = (c.y ?? spots[i][1]) + (c.y ? 0 : sh), rot = [-5, 4, 3, -4, 5][i % 5];
      const d = document.createElement('div'); d.className = 'abs';
      d.style.cssText = `left:${x - W/2}px;top:${y - 170}px;width:${W}px;background:#fffdf6;padding:16px 16px 18px;box-shadow:0 16px 26px #0007;transform-origin:50% 0`;
      const pic = c.who ? api.bust(c.who, c.mood ?? 'neutral', 268, 250) : c.object ? `<div style="width:220px;height:220px;margin:15px auto">${api.obj(c.object, { text: c.object_text })}</div>`
        : `<img src="${api.asset('neon', c.icon ?? 'phone')}" style="width:220px;height:220px;margin:15px auto;display:block">`;
      d.innerHTML = `<div style="height:250px;overflow:hidden;background:${c.icon ? '#1d2447' : ['#ffe2b8', '#cfe8f5', '#f6cfd6', '#d6efcf', '#e3d6f7'][i % 5]}">${pic}</div>
        <div style="font:900 ${Math.min(38, 520/Math.max(8, (c.label ?? '').length/ (c.label?.length > 16 ? 2 : 1)))}px/1.08 Inter;color:#1b1430;text-align:center;padding-top:14px">${c.label ?? ''}</div>
        <div class="abs" style="left:${W/2 - 18}px;top:-16px;width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#d3182f 60%);box-shadow:0 6px 6px #0006"></div>`;
      el.appendChild(d); return { d, x, y: y - 168, rot, at: c.at };
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1080 1920'); svg.setAttribute('class', 'abs'); svg.style.cssText = 'inset:0;width:1080px;height:1920px;pointer-events:none;filter:drop-shadow(0 6px 3px #0007)';
    const strings = (p.links ?? items.slice(1).map((_, i) => [i, i + 1])).filter(([a, b]) => items[a] && items[b]).map(([a, b]) => {
      const A = items[a], B = items[b], ln = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      ln.setAttribute('d', `M${A.x} ${A.y} Q${(A.x + B.x)/2} ${(A.y + B.y)/2 + 50} ${B.x} ${B.y}`);
      for (const [k, v] of [['fill', 'none'], ['stroke', '#e01e37'], ['stroke-width', 9], ['pathLength', 1], ['stroke-dasharray', 1], ['stroke-linecap', 'round']]) ln.setAttribute(k, v);
      svg.appendChild(ln); return { ln, a, b };
    });
    el.appendChild(svg);
    let stamp = null;
    if (p.stamp) { stamp = document.createElement('div'); stamp.className = 'abs'; const col = p.stamp.color ?? '#d3182f';
      stamp.style.cssText = `left:0;right:0;top:${770 + sh}px;text-align:center;opacity:0`;
      stamp.innerHTML = `<span style="display:inline-block;color:${col};border:14px solid ${col};border-radius:26px;padding:16px 44px;font:900 ${Math.min(150, 1150/p.stamp.text.length)}px/1 Inter;background:#fffdf6;box-shadow:0 20px 40px #0008">${p.stamp.text}</span>`;
      el.appendChild(stamp); }
    return { items, strings, stamp, sAt: p.stamp?.at };
  },
  draw(t, w, st, api) {
    const v = st.items.map((c, i) => c.at !== undefined ? api.pop(t, c.at, .3, api.ease.out) : api.clamp((w.local - .2 - i*.35)/.3));
    st.items.forEach((c, i) => { c.d.style.opacity = api.clamp(v[i]*3); c.d.style.transform = `rotate(${c.rot + (1 - v[i])*22 + Math.sin(t*1.7 + i*2)*.8}deg) scale(${1.7 - .7*v[i]})`; });
    for (const s of st.strings) { const at = Math.max(...[s.a, s.b].map(k => st.items[k].at !== undefined ? api.T(st.items[k].at) : w.t0 + .2 + k*.35));
      const u = api.ease.inOut(api.clamp((t - at - .25)/.45)); s.ln.setAttribute('stroke-dashoffset', 1 - u); s.ln.setAttribute('opacity', u > 0 ? 1 : 0); }
    if (st.stamp) { const u = api.clamp((t - api.T(st.sAt))/.14); st.stamp.style.opacity = u > 0 ? 1 : 0; st.stamp.style.transform = `rotate(-9deg) scale(${2.6 - 1.6*api.ease.out(u)})`; }
  },
};
