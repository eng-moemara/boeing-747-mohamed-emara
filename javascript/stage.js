// The 3D stage behind the whole page. One fixed canvas; one world unit is one screen pixel,
// so a model can sit exactly on top of any element of the page and scroll with it.
// It also holds the pieces the pour is made of: falling parts, a liquid stream, a glass vessel, a ribbon.

import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, LatheGeometry, Lenis, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer,
} from './vendor/three.js';

export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 before `a`, 1 after `b`, smooth in between. */
export const ease = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const FOV = 22;

/** A photo studio to reflect: a big softbox above, strip lights at the sides, a warm floor. */
function studio(renderer, { wall = '#6f6a62', floor = '#5e5445', key = 11, strips = 10 } = {}) {
  const room = new Scene();
  const panel = (colour, power, w, h, x, y, z) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power), side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.add(new Mesh(new BoxGeometry(20, 14, 20), new MeshBasicMaterial({ color: wall, side: BackSide })));
  panel(floor, .7, 20, 20, 0, -6.9, 0);
  panel('#ffffff', key, 7, 4, -2, 6.5, 3);
  panel('#fff4e2', strips, 1.2, 9, -8, 1, 4);
  panel('#eaf2ff', strips * .8, 1.2, 9, 8.5, 1, 2);
  panel('#ffffff', 2.4, 5, 2.4, 3, 2, 9.5);
  panel('#1a1714', 1, 3, 9, -5, 0, 9);  // dark flags give metal its contrast
  panel('#1a1714', 1, 3, 9, 7, 0, 7);
  const maker = new PMREMGenerator(renderer);
  const texture = maker.fromScene(room, .015).texture;
  maker.dispose();
  return texture;
}

export function createStage(canvas, look = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = look.exposure ?? 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = studio(renderer, look);
  scene.environmentIntensity = look.environment ?? .9;
  const camera = new PerspectiveCamera(FOV, 1, 10, 20000);
  const sun = new DirectionalLight(look.sunColour ?? '#fff6e8', look.sun ?? 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.0006;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target, new HemisphereLight('#ffffff', '#a08a6a', .35));

  const size = { width: 1, height: 1 };
  function resize() {
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, size.width < 700 ? 2 : 1.6));
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.position.z = size.height / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();
    const reach = Math.max(size.width, size.height) * .75;
    sun.position.set(-reach * .7, reach * 1.2, reach * 1.3);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: reach * 5 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 1.2;
  }
  addEventListener('resize', resize);
  resize();

  /** Where an element is, in world units. */
  const where = (element) => {
    const r = element.getBoundingClientRect();
    return {
      x: r.left + r.width / 2 - size.width / 2,
      y: size.height / 2 - r.top - r.height / 2,
      width: r.width, height: r.height,
      seen: r.bottom > -size.height * .35 && r.top < size.height * 1.35,
    };
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });

  const placed = [];
  const updates = [];
  const stage = {
    scene, size, where, pointer, renderer,
    playing: true,
    time: 0,
    /** Keep a model on an element. The model is built 1 unit tall. */
    place(model, element) {
      const holder = new Group();
      holder.add(model);
      scene.add(holder);
      placed.push({ holder, element });
      return holder;
    },
    onFrame(update) { updates.push(update); },
  };

  const lenis = new Lenis({ autoRaf: false, lerp: .1, anchors: true });
  stage.lenis = lenis;
  let last = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    lenis.raf(now);
    if (stage.playing) stage.time += dt;
    pointer.sx += (pointer.x - pointer.sx) * .06;
    pointer.sy += (pointer.y - pointer.sy) * .06;
    for (const { holder, element } of placed) {
      const at = where(element);
      holder.visible = at.seen && at.height > 0;
      holder.position.set(at.x, at.y, 0);
      holder.scale.setScalar(at.height || 1);
    }
    for (const update of updates) update(stage.time, dt);
    renderer.render(scene, camera);
  });
  return stage;
}

/** How far a tall section has been scrolled: 0 when its top meets the top of the screen, 1 at its end. */
export function progress(section) {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
}

// --- materials ----------------------------------------------------------------

/** Fine grain for metal, so reflections break up the way they do on a real surface. */
export function grain({ width = 256, height = 256, stretch = 1, contrast = 60, base = 150 } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    let v = Math.random();
    for (let x = 0; x < width; x++) {
      if (x % stretch === 0) v = Math.random();
      const c = base + (v - .5) * contrast;
      image.data.set([c, c, c, 255], (y * width + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

export const metal = (color, roughness = .3, extra = {}) => new MeshStandardMaterial({ color, metalness: 1, roughness, ...extra });
export const plastic = (color, roughness = .5, extra = {}) => new MeshStandardMaterial({ color, metalness: 0, roughness, ...extra });
export const liquid = (color, extra = {}) => new MeshPhysicalMaterial({
  color, roughness: .07, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3, side: DoubleSide, ...extra,
});

/** Clear glass without a second render pass: edges turn solid, the middle stays open. */
export function glass(tint = '#dfe9e6') {
  const material = new MeshPhysicalMaterial({
    color: tint, roughness: .03, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 1.5, side: DoubleSide, depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.6);
      float shine = clamp(dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.45)), 0., 1.);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * .42, rim * .55);
      diffuseColor.a = clamp(.05 + rim * .62 + shine * .5, 0., .9);
      #include <opaque_fragment>`);
  };
  return material;
}

export function mesh(geometry, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, shadow = true } = {}) {
  const object = new Mesh(geometry, material);
  object.position.set(x, y, z);
  object.rotation.set(rx, ry, rz);
  object.scale.setScalar(s);
  object.castShadow = object.receiveShadow = shadow;
  return object;
}

/** A turned part from a list of [radius, height] points. */
export const lathe = (points, segments = 64, start = 0, length = Math.PI * 2) =>
  new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments, start, length);

let shadowTexture;
/** Soft dark pool under an object that stands on something. */
export function contactShadow(width, depth, strength = .5) {
  if (!shadowTexture) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const ctx = canvas.getContext('2d');
    const fade = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(.45, 'rgba(0,0,0,.45)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 256, 256);
    shadowTexture = new CanvasTexture(canvas);
  }
  const material = new MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: strength, depthWrite: false, color: '#1c130a' });
  const pool = new Mesh(new PlaneGeometry(width, depth), material);
  pool.renderOrder = -1;
  return pool;
}

// --- the pour -------------------------------------------------------------------

/**
 * Loose parts that tumble from one point to another and vanish at the bottom.
 * `kinds` is a list of { geometry, material, count, size }.
 */
export function createFall(scene, kinds) {
  const dummy = new Object3D();
  const sets = kinds.map(({ geometry, material, count, size }) => {
    const instanced = new InstancedMesh(geometry, material, count);
    instanced.castShadow = instanced.receiveShadow = true;
    instanced.frustumCulled = false;
    scene.add(instanced);
    const seeds = Array.from({ length: count }, () => Array.from({ length: 7 }, Math.random));
    return { instanced, seeds, size };
  });
  /** amount: 0 none, 1 all. unit: pixels for size 1. */
  return function update({ from, to, amount, unit, time, spread = .5, squeeze = .6, visible = true }) {
    for (const { instanced, seeds, size } of sets) {
      instanced.visible = visible && amount > .002;
      if (!instanced.visible) continue;
      seeds.forEach(([phase, sx, sz, rx, ry, order, scale], i) => {
        const life = (phase + time * (.3 + scale * .1)) % 1;
        const down = life * (.35 + life * .65); // slow at first, then faster
        const wide = Math.sin(Math.min(1, life * 1.5) * Math.PI * .5) * (1 - squeeze * life);
        dummy.position.set(
          lerp(from.x, to.x, down) + (sx - .5) * 2 * spread * unit * wide,
          lerp(from.y, to.y, down),
          (sz - .5) * 1.2 * spread * unit * wide);
        dummy.rotation.set(rx * 6 + time * (rx - .3) * 5, ry * 6 + time * ry * 3, sz * 6);
        const show = order < amount ? ease(life, 0, .1) * (1 - ease(life, .9, 1)) : 0;
        dummy.scale.setScalar(Math.max(.0001, show * size * unit * (.75 + scale * .5)));
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      });
      instanced.instanceMatrix.needsUpdate = true;
    }
  };
}

const RINGS = 150;
const SIDES = 26;

/** A stream of liquid between two points, rebuilt every frame: a funnel at the top, then a cord with beads running down it. */
export function createStream(scene, material) {
  const geometry = new BufferGeometry();
  const positions = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  const index = [];
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = i * (SIDES + 1) + j;
      const b = a + SIDES + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setIndex(index);
  const cord = new Mesh(geometry, material);
  cord.frustumCulled = false;
  cord.castShadow = cord.receiveShadow = true;
  scene.add(cord);

  /** grow: how much of the way down it has come. mouth: radius at the top. neck: length of the funnel. */
  return function update({ from, to, grow, mouth, width, neck = 1, sway = 0, time, visible = true }) {
    const full = from.y - to.y;
    cord.visible = visible && grow > .001 && full > 1;
    if (!cord.visible) return;
    const length = full * grow;
    for (let i = 0; i <= RINGS; i++) {
      const s = (i / RINGS) ** 1.5; // more rings where the funnel bends
      const d = s * length;
      const t = d / full;
      const thin = ease(d, 0, neck);
      let r = lerp(mouth, width, thin ** .62);
      const run = (d - time * 420) / 330;
      const bead = (run - Math.floor(run) - .5) / .085;
      r *= 1 + thin * (.5 * Math.exp(-bead * bead) + .1 * Math.sin(d * .021 - time * 6));
      if (grow < 1) r *= Math.sqrt(clamp((length - d) / (width * 2.4))); // rounded tip while it is still falling
      const drift = sway * Math.sin(d * .0075 - time * 1.4) * Math.sin(Math.PI * t) * thin;
      const cx = lerp(from.x, to.x, ease(t)) + drift;
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2 - Math.PI / 2;
        const fold = 1 + .22 * thin * (1 - thin) * Math.cos(a * 3 + d * .02 - time) + .07 * thin * Math.cos(a * 2 + d * .011 - time * 1.6);
        const o = (i * (SIDES + 1) + j) * 3;
        positions[o] = cx + Math.cos(a) * r * fold;
        positions[o + 1] = from.y - d;
        positions[o + 2] = Math.sin(a) * r * fold;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

/** A glass measuring vessel with a metal band. Call fill(0..1) to raise the liquid, swing(0..1) to bring out the handle. */
export function createVessel(liquidMaterial, { band = '#4a4642', handle = '#b98a3a', tint } = {}) {
  const vessel = new Group();
  const wall = glass(tint);
  vessel.add(mesh(lathe([[.355, .5], [.372, .488], [.36, .47], [.355, -.5]], 72), wall, { shadow: false }));
  vessel.children[0].renderOrder = 3;
  const lip = mesh(new TorusGeometry(.362, .006, 10, 80), wall, { y: .492, rx: Math.PI / 2, shadow: false });
  lip.renderOrder = 3;
  vessel.add(lip);
  const bandMetal = metal(band, .28);
  vessel.add(mesh(lathe([[.362, -.06], [.388, -.055], [.392, 0], [.388, .055], [.362, .06], [.362, -.06]], 80), bandMetal, { y: .02 }));
  const contents = mesh(new CylinderGeometry(.349, .349, 1, 56, 1), liquidMaterial, { shadow: false });
  vessel.add(contents);

  const arm = new Group();
  const brass = metal(handle, .26);
  arm.add(mesh(new CylinderGeometry(.05, .05, .1, 32), brass, { x: -.43, rz: Math.PI / 2 }));
  arm.add(mesh(new CylinderGeometry(.03, .03, .22, 24), brass, { x: -.55, rz: Math.PI / 2 }));
  arm.add(mesh(new CylinderGeometry(.052, .052, .07, 32), brass, { x: -.65, rz: Math.PI / 2 }));
  const lever = new Group();
  lever.position.set(-.65, 0, 0);
  lever.add(mesh(lathe([[0, 0], [.03, 0], [.026, .06], [.034, .3], [.03, .34], [0, .35]], 32), brass, { y: .02 }));
  arm.add(lever);
  arm.position.y = .02;
  vessel.add(arm);

  vessel.fill = (level) => {
    const h = Math.max(.001, level * .8);
    contents.visible = level > .01;
    contents.scale.y = h;
    contents.position.y = -.5 + h / 2;
  };
  vessel.swing = (t) => { arm.visible = t > .01; arm.scale.setScalar(Math.max(.001, t)); lever.rotation.x = (1 - t) * 2.4; };
  vessel.fill(0);
  vessel.swing(0);
  return vessel;
}

/** A flat ribbon wound around a vertical axis, 1 unit tall, widest in the middle. grow(0..1) winds it on from the bottom. */
export function createRibbon(material, { turns = 2.6, radius = .3, width = .1, thickness = .012, steps = 420 } = {}) {
  const across = [[-1, 0], [-.92, 1], [0, 1.4], [.92, 1], [1, 0], [.92, -1], [0, -1.4], [-.92, -1], [-1, 0]];
  const positions = [];
  const spine = [];
  const uvs = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const r = radius * (.28 + .72 * Math.sin(Math.PI * clamp(.12 + t * .8)) ** .8) * (1 + .1 * Math.sin(t * 23));
    const w = width * Math.sin(Math.PI * clamp(.04 + t * .96)) ** .45 * (1 + .18 * Math.sin(t * 17 + 1));
    const tilt = .55 + .35 * Math.sin(t * 9);
    const out = [Math.cos(angle), Math.sin(angle)];
    spine.push([out[0] * r, -.5 + t, out[1] * r]);
    for (const [a, b] of across) {
      const y = -.5 + t + a * w * Math.cos(tilt) * .5 + b * thickness * Math.sin(tilt);
      const e = r + a * w * Math.sin(tilt) * .5 - b * thickness * Math.cos(tilt);
      positions.push(out[0] * e, y, out[1] * e);
      uvs.push((a + 1) / 2, t * turns * 5);
    }
  }
  const n = across.length;
  for (let i = 0; i < steps; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j;
    index.push(a, a + n, a + 1, a + n, a + n + 1, a + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const ribbon = mesh(geometry, material);
  ribbon.frustumCulled = false;
  const drawn = geometry.attributes.position;
  const whole = positions.slice();
  let shown = -1;
  ribbon.grow = (t) => {
    ribbon.visible = t > .005;
    if (!ribbon.visible || t === shown) return;
    shown = t;
    const tip = steps * clamp(t);
    geometry.setDrawRange(0, Math.floor(tip) * (n - 1) * 6);
    for (let i = 0; i <= steps; i++) { // the free end narrows to a point
      const keep = Math.sqrt(clamp((tip - i) / 60));
      for (let j = 0; j < n; j++) for (let q = 0; q < 3; q++) {
        const o = (i * n + j) * 3 + q;
        drawn.array[o] = spine[i][q] + (whole[o] - spine[i][q]) * keep;
      }
    }
    drawn.needsUpdate = true;
  };
  ribbon.grow(0);
  return ribbon;
}

export { CircleGeometry };
