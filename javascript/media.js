// The film behind the page, the opening screen and the take-off sound.
// Browsers allow sound only after a click, so the opening runs silently until the visitor clicks.

const film = document.getElementById('film');
const intro = document.getElementById('intro');
const toggle = document.getElementById('media');
const roar = new Audio('media/takeoff.m4a');
const INTRO_SECONDS = 6;

let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function hear() {
  if (on) roar.play().then(() => intro.classList.add('has-sound')).catch(() => { /* blocked until a click, or no file */ });
}

function apply() {
  if (on) film.play().catch(() => {});
  else { film.pause(); roar.pause(); }
  toggle.textContent = on ? 'Pause film and sound' : 'Play film and sound';
}

toggle.addEventListener('click', () => { on = !on; apply(); });
document.querySelector('.button').addEventListener('click', () => { roar.currentTime = 0; hear(); });
apply();

// Once per visit. Add ?intro to the address to see it again.
const seen = (() => { try { return sessionStorage.getItem('intro'); } catch { return null; } })();
if (on && (!seen || location.search.includes('intro'))) {
  document.body.classList.add('opening');
  intro.addEventListener('close', () => document.body.classList.remove('opening'));
  intro.addEventListener('pointerdown', (event) => { if (event.target.tagName !== 'BUTTON') hear(); });
  intro.showModal();
  try { sessionStorage.setItem('intro', 'seen'); } catch { /* private window */ }
  hear();
  setTimeout(() => intro.close(), INTRO_SECONDS * 1000);
}
