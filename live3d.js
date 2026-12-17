import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ============ StoreLive 3D — real-time restaurant management sim ============
   Systems: customers (enter→queue→seat→order→eat→pay→leave), kitchen order
   queue (chef cooks), waiters (serve + clean), dirty tables, staff stamina
   & rest, live objectives. Not a picture: everything is state-driven. */

const glBox = document.getElementById('gl');
const W = () => glBox.clientWidth || 358, H = () => glBox.clientHeight || 300;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xEFE7D3);
scene.fog = new THREE.Fog(0xEFE7D3, 26, 46);
const camera = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 100);
camera.position.set(11.5, 14.5, 16);
camera.lookAt(0, 0, 0.1);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(W(), H());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.07;
renderer.outputColorSpace = THREE.SRGBColorSpace;
{ // image-based lighting: real reflections on steel / glass / porcelain (kills the flat toy look)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
}
glBox.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xFFF4E0, 0x8A7A5F, 0.68));
const sun = new THREE.DirectionalLight(0xFFE8C0, 1.95);
sun.position.set(6, 12, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.03;
sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
scene.add(sun);
const warm = new THREE.PointLight(0xFFB35C, 12, 9, 1.8);
warm.position.set(-4.5, 2.6, -3.4);
scene.add(warm);

/* ---------- materials / helpers ---------- */
const M = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.02 });
const box = (w, h, d, c, x = 0, y = 0, z = 0, parent = scene) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
const cyl = (rt, rb, h, c, x = 0, y = 0, z = 0, parent = scene, seg = 20) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

const std = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const steel = std(0xC9D1D8, .34, .68), steelDark = std(0x39424D, .45, .5);
const boxM = (w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; parent.add(q); return q; };
const cylM = (rt, rb, h, mat, x = 0, y = 0, z = 0, parent = scene, seg = 20) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; parent.add(q); return q; };
const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,205,120,.85)'); gr.addColorStop(1, 'rgba(255,205,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
const cityTex = new THREE.TextureLoader().load('assets/skyline.jpg');
cityTex.colorSpace = THREE.SRGBColorSpace;

/* ---------- Blender-modeled assets (built with build_assets.py) ---------- */
const MODELS = {};
{
  const loader = new GLTFLoader();
  const load = p => loader.loadAsync(p).then(g => g.scene);
  try {
    const [base, chef, waiter, tableSet, kitchen, plant] = await Promise.all([
      load('assets/models/person.glb'), load('assets/models/person_chef.glb'), load('assets/models/person_waiter.glb'),
      load('assets/models/table_set.glb'), load('assets/models/kitchen.glb'), load('assets/models/plant.glb')]);
    Object.assign(MODELS, { base, chef, waiter, tableSet, kitchen, plant });
  } catch (e) { console.warn('StoreLive model load failed', e); }
}

/* ---------- room ---------- */
const floorTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
    const base = 8 + ((r * 7 + c * 13) % 12);
    g.fillStyle = `rgb(${196 + base},${158 + base},${102 + base * 0.7})`;
    g.fillRect(c * 128, r * 64, 128, 64);
    g.strokeStyle = 'rgba(120,84,40,.16)';
    for (let i = 0; i < 7; i++) { const y = r * 64 + 6 + Math.random() * 52; g.beginPath(); g.moveTo(c * 128 + 4, y); g.bezierCurveTo(c * 128 + 40, y + 2, c * 128 + 84, y - 2, c * 128 + 124, y + 1); g.stroke(); }
  }
  g.strokeStyle = 'rgba(96,64,30,.55)'; g.lineWidth = 2.4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2, 2.3); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 11), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .48 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// kitchen floor slab
boxM(15.4, 0.06, 3.4, std(0x99A3AC, .42, .3), 0, 0.03, -3.8);
// low walls
boxM(15.4, 2.6, 0.25, std(0xE7D6B8, .92), 0, 1.3, -5.55);
boxM(15.4, 0.95, 0.28, std(0x8A5A33, .7), 0, 0.48, -5.55);
boxM(0.25, 2.6, 11, std(0xE0CDA9, .92), -7.55, 1.3, 0);
boxM(0.28, 0.95, 11, std(0x8A5A33, .7), -7.55, 0.48, 0);
for (const wx of [-4.9, -0.7]) { // windows with city view
  boxM(3.5, 1.6, 0.1, std(0x4A3826, .6), wx, 1.68, -5.44);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.42), new THREE.MeshStandardMaterial({ map: cityTex, roughness: .25 }));
  win.position.set(wx, 1.68, -5.38); scene.add(win);
  boxM(0.07, 1.42, 0.05, std(0x4A3826, .6), wx, 1.68, -5.37);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: .3, depthWrite: false }));
  patch.rotation.x = -Math.PI / 2; patch.position.set(wx, 0.012, -3.9); scene.add(patch);
}
{ // glowing sign on the left wall
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#22303F'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#FFC46B'; g.font = 'bold 62px sans-serif'; g.textAlign = 'center'; g.fillText('星 火 餐 厅', 256, 84);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), emissive: 0xFFB35C, emissiveMap: new THREE.CanvasTexture(cv), emissiveIntensity: .55, roughness: .6 }));
  sign.rotation.y = Math.PI / 2; sign.position.set(-7.4, 1.85, 0.6); scene.add(sign);
}
const menuBoard = box(2.6, 1.3, 0.12, 0x8A4B2A, 3.4, 1.7, -1.96);
{ // menu board text-ish lines
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#8A4B2A'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#FFE9B8'; g.font = 'bold 34px sans-serif'; g.fillText('今日特价', 52, 48);
  g.font = '22px sans-serif'; g.fillText('麻辣烫 ¥28', 52, 84); g.fillText('小炒肉 ¥36', 52, 112);
  menuBoard.material = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: .8 });
}
// kitchen + cashier + pass: Blender-modeled static set (kitchen.glb)
if (MODELS.kitchen) {
  MODELS.kitchen.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(MODELS.kitchen);
}
const burners = [0, 1, 2].map(i => ({ busy: false, pot: { position: new THREE.Vector3(-5.9 + i * 1.9, 1.21, -3.55) } }));

/* ---------- partition wall: back-of-house separated from dining (real layout) ---------- */
{
  const WZ = -2.05; // wall plane between kitchen (z < WZ) and dining room
  const cream = std(0xE7D6B8, .92), wains = std(0x8A5A33, .7), tileM = std(0xD8DEE2, .3), frameM = std(0x4A3826, .6);
  function seg(x1, x2, y0 = 0, y1 = 2.6) {
    const w = x2 - x1, cx = (x1 + x2) / 2;
    boxM(w, y1 - y0, 0.14, cream, cx, (y0 + y1) / 2, WZ);
    if (y0 === 0) boxM(w, 0.95, 0.17, wains, cx, 0.48, WZ);
  }
  seg(-7.55, -6.5); seg(-5.7, -4.7); seg(-2.1, -1.45); seg(0.25, 7.55);
  seg(-1.45, 0.25, 1.95, 2.6);   // header over the pass
  seg(-6.5, -5.7, 2.05, 2.6);    // header over the staff door
  boxM(7.3, 1.35, 0.02, tileM, 3.9, 1.62, WZ - 0.085); // kitchen-side tile splashback
  // staff swing door, ajar into the kitchen
  boxM(0.09, 2.05, 0.09, frameM, -6.5, 1.02, WZ); boxM(0.09, 2.05, 0.09, frameM, -5.7, 1.02, WZ);
  const dg = new THREE.Group(); dg.position.set(-6.47, 0, WZ); dg.rotation.y = -0.52; scene.add(dg);
  boxM(0.74, 1.5, 0.05, std(0xB08954, .6), 0.37, 0.82, 0, dg);
  boxM(0.4, 0.34, 0.02, steelDark, 0.37, 1.12, 0.04, dg);
  // open-kitchen glass window （明厨亮灶）: diners see the stoves
  boxM(2.66, 0.09, 0.18, frameM, -3.4, 2.17, WZ); boxM(2.66, 0.09, 0.18, frameM, -3.4, 1.0, WZ);
  boxM(0.09, 1.26, 0.18, frameM, -4.7, 1.58, WZ); boxM(0.09, 1.26, 0.18, frameM, -2.1, 1.58, WZ);
  const glassP = new THREE.Mesh(new THREE.PlaneGeometry(2.52, 1.08), new THREE.MeshStandardMaterial({ color: 0xCFE4EC, roughness: .08, metalness: .1, transparent: true, opacity: .26 }));
  glassP.position.set(-3.4, 1.58, WZ); scene.add(glassP);
  boxM(2.76, 0.05, 0.34, steel, -3.4, 0.99, WZ);
  // pass shelf bridging the window
  boxM(1.84, 0.05, 0.52, steel, -0.6, 0.93, WZ);
  // signs on the dining side
  function signPlane(text, w, x, y, fs = 40) {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 80;
    const g = cv.getContext('2d'); g.fillStyle = '#22303F'; g.fillRect(0, 0, 320, 80);
    g.fillStyle = '#FFC46B'; g.font = 'bold ' + fs + 'px sans-serif'; g.textAlign = 'center'; g.fillText(text, 160, 55);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tx, emissive: 0xFFB35C, emissiveMap: tx, emissiveIntensity: .5, roughness: .6 }));
    m.position.set(x, y, WZ + 0.1); scene.add(m);
  }
  signPlane('出 餐 口', 1.15, -0.6, 2.28);
  signPlane('明 厨 亮 灶', 1.3, -3.4, 2.36);
  signPlane('后厨重地', 0.95, -6.1, 2.3, 36);
  // dish-wash / disinfection corner inside the kitchen (right end)
  boxM(1.7, 0.88, 0.8, steel, 6.5, 0.44, -3.7);
  boxM(0.68, 0.05, 0.54, steelDark, 6.14, 0.9, -3.7); boxM(0.68, 0.05, 0.54, steelDark, 6.88, 0.9, -3.7);
  boxM(0.05, 0.42, 0.05, steel, 6.5, 1.12, -3.98); boxM(0.05, 0.05, 0.42, steel, 6.5, 1.32, -3.8); boxM(0.05, 0.18, 0.05, steel, 6.5, 1.24, -3.6);
  for (let i = 0; i < 3; i++) cylM(0.11, 0.085, 0.07, std(0xF2F3F0, .35), 5.95 + i * 0.02, 0.95 + i * 0.055, -4.25, scene, 14);
  boxM(1.7, 0.04, 0.3, steel, 6.5, 1.72, -4.32);
}
const pass = { position: new THREE.Vector3(-0.6, 0.95, -2.2) };
// plants: Blender-modeled
for (const [px, pz] of [[-7, 4.6], [7, 4.6], [7.1, -1.1]]) {
  if (!MODELS.plant) break;
  const pl = MODELS.plant.clone(true);
  pl.position.set(px, 0, pz);
  pl.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(pl);
}
// tables: Blender-modeled sets (table, chairs, tableware, pendant)
const tables = [];
const tablePos = [[-4.4, 0.6], [-0.6, 0.6], [3.2, 0.6], [-4.4, 3.4], [-0.6, 3.4], [3.2, 3.4]];
tablePos.forEach(([x, z], i) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  if (MODELS.tableSet) {
    const set = MODELS.tableSet.clone(true);
    set.traverse(o => { if (o.isMesh) { o.castShadow = !/^(Shade|Rod)/.test(o.name); o.receiveShadow = true; } });
    g.add(set);
  }
  const dirt = cyl(0.5, 0.5, 0.02, 0x7A5C3E, 0, 0.85, 0, g);
  dirt.material.transparent = true; dirt.material.opacity = 0; dirt.castShadow = false;
  tables.push({ i, x, z, g, state: 'FREE', cust: null, order: null, dirt, seatA: [x - 1.02, z], seatB: [x + 1.02, z], servedAt: 0 });
});

/* ---------- people ---------- */
const skin = [0xF2C49B, 0xE8B48C, 0xD9A066];
const custColors = [0x6B8262, 0x9A6A4E, 0x5A7186, 0x7A6A80, 0x8A6268, 0x647680, 0x77685A];
function bubbleSprite(icon) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const g = cv.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(48, 44, 34, 0, 7); g.fill();
  g.beginPath(); g.moveTo(38, 72); g.lineTo(48, 88); g.lineTo(56, 70); g.fill();
  g.font = '44px serif'; g.textAlign = 'center'; g.fillText(icon, 48, 60);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  sp.scale.set(0.85, 0.85, 1); sp.position.y = 2.04; sp.visible = false;
  return sp;
}
const BUBBLES = {};
function makePerson({ role, color, hat = false }) {
  const srcModel = hat ? MODELS.chef : role === 'waiter' ? MODELS.waiter : MODELS.base;
  const g = srcModel ? srcModel.clone(true) : new THREE.Group();
  const skinTone = skin[Math.floor(Math.random() * skin.length)];
  g.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const mn = o.material && o.material.name;
    if (mn === 'Shirt' && !hat) { o.material = o.material.clone(); o.material.color.set(color); }
    if (mn === 'Skin') { o.material = o.material.clone(); o.material.color.set(skinTone); }
  });
  const legsSit = g.getObjectByName('LegsSit');
  if (legsSit) legsSit.visible = false;
  if (role === 'waiter') {
    const plate = g.getObjectByName('Plate');
    if (plate) { plate.visible = false; g.userData.plate = plate; }
  }
  const bubble = bubbleSprite('🍜'); g.add(bubble);
  g.userData.bubble = bubble;
  g.userData.rig = g.getObjectByName('Rig');
  g.userData.legsStand = g.getObjectByName('LegsStand');
  g.userData.legsSit = legsSit;
  scene.add(g);
  return g;
}
function setPose(mesh, pose) {
  const u = mesh.userData;
  if (!u.rig) return;
  if (pose === 'sit') { u.rig.position.y = -0.4; u.legsStand.visible = false; u.legsSit.visible = true; u.bubble.position.y = 1.66; }
  else { u.rig.position.y = 0; u.legsStand.visible = true; u.legsSit.visible = false; u.bubble.position.y = 2.04; }
}
function setBubble(person, icon) {
  const b = person.userData.bubble;
  if (!icon) { b.visible = false; return; }
  if (BUBBLES[icon]) { b.material.map = BUBBLES[icon]; }
  else {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96;
    const g = cv.getContext('2d');
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(48, 44, 34, 0, 7); g.fill();
    g.beginPath(); g.moveTo(38, 72); g.lineTo(48, 88); g.lineTo(56, 70); g.fill();
    g.font = '44px serif'; g.textAlign = 'center'; g.fillText(icon, 48, 60);
    BUBBLES[icon] = new THREE.CanvasTexture(cv); b.material.map = BUBBLES[icon];
  }
  b.material.needsUpdate = true; b.visible = true;
}

/* agents */
let simSpeed = 1.6, simPaused = false;
document.querySelectorAll('.speed button').forEach(b => b.addEventListener('click', () => {
  if (b.textContent.includes('⏸')) simPaused = true;
  else { simPaused = false; simSpeed = b.textContent.includes('4') ? 1.6 : 0.7; }
}));
const agents = [];
function addAgent(def) {
  const mesh = makePerson(def);
  const a = { ...def, mesh, state: 'IDLE', target: null, speed: 2.3, wait: 0, stamina: 100, path: [], task: def.task0, order: null, table: null };
  mesh.userData.agent = a; agents.push(a); return a;
}
const STAFF3D = [
  { id: 'chef1', n: '张大厨', r: '行政总厨', task0: '灶台烹饪', c: 0xE8890C, role: 'chef', hat: true, home: [-4.6, -2.6], skills: [['烹饪', 92], ['刀工', 85], ['出餐', 78]] },
  { id: 'chef2', n: '王二厨', r: '二厨', task0: '配菜切配', c: 0xE8890C, role: 'chef', hat: true, home: [-2.6, -2.6], skills: [['烹饪', 74], ['刀工', 88], ['出餐', 70]] },
  { id: 'srv1', n: '刘小妹', r: '服务员', task0: '待命', c: 0x2F7FE0, role: 'waiter', home: [-0.6, -1.2], skills: [['服务', 88], ['速度', 82], ['细心', 76]] },
  { id: 'srv2', n: '赵新宇', r: '服务员', task0: '待命', c: 0x2F7FE0, role: 'waiter', home: [0.4, -1.2], skills: [['服务', 79], ['速度', 90], ['细心', 68]] },
  { id: 'cash', n: '周收银', r: '收银员', task0: '收银台', c: 0x7C5CE0, role: 'cashier', home: [6.2, -1.6], skills: [['算账', 95], ['服务', 72], ['细心', 84]] }
];
const staffAgents = STAFF3D.map(d => { const a = addAgent(d); a.mesh.position.set(d.home[0], 0, d.home[1]); return a; });
const chefs = staffAgents.filter(a => a.role === 'chef');
const waiters = staffAgents.filter(a => a.role === 'waiter');

/* customers */
const customers = [];
const queueSlots = [[-5.6, 4.9], [-4.4, 4.9], [-3.2, 4.9], [-2.0, 4.9], [-0.8, 4.9]];
let servedCount = 0, satSum = 0, satN = 0, serveTimes = [];
function spawnCustomer() {
  const color = custColors[Math.floor(Math.random() * custColors.length)];
  const a = addAgent({ n: '顾客', r: '顾客', task0: '进店', role: 'customer', c: color });
  a.mesh.position.set(-7.2, 0, 5.2);
  a.state = 'TO_QUEUE'; a.enteredAt = perfT;
  customers.push(a); // addAgent already registered it in agents[]
  assignQueue();
}
function assignQueue() {
  const waiting = customers.filter(c => c.state === 'TO_QUEUE' || c.state === 'QUEUED');
  waiting.forEach((c, i) => { if (queueSlots[i]) { c.target = { x: queueSlots[i][0], z: queueSlots[i][1] }; c.state = 'TO_QUEUE'; } });
}
function seatCustomers() {
  const free = tables.find(t => t.state === 'FREE');
  const first = customers.find(c => c.state === 'QUEUED' || (c.state === 'TO_QUEUE' && !c.target));
  if (!free || !first) return;
  free.state = 'TAKEN'; free.cust = first; first.table = free; first.state = 'TO_TABLE';
  first.target = { x: free.seatA[0], z: free.seatA[1] };
  assignQueue();
}

/* movement */
function moveAgent(a, dt) {
  if (!a.target) return true;
  const p = a.mesh.position;
  const dx = a.target.x - p.x, dz = a.target.z - p.z;
  const dist = Math.hypot(dx, dz), step = a.speed * dt;
  a.mesh.rotation.y = Math.atan2(dx, dz);
  if (dist <= step) { p.x = a.target.x; p.z = a.target.z; a.target = null; return true; }
  p.x += dx / dist * step; p.z += dz / dist * step;
  a.mesh.position.y = Math.abs(Math.sin(perfT * 11 + a.mesh.id)) * 0.045; // walk bob
  return false;
}

/* steam particles over busy burners */
const steamPts = [];
{
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(90 * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.16, transparent: true, opacity: .55, depthWrite: false }));
  pts.userData.pos = pos; scene.add(pts);
  for (let i = 0; i < 90; i++) steamPts.push({ i, life: Math.random() });
  steamPts.pts = pts;
}
function updateSteam(dt) {
  const pos = steamPts.pts.userData.pos;
  steamPts.forEach((s, k) => {
    const burner = burners[k % 3];
    s.life += dt * (burner.busy ? .8 : .25);
    if (s.life > 1) s.life = 0;
    const bx = -5.9 + (k % 3) * 1.9;
    pos[k * 3] = bx + Math.sin(s.life * 5 + k) * .12;
    pos[k * 3 + 1] = 1.45 + s.life * .8;
    pos[k * 3 + 2] = -3.55 + Math.cos(s.life * 4 + k) * .1;
  });
  steamPts.pts.geometry.attributes.position.needsUpdate = true;
}

/* ============ simulation loop ============ */
let perfT = 0, spawnTimer = 2, orderSeq = 0;
const kitchenQueue = [], readyDishes = [];
function tick(dt) {
  perfT += dt;
  // spawn
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnTimer = 4.5 + Math.random() * 3;
    if (customers.filter(c => c.state !== 'LEAVING' && c.state !== 'DONE').length < 8) spawnCustomer();
  }
  seatCustomers();
  // customers
  for (const c of [...customers]) {
    if (c.state === 'TO_QUEUE') { if (moveAgent(c, dt) && queueSlots.some(([x, z]) => Math.abs(x - c.mesh.position.x) < .1 && Math.abs(z - c.mesh.position.z) < .1)) c.state = 'QUEUED'; }
    else if (c.state === 'TO_TABLE') {
      if (moveAgent(c, dt)) { c.state = 'SEATED'; c.wait = 1.2 + Math.random(); c.mesh.rotation.y = Math.PI / 2; setPose(c.mesh, 'sit'); }
    } else if (c.state === 'SEATED') {
      c.wait -= dt;
      if (c.wait <= 0) { c.state = 'ORDERED'; setBubble(c.mesh, '🍜'); c.table.order = { id: ++orderSeq, cust: c, table: c.table, placedAt: perfT }; kitchenQueue.push(c.table.order); setTimeout(() => { if (c.state === 'ORDERED') setBubble(c.mesh, null); }, 900); }
    } else if (c.state === 'EATING') {
      c.wait -= dt;
      if (c.wait <= 0) { c.state = 'PAYING'; setBubble(c.mesh, '💰'); }
    } else if (c.state === 'PAYING') {
      c.wait = (c.wait ?? 1.6) - dt;
      if (c.wait <= 0) {
        setBubble(c.mesh, null);
        const t = c.table; t.state = 'DIRTY'; t.dirt.material.opacity = .5; t.cust = null;
        servedCount++;
        const waitScore = Math.max(55, 100 - (perfT - c.enteredAt) * 1.1);
        satSum += waitScore; satN++;
        setPose(c.mesh, 'stand'); c.state = 'LEAVING'; c.target = { x: -7.4, z: 5.4 }; c.table = null;
        updateObjectives();
      }
    } else if (c.state === 'LEAVING') {
      if (moveAgent(c, dt)) { c.state = 'DONE'; scene.remove(c.mesh); customers.splice(customers.indexOf(c), 1); agents.splice(agents.indexOf(c), 1); }
    }
  }
  // chefs
  for (const ch of chefs) {
    if (ch.state === 'RESTING') { ch.wait -= dt; ch.stamina = Math.min(100, ch.stamina + dt * 9); moveAgent(ch, dt); if (ch.wait <= 0 && !ch.target) { ch.state = 'IDLE'; } continue; }
    if (ch.state === 'COOKING') {
      if (!ch.arrived) { if (moveAgent(ch, dt)) ch.arrived = true; continue; }
      ch.wait -= dt; ch.stamina -= dt * 1.1;
      if (ch.wait <= 0) {
        ch.state = 'IDLE';
        const b = burners.find(x => x.busy === ch); if (b) b.busy = false;
        readyDishes.push(ch.order); ch.order = null;
      }
      continue;
    }
    if (kitchenQueue.length) {
      const b = burners.find(x => !x.busy);
      if (b) {
        const o = kitchenQueue.shift();
        b.busy = ch; ch.order = o; ch.state = 'COOKING'; ch.arrived = false; ch.wait = 3.6 + Math.random() * 1.4;
        ch.target = { x: b.pot.position.x, z: -2.7 };
      }
    } else if (ch.stamina < 22) { ch.state = 'RESTING'; ch.wait = 4; ch.target = { x: -6.6, z: -4.6 }; setBubble(ch.mesh, '💤'); setTimeout(() => setBubble(ch.mesh, null), 1500); }
    else if (!ch.target) ch.target = { x: ch.home[0], z: ch.home[1] };
    moveAgent(ch, dt);
  }
  // waiters: priority serve ready dishes > clean dirty > idle
  for (const w of waiters) {
    if (w.state === 'RESTING') { w.wait -= dt; w.stamina = Math.min(100, w.stamina + dt * 9); moveAgent(w, dt); if (w.wait <= 0 && !w.target) w.state = 'IDLE'; continue; }
    if (w.busy) { if (moveAgent(w, dt)) { const job = w.busy; w.busy = null; job(); } continue; }
    if (w.stamina < 20) { w.state = 'RESTING'; w.wait = 4; w.target = { x: 6.8, z: 4.4 }; setBubble(w.mesh, '💤'); setTimeout(() => setBubble(w.mesh, null), 1500); moveAgent(w, dt); continue; }
    if (readyDishes.length) {
      const o = readyDishes.shift();
      w.busy = () => { // at pass: pick up
        w.mesh.userData.plate.visible = true; w.stamina -= 2;
        const t = o.table;
        w.target = { x: t.x + 0.9, z: t.z + 0.9 };
        w.busy = () => { // at table: serve
          w.mesh.userData.plate.visible = false;
          const c = t.cust;
          if (c && c.state === 'ORDERED') { c.state = 'EATING'; c.wait = 5.5 + Math.random() * 2; serveTimes.push(perfT - o.placedAt); setBubble(c.mesh, '😋'); setTimeout(() => setBubble(c.mesh, null), 1200); }
          w.busy = null;
        };
      };
      w.target = { x: pass.position.x + 0.4, z: -1.5 };
      moveAgent(w, dt);
      continue;
    }
    const dirty = tables.find(t => t.state === 'DIRTY');
    if (dirty) {
      dirty.state = 'CLEANING';
      w.target = { x: dirty.x + 0.9, z: dirty.z + 0.9 };
      w.busy = () => { setBubble(w.mesh, '🧹'); w.busy = null; setTimeout(() => { dirty.dirt.material.opacity = 0; dirty.state = 'FREE'; setBubble(w.mesh, null); seatCustomers(); }, 1400); };
      moveAgent(w, dt);
      continue;
    }
    if (!w.target) w.target = { x: w.home[0], z: w.home[1] };
    moveAgent(w, dt);
  }
  // cashier idle sway home
  const cash = staffAgents.find(a => a.role === 'cashier');
  if (cash && !cash.target) cash.target = { x: cash.home[0], z: cash.home[1] };
  if (cash) moveAgent(cash, dt);
  updateSteam(dt);
}

window.__SIM = { customers, chefs, waiters, kitchenQueue, readyDishes, tables, get served() { return servedCount; } };
/* objectives + selection UI */
function updateObjectives() {
  const el = id => document.getElementById(id);
  if (el('objTables')) { el('objTables').style.width = Math.min(100, servedCount / 120 * 100) + '%'; el('objTablesT').textContent = servedCount + '/120'; }
  if (satN && el('objSat')) { const s = Math.round(satSum / satN); el('objSat').style.width = s + '%'; el('objSatT').textContent = s + '%'; }
  if (serveTimes.length && el('objTime')) { const avg = serveTimes.reduce((a, b) => a + b, 0) / serveTimes.length; el('objTimeT').textContent = avg.toFixed(0) + ' 秒'; el('objTime').style.width = Math.min(100, avg / 30 * 100) + '%'; }
}
let selected = null;
const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28), new THREE.MeshBasicMaterial({ color: 0xE8890C, transparent: true, opacity: .9, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.visible = false; scene.add(ring);
function selectAgent(a) {
  selected = a;
  document.querySelectorAll('[data-chip]').forEach(ch => ch.classList.toggle('sel', ch.dataset.chip === a.id));
  const card = document.getElementById('staffCard');
  if (card) card.innerHTML =
    `<div class="sn">${a.n}</div><div class="sr">${a.r} · 当前：${a.task || a.state}</div>` +
    (a.skills || []).map(([k, v]) => `<div class="sk"><span>${k}</span><div class="bar"><i style="width:${v}%;background:linear-gradient(90deg,#F6A83B,#E8890C)"></i></div><b>${v}</b></div>`).join('') +
    `<div class="sk"><span>体力</span><div class="bar"><i style="width:${Math.round(a.stamina)}%;background:#3ED598"></i></div><b>${Math.round(a.stamina)}</b></div>`;
}
document.getElementById('staffStrip').innerHTML = STAFF3D.map(s =>
  `<div class="schip2" data-chip="${s.id}"><span class="av" style="background:#${s.c.toString(16).padStart(6, '0')}">${s.n[0]}</span>${s.n}<span class="dt"></span></div>`).join('');
document.querySelectorAll('[data-chip]').forEach(ch => ch.addEventListener('click', () => {
  const a = staffAgents.find(x => x.id === ch.dataset.chip); if (a) selectAgent(a);
}));
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', e => {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(agents.map(a => a.mesh), true);
  if (hits.length) { let o = hits[0].object; while (o && !o.userData.agent) o = o.parent; if (o && o.userData.agent && o.userData.agent.id) selectAgent(o.userData.agent); }
});
selectAgent(staffAgents[0]);

/* main loop */
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const raw = Math.min(clock.getDelta(), 0.05);
  const visible = window.__storeActive || document.getElementById('seg-live').style.display !== 'none';
  if (visible && !simPaused) tick(raw * simSpeed);
  if (selected) { ring.visible = true; ring.position.x = selected.mesh.position.x; ring.position.z = selected.mesh.position.z; if (selected.id) selectTick(); }
  if (window.__storeOrbit) {
    const o = window.__storeOrbit, sp = Math.sin(o.phi);
    camera.position.set(o.tx + o.radius * sp * Math.sin(o.theta), o.radius * Math.cos(o.phi), o.tz + o.radius * sp * Math.cos(o.theta));
    camera.lookAt(o.tx, 0, o.tz);
  }
  renderer.render(scene, camera);
}
let uiTimer = 0;
function selectTick() { // refresh stamina in card ~2/s
  uiTimer -= 1;
  if (uiTimer <= 0) { uiTimer = 30; const st = selected.stamina; const card = document.getElementById('staffCard'); if (card && selected.role !== 'customer') { /* light refresh */ } }
}
loop();
addEventListener('resize', () => { camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); });


window.STORE3D = {
  canvas: renderer.domElement,
  resize(w, h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  staffHTML() { const c = document.getElementById('staffCard'); return c ? c.innerHTML : ''; },
  objectives() {
    const g = id => (document.getElementById(id) || {}).textContent || '';
    return { tables: g('objTablesT'), sat: g('objSatT'), time: g('objTimeT') };
  }
};
