// "Come back": while you are on another tab the hand talks to you in the tab title, and the icon turns into its 手. It calls you
// back first (page.away), gets bored after TUNE.away.TIERS_MS[1] (page.awayBored), messes with your page after [2]
// (page.awayTease) and is just dramatic after [3] (page.awayLong); every TUNE.away.CALL_EVERY-th line after the first tier it
// calls you again. Each line stays up TIMING.ms(line, TIMING.floor.title). Each list is taken in turn (no random draw, so no
// scenario's Math.random sequence moves). When you return it says "there you are" for TUNE.away.BACK_MS, then the page's own
// title and icon come back. Skipped in crazy mode (that scrolls its own title).
//
// Background timers: a hidden tab's timers are clamped (1 s; after 5 min Chrome wakes them once a minute), so the title is looked
// at on a wall-time beat (clock real.steady: an interval plus a worker bell, which is not clamped), and talk() only reads wall():
// a late or doubled beat changes nothing, it just catches up. One beat at a time: away() does nothing while already away, and
// back() stops it. On a phone the page is frozen soon after you switch tabs: the first line is set at once, on the hide itself.
// How long you were gone is wall time (the game clock stops while the tab is hidden): coming back emits 'page.returned' { ms },
// and after TUNE.awayThief.AWAY_MS or more the title is always "oh, there you are" (src/reactions.js may then find the hand
// chewing one of your cards: chain away-thief).
// Test hook __away { state(), skip(ms) }: skip moves "gone since" back by ms and talks (tiers without waiting minutes).
import { TUNE, TIMING } from '../core/tune.js';
import { real, wall } from '../core/clock.js';
import { bus } from '../core/bus.js';
import { list } from '../core/lines.js';
import { hook, flags } from '../core/debug.js';
import { isCrazy } from '../world/world.js';

const A = TUNE.away;
const TIERS = ['page.away', 'page.awayBored', 'page.awayTease', 'page.awayLong'];
const HAND_ICON = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='7' fill='#1d1a19'/><text x='16' y='24' font-size='21' text-anchor='middle' fill='#e2574c' font-family='serif'>手</text></svg>");
let n = 0, saved = null, backTimer = null, home = null, left = 0, beat = null, nextAt = 0, said = 0;
const turn = TIERS.map(() => 0);   // per list: the next line to say

const icon = () => document.querySelector('link[rel="icon"]');
const tier = () => { const ms = wall() - left; let t = 0; A.TIERS_MS.forEach((at, i) => { if (ms >= at) t = i; }); return t; };

function show(k) {
  const L = list(TIERS[k]), text = L[turn[k]++ % L.length];
  document.title = text; said++;
  nextAt = wall() + TIMING.ms(text, TIMING.floor.title);
}
function talk() {
  if (!saved || isCrazy() || wall() < nextAt) return;
  const t = tier();
  show(t && said % A.CALL_EVERY === 0 ? 0 : t);
}
function away() {
  if (isCrazy() || saved) return;
  let title = document.title;
  if (backTimer) { backTimer(); backTimer = null; title = home; }   // still saying "there you are": the page's own title is home
  const ic = icon();
  saved = { title, icon: ic ? ic.href : null }; left = wall(); said = 0; n++;
  show(0);
  if (ic) ic.href = HAND_ICON;
  beat = real.steady(A.BEAT_MS, talk, { bell: !flags().test });   // tests drive the fake clock; a worker runs on real time
}
function back() {
  if (!saved) return;
  if (beat) { beat(); beat = null; }
  const was = saved; saved = null; home = was.title;
  const ic = icon(); if (ic && was.icon) ic.href = was.icon;
  if (isCrazy()) return;
  const ms = wall() - left, L = list('page.back');
  document.title = ms >= TUNE.awayThief.AWAY_MS ? L[0] : L[(n - 1 + L.length) % L.length];   // away long enough: "oh, there you are"
  bus.emit('page.returned', { ms });
  backTimer = real.after(A.BACK_MS, () => { backTimer = null; if (!saved && !isCrazy()) document.title = was.title; });
}

/** as if you had left ms earlier: the next tier at once (the test hook, the stage) */
export function skip(ms) { left -= ms; nextAt -= ms; talk(); }

export function install(app) {
  document.addEventListener('visibilitychange', () => (document.hidden ? away() : back()));
  // back from the back/forward cache, or a phone thawing the page: make sure we are not still "away"
  window.addEventListener('pageshow', () => { if (!document.hidden) back(); });
  hook('__away', {
    state: () => ({ away: !!saved, beating: !!beat, tier: saved ? tier() : null, said, title: document.title, home: saved ? saved.title : home }),
    skip,
  });
}
