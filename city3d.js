/* CityLive 3D: enter a city from the national map — procedural 3D city diorama
   Districts, traffic, our stores (enterable info), rivals, candidate plots. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const style = document.createElement('style');
style.textContent = `
#cityFull{position:fixed;inset:0;z-index:500;background:#10151B;display:none;flex-direction:column}
#cityFull.on{display:flex}
#cityBar{display:flex;align-items:center;gap:10px;padding:10px 12px;color:#EDEAE0;background:linear-gradient(180deg,#1B2129,#12161C)}
#cityBar button{background:#E8890C;color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800}
#cityBar .hint{margin-left:auto;font-size:11px;color:#9AA3AD}
#cityStage{flex:1;position:relative;overflow:hidden}
#cityStage canvas{width:100%;height:100%;display:block;filter:saturate(.88) contrast(1.06)}
#citySheet{position:absolute;left:10px;right:10px;bottom:12px;background:rgba(16,22,30,.93);color:#EDEAE0;border:1px solid rgba(243,194,107,.35);border-radius:14px;padding:12px 14px;display:none;backdrop-filter:blur(6px)}
#citySheet.on{display:block}
#citySheet h4{margin:0 0 4px;font-size:15px}
#citySheet p{margin:2px 0;font-size:12px;color:#B9C0C9;line-height:1.7}
#citySheet .x{position:absolute;right:10px;top:8px;background:none;border:none;color:#9AA3AD;font-size:16px}
`;
document.head.appendChild(style);

const overlay = document.createElement('div');
overlay.id = 'cityFull';
overlay.innerHTML = `<div id="cityBar"><button id="cityExit">← 返回地图</button><span id="cityTitle">3D 城市</span><span id="cityClock" style="font-size:12px;color:#F3C26B;font-weight:700"></span><button id="cityWx" style="background:#232B35;color:#EDEAE0;border:1px solid #3A4552"></button><span class="hint">拖动旋转 · 双指缩放 · 点门店/空地查看</span></div><div id="cityStage"></div><div id="citySheet"></div>`;
document.body.appendChild(overlay);
const stage = overlay.querySelector('#cityStage');
const sheet = overlay.querySelector('#citySheet');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

let scene = null, camera = null, cityGroup = null, cars = [], interactives = [], raf = 0, open = false;
let sunLight = null, hemiLight = null, ALLMATS = [], streetGlows = [], streetHeadMat = null, rainPts = null, snowPts = null, tlMats = [];
let cityHour = 10, cityDay = 214, wxIdx = 0, wxTimer = 0, wxManualHold = 0, lightningAt = 5 + Math.random() * 8, flashT = 0, carMats = null, tempBase = 24;
const WXS = [
  { k: 'sun', name: '晴', icon: '☀', fx: '到店客流平稳' },
  { k: 'cloud', name: '多云', icon: '☁', fx: '客流无明显变化' },
  { k: 'rain', name: '小雨', icon: '🌧', fx: '外卖 +24% · 到店 -8%' },
  { k: 'storm', name: '暴雨', icon: '⛈', fx: '外卖 +45% · 到店 -22%' },
  { k: 'snow', name: '雪', icon: '❄', fx: '热饮火锅 +30% · 车速下降' },
  { k: 'fog', name: '雾', icon: '🌫', fx: '到店 -12% · 能见度低' }
];
const orbit = { theta: -0.7, phi: 1.02, radius: 46, tx: 0, tz: 0 };

function hashN(str, salt) { let h = 7; const s = str + ':' + salt; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
const std = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function box(w, h, d, mat, x, y, z, parent) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; (parent || scene).add(q); return q; }

function winTex(base, litRatio, seed, rows = 12) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 128);
  const R = rng(seed);
  const step = 122 / rows;
  for (let y = 5; y < 122; y += step) for (let x = 5; x < 58; x += 9) {
    const lit = R() < litRatio;
    g.fillStyle = lit ? (R() < .6 ? '#FFD9A0' : '#CFE4F2') : 'rgba(40,52,66,.62)';
    g.fillRect(x, y, 6, Math.min(7, step - 2.5));
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function labelSprite(text, bg = '#0F1B2D', fg = '#F3C26B', scale = 1) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(6, 8, 244, 56, 14); g.fill();
  g.fillStyle = fg; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText(text, 128, 48);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  sp.scale.set(3.4 * scale, 0.96 * scale, 1);
  return sp;
}
function signPlane(text, w, color = '#FFC46B') {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 80;
  const g = cv.getContext('2d'); g.fillStyle = '#1D2733'; g.fillRect(0, 0, 320, 80);
  g.fillStyle = color; g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.fillText(text, 160, 55);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tx, emissive: 0xFFB35C, emissiveMap: tx, emissiveIntensity: .45, roughness: .6 }));
}

const RIVER_CITIES = ['上海市', '广州市', '武汉市', '南京市', '重庆市', '杭州市', '成都市', '天津市'];
function buildCity(cfg) {
  scene = new THREE.Scene();
  { const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; }
  scene.background = new THREE.Color(0xC7D2DC);
  scene.fog = new THREE.Fog(0xC7D2DC, 70, 130);
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  hemiLight = new THREE.HemisphereLight(0xE8EEF4, 0x5A5A50, 0.75); scene.add(hemiLight);
  const sun = new THREE.DirectionalLight(0xFFF1D6, 2.1);
  sun.position.set(26, 34, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -38; sun.shadow.camera.right = 38; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03;
  scene.add(sun); sunLight = sun;
  cityGroup = new THREE.Group(); scene.add(cityGroup);
  cars = []; interactives = [];
  const R = rng(hashN(cfg.city, 'layout'));
  const hasRiver = RIVER_CITIES.includes(cfg.city);

  // ground + road grid
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 56), std(0xB9B3A4, .95));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; cityGroup.add(ground);
  const roadM = std(0x3C4147, .9), lineM = new THREE.MeshBasicMaterial({ color: 0xE8E4D2 });
  const avenuesX = [-24, -12, 0, 12, 24], avenuesZ = [-16, -5.5, 5.5, 16];
  for (const x of avenuesX) { const r = box(3.2, 0.04, 56, roadM, x, 0.02, 0, cityGroup); r.castShadow = false; }
  for (const z of avenuesZ) { const r = box(76, 0.04, 3.2, roadM, 0, 0.02, z, cityGroup); r.castShadow = false; }
  for (const x of avenuesX) for (let z = -26; z < 27; z += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.8), lineM); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.045, z); cityGroup.add(d); }
  { // sidewalks (curbs) + street trees
    const walkM = std(0xCFC9BC, .95);
    for (const x of avenuesX) for (const s of [-2.05, 2.05]) { const w = box(0.9, 0.07, 56, walkM, x + s, 0.035, 0, cityGroup); w.castShadow = false; }
    for (const z of avenuesZ) for (const s of [-2.05, 2.05]) { const w = box(76, 0.07, 0.9, walkM, 0, 0.045, z + s, cityGroup); w.castShadow = false; }
    const trunkM = std(0x6B4A2E, .9), crownM = std(0x5E8452, .9);
    for (const x of avenuesX) for (let z = -25; z < 26; z += 6.5) {
      if (avenuesZ.some(az => Math.abs(z - az) < 3)) continue;
      const tx = x + (z % 13 === 0 ? 2.05 : -2.05), tz = z + (R() - .5);
      box(0.09, 0.9, 0.09, trunkM, tx, 0.45, tz, cityGroup).castShadow = false;
      const cr = new THREE.Mesh(new THREE.SphereGeometry(0.55 + R() * 0.25, 8, 7), crownM);
      cr.position.set(tx, 1.35, tz); cr.castShadow = true; cityGroup.add(cr);
    }
  }
  if (hasRiver) {
    const river = new THREE.Mesh(new THREE.PlaneGeometry(76, 6.5), std(0x5E84A6, .25, .1));
    river.rotation.x = -Math.PI / 2; river.position.set(0, 0.03, 24.5); river.receiveShadow = true; cityGroup.add(river);
    box(76, 0.5, 0.8, std(0x8A8378, .9), 0, 0.25, 21, cityGroup);
    for (const bx of [-12, 12]) { const br = box(4.4, 0.35, 7.5, std(0x9A958A, .8), bx, 0.32, 24.5, cityGroup); br.castShadow = false; }
  }

  // building materials: window facades (day map + night emissive) + glass curtain
  const P = (base, lit, seed, rows) => ({ d: winTex(base, lit, seed, rows), n: winTex('#232D3A', Math.min(.85, lit + .38), seed, rows) });
  const pairMid = [P('#7E8894', .27, hashN(cfg.city, 't1'), 12), P('#97A0A8', .21, hashN(cfg.city, 't2'), 12), P('#6E7A86', .32, hashN(cfg.city, 't3'), 12), P('#A89A86', .18, hashN(cfg.city, 't4'), 12)];
  const pairTall = [P('#7E8894', .3, hashN(cfg.city, 'tt1'), 20), P('#5E6A76', .36, hashN(cfg.city, 'tt2'), 20)];
  const pairLow = [P('#97A0A8', .2, hashN(cfg.city, 'tl1'), 6), P('#A89A86', .17, hashN(cfg.city, 'tl2'), 6)];
  const mkMat = pr => new THREE.MeshStandardMaterial({ map: pr.d, roughness: .85, emissive: 0xFFC98A, emissiveMap: pr.n, emissiveIntensity: 0 });
  const matMid = pairMid.map(mkMat), matTall = pairTall.map(mkMat), matLow = pairLow.map(mkMat);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8FB6C9, roughness: .14, metalness: .85 });
  const glassDark = new THREE.MeshStandardMaterial({ color: 0x5E7E94, roughness: .2, metalness: .8 });
  ALLMATS = [...matMid, ...matTall, ...matLow];
  const roofM = std(0x565D63, .9), terraM = std(0x8A4A38, .85), plinthM = std(0x4C4438, .9);
  const pickMat = (h, ti) => h > 8 ? matTall[ti % 2] : h < 4 ? matLow[ti % 2] : matMid[ti % 4];
  function roofGear(g, w, d, y, seedR) {
    const kind = seedR();
    if (kind < .3) { // water tank
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 10), roofM);
      t.position.set((seedR() - .5) * w * .4, y + 0.4, (seedR() - .5) * d * .4); t.castShadow = true; g.add(t);
    } else if (kind < .62) { // AC cluster
      for (let i = 0; i < 3; i++) box(0.55, 0.4, 0.55, roofM, (seedR() - .5) * w * .55, y + 0.2, (seedR() - .5) * d * .55, g);
    } else if (kind < .8) { // parapet rim
      box(w + .12, .22, .1, roofM, 0, y + .11, d / 2, g); box(w + .12, .22, .1, roofM, 0, y + .11, -d / 2, g);
      box(.1, .22, d + .12, roofM, w / 2, y + .11, 0, g); box(.1, .22, d + .12, roofM, -w / 2, y + .11, 0, g);
    } else { // green roof patch
      box(w * .6, .1, d * .6, std(0x6E8A58, .95), 0, y + .05, 0, g);
    }
  }
  function slab(g, w, h, d, mat, y) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = y + h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    return m;
  }
  function building(x, z, w, d, h, ti) {
    const g = new THREE.Group(); g.position.set(x, 0, z); cityGroup.add(g);
    box(w + .25, .3, d + .25, plinthM, 0, .15, 0, g); // plinth grounds the building
    const mat = pickMat(h, ti), form = R();
    if (h > 8.5 && form < .45) { // tiered setback tower
      slab(g, w, h * .46, d, mat, .3);
      slab(g, w * .76, h * .33, d * .76, mat, .3 + h * .46);
      slab(g, w * .52, h * .21, d * .52, mat, .3 + h * .79);
      roofGear(g, w * .52, d * .52, .3 + h, R);
    } else if (h > 8.5 && form < .7) { // glass curtain tower
      slab(g, w, h, d, ti % 2 ? glassMat : glassDark, .3);
      box(w * .3, .5, d * .3, roofM, 0, h + .55, 0, g);
    } else if (h > 4.2 && form < .5) { // podium + tower
      slab(g, w, 1.15, d, matLow[ti % 2], .3);
      const tw = w * .68, td = d * .68;
      const t = slab(g, tw, h - 1.15, td, mat, 1.45); t.position.x = (R() - .5) * .5;
      roofGear(g, tw, td, .3 + h, R);
    } else if (h <= 4.2 && form < .55) { // lowrise with pitched roof
      slab(g, w, h, d, mat, .3);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .74, .95, 4), terraM);
      roof.rotation.y = Math.PI / 4; roof.scale.z = Math.min(w, d) / Math.max(w, d);
      roof.position.y = .3 + h + .47; roof.castShadow = true; g.add(roof);
    } else { // slab block, sometimes L-shaped wing
      slab(g, w, h, d, mat, .3);
      if (form > .78) { const wg = slab(g, w * .55, h * .55, d * .9, mat, .3); wg.position.x = w * .72; wg.position.z = d * .05; }
      roofGear(g, w, d, .3 + h, R);
    }
    return g;
  }
  // district blocks between roads — varied subdivision per block
  const parkBlock = { bx: 1, bz: 0 };
  for (let bi = 0; bi < 4; bi++) for (let bj = 0; bj < 3; bj++) {
    const cx = -18 + bi * 12, cz = -10.75 + bj * 10.75;
    const centerDist = Math.hypot(cx / 20, cz / 14);
    if (bi === parkBlock.bx && bj === parkBlock.bz) { // park
      const pk = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 7.4), std(0x7A9A5E, .95));
      pk.rotation.x = -Math.PI / 2; pk.position.set(cx, 0.05, cz); pk.receiveShadow = true; cityGroup.add(pk);
      for (let i = 0; i < 9; i++) {
        const tx = cx + (R() - .5) * 7, tz = cz + (R() - .5) * 6;
        box(0.14, 0.7, 0.14, std(0x6B4A2E, .9), tx, 0.35, tz, cityGroup);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.75 + R() * 0.4, 10, 8), std(0x5E8452, .9));
        crown.position.set(tx, 1.25, tz); crown.castShadow = true; cityGroup.add(crown);
      }
      const lb = labelSprite('市民公园', '#2E4A2A', '#D8EBC8', .8); lb.position.set(cx, 3.4, cz); cityGroup.add(lb);
      continue;
    }
    if (bi === 2 && bj === 0) continue; // mall block handled below
    const H = () => centerDist < 0.55 ? 5.5 + R() * 5.5 : centerDist < 1 ? 3.2 + R() * 3.4 : 2.1 + R() * 2.2;
    const pat = R();
    if (bi === 2 && bj === 1) { // CBD landmark: cylindrical glass tower
      const g = new THREE.Group(); g.position.set(cx - 2.2, 0, cz - 1.9); cityGroup.add(g);
      box(5.6, .3, 5.6, plinthM, 0, .15, 0, g);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.45, 12.5, 18), glassMat);
      tw.position.y = 6.55; tw.castShadow = true; g.add(tw);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 10), roofM);
      spire.position.y = 14.1; g.add(spire);
      const lb = labelSprite('地标塔', '#33424F', '#CFE0EC', .75); lb.position.set(cx - 2.2, 16.2, cz - 1.9); cityGroup.add(lb);
      building(cx + 2.6, cz + 2, 3.4, 3.2, H(), 1);
      building(cx + 2.6, cz - 2.2, 3.2, 3, H(), 2);
    } else if (pat < .42) { // quad
      for (let i = 0; i < 4; i++) {
        if (R() < .1) continue;
        building(cx + (i % 2 ? 2.3 : -2.3) + (R() - .5) * .5, cz + (i < 2 ? -2 : 2) + (R() - .5) * .5, 3.1 + R() * .9, 2.9 + R() * .9, H(), (bi + bj + i) % 4);
      }
    } else if (pat < .68) { // twin slabs
      building(cx - 2.4, cz + (R() - .5), 4.2 + R() * .6, 3.6, H(), (bi + bj) % 4);
      building(cx + 2.5, cz + (R() - .5), 3.9 + R() * .6, 3.4, H() * (0.75 + R() * .3), (bi + bj + 1) % 4);
    } else if (pat < .86) { // single large block
      building(cx, cz, 6.4 + R(), 4.6 + R() * .8, H(), (bi + bj + 2) % 4);
    } else { // triple
      building(cx - 2.9, cz - 1.6, 3, 3, H(), 0);
      building(cx + 2.9, cz - 1.6, 3, 3, H() * .9, 1);
      building(cx, cz + 2.2, 4.6, 3, H() * .8, 2);
    }
    if (bj === 1 && bi === 2) { const lb = labelSprite('写字楼', '#33424F', '#CFE0EC', .75); lb.position.set(cx + 3, 10.5, cz); cityGroup.add(lb); }
    if (bj === 2 && bi === 0) { const lb = labelSprite('居民区', '#4A4238', '#EDE0C4', .75); lb.position.set(cx, 6, cz); cityGroup.add(lb); }
    if (bj === 0 && bi === 3) { const lb = labelSprite('大学城', '#3E4A3A', '#D8EBC8', .75); lb.position.set(cx, 6.5, cz); cityGroup.add(lb); }
  }
  // central mall + plaza with fountain
  const mall = new THREE.Group(); mall.position.set(6, 0, -12.3); cityGroup.add(mall);
  const mallBody = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 4.4), matMid[1]);
  mallBody.position.y = 1.7; mallBody.castShadow = true; mall.add(mallBody);
  box(9.4, .3, 4.8, plinthM, 0, .15, 0, mall);
  const mallSign = signPlane(cfg.city + ' 星火广场', 6.4); mallSign.position.set(0, 3.9, 0); mall.add(mallSign);
  const mallLb = labelSprite('核心商圈', '#0F1B2D', '#F3C26B', .85); mallLb.position.set(6, 5.6, -12.3); cityGroup.add(mallLb);
  {
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.07, 22), std(0xD8D2C2, .95));
    plaza.position.set(6, 0.035, -8.5); plaza.receiveShadow = true; cityGroup.add(plaza);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.98, 0.32, 16), std(0x8A94A0, .6));
    basin.position.set(6, 0.16, -8.5); basin.castShadow = true; cityGroup.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.05, 16), std(0x5E84A6, .2, .1));
    water.position.set(6, 0.33, -8.5); cityGroup.add(water);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), std(0xBFD9EA, .3));
    jet.position.set(6, 0.7, -8.5); cityGroup.add(jet);
    for (const [bx, bz] of [[4.2, -8.5], [7.8, -8.5], [6, -6.9]]) box(0.9, 0.12, 0.3, std(0x8A6A44, .8), bx, 0.3, bz, cityGroup);
  }

  // our stores: orange-signed buildings along the main street
  const storeSpots = [[-6, -3.6], [6.2, 7.4], [-18.5, 7.4], [18.5, -3.6], [-6, -18]];
  (cfg.stores || []).forEach((name, i) => {
    const [sx, sz] = storeSpots[i % storeSpots.length];
    const g = building(sx, sz, 4.4, 3.8, 3.1, 0);
    const sign = signPlane('星火餐厅', 3.6); sign.position.set(0, 2.5, 1.93); g.add(sign);
    const pin = labelSprite('★ ' + name, '#E8890C', '#FFFFFF', .8); pin.position.set(0, 4.6, 0); g.add(pin);
    const perRev = cfg.rev ? (cfg.rev / cfg.stores.length).toFixed(1) : '—';
    g.traverse(o => { o.userData.info = { kind: 'store', title: name + ' · 星火餐厅', html: `月营收 <b>¥${perRev}万</b> · 评分 ${(4.5 + (hashN(name, 's') % 5) / 10).toFixed(1)}<br>员工 ${9 + hashN(name, 'e') % 8} 人 · 翻台率 ${(2.6 + (hashN(name, 'f') % 12) / 10).toFixed(1)} · 状态：营业中` }; });
    interactives.push(g);
  });
  // rivals
  const rivalNames = ['老灶台', '川香阁', '巷子口'];
  [[-13, -18], [13, 7.4], [0.5, -18.5]].forEach(([sx, sz], i) => {
    const g = building(sx, sz, 4.2, 3.6, 3.6, 2);
    const sign = signPlane(rivalNames[i], 3.2, '#C9CDD2'); sign.position.set(0, 2.7, 1.83); g.add(sign);
    g.traverse(o => { o.userData.info = { kind: 'rival', title: '竞品 · ' + rivalNames[i], html: `同类直营品牌 · 人均 ¥${52 + hashN(rivalNames[i], 'p') % 30}<br>评分 ${(4.1 + (hashN(rivalNames[i], 's') % 7) / 10).toFixed(1)} · 晚市排队约 ${5 + hashN(rivalNames[i], 'q') % 12} 桌` }; });
    interactives.push(g);
  });
  // candidate plots (empty lots) — for expansion provinces, and one growth slot in store cities
  const candSpots = [[-18.5, -3.6], [18.5, 7.4], [0.5, 18.5]];
  const nCand = cfg.status === 'in' ? 1 : 2;
  for (let i = 0; i < nCand; i++) {
    const [sx, sz] = candSpots[i];
    const g = new THREE.Group(); g.position.set(sx, 0, sz); cityGroup.add(g);
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.6), std(0xCFC6AE, .95));
    lot.rotation.x = -Math.PI / 2; lot.position.y = 0.045; lot.receiveShadow = true; g.add(lot);
    box(5.4, 0.5, 0.08, std(0x8A8378, .8), 0, 0.25, -2.3, g); box(5.4, 0.5, 0.08, std(0x8A8378, .8), 0, 0.25, 2.3, g);
    const rent = 3.2 + (hashN(cfg.city, 'rent' + i) % 40) / 10;
    const flow = 1.8 + (hashN(cfg.city, 'flow' + i) % 30) / 10;
    const sc = Math.max(45, Math.min(94, Math.round(cfg.score + 6 - i * 9)));
    const board = signPlane('旺铺出租', 2.6, '#FFE9B8'); board.position.set(0, 1.5, 0); g.add(board);
    const pin = labelSprite('候选铺位', '#0F1B2D', '#F3C26B', .75); pin.position.set(0, 3.1, 0); g.add(pin);
    g.traverse(o => { o.userData.info = { kind: 'cand', title: '候选铺位 ' + (i + 1), html: `月租金 <b>¥${rent.toFixed(1)}万</b> · 日人流约 ${flow.toFixed(1)} 万<br>选址评分 <b>${sc} 分</b> · 面积 180㎡ · 临主街` }; });
    interactives.push(g);
  }
  // streetlights (glow at night)
  streetGlows = []; streetHeadMat = new THREE.MeshBasicMaterial({ color: 0x8A7A52 });
  {
    const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 128;
    const gg = glowCv.getContext('2d'); const gr = gg.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,205,120,.9)'); gr.addColorStop(1, 'rgba(255,205,120,0)');
    gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
    const glowTx = new THREE.CanvasTexture(glowCv);
    const poleM = std(0x39424C, .5, .5);
    for (const x of avenuesX) for (const z of [-5.5, 5.5]) {
      if (Math.abs(x) > 20 && z > 0) continue;
      box(0.09, 3.1, 0.09, poleM, x + 1.9, 1.55, z + 1.9, cityGroup).castShadow = false;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), streetHeadMat);
      head.position.set(x + 1.9, 3.15, z + 1.9); cityGroup.add(head);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx, transparent: true, opacity: 0, depthWrite: false }));
      sp.scale.set(2.6, 2.6, 1); sp.position.set(x + 1.9, 3.15, z + 1.9); cityGroup.add(sp);
      streetGlows.push(sp);
    }
  }
  // traffic lights at the central intersection
  tlMats = [];
  {
    const mkLight = (x, z, flip) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); cityGroup.add(g);
      box(0.08, 2.6, 0.08, std(0x2A2F34, .5, .4), 0, 1.3, 0, g);
      box(0.34, 0.95, 0.2, std(0x1C2126, .5), 0, 2.9, 0, g);
      const mats = {};
      [['r', 0xFF3524, 3.22], ['y', 0xFFB02E, 2.9], ['g', 0x2EFF7A, 2.58]].forEach(([k, c, y]) => {
        const m = new THREE.MeshBasicMaterial({ color: 0x23282E });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), m);
        lamp.position.set(0, y, flip ? -0.12 : 0.12); g.add(lamp);
        mats[k] = { m, c };
      });
      tlMats.push(mats);
    };
    mkLight(2.1, -3.5, false); mkLight(-2.1, -7.5, true);
  }
  // weather particles
  function makePts(n, size, color, opacity) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (R() - .5) * 78; pos[i * 3 + 1] = R() * 26; pos[i * 3 + 2] = (R() - .5) * 58; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false }));
    pts.frustumCulled = false; pts.visible = false; cityGroup.add(pts);
    return pts;
  }
  rainPts = makePts(850, 0.14, 0xAFC6D8, 0.65);
  snowPts = makePts(550, 0.2, 0xFFFFFF, 0.9);

  // traffic: cars loop the avenues
  const carCols = [0xC0452F, 0x4A6B8A, 0xE8E6DF, 0x39424D, 0x9A7B3F, 0x647680];
  const headM = new THREE.MeshBasicMaterial({ color: 0x6B6248 }), tailM = new THREE.MeshBasicMaterial({ color: 0x5A1410 });
  carMats = { headM, tailM };
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group();
    box(1.5, 0.42, 0.72, std(carCols[i % carCols.length], .4, .3), 0, 0.32, 0, g);
    box(0.8, 0.34, 0.66, std(0x2A3238, .3, .2), -0.05, 0.68, 0, g);
    for (const s of [-0.22, 0.22]) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), headM); h.position.set(0.76, 0.34, s); g.add(h);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), tailM); t.position.set(-0.76, 0.36, s); g.add(t);
    }
    for (const wx2 of [-0.48, 0.48]) for (const wz2 of [-0.37, 0.37]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), tailM);
      wh.rotation.x = Math.PI / 2; wh.position.set(wx2, 0.11, wz2); g.add(wh);
    }
    const horiz = i % 2 === 0;
    const lane = horiz ? avenuesZ[i % avenuesZ.length] + (i % 4 < 2 ? 0.8 : -0.8) : avenuesX[i % avenuesX.length] + (i % 4 < 2 ? 0.8 : -0.8);
    const speed = (5.5 + (i % 5)) * (i % 4 < 2 ? 1 : -1);
    const car = { g, horiz, lane, pos: -34 + (i * 4.3) % 68, speed, rush: i >= 12 };
    cars.push(car);
    cityGroup.add(g);
  }
}

/* ---------- controls / picking / loop ---------- */
function applyCam() {
  if (!camera) return;
  const r = orbit.radius;
  camera.position.set(orbit.tx + r * Math.sin(orbit.phi) * Math.sin(orbit.theta), r * Math.cos(orbit.phi), orbit.tz + r * Math.sin(orbit.phi) * Math.cos(orbit.theta));
  camera.lookAt(orbit.tx, 0, orbit.tz);
}
function fit() {
  const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight;
  renderer.setSize(w, h);
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
const ptrs = new Map(); let downAt = null, pinchD = 0;
stage.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
stage.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
  if (ptrs.size === 1) { orbit.theta -= dx * 0.006; orbit.phi = Math.max(0.55, Math.min(1.35, orbit.phi - dy * 0.005)); }
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinchD) orbit.radius = Math.max(18, Math.min(85, orbit.radius * pinchD / d));
    pinchD = d;
    orbit.tx = Math.max(-22, Math.min(22, orbit.tx - dx * 0.03)); orbit.tz = Math.max(-16, Math.min(16, orbit.tz - dy * 0.03));
  }
});
function endPtr(e) {
  const wasTap = downAt && ptrs.size === 1 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 8 && performance.now() - downAt.t < 400;
  ptrs.delete(e.pointerId);
  if (wasTap) pick(e);
  if (ptrs.size === 0) downAt = null;
}
stage.addEventListener('pointerup', endPtr);
stage.addEventListener('pointercancel', endPtr);
stage.addEventListener('wheel', e => { e.preventDefault(); orbit.radius = Math.max(18, Math.min(85, orbit.radius * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  if (!scene) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(interactives, true);
  const info = hits.length ? (hits[0].object.userData.info || (hits[0].object.parent && findInfo(hits[0].object))) : null;
  if (info) {
    const html = info.kind === 'store' ? info.html + `<br>当前天气（${WXS[wxIdx].name}）：${WXS[wxIdx].fx}` : info.html;
    sheet.innerHTML = `<button class="x" onclick="document.getElementById('citySheet').classList.remove('on')">✕</button><h4>${info.title}</h4><p>${html}</p>`;
    sheet.classList.add('on');
  } else sheet.classList.remove('on');
}
function findInfo(o) { let n = o; while (n) { if (n.userData && n.userData.info) return n.userData.info; n = n.parent; } return null; }

const clockEl = overlay.querySelector('#cityClock'), wxEl = overlay.querySelector('#cityWx');
wxEl.addEventListener('click', () => { wxIdx = (wxIdx + 1) % WXS.length; wxTimer = 0; wxManualHold = 60; });
const SKY_NIGHT = new THREE.Color(0x131B27), SKY_DAWN = new THREE.Color(0xD9B48F), SKY_DAY = new THREE.Color(0xC7D2DC), SKY_DUSK = new THREE.Color(0xDE9A5F), SKY_GRAY = new THREE.Color(0x9FA9B2), SKY_SNOW = new THREE.Color(0xD8DEE4);
const _c1 = new THREE.Color();
function skyColor(h, out) {
  if (h < 5) out.copy(SKY_NIGHT);
  else if (h < 7.5) out.lerpColors(SKY_NIGHT, SKY_DAWN, (h - 5) / 2.5);
  else if (h < 10) out.lerpColors(SKY_DAWN, SKY_DAY, (h - 7.5) / 2.5);
  else if (h < 16.5) out.copy(SKY_DAY);
  else if (h < 18.5) out.lerpColors(SKY_DAY, SKY_DUSK, (h - 16.5) / 2);
  else if (h < 20.5) out.lerpColors(SKY_DUSK, SKY_NIGHT, (h - 18.5) / 2);
  else out.copy(SKY_NIGHT);
  return out;
}
function dropPts(pts, fall, swayT) {
  const a = pts.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let y = a.getY(i) - fall * (0.7 + (i % 7) / 10);
    if (y < 0) y = 24 + (i % 5);
    a.setY(i, y);
    if (swayT) a.setX(i, a.getX(i) + Math.sin(swayT * 2 + i) * 0.01);
  }
  a.needsUpdate = true;
}
function updateDynamics(dt) {
  cityHour += dt * 0.5; if (cityHour >= 24) { cityHour -= 24; cityDay++; }
  const h = cityHour, wx = WXS[wxIdx];
  wxTimer += dt; if (wxManualHold > 0) wxManualHold -= dt;
  if (wxTimer > 25 && wxManualHold <= 0) { wxTimer = 0; let n; do { n = Math.floor(Math.random() * WXS.length); } while (n === wxIdx); wxIdx = n; }
  const dayF = Math.max(0, Math.sin((h - 6) / 12 * Math.PI));
  let sunI = 0.12 + dayF * 2.0;
  if (wx.k === 'cloud') sunI *= 0.55; else if (wx.k === 'rain') sunI *= 0.42; else if (wx.k === 'storm') sunI *= 0.3; else if (wx.k === 'snow') sunI *= 0.6; else if (wx.k === 'fog') sunI *= 0.5;
  flashT = Math.max(0, flashT - dt);
  if (wx.k === 'storm') { lightningAt -= dt; if (lightningAt <= 0) { flashT = 0.14; lightningAt = 5 + Math.random() * 9; } }
  if (sunLight) {
    sunLight.intensity = sunI + (flashT > 0 ? 2.6 : 0);
    const ang = (h - 6) / 12 * Math.PI;
    sunLight.position.set(Math.cos(ang) * 30, Math.max(5, Math.sin(ang) * 34), 14);
    sunLight.color.setHSL(0.09 + dayF * 0.03, 0.5 - dayF * 0.25, 0.72);
  }
  if (hemiLight) hemiLight.intensity = (0.22 + dayF * 0.55) * (wx.k === 'storm' ? 0.8 : 1) + (flashT > 0 ? 1.2 : 0);
  if (scene) {
    skyColor(h, _c1);
    if (wx.k === 'cloud') _c1.lerp(SKY_GRAY, 0.45); else if (wx.k === 'rain' || wx.k === 'storm') _c1.lerp(SKY_GRAY, 0.6);
    else if (wx.k === 'snow') _c1.lerp(SKY_SNOW, 0.5);
    scene.background.copy(_c1); scene.fog.color.copy(_c1);
    if (wx.k === 'fog') { scene.fog.near = 16; scene.fog.far = 52; }
    else if (wx.k === 'rain' || wx.k === 'storm') { scene.fog.near = 46; scene.fog.far = 105; }
    else { scene.fog.near = 70; scene.fog.far = 130; }
  }
  const dark = Math.max(0, 1 - dayF * 1.6);
  for (const m of ALLMATS) m.emissiveIntensity = dark * 0.85;
  for (const sp of streetGlows) sp.material.opacity = dark * 0.85;
  if (streetHeadMat) streetHeadMat.color.setHex(dark > 0.25 ? 0xFFD9A0 : 0x8A7A52);
  if (carMats) { carMats.headM.color.setHex(dark > 0.25 ? 0xFFE9B0 : 0x6B6248); carMats.tailM.color.setHex(dark > 0.25 ? 0xFF2A1A : 0x5A1410); }
  const showRain = wx.k === 'rain' || wx.k === 'storm';
  if (rainPts) { rainPts.visible = showRain; if (showRain) dropPts(rainPts, dt * (wx.k === 'storm' ? 30 : 20), 0); }
  if (snowPts) { snowPts.visible = wx.k === 'snow'; if (snowPts.visible) dropPts(snowPts, dt * 3.2, performance.now() / 1000); }
  const cyc = (performance.now() / 1000) % 8;
  tlMats.forEach((mats, i) => {
    const ph = (cyc + i * 4) % 8;
    const st = ph < 3.4 ? 'g' : ph < 4.2 ? 'y' : 'r';
    for (const k of ['r', 'y', 'g']) mats[k].m.color.setHex(k === st ? mats[k].c : 0x23282E);
  });
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  const phase = h < 5 ? '打烊' : h < 10 ? '早市' : h < 14 ? '午市' : h < 17 ? '下午茶' : h < 21 ? '晚市' : '夜宵';
  clockEl.textContent = `第 ${cityDay} 天 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${phase}`;
  const tOff = { sun: 2, cloud: 0, rain: -3, storm: -4, snow: -11, fog: -2 }[wx.k];
  wxEl.textContent = `${wx.icon} ${wx.name} ${Math.round(tempBase + tOff + (dayF - 0.5) * 3)}°`;
  return { h, wx, dark };
}

const clock = new THREE.Clock();
function loop() {
  if (!open) return;
  raf = requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const dyn = updateDynamics(dt);
  const rushHour = (dyn.h >= 7 && dyn.h < 9.5) || (dyn.h >= 16.5 && dyn.h < 19.5);
  const spdF = dyn.wx.k === 'rain' ? 0.6 : dyn.wx.k === 'storm' ? 0.5 : dyn.wx.k === 'snow' ? 0.55 : dyn.wx.k === 'fog' ? 0.7 : 1;
  for (const c of cars) {
    c.g.visible = !c.rush || rushHour;
    if (!c.g.visible) continue;
    c.pos += c.speed * spdF * dt;
    if (c.pos > 38) c.pos = -38; if (c.pos < -38) c.pos = 38;
    if (c.horiz) { c.g.position.set(c.pos, 0.05, c.lane); c.g.rotation.y = c.speed > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { c.g.position.set(c.lane, 0.05, c.pos); c.g.rotation.y = c.speed > 0 ? Math.PI : 0; }
  }
  applyCam();
  renderer.render(scene, camera);
}

window.CITY3D = {
  open(cfg) {
    tempBase = 19 + hashN(cfg.city, 'tmp') % 11; wxTimer = 0;
    buildCity(cfg);
    overlay.querySelector('#cityTitle').textContent = '3D 城市 · ' + cfg.city;
    orbit.theta = -0.7; orbit.phi = 0.8; orbit.radius = 58; orbit.tx = 0; orbit.tz = 0;
    sheet.classList.remove('on');
    overlay.classList.add('on');
    open = true;
    fit(); applyCam();
    clock.start();
    cancelAnimationFrame(raf); loop();
  },
  close() { open = false; cancelAnimationFrame(raf); overlay.classList.remove('on'); },
  setOrbit(o) { Object.assign(orbit, o); },
  setTime(h) { cityHour = h; },
  setWx(i) { wxIdx = i; wxTimer = 0; wxManualHold = 600; },
  state() { return { hour: cityHour, wx: WXS[wxIdx].name, clock: clockEl.textContent, wxText: wxEl.textContent }; },
  debugAt(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r2 = new THREE.Raycaster(); r2.setFromCamera({ x: v.x, y: v.y }, camera);
    const hits = r2.intersectObjects(interactives, true);
    return hits.slice(0, 3).map(h => ({ obj: h.object.type + '/' + (h.object.geometry && h.object.geometry.type), dist: Math.round(h.distance), info: !!(h.object.userData && h.object.userData.info) }));
  },
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
};
overlay.querySelector('#cityExit').addEventListener('click', () => window.CITY3D.close());
addEventListener('resize', () => { if (open) fit(); });
