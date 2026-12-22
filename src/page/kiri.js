// 霧 kiri: the whole page floods with fog (legacy kSize, kMaskSize, kWipe, kFrame, floodPage, liftFlood, its pointermove /
// scroll / resize), and the page keys (legacy document keydown: "/" focuses search, kiri / мъгла floods, Escape lifts,
// tana / рафт / たな opens the shelf) and the tap on the uncovered secret (legacy hero click). 16 blobs, 4 Math.random each,
// at install (after page/fog.js). Emits 'kiri.flooded'.
// The katana's tip cuts thin slits in the flood (slit(a, b), from page/slash.js on 'blade.moved'); while it is in your hand the
// pointer's round wipe is off (fog.js bladeInHand). The flood's regrow closes the slits again.
// What the arm's hand can sense of it (chain blind-fog, wired in reactions.js hand.senses): flooded() (rolled in or rolling, not
// yet lifting) and fogAt(x, y) (how thick the flood is at a viewport point, 0..1, wipes and slits included).
// What is drawn (kFrame): rolled in, the flood is one solid colour, so its blobs show only in the front's soft edge and while it lifts
// (painted small, fog.js softFog); its mask counts only where it was wiped (kGrow.box); and with nothing moving there is no drawing.
// overlay(fn, busy): something drawn on top of the flood each frame, hidden by its mask (page/ghost.js); floodState() says how far it is.
// The shelf is reached through its contract name app.shelf.toggle (legacy window.__shelf?.(), which did not exist under
// reduced motion), never by importing actors/shelf.js.

import { TUNE } from '../core/tune.js';
import { clock } from '../core/clock.js';
import { bus } from '../core/bus.js';
import { line } from '../core/lines.js';
import { isCrazy } from '../world/world.js';
import { newGrow, regrowMask, wiped, softFog, refog, alphaAt, rgb, bladeInHand, cutLine } from './fog.js';
import { show as toast } from './toast.js';

const K = TUNE.kiri;

let kv = null, kctx = null, km = null, kmctx = null, reduced = false;
let state = null, kW = 0, kH = 0, kdpr = 1, kS = K.MASK_SCALE, kLast = null;
const kGrow = newGrow();
let kBlobs = [], soft = null;
let kDirty = true, kSeen = '';   // something changed; what the last picture showed (scroll, colour)
const ease = (p) => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3);
function pageH() { return Math.max(document.documentElement.scrollHeight, innerHeight); }

function kSize() {
  kdpr = Math.min(window.devicePixelRatio || 1, TUNE.fog.DPR_MAX);
  kW = document.documentElement.clientWidth; kH = innerHeight;
  kv.width = Math.round(kW * kdpr); kv.height = Math.round(kH * kdpr);
  kctx.setTransform(kdpr, 0, 0, kdpr, 0, 0);
  kDirty = true;
}
function kMaskSize() { // page-sized mask at reduced resolution, keeps what was there
  const ph = pageH(); kS = Math.min(K.MASK_SCALE, K.MASK_MAX / ph);
  const w = Math.ceil(kW * kS), h = Math.ceil(ph * kS);
  if (km.width === w && km.height === h) return;
  const old = km.width ? (() => { const c = document.createElement('canvas'); c.width = km.width; c.height = km.height; c.getContext('2d').drawImage(km, 0, 0); return c; })() : null;
  km.width = w; km.height = h;
  kmctx.fillStyle = '#000'; kmctx.fillRect(0, 0, w, h);
  if (old) kmctx.drawImage(old, 0, 0, w, h);
  if (kGrow.left) kGrow.box = [0, 0, w, h];   // the holes moved with it
  kDirty = true;
}
function kWipe(x, y) { // page coordinates
  const from = kLast || { x, y }, dist = Math.hypot(x - from.x, y - from.y), n = Math.max(1, Math.ceil(dist / 10)), R = Math.max(50, Math.min(kW, kH) * 0.12);
  wiped(km, kGrow, from.x * kS, from.y * kS, x * kS, y * kS, R * kS); kDirty = true;
  kmctx.globalCompositeOperation = 'destination-out';
  for (let k = 1; k <= n; k++) {
    const px = (from.x + (x - from.x) * k / n) * kS, py = (from.y + (y - from.y) * k / n) * kS, r = R * kS;
    const g = kmctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    kmctx.fillStyle = g; kmctx.beginPath(); kmctx.arc(px, py, r, 0, Math.PI * 2); kmctx.fill();
  }
  kmctx.globalCompositeOperation = 'source-over';
  kLast = { x, y };
}
/** a thin slit through the flood along page points a -> b (the katana's tip), while it is up */
export function slit(a, b) {
  if (!state || !km.width) return;
  wiped(km, kGrow, a[0] * kS, a[1] * kS, b[0] * kS, b[1] * kS, Math.max(2, TUNE.fogSlash.HALO_W * kS)); kDirty = true;
  cutLine(kmctx, a[0], a[1], b[0], b[1], kS);
}
const liftAt = (f) => f.lift ?? (K.FLOOD_IN_S + K.FLOOD_HOLD_S);
/** the flood is on the page and not lifting yet (blind-fog: the hand cannot see) */
export function flooded() { return !!state && (clock.wall() - state.t0) / 1000 < liftAt(state); }
/** how thick the flood is at viewport point (x, y): 0 (none, wiped, slit, or the front not there yet) .. 1 (solid fog) */
export function fogAt(x, y) {
  if (!state || !km.width) return 0;
  const py = y + scrollY; if (py < 0 || py > state.filled) return 0;
  const s = (clock.wall() - state.t0) / 1000, a = 1 - Math.min(1, Math.max(0, (s - liftAt(state)) / K.FLOOD_OUT_S));
  if (!kGrow.left) return a;   // no hole anywhere: no need to read the mask
  const mx = Math.max(0, Math.min(km.width - 1, Math.round(x * kS))), my = Math.max(0, Math.min(km.height - 1, Math.round(py * kS)));
  return kmctx.getImageData(mx, my, 1, 1).data[3] / 255 * a;
}
let kQueued = false;
/** the next animation frame, once (flooding again while the last flood lifts must not start a second chain) */
function kNext() { if (!kQueued) { kQueued = true; clock.nextFrame(kFrame); } }
function kFrame(t) {
  kQueued = false;
  const flood = state;
  if (!flood) return;
  kNext();
  const s = (t - flood.t0) / 1000;
  const alpha = 1 - Math.min(1, Math.max(0, (s - liftAt(flood)) / K.FLOOD_OUT_S));
  flood.alpha = alpha; flood.s = s;
  if (alpha <= 0) { state = null; kv.classList.remove('on'); return; }
  kMaskSize();
  if (regrowMask(kmctx, t, kGrow)) kDirty = true;
  const front = flood.from + (flood.to - flood.from) * ease(s / K.FLOOD_IN_S);
  if (front > flood.filled) { kmctx.fillStyle = '#000'; kmctx.fillRect(0, flood.filled * kS, km.width, (front - flood.filled) * kS); flood.filled = front; }
  const sy = scrollY, fv = front - sy, edge = K.EDGE, a = alpha, c = rgb(), top = fv - edge;   // above top the flood is whole
  const live = overlays.some((o) => o.busy()), seen = `${scrollX} ${sy} ${c}`;
  if (a === 1 && top >= kH && !live && !kDirty && seen === kSeen) return;   // solid, and nothing changed
  kSeen = seen; kDirty = live || a < 1 || top < kH;   // still moving: the next frame draws too, whatever it finds
  const time = reduced ? 0 : t / 1000;
  if (a < 1 && top >= kH) { soft.paint(kW, kH, c, a, 0.6 * a, time); kctx.globalCompositeOperation = 'copy'; soft.lay(kctx); }
  else {
    kctx.globalCompositeOperation = 'source-over';
    kctx.clearRect(0, 0, kW, kH);
    if (fv <= 0) return;
    const bottom = Math.min(kH, fv);
    kctx.fillStyle = `rgba(${c}, ${a})`; kctx.fillRect(0, 0, kW, Math.max(0, Math.min(kH, top)));
    if (top < kH) {
      const y0 = Math.max(0, top), g = kctx.createLinearGradient(0, top, 0, fv);
      g.addColorStop(0, `rgba(${c}, ${a})`); g.addColorStop(1, `rgba(${c}, 0)`);
      kctx.fillStyle = g; kctx.fillRect(0, y0, kW, bottom - y0);
      const b0 = a === 1 ? Math.floor(y0) - 1 : 0;   // blobs on solid fog do not show (one row more: the seam at top may fall inside a pixel)
      soft.paint(kW, kH, c, 0, 0.6 * a, time);
      kctx.save(); kctx.beginPath(); kctx.rect(0, b0, kW, bottom - b0); kctx.clip(); soft.lay(kctx); kctx.restore();
    }
  }
  if (kGrow.left) drawMask(sy);
  kctx.globalCompositeOperation = 'source-over';
  if (live) {
    const view = { t, ox: scrollX, oy: sy, w: kW, h: kH, mask: km, mx: 0, my: sy, ms: kS, fade: alpha };
    for (const o of overlays) o.fn(kctx, view);
  }
}
/** keep only what the mask leaves, with the page scrolled to sy: only the wiped box, the rest of the mask is full */
function drawMask(sy) {
  const [x0, y0, x1, y1] = kGrow.box, kx = kv.width / km.width, ky = kdpr / kS, P = 2;   // P: scaled up, a pixel bleeds into its neighbours
  const l = Math.floor((x0 - P) * kx), u = Math.floor((y0 - P) * ky - sy * kdpr), r = Math.ceil((x1 + P) * kx), d = Math.ceil((y1 + P) * ky - sy * kdpr);
  if (d <= 0 || u >= kv.height) return;
  kctx.save(); kctx.setTransform(1, 0, 0, 1, 0, 0); kctx.beginPath(); kctx.rect(l, u, r - l, d - u); kctx.clip();
  kctx.setTransform(kdpr, 0, 0, kdpr, 0, 0); kctx.globalCompositeOperation = 'destination-in';
  kctx.drawImage(km, 0, sy * kS, km.width, kH * kS, 0, 0, kW, kH); kctx.restore();
}
const overlays = [];
/** draw something over the flood: fn(ctx, view) every frame while busy() is true, as page/fog.js overlay (ctx in viewport px) */
export function overlay(fn, busy) { overlays.push({ fn, busy }); }
/** the flood now: null, or { s (seconds since it began), in (fully rolled in), lifting, alpha } */
export function floodState() { const f = state; return f ? { s: f.s || 0, in: (f.s || 0) >= K.FLOOD_IN_S, lifting: f.lift != null && (f.s || 0) >= f.lift, alpha: f.alpha ?? 1 } : null; }

/** legacy floodPage(): a wall of fog rolls down over the whole page */
export function flood() {
  if (state && state.lift == null) return; // already flooded
  kSize(); kMaskSize();
  const from = Math.max(0, scrollY - 40);
  kmctx.fillStyle = '#000'; kmctx.fillRect(0, 0, km.width, from * kS); // everything above the screen is already gone
  state = { t0: clock.wall(), from, to: pageH() + 200, filled: from, lift: null };
  kGrow.t = null; kLast = null; kDirty = true;
  kv.classList.add('on');
  kNext();
  bus.emit('kiri.flooded', {});
}

/** legacy liftFlood(): thin out over FLOOD_OUT_S, starting no earlier than when it has fully rolled in */
export function lift() { if (state && state.lift == null) state.lift = Math.max(K.FLOOD_IN_S, (clock.wall() - state.t0) / 1000); }

/** legacy window.__shelf?.(): there is no shelf under reduced motion */
function shelf(app) { if (!reduced && app.shelf) app.shelf.toggle(); }

export function install(app) {
  reduced = !!app.reduced;
  kv = document.getElementById('kiri'); kctx = kv.getContext('2d');
  km = document.createElement('canvas'); kmctx = km.getContext('2d');
  kBlobs = Array.from({ length: K.BLOBS }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 0.2 + Math.random() * 0.25, s: (0.3 + Math.random()) * (i % 2 ? 1 : -1) }));
  soft = softFog(kBlobs, 0.015);
  document.addEventListener('pointermove', (e) => { if (state && bladeInHand()) { kLast = null; return; } if (state) kWipe(e.clientX + scrollX, e.clientY + scrollY); }, { passive: true });
  addEventListener('scroll', () => { kLast = null; }, { passive: true });
  addEventListener('resize', () => { if (state) kSize(); });

  // ---- keys: "/" focuses search, typing "kiri" or "мъгла" buries the whole page in fog (Esc lifts it) ----
  const q = document.getElementById('q'), hero = document.getElementById('hero');
  let typed = '';
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && !isCrazy()) { e.preventDefault(); q.focus(); return; }
    if (e.key === 'Escape') lift();
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-8);
    if (typed.endsWith('kiri') || typed.endsWith('мъгла')) {
      if (!isCrazy()) { refog(); flood(); toast(line('toast.fog')); }
    }
    // 棚 the secret written under the fog in the top right corner of the banner
    if (typed.endsWith('tana') || typed.endsWith('рафт') || typed.endsWith('たな')) { typed = ''; shelf(app); }
  });
  // no keyboard: wipe the fog off the writing and tap it
  hero.addEventListener('click', (e) => {
    const r = document.getElementById('secret').getBoundingClientRect();
    if (e.clientX < r.left - 8 || e.clientX > r.right + 8 || e.clientY < r.top - 8 || e.clientY > r.bottom + 8) return;
    const a = alphaAt(r.left + r.width / 2, r.top + r.height / 2);
    if (a < 150) shelf(app);
  });
}
