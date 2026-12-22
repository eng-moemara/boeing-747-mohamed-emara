// The 747-400 in 3D, measured in tenths of a metre from her real length, span and height, then scaled so her height is 1 unit.
// Windows, stripe and name are worked out in the shader from the position on the skin, so they stay sharp at any size.

import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh,
  mergeGeometries, MeshPhysicalMaterial, Object3D, Plane, RoundedBoxGeometry, Shape, Vector3,
} from '../vendor/three.js';
import { clamp, ease, lathe, lerp, mesh, metal, plastic } from '../kit.js';

const TALL = 194;
const LONG = 707;

/** Straight lines between [x, y] points, with rounded steps. */
const line = (points) => (x) => {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) { const [a, b] = [points[i - 1], points[i]]; return lerp(a[1], b[1], ease(x, a[0], b[0]) * .5 + ((x - a[0]) / (b[0] - a[0])) * .5); }
  }
  return points.at(-1)[1];
};
const top = line([[0, 64], [3, 70], [10, 76], [40, 93], [54, 101], [72, 105.500], [190, 106], [235, 101], [282, 95], [576, 95], [688, 90]]);
const bottom = line([[0, 64], [3, 58], [12, 51], [45, 41], [95, 33], [170, 29], [330, 28], [404, 31], [470, 41], [560, 60], [640, 75], [688, 84]]);
export const wide = (x) => 32.500 * Math.sqrt(1 - (1 - clamp(x / 108)) ** 2.300) * (1 - .93 * ease(x, 405, 705) ** 1.150);

function grid(rows, cols, at) {
  const positions = [];
  const index = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) positions.push(...at(i / rows, j / cols));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j;
    index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const fuselage = () => grid(170, 64, (s, t) => {
  const x = 688 * (s - Math.sin(s * Math.PI * 2) / (Math.PI * 2) * .7);
  const [T, B, w] = [top(x), bottom(x), wide(x)];
  const middle = lerp((T + B) / 2, B + 33, ease(x, 60, 130) * (1 - ease(x, 400, 560)));
  const a = t * Math.PI * 2;
  const c = Math.cos(a);
  const y = middle + (c > 0 ? T - middle : middle - B) * c;
  return [x, y, Math.sin(a) * w * (c > 0 ? 1 - .1 * c * ease(T, 97, 106) : 1)];
});

/** Upper and lower side of a wing section at `u` around the profile, chord 1. */
function foil(u) {
  const back = u < .5;
  const x = back ? 1 - u * 2 : u * 2 - 1;
  const xx = x * x * (3 - 2 * x) * .35 + x * .65;
  const y = 5 * (.2969 * Math.sqrt(xx) - .126 * xx - .3516 * xx ** 2 + .2843 * xx ** 3 - .1036 * xx ** 4);
  return [xx, back ? y : -y * .72];
}

/** A lifting surface through stations of { z, y, lead, chord, thick }. */
function surface(stations, side) {
  const spans = stations.length - 1;
  return grid(spans * 10, 44, (s, t) => {
    const f = s * spans;
    const i = Math.min(spans - 1, Math.floor(f));
    const k = f - i;
    const mix = (key) => lerp(stations[i][key], stations[i + 1][key], k);
    const [cx, cy] = foil(side > 0 ? t : 1 - t);
    return [mix('lead') + cx * mix('chord'), mix('y') + cy * mix('thick') * mix('chord'), side * mix('z')];
  });
}

function namePlate(text) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 2048, height: 160 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.font = '700 132px Hind, Frutiger, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '14px';
  ctx.fillText(text, 1024, 86);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function skin(name) {
  const material = new MeshPhysicalMaterial({ color: '#ffffff', roughness: .3, clearcoat: .8, clearcoatRoughness: .08, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.plate = { value: namePlate(name) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSkin; uniform sampler2D plate; float pane;
        float inBox(vec2 p, vec2 a, vec2 b) { vec2 w = fwidth(p) + .05; vec2 s = smoothstep(a - w, a + w, p) * (1. - smoothstep(b - w, b + w, p)); return s.x * s.y; }`)
      .replace('#include <map_fragment>', `
        vec2 p = vSkin.xy;
        vec3 navy = vec3(.006, .034, .17), gold = vec3(.74, .4, .06);
        float sweep = 47. + 6. * smoothstep(20., 200., p.x) - 7. * smoothstep(150., 420., p.x) + 48. * smoothstep(400., 690., p.x);
        float soft = fwidth(p.y) + .15;
        diffuseColor.rgb = mix(navy, vec3(.9), smoothstep(sweep - soft, sweep + soft, p.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, gold, smoothstep(1.6 + soft, 1.6, abs(p.y - sweep - 3.4)));
        float far = smoothstep(1.2, 3.2, fwidth(p.x));                      // from far away a row of windows is one grey line
        float hole = mix(inBox(vec2(mod(p.x, 5.), 0.), vec2(1.2, -1.), vec2(3.6, 1.)), .48, far);
        pane = hole * max(inBox(p, vec2(14., 64.6), vec2(498., 68.4)), inBox(p, vec2(86., 88.8), vec2(202., 92.4)));
        for (int i = 0; i < 6; i++) {                                         // doors
          vec2 d = i == 0 ? vec2(86., 63.) : i == 1 ? vec2(170., 63.) : i == 2 ? vec2(279., 63.) : i == 3 ? vec2(368., 63.) : i == 4 ? vec2(504., 63.) : vec2(137., 87.);
          vec2 q = abs(p - d) - vec2(4.6, 8.6);
          float edge = abs(max(q.x, q.y));
          float room = step(max(q.x, q.y), .6);
          pane *= 1. - room;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3), smoothstep(.75, .3, edge) * .75);
        }
        float glassLine = smoothstep(92.2, 92.9, p.y) * (1. - smoothstep(98.4, 99.2, p.y)) * smoothstep(39., 40., p.x) * (1. - smoothstep(56., 57., p.x));
        glassLine *= 1. - smoothstep(.5, .2, abs(mod(abs(vSkin.z), 9.) - 4.5));
        pane = max(pane, glassLine);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01, .014, .02), pane);
        vec2 uv = vec2((p.x - 214.) / 208., (p.y - 74.) / 13.5);
        if (vSkin.z < 0.) uv.x = 1. - uv.x;                                  // reads left to right on both sides
        if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) diffuseColor.rgb = mix(diffuseColor.rgb, navy, texture2D(plate, uv).a * step(.5, abs(vSkin.z)));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .06, pane);');
  };
  return material;
}

function finPaint() {
  const material = new MeshPhysicalMaterial({ color: '#fff', roughness: .28, clearcoat: .8 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <map_fragment>', `
      float along = vSkin.x - (vSkin.y - 95.) * .92;
      float w = fwidth(along) + .1;
      diffuseColor.rgb = vec3(.006, .034, .17);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92), smoothstep(566. - w, 566. + w, along) * (1. - smoothstep(588. - w, 588. + w, along)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .4, .06), smoothstep(594. - w, 594. + w, along) * (1. - smoothstep(600. - w, 600. + w, along)));`);
  };
  return material;
}

/** Floor and 416 seats: 23 first, 80 business, 313 economy. The layout is simplified; the numbers are right. */
const CLASSES = { first: [23, 4, 14.5, '#ffc72c'], business: [80, 7, 11.6, '#7cc4f2'], economy: [313, 10, 7.35, '#1d4f9e'] };
function createCabin() {
  const cabin = new Group();
  const floor = 53;
  cabin.add(mesh(grid(60, 2, (s, t) => { const x = 8 + s * 560; return [x, floor, (1 - t * 2) * wide(x) * .97]; }), plastic('#e8edf2', .8)));
  const seat = mergeGeometries([new RoundedBoxGeometry(4.6, 3, 4.2, 2, .7).translate(0, 2.2, 0), new RoundedBoxGeometry(1.5, 8, 4.2, 2, .7).translate(2.6, 5, 0)]);
  const seats = new InstancedMesh(seat, plastic('#ffffff', .55), 416);
  const spot = new Object3D();
  const owner = [];
  let x = 28;
  for (const [name, [count, abreast, pitch]] of Object.entries(CLASSES)) {
    let left = count;
    while (left > 0) {
      const room = wide(x) * .93 * 2;
      const size = name === 'economy' ? 4.75 : name === 'business' ? 6.5 : 7.6;
      const aisles = 10;
      const n = Math.min(left, abreast, Math.max(1, Math.floor((room - aisles) / size)));
      const groups = n >= 10 ? [3, 4, 3] : n >= 7 ? [2, n - 4, 2] : n >= 4 ? [1, n - 2, 1] : [n];
      let z = -(n * size + (groups.length - 1) * aisles / 2) / 2 + size / 2;
      for (const group of groups) {
        for (let i = 0; i < group; i++) {
          spot.position.set(x, floor, z);
          spot.scale.setScalar(name === 'economy' ? 1 : name === 'business' ? 1.28 : 1.6);
          spot.updateMatrix();
          seats.setMatrixAt(owner.length, spot.matrix);
          owner.push(name);
          z += size;
        }
        z += aisles / 2;
      }
      left -= n;
      x += pitch;
    }
    x += 5;
  }
  const colour = new Color();
  /** Colour one class and fade the others; no name colours all three. */
  cabin.highlight = (name) => {
    owner.forEach((cls, i) => seats.setColorAt(i, colour.set(!name || name === cls ? CLASSES[cls][3] : '#c3ccd6')));
    seats.instanceColor.needsUpdate = true;
  };
  cabin.highlight();
  seats.castShadow = seats.receiveShadow = true;
  seats.frustumCulled = false;
  cabin.add(seats);
  return cabin;
}

/** The finished aircraft, nose towards +x. wheels(0..1) lowers the landing gear, spin(angle) turns the fans. */
export function createAircraft(name) {
  const plane = new Group();
  const body = new Group();
  const white = plastic('#dfe5ea', .32, { side: DoubleSide });
  const wingGrey = metal('#c4cbd2', .42, { metalness: .55, side: DoubleSide });
  const chrome = metal('#f1f3f5', .1, { side: DoubleSide });
  const navy = plastic('#123a78', .25, { side: DoubleSide });

  const hull = mesh(fuselage(), skin(name));
  body.add(hull);
  const fairing = mesh(grid(40, 32, (s, t) => { // the bulge where the wing meets the belly
    const x = 160 + s * 270;
    const r = Math.sin(Math.PI * s) ** .55;
    const a = t * Math.PI * 2;
    return [x, 40 + Math.cos(a) * 17 * r, Math.sin(a) * 35.500 * r];
  }), navy);
  body.add(fairing);

  const fans = [];
  for (const side of [-1, 1]) {
    body.add(mesh(surface([
      { z: 18, y: 38, lead: 172, chord: 176, thick: .13 }, { z: 125, y: 50, lead: 268, chord: 100, thick: .1 },
      { z: 300, y: 73, lead: 424, chord: 47, thick: .09 }, { z: 311, y: 77, lead: 437, chord: 40, thick: .08 }, { z: 322, y: 101, lead: 460, chord: 20, thick: .07 },
    ], side), wingGrey));
    body.add(mesh(surface([{ z: 4, y: 80, lead: 588, chord: 94, thick: .1 }, { z: 111, y: 92, lead: 672, chord: 26, thick: .09 }], side), wingGrey));
    for (const z of [128, 176, 232]) { // flap track fairings
      const pod = mesh(new CylinderGeometry(2.600, .6, 44, 14), wingGrey, { x: z === 128 ? 362 : z === 176 ? 388 : 422, y: 44 + (z - 100) * .125, z: side * z, rz: Math.PI / 2 - .05 });
      body.add(pod);
    }
    for (const [x, y, z] of [[204, 21, 117], [288, 32, 208]]) {
      const engine = new Group();
      engine.position.set(x, y, side * z);
      const turned = new Group();
      turned.rotation.z = Math.PI / 2; // lathe axis along the flight direction, intake towards the nose
      turned.add(mesh(lathe([[11.500, 0], [13.200, -3], [14.200, -12], [13.800, -24], [11.800, -33], [11.200, -33], [11.500, -20], [11, -4], [11.500, 0]], 56), white));
      turned.add(mesh(lathe([[11.300, -.5], [11.600, .5], [12.400, .3], [13.300, -3]], 56), chrome));
      turned.add(mesh(lathe([[13.900, -14], [14.350, -14.200], [14.300, -20], [13.850, -20.200]], 56), navy));
      turned.add(mesh(lathe([[9, -30], [8.200, -42], [6, -47], [5.600, -47], [5, -44], [0, -56]], 40), metal('#6d7075', .35)));
      turned.add(mesh(new CylinderGeometry(11.200, 11.200, .5, 40), plastic('#101215', .6), { y: -6 }));
      const fan = new Group();
      for (let i = 0; i < 18; i++) {
        const blade = mesh(new BoxGeometry(2.600, .35, 9.300), metal('#a5abb2', .3), { shadow: false });
        blade.geometry.translate(0, 0, 6.200);
        blade.rotation.set(0, (i / 18) * Math.PI * 2, .6, 'YXZ');
        fan.add(blade);
      }
      fan.add(mesh(lathe([[2.800, 0], [2.200, 2.200], [0, 4]], 24), plastic('#e9ecef', .4)));
      fan.position.y = -4.800;
      turned.add(fan);
      fans.push(fan);
      engine.add(turned);
      const pylon = new Shape();
      pylon.moveTo(8, 11); pylon.lineTo(30, 26); pylon.lineTo(82, 30); pylon.lineTo(60, 14); pylon.lineTo(34, 9); pylon.lineTo(8, 11);
      engine.add(mesh(new ExtrudeGeometry(pylon, { depth: 3, bevelSize: .6, bevelThickness: .6, bevelSegments: 2 }).translate(0, 0, -1.500), white));
      body.add(engine);
    }
  }
  const fin = new Shape();
  fin.moveTo(512, 93); fin.quadraticCurveTo(528, 96, 541, 108); fin.lineTo(646, 189); fin.quadraticCurveTo(651, 194, 658, 194); fin.lineTo(706, 194); fin.lineTo(668, 90); fin.lineTo(512, 93);
  body.add(mesh(new ExtrudeGeometry(fin, { depth: 4, bevelSize: 1.600, bevelThickness: 1.600, bevelSegments: 4 }).translate(0, 0, -2), finPaint()));

  const gear = new Group();
  const rubber = plastic('#17191c', .8);
  const leg = metal('#cfd4d9', .3);
  const wheelGeometry = lathe([[2.600, -2], [5, -2.200], [6.200, -1.400], [6.200, 1.400], [5, 2.200], [2.600, 2]], 28);
  const axle = (x, z, pairs) => {
    gear.add(mesh(new CylinderGeometry(1.500, 1.500, 30, 14), leg, { x, y: 20, z }));
    for (const dx of pairs) for (const dz of [-4.500, 4.500]) {
      gear.add(mesh(wheelGeometry, rubber, { x: x + dx, y: 6.200, z: z + dz, rx: Math.PI / 2 }));
      gear.add(mesh(new CylinderGeometry(2.700, 2.700, 3.600, 20), leg, { x: x + dx, y: 6.200, z: z + dz, rx: Math.PI / 2 }));
    }
  };
  axle(78, 0, [0]);
  for (const [x, z] of [[316, 55], [316, -55], [346, 19], [346, -19]]) axle(x, z, [-7.500, 7.500]);
  body.add(gear);

  const k = 1 / TALL;
  body.scale.setScalar(k);
  body.position.set((LONG / 2) * k, -.5, 0);
  body.rotation.y = Math.PI;
  plane.add(body);
  plane.wheels = (t) => { gear.visible = t > .02; gear.position.y = (1 - t) * 26; gear.scale.setScalar(Math.max(.01, t)); gear.position.x = (1 - t) * 300; };
  plane.spin = (angle) => { for (const fan of fans) fan.rotation.y = angle; };
  plane.wheels(0);

  // The roof can be drawn back from the nose to the back of the cabin: everything above `line` and ahead of `edge` is hidden.
  const line = new Plane();
  const edge = new Plane();
  hull.material.clippingPlanes = [line, edge];
  hull.material.clipIntersection = true;
  const cabin = createCabin();
  body.add(cabin);
  plane.roof = (t) => {
    cabin.visible = t > .001;
    plane.updateMatrixWorld();
    line.set(new Vector3(0, -1, 0), 75 * k - .5).applyMatrix4(plane.matrixWorld);
    edge.set(new Vector3(-1, 0, 0), lerp(1.95, (LONG / 2 - 505) * k, t)).applyMatrix4(plane.matrixWorld);
  };
  plane.highlight = cabin.highlight;
  /** A point on the aircraft, given in tenths of a metre from the nose, the ground and the middle. */
  plane.point = (x, y, z, out) => out.set((LONG / 2 - x) * k, y * k - .5, -z * k).applyMatrix4(plane.matrixWorld);
  plane.roof(0);
  return plane;
}
