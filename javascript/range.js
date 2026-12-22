// A range map as pilots draw it: the departure city in the middle, every other city at its true direction and distance,
// and a ring where the fuel runs out.

const RANGE = 13492; // km, with 416 passengers
const EARTH = 6371;
const CITIES = [
  ['Cairo', 30.12, 31.41], ['London', 51.47, -.46], ['New York', 40.64, -73.78], ['Tokyo', 35.77, 140.39], ['Singapore', 1.36, 103.99],
  ['Sydney', -33.95, 151.18], ['São Paulo', -23.43, -46.47], ['Los Angeles', 33.94, -118.41], ['Cape Town', -33.97, 18.6], ['Delhi', 28.57, 77.1],
];
const FROM = ['Cairo', 'London', 'New York', 'Tokyo', 'Sydney'];
const EDGE = 17500; // km from the middle to the edge of the map

const rad = (d) => (d * Math.PI) / 180;
/** Distance in km and compass direction in radians. */
function route([, lat1, lon1], [, lat2, lon2]) {
  const [a, b, d] = [rad(lat1), rad(lat2), rad(lon2 - lon1)];
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2;
  return { km: 2 * EARTH * Math.asin(Math.sqrt(h)), bearing: Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) };
}

const svg = (tag, attributes = {}, text = '') => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.textContent = text;
  return el;
};
const whole = (km) => (Math.round(km / 10) * 10).toLocaleString('en-US');

export function initRange({ map, buttons, answer }) {
  const r = (km) => (km / EDGE) * 480;
  map.append(svg('circle', { class: 'range__reach', r: r(RANGE) }));
  for (const km of [5000, 10000, 15000]) {
    map.append(svg('circle', { class: 'range__ring', r: r(km) }), svg('text', { class: 'range__scale', x: 0, y: r(km) + 15 }, `${km.toLocaleString('en-US')} km`));
  }
  for (let i = 0; i < 72; i++) {
    const a = rad(i * 5);
    const end = i % 6 ? 492 : 500;
    map.append(svg('line', { class: 'range__tick', x1: Math.sin(a) * 484, y1: -Math.cos(a) * 484, x2: Math.sin(a) * end, y2: -Math.cos(a) * end }));
  }
  ['N', 'E', 'S', 'W'].forEach((name, i) => map.append(svg('text', { class: 'range__compass', x: Math.sin(rad(i * 90)) * 518, y: -Math.cos(rad(i * 90)) * 518 + 7 }, name)));
  const layer = svg('g');
  map.append(layer);

  function fly(name) {
    const home = CITIES.find(([city]) => city === name);
    const others = CITIES.filter((city) => city !== home).map((city) => ({ name: city[0], ...route(home, city) })).sort((a, b) => a.km - b.km);
    layer.replaceChildren();
    others.forEach(({ name: city, km, bearing }, i) => {
      const far = km > RANGE ? ' is-far' : '';
      const [x, y] = [Math.sin(bearing) * r(km), -Math.cos(bearing) * r(km)];
      const path = svg('line', { class: `range__route${far}`, x1: 0, y1: 0, x2: x, y2: y, pathLength: 1 });
      path.style.animationDelay = `${i * 60}ms`;
      const at = { x: x + (x >= 0 ? 13 : -13), 'text-anchor': x >= 0 ? 'start' : 'end' };
      const label = svg('text', { class: `range__city${far}`, y: y + 1, ...at }, city);
      label.append(svg('tspan', { x: at.x, dy: '1.05em' }, `${whole(km)} km`));
      layer.append(path, svg('circle', { class: `range__dot${far}`, cx: x, cy: y, r: 6 }), label);
    });
    layer.append(svg('circle', { class: 'range__home', r: 10 }), svg('text', { class: 'range__city is-home', x: 0, y: -20, 'text-anchor': 'middle' }, name));
    const longest = others.filter(({ km }) => km <= RANGE).at(-1);
    const lost = others.filter(({ km }) => km > RANGE).map(({ name: city }) => city);
    answer.textContent = `The longest of these flights from ${name} is to ${longest.name}: ${whole(longest.km)} km, about ${Math.round(longest.km / 910)} hours at cruising speed.`
      + (lost.length ? ` ${lost.join(' and ')} ${lost.length > 1 ? 'are' : 'is'} too far without a stop.` : ' Every city on this map is within reach.');
    for (const button of buttons.children) button.setAttribute('aria-pressed', button.textContent === name);
  }
  for (const name of FROM) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
    button.addEventListener('click', () => fly(name));
    buttons.append(button);
  }
  fly('Cairo');
}
