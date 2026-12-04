// Cinematic signal FX for "inside the wire" moments (canvas 2D, deterministic in t, so it renders frame-exact).
//   drawFibre(ctx, t, { w, h, speed, pulses, hue, focus })   macro shot of a fibre-optic cable with light pulses
//   drawCircuit(ctx, t, { w, h, speed, seed })               circuit-board traces with electric current and sparks
// Both paint a full frame (background included). Glows use additive blending; bokeh uses canvas blur filters.
const TAU = Math.PI * 2, clamp = x => Math.max(0, Math.min(1, x));
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function bez(p, u) { const a = 1-u; return [a*a*a*p[0][0] + 3*a*a*u*p[1][0] + 3*a*u*u*p[2][0] + u*u*u*p[3][0], a*a*a*p[0][1] + 3*a*a*u*p[1][1] + 3*a*u*u*p[2][1] + u*u*u*p[3][1]]; }
function bokeh(ctx, t, w, h, n, col, blur, sizeMin, sizeMax, drift, seed) {
  ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const r = sizeMin + rnd(i + seed)*(sizeMax - sizeMin), x = (rnd(i*3 + seed)*w + t*drift*(.5 + rnd(i*7))) % (w + 200) - 100, y = rnd(i*5 + seed)*h + Math.sin(t*.7 + i)*12;
    ctx.globalAlpha = .08 + .22*rnd(i*11 + seed); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.restore();
}
export function drawFibre(ctx, t, { w = 1080, h = 1920, speed = 1, pulses = 9, hue = 190, focus = 1 } = {}) {
  // background: deep teal haze with a soft vignette
  const bg = ctx.createRadialGradient(w*.5, h*.45, 50, w*.5, h*.5, h*.8); bg.addColorStop(0, `hsl(${hue},45%,9%)`); bg.addColorStop(1, '#010305');
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  bokeh(ctx, t, w, h, 26, `hsl(${hue},90%,70%)`, 18, 20, 70, 14, 1);                        // far bokeh
  // the cable path sweeps diagonally through frame, with a slow camera drift
  const dx = Math.sin(t*.35)*30, dy = Math.cos(t*.3)*20;
  const P = [[-260 + dx, h*.86 + dy], [w*.25 + dx, h*.62 + dy], [w*.7 + dx, h*.42 + dy], [w + 260 + dx, h*.12 + dy]];
  const N = 120, pts = Array.from({ length: N + 1 }, (_, i) => bez(P, i/N));
  const R = 150; // cable radius in px
  const norm = i => { const a = pts[Math.max(0, i-1)], b = pts[Math.min(N, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [-(b[1]-a[1])/l, (b[0]-a[0])/l]; };
  const strip = (off, width, style, alpha = 1) => { ctx.globalAlpha = alpha; ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath();
    pts.forEach((p, i) => { const n = norm(i), x = p[0] + n[0]*off, y = p[1] + n[1]*off; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.globalAlpha = 1; };
  // outer jacket: translucent, dark, with a rim light and a long specular streak
  ctx.save(); ctx.filter = focus < 1 ? `blur(${(1-focus)*6}px)` : 'none';
  strip(0, R*2, `hsla(${hue},40%,12%,.85)`); strip(-R*.82, 10, `hsla(${hue},70%,55%,.5)`); strip(R*.86, 6, `hsla(${hue-20},60%,40%,.35)`);
  strip(-R*.45, 22, 'rgba(255,255,255,.07)'); strip(-R*.52, 6, 'rgba(255,255,255,.22)');
  // fibres inside: six glass strands, dim until light passes
  const F = [-.55, -.33, -.11, .11, .33, .55].map(k => k*R);
  for (const f of F) { strip(f, 16, `hsla(${hue},40%,22%,.9)`); strip(f, 3, `hsla(${hue},70%,70%,.25)`); }
  ctx.restore();
  // light pulses: bright head, long gradient tail, additive glow that lights the jacket around it
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < pulses; k++) {
    const lane = F[k % F.length], u0 = ((t*.28*speed + rnd(k)*1.7 + k*.137) % 1.3) - .15; if (u0 < -.1 || u0 > 1.1) continue;
    const tail = .16 + .08*rnd(k*9);
    for (let s = 0; s < 22; s++) { const u = clamp(u0 - tail*s/22), i = Math.round(u*N), n = norm(i), p = pts[i], a = Math.pow(1 - s/22, 2);
      const x = p[0] + n[0]*lane, y = p[1] + n[1]*lane;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 60*a + 10); g.addColorStop(0, `hsla(${hue-10},100%,${70 + 25*a}%,${.55*a})`); g.addColorStop(1, `hsla(${hue},100%,60%,0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 60*a + 10, 0, TAU); ctx.fill(); }
    const i = Math.round(clamp(u0)*N), n = norm(i), p = pts[i], x = p[0] + n[0]*lane, y = p[1] + n[1]*lane;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 220); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.08, `hsla(${hue-10},100%,80%,.7)`); g.addColorStop(1, `hsla(${hue},100%,50%,0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 220, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 160, y); ctx.lineTo(x + 160, y); ctx.stroke();   // anamorphic streak
  }
  ctx.restore();
  bokeh(ctx, t, w, h, 10, `hsl(${hue+20},90%,80%)`, 26, 50, 130, 40, 9);                     // near bokeh, out of focus
  // vignette + film grain
  const v = ctx.createRadialGradient(w/2, h/2, h*.3, w/2, h/2, h*.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  grain(ctx, t, w, h);
}
function grain(ctx, t, w, h) { ctx.save(); ctx.globalAlpha = .05; const f = Math.floor(t*24);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = rnd(i + f*31) > .5 ? '#fff' : '#000'; ctx.fillRect(rnd(i*2 + f)*w, rnd(i*3 + f*7)*h, 2, 2); } ctx.restore(); }
// circuit board: routed traces (orthogonal + 45 degree), chips, vias; current pulses race along with sparks
function routes(seed, w, h) { const R = [];
  for (let k = 0; k < 16; k++) { let x = 80 + rnd(k*13 + seed)*(w - 160), y = h + 40; const path = [[x, y]];
    for (let s = 0; s < 6; s++) { const up = 140 + rnd(k*7 + s + seed)*260; y -= up; path.push([x, y]); const d = (rnd(k*3 + s*5 + seed) - .5)*360; x = Math.max(60, Math.min(w - 60, x + d)); y -= Math.abs(d); path.push([x, y]); }
    R.push(path); } return R; }
const RCACHE = {};
export function drawCircuit(ctx, t, { w = 1080, h = 1920, speed = 1, seed = 3, hue = 45 } = {}) {
  const R = RCACHE[seed + ':' + w] ??= routes(seed, w, h);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#04140f'); bg.addColorStop(1, '#0a2a1e'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w/2, h/2); const z = 1 + t*.03; ctx.scale(z, z); ctx.rotate(-.04 + t*.004); ctx.translate(-w/2, -h/2);
  // board texture: faint grid + solder mask sheen
  ctx.strokeStyle = 'rgba(80,200,140,.06)'; ctx.lineWidth = 1; for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // chips
  for (let c = 0; c < 4; c++) { const cx = 150 + rnd(c*17 + seed)*(w - 300), cy = 250 + c*420 + rnd(c)*80, cw = 170, ch = 120;
    ctx.fillStyle = '#121417'; ctx.fillRect(cx - cw/2, cy - ch/2, cw, ch); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(cx - cw/2, cy - ch/2, cw, 18);
    ctx.fillStyle = '#c9a24a'; for (let p = 0; p < 9; p++) { ctx.fillRect(cx - cw/2 + 10 + p*17, cy - ch/2 - 12, 8, 12); ctx.fillRect(cx - cw/2 + 10 + p*17, cy + ch/2, 8, 12); } }
  // traces (copper, gold edge)
  for (const path of R) for (const [lw, col] of [[14, 'rgba(120,90,30,.55)'], [8, '#b88a2e'], [2, 'rgba(255,225,150,.5)']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round';
    ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
  for (const path of R) for (const [x, y] of path.slice(1, -1)) { ctx.fillStyle = '#d6b25a'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#0a2a1e'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
  // current: pulses travel along each route, with glow, electron dots and sparks at corners
  ctx.globalCompositeOperation = 'lighter';
  R.forEach((path, k) => { const L = []; let tot = 0; for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0]-path[i-1][0], path[i][1]-path[i-1][1]); L.push(l); tot += l; }
    const at = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const u = d/L[i]; return [path[i][0] + (path[i+1][0]-path[i][0])*u, path[i][1] + (path[i+1][1]-path[i][1])*u, i]; } d -= L[i]; } return [...path.at(-1), L.length]; };
    const head = ((t*900*speed + rnd(k)*tot*3) % (tot*1.4));
    if (head > tot) return;
    for (let s = 0; s < 26; s++) { const d = head - s*14; if (d < 0) break; const [x, y] = at(d), a = Math.pow(1 - s/26, 1.6);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 40*a + 6); g.addColorStop(0, `hsla(${hue+140},100%,${75 + 20*a}%,${.6*a})`); g.addColorStop(1, 'hsla(190,100%,50%,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 40*a + 6, 0, TAU); ctx.fill(); }
    const [x, y, si] = at(head); const g = ctx.createRadialGradient(x, y, 0, x, y, 130); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.1, 'rgba(160,240,255,.6)'); g.addColorStop(1, 'rgba(60,180,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 130, 0, TAU); ctx.fill();
    for (let e = 0; e < 7; e++) { const a = t*30 + e*0.9 + k, r = 18 + 30*rnd(e + k*3 + Math.floor(t*12)); ctx.strokeStyle = `rgba(210,250,255,${.5*rnd(e + Math.floor(t*20))})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a)*r*.5 + (rnd(e*9)-.5)*10, y + Math.sin(a)*r*.5); ctx.lineTo(x + Math.cos(a)*r, y + Math.sin(a)*r); ctx.stroke(); }   // sparks
  });
  ctx.restore();
  bokeh(ctx, t, w, h, 14, 'hsl(170,90%,70%)', 22, 30, 90, 20, 5);
  const v = ctx.createRadialGradient(w/2, h/2, h*.3, w/2, h/2, h*.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  grain(ctx, t, w, h);
}
