// space: the camera climbs from the rooftops through the clouds, over the India map, out to the Earth globe in space;
// then GPS-style satellites appear and beam down to one city (from the Google Maps video, 27 Nov 2026). params:
//   city: {lon, lat, label}           default New Delhi       climb: [fromRef, toRef] (default: first 3 s of the scene)
//   sats_at: ref (satellites pop in)  beams_at: ref (signal pulses)  rings_at: ref (distance rings)  found_at: ref (pin drops)
//   label: {text, at, until}          big top title, e.g. "20,000 KM"
// Uses jack/library/packs/world-space-v1 (globe with official Indian boundaries, starfield, india_map.svg, SVG props).
import { drawGlobe, project } from '../ws/globe.mjs';
import { drawSpace } from '../ws/starfield.mjs';
const IND = { W: 1000, H: 1091, lon0: 67.5, lon1: 98, lat0: 37.6, lat1: 6.2 };
const SATS = [[190, 560, 0], [440, 330, 1.3], [760, 400, 2.4], [940, 690, 3.6]];
const COL = ['#5ff2d8', '#ffd166', '#ff8ad8', '#8fd3ff'];
const rnd = s => { const x = Math.sin(s*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
export default {
  companion: { x: 820, y: 1250 },
  mount(el, p, api) {
    el.innerHTML = `<canvas width="1080" height="1920" class="abs" style="left:0;top:0"></canvas>
      <img class="abs india" src="ws/india_map.svg" style="left:0;top:0;width:${IND.W}px;transform-origin:0 0;opacity:0">
      <div class="clouds"></div><svg class="abs beams" viewBox="0 0 1080 1920" style="left:0;top:0;width:1080px;height:1920px"></svg>
      <div class="sats"></div>
      <img class="abs pin" src="${api.asset('ws', 'map_pin')}" style="width:120px;opacity:0">
      ${p.label ? `<div class="ttl lab" style="top:${300 + (api.TAG_SHIFT ?? 0)}px;opacity:0">${p.label.text}</div>` : ''}
      ${p.city?.label ? `<div class="abs lbl clab" style="opacity:0">${p.city.label}</div>` : ''}`;
    el.querySelector('.clouds').innerHTML = Array.from({ length: 10 }, (_, i) => `<div class="abs" style="width:${300 + 200*rnd(i)}px;height:${110 + 60*rnd(i + 3)}px;border-radius:999px;background:#fff;opacity:0;filter:blur(6px)"></div>`).join('');
    el.querySelector('.sats').innerHTML = SATS.map(() => `<img class="abs" src="${api.asset('ws', 'gps_satellite')}" style="width:200px;opacity:0">`).join('');
    return { ctx: el.querySelector('canvas').getContext('2d'), india: el.querySelector('.india'), clouds: [...el.querySelectorAll('.clouds div')],
      sats: [...el.querySelectorAll('.sats img')], beams: el.querySelector('.beams'), pin: el.querySelector('.pin'),
      lab: el.querySelector('.lab'), clab: el.querySelector('.clab') };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params ?? {}, { clamp, lerp, ease, T } = api;
    const seg = (x, a, b) => clamp((x - a)/Math.max(.001, b - a));
    const city = p.city ?? { lon: 77.2, lat: 28.6 };
    const c0 = p.climb ? T(p.climb[0]) : w.t0 + .2, c1 = p.climb ? T(p.climb[1]) : c0 + 3;
    const a = ease.inOut(seg(t, c0, c1));                         // altitude: 0 rooftops .. 1 space
    const ctx = st.ctx;
    ctx.clearRect(0, 0, 1080, 1920);
    drawSpace(ctx, t, { drift: t*6 });
    const skyA = 1 - seg(a, .25, .55);
    if (skyA > 0) { const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, `rgba(80,140,220,${skyA})`); g.addColorStop(1, `rgba(255,190,140,${skyA})`); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920); }
    // India map phase, zooming out from the city
    const ix = (city.lon - IND.lon0)/(IND.lon1 - IND.lon0)*IND.W, iy = (IND.lat0 - city.lat)/(IND.lat0 - IND.lat1)*IND.H;
    const im = seg(a, .12, .28)*(1 - seg(a, .55, .68)), isc = Math.exp(lerp(Math.log(6), Math.log(.85), seg(a, .12, .62)));
    st.india.style.opacity = im; st.india.style.transform = `translate(${540 - ix*isc}px, ${1000 - iy*isc}px) scale(${isc})`;
    // globe phase
    const ga = seg(a, .55, .7), gr = Math.exp(lerp(Math.log(2600), Math.log(430), seg(a, .55, .95)));
    const go = { cx: 540, cy: 1150 + (1 - seg(a, .55, .95))*900, r: gr, lon: city.lon, lat: Math.max(-60, Math.min(60, city.lat - 6)), t, highlightIndia: true };
    if (ga > 0) { ctx.globalAlpha = ga; drawGlobe(ctx, go); ctx.globalAlpha = 1; }
    // clouds rushing past during the climb
    st.clouds.forEach((c, i) => { const ph = seg(a, .02 + i*.02, .3 + i*.02); c.style.opacity = ph > 0 && ph < 1 ? .9*Math.sin(ph*Math.PI) : 0;
      c.style.left = (rnd(i + 5)*900 - 150) + 'px'; c.style.top = lerp(-300, 2000, ph) + 'px'; c.style.transform = `scale(${1 + ph})`; });
    // satellites, beams, rings, pin
    const [jx, jy] = project(city.lon, city.lat, go);
    const satPos = i => [SATS[i][0] + 18*Math.sin(t*.7 + SATS[i][2]), SATS[i][1] + 12*Math.cos(t*.6 + SATS[i][2])];
    const sAt = p.sats_at !== undefined ? T(p.sats_at) : c1;
    st.sats.forEach((el, i) => { const [x, y] = satPos(i), u = seg(t, sAt + i*.18, sAt + .5 + i*.18);
      el.style.left = (x - 100) + 'px'; el.style.top = (y - 55) + 'px'; el.style.opacity = u*seg(a, .85, 1);
      el.style.transform = `scale(${ease.back(u)}) rotate(${6*Math.sin(t + i)}deg)`; });
    let g = '';
    const bAt = p.beams_at !== undefined ? T(p.beams_at) : null, rAt = p.rings_at !== undefined ? T(p.rings_at) : null;
    if (a > .9) SATS.forEach((_, i) => {
      const [x, y] = satPos(i), d = Math.hypot(jx - x, jy - y);
      if (bAt !== null && t > bAt && (rAt === null || t < rAt)) {
        g += `<line x1="${x}" y1="${y}" x2="${jx}" y2="${jy}" stroke="#5ff2d8" stroke-opacity=".35" stroke-width="3" stroke-dasharray="10 12"/>`;
        for (let k = 0; k < 3; k++) { const u = ((t*.9 + k/3 + i*.21) % 1); g += `<circle cx="${lerp(x, jx, u)}" cy="${lerp(y, jy, u)}" r="9" fill="#ffd166"/>`; }
      }
      if (rAt !== null && t > rAt) g += `<circle cx="${x}" cy="${y}" r="${d*ease.out(clamp((t - rAt)/1.6 - i*.08))}" fill="none" stroke="${COL[i]}" stroke-width="5" stroke-opacity=".85"/>`;
    });
    st.beams.innerHTML = g;
    const fAt = p.found_at !== undefined ? T(p.found_at) : null, pu = fAt === null ? 0 : seg(t, fAt, fAt + .35);
    st.pin.style.opacity = pu; st.pin.style.left = (jx - 60) + 'px'; st.pin.style.top = (jy - 160 - 60*(1 - ease.back(pu))) + 'px';
    if (st.clab) { st.clab.style.opacity = pu || seg(a, .9, 1)*(fAt === null ? 1 : 0); st.clab.style.left = jx + 'px'; st.clab.style.top = (jy + 20) + 'px'; }
    if (st.lab) { const la = p.label.at !== undefined ? T(p.label.at) : c1, lu = p.label.until !== undefined ? T(p.label.until) : 1e9;
      st.lab.style.opacity = seg(t, la, la + .3)*(1 - seg(t, lu, lu + .3)); }
  },
};
