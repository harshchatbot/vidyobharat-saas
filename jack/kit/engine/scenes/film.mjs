// film: a clip rendered in 3D (Blender) plays full screen; captions, topic tag, pops, sounds and QA stay the kit's own.
// params:
//   clip: "s01"          make.film_dir(run)/<clip>/00000.jpg ... at film.json's fps
//   offset: 0            seconds into the clip where the scene starts
//   title: {text, at, size, y}    optional heading over the picture (cover: size 110, y 1430)
//   labels: [{text, x, y, at, until}]   optional floating place / object names (px on the 1080x1920 frame)
// The last frame holds if the clip is shorter than the scene. Rendered at the scene's own length, that never happens.
const pad = n => String(n).padStart(5, '0');
export default {
  companion: { x: 820, y: 290 },
  mount(el, p, api, scene) {
    el.innerHTML = `<div class="abs film" style="inset:0;background:#000;overflow:hidden"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover"></div>
      ${(p.labels ?? []).map(l => `<div class="abs lbl flab" style="left:${l.x}px;top:${l.y}px;font-size:34px;padding:8px 18px;border-width:3px;opacity:0">${l.text}</div>`).join('')}
      ${p.title ? `<div class="abs ttl" style="left:60px;right:60px;top:${p.title.y ?? 230 + api.TAG_SHIFT}px;text-align:center;font-size:${p.title.size ?? 64}px;line-height:1.08;${p.title.size > 90 ? "-webkit-text-stroke:18px #14213d;paint-order:stroke fill;text-shadow:none;" : ""}opacity:0">${p.title.text}</div>` : ''}`;
    const st = { img: el.querySelector('img'), labels: [...el.querySelectorAll('.flab')], title: el.querySelector('.ttl') };
    st.meta = api.FILM.clips[p.clip];
    return st;
  },
  draw(t, w, st, api, scene) {
    const p = scene.params, fps = api.FILM.fps, n = st.meta.frames;
    const at = Number.isFinite(p.still) ? p.still : w.local + (p.offset ?? 0);
    const i = Math.max(0, Math.min(n - 1, Math.floor(at*fps + 1e-4)));
    if (i !== st.i) { st.i = i; st.img.src = `film/${p.clip}/${pad(i)}.jpg`; api.wait(st.img.decode()); }
    st.labels.forEach((e, k) => { const l = p.labels[k], u = api.pop(t, l.at ?? w.t0, .3, api.ease.out), v = l.until !== undefined ? 1 - api.pop(t, l.until, .25, api.ease.out) : 1;
      e.style.opacity = u*v; e.style.transform = `translate(-50%, ${(1 - u)*20}px)`; });
    if (st.title) st.title.style.opacity = api.pop(t, p.title.at ?? w.t0, .3, api.ease.out);
  },
};
