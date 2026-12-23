// $SWARM. The page is one long wall of comb. Cells are apps that run, an opened app pushes the comb apart, and one real app
// is carried through the five agents. board.js holds the queue, the fees, the contract and signing in.
import { Comb, STILL, S3, TEX } from './gl.js';
import { APPS, closest, same } from './apps.js';
import { startLine } from './line.js';
import { startBoard } from './board.js';
import { startHoney } from './honey.js';
import { tick, pop, sink, sound } from './sound.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const COIN = window.COIN || {}, STATIC = !!window.SWARM_STATIC, ROOT = new URL('../../', import.meta.url).href;
export const link = { app: s => `${ROOT}s/${s}${STATIC ? '.html' : ''}`, play: s => `${ROOT}play/${s}${STATIC ? '/' : ''}`, art: s => `${ROOT}art/${s}` };
export function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); }
export async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* no clipboard here */ } a.remove(); return ok; } }

const world = $('#world'), live = $('#live'), cellsEl = $('#cells'), stageEl = $('#stage'), say = $('#say'), ghost = $('#ghost'), note = $('#note'), playT = $('#playT'), walkB = $('#walk');
const by = new Map(APPS.map((a, i) => [a.slug, { ...a, i }])), cellEl = new Map($$('.cell[data-slug]').map(e => [e.dataset.slug, e]));
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const comb = new Comb($('#comb'), { later: true }); comb.root = document;
// The first paint is a finished picture of this comb, sealed (css/still-*.css). It stays until the live one has compiled, been drawn
// underneath and is the same; then the picture goes and the cells melt open one after another. `woke` is when that happened.
let woke = 0, clock = 0; const flat = () => !comb.ok || !woke; // flat: nothing drawn yet, or no WebGL at all. An app still opens and plays
const noComb = () => { document.body.classList.remove('cold', 'waking'); document.body.classList.add('nogl'); $('#yours').classList.add('in'); dirty = true; };
// words that make way for an opened app take their glass with them
comb.fade = el => stageEl.contains(el) ? 1 : 1 - clamp(open.t * 3.4);
comb.onLost = noComb;

// ---------- where everything is, in page pixels ----------
let W = 0, VH = 0, R = 0, gx = 0, gy = 0, pageH = 0, cH = 0, OVER = 130, pitch = 0, band = [0, 0], busy = [], calm = [], hole = null, dirty = true, lastRow = 0, mainY = 0, pale = [0, 0], dusk = [0, 0];
const at = new Map(); let spots = [];            // cell -> what is in it; the app cells in reading order
const key = (c, r) => c + ',' + r;
const hash = (c, r) => { const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return x - Math.floor(x); };
const box = el => { const r = el.getBoundingClientRect(), o = world.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
const homeX = (c, r) => gx + (c + (r & 1 ? .5 : 0)) * pitch, homeY = r => gy + r * 1.5 * R;
const across = r => { const out = []; for (let c = -6; c < 7; c++) { const x = homeX(c, r); if (x > pitch * .42 && x < W - pitch * .42) out.push(c); } return out; };
function put(el, c, r) { el.style.cssText = `left:${homeX(c, r) - pitch / 2}px;top:${homeY(r) - R - mainY}px;width:${pitch}px;height:${2 * R}px`; }
export function layout() {
  W = world.clientWidth; VH = innerHeight; const cols = W < 600 ? 2 : W < 1080 ? 3 : W < 1660 ? (VH <= 760 ? 7 : 5) : 6; // a short laptop screen gets smaller cells, so two rows show
  pitch = W / (cols + .06); R = pitch / S3; gx = cols % 2 ? W / 2 : W / 2 + pitch / 2; at.clear(); spots = [];
  const n = box($('.note')), top = n.y + n.h; gy = top + 12 + R * .97; mainY = $('main').offsetTop;
  // apps, then the empty cell that is yours
  const things = [...APPS.map(a => a.slug), '+']; let row = 0;
  while (things.length) {
    let line = across(row); if (things.length < line.length) { const s = Math.floor((line.length - things.length) / 2); line = line.slice(s, s + things.length); if (things.length > 2) things.splice(things.length >> 1, 0, things.pop()); }
    for (const c of line) { const t = things.shift(); if (!t) break; at.set(key(c, row), t); if (t === '+') put($('#yours'), c, row); else { put(cellEl.get(t), c, row); spots.push({ slug: t, c, r: row }); } }
    row++;
  }
  lastRow = row - 1; world.style.setProperty('--R', R + 'px'); world.style.setProperty('--P', pitch + 'px'); world.style.setProperty('--cells', (row - 1) * 1.5 * R + 2 * R + 'px'); world.style.setProperty('--cellsY', gy - R + 'px');
  pageH = world.offsetHeight; cH = Math.min(pageH, VH + 2 * OVER);
  const span = id => { const b = box($(id)); return [b.y, b.y + b.h]; }; const l = span('#line'); band = [l[0] + 30, l[1] - 20]; pale = [l[1] - 20, span('#vote')[1] - 10]; dusk = [span('#fees')[0] + 10, span('#fees')[1]];
  busy = $$('h1,h2,.plain,.ask,.note,.agents,.tell,.hole,.board,.lead,.fees-h,.path,.books,.fees-n,.rules-h,.six,.ca,.faq,.foot,.making>.btn').map(box).filter(b => b.w > 2);
  const col = box($('.lead')), bd = box($('.board')); col.h = Math.max(col.h, bd.y + bd.h - col.y); busy.push(col); // it stays with you down the section, so its whole column is kept clear
  const p = (b, x, y) => [b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + x, b.h / 2 + y]; const h = box($('h1')); calm = [[W / 2, (h.y + top) / 2, W / 2, (top - h.y) / 2 + 30], ...['.board', '.lead', '.fees-h', '.path', '.fees-n', '.rules-h', '.six', '.faq', '.foot'].map(s => p(box($(s)), 10, 10))].filter(c => c[2] > 12);
  hole = box($('#hole')); comb.F = Math.max(1200, W * .82); comb.size(W, cH); $('#comb').style.height = cH + 'px'; dirty = true;
}
const inBusy = (x, y) => busy.some(b => x > b.x - R * .75 && x < b.x + b.w + R * .75 && y > b.y - R * .8 && y < b.y + b.h + R * .8);
function fill(c, r) {
  const t = at.get(key(c, r)), x = homeX(c, r), y = homeY(r);
  if (t === '+') { const o = opening(c, r, y, true, {}); if (!(o.cap > .4)) $('#yours').classList.add('in'); return o; }
  if (t) { const a = by.get(t); return opening(c, r, y, loaded.has(t), { app: a.i, live: lives.get(t)?.on || 0, mine: open.slug === t && open.t > .001 ? 1 : 0, light: open.t ? 1 - .35 * open.t : 1 }); }
  const night = y > band[0] && y < band[1]; if (inBusy(x, y) || y < gy - R * .5) return { cap: 1 };
  const v = hash(c, r); if (r === lastRow) return opening(c, r, y, true, { honey: .4 + v * .6 }); return v < .30 ? { cap: 1 } : v < (night ? .72 : .86) ? opening(c, r, y, true, { honey: .35 + v * .7 }) : night ? { cap: 1 } : opening(c, r, y, true, {});
}
// every cell starts sealed. Those on screen open in turn, and never before their picture is there; the rest are simply open when you get to them
const loaded = new Set(), seals = new Map(); let nextOpen = 0;
function opening(c, r, y, ready, o) {
  const k = key(c, r); let t = seals.get(k); if (t === 0) return o; if (STILL ? !ready : !woke || !ready) { o.cap = 1; return o; }
  if (t === undefined) { t = !STILL && y > scrollY - R && y < scrollY + VH + R && clock - woke < 9000 ? Math.max(clock + 60, clock - woke < 1600 ? nextOpen : 0) : -1e4; if (t > 0) nextOpen = t + 75; seals.set(k, t); }
  const v = (clock - t) / 560; if (v >= 1) seals.set(k, 0); else o.cap = 1 - ease(clamp(v)); return o;
}

// ---------- apps running in their cells ----------
const lives = new Map();                         // slug -> { el, on, want, off }
const MANY = matchMedia('(min-width: 900px)').matches && (navigator.hardwareConcurrency || 8) > 3 ? 2 : 1;
function frameFor(src, title, cls, box = 'allow-scripts') { const f = document.createElement('iframe'); f.className = cls; f.title = title; f.setAttribute('sandbox', box); f.referrerPolicy = 'no-referrer'; f.tabIndex = -1; f.src = src; f.addEventListener('load', () => hush(f)); return f; }
const hush = f => f.contentWindow?.postMessage({ swarm: 'sound', on: sound() }, '*'); // the apps are locked away, so they are told whether the page's sound is on
let movedAt = 0; // a new app waits until the page is still, so starting one never catches a scroll
function runCells(now) {
  const grid = STILL || open.slug || flat() ? [] : [hover, current].filter((s, i, l) => s && l.indexOf(s) === i && by.get(s).demo && seen(s)).slice(0, MANY).map(s => ({ id: s, slug: s }));
  const want = [...grid, ...(STILL || open.slug || flat() ? [] : honey.windows(now, MANY - grid.length))].slice(0, MANY), has = id => want.some(w => w.id === id);
  if (now - movedAt > 260) for (const w of want) if (!lives.has(w.id)) { const el = frameFor(link.app(w.slug) + '#demo', '', 'in-cell'); el.setAttribute('aria-hidden', 'true'); const l = { el, on: 0, ready: 0, slug: w.slug, slot: w.slot }; el.onload = () => { l.ready = performance.now() + (by.get(w.slug).wait || 420); }; live.append(el); lives.set(w.id, l); }
  for (const [s, l] of lives) { const w = has(s) && l.ready && now > l.ready; if (has(s)) l.off = 0; else l.off ||= now;
    l.on = clamp(l.on + (w ? .09 : l.off && now - l.off > 250 ? -.12 : 0)); if (l.slot) l.slot.live = l.on; if (l.off && now - l.off > 900 && l.on <= 0) { l.el.remove(); lives.delete(s); } }
}
const spot = s => spots.find(q => q.slug === s);
const seen = s => { const q = spot(s); if (!q) return false; const y = homeY(q.r) - scrollY; return y > R * .1 && y < VH - R * .15; };

// ---------- the sentence walks from cell to cell ----------
let keep = 0; // a message about your sentence or a running build stays up while the wall walks on
let current = null, hover = null, nextAt = 0, paused = STILL, typing = false, match = null, words = '', letters = null;
function showSentence(slug, first) {
  const a = by.get(slug), text = a.prompt[0].toUpperCase() + a.prompt.slice(1) + '.'; if (words === text) return; words = text; letters = null;
  if (first && window.__early?.said) return; // the box already says it
  if (first && !STILL) { letters = { text, n: 0, at: performance.now() }; ghost.innerHTML = `<b></b><i></i><b class="rest">${esc(text)}</b>`; return; }
  ghost.innerHTML = text.split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' '); $('#ask').classList.toggle('long', text.length > 74);
}
// the very first sentence types itself: unhurried while the comb is still getting ready, quicker once the cells are opening
function type(now) {
  const l = letters; if (!l) return; const every = woke || !comb.ok ? 26 : 64, k = Math.floor((now - l.at) / every); if (k < 1) return; l.at = k > 6 ? now : l.at + k * every; l.n = Math.min(l.text.length, l.n + Math.min(k, 6));
  ghost.firstChild.textContent = l.text.slice(0, l.n); ghost.lastChild.textContent = l.text.slice(l.n); if (l.n === l.text.length) { letters = null; nextAt = now + 4200; const c = ghost.children[1]; setTimeout(() => c.remove(), 700); }
}
function pick(slug, hold, first) { current = slug; showSentence(slug, first); paint(); if (hold) nextAt = performance.now() + hold; dirty = true; }
function walk(now) {
  if (paused || typing || open.slug || letters || comb.ok && !woke || now < nextAt) return; if (scrollY > homeY(spots.at(-1).r)) { nextAt = now + 800; return; }
  if (hover) { nextAt = now + 2600; return; }
  const seenOnes = spots.filter(q => seen(q.slug)); if (!seenOnes.length) { nextAt = now + 600; return; }
  const i = seenOnes.findIndex(q => q.slug === current), n = seenOnes[(i + (seenOnes.length > 6 ? 3 : 1)) % seenOnes.length]; pick(n.slug === current ? seenOnes[(i + 1) % seenOnes.length].slug : n.slug, 6200);
}
walkB.onclick = () => { paused = !paused; walkB.textContent = paused ? 'Play them in turn' : 'Pause'; walkB.setAttribute('aria-pressed', String(paused)); nextAt = 0; dirty = true; };

// ---------- the box ----------
const text = () => say.value.replace(/\s+/g, ' ').trim();
export const target = () => typing ? match : hover || current;
let board = null;
export function paint() {
  const t = text(), slug = target(), a = slug && by.get(slug), own = t && !APPS.some(x => same(x.prompt, t));
  $('#ask').classList.toggle('typed', !!say.value); if (say.value) { $('#ask').classList.toggle('long', say.value.length > 74); $('#ask').classList.toggle('longer', say.value.length > 170); } else $('#ask').classList.remove('longer'); say.style.height = 'auto'; say.style.height = say.scrollHeight + 'px';
  playT.textContent = a ? `Play ${a.title}` : 'Play a sample';
  if (!note.classList.contains('err') && performance.now() > keep) {
    const opens = COIN.buildsOn ? '' : ' New builds open at launch.';
    const words = !t ? `Eleven sample apps, made before launch.${opens}` : !own ? `That is ${a.title}. Change a word to make it yours.` : t.length < 4 ? 'Keep going.' : a ? `Closest of the eleven samples: ${a.title}.${opens}` : `None of the eleven samples is close to that.${opens}`;
    if (note.textContent !== words) note.textContent = words;
  }
  board && board.paintAsk(t, !!own && t.length >= 12);
}
export function setNote(t, err, ms = 7000) { note.classList.toggle('err', !!err); note.textContent = t; keep = t ? performance.now() + ms : 0; }
say.addEventListener('input', () => { note.classList.remove('err'); keep = 0; say.value = say.value.replace(/\n/g, ' '); const t = text(), was = match; typing = !!t; match = t ? closest(t)?.app.slug || null : null; if (typing) { current = match; if (match && match !== was) tick(); } else { match = null; const back = spots.find(q => seen(q.slug)); pick(current || back?.slug || APPS[0].slug, 2500); } paint(); dirty = true; });
say.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); play(); } });
const play = () => openApp(target() || 'bee-line', false); $('#play').onclick = play; $('#ask').addEventListener('submit', e => e.preventDefault()); // never a real submit: it would throw away whatever is still loading
$('.ask-in').addEventListener('click', () => say.focus());
export function change(t) { say.value = t; typing = !!t; match = t ? closest(t)?.app.slug || null : null; current = t ? match : current || APPS[0].slug; if (!t) showSentence(current); note.classList.remove('err'); keep = 0; scrollTo({ top: 0, behavior: STILL ? 'auto' : 'smooth' }); say.focus({ preventScroll: true }); say.setSelectionRange(t.length, t.length); paint(); }
$('#yours').onclick = () => { scrollTo({ top: 0, behavior: STILL ? 'auto' : 'smooth' }); say.focus({ preventScroll: true }); };

for (const [slug, el] of cellEl) {
  el.href = link.play(slug); const over = () => { if (hover === slug) return; hover = slug; if (!typing) showSentence(slug); paint(); dirty = true; }, out = () => { if (hover !== slug) return; hover = null; if (!typing && current) showSentence(current); paint(); dirty = true; };
  el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && over()); el.addEventListener('pointerleave', out); el.addEventListener('focus', () => el.matches(':focus-visible') && over()); el.addEventListener('blur', out);
  el.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); openApp(slug, e.detail === 0); });
}

// ---------- an opened app ----------
const open = { slug: null, t: 0, v: 0, to: 0, frame: null, ready: 0, live: 0, back: null, pic: 0 };
function stageBox() {
  const small = W < 760; if (small) { const p = $('#stPanel').offsetHeight, h = VH - p - 34; const w = Math.min(W - 26, h * .56); return { x: W / 2, y: 13 + h / 2, w, h, r: 30, lw: w, lh: h }; }
  const h = Math.min(VH - 72, 900), w = h * 390 / 844, x = W < 1180 ? 40 + w / 2 : W / 2 - Math.min(90, (W - 1180) * .3); return { x, y: VH / 2, w, h, r: 46, lw: 390, lh: 844 };
}
const pics = new Map(); const pic = src => pics.get(src) || pics.set(src, new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; })).get(src);
const phonePic = () => { const slug = open.slug; pic(link.art(`apps/${slug}.webp`)).then(i => { if (open.slug === slug && comb.ok) comb.phone(i); }).catch(() => {}); }; // also when the comb wakes: before that there is nothing to give it to
export function openApp(slug, keys, from) {
  const a = by.get(slug); if (!a || open.slug === slug) return; const first = !open.slug || !open.to; if (first) { open.back = document.activeElement; history.pushState({ stage: 1 }, ''); }
  open.frame?.remove(); Object.assign(open, { slug, to: 1, ready: 0, live: 0, t: 0, v: 0, at: first ? performance.now() : open.at, keys, from: from || (first ? null : open.from) }); pop(); comb.phoneOn = 0; phonePic();
  const f = open.frame = frameFor(link.app(slug), a.title, 'on-stage', 'allow-scripts allow-pointer-lock'); f.tabIndex = 0; f.onload = () => { open.ready = performance.now() + (a.hold || 320); };
  const start = () => { if (open.frame === f) live.append(f); }; if (STILL || flat()) start(); else setTimeout(start, 400); // the comb moves first, then the app starts, so the move never stutters
  $('#stT').textContent = a.title; $('#stP').textContent = a.prompt[0].toUpperCase() + a.prompt.slice(1) + '.'; $('#stFull').href = link.play(slug); unshare();
  stageEl.hidden = false; for (const e of [$('#nav'), $('main'), $('.foot')]) e.inert = true; document.body.classList.add('open'); requestAnimationFrame(() => { stageEl.classList.add('on'); if (keys) $('#stX').focus({ preventScroll: true }); });
  const q = spot(slug), y = homeY(q.r); if (first && !from && (y - scrollY < 0 || y - scrollY > VH)) scrollTo({ top: Math.max(0, y - VH / 2), behavior: 'auto' }); if (STILL || flat()) open.t = 1; if (!woke && comb.ok) { moveStill(true); const b = stageBox(); f.style.setProperty('--r', b.r * b.lw / b.w + 'px'); f.style.backgroundImage = `url("${link.art(`apps/${slug}.webp`)}")`; } dirty = true;
}
export function closeApp(fromPop) {
  if (!open.slug || !open.to) return; open.to = 0; open.live = 0; if (!fromPop && history.state?.stage) history.back(); sink();
  stageEl.classList.remove('on'); document.body.classList.remove('open'); for (const e of [$('#nav'), $('main'), $('.foot')]) e.inert = false; const b = open.back; if (b && b.focus && open.keys) b.focus({ preventScroll: true });
  if (STILL || flat()) { open.t = 0; done(); if (!woke) moveStill(false); } setTimeout(() => { if (!open.to) stageEl.hidden = true; }, 220); current = typing ? match : open.slug || current; nextAt = performance.now() + 5000; dirty = true;
}
function done() { open.frame?.remove(); open.frame = null; open.slug = null; open.t = 0; comb.phoneOn = 0; dirty = true; }
addEventListener('popstate', () => closeApp(true)); addEventListener('keydown', e => { if (e.key === 'Escape' && open.slug) closeApp(); });
const again = e => e.detail && performance.now() - open.at < 500; // the second half of a double press on Play: Close, or the comb beside the app, is now where Play was
$('#stX').onclick = e => { if (!again(e)) closeApp(); }; $('#stChange').hidden = !COIN.buildsOn; $('#stNext').className = `btn big ${COIN.buildsOn ? 'line' : 'ink'}`; stageEl.classList.toggle('closed', !COIN.buildsOn);
$('#stChange').onclick = () => { const p = by.get(open.slug).prompt; closeApp(); change(p[0].toUpperCase() + p.slice(1)); };
$('#stNext').onclick = () => { const i = APPS.findIndex(a => a.slug === open.slug); openApp(APPS[(i + 1) % APPS.length].slug); };
world.addEventListener('click', e => { if (open.slug && e.target === world && !again(e)) closeApp(); });
const SHEET = !!navigator.share && matchMedia('(pointer: coarse)').matches; let shareT = 0; function unshare() { clearTimeout(shareT); $('#stShare').classList.remove('ok'); $('#stShareT').textContent = SHEET ? 'Share' : 'Copy link'; }
$('#stShare').onclick = async () => { const u = link.play(open.slug), a = by.get(open.slug); if (SHEET) { try { await navigator.share({ title: a.title, url: u }); } catch { /* closed */ } return; } const ok = await copy(u); tick(); $('#stShare').classList.toggle('ok', ok); $('#stShareT').textContent = ok ? 'Copied' : 'Copy failed'; clearTimeout(shareT); shareT = setTimeout(unshare, 1800); };
document.addEventListener('pointerdown', e => { const g = e.target.closest('[data-glass]'); if (g) comb.tap(g, e.clientX); });

// the bar stays with you: glass in the scene at the top, frosted by the browser once the page has moved
const nav = $('#nav'); let stuck = false; const stick = () => { const s = scrollY > 6; if (s === stuck) return; stuck = s; nav.classList.toggle('stuck', s); if (s) delete nav.dataset.glass; else nav.dataset.glass = 'bar'; dirty = true; }; addEventListener('scroll', stick, { passive: true }); stick();

// ---------- every frame ----------
const tag = document.createElement('p'); tag.className = 'tag'; tag.dataset.glass = 'bar'; tag.dataset.fade = '1'; tag.setAttribute('aria-hidden', 'true'); cellsEl.append(tag);
const up = new Map(); let px = 0, py = 0, tx = 0, ty = 0, line = null, prev = performance.now(), lastTop = -1, calmAt = 0;
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth - .5) * -70; ty = (e.clientY / innerHeight - .5) * -46; dirty = true; }, { passive: true });
addEventListener('scroll', () => { dirty = true; movedAt = performance.now(); }, { passive: true });
export const poke = () => { dirty = true; };
function seat(el, f, lw, lh) { el.style.width = lw + 'px'; el.style.height = lh + 'px'; const k = f.w * f.k / lw; el.style.transform = `translate3d(${f.x - lw * k / 2}px,${f.y + (lastTop) - lh * k / 2}px,0) scale(${k})`; }
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { prev = now; return; } const dt = Math.min(.04, (now - prev) / 1000); prev = now; clock = now; type(now); walk(now); line?.tick(now, dt);
  if (!comb.ok) { plainFrame(); return; } if (waiting.length && comb.gl) { const [slug, im] = waiting.shift(); comb.picture(by.get(slug).i, im); loaded.add(slug); dirty = true; } // one a frame
  if (!woke) { // an app opened this early sits where the live comb will hold it, so the comb can take over behind it
    const ready = comb.poll(); if (!comb.ok) return; if (!ready && !open.slug) { plainFrame(); return; } if (!ready) honey.flat();
    if (ready) { since ||= now; const hold = STILL && loaded.size < APPS.length && now - since < 3000; if (hold && !open.slug) return; if (!hold && since < now && comb.drawn()) wake(now); } dirty = true;
  }
  if (dirty || open.slug && open.live < 1) calmAt = now + 700; if (STILL && now > calmAt) return; dirty = false; if (woke && now - woke > 1600) comb.pace(now); // reduced motion draws only while something settles
  const top = lastTop = Math.round(clamp(scrollY - OVER, 0, Math.max(0, pageH - cH))); comb.canvas.style.transform = `translate3d(0,${top}px,0)`;
  px += (tx - px) * Math.min(1, dt * 4); py += (ty - py) * Math.min(1, dt * 4); comb.R = R; comb.G = { x: gx, y: gy - top }; comb.eye = { x: W / 2 + (STILL ? 0 : px), y: scrollY + VH / 2 - top + (STILL ? 0 : py) };
  const soft = Math.min(150, R); comb.band = { a: band[0] - top, b: band[1] - top, soft, on: 1 }; comb.pale = { a: pale[0] - top, b: pale[1] - top, soft, on: 1 }; comb.dusk = { a: dusk[0] - top, b: dusk[1] - top, soft, on: 1 }; comb.lamp = { x: hole.x + hole.w / 2, y: hole.y + hole.h / 2 - top };
  comb.calm = calm.filter(c => c[1] + c[3] > top && c[1] - c[3] < top + cH).map(c => [c[0], c[1] - top, c[2], c[3]]);
  // the raised cells
  const lift = open.slug ? null : target(); for (const s of [lift, hover]) if (s && !up.has(s)) up.set(s, 0);
  comb.bumps = []; for (const [s, v] of up) { const go = !open.slug && (s === hover || s === lift) ? (s === hover || !hover ? 1 : .35) : 0, n = STILL ? go : v + (go - v) * Math.min(1, dt * 7); if (n < .004 && !go) { up.delete(s); continue; } up.set(s, n); }
  for (const [s, v] of [...up].sort((a, b) => b[1] - a[1]).slice(0, 4)) { const q = spot(s); comb.bumps.push({ ...comb.home(q.c, q.r), a: .21 * v, w: R * 2.6 }); }
  // the opened app, or the phone in the night
  runCells(now); const st = comb.stage;
  if (open.slug) {
    const k = open.to ? 90 : 130, d = 2 * Math.sqrt(k); open.v += ((open.to - open.t) * k - open.v * d) * dt; open.t += open.v * dt; if (!open.to && open.t < .004) done();
    if (open.slug) { const q = spot(open.slug), fb = open.from && box(open.from), h = fb ? { x: fb.x + fb.w / 2, y: fb.y + fb.h / 2 - top } : comb.home(q.c, q.r), b = stageBox(), t = clamp(open.t), e = ease(t), cy = scrollY + b.y - top; Object.assign(st, { x: lerp(h.x, b.x, e), y: lerp(h.y, cy, e), w: lerp(fb ? fb.w * .8 : pitch * .8, b.w, e), h: lerp(fb ? fb.h * .8 : R * 1.7, b.h, e), t: Math.max(.002, t), r: b.r, push: 620 }); comb.phoneOn = clamp(t * 2.2);
      const r = open.to && open.ready && now > open.ready && t > .9; open.live = clamp(open.live + (r ? .12 : -.2)); st.live = open.live; if (r && !open.had) { open.had = 1; if (!open.keys) open.frame.focus({ preventScroll: true }); } if (!open.ready) open.had = 0; if (open.frame) { seat(open.frame, comb.stageFloor(), b.lw, b.lh); open.frame.style.visibility = open.live > 0 || !woke ? 'visible' : 'hidden'; } }
  } else if (hole.y + hole.h > top - 40 && hole.y < top + cH + 40) { Object.assign(st, { x: hole.x + hole.w / 2, y: hole.y + hole.h / 2 - top, w: hole.w, h: hole.h, t: 1, r: W < 600 ? 30 : 42, push: 1, live: 1 }); comb.phoneOn = 0; line && seat(line.el, comb.stageFloor(), 390, 390 * hole.h / hole.w); }
  else { st.t = 0; st.live = 0; }
  comb.dim = 1 - .16 * clamp(open.t);
  // what is in each cell on screen
  const r0 = Math.floor((top - gy) / (1.5 * R)) - 1, r1 = r0 + Math.min(31, Math.ceil(cH / (1.5 * R)) + 3), c0 = Math.floor(-gx / pitch) - 1, c1 = c0 + Math.min(31, Math.ceil(W / pitch) + 3);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) comb.cell(c, r, fill(c, r));
  honey.draw(now, dt, top, cH);
  for (const [s, l] of lives) { const q = spot(s); seat(l.el, l.slot ? comb.slotFloor(l.slot.s) : comb.floor(q.c, q.r), 400, 462); l.el.style.visibility = l.on > 0 ? 'visible' : 'hidden'; }
  // its name, on the rim
  const show = hover || lift; if (show && up.get(show) > .3 && (STILL || seals.get(key(spot(show).c, spot(show).r)) === 0)) { const q = spot(show), p = comb.place(q.c, q.r), t = by.get(show).title; if (tag.textContent !== t) tag.textContent = t; tag.style.transform = `translate3d(${p.x}px,${p.y + top - mainY + R * .84 * p.g}px,0) translate(-50%,-50%)`; tag.style.opacity = clamp((up.get(show) - .3) * 1.6); } else tag.style.opacity = 0;
  comb.draw(now);
}
// the live comb has been on screen under the picture for a frame, sealed and the same: let the picture go and start opening
let since = 0; const waiting = [];
function wake(now) { woke = now; movedAt = now + 1500; const b = document.body.classList; b.replace('cold', 'waking'); if (open.slug) phonePic(); setTimeout(() => { b.remove('waking'); still?.remove(); }, 300); }
// main fades out when an app opens, so for as long as the picture stands in for the comb it moves out from under it, to the same spot (or into view, further down)
const still = $('.still'), stillHome = still?.parentNode; let lifted = false;
function moveStill(on) { if (!still || lifted === on || on && woke) return; lifted = on; if (!on) { still.style.cssText = ''; stillHome.append(still); return; } const b = box(still); still.style.cssText = `margin-top:0;z-index:2;top:${Math.max(b.y, scrollY + VH - b.h)}px`; world.append(still); }
// ---------- no WebGL, or not yet: the same page with flat cells ----------
function plainFrame() {
  if (!dirty) return; dirty = false; lastTop = 0; honey.flat();
  if (open.slug && open.frame) { const b = stageBox(); Object.assign(open.frame.style, { position: 'fixed', left: b.x - b.w / 2 + 'px', top: b.y - b.h / 2 + 'px', width: b.lw + 'px', height: b.lh + 'px', transform: `scale(${b.w / b.lw})`, transformOrigin: '0 0', visibility: 'visible', borderRadius: b.r * b.lw / b.w + 'px', zIndex: 20 }); }
  if (line) { line.el.style.width = '390px'; line.el.style.height = 390 * hole.h / hole.w + 'px'; line.el.style.transform = `translate(${hole.x}px,${hole.y}px) scale(${hole.w / 390})`; }
}
// ---------- start ----------
const mutes = [$('#mute'), $('#stMute')], paintMute = () => { for (const b of mutes) { b.textContent = sound() ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(sound())); } };
for (const b of mutes) b.onclick = () => { const on = sound(!sound()); paintMute(); for (const f of $$('iframe')) hush(f); if (!on) snd.pause(); else tick(); }; paintMute();
const snd = $('#snd'), brand = $('#brand'); brand.onclick = () => { if (snd.paused) { snd.currentTime = 0; snd.play().then(() => brand.setAttribute('aria-pressed', 'true')).catch(() => {}); } else { snd.pause(); brand.setAttribute('aria-pressed', 'false'); } }; snd.onended = () => brand.setAttribute('aria-pressed', 'false');
const honey = startHoney({ $, $$, by, APPS, STILL, comb, world, box, poke, openApp, tick, seenY: () => [scrollY, scrollY + VH], closed: () => !open.slug, leader: () => board?.leader || 'spare-planet', typed: () => text().length, picture: s => link.art(`apps/${s}.webp`), COIN });
board = startBoard({ $, $$, esc, toast, copy, COIN, STATIC, ROOT, say, text, setNote, paint, poke, relayout: () => layout(), change, by, honey, openApp });
line = startLine({ $, $$, esc, live, link, STILL, frameFor, poke, onScreen: () => hole && hole.y + hole.h * .6 > scrollY && hole.y + hole.h * .4 < scrollY + VH && !open.slug, openApp });
const relayout = () => { honey.links(); layout(); dirty = true; }; relayout();
let ro = 0; const sizes = new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(relayout); }); for (const e of [world, $('#ask'), $('.board'), $('#books'), $('#faq')]) sizes.observe(e); addEventListener('resize', () => { cancelAnimationFrame(ro); ro = requestAnimationFrame(relayout); });
document.fonts?.ready.then(relayout);
// pictures are unpacked off the main thread where the browser can, then handed over one a frame
const small = src => fetch(src).then(r => r.ok ? r.blob() : Promise.reject(new Error(src))).then(b => createImageBitmap(b, { resizeWidth: TEX[0], resizeHeight: TEX[1], resizeQuality: 'high' })).then(b => b.width === TEX[0] ? b : Promise.reject(new Error('size'))).catch(() => pic(src));
// The browser starts its graphics side when a page first asks for WebGL, and that holds everything up, so wait until the first paint is really on screen
let asked = false; const ask3d = () => { if (asked) return; asked = true; setTimeout(() => { comb.start(); if (!comb.ok) noComb(); }); };
if (performance.getEntriesByName('first-contentful-paint').length) ask3d(); else { try { new PerformanceObserver(ask3d).observe({ type: 'paint', buffered: true }); } catch { /* not told about paints here */ } setTimeout(ask3d, 700); }
for (const a of APPS) small(link.art(`apps/${a.slug}.webp`)).then(im => waiting.push([a.slug, im])).catch(() => {});
const ask = new URLSearchParams(location.search).get('change'); if (ask) { const a = by.get(ask), t = a ? a.prompt[0].toUpperCase() + a.prompt.slice(1) : ask.slice(0, 500); history.replaceState(null, '', location.pathname); change(t); } else pick(APPS[0].slug, 5200, true);
walkB.hidden = STILL; paint(); requestAnimationFrame(frame); document.body.classList.add('ready');
window.__swarm = { comb, open, lives, layout, get awake() { return woke && clock - woke; }, get sealed() { return [...seals.values()].filter(Boolean).length; } }; // for the tests
// what was typed and pressed before this script got here (early.js)
{ const early = window.__early?.finish(), w = early?.want;
  if (say.value && !ask) say.dispatchEvent(new Event('input')); paint(); for (const b of early?.clicks || []) if (!b.hidden) b.click();
  if (w?.play) play(); else if (w?.slug) openApp(w.slug, w.keys);
  else if (w?.at) { const q = [...at].map(([k, t]) => { const [c, r] = k.split(','); return { t, d: Math.hypot(homeX(+c, +r) - w.at.x, homeY(+r) - w.at.y) }; }).sort((a, b) => a.d - b.d)[0]; if (q && q.d < R) q.t === '+' ? $('#yours').click() : openApp(q.t); }
  else if (early?.jump) $(early.jump)?.scrollIntoView(); } // the page below has just been filled in, so go there again
