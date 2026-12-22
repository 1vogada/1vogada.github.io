// Card tilt and spotlight under the pointer (legacy grid pointermove / pointerout, only with hover and without reduced
// motion), and the embroidery that rolls with a moving card (legacy bandRoll: a loop of its own that ran for ever; it runs
// with the physics' frames now, so a page where nothing moves has no frames at all). Not while hidden or in crazy mode.

import { TUNE } from '../core/tune.js';
import { bus } from '../core/bus.js';
import { clock, nextFrame } from '../core/clock.js';
import { viewY } from '../core/view.js';
import { world, isCrazy } from '../world/world.js';

const { DEG, BAND_PX, ROLL } = TUNE.tilt;
const BAND = new Set(['card', 'piece', 'shard']);   // the bodies made from a card: the only ones with an embroidered band

export function install(app) {
  const root = document.documentElement;
  const grid = document.getElementById('grid');
  if (!app.reduced && matchMedia('(hover: hover)').matches) {
    grid.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card'); if (!card || isCrazy() || root.classList.contains('throwing')) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', ((x - 0.5) * DEG).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - y) * DEG).toFixed(2) + 'deg');
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      card.style.setProperty('--bx', ((x - 0.5) * BAND_PX).toFixed(1) + 'px'); // embroidery slides toward the tilt
    });
    grid.addEventListener('pointerout', (e) => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); card.style.removeProperty('--bx'); }
    });
  }

  // ---- embroidery follows the rotation of cards that are pulled, held or falling (reads the transform the physics sets) ----
  if (app.reduced) return;   // no physics, no bodies
  const ROT = /rotate\((-?[\d.e-]+)rad\)/;
  const roll = () => {
    if (document.hidden || isCrazy()) return;
    for (const o of world.bodies) {
      if (!BAND.has(o.kind) || (o.root && !o.el.classList.contains('pulling'))) continue;
      const el = o.el, m = ROT.exec(el.style.transform);
      const bx = m ? (parseFloat(m[1]) * ROLL).toFixed(1) + 'px' : '0px';
      if (el.style.getPropertyValue('--bx') !== bx) el.style.setProperty('--bx', bx);
    }
  };
  // Bodies move only while the frame loop runs. A frame reads what the last one drew (as the old loop of its own did, which ran
  // before the physics), so after the loop's last frame (k is 1) it looks once more.
  clock.onTick(() => { viewY(); roll(); }, 'input');   // (viewY: the frame's look at the page comes before its first write, core/view.js)
  clock.onDraw((k) => { if (k === 1) nextFrame(roll); }, 'bubbles');
  bus.on('mode.changed', () => nextFrame(roll));   // back from crazy mode: it did not follow meanwhile
}
