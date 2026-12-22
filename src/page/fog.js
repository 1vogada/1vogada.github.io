// The wipeable fog over the hero (legacy regrowMask, fogRGB, resize, wipe, frame, setRunning, refog). An independent
// animation-frame loop, which draws only what can be seen to change:
//  - The fog is one colour and only its thickness varies, softly. So the blobs are painted on a tiny canvas (one pixel per
//    TUNE.fog.SOFT_PX) and scaled up in one go (softFog, page/kiri.js too), instead of 14 big gradients on the big canvas.
//  - The mask only matters where it was wiped and has not grown back yet (the box in heroGrow): full fog needs no mask at all.
//  - Whole and undisturbed, the fog only drifts, far under one shade a frame: one picture every IDLE_MS then (a wall timer, no
//    frames in between), and none under reduced motion. A wipe, slit, resize, refog, theme change or a ghost wakes it at once
//    (wake()). While it grows back there is a picture for every alpha step.
// Its 14 blobs draw 4 Math.random each at install: install order matters (before page/kiri.js).
// install(app): hero pointermove AFTER actors/katana.js registered its own; visibilitychange after the clock's.
// The fog colour is re-read on 'theme.changed' (legacy syncTheme: rgb = fogRGB()). theme.js calls refog() itself after a
// click (legacy theme click: syncTheme(); refog()); crazy.js calls setRunning (legacy applyMode).
// The katana's tip cuts thin slits in it instead (slit(a, b), from page/slash.js on 'blade.moved'): while the katana is in your
// hand the pointer's round wipe is off (bladeInHand). A slit is cleared all the way, so the regrow takes the full REGROW_S to close it.

import { TUNE } from '../core/tune.js';
import { clock } from '../core/clock.js';
import { bus } from '../core/bus.js';
import { isCrazy, world } from '../world/world.js';
import { show as toast } from './toast.js';

const T = TUNE.fog;

let hero = null, cv = null, ctx = null, mask = null, mctx = null, hint = null, reduced = false;
let W = 0, H = 0, dpr = 1, last = null, running = false, wipedPx = 0;
// Regrow: add whole alpha steps with 'lighter' (additive), paced by real elapsed time.
// A faint source-over fade used to round to nothing on an 8-bit canvas and stalled at ~2/3 fog.
/** how far a mask has grown back: left = alpha steps until it is surely full again (0 = full), box = what was wiped since (mask px) */
export const newGrow = () => ({ t: null, acc: 0, left: 0, box: null });
const heroGrow = newGrow();
let blobs = [], soft = null;
let fogColour = '';
let queued = false, idle = null, due = false, dirty = true;   // a frame is asked for; cancels the idle timer; the drift is due; something changed

/** the whole alpha steps that time t brings (the rest is kept) */
function steps(t, st) {
  if (st.t != null) st.acc += Math.max(0, t - st.t) / 1000 * 255 / T.REGROW_S;
  st.t = t;
  const lv = Math.floor(st.acc);
  st.acc -= lv;
  return lv;
}
/** legacy regrowMask(c, el, t, st) (kiri.js uses it too). @returns whether the mask changed */
export function regrowMask(c, t, st) {
  const lv = steps(t, st);
  if (lv < 1 || !st.left) return false;
  const [x0, y0, x1, y1] = st.box;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter';
  c.fillStyle = `rgba(0,0,0,${Math.min(255, lv) / 255})`; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.restore();
  st.left = Math.max(0, st.left - lv);
  if (!st.left) st.box = null;
  return true;
}
/** fog was taken off the mask el between (x0, y0) and (x1, y1) (mask px), at most pad px beside that line */
export function wiped(el, st, x0, y0, x1, y1, pad) {
  const b = st.box || [Infinity, Infinity, -Infinity, -Infinity], P = pad + 2;
  const n = [Math.max(0, Math.min(b[0], Math.floor(Math.min(x0, x1) - P))), Math.max(0, Math.min(b[1], Math.floor(Math.min(y0, y1) - P))),
    Math.min(el.width, Math.max(b[2], Math.ceil(Math.max(x0, x1) + P))), Math.min(el.height, Math.max(b[3], Math.ceil(Math.max(y0, y1) + P)))];
  if (n[0] >= n[2] || n[1] >= n[3]) return;   // beside the canvas
  st.box = n; st.left = 255;
}

/**
 * soft fog: a base colour with round blobs over it, painted small and scaled up. paint(...) with w, h in css px; lay(c) then
 * draws it over the canvas c (in css px). The picture is a little larger than w x h, so its edges are never seen.
 * The thickness is summed up in floats and rounded once: rounded blob by blob, as a canvas does, the errors would be scaled up
 * into blotches.
 */
export function softFog(list, rate) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), Q = T.SOFT_PX;
  let img = null, clear = null;   // clear: how much of each pixel still shows through, 1 to 0
  return {
    paint(w, h, rgb, base, peak, time) {
      const sw = Math.ceil(w / Q) + 2, sh = Math.ceil(h / Q) + 2;
      if (!img || cv.width !== sw || cv.height !== sh) { cv.width = sw; cv.height = sh; img = c.createImageData(sw, sh); clear = new Float32Array(sw * sh); }
      clear.fill(1 - base);
      for (const b of list) {
        // in small pixels: pixel i covers css px (i - 1) * Q to i * Q, its middle is (i - 0.5) * Q
        const x = (((b.x + time * rate * b.s) % 1 + 1) % 1 * (w + 400) - 200) / Q + 0.5, y = b.y * h / Q + 0.5, r = b.r * Math.max(w, 500) / Q;
        const x1 = Math.min(sw - 1, Math.floor(x + r)), y1 = Math.min(sh - 1, Math.floor(y + r));
        for (let j = Math.max(0, Math.ceil(y - r)); j <= y1; j++) {
          const dy = (j - y) * (j - y);
          for (let i = Math.max(0, Math.ceil(x - r)); i <= x1; i++) {
            const d = Math.sqrt((i - x) * (i - x) + dy);
            if (d < r) clear[j * sw + i] *= 1 - peak * (1 - d / r);
          }
        }
      }
      const px = img.data, [R, G, B] = rgb.split(',').map(Number);
      for (let i = 0, k = 0; i < clear.length; i++, k += 4) { px[k] = R; px[k + 1] = G; px[k + 2] = B; px[k + 3] = (1 - clear[i]) * 255; }
      c.putImageData(img, 0, 0);
    },
    lay(c) { c.drawImage(cv, -Q, -Q, cv.width * Q, cv.height * Q); },
  };
}

function fogRGB() { return getComputedStyle(document.documentElement).getPropertyValue('--fog').trim(); }
/** the fog colour "r, g, b" (legacy rgb) */
export const rgb = () => fogColour;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, T.DPR_MAX);
  W = hero.clientWidth; H = hero.clientHeight;
  for (const c of [cv, mask]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fill();
}
/** full fog again, in every last pixel of the mask */
function fill() {
  mctx.save(); mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mask.width, mask.height); mctx.restore();
  heroGrow.left = 0; heroGrow.box = null;
  wake();
}
/** before the banner's mask is wiped (css px, as wiped()): time that passed over full fog must not close the hole */
function touch(x0, y0, x1, y1, pad) {
  if (!heroGrow.left && heroGrow.t != null) steps(clock.wall(), heroGrow);
  wiped(mask, heroGrow, x0 * dpr, y0 * dpr, x1 * dpr, y1 * dpr, pad * dpr);
  wake();
}

function wipe(x, y) {
  mctx.globalCompositeOperation = 'destination-out';
  const from = last || { x, y }, dist = Math.hypot(x - from.x, y - from.y), n = Math.max(1, Math.ceil(dist / T.WIPE_STEP)), R = Math.max(T.WIPE_R[0], Math.min(W, H) * T.WIPE_R[1]);
  touch(from.x, from.y, x, y, R);
  for (let k = 1; k <= n; k++) {
    const px = from.x + (x - from.x) * k / n, py = from.y + (y - from.y) * k / n;
    const g = mctx.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g; mctx.beginPath(); mctx.arc(px, py, R, 0, Math.PI * 2); mctx.fill();
  }
  mctx.globalCompositeOperation = 'source-over';
  last = { x, y };
  wipedPx += dist; if (wipedPx > T.HINT_PX) hint.classList.add('gone');
}

/** the katana is in your hand (pulled out, held or equipped): its tip slits the fog, the pointer does not wipe it */
export const bladeInHand = () => { const o = world.blade, g = world.grab; return !!o && !o.root && !!g && g.o === o; };

/** a thin slit cut clean through the mask along page points a -> b (the katana's tip; page/slash.js) */
export function slit(a, b) {
  if (!mctx || !W || !H) return;
  const h = hero.getBoundingClientRect(), ox = h.left + scrollX, oy = h.top + scrollY;
  const x0 = a[0] - ox, y0 = a[1] - oy, x1 = b[0] - ox, y1 = b[1] - oy, S = TUNE.fogSlash;
  if (Math.max(x0, x1) < -S.HALO_W || Math.min(x0, x1) > W + S.HALO_W || Math.max(y0, y1) < -S.HALO_W || Math.min(y0, y1) > H + S.HALO_W) return;
  touch(x0, y0, x1, y1, S.HALO_W);
  cutLine(mctx, x0, y0, x1, y1, 1);
}
/** destination-out a soft halo and then a hard thin line (also used by page/kiri.js on its own mask, k = its scale) */
export function cutLine(c, x0, y0, x1, y1, k) {
  const S = TUNE.fogSlash;
  c.save(); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0 * k, y0 * k); c.lineTo(x1 * k, y1 * k);
  c.strokeStyle = `rgba(0,0,0,${S.HALO_A})`; c.lineWidth = Math.max(1, S.HALO_W * k); c.stroke();
  c.strokeStyle = '#000'; c.lineWidth = Math.max(2, S.SLIT_W * k); c.stroke();
  c.restore();
}

/** the next animation frame, once (never two chains, however often the loop is stopped and started in between) */
function next() {
  if (idle) { idle(); idle = null; }
  if (!queued) { queued = true; clock.nextFrame(frame); }
}
/** something in the picture changed (page/ghost.js too): draw it on the next frame */
export function wake() { dirty = true; if (running) next(); }

/** keep only what the mask leaves (alpha = fog). Only the wiped box is looked at: the rest of the mask is full */
function drawMask() {
  const [x0, y0, x1, y1] = heroGrow.box, w = x1 - x0, h = y1 - y0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();   // destination-in clears all that the picture does not cover
  ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, x0, y0, w, h, x0, y0, w, h); ctx.restore();
}

function frame(t) {
  queued = false;
  if (!running || !mask.width || !mask.height) return;   // (a resize wakes it)
  const grown = regrowMask(mctx, t, heroGrow); // fog rolls back in, all the way
  const live = overlays.some((o) => o.busy());
  if (dirty || grown || live || due) {
    dirty = live; due = false;   // after the last overlay's last frame once more, without it
    soft.paint(W, H, fogColour, 0.8, 0.55, reduced ? 0 : t / 1000);
    ctx.globalCompositeOperation = 'copy';
    soft.lay(ctx);
    if (heroGrow.left) drawMask();
    ctx.globalCompositeOperation = 'source-over';
    if (live) {
      const h = hero.getBoundingClientRect(), view = { t, ox: h.left + scrollX, oy: h.top + scrollY, w: W, h: H, mask, mx: 0, my: 0, ms: dpr, fade: 1 };
      for (const o of overlays) o.fn(ctx, view);
    }
  }
  if (live || dirty || heroGrow.left) next();
  else if (!reduced && !idle) idle = clock.real.after(T.IDLE_MS, () => { idle = null; due = true; next(); });
}

/** legacy setRunning(on): start or stop the fog's frame loop (crazy mode and a hidden tab stop it) */
export function setRunning(on) {
  if (on && !running) { running = true; wake(); }
  else if (!on) { running = false; if (idle) { idle(); idle = null; } }
}

/** legacy refog(msg): the whole banner fogged over again, the hint back */
export function refog(msg) { fill(); hint.classList.remove('gone'); wipedPx = 0; if (msg) toast(msg); }

const overlays = [];
/**
 * draw something over the fog: fn(ctx, view) every frame while busy() is true (call wake() when that begins), ctx in banner px; view: { t, ox, oy (page px of the canvas' top left),
 * w, h, mask (alpha = fog), mx, my, ms (mask px = (canvas px + m*) * ms), fade }
 */
export function overlay(fn, busy) { overlays.push({ fn, busy }); }
let tiny = null;
/** how much of the banner is still fogged, 0-1 (the mask's mean alpha, from a 24 x 12 copy) */
export function cover() {
  if (!mask || !mask.width || !mask.height || !heroGrow.left) return 1;
  if (!tiny) { tiny = document.createElement('canvas'); tiny.width = 24; tiny.height = 12; }
  const c = tiny.getContext('2d', { willReadFrequently: true });
  c.clearRect(0, 0, 24, 12); c.drawImage(mask, 0, 0, 24, 12);
  const d = c.getImageData(0, 0, 24, 12).data; let n = 0;
  for (let i = 3; i < d.length; i += 4) n += d[i];
  return n / (255 * 24 * 12);
}

/** the fog's alpha (0-255) at a viewport point (legacy: getImageData on the mask, for the shelf secret tap) */
export function alphaAt(x, y) {
  const h = hero.getBoundingClientRect();
  return mctx.getImageData(Math.round((x - h.left) * dpr), Math.round((y - h.top) * dpr), 1, 1).data[3];
}

export function install(app) {
  reduced = !!app.reduced;
  hero = document.getElementById('hero'); cv = document.getElementById('fog'); ctx = cv.getContext('2d');
  mask = document.createElement('canvas'); mctx = mask.getContext('2d');
  hint = document.getElementById('hint');
  blobs = Array.from({ length: T.BLOBS }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 0.18 + Math.random() * 0.25, s: (0.3 + Math.random()) * (i % 2 ? 1 : -1) }));
  soft = softFog(blobs, 0.012);
  fogColour = fogRGB();
  bus.on('theme.changed', () => { fogColour = fogRGB(); wake(); });
  hero.addEventListener('pointermove', (e) => { if (bladeInHand()) { last = null; return; } const r = hero.getBoundingClientRect(); wipe(e.clientX - r.left, e.clientY - r.top); });
  hero.addEventListener('pointerleave', () => { last = null; });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([en]) => setRunning(en.isIntersecting && !isCrazy())).observe(hero);
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden && !isCrazy()));
}
