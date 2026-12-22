// Neutral tools for the 3D scenes: small maths, a view on a canvas, studio reflections and materials.
// Nothing here decides how the page looks or moves; that is up to each scene.

import {
  BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, HemisphereLight, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  RepeatWrapping, Scene, Vector2, WebGLRenderer,
} from './vendor/three.js';

export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 before `a`, 1 after `b`, smooth in between. */
export const ease = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Moves `from` towards `to` by the same share per second, whatever the frame rate. */
export const damp = (from, to, speed, dt) => lerp(from, to, 1 - Math.exp(-speed * dt));

/** Something for metal and glass to reflect: a softbox above, strip lights at the sides, dark flags for contrast. */
function studio(renderer, { wall = '#6f6a62', floor = '#5e5445', key = 11, strips = 10 } = {}) {
  const room = new Scene();
  const panel = (colour, power, w, h, x, y, z) => {
    const board = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power), side: DoubleSide }));
    board.position.set(x, y, z);
    board.lookAt(0, 0, 0);
    room.add(board);
  };
  room.add(new Mesh(new BoxGeometry(20, 14, 20), new MeshBasicMaterial({ color: wall, side: BackSide })));
  panel(floor, .7, 20, 20, 0, -6.9, 0);
  panel('#ffffff', key, 7, 4, -2, 6.5, 3);
  panel('#fff4e2', strips, 1.2, 9, -8, 1, 4);
  panel('#eaf2ff', strips * .8, 1.2, 9, 8.5, 1, 2);
  panel('#ffffff', 2.4, 5, 2.4, 3, 2, 9.5);
  panel('#1a1714', 1, 3, 9, -5, 0, 9);
  panel('#1a1714', 1, 3, 9, 7, 0, 7);
  const maker = new PMREMGenerator(renderer);
  const texture = maker.fromScene(room, .015).texture;
  maker.dispose();
  return texture;
}

/**
 * A scene on a canvas, drawn only while the canvas is on screen.
 *   onFrame(fn)   fn(time, dt) before every picture
 *   render        replace to draw in another way
 *   playing       false freezes time; the picture still follows scrolling
 */
export function createView(canvas, { fov = 30, near = .1, far = 1000, alpha = true, look, exposure = 1, environment = .9, sun = 2.2, sunColour = '#fff6e8', reach = 8, density = 1.6 } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = studio(renderer, look);
  scene.environmentIntensity = environment;
  const camera = new PerspectiveCamera(fov, 1, near, far);
  const light = new DirectionalLight(sunColour, sun);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -.0005;
  light.shadow.radius = 4;
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: .1, far: reach * 6 });
  light.position.set(-reach * .8, reach * 1.6, reach * 1.3);
  const sky = new HemisphereLight('#ffffff', '#a08a6a', .35);
  scene.add(light, light.target, sky);

  const size = { width: 1, height: 1, phone: false };
  function resize() {
    size.width = canvas.clientWidth || 1;
    size.height = canvas.clientHeight || 1;
    size.phone = size.width < 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio, size.phone ? 2 : density));
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const updates = [];
  const view = {
    renderer, scene, camera, size, light, sky, time: 0, playing: true,
    onFrame(update) { updates.push(update); },
    render() { renderer.render(scene, camera); },
  };
  let last = 0;
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, .05); // the first frame can be stamped before `last`
    last = now;
    if (view.playing) view.time += dt;
    for (const update of updates) update(view.time, dt);
    view.render();
  };
  new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  }, { rootMargin: '10%' }).observe(canvas);
  return view;
}

/** Pointer position from -0.5 to 0.5 across the window. */
export const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });

/** Points the camera at `target` from an angle around it, then slides the picture by a share of the distance. */
export function orbit(camera, target, { az, el, dist, right = 0, up = 0 }) {
  camera.position.set(
    target.x + Math.sin(az) * Math.cos(el) * dist,
    target.y + Math.sin(el) * dist,
    target.z + Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(target);
  camera.translateX(-right * dist);
  camera.translateY(-up * dist);
}

/** Blend two plain objects of numbers. */
export const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, lerp(a[key], b[key], t)]));

/** The state at `position` in a list of stops, resting a little at each one. */
export function between(stops, position, rest = .18) {
  const p = clamp(position, 0, stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  return mix(stops[i], stops[i + 1], ease(p - i, rest, 1 - rest));
}

// --- materials and shapes -------------------------------------------------------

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
/** A flat colour that matches the same colour in CSS exactly. */
export const flat = (color, extra = {}) => new MeshBasicMaterial({ color, toneMapped: false, ...extra });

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
  const pool = new Mesh(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: strength, depthWrite: false }));
  pool.renderOrder = 1;
  return pool;
}
