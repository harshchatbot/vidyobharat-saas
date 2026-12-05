// versus: two columns compared (free vs paid, myth vs fact, before vs after). params:
//   left/right: {title, icon, color, items: [{text, at, ok: true|false}]}   at: when the column header appears
export default {
  mount(el, p, api) {
    el.innerHTML = `<div class="abs" style="inset:0;background:linear-gradient(90deg,#2a0f2e 50%,#0f2a2a 50%)"></div>
      <div class="abs" style="left:536px;top:200px;width:8px;height:1300px;background:#fff3"></div>
      <div class="abs" style="left:470px;top:${250 + (api.TAG_SHIFT ?? 0)}px;width:140px;height:140px;border-radius:50%;background:#ffd166;color:#1b1430;font:900 60px/140px Inter;text-align:center;z-index:2">VS</div>`;
    const cols = ['left', 'right'].map((side, ci) => {
      const c = p[side] ?? {}, x = ci ? 560 : 20, col = c.color ?? (ci ? '#5ff2d8' : '#ff8fc7');
      const head = document.createElement('div'); head.className = 'abs';
      head.style.cssText = `left:${x}px;top:430px;width:500px;text-align:center`;
      head.innerHTML = (c.icon ? `<img src="${api.asset('neon', c.icon)}" style="width:220px;height:220px;filter:drop-shadow(0 0 24px ${col}88)">` : '') +
        `<div style="font:900 58px/1.1 Inter;color:${col}">${c.title ?? ''}</div>`;
      el.appendChild(head);
      const items = (c.items ?? []).map((it, i) => {
        const d = document.createElement('div'); d.className = 'abs';
        d.style.cssText = `left:${x + 20}px;top:${780 + i*130}px;width:460px;font:800 40px/1.15 Inter;color:#fff;display:flex;gap:16px;align-items:center`;
        d.innerHTML = `<span style="flex:none;font-size:52px;color:${it.ok === false ? '#ff6b6b' : '#3fbf8f'}">${it.ok === false ? '✗' : '✓'}</span><span>${it.text}</span>`;
        el.appendChild(d); return { d, at: it.at };
      });
      return { head, at: c.at, items };
    });
    return { cols };
  },
  draw(t, w, st, api) {
    st.cols.forEach((c, ci) => {
      const u = c.at ? api.pop(t, c.at) : api.clamp((w.local - ci*.3)/.4);
      c.head.style.opacity = api.clamp(u*1.4); c.head.style.transform = `translateY(${(1 - u)*60}px)`;
      for (const it of c.items) { const v = it.at ? api.pop(t, it.at, .35) : u; it.d.style.opacity = api.clamp(v*1.4); it.d.style.transform = `scale(${.85 + .15*v})`; }
    });
  },
};
