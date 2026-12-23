// The comb behind a single app: the strip under a shared sample, a shipped build, and the page that is not there.
import { Comb, STILL, S3 } from './gl.js';

const $ = s => document.querySelector(s), world = $('.world'), strip = 'strip' in world.dataset, hole = $('#hole'), frame = $('#apFrame'), comb = new Comb(world.querySelector('.comb'));
if (!comb.ok) document.body.classList.add('nogl'); comb.onLost = () => document.body.classList.add('nogl');
const hash = (c, r) => { const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return x - Math.floor(x); };
let W = 0, H = 0, R = 60, busy = [], px = 0, py = 0, tx = 0, ty = 0, hb = null, drawn = 0;
const box = el => { const r = el.getBoundingClientRect(), o = world.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
function layout() {
  W = world.clientWidth; H = world.offsetHeight; R = strip ? H * .42 : Math.max(74, Math.min(150, W / 11)); comb.size(W, H); comb.canvas.style.height = H + 'px'; comb.G = { x: strip ? 0 : W / 2, y: strip ? H * .5 : R * .4 }; comb.R = R; busy = [...world.querySelectorAll('h1,p,.nav,.built-p,.btn,.hole')].map(box); hb = hole && box(hole);
  if (strip) { const p = box(world.querySelector('p')); comb.calm = [[p.x + p.w / 2, H / 2, p.w / 2, H / 2]]; } drawn = 0;
}
const on = (x, y, m) => busy.some(b => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m);
function draw(now) {
  requestAnimationFrame(draw); if (document.hidden || !comb.ok || !comb.poll()) return; if ((strip || STILL) && drawn > 4) return; drawn++; const dt = comb.pace(now); px += (tx - px) * Math.min(1, dt * 4); py += (ty - py) * Math.min(1, dt * 4);
  comb.eye = { x: W / 2 + px, y: strip ? H / 2 : scrollY + innerHeight / 2 + py }; const c0 = Math.floor(-comb.G.x / (S3 * R)) - 1, c1 = c0 + Math.min(31, Math.ceil(W / (S3 * R)) + 3), r1 = Math.min(29, Math.ceil(H / (1.5 * R)) + 1);
  for (let r = -2; r <= r1; r++) for (let c = c0; c <= c1; c++) { const p = comb.home(c, r), v = hash(c, r); comb.cell(c, r, on(p.x, p.y, R * .7) ? { cap: 1 } : v < .34 ? { cap: 1 } : v < .85 ? { honey: .3 + v * .7 } : {}); }
  if (hb) { Object.assign(comb.stage, { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2, w: hb.w, h: hb.h, t: 1, r: 40, push: 1, live: 1 }); if (frame && !document.fullscreenElement) { const f = comb.stageFloor(), lw = 390, lh = 390 * hb.h / hb.w, k = f.w * f.k / lw; Object.assign(frame.style, { width: lw + 'px', height: lh + 'px', transform: `translate3d(${f.x - lw * k / 2}px,${f.y - lh * k / 2}px,0) scale(${k})` }); } }
  comb.draw(now);
}
function plain() { if (comb.ok || !hb || !frame) return; Object.assign(frame.style, { width: '390px', height: 390 * hb.h / hb.w + 'px', transform: `translate(${hb.x}px,${hb.y}px) scale(${hb.w / 390})` }); }
layout(); plain(); new ResizeObserver(() => { layout(); plain(); }).observe(world); document.fonts?.ready.then(layout); requestAnimationFrame(draw);
if (!strip) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth - .5) * -70; ty = (e.clientY / innerHeight - .5) * -46; } }, { passive: true });
document.addEventListener('pointerdown', e => { const g = e.target.closest('[data-glass]'); if (g && comb.ok) comb.tap(g, e.clientX); });
$('.solo-app')?.addEventListener('load', e => e.target.focus());

// restart, full screen and copy on a shipped build
if (frame) {
  const el = $('#toast'), toast = t => { el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2400); };
  $('#apRestart').onclick = () => { const s = frame.src; frame.src = 'about:blank'; setTimeout(() => { frame.src = s; frame.focus(); }, 30); };
  $('#apFull').onclick = () => { if (frame.requestFullscreen) frame.requestFullscreen().catch(() => toast('Full screen is not available here.')); else toast('Full screen is not available here.'); };
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) frame.style.cssText = 'width:100%;height:100%;transform:none'; drawn = 0; });
  $('#apCopy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(b.dataset.url); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1600); } catch { toast(b.dataset.url); } };
  frame.addEventListener('load', () => frame.focus({ preventScroll: true }));
}
