// Small sounds, only after something you did. Made with Web Audio, no files.
let ctx = null, on = true; try { on = localStorage.getItem('swarm:sound') !== '0'; } catch { /* private mode */ }
/** @param {boolean} [v] turns sound on or off; returns the setting */
export function sound(v) { if (v !== undefined) { on = v; try { localStorage.setItem('swarm:sound', v ? '1' : '0'); } catch { /* private mode */ } } return on; }
function go(hz, to, ms, gain, type = 'sine', wait = 0) {
  if (!on || !navigator.userActivation?.hasBeenActive) return; try { ctx ??= new AudioContext(); } catch { return; } if (ctx.state !== 'running') void ctx.resume();
  const v = .95 + Math.random() * .1; hz *= v; to *= v; // never the same tick twice
  const t = ctx.currentTime + .004 + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + ms / 1000 + .02);
}
export const tick = () => go(620, 940, 70, .016);
export const pop = () => { go(150, 62, 260, .08); go(520, 980, 120, .02, 'sine', .03); };
export const sink = () => go(240, 90, 190, .045);
export const drop = () => { go(420, 160, 170, .05); go(120, 48, 380, .08, 'sine', .05); };
let hum = null;
export function rise(ms) { stop(); if (!on) return; try { ctx ??= new AudioContext(); } catch { return; } void ctx.resume(); const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.linearRampToValueAtTime(330, t + ms / 1000); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.03, t + .1); o.connect(g).connect(ctx.destination); o.start(t); hum = { o, g }; }
export function stop() { if (!hum) return; const t = ctx.currentTime; hum.g.gain.setTargetAtTime(.0001, t, .03); hum.o.stop(t + .15); hum = null; }
