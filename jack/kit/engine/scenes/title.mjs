// title: a big text card: the hook question, "Kabhi socha hai?", a chapter title or a reveal. params:
//   text: "Kabhi socha hai?"   sub: smaller line   at: line ref   style: question | dark | brand | alert   icon: neon id
const BG = { question: 'radial-gradient(circle at 50% 40%,#3b2a8f,#0b0820 70%)', dark: '#05070f',
  brand: 'linear-gradient(#ffd6a5,#f3b5d8 60%,#b9a7f2)', alert: 'radial-gradient(circle at 50% 40%,#8f1d2a,#200508 70%)' };
export default {
  mount(el, p, api) {
    const brand = p.style === 'brand';
    el.innerHTML = `<div class="abs" style="inset:0;background:${BG[p.style ?? 'question'] ?? BG.question}"></div>
      ${p.icon ? `<img class="s ic" src="${api.asset('neon', p.icon)}" style="left:365px;top:320px;width:350px">` : ''}
      <div class="ttl tx" style="top:${p.icon ? 720 : 600}px;font-size:110px;${brand ? 'color:#4b2e7a;text-shadow:none' : ''}">${p.text ?? ''}</div>
      ${p.sub ? `<div class="ttl sb" style="top:${p.icon ? 1000 : 880}px;font-size:56px;${brand ? 'color:#6b4fa8;text-shadow:none' : 'color:#ffd166'}">${p.sub}</div>` : ''}`;
    return { tx: el.querySelector('.tx'), sb: el.querySelector('.sb'), ic: el.querySelector('.ic') };
  },
  draw(t, w, st, api, sc) {
    const at = sc.params?.at, u = at ? api.pop(t, at, .5) : api.ease.back(api.clamp(w.local/.45));
    st.tx.style.opacity = api.clamp(u*1.5); st.tx.style.transform = `scale(${.7 + .3*u})`;
    if (st.sb) st.sb.style.opacity = api.clamp((w.local - .5)/.3);
    if (st.ic) st.ic.style.transform = `translateY(${Math.sin(t*2)*10}px) scale(${.6 + .4*u})`;
  },
};
