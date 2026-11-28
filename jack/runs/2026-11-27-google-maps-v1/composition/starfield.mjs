// Space backdrop: stars (twinkle), galaxy band, nebula glow. drawSpace(ctx, t, {w,h,drift})
const R = s => { const x = Math.sin(s*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
export function drawSpace(ctx, t, o = {}) {
  const w = o.w ?? 1080, h = o.h ?? 1920, dr = o.drift ?? 0;
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#05030f'); g.addColorStop(.5, '#0d0826'); g.addColorStop(1, '#03020a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // galaxy band: soft elliptical blobs along a diagonal
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const u = i/25, x = -100 + u*(w + 200), y = h*.15 + u*h*.35 + Math.sin(i*1.7)*60 + dr*.2;
    const r = 120 + 90*R(i); const c = ctx.createRadialGradient(x, y, 0, x, y, r);
    const hue = 250 + 60*R(i + 9); c.addColorStop(0, `hsla(${hue},70%,70%,.16)`); c.addColorStop(1, `hsla(${hue},70%,40%,0)`);
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  // galaxy core
  const cx = w*.72, cy = h*.3 + dr*.2, c = ctx.createRadialGradient(cx, cy, 0, cx, cy, 160); c.addColorStop(0, 'rgba(255,230,200,.55)'); c.addColorStop(.3, 'rgba(200,150,255,.18)'); c.addColorStop(1, 'rgba(120,80,255,0)');
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy, 260, 90, -.5, 0, 7); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 420; i++) { const x = R(i)*w, y = (R(i + 500)*h + dr*(.2 + R(i + 7)*.6)) % h, s = R(i + 1000);
    const a = .35 + .65*Math.abs(Math.sin(t*(1 + 3*s) + i)); ctx.fillStyle = `rgba(255,255,255,${a*(.4 + .6*s)})`;
    ctx.fillRect(x, y, 1 + 2.2*s*s, 1 + 2.2*s*s); }
}
