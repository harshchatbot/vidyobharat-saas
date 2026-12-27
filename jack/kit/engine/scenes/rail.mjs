// rail: a road through time. The camera travels along it and each stop lights up (years for an old passbook, minutes for
// "turant 1930"). params:   title   stops (2-5): [{when: "10:02", text: "PIN daala", object | icon, object_text, at, bad: true}]   vehicle: emoji
export default {
  companion: { x: 850, y: 1180 },
  mount(el, p, api) {
    const stops = p.stops ?? [], G = 620, sh = api.TAG_SHIFT ?? 0, Wd = 1080 + G*stops.length;
    el.innerHTML = `<div class="abs" style="inset:-60px;background:linear-gradient(#ffcf8a,#ff8f70 45%,#6b3f87 75%)"></div>
      <div class="abs hills" style="left:-100px;top:640px;width:3200px;height:520px"><svg viewBox="0 0 3200 520" style="width:100%;height:100%">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${i*400}" cy="${430 + (i % 3)*30}" rx="340" ry="${230 + (i % 4)*50}" fill="${i % 2 ? '#9c4f86' : '#b4577f'}"/>`).join('')}</svg></div>
      ${p.title ? `<div class="ttl" style="top:${240 + sh}px;font-size:${Math.min(76, 1650/p.title.length)}px;color:#1b1430;text-shadow:none">${p.title}</div>` : ''}
      <div class="abs strip" style="left:0;top:0;width:${Wd}px;height:1920px">
        <div class="abs" style="left:-400px;top:1130px;width:${Wd + 900}px;height:130px;background:#2b2440"></div>
        <div class="abs" style="left:-400px;top:1189px;width:${Wd + 900}px;height:12px;background:repeating-linear-gradient(90deg,#ffd166 0 60px,transparent 60px 110px)"></div>
        <div class="abs" style="left:-400px;top:1260px;width:${Wd + 900}px;height:800px;background:#43325f"></div></div>
      <div class="abs car" style="left:470px;top:1060px;font-size:130px;line-height:1">${p.vehicle ?? '🛵'}</div>`;
    const strip = el.querySelector('.strip');
    const items = stops.map((s, i) => { const x = 540 + i*G, d = document.createElement('div'), col = s.bad ? '#e53935' : '#12806a'; d.className = 'abs';
      d.style.cssText = `left:${x - 220}px;top:${470 + sh}px;width:440px;height:560px;transform-origin:50% 100%`;
      d.innerHTML = `<div class="abs" style="left:208px;top:470px;width:24px;height:${190 - sh}px;background:#1b1430"></div>
        <div class="abs" style="inset:0 0 50px;background:#fffdf6;border:10px solid ${col};border-radius:36px;box-shadow:0 16px 0 #0003"></div>
        <div class="abs" style="left:10px;right:10px;top:10px;height:96px;background:${col};border-radius:26px 26px 0 0;color:#fff;text-align:center;font:900 ${Math.min(60, 640/String(s.when).length)}px/96px Inter;white-space:nowrap">${s.when}</div>
        <div class="abs" style="left:115px;top:125px;width:210px;height:210px;${s.icon ? 'background:#1d2447;border-radius:30px;' : ''}">${s.object ? api.obj(s.object, { text: s.object_text }) : s.icon ? `<img src="${api.asset('neon', s.icon)}" style="width:210px">` : ''}</div>
        <div class="abs" style="left:24px;right:24px;top:355px;height:140px;display:flex;align-items:center;justify-content:center;text-align:center;font:900 ${s.text.length > 24 ? 38 : 46}px/1.1 Inter;color:#1b1430">${s.text}</div>`;
      strip.appendChild(d); return { d, x, at: s.at }; });
    return { items, strip, hills: el.querySelector('.hills'), car: el.querySelector('.car') };
  },
  draw(t, w, st, api) {
    const ats = st.items.map((s, i) => s.at !== undefined ? api.T(s.at) : w.t0 + .2 + i*(w.t1 - w.t0 - .4)/st.items.length);
    let x = st.items[0]?.x ?? 540, mv = 0;
    for (let i = 1; i < st.items.length; i++) { const u = api.clamp((t - ats[i] + .35)/.55); x = api.lerp(x, st.items[i].x, api.ease.inOut(u)); mv = Math.max(mv, Math.sin(u*Math.PI)); }
    st.strip.style.transform = `translateX(${540 - x}px)`; st.hills.style.transform = `translateX(${(540 - x)*.35}px)`;
    st.car.style.transform = `scaleX(-1) translateY(${Math.sin(t*22)*(2 + 6*mv)}px) rotate(${mv*7}deg)`;
    st.items.forEach((s, i) => { const u = api.pop(t, ats[i], .4); s.d.style.transform = `scale(${.8 + .2*u}, ${.55 + .45*u})`; s.d.style.opacity = .35 + .65*api.clamp(u); });
  },
};
