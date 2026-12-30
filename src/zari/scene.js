// Gilded Trousseau: the zari thread, a 3D gold ribbon with stitches that traces
// the bridal border around the hero photograph. Decorative only: every word on
// the page is HTML. Mounts into [data-zari], adds html.vx-zari-on on success.
// Build: esbuild src/zari/scene.js --bundle --minify --format=iife --outfile=js/zari-scene.min.js
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const GOLD = 0xb38728;
const CHAMPAGNE = 0xfcf6ba;

function frameCurve(w, h, r, waves) {
  // Rounded rectangle with a scalloped wave, like the zari border of a lehenga.
  const pts = [];
  const seg = 320;
  const corners = [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
    [w / 2 - r, -h / 2 + r, (3 * Math.PI) / 2],
  ];
  // Trace the perimeter as four quarter arcs and four straight runs.
  for (let i = 0; i < seg; i++) {
    const t = i / seg;
    const s = t * 4;
    const k = Math.floor(s);
    const f = s - k;
    const [cx, cy, a0] = corners[k % 4];
    const a = a0 + f * (Math.PI / 2);
    let x = cx + Math.cos(a) * r;
    let y = cy + Math.sin(a) * r;
    // Scallop: a gentle wave pushed outward along the normal.
    const wave = Math.sin(t * Math.PI * 2 * waves) * 0.022;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    x += nx * wave;
    y += ny * wave;
    pts.push(new THREE.Vector3(x, y, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

function mount(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vx-zari-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 7.4);

  const key = new THREE.DirectionalLight(0xfcf6ba, 1.6);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.PointLight(GOLD, 14, 14);
  rim.position.set(-3, -2, 3);
  scene.add(rim);

  const group = new THREE.Group();
  scene.add(group);

  const curve = frameCurve(3.2, 4.4, 0.55, 12);
  const thread = new THREE.TubeGeometry(curve, 900, 0.035, 10, true);
  const gold = new THREE.MeshStandardMaterial({
    color: GOLD,
    metalness: 1,
    roughness: 0.22,
    emissive: 0x3a2706,
    emissiveIntensity: 0.25,
  });
  group.add(new THREE.Mesh(thread, gold));

  // Stitches: small champagne beads along the thread, the tiny marks of the embroidery.
  const stitchCount = 120;
  const stitchGeo = new THREE.CapsuleGeometry(0.014, 0.07, 3, 6);
  const stitchMat = new THREE.MeshStandardMaterial({ color: CHAMPAGNE, metalness: 1, roughness: 0.3 });
  const stitches = new THREE.InstancedMesh(stitchGeo, stitchMat, stitchCount);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < stitchCount; i++) {
    const t = i / stitchCount;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    q.setFromUnitVectors(up, tan.normalize());
    const off = new THREE.Vector3(0, 0, 0.06);
    m.compose(p.clone().add(off), q, new THREE.Vector3(1, 1, 1));
    stitches.setMatrixAt(i, m);
  }
  group.add(stitches);

  // Second, quieter thread inside the frame: a thin echo line.
  const inner = frameCurve(2.7, 3.9, 0.45, 8);
  const innerGeo = new THREE.TubeGeometry(inner, 600, 0.008, 6, true);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x8a6a1c, metalness: 1, roughness: 0.4 });
  group.add(new THREE.Mesh(innerGeo, innerMat));

  let w = 1;
  let h = 1;
  function resize() {
    const r = host.getBoundingClientRect();
    w = Math.max(1, Math.floor(r.width));
    h = Math.max(1, Math.floor(r.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Visible world size at the frame's depth (z = 0).
    const dist = camera.position.z;
    const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    // Frame: about 76% of the height on desktop, and never wider than 90% of the width.
    const s = Math.min(0.78, (0.9 * visW) / 3.2);
    group.scale.setScalar(s);
    // Wide screens: sit the frame right of the headline. Narrow screens: centred.
    const wide = w / h >= 1.1;
    group.userData.baseX = wide ? visW * 0.27 : 0;
  }
  resize();
  window.addEventListener('resize', resize);

  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  });

  let progress = 0;
  function onScroll() {
    const r = host.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    // 0 when the host sits at the bottom of the viewport, 1 when it has scrolled past the top.
    progress = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let visible = true;
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0 })
    : null;
  if (io) io.observe(host);

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    tiltX += (pointerY * 0.18 - tiltX) * Math.min(1, dt * 4);
    tiltY += (pointerX * 0.28 - tiltY) * Math.min(1, dt * 4);
    group.rotation.y = tiltY + (progress - 0.5) * 1.1 + Math.sin(t * 0.4) * 0.05;
    group.rotation.x = tiltX + (progress - 0.5) * 0.25;
    group.rotation.z = Math.sin(t * 0.25) * 0.02;
    group.position.x = group.userData.baseX || 0;
    group.position.y = Math.sin(t * 0.6) * 0.06;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { renderer };
}

function start() {
  const host = document.querySelector('[data-zari]');
  if (!host) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // static frame stays in CSS
  try {
    const test = document.createElement('canvas');
    if (!(test.getContext('webgl2') || test.getContext('webgl'))) return;
    mount(host);
    document.documentElement.classList.add('vx-zari-on');
  } catch (err) {
    // WebGL unavailable: the static CSS frame remains.
    if (window.console) console.warn('Zari scene unavailable', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
