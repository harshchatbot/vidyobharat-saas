// moneytrail: notes fly out of one side and land on the other while both balances count. Shows where the money really goes.
// params:
//   from: {who | object | icon, label, start: 8000, end: 0}   to: {who | object | icon, label, start: 0, end: 8000}
//   at, until: refs for the flow     gate: {text: "PIN", at, state: open | block}  (a barrier halfway; block bounces the notes back)
//   title: {text, at}   note: "₹500"
const fmt = n => '₹' + Math.round(n).toLocaleString('en-IN');
const side = (api, s, y, col) => `<div class="abs" style="left:70px;top:${y}px;width:${830}px;height:310px;border-radius:44px;background:#ffffff14;border:5px solid ${col}"></div>
  <div class="abs pic" style="left:95px;top:${y + 25}px;width:260px;height:260px;border-radius:36px;overflow:hidden;background:${col}">${s.who ? api.bust(s.who, s.mood ?? 'panic', 260, 260) : s.object ? `<div style="width:220px;height:220px;margin:20px">${api.obj(s.object, { text: s.object_text })}</div>` : `<img src="${api.asset('neon', s.icon ?? 'phone')}" style="width:220px;height:220px;margin:20px">`}</div>
  <div class="abs" style="left:390px;top:${y + 50}px;width:490px;font:900 ${Math.min(50, 900/(s.label ?? '').length)}px/1.1 Inter;color:#fff;white-space:nowrap">${s.label ?? ''}</div>
  <div class="abs val" style="left:390px;top:${y + 140}px;width:490px;font:900 90px/1.2 Inter;color:${col};letter-spacing:-.03em"></div>`;
export default {
  companion: { x: 862, y: 600 },
  mount(el, p, api) {
    const sh = api.TAG_SHIFT ?? 0, y0 = (p.title ? 400 : 330) + sh, y1 = 1040;
    el.innerHTML = `<div class="abs" style="inset:-60px;background:linear-gradient(#1c1f4a,#3a1746)"></div>
      ${p.title ? `<div class="ttl mt" style="top:${240 + sh}px;font-size:${Math.min(74, 1650/p.title.text.length)}px">${p.title.text}</div>` : ''}
      <div class="A">${side(api, p.from ?? {}, y0, '#ffd166')}</div><div class="B">${side(api, p.to ?? {}, y1, p.to?.good ? '#5ff2a0' : '#ff6b6b')}</div>
      ${p.gate ? `<div class="abs gate" style="left:120px;width:720px;top:${(y0 + 310 + y1)/2 - 44}px;height:88px;border-radius:24px;background:${p.gate.state === 'block' ? '#e53935' : '#5ff2d8'};color:${p.gate.state === 'block' ? '#fff' : '#1b1430'};border:6px solid #1b1430;font:900 50px/76px Inter;text-align:center;z-index:3">${p.gate.text}</div>` : ''}`;
    const notes = Array.from({ length: 16 }, () => { const d = document.createElement('div'); d.className = 'abs'; d.style.cssText = 'left:0;top:0;width:150px;height:150px;opacity:0;z-index:2';
      d.innerHTML = api.obj('note', { text: p.note ?? '₹500' }); el.appendChild(d); return d; });
    const [va, vb] = el.querySelectorAll('.val');
    return { notes, va, vb, ya: y0 + 300, yb: y1 - 30, ga: el.querySelector('.gate'), ttl: el.querySelector('.mt') };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params, a = p.at !== undefined ? api.T(p.at) : w.t0 + .4, b = Math.max(a + 1, p.until !== undefined ? api.T(p.until) : w.t1 - .4);
    const block = p.gate?.state === 'block', u = api.ease.inOut(api.clamp((t - a - .3)/(b - a)));
    const val = (s, k) => fmt(api.lerp(s?.start ?? 0, s?.end ?? s?.start ?? 0, k));
    st.va.textContent = val(p.from, u); st.vb.textContent = val(p.to, u);
    st.va.style.transform = `scale(${1 + (u > 0 && u < 1 ? .03*Math.sin(t*30) : 0)})`; st.vb.style.transform = st.va.style.transform;
    st.va.style.transformOrigin = st.vb.style.transformOrigin = '0 50%';
    const n = st.notes.length;
    st.notes.forEach((d, i) => {
      const s = a + (b - a - .7)*i/n, v = api.clamp((t - s)/.75), top = st.ya - 60, mid = (st.ya + st.yb)/2 - 120;
      const y = block ? api.lerp(top, mid, Math.sin(v*Math.PI)) : api.lerp(top, st.yb, api.ease.inOut(v));
      d.style.opacity = v > 0 && v < 1 ? 1 : 0;
      d.style.transform = `translate(${200 + (i*137 % 480) + Math.sin(v*6 + i)*60}px, ${y}px) rotate(${Math.sin(i*5 + v*7)*35}deg)`;
    });
    if (st.ga) { const g = p.gate.at !== undefined ? api.pop(t, p.gate.at, .3) : 1; st.ga.style.opacity = api.clamp(g*2); st.ga.style.transform = `scale(${.4 + .6*g})`; }
    if (st.ttl) st.ttl.style.opacity = p.title.at !== undefined ? api.pop(t, p.title.at, .3) : 1;
  },
};
