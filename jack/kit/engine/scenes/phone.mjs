// phone: a big phone with an app screen; items appear one by one. params:
//   app: chat | search | list | alert     title: header text     bg: css background behind the phone
//   items: [{text, at, kind: in|out|card|alert|result, icon}]   icon = neon-glass id
export default {
  companion: { x: 860, y: 1180 },
  mount(el, p, api) {
    const head = { chat: '💬 ', search: '🔍 ', list: '', alert: '⚠️ ' }[p.app ?? 'list'] ?? '';
    el.innerHTML = `
      <div class="abs" style="inset:0;background:${p.bg ?? 'radial-gradient(circle at 50% 40%,#ffd6a5,#b98ad8)'}"></div>
      <div class="abs ph" style="left:150px;top:230px;width:780px;height:1180px;border-radius:84px;background:#221a33;padding:24px;box-shadow:0 40px 80px #0007">
        <div class="abs scr" style="left:24px;top:24px;right:24px;bottom:24px;border-radius:64px;background:#eef2f5;overflow:hidden">
          <div class="abs" style="left:0;right:0;top:0;height:150px;background:#fff;box-shadow:0 4px 18px #0001;padding:62px 46px 0;font:800 42px/1 Inter;color:#202124;white-space:nowrap;overflow:hidden">${head}${p.title ?? ''}</div>
          <div class="abs items" style="left:30px;right:30px;top:180px;bottom:30px"></div>
        </div></div>`;
    const box = el.querySelector('.items');
    let y = 0;
    const items = (p.items ?? []).map(it => {
      const d = document.createElement('div'); d.className = 'abs';
      const kind = it.kind ?? (p.app === 'chat' ? 'in' : 'card');
      const isOut = kind === 'out';
      const bg = { in: '#fff', out: '#d9fdd3', card: '#fff', alert: '#ffe1e1', result: '#fff' }[kind] ?? '#fff';
      const col = kind === 'alert' ? '#c62828' : '#202124';
      d.style.cssText = `top:${y}px;${isOut ? 'right' : 'left'}:0;max-width:640px;padding:24px 30px;border-radius:30px;background:${bg};
        box-shadow:0 6px 20px #0002;font:700 38px/1.25 Inter;color:${col};display:flex;gap:20px;align-items:center`;
      d.innerHTML = (it.icon ? `<img src="${api.asset('neon', it.icon)}" style="width:96px;height:96px;flex:none">` : '') +
        `<div>${kind === 'result' ? `<div style="color:#1a0dab;font-weight:800">${it.text}</div>${it.sub ? `<div style="font-size:30px;color:#4d5156">${it.sub}</div>` : ''}` : it.text}</div>`;
      box.appendChild(d);
      y += (it.icon ? 150 : 120) + Math.floor(it.text.length/26)*46 + 24;
      return { d, at: it.at, isOut };
    });
    return { items, ph: el.querySelector('.ph') };
  },
  draw(t, w, st, api) {
    st.ph.style.transform = `translateY(${(1 - api.ease.out(api.clamp(w.local/.5)))*120}px)`;
    for (const it of st.items) {
      const u = it.at ? api.pop(t, it.at, .35) : 1;
      it.d.style.opacity = api.clamp(u*1.5); it.d.style.transform = `translateX(${(1 - u)*(it.isOut ? 80 : -80)}px) scale(${.9 + .1*u})`;
    }
  },
};
