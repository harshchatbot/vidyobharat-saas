// number: one hero number that counts up, with a label and an icon. params:
//   value: 20000   prefix: "₹"   suffix: " KM"   label: "upar GPS satellites"   icon: neon id   at: line ref
//   bg: css background (default deep navy glow)    decimals: 0
export default {
  mount(el, p, api) {
    el.innerHTML = `<div class="abs" style="inset:0;background:${p.bg ?? 'radial-gradient(circle at 50% 42%,#1f3b73,#070b1c 70%)'}"></div>
      ${p.icon ? `<img class="s ic" src="${api.asset('neon', p.icon)}" style="left:340px;top:330px;width:400px;filter:drop-shadow(0 0 40px #5ff2d8aa)">` : ''}
      <div class="ttl num" style="top:${p.icon ? 800 : 640}px;font-size:170px;color:#ffd166;text-shadow:0 0 40px #ffd16688,0 8px 0 #6b4a00"></div>
      ${p.label ? `<div class="ttl lab" style="top:${p.icon ? 1010 : 850}px;font-size:64px">${p.label}</div>` : ''}`;
    return { num: el.querySelector('.num'), lab: el.querySelector('.lab'), ic: el.querySelector('.ic') };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params ?? {};
    const t0 = p.at ? api.T(p.at) : w.t0 + .2, u = api.ease.out(api.clamp((t - t0)/1.2));
    const v = (p.value ?? 0)*u;
    const txt = v.toLocaleString('en-IN', { maximumFractionDigits: p.decimals ?? 0, minimumFractionDigits: p.decimals ?? 0 });
    st.num.textContent = `${p.prefix ?? ''}${txt}${p.suffix ?? ''}`;
    st.num.style.opacity = api.clamp((t - t0)/.2);
    if (st.lab) st.lab.style.opacity = api.clamp((t - t0 - .6)/.3);
    if (st.ic) st.ic.style.transform = `scale(${.6 + .4*api.pop(t, t0 - .2)}) rotate(${Math.sin(t*1.5)*4}deg)`;
  },
};
