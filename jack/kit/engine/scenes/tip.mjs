// tip: the one useful takeaway, as a card. params:
//   heading: "Chhoti si tip"   text: "Trip se pehle offline map download karo"   icon: neon id   at: line ref   bg
export default {
  companion: { x: 440, y: 1080 },
  mount(el, p, api) {
    el.innerHTML = `<div class="abs" style="inset:0;background:${p.bg ?? 'radial-gradient(circle at 50% 35%,#ffe8b8,#f3a6c8 60%,#9b8cf2)'}"></div>
      <div class="card cd" style="left:70px;right:70px;top:300px;text-align:center">
        ${p.icon ? `<img src="${api.asset('neon', p.icon)}" style="width:300px;height:300px;margin:0 auto;display:block">` : ''}
        <div style="font:900 52px/1 Inter;color:#6b4fa8;letter-spacing:.06em;margin-top:20px">💡 ${p.heading ?? 'CHHOTI SI TIP'}</div>
        <div style="font:900 64px/1.15 Inter;color:#1b1430;margin-top:30px">${p.text ?? ''}</div>
      </div>`;
    return { cd: el.querySelector('.cd') };
  },
  draw(t, w, st, api, sc) {
    const at = sc.params?.at, u = at ? api.pop(t, at, .5) : api.ease.back(api.clamp(w.local/.5));
    st.cd.style.opacity = api.clamp(u*1.5); st.cd.style.transform = `translateY(${(1 - u)*200}px) rotate(${(1 - u)*-4}deg)`;
  },
};
