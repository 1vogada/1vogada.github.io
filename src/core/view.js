// Where the viewport is: the page's scroll offset and the viewport's size, read once per frame of core/clock.js.
// Asking the browser for scrollX, innerHeight or clientWidth after a style or a path was written makes it work out the styles and
// the layout of the page there and then. The frame loop writes and asks in turn (every hand draws itself, then the next one asks
// where the page is), so that happened up to seven times a frame. Nothing in a frame moves the page but the autoscroll of a
// carried card (world/loop.js), which calls refresh(). The first look is at the start of the frame, before anything is written
// (page/tilt.js, world/loop.js). Outside a frame every call reads the live value.

import { clock } from './clock.js';

let at = 0, x = 0, y = 0, w = 0, h = 0;
/** read them again now (after scrolling the page inside a frame) */
export function refresh() { at = clock.frameNo(); x = scrollX; y = scrollY; w = document.documentElement.clientWidth; h = innerHeight; }
/** in a frame: true, with the values read; outside of one: false */
const framed = () => { const f = clock.frameNo(); if (f && f !== at) refresh(); return f > 0; };
/** scrollX */ export const viewX = () => (framed() ? x : scrollX);
/** scrollY */ export const viewY = () => (framed() ? y : scrollY);
/** document.documentElement.clientWidth */ export const viewW = () => (framed() ? w : document.documentElement.clientWidth);
/** innerHeight */ export const viewH = () => (framed() ? h : innerHeight);
