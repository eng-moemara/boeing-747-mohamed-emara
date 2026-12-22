// One flight behind the page: runway, take-off, climb, cruise and landing. Scrolling is time.
// The sky is CSS; this file draws the aircraft, the airfield and the clouds in front of it.

import { clamp, createView, damp, ease, lerp, orbit, pointer } from './kit.js';
import { createAircraft } from './models/aircraft.js';
import { CanvasTexture, Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, RepeatWrapping, BufferGeometry, BufferAttribute, SRGBColorSpace, Vector3, MeshBasicMaterial } from './vendor/three.js';

// One unit is the height of the aircraft, 19.4 m. `at` is the leg of the flight the pose belongs to.
// az 0 looks at her right side, 1.57 meets her nose; el above 0 looks down.
const FLIGHT = [
  { at: 0, az: 1.571, el: .028, dist: 7.6, x: 0, y: .16, pitch: 0, bank: 0, wheels: 1, alt: 0, speed: 0, roof: 0, metres: 0, kmh: 0 },
  { at: 1, az: .3, el: .045, dist: 6.5, x: 0, y: .12, pitch: 0, bank: 0, wheels: 1, alt: 0, speed: 9, roof: 0, metres: 0, kmh: 290 },
  { at: 1.42, az: .46, el: -.02, dist: 7, x: 0, y: .05, pitch: .19, bank: 0, wheels: 1, alt: .7, speed: 11, roof: 0, metres: 60, kmh: 320 },
  { at: 2, az: .8, el: -.42, dist: 6.7, x: 0, y: 0, pitch: .16, bank: -.16, wheels: 0, alt: 6, speed: 8, roof: 0, metres: 4200, kmh: 560 },
  { at: 2.5, az: .5, el: .5, dist: 6.6, x: 0, y: 0, pitch: .04, bank: 0, wheels: 0, alt: 13, speed: 5, roof: 0, metres: 9500, kmh: 850 },
  { at: 3, az: 0, el: 1.45, dist: 6, x: 0, y: 0, pitch: 0, bank: 0, wheels: 0, alt: 16, speed: 3, roof: 1, metres: 11000, kmh: 910 },
  { at: 4, az: .98, el: .06, dist: 7.2, x: 0, y: -.06, pitch: .055, bank: 0, wheels: 1, alt: 1.5, speed: 8, roof: 0, metres: 90, kmh: 270 },
  { at: 4.6, az: .6, el: .06, dist: 7, x: 0, y: .1, pitch: .03, bank: 0, wheels: 1, alt: 0, speed: 5, roof: 0, metres: 0, kmh: 210 },
];
// top, middle and horizon of the sky, colour of the clouds, of the light and of the grass
const SKY = [
  ['#2b3f70', '#8d90b4', '#f5b795', '#e9c4bd', '#ffd9bd', '#6f7566'],
  ['#3673b8', '#8fb8dc', '#efe0cc', '#ffffff', '#fff3df', '#7f8f62'],
  ['#1c62b4', '#5a9ddb', '#cfe5f3', '#ffffff', '#ffffff', '#7d9468'],
  ['#0e3f88', '#3c83cc', '#a6cfec', '#ffffff', '#ffffff', '#7d9468'],
  ['#2c2a5e', '#b7637e', '#ffb466', '#f0a08c', '#ffc894', '#5e5a4c'],
];

const pose = (s) => {
  let i = 0;
  while (i < FLIGHT.length - 2 && s > FLIGHT[i + 1].at) i++;
  const [a, b] = [FLIGHT[i], FLIGHT[i + 1]];
  const t = ease(clamp((s - a.at) / (b.at - a.at)), .06, .94);
  return Object.fromEntries(Object.keys(a).map((key) => [key, lerp(a[key], b[key], t)]));
};

function cloudTexture(seed) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 256 });
  const ctx = canvas.getContext('2d');
  const r = (k) => Math.abs((Math.sin(seed * 91.7 + k * 47.3) * 43758.5453) % 1);
  const puff = (x, y, size, colour, strength) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, `rgba(${colour},${strength})`);
    g.addColorStop(.55, `rgba(${colour},${strength * .55})`);
    g.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  };
  for (let i = 0; i < 16; i++) puff(80 + r(i) * 352, 168 + r(i + 40) * 20, 44 + r(i + 80) * 32, '196,212,230', .5);
  for (let i = 0; i < 34; i++) { const x = 70 + r(i + 120) * 372; const lift = Math.sin(((x - 70) / 372) * Math.PI); puff(x, 158 - lift * r(i + 160) * 92, 24 + lift * 34 * r(i + 200) + 10, '255,255,255', .62); }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function runwayTexture() {
  const [w, h] = [2048, 512];
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a4f55'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; ctx.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 10, 2); }
  for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(15,16,18,.09)'; ctx.fillRect(Math.random() * w, h * (.36 + Math.random() * .28), 200 + Math.random() * 700, 7); }
  for (let x = 0; x < w; x += 256) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, 0, 3, h); }
  ctx.fillStyle = '#f4f4ee';
  ctx.fillRect(0, 16, w, 9); ctx.fillRect(0, h - 25, w, 9);
  for (let x = 0; x < w; x += 1024) ctx.fillRect(x + 120, h / 2 - 6, 560, 12);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const hexMix = (a, b, t, out, other) => out.set(a).lerp(other.set(b), t);

export function initSky({ canvas, legs, covers, labels, onAir }) {
  const view = createView(canvas, { fov: 30, near: .1, far: 400, look: { wall: '#76808c', floor: '#5f6a75' }, sunColour: '#ffffff', reach: 4.5, sun: 2.4 });
  const { scene, camera, renderer, size, light } = view;
  renderer.localClippingEnabled = true;
  scene.fog = new Fog('#ffffff', 16, 70);

  const plane = createAircraft('MOHAMED EMARA');
  const rig = new Group();
  rig.add(plane);
  scene.add(rig);

  // airfield
  const field = new Group();
  const grass = new Mesh(new PlaneGeometry(500, 300).rotateX(-Math.PI / 2), new MeshStandardMaterial({ roughness: 1, envMapIntensity: .3 }));
  grass.position.y = -.012;
  const asphalt = runwayTexture();
  asphalt.repeat.set(300 / 14, 1);
  const runway = new Mesh(new PlaneGeometry(300, 3.4).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: asphalt, roughness: .92, envMapIntensity: .45 }));
  runway.receiveShadow = grass.receiveShadow = true;
  const lamps = [];
  for (let i = 0; i < 150; i++) for (const z of [-1.82, 1.82]) lamps.push(i * 2 - 150, .02, z);
  const beads = new BufferGeometry();
  beads.setAttribute('position', new BufferAttribute(new Float32Array(lamps), 3));
  const lights = new Points(beads, flatPoints());
  field.add(grass, runway, lights);
  scene.add(field);

  // clouds
  const maps = [1, 2, 3, 4].map(cloudTexture);
  const sheets = maps.map((map) => new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  const clouds = Array.from({ length: 84 }, (_, i) => {
    const r = (k) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
    const cloud = new Mesh(new PlaneGeometry(2, 1), sheets[i % 4]);
    const near = i < 12;
    cloud.home = { x: r(1) * 80 - 40, y: near ? 4 + r(2) * 5 : 11.2 + r(2) * 1.6, z: near ? -5 - r(3) * 16 : r(3) * 64 - 40, size: near ? 2.4 + r(4) * 3 : 4 + r(4) * 5 };
    cloud.renderOrder = i;
    scene.add(cloud);
    return cloud;
  });

  const root = document.documentElement.style;
  const [c1, c2] = [new Color(), new Color()];
  const target = new Vector3();
  const spot = new Vector3();
  const now = { s: 0, travel: 0, metres: 0, kmh: 0 };

  /** Which leg of the flight is in the middle of the screen: 0 to 4.6. */
  function leg() {
    const middle = innerHeight / 2;
    const centres = legs.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    if (covers[0].getBoundingClientRect().top < innerHeight * .1) { // behind the cabin wall she turns towards the landing
      const r = legs[4].getBoundingClientRect();
      return 4 + .6 * clamp((middle - r.top - r.height * .4) / (r.height * .5));
    }
    for (let i = 0; i < 3; i++) if (middle < centres[i + 1]) return i + clamp((middle - centres[i]) / (centres[i + 1] - centres[i]));
    return 3;
  }
  let hidden = false;

  view.onFrame((time, dt) => {
    hidden = covers.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; });
    const goal = leg();
    now.s = Math.abs(goal - now.s) > 1.2 || !view.playing ? goal : damp(now.s, goal, 6, dt);
    const s = now.s;
    const p = pose(s);
    now.travel += p.speed * (view.playing ? dt : 0);

    rig.position.set(0, .5, 0);
    rig.rotation.set(0, 0, 0);
    plane.rotation.set(p.bank + Math.sin(time * .7) * .008 * clamp(p.alt), 0, p.pitch + Math.sin(time * .9) * .005 * clamp(p.alt));
    plane.position.y = p.pitch * .16 * (1 - clamp(p.alt)); // she turns about her main wheels while they touch
    plane.wheels(p.wheels);
    plane.spin(time * 14);
    rig.updateMatrixWorld();
    plane.roof(p.roof);

    field.position.y = -p.alt;
    field.visible = p.alt < 11;
    asphalt.offset.x = (now.travel / 14) % 1;
    lights.position.x = -(now.travel % 2);
    lights.material.opacity = s < .8 ? 1 - s : s > 3.5 ? 1 : 0;
    lights.visible = lights.material.opacity > .02;
    for (const cloud of clouds) {
      const { x, y, z, size: big } = cloud.home;
      cloud.position.set((((x - now.travel * .55 + 40) % 80) + 80) % 80 - 40, y - p.alt + .5, z);
      cloud.scale.setScalar(big);
      cloud.quaternion.copy(camera.quaternion);
      cloud.visible = Math.abs(y - p.alt) < 9 && p.alt > .4 && cloud.position.distanceToSquared(camera.position) > 9;
    }

    const i = Math.min(3, Math.floor(s));
    const t = ease(s - i, .15, .85);
    const [a, b] = [SKY[i], SKY[i + 1]];
    ['--sky-top', '--sky-mid', '--sky-low'].forEach((name, n) => root.setProperty(name, `#${hexMix(a[n], b[n], t, c1, c2).getHexString()}`));
    scene.fog.color.copy(hexMix(a[2], b[2], t, c1, c2));
    for (const sheet of sheets) sheet.color.copy(hexMix(a[3], b[3], t, c1, c2));
    light.color.copy(hexMix(a[4], b[4], t, c1, c2));
    grass.material.color.copy(hexMix(a[5], b[5], t, c1, c2));

    // On a tall screen she flies towards the top of it instead of across it.
    const tall = size.width / size.height < .9;
    const wide = Math.max(1, 1.55 / (size.width / size.height));
    target.set(p.x, .5 + p.y, 0);
    const over = ease(p.el, .9, 1.4);
    orbit(camera, target, {
      az: p.az - (tall ? over * 1.571 : 0) + pointer.x * .14, el: p.el + pointer.y * .05,
      dist: p.dist * (tall ? lerp(1.95, 1.75, over) : wide), up: tall ? lerp(.02, -.11, over) : 0,
    });
    camera.updateMatrixWorld();

    for (const { point, line, box, from, to } of labels) {
      const show = ease(s, from - .28, from) * (1 - ease(s, to, to + .22));
      box.style.opacity = line.style.opacity = show.toFixed(3);
      box.style.visibility = show > .02 ? 'visible' : 'hidden';
      if (show <= .02) continue;
      const r = box.getBoundingClientRect();
      line.style.display = r.width ? '' : 'none'; // small screens leave some labels out
      if (!r.width) continue;
      plane.point(...point, spot).project(camera);
      const [px, py] = [(spot.x * .5 + .5) * size.width, (.5 - spot.y * .5) * size.height];
      const x = clamp(px, r.left, r.right);
      const y = py > r.bottom ? r.bottom : py < r.top ? r.top : (r.top + r.bottom) / 2;
      line.setAttribute('d', `M${px.toFixed(1)} ${py.toFixed(1)}L${(y === (r.top + r.bottom) / 2 ? (px < r.left ? r.left : r.right) : x).toFixed(1)} ${y.toFixed(1)}`);
    }
    // Behind the cabin wall she still flies at cruising height; behind the arrivals board she has parked.
    const air = !hidden ? p : legs[4].getBoundingClientRect().top > 0 ? { metres: 11000, kmh: 910 } : { metres: 0, kmh: 0 };
    now.metres = damp(now.metres, air.metres, 5, dt);
    now.kmh = damp(now.kmh, air.kmh, 5, dt);
    onAir(now);
  });
  view.render = () => { if (!hidden) renderer.render(scene, camera); };
  return { view, highlight: plane.highlight };
}

function flatPoints() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,240,200,.9)'); g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  const material = new PointsMaterial({ map: new CanvasTexture(canvas), size: .16, transparent: true, depthWrite: false, toneMapped: false });
  return material;
}
