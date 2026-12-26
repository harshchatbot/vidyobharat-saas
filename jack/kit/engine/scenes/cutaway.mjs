// cutaway: isometric building sliced open (bank, server, post office, phone). Floors light up one by one and a glowing
// packet climbs or drops through them. Best for "what happens inside a system". params:
//   title   floors (2-4, top to bottom): [{label, icon | object, object_text, at}]   dir: down | up   packet: "₹" | "📷" (text on the ball)
export default {
  companion: { x: 850, y: 390 },
  mount(el, p, api) {
    const fl = p.floors ?? [], n = Math.max(1, fl.length), sh = api.TAG_SHIFT ?? 0, top = 430 + sh, H = Math.min(270, (1340 - top)/n), cx = 420;
    const hw = 330, d = 78, cols = ['#ff8fa3', '#ffd166', '#5ff2d8', '#a78bfa'];
    const floor = (i, y) => { const c = cols[i % 4], h = H - 30;
      return `<g class="fl"><path d="M${cx - hw} ${y + d} L${cx} ${y} V${y + h} L${cx - hw} ${y + d + h}Z" fill="${c}" opacity=".5"/><path d="M${cx} ${y} L${cx + hw} ${y + d} V${y + d + h} L${cx} ${y + h}Z" fill="${c}" opacity=".32"/>
        <path d="M${cx - hw} ${y + d + h} L${cx} ${y + h} L${cx + hw} ${y + d + h} L${cx} ${y + 2*d + h}Z" fill="${c}"/><path d="M${cx - hw} ${y + d + h} L${cx} ${y + 2*d + h} L${cx + hw} ${y + d + h} v22 L${cx} ${y + 2*d + h + 22} L${cx - hw} ${y + d + h + 22}Z" fill="#1b1430" opacity=".55"/>
        <path d="M${cx - hw} ${y + d} L${cx} ${y} L${cx + hw} ${y + d}" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/></g>`; };
    el.innerHTML = `<div class="abs" style="inset:-60px;background:radial-gradient(circle at 40% 45%,#33418f,#11152f)"></div>
      <div class="abs" style="inset:0;background:linear-gradient(#fff1 2px,transparent 2px) 0 0/90px 90px,linear-gradient(90deg,#fff1 2px,transparent 2px) 0 0/90px 90px"></div>
      ${p.title ? `<div class="ttl" style="top:${240 + sh}px;font-size:${Math.min(76, 1650/p.title.length)}px">${p.title}</div>` : ''}
      <svg class="abs" viewBox="0 0 1080 1920" style="inset:0;width:1080px;height:1920px">${fl.map((_, i) => floor(i, top - 20 + i*H)).reverse().join('')}</svg>`;
    const gs = [...el.querySelectorAll('.fl')].reverse();
    const rows = fl.map((f, i) => {
      const y = top - 20 + i*H, ic = document.createElement('div'), lb = document.createElement('div'); ic.className = lb.className = 'abs';
      const s = Math.min(170, H - 70); ic.style.cssText = `left:${cx - s/2}px;top:${y + H/2 - s/2 + 25}px;width:${s}px;height:${s}px;filter:drop-shadow(0 10px 6px #0006)`;
      ic.innerHTML = f.object ? api.obj(f.object, { text: f.object_text }) : `<img src="${api.asset('neon', f.icon ?? 'server')}" style="width:100%">`;
      lb.style.cssText = `left:${cx + 150}px;top:${y + H/2 - 20}px;max-width:${y > 1000 ? 360 : 440}px;background:#fffdf6;color:#1b1430;border-radius:18px;padding:12px 20px;font:900 ${Math.min(42, 700/Math.max(1, f.label.length))}px/1.12 Inter;box-shadow:0 10px 0 #0004;white-space:nowrap`;
      lb.textContent = f.label; el.appendChild(ic); el.appendChild(lb);
      return { g: gs[i], ic, lb, at: f.at, y: y + H/2 + 60 };
    });
    const ball = document.createElement('div'); ball.className = 'abs'; ball.style.cssText = `left:${cx - 230}px;top:-45px;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffd166 45%,#ff9f1c);box-shadow:0 0 50px #ffd166;font:900 52px/90px Inter;color:#1b1430;text-align:center`;
    ball.textContent = p.packet ?? '₹'; el.appendChild(ball);
    return { rows, ball };
  },
  draw(t, w, st, api, sc) {
    const up = sc.params.dir === 'up', order = up ? [...st.rows].reverse() : st.rows, ats = order.map((r, i) => r.at !== undefined ? api.T(r.at) : w.t0 + .3 + i*(w.t1 - w.t0 - .6)/order.length);
    order.forEach((r, i) => { const u = api.clamp((t - ats[i])/.35), e = api.ease.back(u);
      r.g.setAttribute('opacity', .22 + .78*u); r.ic.style.opacity = .25 + .75*u; r.ic.style.transform = `scale(${.75 + .25*e})`; r.lb.style.opacity = u; r.lb.style.transform = `translateX(${(1 - u)*90}px)`; });
    let y = order[0]?.y ?? 0;
    for (let i = 1; i < order.length; i++) y = api.lerp(y, order[i].y, api.ease.inOut(api.clamp((t - ats[i] + .3)/.45)));
    st.ball.style.transform = `translateY(${y + Math.sin(t*8)*6}px)`; st.ball.style.opacity = api.clamp((t - w.t0)/.3);
  },
};
