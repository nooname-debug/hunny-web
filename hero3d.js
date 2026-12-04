// Three.js hero: a procedurally-built 3D gingerbread cookie, star cookies and snow.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEG = Math.PI / 180;

// ---------- textures ----------
function doughTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + Math.random() * 90 | 0;
    g.fillStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.5})`;
    const r = Math.random() * 2.2 + 0.4;
    g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, r, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.5, 0.5);
  return t;
}
function doughColor() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#B9682C'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {           // soft baked patches
    const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() < 0.5;
    grd.addColorStop(0, dark ? 'rgba(130,62,22,.14)' : 'rgba(225,150,80,.16)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  }
  for (let i = 0; i < 2500; i++) {          // speckles
    g.fillStyle = Math.random() < 0.6 ? 'rgba(110,50,15,.3)' : 'rgba(240,180,110,.3)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.5, 0.5);
  return t;
}
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// ---------- shapes ----------
function gingerbreadShape() {
  const p = new THREE.Path();
  p.moveTo(0, 1.97);
  p.absarc(0, 1.35, 0.62, 90 * DEG, -56 * DEG, true);             // right half of head
  p.quadraticCurveTo(0.45, 0.72, 0.76, 0.70);                       // neck → shoulder
  p.lineTo(1.22, 0.66);
  p.absarc(1.24, 0.40, 0.26, 90 * DEG, -90 * DEG, true);            // arm tip
  p.lineTo(0.80, 0.16);
  p.quadraticCurveTo(0.57, 0.14, 0.58, -0.15);                      // armpit
  p.lineTo(0.64, -0.55);                                            // hip
  p.lineTo(1.122, -1.377);                                          // outer leg
  p.absarc(0.84, -1.48, 0.3, 20 * DEG, -160 * DEG, true);          // foot
  p.quadraticCurveTo(0.22, -0.9, 0, -0.80);                         // inner leg → crotch
  const right = p.getPoints(16);
  const left = right.slice(1, -1).reverse().map(v => new THREE.Vector2(-v.x, v.y));
  return new THREE.Shape([...right, ...left]);
}
function starShape(R = 1, r = 0.5, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) {
    const a = Math.PI / 2 + i * Math.PI / n, rad = i % 2 ? r : R;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return s;
}

function extrude(shape, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.75,
    bevelSegments: 6, curveSegments: 28,
  });
  g.center();
  g.computeBoundingBox();
  return g;
}

// ---------- icing helpers ----------
function tube(points, radius, mat, closed = false) {
  const z = points[0].z;
  const curve = new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(v.x, v.y, 0)), closed);
  const g = new THREE.TubeGeometry(curve, 64, radius, 10, closed);
  g.scale(1, 1, 0.55); // flatten the piping, then sit it on the cookie surface
  const m = new THREE.Mesh(g, mat);
  m.position.z = z;
  return m;
}
const zig = (x0, y0, x1, y1, n, amp, z) => {
  const pts = [];
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  for (let i = 0; i <= n; i++) {
    const t = i / n, o = Math.sin(t * Math.PI * (n / 2)) * amp;
    pts.push(new THREE.Vector3(x0 + dx * t + nx * o, y0 + dy * t + ny * o, z));
  }
  return pts;
};

function makeGingerbread(mats) {
  const group = new THREE.Group();
  const geo = extrude(gingerbreadShape(), 0.32, 0.16);
  group.add(new THREE.Mesh(geo, mats.dough));
  const fz = geo.boundingBox.max.z - 0.02;

  const icing = mats.icing;
  // eyes
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), icing);
    e.position.set(0.2 * s, 1.5, fz); e.scale.z = 0.6; group.add(e);
  }
  // smile
  const smile = [];
  for (let a = 205; a <= 335; a += 10) smile.push(new THREE.Vector3(Math.cos(a * DEG) * 0.3, 1.36 + Math.sin(a * DEG) * 0.26, fz));
  group.add(tube(smile, 0.045, icing));
  // buttons
  for (const y of [0.5, 0.12]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), mats.candy);
    b.position.set(0, y, fz + 0.01); b.scale.z = 0.7; group.add(b);
  }
  // arm + leg squiggles (mirrored)
  for (const s of [-1, 1]) {
    group.add(tube(zig(1.02 * s, 0.64, 1.02 * s, 0.16, 8, 0.075, fz), 0.04, icing));
    group.add(tube(zig(0.52 * s, -1.22, 1.0 * s, -1.06, 8, 0.07, fz), 0.04, icing));
  }
  return group;
}

function makeStar(mats) {
  const group = new THREE.Group();
  const geo = extrude(starShape(1, 0.5), 0.22, 0.12);
  group.add(new THREE.Mesh(geo, mats.dough));
  const top = extrude(starShape(0.86, 0.42), 0.04, 0.05);
  const cap = new THREE.Mesh(top, mats.yellow);
  cap.position.z = geo.boundingBox.max.z - 0.02;
  group.add(cap);
  return group;
}

// ---------- scene ----------
export function start(canvas, state) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  scene.add(new THREE.AmbientLight(0xffe6cc, 0.25));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6b6b, 3.2); rim.position.set(-5, 2, -4); scene.add(rim);
  const gold = new THREE.PointLight(0xffb45c, 18, 20); gold.position.set(-3, -2, 4); scene.add(gold);

  const bump = doughTexture();
  const mats = {
    dough: [
      new THREE.MeshStandardMaterial({ map: doughColor(), roughness: 0.85, bumpMap: bump, bumpScale: 1.6 }),
      new THREE.MeshStandardMaterial({ color: 0x8A4419, roughness: 0.9, bumpMap: bump, bumpScale: 3 }), // toasted edges
    ],
    icing: new THREE.MeshStandardMaterial({ color: 0xFFF7EC, roughness: 0.4 }),
    candy: new THREE.MeshStandardMaterial({ color: 0xD9262E, roughness: 0.3 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xF4C430, roughness: 0.45 }),
  };

  const hero = makeGingerbread(mats);
  scene.add(hero);

  // small floating cookies around
  const floaters = [];
  const spots = [
    [-3.6, 1.8, -3], [3.7, 2.2, -4], [-3.2, -2.1, -2], [3.4, -1.7, -2.5],
    [-1.6, 3.0, -6], [1.8, -3.0, -5], [5.4, 0.3, -7], [-5.6, 0.0, -7],
  ];
  spots.forEach((pos, i) => {
    const m = i % 3 === 1 ? makeGingerbread(mats) : makeStar(mats);
    const s = i % 3 === 1 ? 0.32 : 0.42;
    m.scale.setScalar(s);
    m.position.set(...pos);
    m.userData = { base: new THREE.Vector3(...pos), spin: (Math.random() - 0.5) * 0.8, phase: Math.random() * 6 };
    scene.add(m); floaters.push(m);
  });

  // snow
  const N = 900;
  const pos = new Float32Array(N * 3), speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    speed[i] = 0.3 + Math.random() * 0.7;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    size: 0.07, map: dotTexture(), transparent: true, depthWrite: false, opacity: 0.85, color: 0xfff4e8,
  }));
  scene.add(snow);

  // input
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  let baseZ = 8;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    baseZ = camera.aspect < 0.8 ? 19 : camera.aspect < 1.2 ? 15 : 12.5; // fit the cookie on portrait screens
  }
  addEventListener('resize', resize);
  resize();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  let sp = 0;
  function loop() {
    requestAnimationFrame(loop);
    const r = canvas.getBoundingClientRect();
    if (r.bottom <= 0) return; // hero scrolled away: skip rendering
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    sp += (state.p - sp) * 0.12;
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;

    const idle = reduce ? 0 : 1;
    // the cookie turns a full spin + a bit across the hero scroll, then rushes the camera
    const rush = THREE.MathUtils.smoothstep(sp, 0.72, 1);
    hero.rotation.y = sp * Math.PI * 2.25 + Math.sin(t * 0.6) * 0.18 * idle + mouse.x * 0.5;
    hero.rotation.x = -0.12 + mouse.y * 0.35 + Math.sin(t * 0.8) * 0.04 * idle - rush * 0.5;
    hero.rotation.z = Math.sin(t * 0.5) * 0.05 * idle - sp * 0.25;
    hero.position.y = Math.sin(t * 1.1) * 0.08 * idle + THREE.MathUtils.smoothstep(sp, 0.3, 0.6) * -0.1;
    hero.position.z = rush * (baseZ - 1.2);
    const s = 1 + THREE.MathUtils.smoothstep(sp, 0, 0.4) * 0.15;
    hero.scale.setScalar(s);

    floaters.forEach(m => {
      const u = m.userData;
      m.rotation.y += u.spin * dt * idle;
      m.rotation.x = Math.sin(t * 0.7 + u.phase) * 0.3;
      m.position.y = u.base.y + Math.sin(t * 0.9 + u.phase) * 0.18 * idle - sp * 2.5 * (u.base.z < -4 ? 0.5 : 1);
      m.position.x = u.base.x * (1 + sp * 0.6);
      m.position.z = u.base.z + sp * 3;
    });

    const a = snowGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      a[i * 3 + 1] -= speed[i] * dt * 0.6 * (reduce ? 0.2 : 1);
      a[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.08;
      if (a[i * 3 + 1] < -7) a[i * 3 + 1] = 7;
    }
    snowGeo.attributes.position.needsUpdate = true;
    snow.position.y = sp * 3;

    camera.position.set(mouse.x * -0.6, mouse.y * 0.4, baseZ - sp * 1.5);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  loop();
}
