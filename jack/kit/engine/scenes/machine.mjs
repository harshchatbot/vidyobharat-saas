// machine: "inside the machine" world: neon fibre/circuit backdrop, glowing nodes that appear on cue and
// data packets flowing between them. Bit usually stands here as the guide (add "bit" to the scene cast).
// params:
//   fx: fibre | circuit | both       hue: 190 (teal) | 45 (gold) | 300 (pink)
//   title: {text, at}                top chip
//   nodes: [{icon, label, at, x, y, size}]   neon-glass ids; x/y default to a zig-zag layout
//   links: [[0,1], [1,2]]            packets run along these after both ends are visible (default: chain)
import { drawFibre, drawCircuit } from '../fx/wire_fx.mjs';
export default {
  mount(el, p, api) {
    el.innerHTML = `<canvas width="1080" height="1920" class="abs" style="inset:0;background:#05070f"></canvas>
      <svg class="abs links" viewBox="0 0 1080 1920" style="inset:0;width:1080px;height:1920px"></svg>
      <div class="nodes"></div>
      ${p.title ? `<div class="abs chip ttlc" style="left:50%;top:${240 + (api.TAG_SHIFT ?? 0)}px;transform:translateX(-50%);border-color:#5ff2d8">${p.title.text}</div>` : ''}`;
    const n = (p.nodes ?? []).length;
    const nodes = (p.nodes ?? []).map((nd, i) => {
      const x = nd.x ?? (n <= 2 ? 300 + i*480 : i % 2 ? 760 : 320), y = nd.y ?? (n <= 2 ? 820 : 470 + i*(780/Math.max(1, n - 1)));
      const size = nd.size ?? (n > 4 ? 190 : 230);
      const d = document.createElement('div'); d.className = 'abs';
      d.style.cssText = `left:${x - size/2}px;top:${y - size/2}px;width:${size}px;height:${size}px;filter:drop-shadow(0 0 26px #5ff2d8aa)`;
      d.innerHTML = `<img src="${api.asset('neon', nd.icon)}" style="width:${size}px;height:${size}px">` +
        (nd.label ? `<div class="lbl" style="left:${size/2}px;top:${size + 6}px">${nd.label}</div>` : '');
      el.querySelector('.nodes').appendChild(d);
      return { d, x, y, at: nd.at };
    });
    const links = p.links ?? nodes.slice(1).map((_, i) => [i, i + 1]);
    const svg = el.querySelector('.links');
    const paths = links.map(([a, b]) => {
      const A = nodes[a], B = nodes[b]; if (!A || !B) return null;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const mx = (A.x + B.x)/2 + (A.y === B.y ? 0 : 60);
      line.setAttribute('d', `M${A.x} ${A.y} Q${mx} ${(A.y + B.y)/2} ${B.x} ${B.y}`);
      line.setAttribute('stroke', '#5ff2d8'); line.setAttribute('stroke-width', '6'); line.setAttribute('fill', 'none');
      line.setAttribute('stroke-dasharray', '14 12'); svg.appendChild(line);
      const dots = [0, 1, 2].map(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('r', '13'); c.setAttribute('fill', '#ffd166'); svg.appendChild(c); return c; });
      return { line, dots, A, B, len: line.getTotalLength() };
    }).filter(Boolean);
    return { ctx: el.querySelector('canvas').getContext('2d'), nodes, paths, fx: p.fx ?? 'fibre', hue: p.hue ?? 190,
      ttl: el.querySelector('.ttlc'), ttlAt: p.title?.at };
  },
  draw(t, w, st, api) {
    const { ctx } = st;
    ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, 1080, 1920);
    if (st.fx !== 'circuit') drawFibre(ctx, t, { hue: st.hue, focus: .8 });
    if (st.fx === 'circuit' || st.fx === 'both') { ctx.globalAlpha = st.fx === 'both' ? .45 : 1; drawCircuit(ctx, t, { hue: st.fx === 'both' ? 45 : st.hue }); ctx.globalAlpha = 1; }
    ctx.fillStyle = 'rgba(5,7,15,.5)'; ctx.fillRect(0, 0, 1080, 1920);
    const vis = st.nodes.map(nd => nd.at ? api.pop(t, nd.at, .5) : api.clamp(w.local/.5));
    st.nodes.forEach((nd, i) => { nd.d.style.opacity = api.clamp(vis[i]*1.4); nd.d.style.transform = `scale(${.5 + .5*vis[i]}) translateY(${Math.sin(t*2.2 + i)*6}px)`; });
    for (const pth of st.paths) {
      const ia = st.nodes.indexOf(pth.A), ib = st.nodes.indexOf(pth.B), on = Math.min(vis[ia], vis[ib]);
      pth.line.setAttribute('opacity', api.clamp(on)); pth.line.setAttribute('stroke-dashoffset', String(-t*60));
      pth.dots.forEach((c, k) => { const f = ((t*.6 + k/3) % 1); const pt = pth.line.getPointAtLength(f*pth.len);
        c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('opacity', on > .9 ? 1 : 0); });
    }
    if (st.ttl) { const u = st.ttlAt ? api.pop(t, st.ttlAt) : 1; st.ttl.style.opacity = u; }
  },
};
