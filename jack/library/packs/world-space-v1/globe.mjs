// Earth globe renderer (canvas, orthographic). Land from Natural Earth 1:10m, India point of view (official Indian boundaries), simplified.
// drawGlobe(ctx, {cx, cy, r, lon, lat, t, glow, sunDir}) ; project(lon,lat,{cx,cy,r,lon,lat}) -> [x,y,visible]
import { LAND } from './globe_land.js';
const D = Math.PI/180;
export function project(lo, la, o) {
  const l = (lo - o.lon)*D, p = la*D, p0 = o.lat*D;
  const x = Math.cos(p)*Math.sin(l), y = Math.cos(p0)*Math.sin(p) - Math.sin(p0)*Math.cos(p)*Math.cos(l);
  const z = Math.sin(p0)*Math.sin(p) + Math.cos(p0)*Math.cos(p)*Math.cos(l);
  return [o.cx + o.r*x, o.cy - o.r*y, z];
}
export function drawGlobe(ctx, o) {
  const { cx, cy, r } = o;
  ctx.save();
  // atmosphere glow
  const g0 = ctx.createRadialGradient(cx, cy, r*.95, cx, cy, r*1.22); g0.addColorStop(0, 'rgba(120,200,255,.55)'); g0.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(cx, cy, r*1.22, 0, 7); ctx.fill();
  // ocean
  const g1 = ctx.createRadialGradient(cx - r*.35, cy - r*.4, r*.1, cx, cy, r); g1.addColorStop(0, '#3aa6e0'); g1.addColorStop(.7, '#155e9c'); g1.addColorStop(1, '#0a2f5c');
  ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  // land
  for (const poly of LAND) {
    ctx.beginPath(); let any = false, pen = false;
    for (const [lo, la] of poly.r) {
      const [x, y, z] = project(lo, la, o);
      if (z < 0) { // clamp hidden points onto the limb
        const k = r/Math.hypot(x - cx, y - cy || 1e-6); const X = cx + (x - cx)*k, Y = cy + (y - cy)*k;
        pen ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); pen = true; continue; }
      any = true; pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true;
    }
    if (!any) continue;
    ctx.closePath(); ctx.fillStyle = poly.ind && o.highlightIndia ? '#ffb347' : '#4fbf7f'; ctx.fill();
    ctx.strokeStyle = poly.ind && o.highlightIndia ? '#a35a00' : 'rgba(20,80,50,.5)'; ctx.lineWidth = Math.max(1, r/260); ctx.stroke();
  }
  // clouds
  const t = o.t ?? 0;
  ctx.globalAlpha = .28; ctx.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) { const lo = (i*53 + t*6) % 360 - 180, la = -40 + (i*37) % 80; const [x, y, z] = project(lo, la, o);
    if (z > .1) { ctx.beginPath(); ctx.ellipse(x, y, r*.12*z, r*.035*z, (i%3)*.4, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  // day/night shading
  const sx = o.sun?.[0] ?? -.6, sy = o.sun?.[1] ?? -.5;
  const g2 = ctx.createRadialGradient(cx + sx*r*.6, cy + sy*r*.6, r*.2, cx - sx*r*.3, cy - sy*r*.3, r*1.5); g2.addColorStop(0, 'rgba(255,255,255,.12)'); g2.addColorStop(.55, 'rgba(0,0,30,0)'); g2.addColorStop(1, 'rgba(0,0,30,.75)');
  ctx.fillStyle = g2; ctx.fillRect(cx - r, cy - r, 2*r, 2*r);
  ctx.restore();
}
