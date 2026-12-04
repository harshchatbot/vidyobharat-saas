// world-space-v1 asset pack (original SVG, The Technology Fiction, 2026-11-27).
// Everything is a plain SVG string: el.innerHTML = A.gps_satellite
export const A = {};
A.gps_satellite = `<svg viewBox="0 0 400 220" width="400" height="220">
 <defs><linearGradient id="gsP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d7bd9"/><stop offset="1" stop-color="#16326e"/></linearGradient>
 <linearGradient id="gsB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#e0a52c"/><stop offset="1" stop-color="#9a6a10"/></linearGradient></defs>
 <rect x="10" y="70" width="130" height="80" rx="6" fill="url(#gsP)" stroke="#9cc4ff" stroke-width="3"/>
 <rect x="260" y="70" width="130" height="80" rx="6" fill="url(#gsP)" stroke="#9cc4ff" stroke-width="3"/>
 <g stroke="#9cc4ff88" stroke-width="2"><path d="M42 70v80M75 70v80M108 70v80M10 110h130M292 70v80M325 70v80M358 70v80M260 110h130"/></g>
 <rect x="140" y="104" width="120" height="12" fill="#8a8f99"/>
 <rect x="160" y="60" width="80" height="100" rx="10" fill="url(#gsB)" stroke="#7a5408" stroke-width="3"/>
 <path d="M168 76 l14 8 l-6 16 l16 10 M210 70 l12 20 l-10 16" stroke="#fff4c2" stroke-width="2" fill="none" opacity=".7"/>
 <ellipse cx="200" cy="176" rx="34" ry="12" fill="#e8eef5" stroke="#8a8f99" stroke-width="3"/><rect x="196" y="160" width="8" height="16" fill="#8a8f99"/>
 <path d="M200 60 v-30" stroke="#8a8f99" stroke-width="5"/><circle cx="200" cy="26" r="7" fill="#ff5d5d"/></svg>`;
A.motorbike = `<svg viewBox="0 0 360 220" width="360" height="220">
 <circle cx="80" cy="160" r="48" fill="#222"/><circle cx="80" cy="160" r="26" fill="#9aa3ad"/><circle cx="80" cy="160" r="8" fill="#333"/>
 <circle cx="282" cy="160" r="48" fill="#222"/><circle cx="282" cy="160" r="26" fill="#9aa3ad"/><circle cx="282" cy="160" r="8" fill="#333"/>
 <path d="M80 160 L150 110 L230 110 L282 160" stroke="#555" stroke-width="10" fill="none" stroke-linecap="round"/>
 <path d="M130 120 q10 -40 70 -44 q50 0 60 30 l-20 30 h-100z" fill="#e0402f"/><path d="M150 84 q30 -10 60 -4" stroke="#ff8a7a" stroke-width="6" fill="none" stroke-linecap="round"/>
 <path d="M70 92 q30 -14 70 0 l-6 16 h-62z" fill="#2a2a2a"/>
 <path d="M246 96 l30 -40 l14 4" stroke="#333" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="296" cy="74" r="14" fill="#ffe08a" stroke="#333" stroke-width="4"/>
 <rect x="150" y="128" width="60" height="26" rx="6" fill="#666"/><path d="M60 150 h-40" stroke="#888" stroke-width="10" stroke-linecap="round"/></svg>`;
A.map_pin = `<svg viewBox="0 0 120 170" width="120" height="170"><ellipse cx="60" cy="160" rx="26" ry="8" fill="#000" opacity=".3"/>
 <path d="M60 158 C40 120 8 92 8 58 a52 52 0 0 1 104 0 c0 34 -32 62 -52 100z" fill="#ea4335" stroke="#a52714" stroke-width="4"/><circle cx="60" cy="58" r="20" fill="#7a1a0e"/><path d="M30 34 q14 -18 34 -18" stroke="#ff9d90" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`;
A.plane = `<svg viewBox="0 0 200 200" width="200" height="200"><path d="M100 8 q12 0 12 24 v46 l78 44 v18 l-78 -22 v40 l22 18 v14 l-34 -10 l-34 10 v-14 l22 -18 v-40 l-78 22 v-18 l78 -44 v-46 q0 -24 12 -24z" fill="#fff" stroke="#5a6b80" stroke-width="4" stroke-linejoin="round"/></svg>`;
A.wagon_phones = `<svg viewBox="0 0 420 260" width="420" height="260">
 <path d="M40 120 h300 l-20 80 h-260z" fill="#d93a2f" stroke="#8c1f18" stroke-width="5" stroke-linejoin="round"/><path d="M60 140 h264" stroke="#ff7a6e" stroke-width="5"/>
 ${Array.from({length: 16}, (_, i) => { const x = 60 + (i%8)*34 + (i > 7 ? 14 : 0), y = i > 7 ? 64 : 88, r = ((i*37)%30) - 15;
   return `<g transform="rotate(${r} ${x+14} ${y+24})"><rect x="${x}" y="${y}" width="30" height="52" rx="6" fill="#222"/><rect x="${x+3}" y="${y+4}" width="24" height="42" rx="3" fill="${i%3 ? '#8fd3ff' : '#b6f5c9'}"/><path d="M${x+8} ${y+30} l6 -8 l6 5 l6 -10" stroke="#e53935" stroke-width="2.5" fill="none"/></g>`; }).join('')}
 <circle cx="100" cy="210" r="30" fill="#333"/><circle cx="100" cy="210" r="12" fill="#bbb"/><circle cx="280" cy="210" r="30" fill="#333"/><circle cx="280" cy="210" r="12" fill="#bbb"/>
 <path d="M340 130 l60 -30" stroke="#5a3a20" stroke-width="10" stroke-linecap="round"/><path d="M392 92 l14 18" stroke="#5a3a20" stroke-width="10" stroke-linecap="round"/></svg>`;
// Pink-city palace facade (original stylisation inspired by Jaipur's latticed facades)
A.pink_palace = `<svg viewBox="0 0 600 700" width="600" height="700">
 <defs><linearGradient id="ppG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2a08a"/><stop offset="1" stop-color="#d8735d"/></linearGradient></defs>
 ${[0,1,2,3,4].map(k => { const w = 600 - k*90, x = (600-w)/2, y = 700 - (k+1)*120; return `<rect x="${x}" y="${y}" width="${w}" height="122" fill="url(#ppG)" stroke="#a84f3c" stroke-width="3"/>` +
   Array.from({length: Math.floor(w/60)}, (_, i) => { const cx = x + 30 + i*60; return `<path d="M${cx-18} ${y+100} v-46 q18 -30 36 0 v46z" fill="#7a2f24"/><path d="M${cx-18} ${y+56} q18 -30 36 0" stroke="#fff3e6" stroke-width="4" fill="none"/><rect x="${cx-22}" y="${y+100}" width="44" height="8" fill="#fff3e6"/><circle cx="${cx}" cy="${y+16}" r="5" fill="#fff3e6"/>`; }).join(''); }).join('')}
 ${[150,300,450].map(cx => `<path d="M${cx-34} 112 q34 -70 68 0z" fill="#f2a08a" stroke="#a84f3c" stroke-width="3"/><path d="M${cx} 52 v-20" stroke="#a84f3c" stroke-width="4"/>`).join('')}</svg>`;
// Berlin-style city gate (original stylisation: columns + attic + statue group)
A.city_gate_berlin = `<svg viewBox="0 0 640 480" width="640" height="480">
 <rect x="20" y="430" width="600" height="40" fill="#cdbf9a"/><rect x="30" y="120" width="580" height="50" fill="#e6d8b0" stroke="#9c8a5c" stroke-width="3"/>
 <rect x="150" y="70" width="340" height="52" fill="#e6d8b0" stroke="#9c8a5c" stroke-width="3"/>
 <path d="M250 70 l20 -40 h100 l20 40z" fill="#6f8f70"/><circle cx="320" cy="30" r="14" fill="#6f8f70"/>
 ${[50,130,210,290,370,450,530].map(x => `<rect x="${x}" y="170" width="44" height="262" fill="#efe3c0" stroke="#9c8a5c" stroke-width="3"/><path d="M${x+12} 180 v240 M${x+32} 180 v240" stroke="#c9b98e" stroke-width="3"/>`).join('')}</svg>`;
A.concert_gate = `<svg viewBox="0 0 700 600" width="700" height="600">
 <path d="M60 600 V160 q290 -200 580 0 V600 h-80 V200 q-210 -130 -420 0 V600z" fill="#2c1b4d" stroke="#ff5d8f" stroke-width="8"/>
 ${Array.from({length: 22}, (_, i) => { const a = Math.PI*(1 - i/21); const x = 350 + Math.cos(a)*270, y = 210 - Math.sin(a)*120; return `<circle class="bulb" cx="${x}" cy="${y}" r="10" fill="#ffe08a"/>`; }).join('')}
 <rect x="230" y="40" width="240" height="90" rx="20" fill="#ff5d8f"/><text x="350" y="104" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="64" fill="#fff">LIVE</text></svg>`;
A.cow = `<svg viewBox="0 0 320 240" width="320" height="240">
 <rect x="70" y="150" width="20" height="70" rx="8" fill="#e9e2d6"/><rect x="200" y="150" width="20" height="70" rx="8" fill="#e9e2d6"/><rect x="100" y="150" width="20" height="66" rx="8" fill="#d9d0c2"/><rect x="230" y="150" width="20" height="66" rx="8" fill="#d9d0c2"/>
 <ellipse cx="160" cy="130" rx="110" ry="60" fill="#f6f1e8"/><path d="M60 110 q-30 30 -10 70" stroke="#d9d0c2" stroke-width="8" fill="none" stroke-linecap="round"/>
 <ellipse cx="140" cy="110" rx="30" ry="20" fill="#c9b8a0" opacity=".6"/>
 <g><ellipse cx="282" cy="100" rx="38" ry="44" fill="#f6f1e8"/><ellipse cx="290" cy="126" rx="26" ry="18" fill="#f2b8b0"/><circle cx="282" cy="124" r="4" fill="#8a4a44"/><circle cx="298" cy="124" r="4" fill="#8a4a44"/>
 <circle cx="270" cy="92" r="7" fill="#222"/><circle cx="268" cy="90" r="2.5" fill="#fff"/><path d="M256 64 q-10 -24 6 -30 M300 62 q14 -22 -2 -30" stroke="#c9a46a" stroke-width="8" fill="none" stroke-linecap="round"/>
 <ellipse cx="248" cy="82" rx="14" ry="8" fill="#e9e2d6" transform="rotate(-30 248 82)"/></g></svg>`;
A.sun = `<svg viewBox="0 0 400 400" width="400" height="400"><defs><radialGradient id="sunG"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffd54a"/><stop offset=".55" stop-color="#ff9a2e"/><stop offset=".7" stop-color="#ff7a1a55"/><stop offset="1" stop-color="#ff7a1a00"/></radialGradient></defs><circle cx="200" cy="200" r="200" fill="url(#sunG)"/></svg>`;
A.planet_ringed = `<svg viewBox="0 0 400 260" width="400" height="260"><defs><radialGradient id="prG" cx="35%" cy="35%"><stop offset="0" stop-color="#ffe9b8"/><stop offset=".6" stop-color="#d9a35e"/><stop offset="1" stop-color="#7a5028"/></radialGradient></defs>
 <ellipse cx="200" cy="130" rx="190" ry="44" fill="none" stroke="#e8cf9a" stroke-width="14" opacity=".8"/><circle cx="200" cy="130" r="90" fill="url(#prG)"/><path d="M118 110 q82 20 164 0 M114 140 q86 20 172 0" stroke="#b07a40" stroke-width="8" opacity=".5" fill="none"/>
 <path d="M10 130 a190 44 0 0 0 380 0" fill="none" stroke="#f3dcae" stroke-width="14"/></svg>`;
A.planet_red = `<svg viewBox="0 0 200 200" width="200" height="200"><defs><radialGradient id="pdG" cx="35%" cy="35%"><stop offset="0" stop-color="#ffb08a"/><stop offset=".6" stop-color="#d1532f"/><stop offset="1" stop-color="#5a1a0e"/></radialGradient></defs><circle cx="100" cy="100" r="96" fill="url(#pdG)"/><circle cx="70" cy="120" r="12" fill="#a83a20" opacity=".5"/><circle cx="130" cy="70" r="8" fill="#a83a20" opacity=".5"/></svg>`;
A.planet_blue = `<svg viewBox="0 0 200 200" width="200" height="200"><defs><radialGradient id="pbG" cx="35%" cy="35%"><stop offset="0" stop-color="#d4f3ff"/><stop offset=".6" stop-color="#4aa3d9"/><stop offset="1" stop-color="#123a66"/></radialGradient></defs><circle cx="100" cy="100" r="96" fill="url(#pbG)"/><path d="M20 90 q80 14 160 0 M24 120 q76 12 152 0" stroke="#bfe9ff" stroke-width="6" opacity=".4" fill="none"/></svg>`;
A.mountain_road = `<svg viewBox="0 0 800 500" width="800" height="500"><defs><linearGradient id="mrS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd3ff"/><stop offset="1" stop-color="#e6f5ff"/></linearGradient></defs>
 <rect width="800" height="500" rx="40" fill="url(#mrS)"/><path d="M0 330 L160 140 L260 250 L400 90 L560 280 L660 170 L800 320 V500 H0z" fill="#6e8fb0"/><path d="M400 90 l-40 48 l24 -6 l16 22 l18 -28 l22 6z M160 140 l-30 36 l20 -4 l12 14 l14 -20z" fill="#fff"/>
 <path d="M0 400 L800 360 V500 H0z" fill="#5fae6a"/><path d="M380 500 q20 -80 140 -130 q60 -20 120 -24" stroke="#555" stroke-width="40" fill="none"/><path d="M380 500 q20 -80 140 -130 q60 -20 120 -24" stroke="#ffe08a" stroke-width="4" stroke-dasharray="14 14" fill="none"/>
 <g transform="translate(660 40)"><rect x="0" y="60" width="16" height="20" fill="#ccc"/><rect x="24" y="44" width="16" height="36" fill="#ccc"/><rect x="48" y="26" width="16" height="54" fill="#ccc"/><rect x="72" y="8" width="16" height="72" fill="#ccc"/><path d="M-4 0 L96 86" stroke="#e53935" stroke-width="9" stroke-linecap="round"/></g></svg>`;
A.mobile_tower = `<svg viewBox="0 0 200 420" width="200" height="420"><path d="M100 30 L40 410 M100 30 L160 410 M64 260 h72 M74 180 h52 M84 110 h32 M52 340 h96 M64 260 L148 340 M136 260 L52 340 M74 180 L136 260 M126 180 L64 260" stroke="#c94a3a" stroke-width="8" fill="none" stroke-linecap="round"/>
 <rect x="70" y="60" width="16" height="44" fill="#ddd"/><rect x="114" y="60" width="16" height="44" fill="#ddd"/><circle cx="100" cy="24" r="10" fill="#ff5d5d"/>
 <g class="waves" stroke="#5ff2d8" stroke-width="6" fill="none" stroke-linecap="round"><path d="M134 10 q20 14 0 30"/><path d="M146 0 q34 24 0 50"/><path d="M66 10 q-20 14 0 30"/><path d="M54 0 q-34 24 0 50"/></g></svg>`;
// Scooter for two riders, facing right, phone mount on the handlebar (rider bodies go behind it)
A.scooter_ride = `<svg viewBox="0 0 560 300" width="560" height="300">
 <ellipse cx="280" cy="288" rx="250" ry="12" fill="#000" opacity=".25"/>
 <circle cx="110" cy="236" r="50" fill="#1e1e24"/><circle cx="110" cy="236" r="24" fill="#c9ced6"/><circle cx="110" cy="236" r="8" fill="#555"/>
 <circle cx="460" cy="236" r="50" fill="#1e1e24"/><circle cx="460" cy="236" r="24" fill="#c9ced6"/><circle cx="460" cy="236" r="8" fill="#555"/>
 <path d="M40 200 q0 -80 90 -86 h170 q40 0 60 40 l20 40 h-340z" fill="#c8323c"/><path d="M60 168 q20 -40 80 -44" stroke="#ff7a80" stroke-width="8" fill="none" stroke-linecap="round"/>
 <path d="M60 116 q90 -26 220 -4 l-6 22 q-110 -16 -208 4z" fill="#2a2a30"/>
 <path d="M380 196 l60 -150 q8 -16 24 -12 l12 4 l-50 160z" fill="#c8323c"/><path d="M380 214 h120 q20 0 24 18 h-150z" fill="#c8323c"/>
 <rect x="300" y="190" width="90" height="16" rx="6" fill="#8c1f28"/>
 <path d="M452 40 l-40 -8" stroke="#2a2a30" stroke-width="10" stroke-linecap="round"/><circle cx="486" cy="70" r="16" fill="#fff2b0" stroke="#8c1f28" stroke-width="5"/>
 <rect x="436" y="-8" width="40" height="64" rx="8" fill="#222" transform="rotate(12 456 24)"/><rect x="441" y="-2" width="30" height="50" rx="5" fill="#8fd3ff" transform="rotate(12 456 24)"/>
 <path d="M20 220 h40" stroke="#9aa" stroke-width="10" stroke-linecap="round"/></svg>`;
