// One flight, driven by scroll. Each entry is the moment its section fills the screen;
// everything between two sections is blended. Altitude is in metres, speed in km/h, pitch in degrees.
const FLIGHT = [
  { altitude: 0,     speed: 0,   pitch: 0,   gear: 1, dimensions: 0, hump: 0, sky: ['#12305c', '#3a6aa0', '#d99a6c'] }, // hero
  { altitude: 0,     speed: 0,   pitch: 0,   gear: 1, dimensions: 1, hump: 0, sky: ['#143765', '#4176ad', '#dfa981'] }, // size
  { altitude: 0,     speed: 290, pitch: 0,   gear: 1, dimensions: 0, hump: 0, sky: ['#17427a', '#4a86bf', '#b9c9d6'] }, // take-off
  { altitude: 4200,  speed: 560, pitch: -9,  gear: 0, dimensions: 0, hump: 0, sky: ['#12417f', '#3c80c2', '#9cc6e6'] }, // climb
  { altitude: 11000, speed: 910, pitch: -2,  gear: 0, dimensions: 0, hump: 0, sky: ['#082350', '#1c5ca6', '#8fc1ea'] }, // cruise
  { altitude: 11000, speed: 910, pitch: -2,  gear: 0, dimensions: 0, hump: 1, sky: ['#0b1f4d', '#2d5597', '#c7b3c4'] }, // hump
  { altitude: 0,     speed: 250, pitch: -3,  gear: 1, dimensions: 0, hump: 0, sky: ['#1b1f4b', '#6a4a7c', '#e58a5a'] }, // landing
];

const clamp = (value) => Math.min(1, Math.max(0, value));

/** The flight at `position`, where 0 is the first section and 6 the last. */
function stateAt(position) {
  const last = FLIGHT.length - 1;
  const place = Math.min(last, Math.max(0, position));
  const i = Math.min(last - 1, Math.floor(place));
  const t = clamp((place - i - .2) / .6); // hold each phase for a moment
  const ease = t * t * (3 - 2 * t);
  const [a, b] = [FLIGHT[i], FLIGHT[i + 1]];
  const state = {};
  for (const key of ['altitude', 'speed', 'pitch', 'gear', 'dimensions', 'hump']) state[key] = a[key] + (b[key] - a[key]) * ease;
  state.sky = a.sky.map((colour, n) => `color-mix(in oklab, ${b.sky[n]} ${(ease * 100).toFixed(1)}%, ${colour})`);
  return state;
}

function start() {
  const flight = document.getElementById('flight');
  const scene = document.getElementById('scene').style;
  const altitude = document.getElementById('altitude');
  const speed = document.getElementById('speed');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function draw() {
    const section = flight.offsetHeight / FLIGHT.length;
    const position = scrollY / section;
    const state = stateAt(calm.matches ? Math.round(position) : position);
    const set = (name, value) => scene.setProperty(`--${name}`, value);
    ['top', 'mid', 'low'].forEach((name, n) => set(`sky-${name}`, state.sky[n]));
    set('off', clamp(state.altitude / 2600));                 // how far the ground has dropped away
    set('high', clamp((state.altitude - 5000) / 5000));       // above the clouds
    set('pitch', `${state.pitch.toFixed(2)}deg`);
    set('travel', calm.matches ? 0 : Math.round(scrollY));
    for (const name of ['gear', 'dimensions', 'hump']) set(name, state[name].toFixed(3));
    altitude.textContent = (Math.round(state.altitude / 10) * 10).toLocaleString('en-US');
    speed.textContent = Math.round(state.speed);
    document.body.classList.toggle('landed', scrollY > flight.offsetHeight - innerHeight * .6);
  }

  addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
  addEventListener('resize', draw);
  calm.addEventListener('change', draw);
  draw();
}

if (typeof document === 'undefined') module.exports = { FLIGHT, stateAt };
else start();
