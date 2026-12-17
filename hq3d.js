// Tycoon UI prototype — HQ 3D v2 (realism pass): headquarters office to a real company floor plan.
// Textured materials, detailed furniture, proportioned people, skyline backdrop, ACES tone mapping.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const glBox = document.getElementById('hqgl');
const W = () => glBox.clientWidth, H = () => glBox.clientHeight;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xD9D6CF);
scene.fog = new THREE.Fog(0xD9D6CF, 46, 78);
const camera = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 140);
camera.position.set(-13.8, 13.8, 18.2);
camera.lookAt(0, 0, 0.2);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(W(), H());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
glBox.appendChild(renderer.domElement);
{ // image-based lighting for the modeled assets (steel / glass / screens)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
}

/* ---------- Blender-modeled assets ---------- */
const MODELS = {};
{
  const loader = new GLTFLoader();
  const defs = { person: 'person.glb', desk: 'desk_unit.glb', deskPro: 'desk_pro.glb', chair: 'chair_office.glb', plant: 'plant.glb', printer: 'printer.glb', sofa: 'sofa.glb', coffee: 'coffee.glb', server: 'server_rack.glb', shelf: 'bookshelf.glb', cabinet: 'cabinet.glb', projector: 'projector.glb', whiteboard: 'whiteboard.glb', snack: 'snack.glb', purifier: 'purifier.glb' };
  await Promise.all(Object.entries(defs).map(async ([k, f]) => {
    try { MODELS[k] = (await loader.loadAsync('assets/models/' + f)).scene; } catch (e) { console.warn('hq model failed', f, e); }
  }));
}
function cloneModel(srcM) {
  const g = srcM ? srcM.clone(true) : new THREE.Group();
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function registerLeds(g) {
  if (!window.__leds) window.__leds = [];
  g.traverse(o => { if (o.isMesh && o.name.includes('LED')) { o.material = o.material.clone(); o.castShadow = false; window.__leds.push(o); } });
}

scene.add(new THREE.HemisphereLight(0xffffff, 0xAEB9C2, 0.58));
const sun = new THREE.DirectionalLight(0xFFEFD2, 2.3);
sun.position.set(9, 17, -9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -17; sun.shadow.camera.right = 17; sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
sun.shadow.radius = 4;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xDCE9FF, 0.4);
fill.position.set(-10, 12, 14);
scene.add(fill);
const warm = new THREE.PointLight(0xFFD9A0, 12, 12, 1.8);
warm.position.set(-7.2, 2.6, 5.4);
scene.add(warm);

/* ---------- procedural textures ---------- */
function cnv(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const woodTex = cnv(256, 256, (g, w, h) => {
  g.fillStyle = '#A97C50'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = `rgba(${90 + Math.random() * 40},${58 + Math.random() * 26},${26 + Math.random() * 16},${0.16 + Math.random() * 0.2})`;
    g.lineWidth = 1 + Math.random() * 2.4; g.beginPath();
    const y = Math.random() * h; g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + 5 - Math.random() * 10, w * 0.7, y + 5 - Math.random() * 10, w, y);
    g.stroke();
  }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
const darkWoodTex = woodTex.clone();
const carpetTex = cnv(256, 256, (g, w, h) => {
  g.fillStyle = '#B9BDC2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(${100 + Math.random() * 60},${105 + Math.random() * 60},${112 + Math.random() * 60},${Math.random() * 0.13})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
  }
  g.strokeStyle = 'rgba(96,104,112,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
});
carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping; carpetTex.repeat.set(9, 6.2);
const marbleTex = cnv(256, 256, (g, w, h) => {
  g.fillStyle = '#E8E6E1'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 15; i++) {
    g.strokeStyle = `rgba(150,152,158,${0.1 + Math.random() * 0.16})`; g.lineWidth = 0.8 + Math.random() * 1.6;
    g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y);
    while (y < h) { x += (Math.random() - 0.5) * 26; y += 18 + Math.random() * 22; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = 'rgba(120,122,128,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
});
marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping; marbleTex.repeat.set(4, 2);
function screenTex(kind) {
  return cnv(160, 100, (g, w, h) => {
    g.fillStyle = '#131E2B'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1E3049'; g.fillRect(0, 0, w, 13);
    g.fillStyle = '#FF6B5E'; g.beginPath(); g.arc(9, 6.5, 3, 0, 7); g.fill();
    g.fillStyle = '#FFC44D'; g.beginPath(); g.arc(20, 6.5, 3, 0, 7); g.fill();
    g.fillStyle = '#39D98A'; g.beginPath(); g.arc(31, 6.5, 3, 0, 7); g.fill();
    if (kind === 'sheet') {
      g.strokeStyle = 'rgba(140,170,200,.4)'; g.lineWidth = 0.6;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
        g.strokeRect(7 + c * 29, 20 + r * 11, 29, 11);
        g.fillStyle = `rgba(190,215,240,${0.35 + Math.random() * 0.5})`;
        g.fillRect(10 + c * 29, 24 + r * 11, 8 + Math.random() * 14, 3);
      }
      g.fillStyle = 'rgba(232,137,12,.85)'; g.fillRect(7, 20, 29, 11);
    } else if (kind === 'chart') {
      const cols = ['#E8890C', '#2F7FE0', '#1F9D66', '#7C5CE0', '#DE4B39', '#149FB8'];
      cols.forEach((c, i) => { const bh = 18 + Math.random() * 44; g.fillStyle = c; g.fillRect(12 + i * 24, 88 - bh, 15, bh); });
      g.strokeStyle = '#FFD9A0'; g.lineWidth = 1.6; g.beginPath();
      let y = 60; for (let x = 10; x <= 150; x += 14) { y -= (Math.random() - 0.4) * 12; g.lineTo(x, Math.max(22, y)); } g.stroke();
    } else {
      for (let r = 0; r < 8; r++) { g.fillStyle = `rgba(185,205,228,${0.3 + Math.random() * 0.45})`; g.fillRect(10, 21 + r * 9.5, 60 + Math.random() * 80, 3.4); }
      g.fillStyle = '#E8890C'; g.fillRect(10, 21, 52, 5);
    }
  });
}
const SCR = [screenTex('sheet'), screenTex('chart'), screenTex('doc')];
const skylineTex = cnv(1024, 256, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#A8CBE4'); grad.addColorStop(0.7, '#D9EAF4'); grad.addColorStop(1, '#EDF4F8');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,244,200,.9)'; g.beginPath(); g.arc(830, 52, 26, 0, 7); g.fill();
  let x = -10;
  while (x < w) {
    const bw = 40 + Math.random() * 80, bh = 90 + Math.random() * 130;
    g.fillStyle = `rgba(${96 + Math.random() * 30},${118 + Math.random() * 26},${142 + Math.random() * 24},.92)`;
    g.fillRect(x, h - bh, bw, bh);
    g.fillStyle = 'rgba(255,246,190,.75)';
    for (let wy = h - bh + 8; wy < h - 10; wy += 13) for (let wx = x + 5; wx < x + bw - 7; wx += 11)
      if (Math.random() > 0.45) g.fillRect(wx, wy, 5, 6);
    x += bw + 4 + Math.random() * 14;
  }
});
function boardTex() {
  return cnv(256, 160, (g, w, h) => {
    g.fillStyle = '#FDFDFB'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2F4A66'; g.lineWidth = 2;
    g.strokeRect(96, 10, 64, 24);
    g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 48); g.moveTo(54, 48); g.lineTo(202, 48); g.stroke();
    [54, 128, 202].forEach(cx => { g.beginPath(); g.moveTo(cx, 48); g.lineTo(cx, 58); g.stroke(); g.strokeRect(cx - 26, 58, 52, 20); });
    g.strokeStyle = '#C0452F'; g.beginPath(); g.moveTo(24, 128); g.bezierCurveTo(80, 96, 150, 118, 226, 74); g.stroke();
    g.fillStyle = '#2F4A66'; g.font = '700 13px sans-serif'; g.fillText('组织架构 · 2026', 12, 104);
    g.fillStyle = '#C0452F'; g.fillText('门店数 ↑', 168, 140);
  });
}
function chartTexture(kind) {
  return cnv(512, 300, (g, w, h) => {
    g.fillStyle = '#101E30'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,160,200,.22)';
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 50); g.lineTo(512, i * 50); g.stroke(); }
    if (kind === 'kline') {
      let y = 190; g.lineWidth = 5;
      for (let i = 0; i < 14; i++) {
        const x = 26 + i * 34, up = Math.random() > 0.42, dy = 12 + Math.random() * 34;
        g.strokeStyle = up ? '#FF5A4E' : '#22B573'; g.fillStyle = g.strokeStyle;
        const top = up ? y - dy : y, bot = up ? y : y + dy;
        g.beginPath(); g.moveTo(x, top - 12); g.lineTo(x, bot + 12); g.stroke();
        g.fillRect(x - 9, top, 18, Math.max(8, bot - top));
        y = up ? y - dy * 0.5 : y + dy * 0.5;
      }
      g.fillStyle = '#FFD9A0'; g.font = '800 26px sans-serif'; g.fillText('餐饮ETF 516650', 24, 40);
    } else {
      ['#E8890C', '#2F7FE0', '#1F9D66'].forEach((c, r) => {
        g.strokeStyle = c; g.lineWidth = 4; g.beginPath();
        let y = 230 - r * 26;
        for (let x = 20; x <= 492; x += 42) { y -= (Math.random() - 0.32) * 26; g.lineTo(x, Math.max(50, y)); }
        g.stroke();
      });
      g.fillStyle = '#FFE1B0'; g.font = '800 26px sans-serif'; g.fillText('全国门店 · 实时经营大屏', 24, 40);
      g.font = '700 21px sans-serif'; g.fillStyle = '#9FD8B4'; g.fillText('今日营收 ¥8.54万 ↑', 24, 272);
    }
  });
}

/* ---------- materials & helpers ---------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.85, metalness: o.m ?? 0.02, transparent: !!o.t, opacity: o.t ?? 1, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map || null });
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) {
  const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  ms.position.set(x, y, z); ms.castShadow = true; ms.receiveShadow = true;
  parent.add(ms); return ms;
}
function textSprite(text, scale = 1) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(22,32,44,.88)'; g.beginPath(); g.roundRect(38, 12, 180, 48, 24); g.fill();
  g.fillStyle = '#FFF4DE'; g.font = '800 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 38);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, opacity: 0.85 }));
  sp.scale.set(2.1 * scale, 0.59 * scale, 1);
  return sp;
}
const PEOPLE = [];
const SKIN = [0xF2C79B, 0xE8B088, 0xD99E73, 0xC98A5E];
const HAIR = [0x2E2620, 0x453227, 0x191919, 0x5E4630, 0x777777];
function person(parent, x, z, color, seated = false, ry = 0, info = null) {
  const g = MODELS.person ? MODELS.person.clone(true) : new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const skinTone = SKIN[Math.floor(Math.random() * SKIN.length)];
  g.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const mn = o.material && o.material.name;
    if (mn === 'Shirt') { o.material = o.material.clone(); o.material.color.set(color); }
    else if (mn === 'Skin') { o.material = o.material.clone(); o.material.color.set(skinTone); }
  });
  const rig = g.getObjectByName('Rig'), ls = g.getObjectByName('LegsSit'), lt = g.getObjectByName('LegsStand');
  if (seated) { if (rig) rig.position.y = -0.4; if (ls) ls.visible = true; if (lt) lt.visible = false; }
  else if (ls) ls.visible = false;
  if (info) { g.userData.person = info; PEOPLE.push(g); }
  return g;
}
function chair(parent, x, z, ry, color = 0x2E3640) {
  const g = MODELS.chair ? MODELS.chair.clone(true) : new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  g.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    if (o.material && o.material.name === 'ChairFabric') { o.material = o.material.clone(); o.material.color.set(color); }
  });
  return g;
}
function monitor(parent, x, y, z, ry = 0, scrIdx = null) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  box(0.3, 0.03, 0.2, M(0x22282E), 0, 0.015, 0.12, g);
  box(0.05, 0.3, 0.05, M(0x22282E), 0, 0.17, 0.12, g);
  box(0.8, 0.5, 0.035, M(0x14181C, { r: 0.3 }), 0, 0.46, 0.1, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.44),
    new THREE.MeshBasicMaterial({ map: SCR[scrIdx ?? Math.floor(Math.random() * 3)] }));
  scr.position.set(0, 0.46, 0.12); g.add(scr);
  return g;
}

const DEPT_NAME = { ops: '运营部', supply: '供应链部', market: '市场部', fin: '财务部', hr: '人事部', capital: '资本部' };
const DEPT_POOLS = {
  ops: [
    { name: '刘小妹', role: '运营督导', task: '正在核对上海 1 号店午市数据，滨江店有 2 项整改待复查。', skills: [['巡店', 88], ['数据', 76], ['沟通', 84]] },
    { name: '陈志强', role: '运营专员', task: '整理本周各店差评，正在跟进杭州 2 号店的外卖评分。', skills: [['执行', 82], ['数据', 71], ['沟通', 79]] },
    { name: '赵雪', role: '运营专员', task: '排定下周督导巡店路线，覆盖华东 5 家门店。', skills: [['计划', 85], ['执行', 80], ['沟通', 77]] },
    { name: '周杰', role: '储备店长', task: '在总部轮岗学习，协助运营部做门店日报汇总。', skills: [['学习', 90], ['执行', 74], ['服务', 83]] },
    { name: '吴敏', role: '运营助理', task: '录入各店昨日营业数据，报表已完成 80%。', skills: [['细致', 92], ['数据', 68], ['执行', 75]] }],
  supply: [
    { name: '陈阿强', role: '供应链经理', task: '盯着今日 6 单冷链在途，牛肉补货单已下达绿源生鲜。', skills: [['采购', 89], ['议价', 84], ['调度', 81]] },
    { name: '林涛', role: '采购专员', task: '对比三家叶菜报价，本周均价下降 5.6%。', skills: [['采购', 80], ['数据', 77], ['议价', 72]] },
    { name: '黄丽', role: '仓配调度', task: '规划明日配送路线，9 家门店分两车次。', skills: [['调度', 86], ['计划', 79], ['执行', 82]] }],
  market: [
    { name: '郑楠', role: '市场经理', task: '春季新品推广复盘，抖音团购核销率达 31%。', skills: [['策划', 88], ['投放', 82], ['文案', 79]] },
    { name: '高翔', role: '外卖运营', task: '调整 3 家门店的外卖满减档位，盯午市单量。', skills: [['运营', 84], ['数据', 81], ['投放', 76]] },
    { name: '徐静', role: '品牌设计', task: '赶制滨江新店开业海报与菜单视觉稿。', skills: [['设计', 91], ['文案', 74], ['策划', 78]] }],
  fin: [
    { name: '李秀英', role: '财务总监', task: '审核本月结账进度（72%），准备 Q2 预算会材料。', skills: [['财务', 94], ['税务', 88], ['风控', 86]] },
    { name: '孙悦', role: '会计', task: '核对各店昨日流水与云存档回单，差异 0 笔。', skills: [['细致', 93], ['财务', 82], ['系统', 75]] },
    { name: '郭芳', role: '出纳', task: '安排本周供应商付款批次，合计 ¥48.6 万待付。', skills: [['细致', 90], ['财务', 78], ['执行', 84]] }],
  hr: [
    { name: '何佳', role: '人事经理', task: '储备店长培训班第 3 期今日开课，4 个岗位在招。', skills: [['招聘', 87], ['培训', 85], ['沟通', 90]] },
    { name: '罗斌', role: '人事专员', task: '整理新入职 6 人的合同与社保材料。', skills: [['细致', 88], ['沟通', 82], ['执行', 80]] }],
  capital: [
    { name: '沈哲', role: '投资经理', task: '盯盘餐饮 ETF，持仓浮盈 +6.4%，等财报窗口。', skills: [['研判', 89], ['风控', 83], ['财务', 85]] },
    { name: '陆瑶', role: '融资专员', task: '整理滨江新店的融资测算表，下午向创始人汇报。', skills: [['建模', 86], ['财务', 84], ['沟通', 78]] },
    { name: '方睿', role: '投资分析师', task: '整理餐饮行业研报，更新可比公司估值表。', skills: [['研判', 84], ['建模', 88], ['财务', 80]] }]
};
const poolIdx = {};
function staffFor(dept) {
  const pool = DEPT_POOLS[dept]; if (!pool) return null;
  const i = poolIdx[dept] = (poolIdx[dept] || 0) + 1;
  const s = pool[(i - 1) % pool.length];
  return { ...s, dept: DEPT_NAME[dept] };
}

function deskUnit(x, z, ry, color, withPerson = true, staff = null, variant = 'std') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const srcM = variant === 'pro' ? MODELS.deskPro : MODELS.desk;
  if (srcM) {
    const unit = srcM.clone(true);
    const mugCols = [0x96503F, 0x4A6B8A, 0xE8890C, 0x4E7A5E];
    unit.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const mn = o.material && o.material.name;
      if (mn === 'ScreenMat') o.material = new THREE.MeshBasicMaterial({ map: SCR[Math.floor(Math.random() * 3)] });
      else if (mn === 'Mug') { o.material = o.material.clone(); o.material.color.set(mugCols[Math.floor(Math.random() * 4)]); }
    });
    g.add(unit);
  }
  if (withPerson) person(g, 0.12, 0.66, color, true, Math.PI, staff);
  return g;
}
function plant(x, z, s = 1) {
  const g = MODELS.plant ? MODELS.plant.clone(true) : new THREE.Group();
  g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function lowWall(x, z, len, alongX = true, mat = null) {
  const m = mat || M(0xDDE2E7, { r: 0.65 });
  if (alongX) { box(len, 1.08, 0.09, m, x, 0.54, z); box(len, 0.05, 0.12, M(0xB9C0C7), x, 1.1, z); }
  else { box(0.09, 1.08, len, m, x, 0.54, z); box(0.12, 0.05, len, M(0xB9C0C7), x, 1.1, z); }
}
function glassWall(x, z, len, alongX = true) {
  const gm = M(0xB9D9EA, { t: 0.3, r: 0.08, m: 0.1 });
  const fm = M(0x49525B, { m: 0.5, r: 0.4 });
  if (alongX) {
    box(len, 2.3, 0.05, gm, x, 1.15, z).castShadow = false;
    box(len, 0.07, 0.09, fm, x, 2.33, z); box(len, 0.07, 0.09, fm, x, 0.04, z);
    for (let i = 0; i <= Math.round(len / 1.4); i++) box(0.06, 2.3, 0.08, fm, x - len / 2 + i * (len / Math.round(len / 1.4)), 1.15, z);
  } else {
    box(0.05, 2.3, len, gm, x, 1.15, z).castShadow = false;
    box(0.09, 0.07, len, fm, x, 2.33, z); box(0.09, 0.07, len, fm, x, 0.04, z);
    for (let i = 0; i <= Math.round(len / 1.4); i++) box(0.08, 2.3, 0.06, fm, x, 1.15, z - len / 2 + i * (len / Math.round(len / 1.4)));
  }
}

/* ---------- zones ---------- */
const ZONES = [
  { id: 'recept', name: '前台接待', cx: -7.2, cz: 5.6, w: 10.6, d: 4.4, color: 0xE8890C, head: '行政前台 · 2 人', desc: '访客接待、快递收发、会议预约。今日已接待访客 6 组，14:00 有供应商来访待接待。' },
  { id: 'ops', name: '运营部', cx: -7.4, cz: -0.8, w: 8.2, d: 4.6, color: 0x4A6B8A, head: '门店运营 · 14 人', desc: '8 家门店日常运营与督导巡店。本周巡店完成率 87%，滨江店待整改 2 项。' },
  { id: 'supply', name: '供应链部', cx: 0, cz: -0.8, w: 6.4, d: 4.6, color: 0x4E7E86, head: '采购仓配 · 9 人', desc: '采购、仓储与冷链配送调度。今日 6 单在途，牛肉库存告急已触发补货。' },
  { id: 'market', name: '市场部', cx: 7.4, cz: -0.8, w: 8.2, d: 4.6, color: 0x6E5A7E, head: '品牌与增长 · 8 人', desc: '品牌推广、外卖运营与新店筹备。春季新品推广进行中，外卖评分 4.8。' },
  { id: 'fin', name: '财务部', cx: -8.9, cz: -5.6, w: 5.6, d: 3.9, color: 0x4E7A5E, head: '财务核算 · 6 人', desc: '账务、税务与资金管理。本月结账进度 72%，工行授信额度剩余 ¥182 万。' },
  { id: 'hr', name: '人事部', cx: -4, cz: -5.6, w: 3.6, d: 3.9, color: 0x9A7B3F, head: '组织人事 · 5 人', desc: '招聘、培训与薪酬绩效。在招岗位 4 个，储备店长培训班第 3 期进行中。' },
  { id: 'meet', name: '会议室', cx: 1, cz: -5.8, w: 5.4, d: 4.1, color: 0x5A7A99, head: '大会议室 · 12 座', desc: '今日 15:00 月度经营复盘会；明日 10:00 新店选址评审会。' },
  { id: 'it', name: 'IT 机房', cx: 5.1, cz: -6, w: 2.4, d: 3.4, color: 0x39424C, head: '服务器 · 系统', desc: '收银系统、云存档与经营数据平台。系统运行正常，昨夜备份已完成。' },
  { id: 'founder', name: '创始人办公室', cx: 9.2, cz: -5.6, w: 5.2, d: 4.2, color: 0xB98A2F, head: '创始人 · 陈默', desc: '战略决策与资本运作。今日议程：滨江新店签约、Q2 扩张预算审批。' },
  { id: 'capital', name: '资本部', cx: 9.2, cz: 5.6, w: 4.8, d: 4.2, color: 0x96503F, head: '投融资 · 4 人', desc: '投融资与二级市场投资。持仓餐饮 ETF 浮盈 +6.4%，关注下周财报窗口。' },
  { id: 'pantry', name: '茶水间', cx: 4.6, cz: 5.8, w: 3.2, d: 3.8, color: 0x8A9B6E, head: '休息区', desc: '咖啡、茶点与非正式碰头。下午茶 15:30 供应，今日是桂花糕。' }
];
const pads = {};
ZONES.forEach(z => {
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.d),
    new THREE.MeshBasicMaterial({ color: z.color, transparent: true, opacity: 0.06, depthWrite: false }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(z.cx, 0.07, z.cz);
  pad.userData.zone = z; scene.add(pad); pads[z.id] = pad;
  const label = textSprite(z.name, 0.78);
  label.position.set(z.cx, 3, z.cz); scene.add(label);
});

/* ---------- shell ---------- */
(function buildShell() {
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.18, 16.6), M(0xffffff, { map: carpetTex, r: 0.96 }));
  floor.position.y = -0.09; floor.receiveShadow = true; scene.add(floor);
  const marble = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.04, 5), M(0xffffff, { map: marbleTex, r: 0.25 }));
  marble.position.set(-7.2, 0.02, 5.6); marble.receiveShadow = true; scene.add(marble);
  const woodFloor = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.04, 4.4), M(0xffffff, { map: woodTex, r: 0.45 }));
  woodFloor.position.set(9.2, 0.02, -5.6); woodFloor.receiveShadow = true; scene.add(woodFloor);
  // skyline backdrop + window wall with mullions & blinds
  const skyPhoto = new THREE.TextureLoader().load('assets/skyline.jpg');
  skyPhoto.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(54, 13.5), new THREE.MeshBasicMaterial({ map: skyPhoto }));
  sky.position.set(0, 3.6, -15.5); scene.add(sky);
  const glass = M(0xCFE6F2, { t: 0.32, r: 0.06, m: 0.1 });
  const fm = M(0x49525B, { m: 0.5, r: 0.4 });
  for (let i = 0; i < 6; i++) {
    box(3.85, 3.2, 0.08, glass, -10 + i * 4, 1.7, -8.15).castShadow = false;
    box(0.12, 3.3, 0.14, fm, -12 + i * 4, 1.7, -8.15);
    if (i % 2 === 0) for (let s = 0; s < 5; s++) box(3.7, 0.05, 0.02, M(0xE8ECEE), -10 + i * 4, 2.9 - s * 0.16, -8.08); // blinds
  }
  box(0.12, 3.3, 0.14, fm, 12, 1.7, -8.15);
  box(24.6, 0.3, 0.2, fm, 0, 3.42, -8.15); box(24.6, 0.16, 0.2, fm, 0, 0.12, -8.15);
  // sunlight patches on floor
  [[-8, -6.4], [-2, -6.2], [5, -6.5]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshBasicMaterial({ color: 0xFFE9B8, transparent: true, opacity: 0.13, depthWrite: false }));
    p.rotation.x = -Math.PI / 2; p.rotation.z = 0.4; p.position.set(px, 0.03, pz); scene.add(p);
  });
  box(0.18, 2.8, 16.6, M(0xE7EAED), -12.25, 1.4, 0);
  box(0.18, 2.8, 16.6, M(0xE7EAED), 12.25, 1.4, 0);
  box(3.4, 2.6, 0.08, glass, 0, 1.3, 8.2).castShadow = false;
  box(0.14, 2.6, 0.16, fm, -1.7, 1.3, 8.2); box(0.14, 2.6, 0.16, fm, 1.7, 1.3, 8.2);
  box(3.6, 0.16, 0.16, fm, 0, 2.68, 8.2);
  const lampMat = M(0xFFFFFF, { e: 0xFFF6E0, ei: 0.9, r: 0.4 });
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
    box(2.5, 0.06, 0.9, M(0x39424C, { r: 0.5 }), ix * 4.6, 3.56, iz * 4.6 + 0.4).castShadow = false;
    box(2.4, 0.05, 0.8, lampMat, ix * 4.6, 3.52, iz * 4.6 + 0.4).castShadow = false;
  }
  // wall clock + certificates on side wall
  const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), M(0xFFFFFF, { r: 0.3 }));
  clk.rotation.z = Math.PI / 2; clk.position.set(-12.12, 2.1, 2.5); scene.add(clk);
  [[0x96503F, -1.5], [0xB98A2F, 0.2], [0x4A6B8A, 1.9]].forEach(([c, dz]) => {
    box(0.04, 0.62, 0.46, M(0xF5F2EA), 12.14, 1.9, dz);
    box(0.045, 0.5, 0.34, M(c), 12.13, 1.9, dz);
  });
})();

/* ---------- reception ---------- */
(function reception() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#18242F'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#C9A24D'; g.lineWidth = 3; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = '#E8890C'; g.beginPath(); g.roundRect(58, 62, 132, 132, 26); g.fill();
  g.fillStyle = '#fff'; g.font = '900 84px sans-serif'; g.textAlign = 'center'; g.fillText('直', 124, 160);
  g.textAlign = 'left'; g.font = '800 74px sans-serif'; g.fillText('星火直营餐饮', 228, 130);
  g.font = '600 38px sans-serif'; g.fillStyle = '#B9C8D6'; g.fillText('总 部 · HEADQUARTERS', 230, 194);
  const lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace;
  box(7.9, 2.7, 0.14, M(0x22303E), -7.2, 1.35, 3.56);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: lt }));
  wall.position.set(-7.2, 1.62, 3.65); scene.add(wall);
  // desk: stone body + wood front + brass strip
  box(3.6, 1.02, 0.85, M(0xEDEAE4, { r: 0.3 }), -7.2, 0.51, 4.62);
  box(3.62, 0.62, 0.06, M(0xffffff, { map: woodTex, r: 0.45 }), -7.2, 0.55, 5.06);
  box(3.62, 0.05, 0.06, M(0xC9A24D, { m: 0.7, r: 0.3 }), -7.2, 0.92, 5.07);
  monitor(scene, -7.95, 1.04, 4.66, Math.PI, 2); monitor(scene, -6.45, 1.04, 4.66, Math.PI, 0);
  chair(scene, -7.2, 3.9, 0, 0x8A5A30);
  person(scene, -7.2, 3.9, 0xE8890C, true, 0, { name: '唐果', role: '行政前台', dept: '前台接待', task: '值守前台，14:00 有供应商来访待接待，快递已签收 12 件。', skills: [['形象', 90], ['沟通', 88], ['细致', 85]] });
  // pendant lights
  [-8.3, -7.2, -6.1].forEach(px => {
    box(0.02, 0.8, 0.02, M(0x39424C), px, 3.1, 4.6);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 16, 1, true), M(0x22303E, { e: 0xFFC873, ei: 0.7 }));
    sh.position.set(px, 2.66, 4.6); scene.add(sh);
  });
  // waiting area: rug, sofas with cushions, coffee table, cooler
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 2.6), M(0x44586E, { r: 0.95 }));
  rug.position.set(-10.5, 0.04, 6.4); rug.receiveShadow = true; scene.add(rug);
  box(2, 0.4, 0.85, M(0x5A7A99, { r: 0.9 }), -10.6, 0.24, 6.9);
  box(2, 0.6, 0.24, M(0x5A7A99, { r: 0.9 }), -10.6, 0.62, 7.22);
  box(0.85, 0.14, 0.32, M(0x6E8CA8), -11.05, 0.5, 6.86); box(0.85, 0.14, 0.32, M(0x6E8CA8), -10.15, 0.5, 6.86);
  box(1, 0.3, 0.55, M(0x3A3F44, { r: 0.35 }), -10.6, 0.16, 5.8);
  person(scene, -10.95, 6.85, 0x8A94A0, true, -Math.PI / 2, { name: '刘经理', role: '访客 · 绿源生鲜', dept: '来访洽谈', task: '等候与供应链部洽谈下季度蔬菜报价，带了新的样品清单。', skills: [['议价', 85], ['行业', 88], ['沟通', 80]] });
  const cooler = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 14), M(0xEDEEF0, { r: 0.35 }));
  cooler.position.set(-11.7, 0.43, 4.4); cooler.castShadow = true; scene.add(cooler);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.42, 14), M(0x7FB6D9, { t: 0.65, r: 0.1 }));
  bottle.position.set(-11.7, 1.06, 4.4); scene.add(bottle);
})();

/* ---------- open-plan departments ---------- */
(function openPlan() {
  [{ cx: -7.4, color: 0x4A6B8A, dept: 'ops' }, { cx: 0, color: 0x4E7E86, dept: 'supply' }, { cx: 7.4, color: 0x6E5A7E, dept: 'market' }].forEach(({ cx, color, dept }) => {
    [-1.95, 0.35].forEach(dz => [-2.7, 0, 2.7].forEach(dx => { const wp = Math.random() > 0.16; deskUnit(cx + dx, -0.8 + dz, dz < 0 ? 0 : Math.PI, color, wp, wp ? staffFor(dept) : null); }));
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.8), new THREE.MeshBasicMaterial({ map: chartTexture('ops') }));
  scr.position.set(-12.13, 1.95, -0.8); scr.rotation.y = Math.PI / 2; scene.add(scr);
  box(0.06, 3, 5.1, M(0x22282E), -12.18, 1.9, -0.8);
  // printer station
  box(1.1, 0.8, 0.6, M(0xD8D5CF), 3.55, 0.4, 1.55);
  box(0.8, 0.28, 0.5, M(0x39424C), 3.55, 0.94, 1.55);
  box(0.5, 0.02, 0.35, M(0xFFFFFF), 3.55, 1.1, 1.5);
  plant(-11.6, 1.6); plant(11.6, 1.6); plant(-3.5, 1.3, 0.9); plant(5.3, 1.72, 0.9);
  // chatting pair in corridor
  person(scene, -1.6, 2.5, 0x96503F, false, 1.2, { name: '宋佳', role: '行政助理', dept: '综合行政', task: '和马俊对接下午供应商来访的会议安排。', skills: [['协调', 86], ['沟通', 89], ['细致', 84]] });
  person(scene, -0.9, 2.9, 0x4A6B8A, false, -1.9, { name: '马俊', role: '运营督导', dept: '运营部', task: '刚从上海 3 号店巡店回来，正在同步问题清单。', skills: [['巡店', 87], ['执行', 85], ['沟通', 80]] });
})();

/* ---------- back offices ---------- */
(function backOffices() {
  lowWall(-8.9, -3.72, 5.6); lowWall(-11.65, -5.6, 3.8, false); lowWall(-6.15, -5.6, 3.8, false);
  deskUnit(-10.2, -6.2, 0, 0x4E7A5E, true, staffFor('fin')); deskUnit(-8.6, -6.2, 0, 0x4E7A5E, false);
  deskUnit(-10.2, -4.6, Math.PI, 0x4E7A5E, true, staffFor('fin')); deskUnit(-8.2, -4.6, Math.PI, 0x4E7A5E, true, staffFor('fin'));
  box(0.72, 1.15, 0.5, M(0x4A545E, { m: 0.55, r: 0.35 }), -6.6, 0.58, -7.3);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 18), M(0xC9A24D, { m: 0.7, r: 0.3 }));
  dial.rotation.x = Math.PI / 2; dial.position.set(-6.6, 0.72, -7.03); scene.add(dial);
  box(0.8, 1.6, 0.4, M(0xB9BDC2, { m: 0.3 }), -11.5, 0.8, -6.9); // filing cabinet
  lowWall(-4, -3.72, 3.6); lowWall(-5.75, -5.6, 3.8, false);
  deskUnit(-4.8, -6.2, 0, 0x9A7B3F, true, staffFor('hr')); deskUnit(-3.4, -6.2, 0, 0x9A7B3F, false);
  deskUnit(-4.1, -4.6, Math.PI, 0x9A7B3F, true, staffFor('hr'));
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.12), new THREE.MeshBasicMaterial({ map: boardTex() }));
  wb.position.set(-5.69, 1.55, -5.4); wb.rotation.y = Math.PI / 2; scene.add(wb);
  box(0.05, 1.24, 1.92, M(0x9AA4AE, { m: 0.4 }), -5.72, 1.55, -5.4);
  // meeting room
  const mrug = new THREE.Mesh(new THREE.BoxGeometry(5, 0.03, 3.7), M(0x7A8CA3, { r: 0.95 }));
  mrug.position.set(1, 0.03, -5.8); mrug.receiveShadow = true; scene.add(mrug);
  glassWall(1, -3.78, 5.4); glassWall(-1.65, -5.8, 4.1, false); glassWall(3.65, -5.8, 4.1, false);
  box(3.7, 0.09, 1.35, M(0xffffff, { map: woodTex, r: 0.4 }), 1, 0.76, -5.8);
  box(0.14, 0.76, 1.15, M(0x5A4632), -0.6, 0.38, -5.8); box(0.14, 0.76, 1.15, M(0x5A4632), 2.6, 0.38, -5.8);
  [-1.1, 0.3, 1.7, 3].forEach((dx, i) => { chair(scene, dx - 0.3, -6.8, 0, 0x2E3A46); if (i % 2 === 0) person(scene, dx - 0.3, -6.8, [0x4A6B8A, 0xE8890C][i / 2], true, 0, i === 0 ? { name: '赵雪', role: '运营专员', dept: '运营部', task: '参加月度经营复盘会，负责华东区数据汇报。', skills: [['计划', 85], ['执行', 80], ['沟通', 77]] } : { name: '郑楠', role: '市场经理', dept: '市场部', task: '参加月度经营复盘会，汇报新品推广效果。', skills: [['策划', 88], ['投放', 82], ['文案', 79]] }); });
  [-1, 0.7, 2.4].forEach(dx => chair(scene, dx, -4.8, Math.PI, 0x2E3A46));
  person(scene, 3.1, -6.9, 0x22303E, false, -0.5, { name: '韩东', role: '数据分析师', dept: '运营部', task: '正在汇报月度经营复盘：营收、翻台率与差评归因。', skills: [['数据', 92], ['表达', 84], ['建模', 86]] }); // presenter
  const mscr = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.55), new THREE.MeshBasicMaterial({ map: chartTexture('ops') }));
  mscr.position.set(1, 1.72, -7.7); scene.add(mscr);
  [-0.4, 1, 2.4].forEach(px => {
    box(0.02, 0.7, 0.02, M(0x39424C), px, 3.15, -5.8);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 14, 1, true), M(0x22303E, { e: 0xFFC873, ei: 0.6 }));
    sh.position.set(px, 2.76, -5.8); scene.add(sh);
  });
  // IT room
  lowWall(5.1, -4.35, 2.4, true, M(0x39424C)); lowWall(3.95, -6, 3.4, false, M(0x39424C)); lowWall(6.25, -6, 3.4, false, M(0x39424C));
  window.__leds = [];
  for (let i = 0; i < 3; i++) {
    const rk = cloneModel(MODELS.server);
    rk.position.set(4.45 + i * 0.64, 0, -7.35); scene.add(rk); registerLeds(rk);
  }
  deskUnit(5.2, -5, Math.PI / 2, 0x39424C, true, { name: '田浩', role: '系统工程师', dept: 'IT 部', task: '监控收银系统与云存档同步状态，昨夜备份已完成。', skills: [['运维', 88], ['开发', 81], ['响应', 90]] });
  // founder office
  glassWall(9.2, -3.55, 5.2); lowWall(6.65, -5.6, 4.2, false, M(0x8A6844)); lowWall(11.75, -5.6, 4.2, false, M(0x8A6844));
  const frug = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.03, 2.5), M(0x8C3B2C, { r: 0.95 }));
  frug.position.set(8.6, 0.045, -4.4); frug.receiveShadow = true; scene.add(frug);
  box(2.4, 0.09, 1.05, M(0x5E4026, { map: darkWoodTex, r: 0.3 }), 9.2, 0.79, -6.6);
  box(0.15, 0.79, 0.95, M(0x4A3220), 8.15, 0.4, -6.6);
  box(0.15, 0.79, 0.95, M(0x4A3220), 10.25, 0.4, -6.6);
  monitor(scene, 8.75, 0.84, -6.72, Math.PI, 1); monitor(scene, 9.65, 0.84, -6.72, Math.PI, 0);
  chair(scene, 9.2, -5.7, Math.PI, 0x4A3220);
  person(scene, 9.2, -5.7, 0x22303E, true, Math.PI, { name: '陈默', role: '创始人', dept: '创始人办公室', task: '审阅滨江新店签约文件，Q2 扩张预算待批，下午听融资汇报。', skills: [['战略', 95], ['决断', 92], ['融资', 88]] });
  box(1.9, 0.42, 0.75, M(0x7A4A2B, { r: 0.85 }), 7.7, 0.24, -4.35);
  box(1.9, 0.55, 0.2, M(0x7A4A2B, { r: 0.85 }), 7.7, 0.6, -4.66);
  box(0.82, 0.13, 0.3, M(0x96684A), 7.25, 0.52, -4.32); box(0.82, 0.13, 0.3, M(0x96684A), 8.15, 0.52, -4.32);
  box(0.85, 0.3, 0.48, M(0x2E2A26, { r: 0.3 }), 9.3, 0.15, -4.35);
  box(1.9, 2.05, 0.05, M(0x5E4026, { r: 0.5 }), 11.5, 1.03, -6.05);
  box(0.05, 2.05, 0.36, M(0x5E4026, { r: 0.5 }), 10.58, 1.03, -5.9); box(0.05, 2.05, 0.36, M(0x5E4026, { r: 0.5 }), 12.42, 1.03, -5.9);
  box(1.9, 0.05, 0.36, M(0x5E4026, { r: 0.5 }), 11.5, 2.03, -5.9);
  const bookCols = [0x96503F, 0x4A6B8A, 0x4E7A5E, 0x9A7B3F, 0x6E5A7E, 0xE8890C];
  for (let s = 0; s < 3; s++) {
    box(1.8, 0.04, 0.32, M(0x54382E, { r: 0.55 }), 11.5, 0.36 + s * 0.6, -5.9);
    for (let i = 0; i < 6; i++)
      box(0.09, 0.34, 0.22, M(bookCols[(s * 6 + i) % 6], { r: 0.6 }), 10.82 + i * 0.24, 0.55 + s * 0.6, -5.88);
  }
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), M(0x2F6EA8, { r: 0.35 }));
  globe.position.set(10.9, 1.05, -6.7); globe.castShadow = true; scene.add(globe);
  box(0.05, 0.24, 0.05, M(0xC9A24D, { m: 0.6 }), 10.9, 0.9, -6.7);
  plant(6.95, -7.4, 1.15);
  // capital dept
  lowWall(9.2, 3.62, 4.8, true, M(0xD8C9B0)); lowWall(6.85, 5.6, 3.9, false, M(0xD8C9B0));
  deskUnit(8.2, 4.9, 0, 0x96503F, true, staffFor('capital')); deskUnit(10.2, 4.9, 0, 0x96503F, false);
  deskUnit(8.2, 6.9, Math.PI, 0x96503F, true, staffFor('capital')); deskUnit(10.2, 6.9, Math.PI, 0x96503F, true, staffFor('capital'));
  const kscr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshBasicMaterial({ map: chartTexture('kline') }));
  kscr.position.set(11.6, 1.78, 5.6); kscr.rotation.y = -Math.PI / 2; scene.add(kscr);
  box(0.06, 2.9, 2.8, M(0x22282E), 11.66, 1.75, 5.6);
  person(scene, 11, 5.5, 0x39424C, false, -Math.PI / 2, { name: '顾明', role: '风控专员', dept: '资本部', task: '盯着大屏 K 线，复核持仓风险敞口。', skills: [['风控', 88], ['研判', 82], ['财务', 79]] }); // analyst at the big screen
  // pantry
  const ptile = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 4), M(0xD8DCD4, { r: 0.3 }));
  ptile.position.set(4.6, 0.02, 5.8); ptile.receiveShadow = true; scene.add(ptile);
  lowWall(4.6, 3.95, 3.2, true, M(0xDDE2D8)); lowWall(3.05, 5.8, 3.7, false, M(0xDDE2D8));
  box(2.7, 0.92, 0.55, M(0xE4E2DC, { r: 0.35 }), 4.6, 0.46, 4.32);
  box(2.7, 0.05, 0.58, M(0x8A6844, { map: woodTex, r: 0.4 }), 4.6, 0.95, 4.32);
  box(0.52, 0.5, 0.4, M(0x2A2F34), 3.75, 1.22, 4.32);
  box(0.06, 0.2, 0.25, M(0xB9C0C7, { m: 0.5 }), 3.75, 1.32, 4.1);
  box(0.34, 0.4, 0.3, M(0x96503F), 4.55, 1.17, 4.32);
  box(0.6, 1.7, 0.6, M(0xC8CCD0, { m: 0.35, r: 0.3 }), 5.9, 0.85, 4.3); // fridge
  [[4, 6.4], [5.4, 7]].forEach(([tx, tz]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 22), M(0xFFFFFF, { r: 0.3 }));
    t.position.set(tx, 0.75, tz); t.castShadow = true; scene.add(t);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 10), M(0x9AA4AE, { m: 0.5 }));
    leg.position.set(tx, 0.37, tz); scene.add(leg);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10), M(0x96503F));
    cup.position.set(tx + 0.2, 0.83, tz - 0.1); scene.add(cup);
  });
  person(scene, 4.15, 5.15, 0x4E7A5E, false, Math.PI, { name: '林涛', role: '采购专员', dept: '供应链部', task: '茶歇中，刚和供应商通完电话确认明早到货。', skills: [['采购', 80], ['数据', 77], ['议价', 72]] });
  chair(scene, 4.55, 6.42, 0.6);
  person(scene, 4.55, 6.42, 0x4A6B8A, true, 0.6, { name: '徐静', role: '品牌设计', dept: '市场部', task: '喝杯咖啡找灵感，新店海报还差一版配色。', skills: [['设计', 91], ['文案', 74], ['策划', 78]] });
  plant(6.1, 7.5, 0.9); plant(-3.4, -7.4, 1); plant(3.3, -3.2, 0.85);
})();

/* ---------- walkers ---------- */
const walkers = [];
function walker(color, route, speed = 1.5, info = null) {
  const mesh = person(scene, route[0][0], route[0][1], color, false, 0, info);
  walkers.push({ mesh, route, seg: 0, pause: 0, speed, target: { x: route[1][0], z: route[1][1] } });
}
walker(0x4A6B8A, [[-7.4, 1.9], [1.35, 1.9], [1.35, -3.2], [2.6, -3.2], [1.35, -3.2], [1.35, 1.9], [-7.4, 1.9]], 1.5, { name: '马俊', role: '运营督导', dept: '运营部', task: '带着巡店清单去会议室参加复盘会。', skills: [['巡店', 87], ['执行', 85], ['沟通', 80]] });
walker(0xE8890C, [[-6, 3.1], [-6, -3.4], [-8.6, -3.4], [-8.6, -3.4], [-6, -3.4], [-6, 3.1]], 1.3, { name: '郭芳', role: '出纳', dept: '财务部', task: '送付款单去财务部复核，顺路取会议室钥匙。', skills: [['细致', 90], ['财务', 78], ['执行', 84]] });
walker(0x4E7E86, [[2.8, 1.9], [6.2, 1.9], [6.2, -3.4], [9.2, -3.4], [9.2, 1.9], [9.2, 3.4], [9.2, 1.9], [2.8, 1.9]], 1.6, { name: '陈阿强', role: '供应链经理', dept: '供应链部', task: '拿着补货方案去创始人办公室请示。', skills: [['采购', 89], ['议价', 84], ['调度', 81]] });
walker(0x6E5A7E, [[7, 1.9], [4.4, 1.9], [4.4, 3.6], [4.4, 1.9], [7, 1.9]], 1.2, { name: '胡凯', role: '市场专员', dept: '市场部', task: '去茶水间接水，下午要出外卖活动方案。', skills: [['运营', 80], ['策划', 78], ['数据', 74]] });
function tickWalkers(dt, t) {
  for (const w of walkers) {
    if (w.pause > 0) { w.pause -= dt; continue; }
    const p = w.mesh.position, tg = w.target;
    const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.08) {
      w.seg = (w.seg + 1) % w.route.length;
      const nxt = w.route[(w.seg + 1) % w.route.length];
      w.target = { x: nxt[0], z: nxt[1] };
      w.pause = 0.8 + Math.random() * 1.8;
      continue;
    }
    const s = Math.min(d, w.speed * dt);
    p.x += dx / d * s; p.z += dz / d * s;
    w.mesh.rotation.y = Math.atan2(dx, dz);
    p.y = Math.abs(Math.sin(t * 9 + w.speed * 3)) * 0.035;
  }
}

/* ---------- loop & UI ---------- */
let fullMode = false;
const clock2 = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock2.getDelta(), 0.05);
  const t = clock2.elapsedTime;
  const visible = fullMode || document.getElementById('v-home').style.display !== 'none';
  applyCam();
  if (visible && dt > 0) {
    tickWalkers(dt * (window.__speedF ?? 1), t);
    tickPops(dt);
    if (window.__leds) window.__leds.forEach((led, i) => {
      led.material.emissiveIntensity = (Math.sin(t * 3 + i * 1.7) > 0.2) ? 2 : 0.15;
    });
  }
  renderer.render(scene, camera);
}
/* loop() is started at the very end of this file, after controls are defined */
addEventListener('resize', () => { camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); });

const hqInfo = document.getElementById('hqInfo');
const hqChips = document.getElementById('hqChips');
const OVERVIEW = { name: '总部概况', head: '在职 128 人 · 工位 96 · 会议室 3 间', desc: '本层为集团总部：前厅接待、三大开放办公区（运营/供应链/市场）、财务与人事分区、玻璃会议室、IT 机房、资本部与创始人办公室，茶水间在东侧。点任意区域查看部门动态。' };
function selectZone(z) {
  ZONES.forEach(o => { pads[o.id].material.opacity = z && o.id === z.id ? 0.25 : 0.06; });
  const d = z || OVERVIEW;
  hqInfo.innerHTML = `<div class="hqn">${d.name}<span>${d.head}</span></div><div class="hqd">${d.desc}</div>`;
  [...hqChips.children].forEach(c => c.classList.toggle('on', (c.dataset.zid || '') === (z ? z.id : '')));
}
ZONES.forEach(z => {
  const b = document.createElement('button');
  b.className = 'hqchip'; b.textContent = z.name; b.dataset.zid = z.id;
  b.onclick = () => selectZone(z);
  hqChips.appendChild(b);
});
const ov = document.createElement('button');
ov.className = 'hqchip on'; ov.textContent = '总部概况';
ov.onclick = () => selectZone(null);
hqChips.prepend(ov);
selectZone(null);
/* zone picking is handled by pickAt() in the controls section below */

/* ---------- orbit camera, touch controls, fullscreen, person sheet ---------- */
const orbit = { theta: -0.74, phi: 1.1, radius: 26, tx: 0, ty: 0, tz: 0.2 };
const ORBIT_HOME = { ...orbit };
function applyCam() {
  const sp = Math.sin(orbit.phi);
  camera.position.set(
    orbit.tx + orbit.radius * sp * Math.sin(orbit.theta),
    orbit.ty + orbit.radius * Math.cos(orbit.phi),
    orbit.tz + orbit.radius * sp * Math.cos(orbit.theta));
  camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
}
const hqFull = document.getElementById('hqFull');
const hqStage = document.getElementById('hqStage');
const hqSheet = document.getElementById('hqSheet');
function fitRenderer() {
  const w = fullMode ? hqStage.clientWidth : W();
  const h = fullMode ? hqStage.clientHeight : H();
  renderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function attach() {
  fullMode = true;
  hqStage.appendChild(renderer.domElement);
  orbit.radius = 33; orbit.theta = ORBIT_HOME.theta; orbit.phi = ORBIT_HOME.phi;
  orbit.tx = 0; orbit.tz = 0.2;
  fitRenderer();
  hideSheet();
}
function detach() {
  fullMode = false;
  glBox.appendChild(renderer.domElement);
  Object.assign(orbit, ORBIT_HOME);
  fitRenderer();
  hideSheet();
}
function enterFull() {
  if (fullMode) return;
  hqFull.classList.add('on');
  attach();
}
function exitFull() {
  hqFull.classList.remove('on');
  detach();
}
window.HQ3D = { orbit, attach, detach, enter: enterFull, exit: exitFull, zones: ZONES, selectZone, get full() { return fullMode; } };
document.getElementById('hqEnter').addEventListener('click', e => { e.stopPropagation(); enterFull(); });
document.getElementById('hqExit').addEventListener('click', exitFull);

const AVA_COLS = ['#E8890C', '#2F7FE0', '#1F9D66', '#7C5CE0', '#C0452F', '#149FB8', '#D98E04'];
function hashOf(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h; }
function showPerson(p) {
  const h = hashOf(p.name);
  const mood = 62 + h % 34, energy = 55 + (h * 7) % 44;
  const col = AVA_COLS[h % AVA_COLS.length];
  const bars = [...p.skills, ['状态', mood], ['体力', energy]].map(([k, v]) =>
    `<div class="sk"><span class="sl">${k}</span><span class="bar"><i style="width:${v}%;background:${v >= 85 ? '#1F9D66' : v >= 72 ? '#E8890C' : '#D98E04'}"></i></span><span class="sv">${v}</span></div>`).join('');
  hqSheet.innerHTML = `<button class="px" onclick="document.getElementById('hqSheet').classList.remove('on')">✕</button>
    <div class="pn2"><div class="pava" style="background:${col}">${p.name[0]}</div>
    <div><div class="pname">${p.name}</div><div class="prole">${p.role} · ${p.dept}</div></div></div>
    <div class="ptask">💼 ${p.task}</div>${bars}`;
  hqSheet.classList.add('on');
}
function showZoneSheet(z) {
  hqSheet.innerHTML = `<button class="px" onclick="document.getElementById('hqSheet').classList.remove('on')">✕</button>
    <div class="pn2"><div class="pava" style="background:#5A7A99">区</div>
    <div><div class="pname">${z.name}</div><div class="prole">${z.head}</div></div></div>
    <div class="ptask">${z.desc}</div>`;
  hqSheet.classList.add('on');
}
function hideSheet() { hqSheet.classList.remove('on'); }

/* pointer controls: card mode tap = enter; full mode drag = orbit, pinch = zoom, two-finger drag = pan, tap = pick */
const el = renderer.domElement;
const pointers = new Map();
let downAt = 0, downPos = null, pinchD = 0, moved = 0;
el.addEventListener('pointerdown', e => {
  if (!fullMode) { enterFull(); return; }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
  if (pointers.size === 1) { downAt = performance.now(); downPos = { x: e.clientX, y: e.clientY }; moved = 0; }
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchD = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
el.addEventListener('pointermove', e => {
  if (!fullMode || !pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moved += Math.abs(dx) + Math.abs(dy);
  if (pointers.size === 1) {
    orbit.theta -= dx * 0.0052;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * 0.0042, 0.58, 1.38);
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchD > 0) orbit.radius = THREE.MathUtils.clamp(orbit.radius * (pinchD / d), 11, 52);
    pinchD = d;
    // pan with the average movement
    const right = new THREE.Vector3(Math.cos(orbit.theta), 0, -Math.sin(orbit.theta));
    const fwd = new THREE.Vector3(-Math.sin(orbit.theta), 0, -Math.cos(orbit.theta));
    const s = orbit.radius * 0.0011;
    orbit.tx = THREE.MathUtils.clamp(orbit.tx - dx * s * right.x + dy * s * fwd.x, -11, 11);
    orbit.tz = THREE.MathUtils.clamp(orbit.tz - dx * s * right.z + dy * s * fwd.z, -8, 8);
  }
});
function endPointer(e) {
  if (!fullMode) return;
  const wasTap = pointers.size === 1 && moved < 8 && performance.now() - downAt < 400;
  pointers.delete(e.pointerId);
  if (wasTap && downPos) pickAt(downPos.x, downPos.y);
  if (pointers.size < 2) pinchD = 0;
}
el.addEventListener('pointerup', endPointer);
el.addEventListener('pointercancel', endPointer);
el.addEventListener('wheel', e => {
  if (!fullMode) return;
  e.preventDefault();
  orbit.radius = THREE.MathUtils.clamp(orbit.radius * (1 + e.deltaY * 0.001), 11, 52);
}, { passive: false });
const rayP = new THREE.Raycaster(); const ptrP = new THREE.Vector2();
function pickAt(cx, cy) {
  const r = el.getBoundingClientRect();
  ptrP.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  rayP.setFromCamera(ptrP, camera);
  const hits = rayP.intersectObjects(PEOPLE, true);
  if (hits.length) {
    let o = hits[0].object;
    while (o && !o.userData.person) o = o.parent;
    if (o) { showPerson(o.userData.person); return; }
  }
  // forgiving fallback: nearest person within 30px on screen
  let best = null, bestD = 30;
  const v = new THREE.Vector3();
  for (const g of PEOPLE) {
    v.copy(g.position); v.y += 1;
    // people parented to desk groups: use world position
    g.getWorldPosition(v); v.y += 1;
    v.project(camera);
    const sx = (v.x * 0.5 + 0.5) * r.width + r.left, sy = (-v.y * 0.5 + 0.5) * r.height + r.top;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < bestD) { bestD = d; best = g; }
  }
  if (best) { showPerson(best.userData.person); return; }
  const zh = rayP.intersectObjects(Object.values(pads));
  if (zh.length) { selectZone(zh[0].object.userData.zone); showZoneSheet(zh[0].object.userData.zone); }
  else hideSheet();
}

loop();


/* ================= office asset pack: purchasable items placed into the 3D office ================= */
const popAnims = [];
function tickPops(dt) {
  for (let i = popAnims.length - 1; i >= 0; i--) {
    const a = popAnims[i]; a.t += dt * 2.1;
    const u = Math.min(a.t, 1), c1 = 1.70158, c3 = c1 + 1;
    const f = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    a.g.scale.setScalar(0.35 + 0.65 * f);
    if (u >= 1) { a.g.scale.setScalar(1); popAnims.splice(i, 1); }
  }
}
function popIn(g, instant) { if (!instant) { g.scale.setScalar(0.35); popAnims.push({ g, t: 0 }); } }
function grp(x, y, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; }

function buildPrinter(scale = 1) { const g = cloneModel(MODELS.printer); g.scale.setScalar(scale); return g; }
function buildSofa(color = 0x8C5A3C) {
  const g = cloneModel(MODELS.sofa);
  g.traverse(o => { if (o.isMesh && o.material && o.material.name === 'SofaFabric') { o.material = o.material.clone(); o.material.color.set(color); } });
  return g;
}
function buildCoffeePro() { return cloneModel(MODELS.coffee); }
function buildServerRack() { const g = cloneModel(MODELS.server); registerLeds(g); return g; }
function buildBookshelf() { return cloneModel(MODELS.shelf); }
function buildCabinet() { return cloneModel(MODELS.cabinet); }
function buildProjector() {
  const g = cloneModel(MODELS.projector);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.9, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xBFE3FF, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }));
  cone.rotation.x = Math.PI / 2 - 0.22; cone.position.set(0, -0.72, -0.95); g.add(cone);
  return g;
}
function buildWhiteboard() {
  const g = cloneModel(MODELS.whiteboard);
  g.traverse(o => { if (o.isMesh && o.name === 'Board') o.material = new THREE.MeshBasicMaterial({ map: boardTex() }); });
  return g;
}
function buildSnackCab() { return cloneModel(MODELS.snack); }
function buildPurifier() { return cloneModel(MODELS.purifier); }

const ASSET_SLOTS = {
  ws: [[-10, 1.02], [-7.5, 1.02], [-5, 1.02], [-2, 1.02], [0.5, 1.02], [6.5, 1.02], [9, 1.02]].map(([x, z]) => ({ x, z, ry: Math.PI, used: false })),
  print: [{ x: 2.5, z: 1.5, used: false }, { x: 4.6, z: 1.5, used: false }],
  sofa: [{ x: 5.75, z: 7.3, ry: -2.6, used: false }, { x: 2, z: 6.9, ry: 2.8, used: false }, { x: -9.4, z: 4.35, ry: 0.5, used: false }],
  plant: [{ x: -11.7, z: -3.35, used: false }, { x: 11.7, z: -3.35, used: false }, { x: -3.2, z: 3.45, used: false }, { x: 2.4, z: 3.45, used: false }, { x: 11.8, z: 3.4, used: false }, { x: -11.85, z: 7.7, used: false }],
  coffee: [{ x: 5.25, z: 4.32, used: false }, { x: 3.3, z: 4.32, used: false }],
  server: [{ x: 4.45, z: -6.1, used: false }, { x: 5.12, z: -6.1, used: false }, { x: 5.79, z: -6.1, used: false }],
  shelf: [{ x: 11.9, z: 0.7, ry: -Math.PI / 2, used: false }, { x: 11.9, z: -1.8, ry: -Math.PI / 2, used: false }, { x: 3.3, z: 7.45, ry: Math.PI, used: false }],
  cabinet: [{ x: -9.7, z: -7.42, used: false }, { x: -8.75, z: -7.42, used: false }],
  projector: [{ x: 1, z: -5.8, used: false }],
  whiteboard: [{ x: -3.4, z: -3.3, used: false }, { x: 3.9, z: -3.3, used: false }],
  snack: [{ x: 5.95, z: 6.35, ry: -0.4, used: false }],
  purifier: [{ x: -11.6, z: 3.35, used: false }, { x: 11.65, z: -3.4, used: false }, { x: 0.35, z: 7.55, used: false }]
};
function takeSlot(kind) { const s = ASSET_SLOTS[kind].find(s => !s.used); if (s) s.used = true; return s || null; }
const WS_DEPTS = ['ops', 'supply', 'market'];
window.HQ = {
  slotsLeft(kind) { return ASSET_SLOTS[kind].filter(s => !s.used).length; },
  buy(id, instant = false) {
    let g = null;
    if (id === 'ws_basic' || id === 'ws_pro') {
      const s = takeSlot('ws'); if (!s) return false;
      const dept = WS_DEPTS[Math.floor(Math.abs(s.x) / 4) % 3];
      g = deskUnit(s.x, s.z, s.ry, { ops: 0x4A6B8A, supply: 0x4E7E86, market: 0x6E5A7E }[dept], true, staffFor(dept), id === 'ws_pro' ? 'pro' : 'std');
      popIn(g, instant);
      return true;
    }
    if (id === 'printer' || id === 'mfp') {
      const s = takeSlot('print'); if (!s) return false;
      g = buildPrinter(id === 'mfp' ? 1.25 : 1); g.position.set(s.x, 0, s.z);
    } else if (id === 'sofa') {
      const s = takeSlot('sofa'); if (!s) return false;
      g = buildSofa(); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry || 0;
    } else if (id === 'plant') {
      const s = takeSlot('plant'); if (!s) return false;
      plant(s.x, s.z, 1.3); return true;
    } else if (id === 'coffee') {
      const s = takeSlot('coffee'); if (!s) return false;
      g = buildCoffeePro(); g.position.set(s.x, 0.98, s.z);
    } else if (id === 'server') {
      const s = takeSlot('server'); if (!s) return false;
      g = buildServerRack(); g.position.set(s.x, 0, s.z);
    } else if (id === 'shelf') {
      const s = takeSlot('shelf'); if (!s) return false;
      g = buildBookshelf(); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry || 0;
    } else if (id === 'cabinet') {
      const s = takeSlot('cabinet'); if (!s) return false;
      g = buildCabinet(); g.position.set(s.x, 0, s.z);
    } else if (id === 'projector') {
      const s = takeSlot('projector'); if (!s) return false;
      g = buildProjector(); g.position.set(s.x, 3.45, s.z);
    } else if (id === 'whiteboard') {
      const s = takeSlot('whiteboard'); if (!s) return false;
      g = buildWhiteboard(); g.position.set(s.x, 0, s.z);
    } else if (id === 'snack') {
      const s = takeSlot('snack'); if (!s) return false;
      g = buildSnackCab(); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry || 0;
    } else if (id === 'purifier') {
      const s = takeSlot('purifier'); if (!s) return false;
      g = buildPurifier(); g.position.set(s.x, 0, s.z);
    }
    if (g) { scene.add(g); popIn(g, instant); return true; }
    return false;
  }
};
