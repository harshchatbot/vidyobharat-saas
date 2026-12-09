// steps: 2-5 step explainer, one chip per step revealed on cue, joined by arrows. params:
//   title: "UPI payment ka safar"   steps: [{icon, label, at}]   bg: css background
export default {
  mount(el, p, api) {
    const shift = api.TAG_SHIFT ?? 0, top0 = 400 + shift;   // pinned topic tag: title + rows move down, rows get tighter
    const steps = p.steps ?? [], n = steps.length, gap = Math.min(250, (1400 - top0)/Math.max(1, n));
    el.innerHTML = `<div class="abs" style="inset:0;background:${p.bg ?? 'linear-gradient(#141b3d,#2b1d4f)'}"></div>
      ${p.title ? `<div class="ttl" style="top:${230 + shift}px;font-size:70px">${p.title}</div>` : ''}<div class="st"></div>`;
    const box = el.querySelector('.st');
    const rows = steps.map((s, i) => {
      const y = top0 + i*gap;
      const d = document.createElement('div'); d.className = 'abs';
      d.style.cssText = `left:110px;top:${y}px;width:860px;height:${gap - 50}px;display:flex;align-items:center;gap:30px;
        background:#ffffff14;border:4px solid #5ff2d8;border-radius:36px;padding:0 30px`;
      d.innerHTML = `<div style="flex:none;width:70px;height:70px;border-radius:50%;background:#ffd166;color:#1b1430;font:900 44px/70px Inter;text-align:center">${i + 1}</div>` +
        (s.icon ? `<img src="${api.asset('neon', s.icon)}" style="flex:none;width:${gap - 80}px;height:${gap - 80}px">` : '') +
        `<div style="font:900 46px/1.1 Inter;color:#fff">${s.label}</div>`;
      box.appendChild(d);
      let arrow = null;
      if (i < n - 1) { arrow = document.createElement('div'); arrow.className = 'abs';
        arrow.style.cssText = `left:520px;top:${y + gap - 54}px;font:900 46px/1 Inter;color:#ffd166`; arrow.textContent = '▼'; box.appendChild(arrow); }
      return { d, arrow, at: s.at };
    });
    return { rows };
  },
  draw(t, w, st, api) {
    st.rows.forEach((r, i) => {
      const u = r.at ? api.pop(t, r.at, .4) : api.clamp((w.local - i*.4)/.4);
      r.d.style.opacity = api.clamp(u*1.4); r.d.style.transform = `translateX(${(1 - u)*-120}px)`;
      const next = st.rows[i + 1]; if (r.arrow) r.arrow.style.opacity = next ? api.clamp(next.at ? api.pop(t, next.at, .3) : 1) : 0;
    });
  },
};
