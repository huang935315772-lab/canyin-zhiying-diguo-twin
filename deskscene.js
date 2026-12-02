/* Desktop shell backdrop: the game's OWN 3D world (Blender-modeled HQ + flagship store).
   Designed diorama, not stock footage: logo wall, desks with live chart screens, blinking
   server LEDs, staff on the move. Camera presets per view; grading follows the game clock. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let renderer, scene, camera, raf = null, W = 0, H = 0;
let camPos, camTgt, wantPos, wantTgt, trans = null, t = 0, lastTs = 0;
let hemi, dirLight, storeGlow, leds = [], screenMats = [], walkers = [], nightF = 0, wantNight = 0;
const loader = new GLTFLoader();
const cache = {};
const SHIRTS = [0x5B6B7B, 0x74655A, 0x4E5D50, 0x6E5A6E, 0x54677C, 0x77685C];

function load(name) {
  return new Promise(res => {
    if (cache[name]) return res(cache[name]);
    loader.load('assets/models/' + name + '.glb', g => { cache[name] = g.scene; res(g.scene); }, undefined, () => res(null));
  });
}
async function put(name, x, z, ry, y) {
  const s = await load(name); if (!s) return null;
  const o = s.clone(true);
  o.position.set(x, y || 0, z); o.rotation.y = ry || 0;
  scene.add(o); return o;
}
function chartTexture(seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = '#0C1622'; x.fillRect(0, 0, 256, 160);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
  for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(256, i * 32); x.stroke(); }
  x.strokeStyle = '#F5A83D'; x.lineWidth = 2.5; x.beginPath();
  for (let i = 0; i <= 12; i++) { const px = 8 + i * 20, py = 128 - (40 + Math.sin(i * .8 + seed) * 26 + i * 3.4); i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  x.fillStyle = '#7BC98F'; for (let i = 0; i < 5; i++) x.fillRect(14 + i * 22, 138 - (10 + ((seed * 7 + i * 13) % 22)), 12, 10 + ((seed * 7 + i * 13) % 22));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function textPlate(w, h, draw) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  draw(c.getContext('2d'), c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
  return m;
}
function person(name, shirt) {
  return load(name).then(s => {
    if (!s) return null;
    const o = s.clone(true);
    o.traverse(n => {
      if (n.isMesh && n.material && n.material.name === 'Shirt') { n.material = n.material.clone(); n.material.color.set(shirt); }
    });
    return o;
  });
}
function setPose(o, sit) {
  if (!o) return;
  const ls = o.getObjectByName('LegsSit'), lt = o.getObjectByName('LegsStand');
  if (ls) ls.visible = sit; if (lt) lt.visible = !sit;
}
async function buildHQ() {
  // floor + back wall + logo
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0x4A3A28, roughness: .85 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(2, 0, 0); scene.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(20, 4.4, .3), new THREE.MeshStandardMaterial({ color: 0x14273F, roughness: .9 }));
  wall.position.set(2, 2.2, -5.2); scene.add(wall);
  const logo = textPlate(9, 1.5, (x, w, h) => {
    x.fillStyle = '#F5C86B'; x.font = '800 118px "PingFang SC","Microsoft YaHei",sans-serif'; x.textAlign = 'center';
    x.fillText('星 火 直 营 餐 饮', w / 2, h / 2 + 6);
    x.fillStyle = '#8496AC'; x.font = '600 40px sans-serif'; x.fillText('S P A R K   D I R E C T   C A T E R I N G   ·   H Q', w / 2, h / 2 + 74);
  });
  logo.position.set(2, 2.6, -5.0); scene.add(logo);
  // window with the game's own skyline photo on the right
  const winTex = new THREE.TextureLoader().load('assets/skyline.jpg', tx => { tx.colorSpace = THREE.SRGBColorSpace; });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.6), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(11.8, 2.3, -2); win.rotation.y = -Math.PI / 2.6; scene.add(win);
  // desks with live screens + seated staff
  const spots = [[-2.5, -1.5, .5], [1.5, -1.8, -.4], [5.5, -1.2, .3], [-.5, 2.2, 2.9], [3.8, 2.4, -2.8]];
  for (let i = 0; i < spots.length; i++) {
    const [x, z, ry] = spots[i];
    const d = await put(i === 4 ? 'desk_pro' : 'desk_unit', x, z, ry);
    if (d) d.traverse(n => {
      if (n.isMesh && n.material && n.material.name === 'ScreenMat') {
        n.material = new THREE.MeshBasicMaterial({ map: chartTexture(i * 1.7 + 1) });
        screenMats.push(n.material);
      }
    });
    const p = await person('person', SHIRTS[i % SHIRTS.length]);
    if (p && d) { p.position.set(x + Math.sin(ry) * .55, .02, z + Math.cos(ry) * .55); p.rotation.y = ry + Math.PI; setPose(p, true); scene.add(p); }
  }
  await put('sofa', 8.6, 2.6, -1.2);
  await put('plant', -5.6, -3.4, 0); await put('plant', 9.8, -4.2, 2);
  await put('bookshelf', -6.4, -4.6, .12);
  await put('whiteboard', -4.4, -4.9, .1);
  const rack = await put('server_rack', 7.6, -4.4, -.2);
  if (rack) rack.traverse(n => { if (n.isMesh && /LED/i.test(n.name + (n.material && n.material.name || ''))) { n.material = n.material.clone(); leds.push(n); } });
  const pr = await put('printer', -3.4, -4.2, .4);
  if (pr) pr.traverse(n => { if (n.isMesh && /LED/i.test(n.name)) { n.material = n.material.clone(); leds.push(n); } });
  await put('coffee', 10.6, .8, -1.4);
  await put('cabinet', -7.8, -1, 1.35);
  // walker: ops staffer pacing the aisle
  const w = await person('person', 0x8A6D3B);
  if (w) { setPose(w, false); scene.add(w); walkers.push({ o: w, pts: [[-5, .8], [7.5, .8], [7.5, 3.6], [-5, 3.6]], seg: 0, f: 0, speed: .055 }); }
}
async function buildStore() {
  const CX = -30;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), new THREE.MeshStandardMaterial({ color: 0x54402A, roughness: .8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(CX, -.01, 0); scene.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, .3), new THREE.MeshStandardMaterial({ color: 0x2A1F16, roughness: .95 }));
  wall.position.set(CX, 2.1, -5); scene.add(wall);
  const sign = textPlate(8.4, 1.3, (x, w, h) => {
    x.fillStyle = '#1A120B'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#E8890C'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = '#F5C86B'; x.font = '800 96px "PingFang SC","Microsoft YaHei",sans-serif'; x.textAlign = 'center';
    x.fillText('星火直营餐饮 · 旗舰店', w / 2, h / 2 + 34);
  });
  sign.position.set(CX, 3.1, -4.8); scene.add(sign);
  await put('kitchen', CX - 5.5, -3.4, 0);
  const chef = await person('person_chef', 0xE8E4DA);
  if (chef) { chef.position.set(CX - 5.2, 0, -2.6); chef.rotation.y = .4; setPose(chef, false); scene.add(chef); }
  const tables = [[CX - 1, .5], [CX + 3.4, .3], [CX - .8, 3.4], [CX + 3.6, 3.2]];
  for (const [x, z] of tables) await put('table_set', x, z, Math.random() * 3);
  const guest = await person('person', 0x707A68);
  if (guest) { guest.position.set(CX + 2.6, 0, .9); guest.rotation.y = -1.2; setPose(guest, true); scene.add(guest); }
  await put('plant', CX + 7.6, -3.8, 0); await put('plant', CX - 8.6, 3.8, 1);
  const waiter = await person('person_waiter', 0x37414E);
  if (waiter) { setPose(waiter, false); scene.add(waiter); walkers.push({ o: waiter, pts: [[CX - 3.4, -1.8], [CX + 2.8, 1.8], [CX - 3.4, -1.8], [CX - .2, 3.9]], seg: 0, f: 0, speed: .075 }); }
  storeGlow = new THREE.PointLight(0xFFB35C, 30, 16, 1.6); storeGlow.position.set(CX, 3.4, 0); scene.add(storeGlow);
}
const VIEWS = {
  overview: [[10.5, 6.6, 12.5], [.5, .8, -1]],
  finance: [[4.2, 3.1, 6.8], [-.5, 1, -1.6]],
  hr: [[-7.5, 4.6, 9.5], [0, 1, -2]],
  supply: [[8.5, 5.2, -8.5], [3, .8, -2.5]],
  capital: [[1.5, 2.8, 10.5], [1.5, 1.4, -3.5]],
  founder: [[2, 2.4, 9], [2, 1.6, -4]],
  stores: [[-21.5, 6.8, 11.5], [-30, .8, 0]],
  expand: [[-13, 17, 19], [-13, 0, 0]],
  map: [[-13, 17, 19], [-13, 0, 0]],
};
function animate(ts) {
  raf = requestAnimationFrame(animate);
  const dt = Math.min((ts - lastTs) / 1000 || .016, .05); lastTs = ts; t += dt;
  if (trans) {
    const f = Math.min(1, (ts - trans.start) / trans.dur);
    const e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
    camPos.lerpVectors(trans.p0, trans.p1, e); camTgt.lerpVectors(trans.g0, trans.g1, e);
    if (f >= 1) trans = null;
  }
  camera.position.set(camPos.x + Math.sin(t * .11) * .55, camPos.y + Math.sin(t * .07) * .3, camPos.z);
  camera.lookAt(camTgt);
  for (const w of walkers) {
    const a = w.pts[w.seg], b = w.pts[(w.seg + 1) % w.pts.length];
    w.f += dt * w.speed * 3.2;
    if (w.f >= 1) { w.f = 0; w.seg = (w.seg + 1) % w.pts.length; continue; }
    const x = a[0] + (b[0] - a[0]) * w.f, z = a[1] + (b[1] - a[1]) * w.f;
    w.o.position.set(x, Math.abs(Math.sin(t * 5.2)) * .035, z);
    w.o.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  if ((t * 2 | 0) !== ((t - dt) * 2 | 0)) for (const l of leds) if (l.material.emissive) { l.material.emissiveIntensity = .4 + Math.random() * 1.6; }
  nightF += (wantNight - nightF) * Math.min(1, dt * 1.4);
  if (hemi) { hemi.intensity = .55 - nightF * .34; dirLight.intensity = 1.05 - nightF * .8; dirLight.color.setHSL(.09 + nightF * .52, nightF > .5 ? .35 : .5, .72 - nightF * .12); }
  if (storeGlow) storeGlow.intensity = 22 + nightF * 26;
  renderer.render(scene, camera);
}
async function init(container) {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  container.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0D1828);
  scene.fog = new THREE.Fog(0x0D1828, 30, 62);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = .45;
  camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
  camPos = new THREE.Vector3(...VIEWS.overview[0]); camTgt = new THREE.Vector3(...VIEWS.overview[1]);
  wantPos = camPos.clone(); wantTgt = camTgt.clone();
  camera.position.copy(camPos); camera.lookAt(camTgt);
  hemi = new THREE.HemisphereLight(0xBFD4EA, 0x3A2E20, .55); scene.add(hemi);
  dirLight = new THREE.DirectionalLight(0xFFF2DF, 1.05); dirLight.position.set(8, 14, 7); scene.add(dirLight);
  const size = () => { const r = container.getBoundingClientRect(); W = r.width; H = r.height; renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  await buildHQ(); await buildStore();
  // refresh one screen chart every few seconds: data feels alive
  setInterval(() => { if (screenMats.length) { const m = screenMats[Math.random() * screenMats.length | 0]; m.map = chartTexture(Math.random() * 9); m.needsUpdate = true; } }, 4200);
  raf = requestAnimationFrame(animate);
}
window.DESKSCENE = {
  init,
  setView(v) { const p = VIEWS[v] || VIEWS.overview; wantPos = new THREE.Vector3(...p[0]); wantTgt = new THREE.Vector3(...p[1]); trans = { p0: camPos.clone(), p1: wantPos.clone(), g0: camTgt.clone(), g1: wantTgt.clone(), start: performance.now(), dur: 2300 }; },
  setGrade(bucket) { wantNight = bucket === 'night' ? 1 : bucket === 'dusk' ? .45 : bucket === 'dawn' ? .25 : 0; },
  debug() { return { cam: camera ? camera.position.toArray().map(v => +v.toFixed(1)) : null, want: wantPos ? wantPos.toArray() : null, walkers: walkers.length, leds: leds.length, screens: screenMats.length, kids: scene ? scene.children.length : 0 }; },
};
