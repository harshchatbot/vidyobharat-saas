// street: warm real-world Indian street. params:
//   time: day | evening | night      traffic: true|false (moving vehicles)    jam: true (vehicles crawl)
//   props: [{id, x, y, w, at, pack}] real-world-v1 ids (pack 'ws' = world-space-v1 SVG: cow, motorbike, scooter_ride...)
//   sign: {text, x, y}               a shop/poster sign      clock: "6:40 PM" chip top-left
//   footpath: true (default when people are in the cast): a pavement in front from y 1290, so the toon cast stands
//     on it (feet y 1385) instead of in the middle of the road; traffic then runs in the two lanes behind them
const SKY = { day: ['#7cc6ff', '#bfe6ff', '#fff2cf'], evening: ['#3b2a6e', '#a04f8f', '#ffb36b'], night: ['#0b0f2b', '#1d2357', '#3a2f6b'] };
const VEH = ['car', 'auto_rickshaw', 'scooter', 'bus', 'car', 'auto_rickshaw'];
export default {
  mount(el, p, api, sc) {
    const [a, b, c] = SKY[p.time ?? 'evening'];
    const walk = p.footpath ?? (sc?.cast ?? []).some(c => (typeof c === 'string' ? c : c.id) !== 'bit');
    const night = p.time === 'night';
    el.innerHTML = `
      <div class="abs" style="left:-200px;right:-200px;top:-200px;height:1300px;background:linear-gradient(${a},${b} 55%,${c})"></div>
      ${night ? '' : `<div class="abs sun" style="left:700px;top:430px;width:280px;height:280px;border-radius:50%;background:radial-gradient(circle,#fff6c8,#ffc46b 55%,#ffc46b00 70%)"></div>`}
      <img class="s" src="${api.asset('rw', 'office_tower')}" style="left:40px;top:330px;width:330px;filter:saturate(.6) brightness(${night ? .45 : .8})">
      <img class="s" src="${api.asset('rw', 'apartment')}" style="left:640px;top:470px;width:420px;filter:saturate(.7) brightness(${night ? .5 : .9})">
      <img class="s" src="${api.asset('rw', 'kirana_shop')}" style="left:300px;top:640px;width:420px;filter:brightness(${night ? .7 : 1})">
      <div class="abs" style="left:-200px;right:-200px;top:1000px;height:540px;background:${night ? '#2b2836' : '#4b4656'}"></div>
      <div class="abs" style="left:-200px;right:-200px;top:1150px;height:10px;background:repeating-linear-gradient(90deg,#f6e7c8 0 70px,transparent 70px 140px)"></div>
      <div class="abs" style="left:-200px;right:-200px;top:1330px;height:10px;background:repeating-linear-gradient(90deg,#f6e7c8 0 70px,transparent 70px 140px)"></div>
      <div class="traffic"></div>
      <div class="abs" style="left:-200px;right:-200px;top:${walk ? 1290 : 1540}px;bottom:-200px;background:${walk
        ? 'repeating-linear-gradient(90deg,#c9b8a0 0 118px,#b7a68e 118px 122px),#c9b8a0' : 'linear-gradient(#d9b693,#c79f7a)'}"></div>
      ${walk ? '<div class="abs" style="left:-200px;right:-200px;top:1278px;height:22px;background:#e9e0cf;box-shadow:0 6px 0 #8a7d6a"></div>' : ''}
      <img class="s" src="${api.asset('rw', 'streetlight')}" style="left:860px;top:700px;width:150px">
      <div class="props"></div>
      ${p.sign ? `<div class="abs" style="left:${p.sign.x ?? 360}px;top:${p.sign.y ?? 600}px;padding:16px 26px;border-radius:14px;background:#b0174f;border:5px solid #fff;color:#fff;text-shadow:0 3px 0 #0006;font:900 44px/1.05 Inter;transform:rotate(-2deg)">${p.sign.text}</div>` : ''}
      ${p.clock ? `<div class="abs" style="left:60px;top:240px;padding:16px 28px;border-radius:24px;background:#140c26e6;border:5px solid #ff5d6b;color:#fff;font:900 60px/1 monospace">${p.clock}</div>` : ''}
      ${night ? '<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 80%,#0000,#000a)"></div>' : ''}`;
    const tr = el.querySelector('.traffic'), props = el.querySelector('.props');
    const vehicles = p.traffic === false ? [] : VEH.map((id, i) => {
      const img = document.createElement('img'); img.className = 's'; img.src = api.asset('rw', id);
      const w = id === 'bus' ? 420 : id === 'scooter' ? 200 : 300; img.style.width = w + 'px'; tr.appendChild(img);
      return { img, w, lane: i % 2, off: i*420, speed: (p.jam ? 25 : 150) + (i % 3)*20 };
    });
    const items = (p.props ?? []).map(pr => {
      const img = document.createElement('img'); img.className = 's'; img.src = api.asset(pr.pack ?? 'rw', pr.id);
      img.style.width = (pr.w ?? 260) + 'px'; img.style.left = (pr.x - (pr.w ?? 260)/2) + 'px';
      img.style.bottom = (1920 - pr.y) + 'px'; props.appendChild(img); return { img, at: pr.at };
    });
    return { vehicles, items, walk };
  },
  draw(t, w, st, api) {
    for (const v of st.vehicles) {
      const span = 1080 + 2*v.w + 600, x = ((v.off + t*v.speed) % span) - v.w - 300;
      const dir = v.lane ? 1 : -1, y = st.walk ? (v.lane ? 1190 : 1060) : (v.lane ? 1250 : 1080);
      v.img.style.left = (dir > 0 ? x : 1080 - x - v.w) + 'px';
      v.img.style.top = (y - v.img.clientHeight*.4 + Math.sin(t*12 + v.off)*1.5) + 'px';
      v.img.style.transform = dir > 0 ? '' : 'scaleX(-1)';
    }
    for (const it of st.items) {
      const u = it.at ? api.pop(t, it.at) : 1;
      it.img.style.opacity = u; it.img.style.transform = `scale(${.6 + .4*u})`; it.img.style.transformOrigin = '50% 100%';
    }
  },
};
