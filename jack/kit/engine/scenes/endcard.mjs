// endcard: brand outro with Bit waving. params:
//   title: "The Technology Fiction"   sub: "Real tech, told as stories"   cta: "Follow karo"   handle: "@thetechnologyfiction"
import { mountBit, poseBit } from '../chars/bit.mjs';
import { uniquifyIds } from '../util.mjs';
export default {
  mount(el, p) {
    el.innerHTML = `<div class="abs" style="inset:0;background:linear-gradient(#ffd6a5,#f3b5d8 60%,#b9a7f2)"></div>
      <div class="bitbox eb" style="left:440px;top:300px;transform:scale(1.6)"></div>
      <div class="ttl" style="top:700px;font-size:104px;color:#4b2e7a;text-shadow:none;letter-spacing:-.02em">${p.title ?? 'The Technology Fiction'}</div>
      <div class="ttl" style="top:940px;font-size:52px;color:#6b4fa8;text-shadow:none">${p.sub ?? 'Real tech, told as stories'}</div>
      <div class="ttl cta" style="top:1080px;font-size:46px;text-shadow:none"><b style="display:inline-block;background:#6b4fa8;border-radius:40px;padding:20px 40px;color:#fff">${p.cta ?? 'Follow karo'} · ${p.handle ?? '@thetechnologyfiction'}</b></div>`;
    const host = el.querySelector('.eb'), bit = mountBit(host); uniquifyIds(host);
    return { bit, cta: el.querySelector('.cta') };
  },
  draw(t, w, st) {
    poseBit(st.bit, t, { mood: 'grin', wave: true });
    st.cta.style.transform = `scale(${1 + .04*Math.sin(t*6)})`;
  },
};
