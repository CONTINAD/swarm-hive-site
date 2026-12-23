// Signing in, the queue, votes, rounds, fees and the contract. Same server calls and rules as before.
import { drop, rise, stop, tick } from './sound.js';

export function startBoard({ $, $$, esc, toast, copy, COIN, STATIC, say, text, setNote, paint, poke, relayout, change, by, honey, openApp }) {
  const W = window.Wallet, minVotes = +COIN.minVotes || 3, STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const many = (n, a, b) => n === 1 ? a : b, ago = d => { const s = Math.max(1, (Date.now() - new Date(d)) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };
  let me = { wallet: null }, buildsOn = false, nextAt = null, tab = 'queue', sort = 'top', busy = false, lastOk = 0, offline = false, liveId = null;

  // ---------- signing in ----------
  const sign = $('#signIn'), NO_WALLET = 'No wallet in this browser. On a phone, open this page in the Phantom or Solflare app. On a computer, add Phantom, Solflare or Backpack.';
  const paintSign = () => { sign.textContent = me.wallet ? W.short(me.wallet) : 'Sign in'; sign.title = me.wallet ? 'Sign out' : ''; };
  async function signIn(inline) { const none = !W.providers().length; try { sign.textContent = 'Check your wallet'; await W.signIn(); if (me.wallet || !none) toast('Signed in'); } catch (e) { const t = none ? NO_WALLET : (e.message || 'Unable to sign in. Try again.'); if (inline) inline(t); else toast(t); } finally { paintSign(); } }
  if (STATIC || !W) sign.hidden = true; else sign.onclick = async () => { if (me.wallet) { await W.signOut(); toast('Signed out'); } else signIn(); };
  function sayWallet(t) { setNote(t, true); const a = document.createElement('a'); a.className = 'lnk'; a.href = 'https://phantom.app/ul/browse/' + encodeURIComponent(location.href) + '?ref=' + encodeURIComponent(location.origin); a.textContent = 'Open in Phantom'; a.rel = 'noopener'; $('#note').append(' ', a); }

  // ---------- queueing your sentence ----------
  const q = $('#queue'), qT = $('#queueT'); let own = false, holdT = 0, keyed = false, heldAt = 0, sending = false;
  function paintAsk(t, ok) { own = ok; q.hidden = STATIC || !W || !ok; if (!sending) qT.textContent = me.wallet ? 'Hold to queue it' : 'Sign in to queue it'; q.classList.toggle('ink', !!COIN.buildsOn); q.classList.toggle('line', !COIN.buildsOn); $('#play').classList.toggle('ink', !COIN.buildsOn || !ok); $('#play').classList.toggle('line', !!COIN.buildsOn && ok); const y = $('#yoursT'); if (!liveId) y.textContent = 'Yours goes here'; const d = $('#draftT'); if (d) { d.textContent = ok ? text() : 'Yours could be in this line.'; d.closest('.row').querySelector('[data-write]').textContent = ok ? 'Edit it' : 'Write one'; } }
  const letGo = () => { clearTimeout(holdT); stop(); q.classList.remove('holding'); };
  q.addEventListener('pointerdown', e => { if (!me.wallet || e.button) return; q.classList.add('holding'); rise(650); holdT = setTimeout(() => { letGo(); heldAt = Date.now(); submit(); }, STILL ? 0 : 650); }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) q.addEventListener(t, letGo);
  q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') keyed = true; }); q.addEventListener('keyup', () => setTimeout(() => { keyed = false; }, 0));
  q.addEventListener('click', () => { if (me.wallet && !keyed) { if (Date.now() - heldAt > 1500) setNote('Press and hold the button to queue it.'); return; } submit(); });
  async function submit() {
    const t = text(); if (t.length < 12) { setNote('Say a bit more. 12 characters or more.', true); return; }
    if (!me.wallet) { let failed = false; await signIn(m => { failed = true; sayWallet(m); }); paint(); if (me.wallet) setNote('Signed in. Hold the button to queue it.'); else if (!failed) setNote(''); return; }
    q.disabled = sending = true; qT.textContent = 'Queuing'; try { await W.api('/api/prompts', { text: t }); drop(); say.value = ''; say.dispatchEvent(new Event('input')); setNote(`Queued. It needs ${minVotes} ${many(minVotes, 'vote', 'votes')} to be built.`); toast('Queued'); loadQueue(); } catch (e) { setNote(e.message, true); } finally { q.disabled = sending = false; const n = $('#note').textContent, err = $('#note').classList.contains('err'); paint(); setNote(n, err); }
  }

  // ---------- the queue ----------
  const list = $('#qList'), rows = new Map();
  const count = v => { const need = Math.max(0, Math.ceil(minVotes - v)); return need ? `, needs ${need} more` : ', ready to build'; };
  function nextLine(v) {
    const need = Math.max(0, Math.ceil(minVotes - v)), more = `${need} more ${many(need, 'vote', 'votes')}`;
    if (buildsOn && nextAt) { const s = Math.max(0, Math.round((nextAt - Date.now()) / 1000)), t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; return need ? `Needs ${more} in ${t}.` : `Builds in ${t} if it keeps the lead.`; }
    if (COIN.ca) return need ? `Needs ${more}. Builds are paused for now.` : 'Goes first when builds resume, if it keeps the lead.'; return need ? `Needs ${more}. Round 1 opens at launch.` : 'Goes first at launch, if it keeps the lead.';
  }
  function paintNext() { const r = list.querySelector('.row.next'); if (r) $('.when', r).textContent = nextLine(+r.dataset.v || 0); }
  function state(li, p) { const v = +p.votes || 0; li.dataset.v = v; li.dataset.at = p.created_at; $('.n', li).textContent = Math.round(v); $('.u', li).textContent = many(v, 'vote', 'votes'); $('.ago', li).textContent = ago(p.created_at); $('.cnt', li).textContent = count(v); $('.trough', li).dataset.pool = Math.min(1, v / minVotes); $('.score', li).dataset.honey = .5 + .47 * Math.min(1, v / minVotes); const b = $('.cast', li); b.disabled = !!p.voted; b.textContent = p.voted ? 'Voted' : 'Vote'; b.classList.toggle('done', !!p.voted); }
  function make(p) { const li = document.createElement('li'); li.className = 'row'; li.dataset.id = p.id; li.innerHTML = `<p class="score hexa" data-hex><b class="n"></b><span class="u"></span></p><div class="what"><p class="when" aria-live="off"></p><p class="q">${esc(p.text)}</p><div class="trough on" data-pool="0"></div><p class="meta">${esc(p.wallet)}, <span class="ago"></span><span class="cnt"></span></p></div><button class="btn ink cast" data-id="${p.id}" type="button">Vote</button>`; return li; }
  function setMode(m, html) { if (list.dataset.mode === m) return false; list.dataset.mode = m; rows.clear(); list.innerHTML = html; relayout(); poke(); return true; }
  function draw(ps) {
    if (list.dataset.mode !== 'rows') { list.dataset.mode = 'rows'; list.innerHTML = ''; rows.clear(); } const keep = new Set(ps.map(p => String(p.id))); for (const [id, li] of rows) if (!keep.has(id)) { li.remove(); rows.delete(id); }
    ps.slice(0, 40).forEach((p, i) => { const id = String(p.id); let li = rows.get(id); if (!li) { li = make(p); rows.set(id, li); } state(li, p); li.classList.toggle('next', sort === 'top' && !i); if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null); }); paintNext(); poke(); const top = ps[0]; examples = false; if (sort === 'top' && top) honey.first({ text: top.text, votes: `${Math.round(top.votes)} ${many(+top.votes, 'vote', 'votes')}`, honey: .5 + .47 * Math.min(1, top.votes / minVotes) });
  }
  const write = () => `<li class="row mine"><p class="hexa" data-hex aria-hidden="true"><b>You</b></p><div class="what"><p class="q" id="draftT">${own ? esc(text()) : 'Yours could be in this line.'}</p></div><button class="btn ink" type="button" data-write>${own ? 'Edit it' : 'Write one'}</button></li>`;

  // ---------- before launch: six example sentences you can really pour votes into. Nothing here is sent or kept ----------
  const TOY = ['spare-planet', 'lamp-duty', 'fruit-salad', 'marble-choir', 'short-stack', 'sleeper-car'], poured = new Map(); let leader = TOY[0];
  const cap1 = t => t[0].toUpperCase() + t.slice(1) + '.', order = () => [...TOY].sort((a, b) => (poured.get(b) || 0) - (poured.get(a) || 0) || TOY.indexOf(a) - TOY.indexOf(b));
  const toy = () => order().map(s => `<li class="row toy" data-slug="${s}"><button class="hexa" type="button" data-hex data-app="${s}" aria-label="Play ${by.get(s).title}"></button><div class="what"><p class="q">${esc(cap1(by.get(s).prompt))}</p><div class="trough" data-pool="0" data-rate="2.6"></div><p class="meta"></p></div><button class="btn line pour" type="button">Vote</button></li>`).join('') + write();
  let examples = false; // true while the big cell and the line hold our own samples, so the words above always say so
  function lead() { examples = true; leader = order()[0]; honey.first({ slug: leader, text: by.get(leader).title }); }
  function paintToy(li) { const v = poured.get(li.dataset.slug) || 0, need = minVotes - v, b = $('.pour', li); $('.trough', li).classList.toggle('on', v > 0); $('.meta', li).textContent = !v ? '' : need > 0 ? `${v} ${many(v, 'vote', 'votes')}, needs ${need} more` : 'Enough votes to be built'; b.textContent = need > 0 ? 'Vote' : 'Full'; b.disabled = need <= 0; b.setAttribute('aria-label', `Vote for: ${by.get(li.dataset.slug).prompt}`); $('#qAgain').hidden = !poured.size; }
  function shuffle() { // rows slide to their new place, and their cells and honey go with them
    if (list.dataset.mode !== 'empty') return; const was = new Map($$('.row', list).map(li => [li, li.getBoundingClientRect().top])), o = order(), mine = $('.mine', list); o.forEach(s => list.insertBefore($(`[data-slug="${s}"]`, list), mine)); if (STILL) { lead(); return poke(); }
    let end = 0; for (const [li, y] of was) { const d = y - li.getBoundingClientRect().top; if (Math.abs(d) < 1) continue; end = 560; li.style.zIndex = d > 0 ? 1 : ''; li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }); } const t0 = performance.now(), keep = () => { poke(); if (performance.now() - t0 < end + 200) requestAnimationFrame(keep); }; keep(); lead();
  }
  function castToy(li) {
    const s = li.dataset.slug, v = Math.min(minVotes, (poured.get(s) || 0) + 1); poured.set(s, v); paintToy(li); relayout(); const tr = $('.trough', li), ms = honey.pour(tr, 800, { fx: Math.max(.05, (v - .5) / minVotes), w: 8 });
    setTimeout(() => { tr.dataset.pool = v / minVotes; drop(); poke(); }, ms); clearTimeout(castToy.t); castToy.t = setTimeout(shuffle, STILL ? 0 : 1050); $('#qSay').textContent = v >= minVotes ? `${by.get(s).title} has enough votes to be built.` : `${by.get(s).title}, ${v} of ${minVotes} votes.`;
  }
  $('#qAgain').onclick = () => { poured.clear(); $$('.toy', list).forEach(li => { $('.trough', li).dataset.pool = 0; paintToy(li); }); shuffle(); relayout(); tick(); };
  const empty = () => COIN.ca ? write() : toy();
  const showEmpty = () => { if (setMode('empty', empty()) && !COIN.ca) { $$('.toy', list).forEach(li => { paintToy(li); $('.trough', li).dataset.pool = (poured.get(li.dataset.slug) || 0) / minVotes; }); lead(); relayout(); } else if (COIN.ca) { examples = false; honey.first({ text: 'Nobody yet.', votes: 'Open' }); } paintClock(); };
  async function loadQueue() {
    if (STATIC) { if (tab === 'queue') return showEmpty(); $('#qAgain').hidden = true; setMode('none', '<li class="row bare"><p class="q">Nothing shipped yet. The first app lands here after round 1.</p></li>'); return; }
    if (busy) return; busy = true; try {
      if (tab === 'queue') { const r = await fetch(`/api/prompts?status=queued&sort=${sort}`, { credentials: 'same-origin' }), j = await r.json(); if (!r.ok) throw new Error(j.error); $('#nQueue').textContent = j.counts?.queued || j.prompts.length || ''; $('#nShipped').textContent = j.counts?.shipped || ''; $('#sortWrap').hidden = !j.prompts.length; ok(); if (!j.prompts.length) showEmpty(); else { $('#qAgain').hidden = true; draw(j.prompts); } }
      else { const r = await fetch('/api/builds'), j = await r.json(); if (!r.ok) throw new Error(j.error); ok(); $('#nShipped').textContent = j.shipped.length || ''; setMode('shipped:' + j.shipped.map(b => b.id).join(','), j.shipped.length ? j.shipped.slice(0, 40).map(b => `<li class="row done"><div class="what"><p class="q">${esc(b.title || 'Untitled')}</p><p class="meta">“${esc((b.prompt || '').slice(0, 110))}”, ${ago(b.finished_at)}</p></div><a class="btn ink" href="/app/${b.id}">Open</a></li>`).join('') : '<li class="row bare"><p class="q">Nothing shipped yet. The first app lands here after the first round.</p></li>'); }
    } catch { off(); setMode('error', '<li class="row bare"><p class="q">The queue is offline right now. It comes back on its own, and the samples still play.</p></li>'); } finally { busy = false; }
  }
  list.addEventListener('click', async e => {
    const hex = e.target.closest('.toy .hexa'), p = e.target.closest('.pour'); if (hex) return openApp(hex.dataset.app, e.detail === 0, hex); if (p) return castToy(p.closest('.row'));
    if (e.target.closest('[data-write]')) { if (own) { scrollTo({ top: 0, behavior: STILL ? 'auto' : 'smooth' }); say.focus({ preventScroll: true }); } else change(''); return; } const b = e.target.closest('.cast'); if (!b || b.disabled) return; if (!me.wallet) { await signIn(); if (!me.wallet) return; } b.disabled = true;
    try { const r = await W.api(`/api/prompts/${b.dataset.id}/vote`, {}), li = b.closest('.row'); if (li && r && r.votes != null) { state(li, { votes: r.votes, voted: true, created_at: li.dataset.at }); paintNext(); poke(); } drop(); toast('Vote counted'); loadQueue(); } catch (err) { toast(err.message); b.disabled = false; }
  });
  const setTab = t => { tab = t; $('#tQueue').setAttribute('aria-selected', String(t === 'queue')); $('#tShipped').setAttribute('aria-selected', String(t === 'shipped')); $('#sortWrap').hidden = true; tick(); loadQueue(); }; $('#tQueue').onclick = () => setTab('queue'); $('#tShipped').onclick = () => setTab('shipped');
  $$('#sortWrap button').forEach(b => { b.onclick = () => { sort = b.dataset.sort; $$('#sortWrap button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); loadQueue(); }; });
  const ok = () => { lastOk = Date.now(); offline = false; paintLive(); }, off = () => { offline = true; paintLive(); };
  function paintLive() { const e = $('#qLive'); if (!lastOk && !offline) return; e.hidden = false; const s = Math.max(0, Math.floor((Date.now() - lastOk) / 1000)), w = s < 60 ? s + ' s' : Math.floor(s / 60) + ' min', t = offline ? (lastOk ? `Offline, last update ${w} ago` : 'Offline, trying again') : s < 20 ? 'Live' : `Updated ${w} ago`; if (e.textContent !== t) e.textContent = t; e.classList.toggle('off', offline); }

  // ---------- rounds and live builds ----------
  function paintClock() {
    paintLive(); paintNext(); const v = $('#clockV'), sub = $('#voteSub'); let t = 'At launch', l = 'Next round', u = examples ? 'Six example sentences to try it on. Press Vote and the line moves. Real votes count from launch.' : !COIN.ca ? 'The sentence with the most votes gets built. Rounds start when $SWARM does.' : 'The sentence with the most votes gets built. Builds are off for now, votes still count.';
    if (buildsOn && nextAt) { const s = Math.max(0, Math.round((nextAt - Date.now()) / 1000)); t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; l = 'Next round in'; u = 'The sentence with the most votes when the round ends gets built.'; } else if (COIN.ca) t = 'Paused';
    if (examples && !STATIC) u = 'Nobody is in line yet. Try it on six examples; those votes are not counted.';
    if (v.textContent !== t) v.textContent = t; if ($('#clockL').textContent !== l) $('#clockL').textContent = l; if (sub.textContent !== u) sub.textContent = u;
  }
  async function tickBuilds() {
    let b; try { const r = await fetch('/api/builds'); if (!r.ok) throw 0; b = await r.json(); } catch { off(); paintClock(); return; } buildsOn = !!b.buildsOn; nextAt = b.nextRoundAt ? new Date(b.nextRoundAt) : null; ok();
    const y = $('#yoursT'); if (b.current?.log) { const last = b.current.log.at(-1); liveId = b.current.id; y.textContent = `${last ? last.step : 'Planner'} is on it now`; y.title = b.current.prompt || ''; if (last && y.dataset.k !== last.t) { y.dataset.k = last.t; if (!text()) setNote(`Building “${(b.current.prompt || '').slice(0, 80)}”. ${last.step}: ${last.text}`, false, 9e8); } }
    else if (liveId) { const d = b.shipped.find(s => s.id === liveId); liveId = null; y.textContent = 'Yours goes here'; fees(); if (d && !text()) { setNote('.', false, 9e4); $('#note').innerHTML = `Shipped: <a class="lnk" href="/app/${d.id}">${esc(d.title || 'the new app')}</a>`; } else { setNote(''); paint(); } if (d) toast('A new app just shipped'); loadQueue(); }
    paintClock();
  }

  // ---------- fees ----------
  async function fees() {
    try { const r = await fetch('/api/treasury'), t = await r.json(); if (!r.ok) throw 0; const usd = n => '$' + (+n || 0).toFixed(2), any = !!t.feeWallet || +t.totalUsd > 0 || (t.builds || []).length > 0; $('#books').hidden = !any; $('#feesN').hidden = any; if (!any) return relayout(); // before there is a wallet there is nothing to count, so no zeros
      $('.wal').hidden = !t.feeWallet; if (t.feeWallet) { $('#rWallet').textContent = t.feeWallet; $('.wal').hidden = false; const c = $('#rCopy'); c.onclick = async () => { c.textContent = await copy(t.feeWallet) ? 'Copied' : 'Copy failed'; tick(); setTimeout(() => { c.textContent = 'Copy'; }, 1400); }; $('#rSol').href = 'https://solscan.io/account/' + t.feeWallet; }
      $('#rBal').parentElement.hidden = t.feeWalletSol == null; if (t.feeWalletSol != null) $('#rBal').textContent = (+t.feeWalletSol).toFixed(3) + ' SOL'; $('#rSpent').textContent = usd(t.totalUsd); $('#rShipped').textContent = t.buildsShipped || 0;
      const l = [...(t.builds || []).map(b => ({ l: `${b.title || 'Build ' + b.id}${b.status === 'failed' ? ', did not ship' : ''}`, v: usd(b.cost_usd), d: b.finished_at })), ...(t.entries || []).map(e => ({ l: e.note || e.kind, v: usd(e.amount_usd), d: e.created_at, tx: e.tx }))].sort((a, b) => new Date(b.d) - new Date(a.d)).slice(0, 6);
      $('#rLedger').hidden = !l.length; $('#rLedger').innerHTML = l.map(x => `<li><span>${esc(x.l)}${x.tx ? ` <a href="https://solscan.io/tx/${esc(x.tx)}" target="_blank" rel="noopener">See it on Solscan</a>` : ''}</span><b>${x.v}</b></li>`).join(''); relayout();
    } catch { /* the line about launch stays */ }
  }

  // ---------- contract and links ----------
  function paintCa() {
    if (COIN.ca) { $('#caState').textContent = 'Live on pump.fun'; $('#caV').textContent = COIN.ca; $('#navCa').textContent = '$SWARM is live'; const c = $('#caCopy'), a = $('#caSol'); c.disabled = false; c.onclick = async () => { c.textContent = await copy(COIN.ca) ? 'Copied' : 'Copy failed'; tick(); setTimeout(() => { c.textContent = 'Copy address'; }, 1400); }; a.href = 'https://solscan.io/token/' + COIN.ca; a.target = '_blank'; a.rel = 'noopener'; a.removeAttribute('aria-disabled'); }
    const L = [['X', COIN.x], ['Telegram', COIN.telegram], ['Discord', COIN.discord], ['pump.fun', COIN.ca && COIN.buyUrl], ['Solscan', COIN.ca && 'https://solscan.io/token/' + COIN.ca], ['Chart', COIN.ca && COIN.chartUrl]].filter(x => /^https?:/.test(x[1] || ''));
    $('#footLinks').innerHTML = L.length ? L.map(([l, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${l}</a>`).join('') : '<span>Links open at launch.</span>';
    if (/^https?:/.test(COIN.x || '')) $('#caNote').innerHTML = `Only trust the address shown here or on <a class="lnk" href="${esc(COIN.x)}" target="_blank" rel="noopener">our X</a>. Signing in signs a message, never a transaction.`;
  }
  paintCa(); paintClock(); loadQueue();
  if (!STATIC) {
    tickBuilds(); fees(); setInterval(() => { if (!document.hidden) tickBuilds(); }, 5000); setInterval(paintClock, 1000); setInterval(() => { if (!document.hidden) loadQueue(); }, 15000);
    // the server keeps the address back until the curve exists on chain; open pages show it the moment it is public
    if (!COIN.ca) { const t = setInterval(async () => { if (document.hidden) return; try { const j = await (await fetch('/api/launch', { cache: 'no-store' })).json(); if (j?.ca) { clearInterval(t); Object.assign(COIN, { ca: j.ca, buyUrl: j.buyUrl, chartUrl: j.chartUrl, x: j.x || COIN.x }); paintCa(); paintClock(); list.dataset.mode = ''; loadQueue(); toast('$SWARM is live. The address is on the page.'); } } catch { /* next tick */ } }, 15000); }
    W?.on(s => { me = s; paintSign(); paint(); if (s.ready) loadQueue(); });
  }
  return { paintAsk, get leader() { return leader; }, get wallet() { return me.wallet; } };
}
