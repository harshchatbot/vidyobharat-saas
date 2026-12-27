// set: a painted real-world location behind the toon cast (soft, blurred background so the characters pop),
// in the style of the toon-cast test (2026-11-29). params:
//   place: tapri | home | office | street | shop | atm | park   board: text on the sharp sign (e.g. "CHAI ₹20 · BUN MASKA ₹30")
//   pov: "POV: ..." top bar text (hook scenes)  steam: true (tapri kettle steam)
//   props: [{id, x, y, w}] real-world-v1 assets (bottom-centre at x,y), sharp in front of the blurred set
//   shots: "auto" (default when 2+ people are on stage) | false | [{at, frame: "wide" | cast id}]
//     camera framings like a sitcom: wide, speaker close-up, listener reaction close-up (cuts, no camera moves).
//     Lines can force one with "shot": "wide" | cast id. Engine: shotFor() in engine.mjs.
import { uniquifyIds } from '../util.mjs';
// Put the people being talked to in the scene cast: whoever speaks or is spoken to must be on screen.
const BLUR = '<filter id="bl" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>';
export const PLACES = {
  tapri: `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d2c6b"/><stop offset=".55" stop-color="#c0607a"/><stop offset="1" stop-color="#ffb46b"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#sky)"/>
     <rect x="0" y="260" width="200" height="560" fill="#2f2540"/><rect x="190" y="360" width="170" height="460" fill="#3a2d4f"/>
     <rect x="820" y="300" width="260" height="520" fill="#33284a"/>
     ${[...Array(10)].map((_, i) => `<rect x="${30 + (i % 3)*52}" y="${300 + Math.floor(i/3)*110}" width="28" height="44" fill="#ffd27a" opacity=".8"/>`).join('')}
     <rect x="60" y="640" width="960" height="70" fill="#c62d3b"/>
     ${[...Array(8)].map((_, i) => `<rect x="${60 + i*120}" y="640" width="60" height="70" fill="#f6efe2"/>`).join('')}
     <path d="M60 710 Q120 760 180 710 Q240 760 300 710 Q360 760 420 710 Q480 760 540 710 Q600 760 660 710 Q720 760 780 710 Q840 760 900 710 Q960 760 1020 710" fill="#c62d3b"/>
     <rect x="80" y="760" width="920" height="560" fill="#8a5a36"/><rect x="80" y="760" width="920" height="30" fill="#6d4426"/>
     <rect x="120" y="820" width="380" height="16" fill="#5a3820"/><rect x="120" y="960" width="380" height="16" fill="#5a3820"/>
     ${[...Array(6)].map((_, i) => `<rect x="${140 + i*60}" y="${760 + 4}" width="40" height="56" rx="8" fill="#e8d9a8" opacity=".85"/><rect x="${140 + i*60}" y="${900}" width="40" height="56" rx="8" fill="#f2b84b" opacity=".85"/>`).join('')}
     <rect x="620" y="900" width="300" height="40" fill="#3b3b3b"/><circle cx="700" cy="880" r="60" fill="#c9ccd1"/><rect x="690" y="800" width="20" height="30" fill="#9aa0a6"/>
     <rect x="0" y="1300" width="1080" height="620" fill="#6b5d55"/><rect x="0" y="1300" width="1080" height="20" fill="#4d423c"/>
     ${[...Array(9)].map((_, i) => `<circle cx="${80 + i*115}" cy="${620 + (i % 2)*16}" r="10" fill="#ffe7a0"/>`).join('')}
    </g>`,
  home: `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b99f7c"/><stop offset=".7" stop-color="#8d7659"/><stop offset="1" stop-color="#6e5b45"/></linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3ad" stop-opacity=".55"/><stop offset="1" stop-color="#ffe3ad" stop-opacity="0"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#wall)"/>
     <rect x="0" y="0" width="216" height="1920" fill="#5b4532"/><rect x="25" y="108" width="166" height="1440" fill="#6d543d"/>
     <rect x="648" y="270" width="234" height="180" fill="#4a3a2b"/><rect x="666" y="288" width="198" height="144" fill="#9aa78f"/>
     <rect x="378" y="306" width="151" height="198" fill="#4a3a2b"/><rect x="392" y="320" width="122" height="169" fill="#c0a27a"/>
     <rect x="792" y="1008" width="288" height="912" fill="#5c4836"/>
     <ellipse cx="846" cy="846" rx="86" ry="130" fill="#55743f"/><rect x="806" y="918" width="80" height="100" fill="#9a6440"/>
     <path d="M198 0 L576 0 L342 1920 L-108 1920Z" fill="url(#sun)"/>
     <rect x="0" y="1620" width="1080" height="300" fill="#7a6650"/><path d="M0 1620 H1080" stroke="#5b4a38" stroke-width="10"/>
    </g>`,
  office: `
    <linearGradient id="ow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0ee"/><stop offset="1" stop-color="#9fb6c9"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#ow)"/>
     ${[...Array(4)].map((_, i) => `<rect x="${40 + i*260}" y="200" width="220" height="620" fill="#7fa7c9" opacity=".7"/><rect x="${40 + i*260}" y="200" width="220" height="620" fill="none" stroke="#e9f1f7" stroke-width="10"/>`).join('')}
     <rect x="0" y="980" width="1080" height="60" fill="#5d6b78"/>
     ${[...Array(4)].map((_, i) => `<rect x="${60 + i*260}" y="880" width="180" height="110" rx="8" fill="#1f2a36"/><rect x="${70 + i*260}" y="890" width="160" height="90" fill="#5ff2d8" opacity=".35"/>`).join('')}
     <rect x="0" y="1040" width="1080" height="880" fill="#8d97a1"/>
     <circle cx="980" cy="760" r="70" fill="#4f7d4a"/><rect x="955" y="820" width="50" height="160" fill="#7a5537"/>
    </g>`,
  street: `
    <linearGradient id="ss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7fc0"/><stop offset=".6" stop-color="#f3b0a0"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#ss)"/>
     <rect x="0" y="380" width="300" height="900" fill="#6a5a7a"/><rect x="300" y="520" width="260" height="760" fill="#8a6f86"/>
     <rect x="560" y="440" width="280" height="840" fill="#5d4f6e"/><rect x="840" y="560" width="240" height="720" fill="#7d6a80"/>
     ${[...Array(16)].map((_, i) => `<rect x="${30 + (i % 8)*130}" y="${600 + Math.floor(i/8)*200}" width="50" height="70" fill="#ffd98a" opacity=".7"/>`).join('')}
     <rect x="0" y="1280" width="1080" height="640" fill="#a08670"/><rect x="0" y="1280" width="1080" height="24" fill="#7b6553"/>
    </g>`,
  shop: `
    <linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d9a4"/><stop offset="1" stop-color="#d9a866"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#sw)"/>
     <rect x="0" y="200" width="1080" height="90" fill="#1f7a4d"/>
     ${[...Array(9)].map((_, i) => `<rect x="${i*120}" y="200" width="60" height="90" fill="#f6efe2"/>`).join('')}
     ${[0, 1, 2, 3].map(r => `<rect x="40" y="${360 + r*190}" width="1000" height="18" fill="#7a4a2c"/>` +
       [...Array(11)].map((_, i) => `<rect x="${60 + i*88}" y="${270 + r*190}" width="62" height="88" rx="8" fill="${['#e94f37', '#f6c445', '#3a86ff', '#2bb673', '#ff7eb6', '#ff9f1c'][(i + r) % 6]}"/>`).join('')).join('')}
     <rect x="0" y="1060" width="1080" height="280" fill="#8a5a36"/><rect x="0" y="1060" width="1080" height="26" fill="#6d4426"/>
     ${[...Array(5)].map((_, i) => `<rect x="${80 + i*200}" y="980" width="120" height="90" rx="10" fill="#c9e4f6" opacity=".9"/>`).join('')}
     <rect x="0" y="1340" width="1080" height="580" fill="#b8a48c"/>
    </g>`,
  atm: `
    <linearGradient id="aw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe8f1"/><stop offset="1" stop-color="#b9c7d6"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#aw)"/>
     <rect x="0" y="210" width="1080" height="120" fill="#1d4e89"/><rect x="0" y="330" width="1080" height="14" fill="#f2a900"/>
     ${[0, 1].map(i => `<g transform="translate(${170 + i*480} 470)"><rect width="300" height="640" rx="26" fill="#2d3e50"/>
       <rect x="40" y="60" width="220" height="160" rx="10" fill="#7fd1ff"/><rect x="60" y="270" width="180" height="120" rx="8" fill="#1b2631"/>
       <rect x="70" y="430" width="160" height="22" rx="6" fill="#0b0f14"/><rect x="40" y="520" width="220" height="40" rx="8" fill="#f2a900"/></g>`).join('')}
     <rect x="0" y="1180" width="1080" height="740" fill="#9aa5b1"/><rect x="0" y="1180" width="1080" height="16" fill="#7d8792"/>
    </g>`,
  park: `
    <linearGradient id="pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset=".6" stop-color="#d8f1ff"/><stop offset="1" stop-color="#fff2cf"/></linearGradient>
    <g filter="url(#bl)">
     <rect width="1080" height="1920" fill="url(#pk)"/>
     ${[[120, 700, 170], [420, 620, 210], [760, 680, 190], [1000, 740, 150]].map(([x, y, r]) => `<rect x="${x - 22}" y="${y}" width="44" height="420" fill="#7a5537"/><circle cx="${x}" cy="${y}" r="${r}" fill="#4f9d4a"/><circle cx="${x - r*.4}" cy="${y + 40}" r="${r*.7}" fill="#5fb35a"/>`).join('')}
     <rect x="0" y="1080" width="1080" height="840" fill="#7cc36b"/><path d="M380 1920 Q520 1300 560 1080 L640 1080 Q700 1300 860 1920Z" fill="#e7d3a8"/>
     <rect x="80" y="1120" width="300" height="24" rx="8" fill="#a0603c"/><rect x="100" y="1144" width="16" height="60" fill="#6d4426"/><rect x="344" y="1144" width="16" height="60" fill="#6d4426"/>
    </g>`,
};
export const placeSvg = id => `<svg class="abs bg" viewBox="0 0 1080 1920" style="left:-60px;top:-60px;width:1200px;height:2040px"><defs>${BLUR}</defs>${PLACES[id] ?? PLACES.tapri}</svg>`;
export default {
  companion: { x: 840, y: 260 },
  mount(el, p, api) {
    el.innerHTML = `${placeSvg(p.place ?? 'tapri')}
      ${p.board && p.place !== 'tapri' && p.place ? api.signHtml({ text: p.board, y: api.EP.topic_tag ? 350 : 300 }) : p.board ? `<div class="abs board" style="left:50%;top:520px;transform:translateX(-50%) rotate(-2deg);padding:14px 30px;border-radius:14px;
        background:#1f3b2c;border:6px solid #c9a46a;color:#fff7d6;font:900 46px/1.1 Inter;white-space:nowrap;box-shadow:0 10px 0 #0004">${p.board}</div>` : ''}
      ${p.steam !== false && (p.place ?? 'tapri') === 'tapri' ? '<div class="steam"></div>' : ''}
      <div class="abs" style="inset:0;background:radial-gradient(circle at 50% 55%,#0000 55%,#0005)"></div>
      ${(p.props ?? []).map(pr => { const w = pr.w ?? 300; return `<img class="s" src="${api.asset(pr.pack ?? 'rw', pr.id)}" style="left:${pr.x - w/2}px;bottom:${1920 - pr.y}px;width:${w}px;filter:drop-shadow(0 12px 10px #0005)">`; }).join('')}
      `;

    // POV bar lives outside the camera so speaker close-ups don't zoom it; under the pinned topic tag if there is one
    if (p.pov) el.parentElement.insertAdjacentHTML('beforeend', api.EP.topic_tag
      ? `<div class="abs pov" style="left:40px;top:330px;right:40px;padding:12px 20px;background:#fffe;border:5px solid #111;border-radius:14px;font:800 38px/1.15 Inter;color:#111;text-align:center;z-index:2">${p.pov}</div>`
      : `<div class="abs pov" style="left:0;right:0;top:0;height:250px;background:#24272c;z-index:2"></div>
        <div class="abs pov" style="left:40px;top:130px;right:40px;padding:14px 22px;background:#fff;border:6px solid #111;font:800 40px/1.15 Inter;color:#111;z-index:2">${p.pov}</div>`);
    uniquifyIds(el.querySelector('.bg'));   // each set copy keeps its own gradients/filters
    const steam = el.querySelector('.steam');
    const puffs = steam ? [0, 1, 2, 3].map(i => { const d = document.createElement('div'); d.className = 'abs';
      d.style.cssText = 'width:70px;height:70px;border-radius:50%;background:radial-gradient(circle,#ffffffaa,#fff0 70%)'; steam.appendChild(d); return d; }) : [];
    return { bg: el.querySelector('.bg'), puffs };
  },
  draw(t, w, st) {
    st.puffs.forEach((d, i) => { const f = (t*.5 + i/4) % 1;
      d.style.left = (650 + Math.sin(t*2 + i)*20) + 'px'; d.style.top = (800 - f*260) + 'px'; d.style.opacity = (1 - f)*.8; d.style.transform = `scale(${.6 + f})`; });
    st.bg.style.transform = `translateX(${Math.sin(w.local*.2)*8}px)`;
  },
};
