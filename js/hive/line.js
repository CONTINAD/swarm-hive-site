// The five agents, told with one real app: Bee Line's own spec, code, test run and pictures, inside the phone in the dark.
import { BEE } from './bee.js';
import { RUN } from './run.js';

const TIME = [6500, 6500, 12000, 7500, 11000];
const plain = st => st.tap ? `Tap ${({ '#playBtn': 'Play', '#pauseBtn': 'Pause', '#resumeBtn': 'Resume' })[st.tap] || st.tap}` : st.swipe ? 'Drag the bee' : st.expect ? `Look for “${st.expect}”` : st.wait >= 5000 ? 'Stand still' : null;
export function startLine({ $, $$, esc, live, link, STILL, frameFor, poke, onScreen, openApp }) {
  const steps = []; BEE.steps.forEach((st, i) => { const t = plain(st); if (!t) return; const l = steps.at(-1); if (l && l.t === t) { l.to = i; l.n++; } else steps.push({ t, from: i, to: i, n: 1 }); });
  const AGENTS = [
    { n: 'Planner', t: 'Turns the sentence into a spec.', l: [`${BEE.accept.length} checks the app has to pass`, 'The hook, the controls and the look, decided first'] },
    { n: 'Builder', t: 'Writes the whole app as one file.', l: [`${BEE.kb} KB, nothing loaded from outside`, `This is line ${BEE.codeAt} onwards`] },
    { n: 'Tester', t: 'Plays it on a 390 px phone, then a desktop.', l: steps.map(s => s.n > 1 ? `${s.t}, ${s.n} times` : s.t), steps: 1 },
    { n: 'Critic', t: 'Scores it like a stranger would.', l: ['Does it work', 'Is it worth coming back to', 'Does it look finished', 'Does it fit a thumb', `Live builds need ${(window.COIN || {}).shipScore || 8} of 10. The samples kept no score.`] },
    { n: 'Shipper', t: 'Puts it live at its own link.', l: ['The phone is running it now. Drag the bee.'], open: 1 },
  ];
  const el = document.createElement('div'); el.className = 'ph'; live.append(el);
  const shots = [0, 3, 4, 5].map(n => link.art(`v2/shots/bee-line-${n}.webp`)), frames = RUN.map((_, i) => link.art(`run/${String(i).padStart(2, '0')}.webp`));
  el.innerHTML = `<div class="pg pg-spec"><p class="pg-say">“${esc(BEE.prompt)}”</p><h3>${esc(BEE.title)}</h3><p class="pg-hook">${esc(BEE.hook)}</p><ol>${BEE.accept.map(a => `<li>${esc(a.split(/(?<=\.)\s/)[0])}</li>`).join('')}</ol></div>
    <div class="pg pg-code"><pre>${BEE.code.map((l, i) => `<code><i>${BEE.codeAt + i}</i>${esc(l) || ' '}</code>`).join('')}</pre></div>
    <div class="pg pg-test"><img alt=""><b class="finger"></b></div>
    <div class="pg pg-look">${shots.map(s => `<img src="${s}" alt="" loading="lazy">`).join('')}</div>
    <div class="pg pg-ship"></div>`;
  const pages = $$('.pg', el), img = $('.pg-test img', el), finger = $('.finger', el), pre = $('pre', el), tabs = $('#agents'), pause = $('#linePause'); let now = 0, t0 = 0, paused = STILL, held = 0, loaded = false, last = -1, was = false;
  tabs.innerHTML = AGENTS.map((a, i) => `<button role="tab" id="ag${i}" type="button" aria-controls="tell" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${a.n}</button>`).join('');
  const btn = $$('button', tabs), list = $('#tellL');
  function show(i, by) {
    now = i; t0 = performance.now(); held = 0; last = -1; const a = AGENTS[i]; btn.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); $('#tell').setAttribute('aria-labelledby', 'ag' + i);
    $('#tellT').textContent = a.t; list.className = 'tell-l' + (a.steps ? ' steps' : ''); list.innerHTML = a.l.map(x => `<li>${esc(x)}</li>`).join('') + (a.open ? '<li><button class="btn cream" type="button" id="lineOpen">Open it bigger</button></li>' : ''); const o = $('#lineOpen'); if (o) o.onclick = e => openApp('bee-line', e.detail === 0, $('#hole'));
    pages.forEach((p, k) => p.classList.toggle('on', k === i)); const ship = pages[4], f = ship.firstElementChild; if (i === 4 && !f && was) ship.append(frameFor(link.app('bee-line'), 'Bee Line, running', '', 'allow-scripts allow-pointer-lock')); if (i !== 4 && f) f.remove();
    if (i === 2 && !loaded) { loaded = true; frames.forEach(s => { new Image().src = s; }); } if (i === 2) img.src = frames[0]; if (paused && i === 1) pre.style.transform = ''; if (by) btn[i].focus({ preventScroll: true });
    if (i === 2 && paused) { img.src = frames[8]; finger.classList.remove('on'); $$('li', list).forEach(li => li.classList.add('done')); } poke(); // standing still shows the finished run
  }
  btn.forEach((b, i) => { b.onclick = () => { show(i); }; }); tabs.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); show((now + d + 5) % 5, 1); });
  const setPause = p => { const n = performance.now(); if (p && !paused) held = n - t0; if (!p && paused) t0 = n - held; paused = p; pause.textContent = p ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', String(p)); }; pause.onclick = () => setPause(!paused); pause.hidden = STILL;
  // touching the running app stops it from moving on
  addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.closest?.('.pg-ship')) setPause(true); }, 0));
  show(0);
  return { el, tick(n, dt) {
    const on = onScreen(); if (on !== was) { was = on; if (on && !paused) t0 = n - held; else if (!on && !paused) held = n - t0; if (now === 4) { const f = pages[4].firstElementChild; if (!on && f) f.remove(); else if (on && !f) pages[4].append(frameFor(link.app('bee-line'), 'Bee Line, running', '', 'allow-scripts allow-pointer-lock')); } }
    if (!on || (paused && !STILL)) return; if (STILL) return;
    const t = n - t0, k = t / TIME[now];
    if (now === 1) pre.style.transform = `translate3d(0,${-Math.min(1, k) * Math.max(0, pre.offsetHeight - 780)}px,0)`;
    if (now === 2) { const i = Math.min(RUN.length - 1, Math.floor(k * 1.04 * RUN.length)); if (i !== last) { last = i; img.src = frames[i]; const [s, x, y] = RUN[i]; finger.classList.toggle('on', x != null); if (x != null) finger.style.transform = `translate(${x}px,${y}px)`; const j = steps.findIndex(q => s <= q.to); $$('li', list).forEach((li, m) => { li.classList.toggle('done', j > m || i === RUN.length - 1); li.classList.toggle('now', m === j && i < RUN.length - 1); }); } }
    if (k >= 1) show((now + 1) % 5);
  } };
}
