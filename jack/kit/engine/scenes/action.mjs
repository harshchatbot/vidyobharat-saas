// action: people DOING things in a real place (user, 27 Dec 2026: "Patel Sir typing on a computer, Harsh riding a
// scooter ... in a real world so people can visualise that instead of reading text"). params:
//   place    road (scrolling street, default for ride / walk / run) | tapri | home | office | street | shop | atm | park
//   actors   1-3 of {who, do, x, y, scale, flip, at, mood, object, object_text, screen, passenger, color, ok}
//            do: type | ride | walk | run | call | show | inspect | search | give | take | sip | count | scan | celebrate | sit | stand
//            type: screen = what gets typed, answer {text, at, object, color} = the result that then shows on the monitor
//            at = when the thing happens (the found object comes up, the object is handed over, the tick appears...)
//   sign     {text, at, style}   a shop sign that drops in on ropes and lights up letter by letter
//   props    [{id, x, y, w, pack}]  pictures from the asset packs, like in `set`
import { PLACES, placeSvg } from './set.mjs';
import { ACTIONS, drawFigure, held, mountFigure } from '../rig.mjs';
import { uniquifyIds } from '../util.mjs';
const MOVING = new Set(['ride', 'walk', 'run']);
const SPEED = { ride: 620, run: 420, walk: 190 };
// far row and near row of the scrolling street: [asset, width, bottom y, x], one loop each
const FAR = [['office_tower', 260, 1010, 60], ['apartment', 300, 1010, 340], ['office_tower', 230, 1010, 720], ['cell_tower', 170, 1010, 960], ['apartment', 280, 1010, 1160], ['office_tower', 270, 1010, 1500]];
const NEAR = [['kirana_shop', 520, 1190, 0], ['tree', 330, 1190, 480], ['streetlight', 210, 1190, 760], ['house', 500, 1190, 900], ['auto_rickshaw', 330, 1200, 1390], ['tree', 360, 1190, 1690], ['game_parlour', 540, 1190, 1980], ['streetlight', 210, 1190, 2480]];
const LOOP = { far: 1800, near: 2700 };
const row = (api, items, loop, op) => [0, 1].map(k => items.map(([id, w, y, x]) => `<img class="s" src="${api.asset('rw', id)}" style="left:${x + k*loop}px;bottom:${1920 - y}px;width:${w}px;opacity:${op}">`).join('')).join('');

export default {
  companion: { x: 840, y: 300 },
  mount(el, p, api) {
    const actors = (p.actors ?? []).map(a => ({ ...a })), n = actors.length, moving = actors.find(a => MOVING.has(a.do));
    const place = p.place ?? (moving ? 'road' : 'home'), road = place === 'road';
    el.innerHTML = road
      ? `<div class="abs" style="inset:-60px;background:linear-gradient(#5cc0ff,#c9ecff 42%,#fff0cf 56%)"></div><div class="abs" style="left:770px;top:330px;width:150px;height:150px;border-radius:50%;background:#fff6c9;box-shadow:0 0 90px #ffe88a"></div>
         <div class="abs far" style="inset:0">${row(api, FAR, LOOP.far, .55)}</div><div class="abs" style="left:-60px;right:-60px;top:985px;height:220px;background:linear-gradient(#a9d38e,#8cc172)"></div>
         <div class="abs near" style="inset:0">${row(api, NEAR, LOOP.near, 1)}</div>
         <div class="abs" style="left:-60px;right:-60px;top:1186px;height:46px;background:#cfc6b4;border-bottom:12px solid #8f8674"></div><div class="abs" style="left:-60px;right:-60px;top:1232px;bottom:-60px;background:#4a4f5c"></div>
         <div class="abs dash" style="left:-200px;width:1700px;top:1650px;height:20px;background:repeating-linear-gradient(90deg,#fff 0 110px,#0000 110px 200px)"></div>`
      : placeSvg(place) + '<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 55%,#0000 55%,#0005)"></div>';
    if (!road) uniquifyIds(el.querySelector('.bg'));
    el.insertAdjacentHTML('beforeend', (p.props ?? []).map(pr => { const w = pr.w ?? 300; return `<img class="s" src="${api.asset(pr.pack ?? 'rw', pr.id)}" style="left:${pr.x - w/2}px;bottom:${1920 - pr.y}px;width:${w}px;filter:drop-shadow(0 12px 10px #0005)">`; }).join('')
      + (p.sign ? api.signHtml({ y: api.EP.topic_tag ? 345 : 290, ...p.sign }) : '') + '<svg class="abs fig" viewBox="0 0 1080 1920" style="inset:0;width:1080px;height:1920px;overflow:visible"></svg>');
    const svg = el.querySelector('.fig'), wide = a => ['type', 'ride', 'scan', 'search'].includes(a.do);
    const xs = { 1: [wide(actors[0] ?? {}) ? (actors[0].do === 'ride' ? 520 : 270) : 480], 2: [260, 800], 3: [200, 520, 840] }[n] ?? [];
    actors.forEach((a, i) => {
      a.do ??= 'stand'; a.scale ??= { 1: 1.12, 2: .98, 3: .84 }[n] ?? .8; a.y ??= 1345; a.x ??= xs[i]; a.flip ??= n > 1 && i === n - 1 && !MOVING.has(a.do);
      const sh = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      for (const [k, v] of Object.entries({ cx: a.x + (wide(a) ? 110*a.scale*(a.flip ? -1 : 1)*(a.do === 'ride' ? 0 : 1) : 0), cy: a.y + 2, rx: (wide(a) ? 330 : 130)*a.scale, ry: 20, fill: '#000', opacity: .22 })) sh.setAttribute(k, v);
      svg.appendChild(sh);
      if (a.passenger) a.pil = mountFigure(svg, a.passenger);
      a.fig = mountFigure(svg, a.who);
    });
    const pass = document.createElementNS('http://www.w3.org/2000/svg', 'g'); svg.appendChild(pass);
    return { actors, pass, moving, road, far: el.querySelector('.far'), near: el.querySelector('.near'), dash: el.querySelector('.dash') };
  },
  draw(t, w, st, api, sc) {
    const line = api.lineAt(t), hands = {};
    if (st.road) {
      const v = SPEED[st.moving?.do] ?? 0, d = w.local*v;
      st.far.style.transform = `translateX(${-(d*.12) % LOOP.far}px)`; st.near.style.transform = `translateX(${-(d*.62 + 120) % LOOP.near}px)`; st.dash.style.transform = `translateX(${-(d % 200)}px)`;
    }
    for (const a of st.actors) {
      if (!a.fig) continue;
      const talk = who => line?.who === who ? api.env(who, t) : 0, mood = who => (line?.who === who ? line.mood : line?.react?.[who]) ?? (who === a.who ? a.mood : 'laugh') ?? 'smile';
      const go = a.at === undefined ? api.clamp((w.local - 1)/.5) : api.clamp((t - api.T(a.at))/.5);
      const ctx = { t, lt: w.local, u: w.u, talk: talk(a.who), a, go: api.ease.out(go), ans: a.answer ? api.clamp((t - api.T(a.answer.at))/.25) : 0 }, at = { x: a.x, y: a.y, s: a.scale, flip: a.flip };
      if (a.pil) drawFigure(a.pil, 'ride', { ...ctx, talk: talk(a.passenger), pillion: true }, at, mood(a.passenger));
      hands[a.do] = drawFigure(a.fig, a.do, ctx, at, mood(a.who)) ?? hands[a.do]; hands['a_' + a.do] = a;
    }
    // hand-over: the object flies from the giver's hand to the taker's hand in a small arc
    const g = hands.a_give;
    if (g && hands.give) {
      const u = api.ease.inOut(api.clamp((t - (g.at === undefined ? w.t0 + 1.2 : api.T(g.at)))/.6)), to = hands.take ?? hands.give, s = (g.size ?? 190)*g.scale;
      st.pass.innerHTML = held(g.object ?? 'cash', [api.lerp(hands.give[0], to[0], u), api.lerp(hands.give[1], to[1], u) - 90*Math.sin(u*Math.PI)], s, { text: g.object_text }, 1, 6*Math.sin(t*3));
    }
  },
};
export const DOES = Object.keys(ACTIONS), PLACE_IDS = ['road', ...Object.keys(PLACES)];
