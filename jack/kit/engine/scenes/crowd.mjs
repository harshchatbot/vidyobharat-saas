// crowd: a number shown as people. 100 little figures, N of them change colour one by one. Best for a sourced statistic
// ("har 100 mein se 26"). params:  title   count: 26   total: 100   label: "ka paisa bacha"   color   at, until
export default {
  companion: { x: 850, y: 1180 },
  mount(el, p, api) {
    const n = p.total ?? 100, cols = n > 50 ? 10 : 5, rows = Math.ceil(n/cols), sh = api.TAG_SHIFT ?? 0, W = 800, y0 = 640 + sh, H = Math.min(74, (1350 - y0)/rows), cw = W/cols;
    const man = (x, y, i) => `<g class="m" transform="translate(${x} ${y})"><circle cx="0" cy="${-H*.3}" r="${H*.17}"/><path d="M${-H*.24} ${H*.4} V${H*.05} Q${-H*.24} ${-H*.1} 0 ${-H*.1} Q${H*.24} ${-H*.1} ${H*.24} ${H*.05} V${H*.4}Z"/></g>`;
    el.innerHTML = `<div class="abs" style="inset:-60px;background:linear-gradient(#0f4c5c,#12263f)"></div>
      ${p.title ? `<div class="ttl" style="top:${245 + sh}px;font-size:${Math.min(68, 1650/p.title.length)}px;text-shadow:none">${p.title}</div>` : ''}
      <div class="abs num" style="left:60px;top:${350 + sh}px;width:420px;text-align:right;font:900 230px/1 Inter;color:${p.color ?? '#ffd166'};letter-spacing:-.04em"></div>
      <div class="abs" style="left:510px;top:${385 + sh}px;width:470px;font:900 54px/1.1 Inter;color:#fff">${n} mein se<br>${p.label ?? ''}</div>
      <svg class="abs" viewBox="0 0 1080 1920" style="inset:0;width:1080px;height:1920px">${Array.from({ length: n }, (_, i) => man(130 + (i % cols + .5)*cw - 40, y0 + (Math.floor(i/cols) + .5)*H, i)).join('')}</svg>`;
    return { men: [...el.querySelectorAll('.m')], num: el.querySelector('.num'), n };
  },
  draw(t, w, st, api, sc) {
    const p = sc.params, a = p.at !== undefined ? api.T(p.at) : w.t0 + .4, b = p.until !== undefined ? api.T(p.until) : Math.min(w.t1 - .4, a + 1.6);
    const k = api.ease.out(api.clamp((t - a)/Math.max(.4, b - a)))*(p.count ?? 0);
    st.num.textContent = Math.round(k);
    st.men.forEach((m, i) => { const on = i < k, hop = on ? Math.max(0, 1 - (k - i)/3) : 0;
      m.setAttribute('fill', on ? (p.color ?? '#ffd166') : '#5d7f92'); m.firstChild.setAttribute('transform', `translate(0 ${-14*hop})`);
      m.style.opacity = api.clamp((w.local - (i % 10)*.02)/.2); });
  },
};
