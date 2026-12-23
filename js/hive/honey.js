// The lower half of the page: loose cells and troughs that sit on the comb, honey that is really poured into them,
// the road a fee takes, and the six rules. Any element with data-hex or data-pool gets drawn; its data says what is in it.
import { drop, tick } from './sound.js';

export function startHoney({ $, $$, by, STILL, comb, world, box, poke, openApp, closed, leader, typed, picture, COIN }) {
  const states = new WeakMap(), pours = [], path = $('#path'); let n = 0, seen = [], view = [0, 0];
  const near = (a, b, k) => Math.abs(b - a) < .002 ? b : a + (b - a) * k, drain = (a, b, k, dt) => !b && a && k < 1 ? Math.max(0, a - dt * 1.7) : near(a, b, k), /* emptying runs at one speed, about half a second */ of = el => { let s = states.get(el); if (!s) states.set(el, s = { id: 'x' + n++, el, honey: 0, cap: +el.dataset.cap || 0, app: el.dataset.app || '', live: 0, s: null }); return s; };

  // ---------- drawn every frame, from where the elements really are ----------
  function draw(now, dt, top, cH) {
    const cells = [], troughs = []; seen = []; view = [scrollY, scrollY + innerHeight]; let moving = false;
    for (const el of world.querySelectorAll('[data-hex],[data-pool]')) {
      const b = box(el); if (b.w < 6 || b.h < 6 || b.y + b.h < top - 40 || b.y > top + cH + 40) continue; const d = el.dataset, st = of(el), k = STILL ? 1 : Math.min(1, dt * (+d.rate || 4.5));
      if ('pool' in d) { st.honey = drain(st.honey, +d.pool || 0, k, dt); if (st.honey !== (+d.pool || 0)) moving = true; troughs.push({ x: b.x + b.w / 2, y: b.y + b.h / 2 - top, w: b.w, h: b.h, r: b.h / 2, fill: st.honey, depth: el.className === 'nick' ? 3 : Math.min(20, b.h * .7), notch: el.className === 'nick' }); continue; }
      const want = d.app || '', change = want !== st.app; let cap = change ? 1 : +d.cap || 0; if (change && (STILL || st.cap > .985 || !st.app && !(+d.cap))) { st.app = want; cap = +d.cap || 0; } // a cell seals before something else opens in it
      st.cap = near(st.cap, cap, STILL ? 1 : Math.min(1, dt * 7)); st.honey = drain(st.honey, +d.honey || 0, k, dt); if (el.parentNode === path) el.classList.toggle('wet', st.honey > .1); moving ||= st.cap !== cap || st.honey !== (+d.honey || 0);
      const w = b.w / 1.085; st.s = { hex: 1, x: b.x + b.w / 2, y: b.y + b.h / 2 - top, w, h: w * 1.1547, depth: comb.depth * w * (el.id === 'leadHex' ? .26 : .34), cap: st.cap, fill: st.honey, app: st.app && by.get(st.app) ? by.get(st.app).i : -1, live: st.live };
      cells.push(st.s); if (st.app && by.get(st.app).demo && st.cap < .5 && b.y > view[0] - b.h * .3 && b.y + b.h < view[1] + b.h * .3) seen.push(st);
    }
    comb.slots = [...cells, ...troughs]; comb.pours = [];
    for (let i = pours.length - 1; i >= 0; i--) {
      const q = pours[i], t = now - q.at, b = box(q.el); if (t > q.ms + 420) { pours.splice(i, 1); continue; } const from = view[0] - top - 20, to = b.y - top + (q.hex ? b.h * .62 : b.h * .6), fall = Math.min(1, t / 170), end = Math.max(0, (t - q.ms) / 300);
      if (comb.pours.length < 2) comb.pours.push({ x: b.x + b.w * q.fx, y0: from + (to - from) * Math.min(1, end * end), y1: from + (to - from) * fall * fall, w: q.w * (1 - .45 * Math.min(1, end)) });
    }
    if (pours.length || moving) poke();
  }
  function pour(el, ms = 900, { hex = false, fx = .5, w = 5 } = {}) { if (STILL || !comb.ready) return 0; if (pours.length > 1) pours.shift(); pours.push({ el, at: performance.now(), ms, hex, fx, w }); poke(); return 170; }

  // which cells get a running app: the big one, the end of the road, then the queue one after another
  let over = null;
  function windows(now, room) {
    if (room < 1) return []; const big = seen.filter(s => s.el.id === 'leadHex' || s.el.classList.contains('out')), rows = seen.filter(s => !big.includes(s) && !big.some(b => b.app === s.app)), hot = rows.find(s => s.el === over), out = [...big];
    if (hot) out.push(hot); else if (rows.length) out.push(rows[Math.floor(now / 5200) % rows.length]); return out.slice(0, room).map(s => ({ id: s.id + ':' + s.app, slug: s.app, slot: s }));
  }
  world.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over = e.target.closest('.row')?.querySelector('[data-app]') || null; });

  // ---------- first in line ----------
  const lead = $('#leadHex');
  lead.onclick = e => { if (lead.dataset.app) openApp(lead.dataset.app, e.detail === 0, lead); };
  function first({ slug = '', text, votes = '', honey = 0 }) { lead.dataset.app = slug; lead.dataset.honey = honey; $('#leadN').textContent = votes; $('#leadT').textContent = text; lead.disabled = !slug; lead.setAttribute('aria-label', slug ? `Play ${by.get(slug).title}` : 'First in line'); if (STILL) states.delete(lead); if (out.classList.contains('open') && slug) { out.dataset.app = slug; if (!running) told(); } poke(); }

  // ---------- the road a fee takes ----------
  const road = $$('#path li'), out = road.at(-1), go = $('#trade'), links = []; let running = false, ran = false;
  road.slice(0, -1).forEach(li => { const i = document.createElement('i'); i.className = 'nick'; i.dataset.pool = '0'; i.setAttribute('aria-hidden', 'true'); li.append(i); links.push(i); });
  function link() { links.forEach((el, i) => { const a = road[i].getBoundingClientRect(), b = road[i + 1].getBoundingClientRect(), dx = (b.left - a.left) / 2, dy = (b.top - a.top) / 2, flat = Math.abs(dy) < 4, w = a.width * (flat ? .24 : .15), h = a.width * (flat ? .12 : .15); el.style.cssText = `width:${w}px;height:${h}px;left:${a.width / 2 + dx - w / 2}px;top:${a.height / 2 + dy - h / 2}px`; }); }
  const wait = ms => new Promise(ok => setTimeout(ok, STILL ? 0 : ms)), told = () => { const a = by.get(out.dataset.app); if (a) end.textContent = `It ended in ${a.title}, first in the line above. Tap it to play.`; }, end = $('#feesEnd');
  async function send() {
    if (running) return; running = true; go.disabled = true; end.textContent = '';
    if (ran) { out.dataset.cap = 1; setTimeout(() => out.classList.remove('open'), STILL ? 0 : 320); for (const li of road) li.dataset.honey = 0; for (const l of links) l.dataset.pool = 0; poke(); for (let t = 0; t < 1500 && road.some(li => of(li).honey > .01); t += 50) await wait(50); await wait(180); } // dark first, then the next trade
    ran = true; await wait(pour(road[0], 850, { hex: true, w: 7 })); drop();
    for (let i = 0; i < 4; i++) { road[i].dataset.honey = .97; poke(); await wait(660); links[i].dataset.pool = 1; poke(); await wait(230); if (i < 3) tick(); }
    out.dataset.app = leader(); out.dataset.cap = 0; out.classList.add('open'); drop(); poke(); await wait(650); told(); go.textContent = 'Send another'; go.disabled = false; running = false;
  }
  go.onclick = send; out.addEventListener('click', e => { if (out.classList.contains('open')) openApp(out.dataset.app, false, out); });
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && !ran && closed()) { io.disconnect(); send(); } }, { threshold: .7 }); io.observe(road[1]); }

  // ---------- the six rules: press one and it plays out ----------
  const votes = +COIN.minVotes || 3, ship = +COIN.shipScore || 8, rounds = COIN.buildRounds ?? 2, s = (k, a, b) => k === 1 ? a : b;
  const RULES = [
    [[+COIN.buildEveryMin || 60, 'minutes between rounds'], [0, 'minutes left. The first in line gets built', 1]],
    [[votes, s(votes, 'vote to be built', 'votes to be built')], ...(votes < 6 ? Array.from({ length: votes }, (_, i) => [votes - i - 1, i + 1 === votes ? 'to go. It can be built' : 'to go', (i + 1) / votes]) : [[0, 'to go. It can be built', 1]])],
    [[3, 'sentences in line per wallet'], [0, 'left after three, until one gets built', 1]],
    [[500, 'characters at most, 12 at least'], () => [typed(), typed() ? 'in the one you typed' : 'typed so far. The box is up top', typed() / 500]],
    [[ship, 'of 10 from the Critic to ship'], [(ship - .1).toFixed(1), 'goes back to be fixed', ship / 10 - .1]],
    [[rounds, s(rounds, 'round of fixes at most', 'rounds of fixes at most')], ['6.5', 'is enough after the last one', .65], ['6.4', 'does not ship. The log says why', .2]],
  ];
  $('#six').innerHTML = RULES.map(([[a, b]], k) => `<li><button class="hexa" type="button" data-hex data-honey="${.5 + .06 * k}"><b>${a}</b><span>${b}</span></button></li>`).join('');
  $$('#six button').forEach((el, i) => {
    let at = 0, roll = 0; const b = $('b', el), t = $('span', el);
    el.onclick = () => { at = (at + 1) % RULES[i].length; const f = RULES[i][at], [v, words, honey] = typeof f === 'function' ? f() : f, a = +b.textContent, z = +v, whole = Number.isInteger(a) && Number.isInteger(z), t0 = performance.now(); cancelAnimationFrame(roll);
      const step = n => { const k = STILL || !whole ? 1 : Math.min(1, (n - t0) / 420), e = 1 - (1 - k) ** 3; b.textContent = k === 1 ? v : Math.round(a + (z - a) * e); if (k < 1) roll = requestAnimationFrame(step); }; step(t0);
      t.textContent = words; el.dataset.honey = at ? .5 + .47 * (honey || 0) : .5 + .06 * i; el.classList.toggle('open', !!at); if (at) drop(); else tick(); poke(); };
  });
  function flat() { for (const el of world.querySelectorAll('[data-hex],[data-pool]')) { const d = el.dataset; if ('pool' in d) el.style.setProperty('--f', d.pool); else { if (el.parentNode === path) el.classList.toggle('wet', +d.honey > 0); if (d.app) el.style.setProperty('--pic', `url("${picture(d.app)}")`); } } }
  return { draw, flat, windows, pour, first, links: link };
}
