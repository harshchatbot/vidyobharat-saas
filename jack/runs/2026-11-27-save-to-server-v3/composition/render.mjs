// JACK v3 scene: true 3D camera (position + yaw/pitch/roll) over a projected grid world,
// a mascot ("Bit"), a wire-tunnel zoom, an SSD cell write, kinetic typography and a CTA.
import { mountBit, poseBit } from './bit/bit.mjs';
const words = (await (await fetch('alignment.json')).json()).words;
const ENV = await (await fetch('env.json')).json();
const D = 24, F = 1000, FLOOR = 700;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp(x); return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2; };
const outBack = x => { x = clamp(x); const c = 1.9; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
const seg = (t,a,b) => clamp((t-a)/(b-a));
const $ = id => document.getElementById(id);
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length-1; i++) { const a = keys[i], b = keys[i+1];
    if (t <= b[0]) { const u = ease((t-a[0])/(b[0]-a[0])); return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u); } }
  return keys.at(-1).slice(1);
}
// ---------- plan ----------
const CAM = [ // t, x, y, z, yaw, pitch, roll
  [0, 0,0,180, 0,0,0], [0.9, 0,0,120, 0,0,-2],
  [1.6, -650,-900,-1700, 12,16,-7], [3.6, -250,-750,-1300, -5,14,-3],
  [4.2, 420,-150,130, 0,2,0], [6.0, 440,-150,230, 0,0,3],
  [6.45, 0,330,620, 0,24,12], [6.95, 0,560,960, 0,32,24],
  [8.95, 150,-100,3800, 6,2,-6], [10.7, 200,-80,4150, 3,2,0],
  [11.3, 1250,250,4700, 0,0,0], [13.85, 1250,250,4700, 0,0,0],
  [13.9, -100,-380,3500, 0,9,5], [15.3, -150,-330,3900, -3,8,2],
  [15.6, 600,-900,2200, 0,15,0], [15.95, 120,-280,-400, 6,5,-5], [16.7, 0,0,200, 0,0,0], [17.5, 0,0,160, 0,0,0], [21.5, 0,-60,60, 0,0,0]];
const OBJ = {
  phone:   { n:560, card:1, keys:[[0,0,0,1000,460,1],[6.2,0,0,1000,460,1],[6.4,0,0,1000,460,0],[15.2,0,0,1000,460,0],[15.6,0,0,1000,460,1],[17.4,0,0,1000,460,1],[17.9,0,200,1000,380,0]] },
  network: { n:418, keys:[[0,-150,-250,3300,1000,.85],[9.0,-150,-250,3300,1000,.85],[9.6,-150,-250,3300,1000,0]] },
  servers: { n:418, keys:[[0,700,0,5600,720,1]] },
  backup:  { n:418, keys:[[0,-950,0,6300,620,.95]] },
  disk:    { n:418, keys:[[0,1300,300,5200,420,1]] },
  json:    { n:520, card:1, keys:[[0,520,-250,950,300,0],[4.0,520,-250,950,300,0],[4.4,520,-250,950,560,1],[6.05,520,-250,950,560,1],[6.35,520,-250,950,640,0]] },
  badge:   { n:560, card:1, keys:[[0,180,-260,4950,500,0],[9.45,180,-260,4950,500,0],[9.8,180,-230,4950,540,1],[10.75,180,-230,4950,540,1],[11.0,180,-280,4950,500,0]] },
};
const BIT = [[0,330,-260,950,230,1],[3.6,330,-260,950,230,1],[4.2,520,-250,950,240,1],[6.2,520,-250,950,240,1],[6.6,0,540,1120,170,1],[6.95,0,640,1200,150,1],
  [8.95,150,80,4950,230,1],[10.75,150,80,4950,230,1],[11.3,1250,280,5200,60,0],[16.7,230,330,950,0,0],[17.0,230,330,950,220,1],[21.5,230,330,950,220,1]];
const CABLE = [[0,FLOOR,1050],[0,FLOOR,2200],[450,FLOOR,3700],[700,FLOOR,5300]];
const BEATS = [ // NEW time. text (| = new line), class, t0, t1
  ['YOU TAP <em>SAVE.</em>','big',-0.5,0.98], ['YOUR NOTE →|<em>BITS</em>','big',1.0,2.8],
  ['&lt; 1 SECOND','gold',3.81,4.8], ['A TRIP YOU|<em>NEVER SEE</em>','big',4.82,6.33],
  ['{ JSON }','mono',7.35,7.95], ['LOCKED · TLS','stamp green',7.96,8.75], ['DOWN THE <em>WIRE</em>','big',8.78,10.05],
  ['ELECTRIC|PULSES','gold',10.1,11.3], ['WHO AM|I?','big',11.85,12.68], ['VERIFIED ✓','stamp green',12.68,13.1],
  ['TINY|CHARGES','gold',14.05,15.1], ['1 0 1 1 0 1','mono',15.12,16.2], ['BACKUP COPY','stamp',16.3,17.7],
  ['200 OK','gold huge',18.1,19.1], ['SAVED!','stamp green',19.16,19.95]];
const WARP = [[0,0],[0.98,0.95],[3.81,0.95],[6.38,3.76],[7.48,4.93],[7.96,5.41],[8.59,6.1],[9.3,6.95],[11.3,8.95],[11.37,9.03],[12.68,10.42],[13.03,10.82],[13.6,11.35],[16.2,13.85],[16.29,13.93],[17.75,15.37],[19.16,16.73],[19.97,17.53],[24,21.5]];
const warp = n => { for (let i = 0; i < WARP.length-1; i++) { const [a,b] = [WARP[i], WARP[i+1]]; if (n <= b[0]) return a[1] + (b[1]-a[1])*(n-a[0])/(b[0]-a[0]); } return WARP.at(-1)[1]; };
const INTRO = [0.98, 3.81];
const INTRO_CAM = [[0.98, 0,0,120, 0,0,-2],[1.8, 0,-20,60, 0,0,0],[2.35, 200,-170,420, 0,0,3],[3.6, 230,-180,360, 0,0,-2],[3.81, 0,-10,118, 0,0,-2]];
const INTRO_BIT = [[0.98,0,-60,1000,0,0],[1.85,0,-60,1000,10,0],[2.3,250,-180,900,300,1],[3.62,250,-180,900,300,1],[3.81,330,-260,950,230,1]];
let NT = 0;
const STEPS = ['TAP','PACK','WIRE','CHECK','STORE','REPLY'], STEP_AT = [0,3.76,6.3,9.0,10.8,15.35,16.7];
const TUN = [6.95, 8.95], CELLS = [11.35, 13.85], CTA = 17.55;
// ---------- setup ----------
const fl = $('floor').getContext('2d'), fx = $('fx').getContext('2d');
const objs = Object.entries(OBJ).map(([id,o]) => ({ id, ...o, el: $(id) }));
for (const o of objs) if (o.el.querySelector(':scope>img')) o.el.style.width = o.n + 'px';
for (const s of STEPS) { const e = document.createElement('div'); e.className = 'st'; e.textContent = s; $('stepper').append(e); }
const stepEls = [...$('stepper').children];
const beats = BEATS.map(([html, cls, t0, t1]) => {
  const el = document.createElement('div'); el.className = 'kt ' + cls; el.style.top = '300px';
  const letters = [];
  for (const line of html.split('|')) {
    const w = document.createElement('div'); w.className = 'w'; if (html.includes('|')) w.style.display = 'block';
    // split into letters, keeping <em> wrappers
    const tmp = document.createElement('div'); tmp.innerHTML = line;
    for (const node of [...tmp.childNodes]) {
      const host = node.nodeType === 3 ? w : (() => { const e = document.createElement('em'); w.append(e); return e; })();
      for (const ch of node.textContent) { const s = document.createElement('span'); s.className = 'l'; s.textContent = ch === ' ' ? ' ' : ch; host.append(s); letters.push(s); }
    }
    el.append(w);
  }
  $('kt').append(el); return { el, letters, t0, t1 };
});
const groups = []; let cur = [];
words.forEach((w, i) => { cur.push(i); if (cur.length === 3 || /[.,:!?]$/.test(w.word)) { groups.push(cur); cur = []; } });
if (cur.length) groups.push(cur);
const BITS = [...'Buy milk and '].flatMap(c => [...c.charCodeAt(0).toString(2).padStart(8,'0')].map(Number));
// ---------- projection ----------
let C;
function setCam(t) { const [x,y,z,yaw,pitch,roll] = NT >= INTRO[0] && NT < INTRO[1] ? track(INTRO_CAM, NT) : track(CAM, t); const r = Math.PI/180;
  C = { x,y,z, cy:Math.cos(yaw*r), sy:Math.sin(yaw*r), cp:Math.cos(pitch*r), sp:Math.sin(pitch*r), roll }; }
function proj(X, Y, Z) {
  const x = X-C.x, y = Y-C.y, z = Z-C.z;
  const x1 = x*C.cy - z*C.sy, z1 = x*C.sy + z*C.cy;
  const y2 = y*C.cp - z1*C.sp, z2 = y*C.sp + z1*C.cp;
  if (z2 < 40) return null; const s = F/z2;
  return { x: 540 + x1*s, y: 960 + y2*s, s, z: z2, ang: Math.atan2(x1, z2) };
}
// ---------- drawing ----------
function drawFloor(t, vis) {
  fl.clearRect(0,0,1080,1920); if (vis <= 0) return;
  fl.globalAlpha = vis; const step = 250, xs = [], zs = [];
  for (let x = -4500; x <= 4500; x += step) xs.push(x);
  for (let z = -2500; z <= 12000; z += step) zs.push(z);
  const P = zs.map(z => xs.map(x => proj(x, FLOOR, z)));
  fl.lineWidth = 2;
  for (let i = 0; i < zs.length; i++) for (let j = 0; j < xs.length; j++) {
    const p = P[i][j]; if (!p) continue;
    const a = clamp(1 - p.z/9000)*.55; if (a <= .01) continue;
    fl.strokeStyle = `rgba(97,170,160,${a})`; fl.beginPath();
    if (j+1 < xs.length && P[i][j+1]) { fl.moveTo(p.x,p.y); fl.lineTo(P[i][j+1].x, P[i][j+1].y); }
    if (i+1 < zs.length && P[i+1][j]) { fl.moveTo(p.x,p.y); fl.lineTo(P[i+1][j].x, P[i+1][j].y); }
    fl.stroke();
  }
  // cable: copper line with travelling pulses
  const pts = []; for (let k = 0; k < CABLE.length-1; k++) for (let u = 0; u < 1; u += .05) {
    const a = CABLE[k], b = CABLE[k+1]; pts.push([a[0]+(b[0]-a[0])*u, FLOOR, a[2]+(b[2]-a[2])*u]); }
  pts.push(CABLE.at(-1));
  const pp = pts.map(p => proj(...p));
  fl.lineCap = 'round';
  for (const [w, col] of [[34,'rgba(232,140,60,.25)'],[14,'#c97a35'],[5,'#ffd9a0']]) {
    fl.strokeStyle = col; fl.beginPath(); let on = false;
    pp.forEach(p => { if (!p) { on = false; return; } const lw = w*p.s; if (!on) { fl.moveTo(p.x,p.y); on = true; } else fl.lineTo(p.x,p.y); fl.lineWidth = Math.max(1.5, lw); });
    fl.stroke();
  }
  const active = (t > 6.2 && t < 9.2) ? 1 : (t > 15.3 && t < 16.8 ? -1 : .25);
  for (let k = 0; k < 14; k++) {
    let u = ((k/14) + t*.45*Math.sign(active)) % 1; if (u < 0) u += 1;
    const p = pp[Math.floor(u*(pp.length-1))]; if (!p) continue;
    fl.fillStyle = `rgba(190,250,255,${.9*Math.abs(active)})`; fl.shadowColor = '#7ff'; fl.shadowBlur = 25;
    fl.beginPath(); fl.arc(p.x, p.y, Math.max(3, 16*p.s), 0, 7); fl.fill(); fl.shadowBlur = 0;
  }
  fl.globalAlpha = 1;
}
function pill(ctx, x, y, s, label, col) {
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(-95,-38,190,76,22); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#1b1306'; ctx.font = '800 36px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 2); ctx.restore();
}
function packets(t) {
  const fly = (a, b, t0, t1, label, col, h) => {
    if (t < t0-.1 || t > t1+.25) return; const u = ease(seg(t,t0,t1));
    const P = [a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u - Math.sin(u*Math.PI)*h, a[2]+(b[2]-a[2])*u];
    const p = proj(...P); if (!p) return;
    fx.globalAlpha = Math.min(seg(t,t0-.1,t0), 1-seg(t,t1,t1+.25));
    // trail
    for (let k = 1; k < 8; k++) { const v = ease(seg(t-k*.03,t0,t1)); const q = proj(a[0]+(b[0]-a[0])*v, a[1]+(b[1]-a[1])*v - Math.sin(v*Math.PI)*h, a[2]+(b[2]-a[2])*v);
      if (q) { fx.fillStyle = col; fx.globalAlpha *= .8; fx.beginPath(); fx.arc(q.x,q.y,Math.max(3,26*q.s*(1-k/9)),0,7); fx.fill(); } }
    fx.globalAlpha = Math.min(seg(t,t0-.1,t0), 1-seg(t,t1,t1+.25));
    pill(fx, p.x, p.y, Math.max(.85, p.s*2), label, col); fx.globalAlpha = 1;
  };
  fly([700,-50,5600],[-950,-50,6300],14.05,15.0,'COPY','#e8c68e',500);
  fly([700,-100,5600],[0,-150,1000],15.45,16.55,'200 OK','#59d6a6',600);
}
function burst(ctx, t, t0, x, y, col, n = 26, spread = 260) {
  const u = t - t0; if (u < 0 || u > .9) return;
  for (let i = 0; i < n; i++) {
    const a = i*2.399 + t0, v = spread*(.5 + (Math.sin(i*12.9898+t0)*43758.5453 % 1 + 1)%1*.7);
    const d = v*(1 - Math.pow(1-u/.9, 3)), px = x + Math.cos(a)*d, py = y + Math.sin(a)*d + 120*u*u;
    ctx.globalAlpha = 1 - u/.9; ctx.fillStyle = i % 3 ? col : '#fff';
    ctx.beginPath(); ctx.arc(px, py, 7*(1-u/.9)+2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function tunnel(t) {
  const u = t - TUN[0];
  const R = 1500*ease(seg(t, TUN[0], TUN[0]+.38));
  fx.save(); fx.beginPath(); fx.arc(540, 960, R, 0, 7); fx.clip();
  const g = fx.createRadialGradient(540,960,0,540,960,1200); g.addColorStop(0,'#6b3410'); g.addColorStop(.25,'#2a1206'); g.addColorStop(1,'#0a0402');
  fx.fillStyle = g; fx.fillRect(0,0,1080,1920);
  const rot = u*1.4, L = 3600;
  // copper braid rings
  for (let k = 0; k < 44; k++) {
    let z = ((k*L/44 - u*2600) % L + L) % L + 60; const r = 300*480/z, a = clamp(1.15 - z/L);
    fx.strokeStyle = `rgba(${200+40*Math.sin(k)},${110+30*Math.sin(k*1.7)},50,${a})`; fx.lineWidth = Math.min(80, 40*300/z);
    fx.beginPath(); for (let s = 0; s <= 12; s++) { const ang = rot + z*.0006 + s*Math.PI/6; const x = 540+Math.cos(ang)*r, y = 960+Math.sin(ang)*r; s ? fx.lineTo(x,y) : fx.moveTo(x,y); } fx.stroke();
  }
  // electric pulse rings rushing toward camera
  for (let j = 0; j < 12; j++) { const z = L - (u - j*.22)*3800; if (z < 60 || z > L) continue; const r = 300*480/z;
    fx.strokeStyle = `rgba(200,250,255,${clamp(1.2 - z/L)})`; fx.lineWidth = Math.min(60, 26*300/z); fx.shadowColor = '#8ff'; fx.shadowBlur = 40;
    fx.beginPath(); fx.arc(540,960,r,0,7); fx.stroke(); fx.shadowBlur = 0; }
  // bits streaming along the walls
  fx.textAlign = 'center'; fx.textBaseline = 'middle';
  for (let i = 0; i < 40; i++) { const z = ((i*97 - u*3000) % L + L) % L + 80; const ang = i*2.399 + rot*.5, r = 260*480/z*.8;
    const sz = Math.min(150, 46*300/z); fx.fillStyle = `rgba(255,214,140,${clamp(1.1 - z/L)})`; fx.font = `800 ${sz}px JetBrains Mono, monospace`;
    fx.fillText(i % 3 ? '1' : '0', 540+Math.cos(ang)*r, 960+Math.sin(ang)*r); }
  // speed streaks
  fx.strokeStyle = 'rgba(255,240,210,.55)'; fx.lineWidth = 3;
  for (let i = 0; i < 30; i++) { const ang = i*0.7 + rot*.3, ph = ((u*2.5 + i*.137) % 1);
    const r1 = 120 + ph*900, r2 = r1 + 60 + ph*260; fx.beginPath(); fx.moveTo(540+Math.cos(ang)*r1, 960+Math.sin(ang)*r1); fx.lineTo(540+Math.cos(ang)*r2, 960+Math.sin(ang)*r2); fx.stroke(); }
  const cg = fx.createRadialGradient(540,960,0,540,960,260); cg.addColorStop(0,'rgba(255,250,230,.95)'); cg.addColorStop(1,'rgba(255,200,120,0)');
  fx.fillStyle = cg; fx.beginPath(); fx.arc(540,960,260,0,7); fx.fill();
  fx.restore();
  // iris rim
  if (R < 1450) { fx.strokeStyle = '#ffd9a0'; fx.lineWidth = 14; fx.shadowColor = '#ffb547'; fx.shadowBlur = 40; fx.beginPath(); fx.arc(540,960,R,0,7); fx.stroke(); fx.shadowBlur = 0; }
}
function cells(t, origin) {
  const u = t - CELLS[0];
  const R = 1600*ease(seg(t, CELLS[0], CELLS[0]+.4)), ox = origin?.x ?? 540, oy = origin?.y ?? 960;
  fx.save(); fx.beginPath(); fx.arc(ox, oy, R, 0, 7); fx.clip();
  const g = fx.createRadialGradient(540,900,0,540,900,1300); g.addColorStop(0,'#123336'); g.addColorStop(1,'#050b0c');
  fx.fillStyle = g; fx.fillRect(0,0,1080,1920);
  const cols = 12, rows = 9, cs = 86, gap = 16, W = cols*(cs+gap), H = rows*(cs+gap);
  const tilt = (60 - 22*ease(seg(u,0,2.4)))*Math.PI/180, spin = .32 - u*.07, dist = 1500 - 280*ease(seg(u,0,2.5));
  const ct = Math.cos(tilt), st = Math.sin(tilt), cz = Math.cos(spin), sz = Math.sin(spin);
  const P = (x, y) => { const xr = x*cz - y*sz, yr = x*sz + y*cz; const Y = yr*ct, Z = dist + yr*st; const s = F*1.05/Z; return [540 + xr*s, 1010 + Y*s, s]; };
  const tw0 = 11.85, dur = 1.85;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r*cols + c, x = -W/2 + c*(cs+gap), y = -H/2 + r*(cs+gap);
    const q = [P(x,y), P(x+cs,y), P(x+cs,y+cs), P(x,y+cs)], s = q[0][2];
    const tw = tw0 + i*dur/(cols*rows), w = t >= tw, fresh = clamp(1 - (t - tw)/.25), bit = BITS[i] ?? 0;
    fx.beginPath(); q.forEach((p,k) => k ? fx.lineTo(p[0],p[1]) : fx.moveTo(p[0],p[1])); fx.closePath();
    fx.fillStyle = !w ? '#0f2224' : bit ? `rgb(${230+25*fresh},${175+60*fresh},${90+120*fresh})` : '#163c3f';
    if (w && bit) { fx.shadowColor = '#ffb547'; fx.shadowBlur = 30 + 50*fresh; }
    fx.fill(); fx.shadowBlur = 0; fx.strokeStyle = w ? '#9ff7e055' : '#2c4a4a'; fx.lineWidth = 2; fx.stroke();
    if (w) { const mx = (q[0][0]+q[2][0])/2, my = (q[0][1]+q[2][1])/2;
      fx.fillStyle = bit ? '#1b1306' : '#4fd1c5'; fx.font = `800 ${46*s}px JetBrains Mono, monospace`; fx.textAlign = 'center'; fx.textBaseline = 'middle'; fx.fillText(bit, mx, my+2);
      if (bit) for (let e = 0; e < 3; e++) { fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(mx + Math.cos(t*9+e*2.1+i)*22*s, my + Math.sin(t*9+e*2.1+i)*22*s, 4*s+1, 0, 7); fx.fill(); } }
    if (t >= tw - .06 && t < tw + .12) { const mx = (q[0][0]+q[2][0])/2, my = (q[0][1]+q[2][1])/2; // write head
      fx.strokeStyle = '#bff'; fx.lineWidth = 6; fx.shadowColor = '#8ff'; fx.shadowBlur = 40; fx.beginPath(); fx.arc(mx, my, 60*s, 0, 7); fx.stroke(); fx.shadowBlur = 0;
      fx.strokeStyle = 'rgba(190,255,255,.5)'; fx.lineWidth = 4; fx.beginPath(); fx.moveTo(mx, my); fx.lineTo(540, 560); fx.stroke(); }
  }
  fx.restore();
  if (R < 1550) { fx.strokeStyle = '#9ff7e0'; fx.lineWidth = 12; fx.shadowColor = '#4fd1c5'; fx.shadowBlur = 40; fx.beginPath(); fx.arc(ox,oy,R,0,7); fx.stroke(); fx.shadowBlur = 0; }
}
// ---------- Bit ----------
const MOUTH = { smile:['M84 136 Q100 148 116 136','none'], grin:['M78 130 Q100 160 122 130 Z','#9ff7e0'], o:['M100 126 a10 13 0 1 0 0.1 0 Z','#9ff7e0'] };
const bitApi = mountBit($('bit'));
function bitFace(t, mood, look = [0,0], wave = 0, lock = 0) {
  const talk = NT > 2.2 ? (ENV[Math.floor(NT*30)] ?? 0) : 0;
  return poseBit(bitApi, t, { mood, look, wave, lock, talk: talk > .15 ? talk : 0 });
}
function _oldFace(t, mood, look, wave) {
  const blink = ((t + .7) % 2.6) < .11 ? .12 : 1;
  for (const id of ['eyeL','eyeR']) $(id).setAttribute('transform', `translate(${look[0]} ${look[1]}) translate(0 108) scale(1 ${blink}) translate(0 -108)`);
  const [d, fill] = MOUTH[mood]; $('mouth').setAttribute('d', d); $('mouth').setAttribute('fill', fill);
  $('armR').setAttribute('transform', `rotate(${wave ? -70 + 28*Math.sin(t*13) : 6*Math.sin(t*4)} 176 120)`);
  $('armL').setAttribute('transform', `rotate(${-6*Math.sin(t*4+1)} 24 120)`);
  $('sparkG').setAttribute('opacity', .45 + .4*Math.sin(t*9));
}
function placeBit(t) {
  const el = $('bit'); let x, y, s, op = 1;
  const bob = Math.sin(t*5)*8, sq = Math.sin(t*5)*.035;
  if (t >= TUN[0] && t < TUN[1]) { x = 540 + Math.sin(t*3)*40; y = 1020 + Math.cos(t*4)*25; s = 1.25; op = seg(t, TUN[0]+.15, TUN[0]+.35); }
  else if (t >= CTA) { const u = outBack(seg(t, CTA, CTA+.5)); x = 540; y = 560; s = 1.05*u; op = seg(t, CTA, CTA+.2); }
  else { const [X,Y,Z,w,o] = NT < INTRO[1] ? track(INTRO_BIT, NT) : track(BIT, t); const p = proj(X,Y,Z); if (!p || w < 1) { el.style.opacity = 0; return; }
    x = p.x; y = p.y; s = w*p.s/200; op = o;
    if (NT > 1.85 && NT < 2.45) s *= 1 + .25*Math.sin(seg(NT,1.85,2.45)*Math.PI); }
  window.__bitScreen = { x, y, s };
  el.style.transform = `translate(${x-100}px,${y-110+bob}px) scale(${s*(1+sq)},${s*(1-sq)}) rotate(${Math.sin(t*2.3)*6}deg)`;
  el.style.opacity = op;
  const mood = NT < 2.45 ? 'o' : NT < INTRO[1] ? 'grin' : t < 2.65 ? 'o' : t < 4.85 ? 'smile' : t < 6.3 ? 'grin' : t < 6.95 ? 'o' : t < 9.4 ? 'grin' : t < 10.4 ? 'o' : 'grin';
  bitFace(NT, mood, t > 9.4 && t < 10.4 ? [-3,-5] : [Math.sin(t*1.3)*3, 0], (NT > 2.8 && NT < 3.7) || t > CTA + .3, t >= 5.41 && t < 11 ? outBack(seg(t,5.41,5.7)) : 0);
}
// ---------- frame ----------
const screen = {};
function draw(nt) {
  NT = nt; const t = warp(nt);
  setCam(t);
  const inTun = t >= TUN[0]+.38 && t < TUN[1], inCells = t >= CELLS[0]+.4 && t < CELLS[1];
  $('stage').style.transform = `rotate(${C.roll}deg) scale(${1 + Math.abs(C.roll)*.012})`;
  drawFloor(t, inTun || inCells ? 0 : 1);
  // world objects
  const order = [];
  for (const o of objs) {
    const [X,Y,Z,w,op] = track(o.keys, t); const p = proj(X,Y,Z);
    if (!p || op <= .01 || inTun || inCells) { o.el.style.opacity = 0; continue; }
    const s = w*p.s/o.n, fy = Math.sin(t*.9 + Z*.001)*6;
    o.el.style.transform = `translate(${p.x}px,${p.y+fy}px) translate(-50%,-50%) scale(${s})` + (o.card ? ` perspective(1600px) rotateY(${-p.ang*40}deg)` : '');
    o.el.style.opacity = op; screen[o.id] = p; order.push([p.z, o.el]);
  }
  order.sort((a,b) => b[0]-a[0]).forEach(([,el], i) => el.style.zIndex = i);
  // fx layer
  fx.clearRect(0,0,1080,1920);
  packets(t);
  if (t >= TUN[0] && t < TUN[1]) tunnel(t);
  if (t >= CELLS[0] && t < CELLS[1]) cells(t, screen.disk);
  // intro: the note dissolves into bits that fly into Bit
  if (NT > 0.95 && NT < 2.1) { for (let i = 0; i < 46; i++) {
      const r = n => Math.abs(Math.sin(i*91.7 + n*13.3)*1e4 % 1), st = 1.0 + r(1)*.45, u = ease(seg(NT, st, st + .5));
      if (NT < st) continue; const a = proj(-170 + r(2)*340, -330 + r(3)*260, 1000), b = proj(0,-60,1000); if (!a || !b) continue;
      fx.globalAlpha = 1 - seg(NT, 1.85, 2.0); fx.fillStyle = i % 2 ? '#ffd27a' : '#9ff7e0'; fx.shadowColor = '#ffb547'; fx.shadowBlur = 20;
      fx.font = `800 ${34 + 22*r(4)}px JetBrains Mono, monospace`; fx.textAlign = 'center';
      fx.fillText(i % 3 ? '1' : '0', a.x + (b.x-a.x)*u + Math.sin(NT*9+i)*14*(1-u), a.y + (b.y-a.y)*u); }
    fx.globalAlpha = 1; fx.shadowBlur = 0; }
  { const pb = proj(0,-60,1000); if (pb && NT < INTRO[1]) burst(fx, NT, 1.9, pb.x, pb.y, '#ffd27a', 34, 320); }
  burst(fx, t, 16.75, 540, 700, '#59d6a6', 40, 420); burst(fx, t, 16.8, 540, 700, '#ffd27a', 30, 380);
  burst(fx, t, 19.35, 540, 1210, '#ffd27a', 30, 300);
  placeBit(t);
  // phone interactions
  const tap = .456, press = seg(NT, tap, tap+.1) - seg(NT, tap+.1, tap+.3);
  document.querySelector('#phone .save').style.transform = `scale(${1 - .08*press})`;
  const fg = document.querySelector('#phone .finger'); fg.style.opacity = NT < tap+.35 ? Math.min(seg(NT,-.4,0)+.6, 1-seg(NT,tap+.15,tap+.35)) : 0;
  fg.style.transform = `translateY(${(1-ease(seg(NT,-.3,tap)))*160}px) scale(${1 - .2*press})`;
  const r = seg(NT, tap, tap+.8), rp = document.querySelector('#phone .ripple');
  rp.style.opacity = r > 0 && r < 1 ? 1 - r : 0; rp.style.transform = `scale(${1 + r*14})`;
  const toast = document.querySelector('#phone .toast'), ts = 16.73;
  toast.style.opacity = seg(t, ts, ts+.15); toast.style.transform = `translate(-50%,-50%) scale(${.5 + .5*outBack(seg(t, ts, ts+.4))})`;
  document.querySelector('#phone .note').style.opacity = NT < 1.0 ? 1 : t >= 16.7 ? 1 : NT < 1.9 ? 1 - .8*seg(NT,1.0,1.9) : .2;
  const bb = $('bubble'), bs = window.__bitScreen, bu = seg(NT, 2.86, 3.1) * (1 - seg(NT, 3.62, 3.78));
  if (bs) { bb.style.opacity = bu; bb.style.transform = `translate(170px, 330px) scale(${.4 + .6*outBack(seg(NT,2.86,3.2))})`; }
  $('badge').className = 'obj' + (t >= 10.4 ? ' ok' : '');
  // kinetic type
  for (const b of beats) {
    const t = NT; if (t < b.t0 - .05 || t > b.t1 + .05) { b.el.style.opacity = 0; continue; }
    const out = seg(t, b.t1 - .16, b.t1);
    b.el.style.opacity = 1 - out;
    b.el.style.transform = `scale(${1 + .18*out}) rotate(${Math.sin((t-b.t0)*3)*1.2}deg)`;
    b.letters.forEach((l, i) => { const u = seg(t, b.t0 + i*.028, b.t0 + i*.028 + .38);
      l.style.opacity = clamp(u*2); l.style.transform = `translateY(${(1-outBack(u))*90}px) rotate(${(1-u)*-16}deg) scale(${.3 + .7*outBack(u)})`; });
  }
  // SSD tag
  $('cellTag').style.opacity = t > 12.0 && t < CELLS[1] ? seg(t, 12.0, 12.3)*(1-seg(t,13.6,13.85)) : 0;
  // flashes at hard transitions
  const fl1 = (a) => clamp(1 - Math.abs(t - a)/.12);
  $('flash').style.opacity = Math.max(fl1(TUN[1]), fl1(CELLS[1])*.9, (NT < 1.2 ? fl1(0.95)*.25 : 0)) ;
  // CTA
  const cta = $('cta'), cu = seg(t, CTA, CTA+.5);
  cta.style.opacity = cu; cta.style.transform = `translateY(${(1-outBack(cu))*220}px) scale(${.85 + .15*outBack(cu)})`;
  const tp = 19.3, btn = cta.querySelector('.btn');
  btn.className = 'btn' + (t >= tp+.08 ? ' on' : ''); btn.textContent = t >= tp+.08 ? 'Following ✓' : 'Follow';
  btn.style.transform = `scale(${1 + .05*Math.sin(t*6)*(t<tp) - .08*(seg(t,tp,tp+.08)-seg(t,tp+.08,tp+.3))})`;
  const tap2 = cta.querySelector('.tap'); tap2.style.opacity = t > tp-.6 && t < tp+.4 ? Math.min(seg(t,tp-.6,tp-.4), 1-seg(t,tp+.15,tp+.4)) : 0;
  tap2.style.transform = `translateY(${(1-ease(seg(t,tp-.6,tp)))*200}px)`;
  // stepper
  const si = STEP_AT.findLastIndex(a => t >= a);
  stepEls.forEach((e, i) => e.className = 'st' + (i === si ? ' on' : i < si ? ' done' : ''));
  $('stepper').style.opacity = 1 - seg(t, CTA, CTA+.3);
  // captions
  const wi = words.findLastIndex(w => NT >= w.start - .05);
  const gi = Math.max(0, groups.findIndex(g => g.includes(Math.max(0, wi))));
  $('caption').innerHTML = groups[gi].map(i => `<span class="${i === wi ? 'on' : ''}">${words[i].word.replace(/[,.:!]$/, '')}</span>`).join('');
  $('caption').style.opacity = NT < words.at(-1).end + .4 ? 1 : 0;
  $('bar').firstChild.style.width = (100*NT/D) + '%';
}
const clock = { t: 0 }, tl = gsap.timeline({ paused: true });
tl.to(clock, { t: D, duration: D, ease: 'none', onUpdate: () => draw(clock.t) });
window.__timelines = { main: tl }; window.__jackInspect = draw; draw(0);
