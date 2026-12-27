// closeup: one big face + one big object + the loss as a slammed number. The opener (first 2 s) and the cover style.
// params:
//   who: cast id (big face)   mood: panic   object: objects.mjs id   object_text
//   big: "₹8,000" (slams in)  small: "Abba ka scooter becha"   at: ref for the slam (default .25 s in)
//   palette: red | yellow | blue | green | purple   side: left | right (face side)
export const PAL = { red: ['#ff5a4f', '#a3122e'], yellow: ['#ffd166', '#f08a24'], blue: ['#4cc9f0', '#2a3fb8'], green: ['#7ee08a', '#12806a'],
  purple: ['#c79bff', '#5a2ea6'] };
export default {
  companion: { x: 850, y: 1150 },
  mount(el, p, api, sc) {
    const [c0, c1] = PAL[p.palette] ?? PAL.red, left = (p.side ?? 'left') === 'left';
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M0 0 L${Math.cos(i*Math.PI/6)*1900} ${Math.sin(i*Math.PI/6)*1900} L${Math.cos(i*Math.PI/6 + .26)*1900} ${Math.sin(i*Math.PI/6 + .26)*1900}Z" fill="#fff" opacity=".13"/>`).join('');
    el.innerHTML = `<div class="abs" style="inset:-60px;background:radial-gradient(circle at 50% 45%,${c0},${c1})"></div>
      <svg class="abs rays" viewBox="-1000 -1000 2000 2000" style="left:-460px;top:-100px;width:2000px;height:2000px">${rays}</svg>
      <div class="abs face" style="left:${left ? -70 : 370}px;top:560px">${api.bust(p.who ?? 'harsh', p.mood ?? 'panic', 780, 1400)}</div>
      ${sc?.cover ? '' : '<div class="abs" style="left:0;right:0;bottom:0;height:640px;background:linear-gradient(#0000,#000a 45%,#000c)"></div>'}
      ${p.object ? `<div class="abs ob" style="left:${left ? 590 : 70}px;top:640px;width:420px;height:420px;filter:drop-shadow(0 18px 0 #0004)">${api.obj(p.object, { text: p.object_text })}</div>` : ''}
      ${p.small ? `<div class="abs sm" style="left:60px;right:60px;top:300px;text-align:center"><span style="display:inline-block;background:#1b1430;color:#fff;border-radius:18px;padding:12px 28px;font:900 ${Math.min(58, 1500/p.small.length)}px/1.1 Inter">${p.small}</span></div>` : ''}
      ${p.big ? `<svg class="abs bg" viewBox="0 0 1000 260" style="left:40px;top:${p.small ? 385 : 310}px;width:1000px;height:260px;overflow:visible"><text x="500" y="190" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="${Math.min(210, 1500/p.big.length)}" letter-spacing="-4" fill="#fff" stroke="#1b1430" stroke-width="26" stroke-linejoin="round" paint-order="stroke fill" style="color:#fff">${p.big}</text></svg>` : ''}`;
    const q = s => el.querySelector(s);
    return { rays: q('.rays'), face: q('.face'), ob: q('.ob'), sm: q('.sm'), bg: q('.bg'), at: p.at, who: p.who };
  },
  draw(t, w, st, api) {
    const slam = st.at !== undefined ? api.T(st.at) : w.t0 + .25, u = api.clamp((t - slam)/.18), shake = Math.max(0, 1 - Math.abs(t - slam - .2)/.25)*(t > slam ? 1 : 0);
    st.rays.style.transform = `rotate(${t*7}deg)`;
    st.face.style.transform = `translateY(${-10*api.env(st.who, t) + Math.sin(t*50)*7*shake}px) scale(${1 + .05*api.ease.out(w.u) + .02*api.env(st.who, t)})`;
    if (st.ob) st.ob.style.transform = `rotate(${Math.sin(t*3.2)*7}deg) scale(${.4 + .6*api.pop(t, slam + .12, .4)})`;
    if (st.sm) st.sm.style.opacity = 1;
    if (st.bg) { st.bg.style.opacity = u > 0 ? 1 : 0; st.bg.style.transform = `translateX(${Math.sin(t*80)*14*shake}px) scale(${2.4 - 1.4*api.ease.out(u)}) rotate(-3deg)`; }
  },
};
