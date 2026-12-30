// worldmap: a plane flies a dotted arc between two places on the world map (from the Google Maps video). params:
//   from: {lon, lat, label}   to: {lon, lat, label}   at: ref (take-off, default scene start)   until: ref (landing)
//   zoom: 2.2 (camera scale, follows the plane)       title: {text, at}
// Map: world-space-v1 world_map.svg (Natural Earth, India point of view = official Indian boundaries).
const W = 2000, H = 788, LAT0 = 84, LAT1 = -58;
const P = (lo, la) => [(lo + 180)/360*W, (LAT0 - la)/(LAT0 - LAT1)*H];
export default {
  companion: { x: 840, y: 1250 },
  mount(el, p, api) {
    const a = P(p.from?.lon ?? 75.8, p.from?.lat ?? 26.9), b = P(p.to?.lon ?? 13.4, p.to?.lat ?? 52.5);
    const D = Math.hypot(b[0] - a[0], b[1] - a[1]), K = Math.min(1, 2.2/(p.zoom ?? 2.2));
    const fd = D < 40 && a[1] > b[1]; // short route: the lower place gets its label below, so the two never overlap
    const c = D < 200 ? [(a[0] + b[0])/2 - D*.45, (a[1] + b[1])/2] : [(a[0] + b[0])/2, Math.min(a[1], b[1]) - 180];
    el.innerHTML = `<div class="abs" style="inset:0;background:#0d2a4a"></div>
      <div class="abs wm" style="left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0">
        <img src="ws/world_map.svg" style="position:absolute;left:0;top:0;width:${W}px">
        <svg class="abs" viewBox="0 0 ${W} ${H}" style="left:0;top:0;width:${W}px;height:${H}px"><path class="arc" d="M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}" stroke="#ffd166" stroke-width="${5*K}" stroke-dasharray="0 3000" fill="none"/></svg>
        <img class="abs plane" src="${api.asset('ws', 'plane')}" style="width:${80*K}px;height:${80*K}px">
        ${p.from?.label ? `<div class="abs lbl" style="font-size:${20*K}px;padding:${5*K}px ${9*K}px;border-width:${2*K}px;border-radius:${10*K}px;left:${a[0]}px;top:${a[1] + (fd ? 14 : -50)*K}px">${p.from.label}</div>` : ''}
        ${p.to?.label ? `<div class="abs lbl" style="font-size:${20*K}px;padding:${5*K}px ${9*K}px;border-width:${2*K}px;border-radius:${10*K}px;left:${b[0]}px;top:${b[1] + (fd ? -50 : 14)*K}px">${p.to.label}</div>` : ''}
      </div>
      ${p.title ? `<div class="ttl wt" style="top:${300 + (api.TAG_SHIFT ?? 0)}px;font-size:70px;opacity:0">${p.title.text}</div>` : ''}`;
    return { K, a, b, c, wm: el.querySelector('.wm'), arc: el.querySelector('.arc'), plane: el.querySelector('.plane'), wt: el.querySelector('.wt') };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params ?? {}, { clamp, lerp, ease, T } = api;
    const t0 = p.at !== undefined ? T(p.at) : w.t0 + .3, t1 = p.until !== undefined ? T(p.until) : Math.max(t0 + 1.5, w.t1 - .4);
    const u = ease.inOut(clamp((t - t0)/(t1 - t0)));
    const q = v => [0, 1].map(k => (1 - v)*(1 - v)*st.a[k] + 2*(1 - v)*v*st.c[k] + v*v*st.b[k]);
    const [px, py] = q(u), [nx, ny] = q(Math.min(1, u + .01)), sc2 = p.zoom ?? 2.2;
    const cu = sc2 > 4 ? .5 : u, cx = lerp(st.a[0], st.b[0], cu), cy = lerp(st.a[1], st.b[1], cu) - (sc2 > 4 ? -12 : 60);
    st.wm.style.transform = `translate(${540 - cx*sc2}px, ${960 - cy*sc2}px) scale(${sc2})`;
    Object.assign(st.plane.style, { left: (px - 40*st.K) + 'px', top: (py - 40*st.K) + 'px', transform: `rotate(${Math.atan2(ny - py, nx - px)*180/Math.PI + 90}deg)` });
    st.arc.setAttribute('stroke-dasharray', `${u*1400} 3000`);
    if (st.wt) st.wt.style.opacity = api.pop(t, p.title.at ?? w.t0, .4);
  },
};
