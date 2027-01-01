// Play time, set by a grown-up on the home screen: how long a session lasts, the break after it, and quiet hours.
// Loaded in the <head> of every page. Shows what's left in the header, and closes the games when it runs out.
//
// The session clock runs only while he is playing: not with the iPad asleep or the app away, and not once
// nobody has touched it for a minute. Unused minutes keep for later. The break starts when a session is used
// up, and always lasts the full time.
{
const KEY = 'playroom-time', MIN = 60000, IDLE = 60000, WARN = 2 * MIN;
const root = new URL('.', document.currentScript.src);
const atHome = [root.pathname, root.pathname + 'index.html'].includes(location.pathname);
const BASE = { max: 0, gap: 60, quiet: false, from: '19:00', to: '07:00', used: 0, ended: 0 };

function read() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const num = (k, hi) => Number.isFinite(s[k]) && s[k] >= 0 && s[k] <= hi ? s[k] : BASE[k];
  const clock = k => /^([01]\d|2[0-3]):[0-5]\d$/.test(s[k]) ? s[k] : BASE[k];
  return { max: num('max', 600), gap: num('gap', 1440), quiet: s.quiet === true, from: clock('from'), to: clock('to'), used: num('used', 1e9), ended: num('ended', 1e14) };
}
function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }

// The next time the clock on the wall says hh:mm, strictly after t.
function next(hhmm, t) {
  const [h, m] = hhmm.split(':').map(Number), d = new Date(t);
  d.setHours(h, m, 0, 0);
  if (d <= t) d.setDate(d.getDate() + 1);
  return +d;
}
// Quiet now if the next change is the end of quiet hours rather than the start.
const quietAt = (s, t) => s.quiet && s.from !== s.to && next(s.to, t) < next(s.from, t);

// What the rules say right now. shut: '' | 'break' | 'quiet'. left: playing time in ms, or null for no limit.
function status(s = read(), now = Date.now()) {
  const breakEnds = s.max && s.ended ? s.ended + s.gap * MIN : 0, quiet = quietAt(s, now);
  const shut = quiet ? 'quiet' : breakEnds > now ? 'break' : '';
  let opens = Math.max(now, breakEnds);
  if (quietAt(s, opens)) opens = next(s.to, opens);
  const session = s.max ? (s.ended ? (breakEnds > now ? 0 : s.max * MIN) : Math.max(0, s.max * MIN - s.used)) : null;
  const untilQuiet = s.quiet && s.from !== s.to && !quiet ? next(s.from, now) - now : Infinity;
  // Without a session limit, only count down the last ten minutes before quiet hours.
  const left = shut ? 0 : session === null ? (untilQuiet <= 10 * MIN ? untilQuiet : null) : Math.min(session, untilQuiet);
  const since = shut === 'break' ? s.ended : quiet ? next(s.from, now) - 1440 * MIN : now;
  return { shut, since, opens, left, session, whole: s.max ? s.max * MIN : 10 * MIN, toQuiet: untilQuiet < (session ?? Infinity) };
}

// "12 min", then seconds in the last minute
const words = ms => ms > MIN ? `${Math.ceil(ms / MIN)} min` : `${Math.ceil(ms / 1000)} sec`;
// The time left as a picture, for someone who can't read a clock: a rocket flies along a track, and the
// coloured part still in front of it is what's left. It flies to the sleepy moon, or back to the games.
const ROCKET = '<svg class="ship" viewBox="0 0 64 44" aria-hidden="true"><path fill="#ff8419" d="M14 15L0 22l14 7z"/><path fill="#e5261f" stroke="#22223a" stroke-width="3" stroke-linejoin="round" d="M24 12L12 3h11l14 9zM24 32l-12 9h11l14-9z"/><path fill="#fff" stroke="#22223a" stroke-width="3" stroke-linejoin="round" d="M13 11h25q16 2 24 11-8 9-24 11H13z"/><path fill="#e5261f" stroke="#22223a" stroke-width="3" stroke-linejoin="round" d="M46 12.500q10 3 16 9.500-6 6.500-16 9.500z"/><circle cx="32" cy="22" r="6.500" fill="#bfe6ff" stroke="#22223a" stroke-width="3"/></svg>';
const GOAL = {
  moon: '<svg class="goal" viewBox="0 0 44 44" aria-hidden="true"><path fill="#ffe98a" stroke="#22223a" stroke-width="3" stroke-linejoin="round" d="M27 4A18.500 18.500 0 1 0 40 30 15.500 15.500 0 0 1 27 4Z"/><path fill="none" stroke="#22223a" stroke-width="2.500" stroke-linecap="round" d="M9 22q2.500 2.500 5 0M19 25q2.500 2.500 5 0M14 31q3 2 5 .5"/></svg>',
  play: '<svg class="goal" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#2fa84a" stroke="#fff" stroke-width="3"/><path fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round" d="M17 13l15 9-15 9z"/></svg>'
};
const track = goal => `<div class="track"><div class="ahead"></div>${ROCKET}</div>${GOAL[goal]}`;
const along = (el, left) => el.style.setProperty('--gone', (1 - Math.max(0, Math.min(1, left))).toFixed(4));

let touched = Date.now(), last = performance.now(), leaving = false, warned = false, ac = null;
const playing = () => document.visibilityState === 'visible' && Date.now() - touched < IDLE && !leaving && !document.querySelector('dialog[open]');

function tick() {
  const t = performance.now(), passed = Math.max(0, Math.min(2000, t - last)), now = Date.now();
  last = t;
  const s = read(), was = JSON.stringify(s);
  if (s.ended > now) s.ended = now; // the iPad's clock was set back
  if (s.ended && now >= s.ended + s.gap * MIN) { s.ended = 0; s.used = 0; }
  if (s.max && !s.ended && !quietAt(s, now)) {
    if (playing()) s.used += passed;
    if (s.used >= s.max * MIN) s.ended = now;
  }
  if (JSON.stringify(s) !== was) write(s);
  const st = status(s, now);
  show(st);
  // A grown-up recording their voice after bedtime isn't interrupted.
  if (st.shut && !atHome && !document.querySelector('dialog[open]')) goHome(st.shut);
  dispatchEvent(new CustomEvent('playtime', { detail: st }));
}

function show({ left, whole }) {
  const header = document.querySelector('header, #corner');
  if (!header) return;
  let el = document.getElementById('time');
  if (!el) {
    el = document.createElement('div'); el.id = 'time'; el.className = 'flight'; el.setAttribute('role', 'timer'); el.innerHTML = track('moon');
    const h1 = header.querySelector('h1');
    if (h1) h1.after(el); else header.prepend(el);
  }
  el.hidden = left === null || (atHome && !left);
  if (el.hidden) return;
  along(el, left / whole);
  el.setAttribute('aria-label', words(left) + ' left to play');
  el.classList.toggle('low', left <= WARN);
  // One soft chime as the last two minutes start, so the end isn't a surprise.
  if (left > WARN) warned = false;
  else if (!warned && left > 0) { warned = true; if (whole > WARN * 1.5) chime(); }
}

// Sound is set up only near the end of a session, so it never gets in the way of a game's own.
const loud = () => document.getElementById('snd')?.getAttribute('aria-pressed') !== 'false';
function wake() {
  touched = Date.now();
  const { left } = status();
  if (left === null || left > WARN + MIN || document.querySelector('dialog[open]')) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) {}
}
for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(e, wake, true);
addEventListener('pointermove', () => { touched = Date.now(); }, true);

function chime() {
  if (!ac || !loud()) return;
  [784, 659].forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .35;
    o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .9);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .9);
  });
}

const MOON = `<svg viewBox="0 0 200 200" aria-hidden="true"><path fill="#ffe98a" stroke="#22223a" stroke-width="5" stroke-linejoin="round" d="M122 14A86 86 0 1 0 184 136A72 72 0 0 1 122 14Z"/><path fill="none" stroke="#22223a" stroke-width="6" stroke-linecap="round" d="M46 96q9 9 18 0M84 104q9 9 18 0M62 130q9 8 18 1"/><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M130 74h20l-20 22h20M164 36h16l-16 18h16"/></svg>`;
const TITLE = { break: 'Time for a break!', quiet: 'Quiet time' };

// Covers the game, says why, then leaves by the home button so a painting is stored first.
async function goHome(why) {
  if (leaving) return;
  leaving = true;
  const c = document.createElement('div');
  c.id = 'over'; c.setAttribute('role', 'alert'); c.innerHTML = `${MOON}<p>${TITLE[why]}</p>`;
  document.body.append(c);
  if (ac && loud()) try {
    const b = await (await fetch(new URL(`voice/${why}.mp3`, root))).arrayBuffer(), buf = await new Promise((y, n) => ac.decodeAudioData(b, y, n));
    const s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start();
  } catch (e) {}
  setTimeout(() => { const h = document.querySelector('.home'); if (h) h.click(); else location.replace(root); }, 4200);
}

window.PlayTime = { read, write, status, words, track, along, tick, MOON, TITLE, MIN };
if (!atHome && status().shut) location.replace(root);
else {
  const go = () => { tick(); setInterval(tick, 1000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  const back = () => { last = performance.now(); if (document.visibilityState === 'visible') { touched = Date.now(); leaving = leaving && !atHome && !!document.getElementById('over'); tick(); } };
  document.addEventListener('visibilitychange', back);
  addEventListener('pageshow', e => { if (e.persisted) { document.getElementById('over')?.remove(); leaving = false; if (!atHome && status().shut) location.replace(root); else back(); } });
}
}
