// The only script the first paint waits for. main.js can be seconds behind it on a slow phone, so until then this remembers what was
// pressed or typed, shows that it was taken, and main.js carries it out as its first act (see `early` at the end of main.js).
// Nothing pressed here may start a page load: Chrome drops every script still on its way the moment one is asked for.
(() => {
  const $ = s => document.querySelector(s), early = window.__early = { want: null, clicks: [], jump: null, said: false, over: false, finish };
  let mark = null, was = '', lost = false;
  const say = t => { const n = $('#note'); if (n) n.textContent = t; };
  function calm() { mark?.remove(); mark = null; $('#play').classList.remove('taken'); if (was) { $('#playT').textContent = was; was = ''; } }
  // only one app can open, so the last press wins
  function want(w) {
    calm(); early.want = w; if (lost) return away();
    if (w.play) { was = $('#playT').textContent; $('#play').classList.add('taken'); $('#playT').textContent = was.replace(/^Play\b/, 'Opening'); }
    else if (w.at) { mark = document.createElement('i'); mark.className = 'press-mark'; mark.style.left = w.at.x + 'px'; mark.style.top = w.at.y + 'px'; $('#world').append(mark); say('Opening that one.'); }
    else say(`Opening ${w.name}.`);
  }
  function click(e) {
    if (early.over || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !(e.target instanceof Element)) return;
    if (e.target.closest('.ask-in')) { $('#say').focus(); return; } // the sentence lies over the box, so the press lands on that
    const el = e.target.closest('button,a,summary,textarea,label'), cell = el?.closest('.cell[data-slug]');
    if (cell) { e.preventDefault(); want({ slug: cell.dataset.slug, name: cell.querySelector('.cell-t').textContent, keys: e.detail === 0 }); }
    else if (el?.id === 'play') { e.preventDefault(); want({ play: 1, keys: e.detail === 0 }); }
    else if (el?.localName === 'button') { e.preventDefault(); early.clicks.push(el); el.classList.toggle('taken'); }
    else if (el?.localName === 'a' && el.getAttribute('href')?.startsWith('#')) early.jump = el.getAttribute('href'); // the browser goes there by itself
    else if (!el && e.target.id === 'world') { const w = e.target.getBoundingClientRect(), s = $('.still-at')?.getBoundingClientRect(); if (s && e.clientY > s.top && e.clientY < s.bottom) want({ at: { x: e.clientX - w.left, y: e.clientY - w.top } }); }
  }
  function key(e) { if (!early.over && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'say') { e.preventDefault(); want({ play: 1 }); } }
  function input(e) { if (early.over || e.target.id !== 'say') return; $('#ask').classList.toggle('typed', !!e.target.value); if (!was) $('#playT').textContent = e.target.value ? 'Play' : 'Play Half Right'; }
  const moved = () => { early.jump = null; }; // someone who has scrolled on is not pulled back
  // the first sentence normally types itself. If that is not going to happen soon, the box shows it whole
  setTimeout(() => { const g = !early.over && $('#ghost .rest'); if (g) { g.classList.remove('rest'); early.said = true; } }, 900);
  const on = [['wheel', moved], ['touchmove', moved], ['click', click], ['keydown', key], ['input', input]]; for (const [n, f] of on) addEventListener(n, f, { capture: true, passive: n === 'wheel' || n === 'touchmove' });
  function finish() { calm(); for (const b of early.clicks) b.classList.remove('taken'); early.over = true; for (const [n, f] of on) removeEventListener(n, f, true); return early; }

  // main.js never arrived, or broke: ask once more, then let every press go to the app's own page, which needs none of this
  const src = new URL('main.js?v=1&again=1', document.currentScript.src).href; let asked = false;
  function away() {
    const w = early.want, typed = $('#say').value.trim(); if (w && !typed && !w.at) { location.href = $(`.cell[data-slug=${w.slug || 'half-right'}]`).href; return; }
    calm(); early.want = null; say('Part of this page did not load. Reload it to try again.');
  }
  const giveUp = () => { if (early.over || lost) return; lost = true; away(); };
  const again = () => { if (asked || early.over) return; asked = true; import(src).catch(giveUp); setTimeout(giveUp, 15000); };
  addEventListener('error', e => { if (e.target instanceof HTMLScriptElement && /\/main\.js/.test(e.target.src)) again(); }, true);
  addEventListener('load', () => setTimeout(() => { if (!early.over && !asked) giveUp(); }, 2000)); // load waits for main.js, so by now it has run or never will
})();
