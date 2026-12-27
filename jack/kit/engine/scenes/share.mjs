// share: "send this to Papa". A share sheet slides up, the finger picks the person the story is about, a paper plane flies
// and the heart beats. Use as the last content scene, with a spoken line that names WHO to send it to and WHY. params:
//   to: [{who, label: "Papa"}, ...] (2-3; the first gets picked)   text: "Papa ko abhi bhejo"   why: "Agla QR unhe aa sakta hai"
//   at: ref for the tap   like: "Mummy-Papa ke liye ek ❤️" (small like nudge)
export default {
  companion: { x: 850, y: 1170 },
  mount(el, p, api) {
    const sh = api.TAG_SHIFT ?? 0, to = p.to ?? [{ who: 'panditji', label: 'Papa' }], n = to.length;
    el.innerHTML = `<div class="abs" style="inset:-60px;background:linear-gradient(#ff8f70,#c0397a 60%,#5a2ea6)"></div>
      <div class="ttl" style="top:${240 + sh}px;font-size:${Math.min(96, 1540/(p.text ?? '').length)}px;text-shadow:0 6px 0 #0005">${p.text ?? 'Papa ko abhi bhejo'}</div>
      ${p.why ? `<div class="abs" style="left:60px;right:60px;top:${370 + sh}px;text-align:center;font:800 ${Math.min(46, 1650/p.why.length)}px/1.15 Inter;color:#fff">${p.why}</div>` : ''}
      <div class="abs sheet" style="left:90px;top:${500 + sh}px;width:820px;height:560px;border-radius:56px;background:#fffdf6;box-shadow:0 30px 60px #0006">
        <div class="abs" style="left:360px;top:22px;width:100px;height:12px;border-radius:6px;background:#cfc7de"></div>
        <div class="abs" style="left:50px;top:58px;font:900 44px/1 Inter;color:#1b1430">Kisko bhejna hai?</div>
        ${to.map((c, i) => `<div class="abs pr" style="left:${(820 - n*250)/2 + i*250}px;top:130px;width:250px;text-align:center"><div class="rg" style="width:200px;height:200px;margin:0 auto;border-radius:50%;overflow:hidden;border:10px solid #e3dcf0;background:#ffe2b8">${api.bust(c.who, 'neutral', 180, 200)}</div><div style="font:900 42px/1.2 Inter;color:#1b1430;padding-top:12px">${c.label}</div></div>`).join('')}
        <div class="abs btn" style="left:50px;top:425px;width:720px;height:100px;border-radius:50px;color:#fff;font:900 50px/100px Inter;text-align:center">Bhejo</div></div>
      ${p.like ? `<div class="abs lk" style="left:90px;top:${1090 + sh}px;width:700px;height:120px;display:flex;align-items:center;gap:22px"><div class="hr" style="width:110px;height:110px;flex:none">${api.obj('heart')}</div><div style="font:900 ${Math.min(46, 1000/p.like.length)}px/1.1 Inter;color:#fff;white-space:nowrap">${p.like}</div></div>` : ''}
      <svg class="abs pl" viewBox="0 0 200 200" style="left:0;top:0;width:220px;height:220px;opacity:0"><path d="M10 100 L190 20 L130 185 L95 122Z" fill="#fff" stroke="#1b1430" stroke-width="8" stroke-linejoin="round"/><path d="M190 20 L95 122 L90 170 L112 145" fill="#d9d2ea" stroke="#1b1430" stroke-width="8" stroke-linejoin="round"/></svg>`;
    const q = s => el.querySelector(s);
    return { sheet: q('.sheet'), ring: q('.rg'), btn: q('.btn'), plane: q('.pl'), heart: q('.hr'), sh };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params, a = p.at !== undefined ? api.T(p.at) : w.t0 + (w.t1 - w.t0)*.4, u = api.clamp((t - a)/.2), send = api.clamp((t - a - .4)/.8);
    st.sheet.style.transform = `translateY(${(1 - api.ease.out(api.clamp(w.local/.4)))*900}px)`;
    st.ring.style.borderColor = u > 0 ? '#12a37f' : '#e3dcf0'; st.ring.style.transform = `scale(${1 + .12*Math.sin(u*Math.PI)})`;
    const press = api.clamp((t - a - .3)/.2); st.btn.style.background = u > 0 ? '#12806a' : '#6f6a7d'; st.btn.style.transform = `scale(${1 - .07*Math.sin(press*Math.PI)})`; st.btn.textContent = send > .3 ? 'Bhej diya ✓' : 'Bhejo';
    const e = api.ease.inOut(send); st.plane.style.opacity = send > 0 && send < 1 ? 1 : 0;
    st.plane.style.transform = `translate(${380 + e*620}px, ${900 + st.sh - e*760 + Math.sin(e*5)*50}px) rotate(${-10*e}deg) scale(${.7 + .4*Math.sin(e*Math.PI)})`;
    if (st.heart) st.heart.style.transform = `scale(${1 + .16*Math.max(0, Math.sin(t*7))})`;
  },
};
