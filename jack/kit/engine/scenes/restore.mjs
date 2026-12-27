// restore: a loved one's old photo, damaged, then wiped clean by a glowing bar (before -> after). Best for lost/old photo,
// video and voice stories. params:
//   who: [cast ids 1-2 in the photo]  (or object)   damage: faded | blurry | torn | locked   at, until: refs for the wipe
//   year: "1974"   before: "Dhundhli"   after: "Saaf!"
export default {
  companion: { x: 850, y: 1170 },
  mount(el, p, api) {
    const who = [].concat(p.who ?? ['anu']), sh = api.TAG_SHIFT ?? 0, dmg = p.damage ?? 'faded', y = 330 + sh, PW = 700, PH = 700;
    const pic = `<div class="abs" style="inset:0;background:linear-gradient(#f8dca0,#e8a65f)"></div><div class="abs" style="left:0;right:0;bottom:0;height:200px;background:#a4683c"></div>
      <div class="abs" style="left:60px;top:70px;width:150px;height:190px;background:#7fb8d8;border:14px solid #7a4a2c"></div>` +
      (p.object ? `<div class="abs" style="left:150px;top:150px;width:400px;height:400px">${api.obj(p.object, { text: p.object_text })}</div>`
        : who.map((id, i) => `<div class="abs" style="left:${who.length > 1 ? i*300 : 100}px;top:${who.length > 1 ? 190 : 120}px">${api.bust(id, 'laugh', who.length > 1 ? 400 : 500, 700)}</div>`).join(''));
    const F = { faded: 'sepia(.9) saturate(.5) contrast(.45) brightness(1.35)', blurry: 'blur(16px) saturate(.7)', torn: 'sepia(.8) contrast(.75)', locked: 'grayscale(1) brightness(.35) blur(6px)' }[dmg];
    const over = { faded: '<circle cx="180" cy="200" r="130" fill="#fff6dc" opacity=".65"/><circle cx="520" cy="430" r="170" fill="#fff6dc" opacity=".55"/><path d="M0 520 Q200 480 330 560 T700 500" stroke="#fff" stroke-width="6" fill="none" opacity=".8"/>',
      blurry: '', torn: '<path d="M-10 250 L110 230 L190 320 L330 270 L420 380 L560 330 L710 410" stroke="#fffdf6" stroke-width="26" fill="none"/><path d="M400 -10 L370 120 L450 210 L420 380" stroke="#fffdf6" stroke-width="18" fill="none"/>', locked: '' }[dmg];
    el.innerHTML = `<div class="abs" style="inset:-60px;background:radial-gradient(circle at 50% 40%,#7a4b8f,#22123a)"></div>
      <div class="abs fr" style="left:${540 - PW/2 - 40}px;top:${y}px;width:${PW + 80}px;height:${PH + 190}px;background:#fffdf6;box-shadow:0 40px 70px #0008">
        <div class="abs" style="left:40px;top:40px;width:${PW}px;height:${PH}px;overflow:hidden">
          <div class="abs" style="inset:0">${pic}</div>
          <div class="abs bad" style="inset:0;overflow:hidden"><div class="abs" style="inset:0;filter:${F}">${pic}</div><svg class="abs" viewBox="0 0 700 700" style="inset:0">${over}</svg>${dmg === 'locked' ? `<div class="abs" style="left:225px;top:210px;width:250px;height:250px">${api.obj('lock')}</div>` : ''}</div>
          <div class="abs bar" style="top:0;left:0;width:18px;height:${PH}px;background:#5ff2d8;box-shadow:0 0 60px 20px #5ff2d8"></div></div>
        <div class="abs cap1" style="left:40px;right:40px;bottom:36px;text-align:center;font:900 76px/1 Inter;color:#1b1430"></div></div>`;
    const q = s => el.querySelector(s);
    return { bad: q('.bad'), bar: q('.bar'), cap: q('.cap1'), fr: q('.fr'), PW };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params, a = p.at !== undefined ? api.T(p.at) : w.t0 + (w.t1 - w.t0)*.45, b = p.until !== undefined ? api.T(p.until) : a + 1.1;
    const u = api.ease.inOut(api.clamp((t - a)/Math.max(.3, b - a)));
    st.bad.style.clipPath = `inset(0 0 0 ${u*100}%)`; st.bar.style.transform = `translateX(${u*st.PW - 9}px)`; st.bar.style.opacity = u > 0 && u < 1 ? 1 : 0;
    st.cap.textContent = u < .5 ? (p.before ?? p.year ?? '') : (p.after ?? p.year ?? ''); st.cap.style.color = u < .5 ? '#c62828' : '#12806a';
    st.fr.style.transform = `rotate(${-3 + 3*u}deg) scale(${.95 + .05*api.clamp((t - b)/.3) + .02*Math.sin(t*1.5)})`;
  },
};
