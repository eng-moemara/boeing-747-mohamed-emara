// Starts the page: boards, flight path, cabin blinds, range map, sound and the pause button.

import { createFlaps } from './flaps.js';
import { initRange } from './range.js';
import { initSky } from './sky.js';
import { Lenis } from './vendor/three.js';

const byId = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenis = new Lenis({ autoRaf: true, lerp: .09, anchors: true });

// --- boards: the title turns by itself when the page opens, the arrivals when they are reached ------
const title = all('#board [data-flaps]').map(createFlaps);
const arrivals = all('#arrivals td').map(createFlaps);
document.fonts.ready.then(() => { if (on) title.forEach((row, i) => row.run(250 + i * 420)); });
new IntersectionObserver(([entry], watcher) => {
  if (!entry.isIntersecting) return;
  watcher.disconnect();
  if (on) arrivals.forEach((row, i) => row.run(i * 90));
}, { threshold: .08 }).observe(byId('arrivals'));

// --- flight path at the bottom: altitude against the way down the page --------------------------------
const stops = all('.path a').map((link) => ({ link, section: document.querySelector(link.hash), at: Number(link.dataset.at) }));
const track = byId('track');
const flown = byId('flown');
const marker = byId('marker');
const length = track.getTotalLength();
function path() {
  const middle = scrollY + innerHeight * .5;
  const tops = stops.map(({ section }) => section.offsetTop + Math.min(section.offsetHeight, innerHeight) * .5);
  let i = 0;
  while (i < tops.length - 2 && middle > tops[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (middle - tops[i]) / (tops[i + 1] - tops[i])));
  const at = length * (stops[i].at + (stops[i + 1].at - stops[i].at) * t);
  const [p, q] = [track.getPointAtLength(Math.max(0, at - 2)), track.getPointAtLength(Math.min(length, at + 2))];
  const box = track.ownerSVGElement.getBoundingClientRect(); // the drawing is stretched, the marker is not
  const [sx, sy] = [box.width / 1000, box.height / 100];
  marker.style.transform = `translate(${((p.x + q.x) / 2) * sx}px, ${((p.y + q.y) / 2) * sy}px) rotate(${Math.atan2((q.y - p.y) * sy, (q.x - p.x) * sx)}rad)`;
  flown.setAttribute('width', (p.x + q.x) / 2);
  const current = Math.max(0, tops.findLastIndex((top) => middle >= top - innerHeight * .45));
  stops.forEach(({ link }, n) => { if (n === current) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current'); });
}
addEventListener('scroll', path, { passive: true });
addEventListener('resize', path);
path();

// --- the flight ------------------------------------------------------------------------------------------
await document.fonts.load('700 100px Hind').catch(() => {}); // her name is painted with it
let sky = null;
try {
  const labels = all('[data-point]').map((box) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    byId('lines').append(line);
    return { box, line, point: box.dataset.point.split(' ').map(Number), from: Number(box.dataset.from), to: Number(box.dataset.to) };
  });
  const [metres, kmh] = [byId('metres'), byId('kmh')];
  sky = initSky({
    canvas: byId('sky'), legs: ['runway', 'take-off', 'climb', 'cruise', 'landing'].map(byId), covers: [byId('cabin'), byId('range'), byId('arrivals')], labels,
    onAir(now) {
      metres.textContent = (Math.round(now.metres / 10) * 10).toLocaleString('en-US');
      kmh.textContent = Math.round(now.kmh);
    },
  });
} catch (error) {
  console.warn('3D is not available here, showing the page without it.', error);
  byId('sky').remove();
}

// --- cabin -----------------------------------------------------------------------------------------------
const classes = all('#classes button');
for (const button of classes) button.addEventListener('click', () => {
  const chosen = button.getAttribute('aria-pressed') !== 'true';
  for (const other of classes) other.setAttribute('aria-pressed', other === button && chosen);
  sky?.highlight(chosen ? button.value : undefined);
});
for (const blind of all('.window')) blind.addEventListener('click', () => blind.setAttribute('aria-pressed', blind.getAttribute('aria-pressed') !== 'true'));
initRange({ map: byId('range-map'), buttons: byId('range-from'), answer: byId('range-answer') });

// --- motion and sound ---------------------------------------------------------------------------------------
const film = byId('film');
const roar = new Audio('media/takeoff.m4a');
const toggle = byId('motion-toggle');
function apply() {
  if (sky) sky.view.playing = on;
  lenis.options.smoothWheel = on;
  if (on) film.play().catch(() => {}); else { film.pause(); roar.pause(); }
  toggle.textContent = on ? 'Pause motion' : 'Resume motion';
}
toggle.addEventListener('click', () => { on = !on; apply(); });
apply();

/** Browsers start sound only from a click, so the take-off is a button. */
byId('go').addEventListener('click', () => {
  roar.currentTime = 0;
  roar.play().catch(() => { /* no sound here; she still takes off */ });
  lenis.scrollTo('#take-off', { duration: 3.2, immediate: !on });
});
