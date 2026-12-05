// room: Indian home interior (living room / bedroom). params:
//   palette: warm | cool | night     window: true (sky through the window)
//   props: [{id, x, y, w, at, pack}]  real-world-v1 (default) or neon (pack:'neon') assets
//   screen: {icon, text, at}          a TV/laptop screen glow with an icon + text
//   furniture: sofa (default) | bed   bed = bedroom (headboard, pillows, blanket) for "late night in bed" moments.
//   (The toon cast has no sitting pose yet, so characters stand beside the bed; pair with palette night / night_at.)
const PAL = { warm: ['#f6d7b0', '#e9b98a', '#a0603c'], cool: ['#cfe0f2', '#a9c2df', '#5a6b8a'], night: ['#3a3557', '#2a2742', '#1d1a2e'] };
export default {
  mount(el, p, api) {
    const [wall, wall2, floor] = PAL[p.palette ?? 'warm'];
    el.innerHTML = `
      <div class="abs" style="inset:0;background:linear-gradient(${wall},${wall2})"></div>
      <div class="abs" style="left:0;right:0;top:1180px;bottom:0;background:linear-gradient(${floor},#00000066)"></div>
      <div class="abs" style="left:0;right:0;top:1170px;height:18px;background:#0002"></div>
      ${p.window !== false ? `<div class="abs" style="left:620px;top:300px;width:360px;height:440px;border:16px solid #fff8ee;border-radius:12px;
        background:linear-gradient(${p.palette === 'night' ? '#0b0f2b,#3a2f6b' : '#8fd0ff,#ffe7b8'});box-shadow:inset 0 0 0 6px #0001">
        <div class="abs" style="left:150px;top:0;width:12px;height:100%;background:#fff8ee"></div></div>` : ''}
      <div class="abs" style="left:80px;top:420px;width:180px;height:230px;border:10px solid #7a4a2c;background:#ffd166;border-radius:6px">
        <div class="abs" style="inset:22px;border-radius:50%;background:radial-gradient(circle,#ff8a5c,#c94f7c)"></div></div>
      ${p.furniture === 'bed' ? `
      <div class="abs" style="left:40px;top:760px;width:560px;height:330px;border-radius:40px 40px 8px 8px;background:linear-gradient(#8a5a3c,#5e3a24);box-shadow:0 20px 40px #0004"></div>
      <div class="abs" style="left:20px;top:980px;width:760px;height:200px;border-radius:30px;background:linear-gradient(#fdf6ec,#e8dccb);box-shadow:0 24px 40px #0004"></div>
      <div class="abs" style="left:70px;top:925px;width:200px;height:90px;border-radius:45px;background:#fff;box-shadow:0 6px 12px #0002"></div>
      <div class="abs" style="left:290px;top:925px;width:200px;height:90px;border-radius:45px;background:#fff;box-shadow:0 6px 12px #0002"></div>
      <div class="abs" style="left:240px;top:1000px;width:560px;height:190px;border-radius:40px 20px 20px 40px;background:linear-gradient(135deg,#ef7a5a,#c94f7c);box-shadow:0 10px 20px #0003"></div>
      <div class="abs" style="left:40px;top:1170px;width:720px;height:70px;border-radius:0 0 20px 20px;background:#5e3a24"></div>` : `
      <div class="abs" style="left:60px;top:960px;width:960px;height:240px;border-radius:60px 60px 20px 20px;background:linear-gradient(#8b5cf6,#5b3aa8);box-shadow:0 20px 40px #0004"></div>
      <div class="abs" style="left:100px;top:880px;width:880px;height:150px;border-radius:50px;background:linear-gradient(#a78bfa,#7c5bd6)"></div>`}
      <div class="props"></div>
      ${p.screen ? `<div class="abs scr" style="left:330px;top:300px;width:420px;height:280px;border-radius:24px;background:#111;border:14px solid #2b2b33;box-shadow:0 0 80px #5ff2d866">
        <img class="s" src="${api.asset('neon', p.screen.icon ?? 'browser')}" style="left:20px;top:30px;width:180px">
        <div class="abs" style="left:200px;top:70px;right:16px;font:900 40px/1.1 Inter;color:#9ff7e0">${p.screen.text ?? ''}</div></div>` : ''}
      ${p.palette === 'night' ? '<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 40%,#0000,#000b)"></div>' : ''}`;
    const props = el.querySelector('.props');
    const items = (p.props ?? []).map(pr => {
      const img = document.createElement('img'); img.className = 's'; img.src = api.asset(pr.pack ?? 'rw', pr.id);
      const w = pr.w ?? 240; img.style.width = w + 'px'; img.style.left = (pr.x - w/2) + 'px'; img.style.bottom = (1920 - pr.y) + 'px';
      props.appendChild(img); return { img, at: pr.at };
    });
    return { items, scr: el.querySelector('.scr'), screenAt: p.screen?.at };
  },
  draw(t, w, st, api) {
    for (const it of st.items) {
      const u = it.at ? api.pop(t, it.at) : 1;
      it.img.style.opacity = u; it.img.style.transform = `scale(${.6 + .4*u}) translateY(${Math.sin(t*2 + 1)*3}px)`; it.img.style.transformOrigin = '50% 100%';
    }
    if (st.scr) { const u = st.screenAt ? api.pop(t, st.screenAt) : 1; st.scr.style.opacity = u; st.scr.style.transform = `scale(${.8 + .2*u})`; }
  },
};
