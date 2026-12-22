// A turbofan engine standing on its exhaust, its loose parts, and a cut-open piece of wing that fills with fuel.
// Each model is 1 unit tall and centred on 0.

import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, mergeGeometries,
  Object3D, Path, RoundedBoxGeometry, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from '../vendor/three.js';
import { glass, grain, lathe, mesh, metal, plastic } from '../stage.js';

const scratch = grain({ contrast: 70, base: 170 });
scratch.repeat.set(4, 4);
const titanium = metal('#b9bdc2', .3);
const steel = metal('#dcdfe2', .18);
const dark = metal('#3a3d42', .4);
const copper = metal('#b8773f', .3);
const brass = metal('#c9a04e', .26);
const primer = metal('#8d9a5c', .55, { metalness: .35 });
const casing = metal('#c3c6ca', .38, { roughnessMap: scratch });
const black = plastic('#15181d', .5);

/** White cowl with a navy band and a gold line. v runs from the intake lip to the back edge. */
function cowlPaint() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 8, height: 512 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f6f8'; ctx.fillRect(0, 0, 8, 512);
  ctx.fillStyle = '#123a78'; ctx.fillRect(0, 0, 8, 190);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(0, 198, 8, 9);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
const paintwork = plastic('#ffffff', .24, { map: cowlPaint(), side: DoubleSide, envMapIntensity: 1.1 });
const liner = metal('#8c9298', .5, { side: DoubleSide });

// One fan blade, root at the bottom, twisted along its length.
const bladeGeometry = (() => {
  const shape = new Shape();
  shape.moveTo(-.055, 0);
  shape.bezierCurveTo(-.09, .3, -.12, .65, -.1, 1);
  shape.lineTo(.12, 1);
  shape.bezierCurveTo(.1, .7, .07, .3, .055, 0);
  const geometry = new ExtrudeGeometry(shape, { depth: .014, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, steps: 1, curveSegments: 14 });
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const twist = .5 + p.getY(i) * .75;
    const [x, z] = [p.getX(i), p.getZ(i) + p.getX(i) ** 2 * 2.2];
    p.setXYZ(i, x * Math.cos(twist) - z * Math.sin(twist), p.getY(i), x * Math.sin(twist) + z * Math.cos(twist));
  }
  geometry.computeVertexNormals();
  return geometry;
})();

/** A ring of blades lying flat, axis up. */
function bladeRing(count, inner, outer, material, chord = 1) {
  const ring = new InstancedMesh(bladeGeometry, material, count);
  const dummy = new Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * inner, 0, Math.sin(a) * inner);
    dummy.rotation.set(0, 0, 0);
    dummy.up.set(0, 1, 0);
    dummy.rotation.order = 'YXZ';
    dummy.rotation.y = -a + Math.PI / 2;
    dummy.rotation.x = Math.PI / 2;
    dummy.scale.set(chord * (outer - inner), outer - inner, chord * (outer - inner));
    dummy.updateMatrix();
    ring.setMatrixAt(i, dummy.matrix);
  }
  ring.castShadow = ring.receiveShadow = true;
  return ring;
}

/** The big front fan with its white spiral, axis up. */
function frontFan() {
  const fan = new Group();
  fan.add(bladeRing(30, .075, .305, titanium, .95));
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#23272d'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) ctx[i ? 'lineTo' : 'moveTo'](90 + i * 5.6, 116 - (i / 60) * 100);
  ctx.stroke();
  const swirl = new CanvasTexture(canvas);
  swirl.colorSpace = SRGBColorSpace;
  fan.add(mesh(lathe([[.092, 0], [.088, .035], [.066, .08], [.036, .11], [0, .124]], 64), plastic('#fff', .3, { map: swirl })));
  return fan;
}

const boltGeometry = mergeGeometries([new CylinderGeometry(.3, .3, .24, 6), new CylinderGeometry(.14, .14, 1, 14).translate(0, -.55, 0)]);
const washerGeometry = lathe([[.26, -.05], [.5, -.05], [.5, .05], [.26, .05], [.26, -.05]], 32);
const rivetGeometry = lathe([[0, .3], [.22, .26], [.36, .1], [.38, 0], [.17, -.02], [.17, -.7], [0, -.7]], 18);
const discGeometry = (() => {
  const shape = new Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = i % 4 < 2 ? .5 : .36;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.holes.push(new Path().absarc(0, 0, .17, 0, Math.PI * 2));
  return new ExtrudeGeometry(shape, { depth: .06, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }).translate(0, 0, -.03);
})();

/** What falls out when the cowls open. */
export const LOOSE_PARTS = [
  { geometry: bladeGeometry.clone().translate(0, -.5, 0), material: titanium, count: 20, size: .17 },
  { geometry: discGeometry, material: steel, count: 11, size: .13 },
  { geometry: boltGeometry, material: brass, count: 24, size: .05 },
  { geometry: washerGeometry, material: copper, count: 20, size: .055 },
  { geometry: rivetGeometry, material: steel, count: 34, size: .035 },
];

function core() {
  const group = new Group();
  const add = (...args) => { const m = mesh(...args); group.add(m); return m; };
  const fan = frontFan();
  fan.position.y = .3;
  group.add(fan);
  group.fan = fan;
  add(lathe([[.085, .3], [.15, .24], [.17, .16], [.165, .12]], 64), casing);
  for (let i = 0; i < 6; i++) {               // compressor: rings of small blades between bands
    const y = .1 - i * .042;
    const r = .165 - i * .007;
    const ring = bladeRing(44, r * .72, r, i % 2 ? steel : titanium, .5);
    ring.position.y = y;
    group.add(ring);
    add(new CylinderGeometry(r * .74, r * .74, .036, 40), dark, { y });
    add(new TorusGeometry(r, .006, 8, 64), copper, { y: y + .02, rx: Math.PI / 2 });
  }
  add(lathe([[.12, -.13], [.165, -.15], [.18, -.19], [.18, -.24], [.16, -.28], [.13, -.29]], 64), casing);   // combustor
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    add(new CylinderGeometry(.009, .009, .05, 10), copper, { x: Math.cos(a) * .187, z: Math.sin(a) * .187, y: -.2, rz: Math.cos(a) * 1.1, rx: -Math.sin(a) * 1.1 });
  }
  add(new TorusGeometry(.2, .007, 10, 80), copper, { y: -.185, rx: Math.PI / 2 });
  add(new TorusGeometry(.198, .0055, 10, 80), copper, { y: -.22, rx: Math.PI / 2 });
  add(lathe([[.13, -.29], [.17, -.31], [.172, -.38], [.15, -.42], [.145, -.42], [.16, -.38], [.155, -.31]], 64), dark);
  add(lathe([[.1, -.3], [.095, -.4], [.05, -.47], [0, -.5]], 48), titanium);
  // pipes that wander over the casing
  for (let i = 0; i < 9; i++) {
    const a0 = i * .7;
    const points = Array.from({ length: 7 }, (_, k) => {
      const a = a0 + Math.sin(k * 1.3 + i) * .32;
      const r = .188 - k * .003 + (k % 2) * .008;
      return new Vector3(Math.cos(a) * r, .16 - k * .07, Math.sin(a) * r);
    });
    add(new TubeGeometry(new CatmullRomCurve3(points), 50, .0045 + (i % 3) * .0016, 8), i % 3 ? steel : copper);
  }
  add(new RoundedBoxGeometry(.09, .13, .06, 3, .012), black, { x: .02, y: .02, z: .19 });
  add(new RoundedBoxGeometry(.07, .06, .05, 3, .012), brass, { x: -.08, y: -.07, z: .175 });
  return group;
}

/** Half of the cowl, a half shell from the intake lip to the exhaust. */
function cowl(side) {
  const start = side > 0 ? 0 : Math.PI;
  const half = new Group();
  const outer = [[.345, -.2], [.372, -.05], [.385, .12], [.38, .28], [.365, .4], [.345, .455]];
  half.add(mesh(lathe([...outer].reverse(), 64, start, Math.PI), paintwork));
  half.add(mesh(lathe([[.345, .455], [.33, .478], [.315, .47], [.311, .44], [.318, .4]], 64, start, Math.PI), metal('#eef1f4', .09, { side: DoubleSide })));
  half.add(mesh(lathe([[.318, .4], [.322, .25], [.325, .05], [.315, -.1], [.34, -.2]], 64, start, Math.PI), liner));
  for (let i = 0; i < 4; i++) half.add(mesh(new TorusGeometry(.322, .006, 8, 48, Math.PI), brass, { y: -.12 + i * .13, rx: Math.PI / 2, rz: side > 0 ? -Math.PI / 2 : Math.PI / 2 }));
  return half;
}

/** The whole engine. open(0..1) swings the cowls apart, spin(angle) turns the fan. */
export function createTurbofan() {
  const engine = new Group();
  const inside = core();
  engine.add(inside);
  const cowls = [-1, 1].map((side) => {
    const hinge = new Group();
    const shell = cowl(side);
    hinge.position.y = -.3;
    shell.position.y = .3;
    hinge.add(shell);
    engine.add(hinge);
    return { hinge, side };
  });
  engine.open = (t) => {
    for (const { hinge, side } of cowls) {
      hinge.rotation.z = -side * t * .74;
      hinge.rotation.y = side * t * .5;
      hinge.position.x = side * t * .11;
    }
  };
  engine.spin = (angle) => { inside.fan.rotation.y = angle; };
  return engine;
}

/** The front of an engine facing you: chrome lip, fan and spiral. */
export function createIntake() {
  const intake = new Group();
  const turned = new Group();
  turned.rotation.x = Math.PI / 2;
  const fan = frontFan();
  fan.position.y = .07;
  fan.scale.setScalar(1.07);
  turned.add(fan);
  turned.add(mesh(lathe([[.33, -.12], [.33, .1], [.345, .16], [.375, .19], [.41, .17], [.425, .1], [.43, -.12]], 96), metal('#edf0f3', .08, { side: DoubleSide })));
  turned.add(mesh(lathe([[.43, .02], [.455, -.05], [.468, -.2]], 96), plastic('#123a78', .25, { side: DoubleSide })));
  turned.add(mesh(new CylinderGeometry(.33, .33, .02, 64), black, { y: -.13 }));
  intake.add(turned);
  intake.scale.setScalar(1.06);
  intake.spin = (angle) => { fan.rotation.y = angle; };
  return intake;
}

/** A slice of wing with a clear skin. fill(0..1) raises the fuel between the ribs. */
export function createWing(fuel) {
  const wing = new Group();
  const upper = (x) => .2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4;
  const outline = (size) => {
    const shape = new Shape();
    const c = 1.75;
    for (let i = 0; i <= 40; i++) { const x = (1 - Math.cos((i / 40) * Math.PI)) / 2; shape[i ? 'lineTo' : 'moveTo']((x - .42) * c * size, (upper(x) * 1.08 + .05 * Math.sin(Math.PI * x)) * c * size); }
    for (let i = 40; i >= 0; i--) { const x = (1 - Math.cos((i / 40) * Math.PI)) / 2; shape.lineTo((x - .42) * c * size, (-upper(x) * .82 + .05 * Math.sin(Math.PI * x)) * c * size); }
    return shape;
  };
  const skin = mesh(new ExtrudeGeometry(outline(1), { depth: 1, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.5), glass('#dfeaf4'), { shadow: false });
  skin.renderOrder = 3;
  wing.add(skin);
  for (let i = 0; i < 3; i++) { // the front end stays open, so the fuel shows
    const rib = outline(.985);
    [[-.47, .1], [-.2, .125], [.08, .11], [.33, .075], [.55, .045]].forEach(([x, r]) => rib.holes.push(new Path().absarc(x, .045 + (x < 0 ? .015 : 0), r, 0, Math.PI * 2)));
    wing.add(mesh(new ExtrudeGeometry(rib, { depth: .022, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -.5 + i * .326), primer));
  }
  for (const [x, h] of [[-.42, .33], [.3, .25]]) wing.add(mesh(new BoxGeometry(.022, h, 1), titanium, { x, y: .04 }));
  const level = { value: 0 };
  const inside = fuel.clone();
  inside.onBeforeCompile = (shader) => {
    shader.uniforms.level = level;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform float level;').replace('#include <map_fragment>', 'if (vHigh > level) discard;');
  };
  wing.add(mesh(new ExtrudeGeometry(outline(.965), { depth: .96, bevelEnabled: false }).translate(0, 0, -.48), inside, { shadow: false }));
  const top = mesh(new BoxGeometry(1, .002, .955), fuel, { shadow: false });
  wing.add(top);
  // filler neck on the top skin
  wing.add(mesh(lathe([[.05, 0], [.05, .1], [.085, .125], [.085, .14], [.075, .14], [.04, .1], [.04, 0]], 48), brass, { x: -.12, y: .29 }));
  wing.fill = (t) => {
    const y = -.2 + t * .36;
    level.value = y;
    top.visible = t > .03;
    const half = Math.sqrt(Math.max(0, 1 - ((y - .045) / .27) ** 2));
    top.scale.x = Math.max(.01, half * 1.36);
    top.position.set(-.02 + (1 - half) * .05, y, 0);
  };
  wing.fill(0);
  return wing;
}
