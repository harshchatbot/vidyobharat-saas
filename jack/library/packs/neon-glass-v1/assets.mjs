// JACK asset pack "Neon Glass" v1 — original SVG explainer assets (2026-11-27).
// Every asset: 400x400 viewBox, transparent, dark glass bodies with gold/teal neon rims.
const G = '#ffd27a', G2 = '#f6bd55', T = '#4fd1c5', T2 = '#9ff7e0', R = '#ff6b6b', GR = '#3fbf8f', INK = '#0d1a1b';
export const DEFS = `
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4447"/><stop offset="1" stop-color="#0c1718"/></linearGradient>
<linearGradient id="glassT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a6064"/><stop offset="1" stop-color="#14272a"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="1" stop-color="#d98f2f"/></linearGradient>
<linearGradient id="teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8fff0"/><stop offset="1" stop-color="#2a9d8f"/></linearGradient>
<linearGradient id="chipTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3f44"/><stop offset="1" stop-color="#15181b"/></linearGradient>
<filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>`;
const shadow = (cx = 200, cy = 350, rx = 130) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx*.18}" fill="#000" opacity=".45" filter="url(#soft)"/>`;
const iso = (x, y, w, d, h, top, left, right, stroke = G) => { // isometric box, origin = top-front corner
  const c = .5; const A = [x, y], B = [x + w, y + w*c], C = [x + w - d, y + w*c + d*c], Dp = [x - d, y + d*c];
  const P = p => p.join(',');
  return `<polygon points="${P(A)} ${P(B)} ${P(C)} ${P(Dp)}" fill="${top}" stroke="${stroke}" stroke-width="2.5"/>
   <polygon points="${P(Dp)} ${P(C)} ${C[0]},${C[1]+h} ${Dp[0]},${Dp[1]+h}" fill="${left}" stroke="${stroke}" stroke-width="2.5"/>
   <polygon points="${P(C)} ${P(B)} ${B[0]},${B[1]+h} ${C[0]},${C[1]+h}" fill="${right}" stroke="${stroke}" stroke-width="2.5"/>`;
};
const card = (x, y, w, h, rim = G, r = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#glass)" stroke="${rim}" stroke-width="4" filter="url(#glw)"/>`;
const txt = (x, y, s, c, t, f = 'Inter', w = 800, a = 'middle') => `<text x="${x}" y="${y}" font-family="${f}" font-weight="${w}" font-size="${s}" fill="${c}" text-anchor="${a}">${t}</text>`;
const mono = (x, y, s, c, t, a = 'middle') => txt(x, y, s, c, t, 'JetBrains Mono,monospace', 800, a);
const lines = (x, y, w, n, gap = 22, c = '#5d8a86') => [...Array(n)].map((_, i) => `<rect x="${x}" y="${y + i*gap}" width="${w*(i % 3 === 2 ? .6 : i % 2 ? .82 : 1)}" height="9" rx="4.5" fill="${c}"/>`).join('');

export const ASSETS = {
  cpu: { tags: ['cpu','processor','chip','hardware','compute'], svg: () => `${shadow(200,330,150)}
    ${[...Array(9)].map((_, i) => `<line x1="${110+i*22}" y1="250" x2="${90+i*22}" y2="290" stroke="${G}" stroke-width="5"/>`).join('')}
    ${iso(200,70,170,170,26,'url(#chipTop)','#1b1f22','#24292d')}
    ${iso(200,118,95,95,10,'url(#gold)','#a86b20','#c98a35','#fff3')}
    ${mono(200,200,30,INK,'CPU')}` },
  ram: { tags: ['ram','memory','dimm','hardware'], svg: () => `${shadow(200,300,170)}
    <g transform="translate(40 120) skewY(-8)"><rect width="320" height="120" rx="10" fill="#1d6b4f" stroke="${G}" stroke-width="3"/>
    ${[...Array(6)].map((_, i) => `<rect x="${18+i*50}" y="22" width="38" height="56" rx="4" fill="#15181b" stroke="#4d5a5a" stroke-width="2"/>`).join('')}
    ${[...Array(30)].map((_, i) => `<rect x="${10+i*10.2}" y="96" width="6" height="22" fill="url(#gold)"/>`).join('')}</g>
    ${mono(200,95,30,G,'RAM')}` },
  ssd: { tags: ['ssd','storage','disk','nand','flash'], svg: () => `${shadow(200,320,150)}
    ${iso(200,110,190,120,22,'url(#glassT)','#0f1d1f','#16292b',T)}
    ${iso(200,140,80,50,6,'url(#chipTop)','#111','#222','#9ff7e0aa')}
    ${mono(250,240,22,T2,'SSD')}
    ${[...Array(5)].map((_, i) => `<circle cx="${130+i*16}" cy="${190+i*8}" r="4" fill="${T2}" filter="url(#glw)"/>`).join('')}` },
  server: { tags: ['server','rack','datacenter','backend','api'], svg: () => `${shadow(200,370,120)}
    ${iso(200,40,120,110,250,'#1f3336','#0f1a1b','#162628',T)}
    ${[...Array(6)].map((_, i) => `<g transform="translate(0 ${i*38})"><polygon points="94,${110} 186,${156} 186,${176} 94,${130}" fill="#0a1213" stroke="#2c4a4a" stroke-width="2"/>
      <circle cx="110" cy="${124}" r="4" fill="${i%2?G:T2}" filter="url(#glw)"/><circle cx="124" cy="${131}" r="4" fill="${T2}" filter="url(#glw)"/></g>`).join('')}` },
  database: { tags: ['database','db','sql','storage','table'], svg: () => `${shadow(200,345,120)}
    ${[2,1,0].map(i => `<g transform="translate(0 ${i*70})"><path d="M90 110 v60 a110 34 0 0 0 220 0 v-60" fill="url(#glass)" stroke="${T}" stroke-width="4"/>
     <ellipse cx="200" cy="110" rx="110" ry="34" fill="#25494c" stroke="${T}" stroke-width="4" filter="url(#glw)"/></g>`).join('')}
    ${[0,1,2].map(i => `<circle cx="275" cy="${185+i*70}" r="6" fill="${G}" filter="url(#glw)"/>`).join('')}` },
  gpu: { tags: ['gpu','graphics','ai','compute','cuda'], svg: () => `${shadow(200,320,170)}
    ${iso(205,90,210,130,40,'#1b2224','#0d1112','#141a1c',G)}
    <ellipse cx="160" cy="160" rx="44" ry="22" fill="#0a0e0f" stroke="${G}" stroke-width="3"/><ellipse cx="250" cy="205" rx="44" ry="22" fill="#0a0e0f" stroke="${G}" stroke-width="3"/>
    ${mono(205,300,24,G,'GPU')}` },
  router: { tags: ['router','wifi','network','home'], svg: () => `${shadow(200,330,140)}
    ${iso(200,180,170,90,40,'#1f3336','#0f1a1b','#162628',T)}
    ${[0,1].map(i => `<line x1="${150+i*110}" y1="${195+i*30}" x2="${135+i*110}" y2="${90+i*30}" stroke="${T}" stroke-width="8" stroke-linecap="round"/>`).join('')}
    ${[0,1,2].map(i => `<circle cx="${160+i*28}" cy="${262+i*14}" r="5" fill="${GR}" filter="url(#glw)"/>`).join('')}
    ${[40,70,100].map(r => `<path d="M${200-r} ${110-r*.2} a${r} ${r} 0 0 1 ${2*r} 0" stroke="${T2}" stroke-width="7" fill="none" opacity="${1.2-r/100}" filter="url(#glw)"/>`).join('')}` },
  wifi: { tags: ['wifi','wireless','signal','network'], svg: () => [50,95,140].map((r, i) => `<path d="M${200-r} ${250-r*.55} q${r} ${-r*.9} ${2*r} 0" stroke="${i===0?G:T2}" stroke-width="24" fill="none" stroke-linecap="round" filter="url(#glw)"/>`).join('') + `<circle cx="200" cy="270" r="20" fill="${G}" filter="url(#glw)"/>` },
  cable: { tags: ['cable','wire','fiber','ethernet','signal'], svg: () => `<path d="M40 300 C140 300 120 100 240 120 S330 200 370 110" stroke="#7a4a1c" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M40 300 C140 300 120 100 240 120 S330 200 370 110" stroke="#e08a3a" stroke-width="18" fill="none" stroke-linecap="round"/>
    <path d="M40 300 C140 300 120 100 240 120 S330 200 370 110" stroke="${T2}" stroke-width="5" fill="none" stroke-dasharray="16 26" filter="url(#glw)"/>
    <circle cx="370" cy="110" r="22" fill="url(#gold)" stroke="#fff6" stroke-width="3"/>` },
  phone: { tags: ['phone','mobile','app','device','smartphone'], svg: () => `${shadow(200,370,90)}
    <rect x="118" y="30" width="164" height="330" rx="34" fill="#11191a" stroke="#4b5a5c" stroke-width="5"/><rect x="128" y="40" width="144" height="310" rx="26" fill="#f5f1e8"/>
    <rect x="175" y="48" width="50" height="12" rx="6" fill="#11191a"/>${txt(145,95,24,'#1b2223','Notes','Inter',800,'start')}${lines(145,115,110,4,20,'#d8d0c0')}
    <rect x="142" y="300" width="116" height="36" rx="12" fill="url(#gold)"/>${txt(200,325,20,'#1b1306','Save')}` },
  laptop: { tags: ['laptop','computer','developer','device'], svg: () => `${shadow(200,330,170)}
    <rect x="80" y="80" width="240" height="160" rx="14" fill="#11191a" stroke="#4b5a5c" stroke-width="5"/><rect x="92" y="92" width="216" height="136" rx="6" fill="#0b1416"/>
    ${mono(108,124,16,T2,'$ curl -X POST','start')}${mono(108,150,16,G,'{ "ok": true }','start')}${lines(108,170,150,3,18,'#2c4a4a')}
    <path d="M50 250 h300 l-24 34 h-252 z" fill="#2a3436" stroke="#4b5a5c" stroke-width="4"/>` },
  cloud: { tags: ['cloud','server','hosting','internet','aws'], svg: () => `<path d="M110 280 a70 70 0 0 1 10 -138 a90 90 0 0 1 170 20 a62 62 0 0 1 0 118 z" fill="url(#glass)" stroke="${T2}" stroke-width="6" filter="url(#glw)"/>
    ${[0,1,2].map(i => `<line x1="${160+i*40}" y1="300" x2="${160+i*40}" y2="${350+i%2*14}" stroke="${G}" stroke-width="5"/><circle cx="${160+i*40}" cy="${354+i%2*14}" r="7" fill="${G}" filter="url(#glw)"/>`).join('')}` },
  globe: { tags: ['internet','globe','web','world','network'], svg: () => `<circle cx="200" cy="200" r="140" fill="url(#glass)" stroke="${T2}" stroke-width="5" filter="url(#glw)"/>
    <ellipse cx="200" cy="200" rx="60" ry="140" fill="none" stroke="${T}" stroke-width="3"/><ellipse cx="200" cy="200" rx="140" ry="50" fill="none" stroke="${T}" stroke-width="3"/><line x1="60" y1="200" x2="340" y2="200" stroke="${T}" stroke-width="3"/>
    ${[[120,140],[270,120],[300,250],[150,280],[220,200]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${G}" filter="url(#glw)"/>`).join('')}
    <path d="M120 140 L220 200 L270 120 M220 200 L300 250 M220 200 L150 280" stroke="${G}" stroke-width="3" opacity=".8" fill="none"/>` },
  browser: { tags: ['browser','website','web page','ui','frontend'], svg: () => `${card(40,70,320,260,T)}
    <path d="M40 120 h320" stroke="${T}" stroke-width="3"/>${[0,1,2].map(i => `<circle cx="${70+i*24}" cy="96" r="7" fill="${[R,G,GR][i]}"/>`).join('')}
    <rect x="130" y="86" width="200" height="22" rx="11" fill="#0b1416" stroke="#2c4a4a"/>
    <rect x="66" y="142" width="120" height="90" rx="10" fill="#1d3a3c"/>${lines(204,148,130,4,22)}${lines(66,252,270,3,22)}` },
  search: { tags: ['search','google','query','find','search bar'], svg: () => `<rect x="30" y="160" width="340" height="80" rx="40" fill="url(#glass)" stroke="${T2}" stroke-width="5" filter="url(#glw)"/>
    ${txt(64,211,25,'#cfe8e3','machine learning','Inter',600,'start')}<circle cx="320" cy="196" r="17" fill="none" stroke="${G}" stroke-width="6"/><line x1="332" y1="209" x2="346" y2="223" stroke="${G}" stroke-width="7" stroke-linecap="round"/>` },
  json: { tags: ['json','request','payload','api','data'], svg: () => `${card(60,60,280,280,G)}${mono(200,110,22,'#8fb3ae','REQUEST · JSON')}
    ${mono(90,160,26,'#cfe8e3','{','start')}${mono(110,200,22,G,'"note":','start')}${mono(110,236,22,T2,'"Buy milk"','start')}${mono(110,272,22,G,'"user": 42','start')}${mono(90,312,26,'#cfe8e3','}','start')}` },
  terminal: { tags: ['terminal','code','cli','command','developer'], svg: () => `${card(40,70,320,260,'#8fb3ae')}${[0,1,2].map(i => `<circle cx="${70+i*24}" cy="98" r="7" fill="${[R,G,GR][i]}"/>`).join('')}
    ${mono(66,150,22,GR,'$','start')}${mono(90,150,22,'#cfe8e3','npm run build','start')}${mono(66,190,20,'#8fb3ae','compiling…','start')}${mono(66,226,20,T2,'✓ done in 1.2s','start')}<rect x="66" y="250" width="16" height="26" fill="${G}"/>` },
  code: { tags: ['code','function','programming','source'], svg: () => `${card(40,60,320,280,T)}
    ${mono(70,120,24,'#d79cff','def','start')}${mono(130,120,24,'#cfe8e3','save(note):','start')}
    ${mono(100,165,24,'#cfe8e3','db.','start')}${mono(150,165,24,T2,'insert(note)','start')}
    ${mono(100,210,24,'#d79cff','return','start')}${mono(200,210,24,G,'200','start')}${lines(70,250,250,3,22,'#2c4a4a')}` },
  api: { tags: ['api','endpoint','rest','http','backend'], svg: () => `${card(30,130,340,140,T)}
    <rect x="52" y="168" width="98" height="60" rx="14" fill="${GR}"/>${mono(101,208,28,INK,'POST')}${mono(170,208,28,'#cfe8e3','/notes','start')}
    <circle cx="335" cy="198" r="12" fill="${GR}" filter="url(#glw)"/>` },
  user: { tags: ['user','person','avatar','customer','you'], svg: () => `<circle cx="200" cy="140" r="62" fill="url(#teal)" filter="url(#glw)"/><path d="M90 330 a110 110 0 0 1 220 0 z" fill="url(#teal)" filter="url(#glw)"/>` },
  chat: { tags: ['chat','question','message','prompt','bubble'], svg: () => `<path d="M50 90 h300 a30 30 0 0 1 30 30 v120 a30 30 0 0 1 -30 30 h-200 l-60 50 v-50 h-40 a30 30 0 0 1 -30 -30 v-120 a30 30 0 0 1 30 -30 z" fill="url(#glass)" stroke="${T2}" stroke-width="5" filter="url(#glw)"/>
    ${txt(200,170,34,'#f1eee8','What is RAG?')}${lines(90,200,220,2,26)}` },
  document: { tags: ['document','file','page','pdf','doc'], svg: () => `${shadow(200,360,100)}<path d="M110 40 h140 l60 60 v250 h-200 z" fill="#eef2f1" stroke="#fff" stroke-width="3"/><path d="M250 40 v60 h60" fill="#cdd6d4"/>
    ${lines(135,130,150,9,22,'#9fb0ad')}` },
  doc_stack: { tags: ['documents','files','corpus','knowledge base'], svg: () => [2,1,0].map(i => `<g transform="translate(${i*28-28} ${-i*22+22}) rotate(${i*5-5} 200 200)"><path d="M120 60 h120 l50 50 v220 h-170 z" fill="${i? '#cfd8d6':'#eef2f1'}" stroke="#fff" stroke-width="3"/>${lines(140,140,120,7,22,'#9fb0ad')}</g>`).join('') },
  chunks: { tags: ['chunks','split','tokens','rag','segments'], svg: () => [0,1,2,3].map(i => `<g transform="translate(${(i%2)*150+40} ${Math.floor(i/2)*150+50}) rotate(${(i-1.5)*4})"><rect width="130" height="110" rx="16" fill="url(#glass)" stroke="${[T2,G,T2,G][i]}" stroke-width="4" filter="url(#glw)"/>${lines(18,22,94,4,20)}</g>`).join('') },
  embedding: { tags: ['embedding','vector','numbers','semantic','ai'], svg: () => `${card(30,140,340,120,T2)}${mono(200,211,24,T2,'[0.12, -0.43, 0.87]')}
    ${[...Array(8)].map((_, i) => `<rect x="${60+i*36}" y="${100-Math.abs(Math.sin(i*1.7))*60}" width="22" height="${Math.abs(Math.sin(i*1.7))*60+20}" rx="4" fill="${i%2?G:T}" opacity=".9"/>`).join('')}` },
  vector_space: { tags: ['vector search','clusters','similarity','nearest neighbour'], svg: () => `${[...Array(60)].map((_, i) => { const c = i%3, a = i*2.39, r = 20 + (i*37)%60; const cx = [130,270,200][c] + Math.cos(a)*r, cy = [150,170,290][c] + Math.sin(a)*r*.8; return `<circle cx="${cx}" cy="${cy}" r="${4+i%3*2}" fill="${[T2,G,'#d79cff'][c]}" filter="url(#glw)"/>`; }).join('')}
    <circle cx="270" cy="170" r="34" fill="none" stroke="#fff" stroke-width="4"/><line x1="236" y1="170" x2="304" y2="170" stroke="#fff" stroke-width="2"/><line x1="270" y1="136" x2="270" y2="204" stroke="#fff" stroke-width="2"/>` },
  llm: { tags: ['llm','ai','model','gpt','neural'], svg: () => `${shadow(200,345,130)}
    ${[...Array(7)].map((_, i) => `<line x1="${110+i*30}" y1="60" x2="${110+i*30}" y2="340" stroke="${G}" stroke-width="5"/><line x1="60" y1="${110+i*30}" x2="340" y2="${110+i*30}" stroke="${G}" stroke-width="5"/>`).join('')}
    <rect x="90" y="90" width="220" height="220" rx="30" fill="url(#chipTop)" stroke="${G}" stroke-width="6" filter="url(#glw)"/>${txt(200,222,74,'#f1eee8','LLM')}` },
  lock: { tags: ['lock','secure','tls','https','encryption','security'], svg: () => `<path d="M135 180 v-50 a65 65 0 0 1 130 0 v50" stroke="${GR}" stroke-width="26" fill="none"/>
    <rect x="95" y="170" width="210" height="170" rx="34" fill="url(#glass)" stroke="${GR}" stroke-width="6" filter="url(#glw)"/><circle cx="200" cy="245" r="22" fill="${GR}"/><rect x="191" y="250" width="18" height="50" rx="8" fill="${GR}"/>` },
  shield: { tags: ['shield','auth','security','protection','verified'], svg: () => `<path d="M200 40 l130 50 v90 c0 90 -60 150 -130 180 c-70 -30 -130 -90 -130 -180 v-90 z" fill="url(#glass)" stroke="${GR}" stroke-width="7" filter="url(#glw)"/>
    <path d="M140 200 l45 45 l80 -90" stroke="${GR}" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  key: { tags: ['key','token','api key','auth','password'], svg: () => `<circle cx="130" cy="200" r="70" fill="none" stroke="url(#gold)" stroke-width="30" filter="url(#glw)"/><path d="M195 200 h160 v40 M310 200 v34" stroke="url(#gold)" stroke-width="30" fill="none" stroke-linejoin="round"/>` },
  stopwatch: { tags: ['latency','time','speed','fast','milliseconds','timer'], svg: () => `<rect x="180" y="40" width="40" height="30" rx="6" fill="${G}"/><circle cx="200" cy="220" r="140" fill="url(#glass)" stroke="${G}" stroke-width="8" filter="url(#glw)"/>
    ${[...Array(12)].map((_, i) => `<line x1="${200+Math.cos(i*Math.PI/6)*118}" y1="${220+Math.sin(i*Math.PI/6)*118}" x2="${200+Math.cos(i*Math.PI/6)*130}" y2="${220+Math.sin(i*Math.PI/6)*130}" stroke="${T}" stroke-width="5"/>`).join('')}
    <line x1="200" y1="220" x2="280" y2="150" stroke="${G}" stroke-width="9" stroke-linecap="round"/><circle cx="200" cy="220" r="12" fill="${G}"/>${mono(200,300,34,T2,'~1 ns')}` },
  check: { tags: ['success','check','ok','passed','hit'], svg: () => `<circle cx="200" cy="200" r="140" fill="${GR}" filter="url(#glw)"/><path d="M130 205 l50 50 l95 -105" stroke="#06120c" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  cross: { tags: ['error','fail','miss','wrong','denied'], svg: () => `<circle cx="200" cy="200" r="140" fill="${R}" filter="url(#glw)"/><path d="M140 140 l120 120 M260 140 l-120 120" stroke="#1a0606" stroke-width="30" stroke-linecap="round"/>` },
  warning: { tags: ['warning','alert','danger','caution'], svg: () => `<path d="M200 50 l160 280 h-320 z" fill="url(#gold)" stroke="#fff6" stroke-width="5" stroke-linejoin="round" filter="url(#glw)"/><rect x="186" y="140" width="28" height="110" rx="12" fill="${INK}"/><circle cx="200" cy="285" r="17" fill="${INK}"/>` },
  cache_pyramid: { tags: ['cache','memory hierarchy','l1','l2','l3','ram'], svg: () => [['L1',G,70],['L2','#e8b46a',115],['L3',T,160],['RAM','#2a9d8f',205]].map(([l,c,w],i) => `<g><path d="M${200-w} ${100+i*62} h${2*w} l14 52 h${-2*w-28} z" fill="url(#glass)" stroke="${c}" stroke-width="5" filter="url(#glw)"/>${txt(200,138+i*62,30,c,l)}</g>`).join('') },
  bar_chart: { tags: ['chart','stats','comparison','bars','numbers'], svg: () => `${card(30,60,340,280,T)}${[['L1',.08,G],['L3',.25,'#e8b46a'],['RAM',.95,R]].map(([l,v,c],i) => `${txt(60,140+i*70,26,'#cfe8e3',l,'Inter',700,'start')}<rect x="130" y="${115+i*70}" width="${210*v}" height="34" rx="8" fill="${c}" filter="url(#glw)"/>`).join('')}` },
  hero_number: { tags: ['hero number','stat','big number','metric'], svg: () => `${txt(200,245,150,'#ffd27a','100×')}`.replace('<text','<text filter="url(#glw)"') },
  magnifier: { tags: ['search','inspect','crawl','analyze','zoom'], svg: () => `<circle cx="170" cy="170" r="100" fill="#4fd1c522" stroke="${T2}" stroke-width="22" filter="url(#glw)"/><line x1="245" y1="245" x2="340" y2="340" stroke="url(#gold)" stroke-width="40" stroke-linecap="round"/>` },
  gear: { tags: ['settings','process','engine','config','pipeline'], svg: () => `<g filter="url(#glw)"><path d="${[...Array(16)].map((_, i) => { const a = i*Math.PI/8, r = i%2 ? 110 : 140; return `${i?'L':'M'}${200+Math.cos(a)*r} ${200+Math.sin(a)*r}`; }).join(' ')} Z" fill="url(#glass)" stroke="${G}" stroke-width="6" stroke-linejoin="round"/></g><circle cx="200" cy="200" r="45" fill="#0b1416" stroke="${T2}" stroke-width="8"/>` },
  bell: { tags: ['notification','bell','alert','push'], svg: () => `<path d="M200 60 a90 90 0 0 1 90 90 v80 l40 50 h-260 l40 -50 v-80 a90 90 0 0 1 90 -90 z" fill="url(#gold)" stroke="#fff6" stroke-width="4" filter="url(#glw)"/><circle cx="200" cy="310" r="28" fill="${G2}"/><circle cx="290" cy="90" r="30" fill="${R}"/>${txt(290,101,32,'#fff','1')}` },
  ranked_list: { tags: ['results','ranking','search results','top 3','list'], svg: () => `${card(30,50,340,300,'#8fb3ae')}${[0,1,2].map(i => `<rect x="54" y="${80+i*86}" width="292" height="70" rx="14" fill="${i? '#132426':'#1d4a3c'}" stroke="${i?'#2c4a4a':GR}" stroke-width="3"/>${txt(82,126+i*86,30,i?'#8fb3ae':GR,i+1)}${lines(110,100+i*86,200,2,22,i?'#3a5a58':'#5fd0a0')}`).join('')}` },
  crawler: { tags: ['crawler','spider','bot','indexing','scraper'], svg: () => `${[0,1,2].map(i => `<g transform="translate(${[40,250,260][i]} ${[60,40,240][i]})"><rect width="110" height="80" rx="12" fill="url(#glass)" stroke="${T}" stroke-width="3"/>${lines(14,24,80,2,20)}</g>`).join('')}
    <path d="M150 100 L200 200 L250 80 M200 200 L260 270" stroke="${G}" stroke-width="4" stroke-dasharray="10 8" fill="none"/><circle cx="200" cy="200" r="46" fill="url(#gold)" filter="url(#glw)"/><rect x="172" y="186" width="56" height="30" rx="12" fill="${INK}"/><circle cx="188" cy="201" r="7" fill="${T2}"/><circle cx="212" cy="201" r="7" fill="${T2}"/>` },
  arrow: { tags: ['arrow','flow','next','direction','transfer'], svg: () => `<path d="M40 200 h250" stroke="#f6bd55" stroke-width="36" stroke-linecap="round" filter="url(#glw)"/><path d="M260 130 l90 70 l-90 70 z" fill="${G}" filter="url(#glw)"/>` },
  packet: { tags: ['packet','data','request','message','payload'], svg: () => `<rect x="70" y="140" width="260" height="120" rx="36" fill="url(#gold)" filter="url(#glw)"/>${mono(200,214,40,'#1b1306','JSON')}${[...Array(4)].map((_, i) => `<line x1="${20+i*8}" y1="${170+i*20}" x2="${60+i*4}" y2="${170+i*20}" stroke="${G}" stroke-width="5" stroke-linecap="round" opacity="${.9-i*.15}"/>`).join('')}` },
};
