// Starts the page: the chapters beside the finished aircraft, the film, the opening and the take-off sound.
// Browsers allow sound only after a click, so the opening runs silently until the visitor clicks.

import { initPour } from './pour.js';

const byId = (id) => document.getElementById(id);

// Each chapter: button, title, text, three cards of [label, figure, unit], and how the aircraft turns.
const CHAPTERS = [
  ['Range', '910 km/h for 13,492 kilometres', 'Far enough to fly from London to Singapore without stopping, with 416 people on board.',
    [['Range', '13,492', 'kilometres'], ['Speed', '0.855', 'Mach, 910 km/h'], ['Altitude', '13,750', 'metres at most']], { yaw: -.55, pitch: .16, wheels: 0 }],
  ['Size', 'Longer than the first flight', 'The Wright brothers’ first powered flight covered about 37 metres. From nose to tail, this aircraft is nearly twice that.',
    [['Length', '70.7', 'metres'], ['Wingspan', '64.4', 'metres'], ['Height', '19.4', 'metres']], { yaw: 0, pitch: .03, wheels: 1 }],
  ['Weight', 'Nearly 397 tonnes on 18 wheels', 'Fully loaded, on a 30 °C day at sea level, she needs almost three kilometres of runway to leave the ground.',
    [['Take-off weight', '396,893', 'kilograms'], ['Take-off run', '2,955', 'metres'], ['Landing', '2,175', 'metres']], { yaw: -.95, pitch: -.1, wheels: 1 }],
  ['Hump', 'A shape made for freight', 'Boeing planned the 747 to carry cargo too. Moving the cockpit to an upper deck left the nose free for a loading door, and gave her the best-known outline in aviation.',
    [['Decks', '2', 'cockpit upstairs'], ['Passengers', '416', 'in three classes'], ['Flight crew', '2', 'pilots']], { yaw: -.3, pitch: .42, wheels: 0 }],
  ['History', '1,574 built, the last in 2023', 'The first 747 flew on 9 February 1969. The 747-400 followed on 29 April 1988 and became the version most airlines knew.',
    [['First 747', '1969', '9 February'], ['747-400', '1988', '29 April'], ['Built', '694', 'of the -400']], { yaw: -2.5, pitch: .2, wheels: 0 }],
];

const cards = [...byId('cards').children];
let pour = null;

function open(index) {
  const [, title, text, figures, pose] = CHAPTERS[index];
  byId('chapter-title').textContent = title;
  byId('chapter-text').textContent = text;
  figures.forEach(([label, figure, unit], i) => {
    const [a, b, c] = cards[i].children;
    a.textContent = label; b.textContent = figure; c.textContent = unit;
  });
  [...byId('chapters').children].forEach((button, i) => { if (i === index) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current'); });
  pour?.pose(pose);
}
CHAPTERS.forEach(([name], i) => {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
  button.addEventListener('click', () => open(i));
  byId('chapters').append(button);
});
open(0);

await document.fonts.load('700 100px Jost').catch(() => {}); // her name is drawn with it
try {
  pour = initPour(byId('stage'), cards);
} catch (error) {
  console.warn('3D is not available here, showing the page without it.', error);
  byId('stage').remove();
  cards.forEach((card) => card.style.setProperty('--open', 1));
}

// --- film, motion and sound -----------------------------------------------------
const film = byId('film');
const intro = byId('intro');
const toggle = byId('motion-toggle');
const roar = new Audio('media/takeoff.m4a');
let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function hear() {
  if (on) roar.play().then(() => intro.classList.add('has-sound')).catch(() => { /* blocked until a click */ });
}
function apply() {
  if (on) film.play().catch(() => {});
  else { film.pause(); roar.pause(); }
  if (pour) { pour.stage.playing = on; pour.stage.lenis.options.smoothWheel = on; }
  toggle.textContent = on ? 'Pause motion' : 'Resume motion';
}
toggle.addEventListener('click', () => { on = !on; apply(); });
byId('hear').addEventListener('click', () => { on = true; apply(); roar.currentTime = 0; hear(); });
apply();

// The opening plays once per visit. Add ?intro to the address to see it again.
const seen = (() => { try { return sessionStorage.getItem('intro'); } catch { return null; } })();
if (on && (!seen || location.search.includes('intro'))) {
  intro.addEventListener('pointerdown', (event) => { if (!event.target.closest('button')) hear(); });
  intro.showModal();
  try { sessionStorage.setItem('intro', 'seen'); } catch { /* private window */ }
  hear();
  setTimeout(() => intro.close(), 5000);
}

const links = [...document.querySelectorAll('.top__nav a')];
const watcher = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) for (const link of links) {
    if (link.hash === `#${target.id}`) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-50% 0px -50% 0px' });
for (const section of document.querySelectorAll('main section')) watcher.observe(section);
