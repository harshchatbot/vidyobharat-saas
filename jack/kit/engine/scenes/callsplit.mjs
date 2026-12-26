// callsplit: a phone call in split screen, two people on a diagonal cut (parent and scammer, friend and friend). The one who
// speaks grows, the other shrinks. Counts as a people scene. params:
//   a: {who | object: "thief", label}  (top)    b: {who | object, label}  (bottom)    timer: true
const half = (api, s, cls, bg, y) => `<div class="abs ${cls}" style="inset:0;background:${bg}"><div class="abs pic" style="left:${cls === 'ha' ? 400 : 20}px;top:${y}px;width:600px;height:600px">${s.object ? api.obj(s.object, { text: s.object_text }) : ''}</div></div>`;
export default {
  companion: { x: 850, y: 1170 },
  mount(el, p, api) {
    const A = p.a ?? {}, B = p.b ?? {};
    el.innerHTML = half(api, A, 'ha', 'radial-gradient(circle at 65% 30%,#8a2540,#2a0a1c)', 330) + half(api, B, 'hb', 'radial-gradient(circle at 30% 60%,#3aa6b9,#123a5a)', 850) +
      `<svg class="abs" viewBox="0 0 1080 1920" style="inset:0"><path d="M-20 980 L1100 760" stroke="#fff" stroke-width="16"/></svg>
      <div class="abs" style="left:0;right:0;bottom:0;height:640px;background:linear-gradient(#0000,#000a 45%,#000c)"></div>
      <div class="abs chip" style="left:70px;top:480px;border-color:#ff6b6b">${A.label ?? ''}</div><div class="abs chip" style="left:640px;top:1120px;border-color:#5ff2d8;max-width:300px;white-space:normal;text-align:center">${B.label ?? ''}</div>
      <div class="abs pill" style="left:400px;top:820px;width:280px;height:100px;border-radius:50px;background:#1b1430;border:6px solid #fff;color:#fff;font:900 46px/88px Inter;text-align:center">📞 <span></span></div>`;
    el.querySelector('.hb').style.clipPath = 'polygon(0 980px,1080px 767px,1080px 100%,0 100%)';
    const pics = [...el.querySelectorAll('.pic')], ps = [A, B].map((s, i) => {
      const faces = {}; if (s.who) for (const m of ['neutral', 'laugh', 'panic', 'shocked', 'angry', 'phone']) {
        const d = document.createElement('div'); d.className = 'abs'; d.innerHTML = api.bust(s.who, m, 600, i ? 1080 : 520); d.style.opacity = 0; pics[i].appendChild(d); faces[m] = d; }
      return { s, pic: pics[i], faces }; });
    return { ps, time: el.querySelector('.pill span'), pill: el.querySelector('.pill') };
  },
  draw(t, w, st, api) {
    const l = api.lineAt(t), F = { scared: 'panic', worried: 'panic', sad: 'panic', grin: 'laugh', proud: 'laugh', happy: 'laugh', smile: 'neutral' };
    st.ps.forEach((h, i) => { const on = l && l.who === h.s.who, other = l && !on && st.ps[1 - i].s.who === l.who;
      const m0 = (on ? l.mood : l?.react?.[h.s.who]) ?? h.s.mood ?? 'neutral', m = h.faces[m0] ? m0 : F[m0] ?? 'neutral';
      for (const k in h.faces) h.faces[k].style.opacity = k === m ? 1 : 0;
      const k = 1 + (on ? .08 : other ? -.05 : 0)*api.clamp((t - (l?.start ?? 0))/.15);
      h.pic.style.transform = `translateY(${-14*(on ? api.env(l.who, t) : 0) + Math.sin(t*2 + i*2)*5}px) scale(${k})`; });
    const s = Math.floor(t - w.t0) + 12; st.time.textContent = `00:${String(s).padStart(2, '0')}`;
    st.pill.style.transform = `rotate(${Math.sin(t*40)*(w.local < .6 ? 4 : 0)}deg)`;
  },
};
