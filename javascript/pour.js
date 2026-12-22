// The pour, from top to bottom: an engine opens its cowls, its parts fall into a glass tank and turn to fuel, the fuel
// fills a piece of wing, then an engine blows a contrail that winds down onto the finished aircraft. Scrolling drives all of it.

import { createAircraft } from './models/aircraft.js';
import { createIntake, createTurbofan, createWing, LOOSE_PARTS } from './models/turbofan.js';
import { clamp, contactShadow, createFall, createRibbon, createStage, createStream, createVessel, ease, lerp, liquid, plastic, progress } from './stage.js';
import { CanvasTexture, RepeatWrapping, SphereGeometry, SRGBColorSpace } from './vendor/three.js';

const slot = (name) => document.querySelector(`[data-model="${name}"]`);

/** Her cheatline as cloth: navy with a gold line and a white edge. */
function stripe() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 4 });
  const ctx = canvas.getContext('2d');
  for (const [colour, from, to] of [['#123a78', 0, 128], ['#f6f8fb', 84, 128], ['#d29a35', 90, 104]]) { ctx.fillStyle = colour; ctx.fillRect(from, 0, to - from, 4); }
  const texture = new CanvasTexture(canvas);
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function initPour(canvas, cards) {
  const stage = createStage(canvas, { wall: '#6a727c', floor: '#59636f', sunColour: '#ffffff' });
  const { scene, size, where, pointer } = stage;
  const fuel = liquid('#c98f17', { emissive: '#7a4a00', emissiveIntensity: .28 });
  const vapour = plastic('#ffffff', .75, { emissive: '#dfeaf6', emissiveIntensity: .3, transparent: true, opacity: .82 });

  const engine = createTurbofan();
  stage.place(engine, slot('engine'));
  const tank = createVessel(fuel, { band: '#123a78', handle: '#c08a2c' });
  tank.rotation.x = .1;
  stage.place(tank, slot('tank'));
  const wing = createWing(fuel);
  stage.place(wing, slot('cylinder'));
  const intake = createIntake();
  stage.place(intake, slot('fan'));
  const jug = createVessel(fuel, { band: '#123a78' });
  jug.rotation.x = .16;
  const pool = contactShadow(1.5, .3, .4);
  pool.position.y = -.49;
  stage.place(jug, slot('jug')).add(pool);
  const nozzle = createTurbofan();
  stage.place(nozzle, slot('nozzle'));
  const ribbon = createRibbon(plastic('#ffffff', .35, { map: stripe(), side: 2 }), { radius: .19, width: .1, turns: 2.6 });
  stage.place(ribbon, slot('ribbon'));
  const plane = createAircraft('MOHAMED EMARA');
  stage.place(plane, slot('plane'));

  const parts = createFall(scene, LOOSE_PARTS);
  const puffs = createFall(scene, [{ geometry: new SphereGeometry(.5, 18, 12), material: vapour, count: 60, size: .085 }]);
  const fuelStream = createStream(scene, fuel);
  const fuelThread = createStream(scene, fuel);
  const contrail = createStream(scene, vapour);

  const [hero, band, last] = ['.opener', '.paint', '.cars'].map((s) => document.querySelector(s));
  let pose = { yaw: -.55, pitch: .16, wheels: 0 };
  const now = { ...pose };
  let flick = 0; // 1 just after a chapter change, so the cards dip and come back

  stage.onFrame((time, dt) => {
    const phone = size.width < 760;
    const p = progress(hero);
    const open = ease(p, .04, .62);

    // 1. engine and tank
    slot('engine').style.transform = `translateY(${-open * (phone ? 1 : 6)}svh)`;
    slot('tank').style.transform = `translateY(${-ease(p, .15, .7) * (phone ? 6 : 13)}svh)`;
    engine.open(open);
    engine.spin(time * (1 + open * 5));
    engine.rotation.set(.2 + pointer.sy * .12, .3 * (1 - open) + pointer.sx * .35 + Math.sin(time * .5) * .05, 0);
    const e = where(slot('engine'));
    const t = where(slot('tank'));
    const level = ease(p, .32, .95) * .62;
    tank.fill(level);
    tank.swing(ease(p, .3, .62));
    parts({
      from: { x: e.x, y: e.y - e.height * .42 }, to: { x: t.x, y: t.y - t.height * (.5 - level * .8) }, unit: e.height, time,
      amount: (.16 + .84 * ease(p, .04, .4)) * (1 - .8 * ease(p, .8, 1)), spread: .13 + open * .12, squeeze: .3, visible: t.seen,
    });

    // 2. fuel into the wing, a thread into the jug
    const c = where(slot('cylinder'));
    const j = where(slot('jug'));
    wing.rotation.set(.3 + pointer.sy * .1, -.42 + pointer.sx * .3, 0);
    const neck = { x: c.x - c.height * .11, y: c.y + c.height * .4 };
    fuelStream({ from: { x: t.x, y: t.y - t.height * .49 }, to: neck, grow: ease(p, .5, 1), mouth: t.height * .345, width: t.height * .032, neck: t.height * .95, sway: 5, time, visible: t.seen || c.seen });
    const reached = clamp((c.y + size.height * .62) / (size.height * .85));
    wing.fill(ease(reached, .1, .7));
    intake.rotation.set(0, -.62 + pointer.sx * .2, 0);
    intake.spin(time * 5);
    const through = ease(reached, .42, .85);
    fuelThread({ from: { x: c.x, y: c.y - c.height * .1 }, to: { x: j.x, y: j.y - j.height * .3 }, grow: through, mouth: c.height * .05, width: j.height * .018, neck: 60, sway: 2, time, visible: c.seen || j.seen });
    jug.fill(.06 + .4 * ease(through, .4, 1));

    // 3. an engine blows the contrail
    const arrived = 1 - clamp((band.getBoundingClientRect().top + size.height * .05) / (size.height * .75));
    const landed = clamp(1 - (last.getBoundingClientRect().top - size.height * .02) / (size.height * .62));
    const tip = ease(arrived, 0, .5);
    nozzle.rotation.set(.25, pointer.sx * .3, lerp(.1, .95, tip));
    nozzle.spin(time * 9);
    const n = where(slot('nozzle'));
    const a = nozzle.rotation.z;
    const exit = { x: n.x + Math.sin(a) * n.height * .44, y: n.y - Math.cos(a) * n.height * .44 };
    const q = where(slot('plane'));
    const r = where(slot('ribbon'));
    const blowing = ease(arrived, .36, 1);
    const gone = ease(landed, .5, .88);
    const deck = q.y + q.height * .12;
    contrail({
      from: { x: lerp(exit.x, q.x, gone), y: lerp(exit.y, deck, gone) }, to: { x: q.x, y: deck }, grow: blowing, mouth: n.height * .05 * (1 - gone), width: n.height * .052, neck: 80, sway: 14, time,
      visible: (n.seen || q.seen) && blowing > 0 && gone < .995,
    });
    ribbon.grow(ease(arrived, .48, 1) * (1 - gone));
    ribbon.rotation.y = -time * .55;
    puffs({ from: exit, to: { x: q.x, y: deck }, unit: n.height, time: time * .8, amount: blowing * (1 - gone), spread: .1, squeeze: -.9, visible: r.seen });

    // 4. the finished aircraft
    flick = Math.max(0, flick - dt * 1.7);
    for (const key of ['yaw', 'pitch', 'wheels']) now[key] += (pose[key] - now[key]) * (stage.playing ? 1 - Math.exp(-dt * 3.2) : 1);
    const far = 1 - ease(landed, .1, .85);
    plane.rotation.set(now.pitch + pointer.sy * .1, now.yaw + pointer.sx * .5 - far * .5, Math.sin(time * .6) * .025 - far * .1);
    plane.position.set(-far * 1.4, Math.sin(time * .8) * .03 - far * .25, 0);
    plane.wheels(now.wheels);
    plane.spin(time * 12);
    cards.forEach((card, i) => card.style.setProperty('--open', (ease(landed, .74 + i * .06, .88 + i * .06) * (1 - .75 * Math.sin(flick * Math.PI))).toFixed(3)));
  });

  return {
    stage,
    /** Turn her to another view. */
    pose(next) { pose = next; flick = 1; },
  };
}
