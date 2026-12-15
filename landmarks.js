// 地标建筑真模型：广州塔 / 西塔(IFC) / 东塔(CTF) / 中信广场 / 天河体育中心
// v2.92 建模组：广州塔斜交格构化、地标立面窗格纹理、接触阴影、高度夸张与周边楼同口径。
// 程序化建模（真实高度与轮廓比例），通过 MapLibre 自定义图层与地图共享 GL 上下文渲染。
// v2.30 精细化：体育场碗体/看台分层/跑道球场/泛光灯，塔楼裙楼、冠部光带、竖向光条、
// 航空障碍灯；夜间亮灯随昼夜过渡的暗度连续点亮（读 CITYREAL.state().dark），不瞬间跳变。
// 性能：仍是同一个自定义图层；新增网格约 45 个小件（立面肋条用 InstancedMesh 一次绘制），
// 不新增图层、不新增每帧分配，render 里只改材质颜色/发光强度几个标量。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SITES = [
  { name: '广州塔', lngLat: [113.3240, 23.1089], build: cantonTower },
  { name: '广州国际金融中心（西塔）', lngLat: [113.3256, 23.1189], build: ifcTower },
  { name: '广州周大福金融中心（东塔）', lngLat: [113.3307, 23.1185], build: ctfTower },
  { name: '中信广场', lngLat: [113.3252, 23.1419], build: citicTower },
  { name: '天河体育中心', lngLat: [113.3205, 23.1408], build: tianheStadium }
];

const mats = [];
function stdMat(color, metalness, roughness, side) {
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, side: side || THREE.FrontSide });
  m.userData.base = new THREE.Color(color);
  mats.push(m);
  return m;
}
// 夜间发光材质：白天 dayI、夜里 nightI，render 按暗度连续插值
const glowMats = [];
function glowMat(color, emissive, dayI, nightI, side) {
  const m = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: dayI, metalness: 0.1, roughness: 0.5, side: side || THREE.FrontSide });
  m.userData.base = new THREE.Color(color);
  m.userData.dayI = dayI; m.userData.nightI = nightI;
  mats.push(m); glowMats.push(m);
  return m;
}
// 航空障碍灯：夜间闪烁（render 里按时间开关发光强度）
const beaconMats = [];
function beaconMat() {
  const m = glowMat(0x7A1F1F, 0xFF2A1E, 0.05, 2.4);
  beaconMats.push(m);
  return m;
}
let _facadeTex = null;
function facadeTex() {
  if (_facadeTex) return _facadeTex;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  let seed = 23; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 3; y < 124; y += 9) for (let x = 3; x < 124; x += 7) {
    const r = rnd();
    g.fillStyle = r < 0.16 ? 'rgba(255,255,255,0.85)' : r < 0.3 ? 'rgba(120,150,180,0.55)' : 'rgba(52,72,96,0.62)';
    g.fillRect(x, y, 4.6, 6.2);
  }
  g.fillStyle = 'rgba(240,244,248,0.9)';
  for (let x = 0; x <= 128; x += 14) g.fillRect(x, 0, 1.6, 128);
  _facadeTex = new THREE.CanvasTexture(cv);
  _facadeTex.wrapS = _facadeTex.wrapT = THREE.RepeatWrapping;
  _facadeTex.repeat.set(6, 18);
  _facadeTex.colorSpace = THREE.SRGBColorSpace;
  return _facadeTex;
}
function facadeMat(color, metalness, roughness) {
  const m = stdMat(color, metalness, roughness);
  try { m.map = facadeTex(); m.needsUpdate = true; } catch (e) {}
  return m;
}
function contactShadow(rx, rz, op) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({ color: 0x2A3646, transparent: true, opacity: op || 0.22, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.set(rx * 0.34, 0.6, -rz * 0.18);
  m.renderOrder = -1;
  return m;
}
function beacon(x, y, z, r) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r || 1.6, 10, 8), beaconMat());
  b.position.set(x, y, z);
  return b;
}

// 通用放样：cross(θ)->[x,z] 单位轮廓，sections=[{y, s}] 逐层缩放；cap=false 时不封顶
// （体育场碗体/光带是开口环面，封顶会盖住看台与球场）
function loft(cross, sections, seg = 72, cap = true) {
  const pos = [], idx = [], uv = [];
  for (const sec of sections) {
    for (let i = 0; i < seg; i++) {
      const th = (i / seg) * Math.PI * 2;
      const [x, z] = cross(th);
      pos.push(x * sec.s, sec.y, z * sec.s);
      uv.push(i / seg, sec.y / 26);
    }
  }
  for (let r = 0; r < sections.length - 1; r++) {
    for (let i = 0; i < seg; i++) {
      const a = r * seg + i, b = r * seg + (i + 1) % seg, c = a + seg, d = b + seg;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (cap) {
    const topY = sections[sections.length - 1].y;
    const centerIdx = pos.length / 3;
    pos.push(0, topY, 0); uv.push(0.5, topY / 26);
    const last = (sections.length - 1) * seg;
    for (let i = 0; i < seg; i++) idx.push(last + i, centerIdx, last + (i + 1) % seg);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cantonTower() {
  const grp = new THREE.Group();
  const steel = stdMat(0xD6DEE6, 0.24, 0.44);
  const profPts = [[25, 0], [25.5, 24], [22, 84], [17.5, 164], [13, 244], [11.2, 292], [12.2, 344], [15, 404], [16.8, 444], [14.5, 454], [2, 458]];
  const prof = profPts.map(p => new THREE.Vector2(p[0], p[1]));
  const coreMat = stdMat(0x8FA6BC, 0.12, 0.5);
  coreMat.transparent = true; coreMat.opacity = 0.2;
  const core = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), coreMat);
  core.scale.set(0.8, 1, 0.8);
  grp.add(core);
  // 斜交格构：沿剖面半径布双向斜杆（实例化一次绘制），细腰双曲面剪影
  const radiusAt = y => {
    for (let i = 0; i < profPts.length - 1; i++) {
      const a = profPts[i], b = profPts[i + 1];
      if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * ((y - a[1]) / Math.max(1, b[1] - a[1]));
    }
    return 12;
  };
  const LEVELS = 13, AROUND = 24;
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 6), steel, LEVELS * AROUND * 2);
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), scl = new THREE.Vector3();
    let n = 0;
    for (let lv = 0; lv < LEVELS; lv++) {
      const y0 = 6 + lv * 35, y1 = y0 + 35;
      const r0 = radiusAt(y0) + 0.4, r1 = radiusAt(y1) + 0.4;
      for (let i = 0; i < AROUND; i++) {
        for (const sgn of [1, -1]) {
          const a0 = (i / AROUND) * Math.PI * 2, a1 = ((i + sgn) / AROUND) * Math.PI * 2;
          va.set(Math.cos(a0) * r0, y0, Math.sin(a0) * r0);
          vb.set(Math.cos(a1) * r1, y1, Math.sin(a1) * r1);
          mid.addVectors(va, vb).multiplyScalar(0.5);
          dir.subVectors(vb, va);
          const len = dir.length();
          q.setFromUnitVectors(up, dir.normalize());
          scl.set(1, len, 1);
          m4.compose(mid, q, scl);
          rods.setMatrixAt(n++, m4);
        }
      }
    }
  }
  grp.add(rods);
  for (const [h, r] of [[64, 21.6], [144, 16.2], [224, 12.6], [292, 11.4], [364, 13.2], [424, 16.2]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.5, 0.85, 8, 48), steel);
    ring.rotation.x = Math.PI / 2; ring.position.y = h;
    grp.add(ring);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.4, 142, 10), steel);
  mast.position.y = 458 + 71;
  grp.add(mast);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.5, 14, 8), steel);
  tip.position.y = 600 + 5;
  grp.add(tip);
  // 裙楼基座 + 观光层玻璃环 + 腰部/顶部光带 + 塔尖障碍灯
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(36, 42, 10, 40), stdMat(0xB9AC93, 0.08, 0.6));
  podium.position.y = 5; grp.add(podium);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(17.6, 16.4, 7, 40), stdMat(0x5E84AC, 0.2, 0.3));
  deck.position.y = 433; grp.add(deck);
  for (const [h, r, c] of [[292, 12.2, 0x53D8F5], [433, 18.1, 0xF5C86B], [454, 15.2, 0xF5C86B]]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.7, 6, 48), glowMat(0x33404E, c, 0.04, 1.9));
    band.rotation.x = Math.PI / 2; band.position.y = h;
    grp.add(band);
  }
  grp.add(beacon(0, 612, 0, 1.8));
  return grp;
}

function ifcTower() {
  const grp = new THREE.Group();
  const cross = th => { const r = 34 * (0.86 + 0.14 * Math.cos(3 * th)); return [r * Math.cos(th), r * Math.sin(th)]; };
  const geo = loft(cross, [{ y: 0, s: 1.0 }, { y: 110, s: 0.97 }, { y: 220, s: 0.93 }, { y: 330, s: 0.88 }, { y: 439, s: 0.83 }]);
  grp.add(new THREE.Mesh(geo, facadeMat(0xB9D2E6, 0.16, 0.32)));
  // 裙楼 + 冠部光带（沿三瓣轮廓放样）+ 三瓣竖向光条 + 障碍灯
  const podium = new THREE.Mesh(new THREE.BoxGeometry(92, 13, 92), stdMat(0xC4B498, 0.08, 0.58));
  podium.position.y = 6.5; grp.add(podium);
  grp.add(new THREE.Mesh(loft(cross, [{ y: 424, s: 0.845 }, { y: 439, s: 0.835 }], 72, false), glowMat(0x2C3E50, 0x9ADCFB, 0.03, 1.7, THREE.DoubleSide)));
  const stripMat = glowMat(0x2C3E50, 0xF5C86B, 0.02, 1.25);
  for (const th of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 408, 1.3), stripMat);
    strip.position.set(Math.cos(th) * 32.6, 214, Math.sin(th) * 32.6);
    grp.add(strip);
  }
  grp.add(beacon(0, 443, 0, 1.7));
  return grp;
}

function ctfTower() {
  const grp = new THREE.Group();
  const cross = th => { const c = Math.cos(th), s = Math.sin(th); const px = 31 * Math.sign(c) * Math.pow(Math.abs(c), 0.5), pz = 31 * Math.sign(s) * Math.pow(Math.abs(s), 0.5); return [px, pz]; };
  const geo = loft(cross, [{ y: 0, s: 1.0 }, { y: 150, s: 0.95 }, { y: 300, s: 0.89 }, { y: 450, s: 0.84 }, { y: 500, s: 0.80 }, { y: 530, s: 0.72 }]);
  grp.add(new THREE.Mesh(geo, facadeMat(0xC2D6E6, 0.16, 0.34)));
  // 裙楼 + 冠部光带 + 四角竖向光条 + 障碍灯
  const podium = new THREE.Mesh(new THREE.BoxGeometry(88, 14, 88), stdMat(0xBCAE94, 0.08, 0.58));
  podium.position.y = 7; grp.add(podium);
  grp.add(new THREE.Mesh(loft(cross, [{ y: 514, s: 0.745 }, { y: 530, s: 0.725 }], 72, false), glowMat(0x2C3E50, 0xF5C86B, 0.03, 1.8, THREE.DoubleSide)));
  const stripMat = glowMat(0x2C3E50, 0x9ADCFB, 0.02, 1.15);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 498, 1.3), stripMat);
    strip.position.set(sx * 25.2, 259, sz * 25.2);
    grp.add(strip);
  }
  grp.add(beacon(0, 534, 0, 1.7));
  return grp;
}

// 天河体育中心：椭圆碗体（外墙立面肋条 + 屋面环 + 三层看台分色 + 跑道 + 草坪条纹 + 四角泛光灯）
function tianheStadium() {
  const grp = new THREE.Group();
  const RX = 116, RZ = 90;
  const ellipse = th => [RX * Math.cos(th), RZ * Math.sin(th)];
  // 外墙：下部石材、上部玻璃幕墙分色
  grp.add(new THREE.Mesh(loft(ellipse, [{ y: 0, s: 1.0 }, { y: 13, s: 1.015 }], 72, false), stdMat(0xC9BBA0, 0.08, 0.6)));
  grp.add(new THREE.Mesh(loft(ellipse, [{ y: 13, s: 1.015 }, { y: 30, s: 0.995 }, { y: 37, s: 0.955 }], 72, false), stdMat(0x7FA3C4, 0.18, 0.34)));
  // 立面竖肋：56 根实例化，一次绘制
  const rib = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 35, 1.4), stdMat(0xE4DCC8, 0.1, 0.5), 56);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 56; i++) {
    const th = (i / 56) * Math.PI * 2;
    e.set(0, -th, 0); q.setFromEuler(e);
    v.set(RX * 1.008 * Math.cos(th), 18, RZ * 1.008 * Math.sin(th));
    m4.compose(v, q, one);
    rib.setMatrixAt(i, m4);
  }
  grp.add(rib);
  // 屋面环 + 夜里亮起的檐口光带
  grp.add(new THREE.Mesh(loft(ellipse, [{ y: 37, s: 0.955 }, { y: 41, s: 0.9 }], 72, false), stdMat(0xD8DEE4, 0.22, 0.42, THREE.DoubleSide)));
  grp.add(new THREE.Mesh(loft(ellipse, [{ y: 36.4, s: 0.962 }, { y: 38.2, s: 0.945 }], 72, false), glowMat(0x33404E, 0xF5C86B, 0.03, 1.9, THREE.DoubleSide)));
  // 看台三层分色（内壁，双面）
  const tiers = [[41, 0.9, 32, 0.815, 0x8FA8BE], [32, 0.815, 22, 0.72, 0x7494B4], [22, 0.72, 11, 0.625, 0x5E84AC]];
  for (const [y0, s0, y1, s1, c] of tiers) {
    grp.add(new THREE.Mesh(loft(ellipse, [{ y: y0, s: s0 }, { y: y1, s: s1 }], 72, false), stdMat(c, 0.05, 0.7, THREE.DoubleSide)));
  }
  // 跑道（陶红环）+ 草坪 + 剪草条纹（条纹压在跑道环之下，端头被环面盖住）
  const track = new THREE.Mesh(new THREE.RingGeometry(0.76, 1, 72), stdMat(0xB4552F, 0.02, 0.85, THREE.DoubleSide));
  track.rotation.x = -Math.PI / 2; track.scale.set(82, 61, 1); track.position.y = 6.2; grp.add(track);
  const pitch = new THREE.Mesh(new THREE.CircleGeometry(1, 56), stdMat(0x4E9A4C, 0.02, 0.9, THREE.DoubleSide));
  pitch.rotation.x = -Math.PI / 2; pitch.scale.set(63, 47, 1); pitch.position.y = 5.8; grp.add(pitch);
  const stripeA = stdMat(0x57A854, 0.02, 0.9), stripeB = stdMat(0x478F45, 0.02, 0.9);
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(18, 0.25, 80), i % 2 ? stripeA : stripeB);
    st.position.set(-45 + i * 18, 5.95, 0);
    grp.add(st);
  }
  // 四角泛光灯塔：夜里灯头点亮
  const mastMat = stdMat(0x9AA6B2, 0.3, 0.45);
  const lampMat = glowMat(0x3A4656, 0xFFF3D6, 0.05, 3.2);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 54, 8), mastMat);
    mast.position.set(sx * RX * 0.86, 27, sz * RZ * 0.86);
    grp.add(mast);
    const head = new THREE.Mesh(new THREE.BoxGeometry(13, 5.5, 1.6), lampMat);
    head.position.set(sx * RX * 0.86, 55, sz * RZ * 0.86);
    head.rotation.y = Math.atan2(sx, sz) + Math.PI / 2;
    head.rotation.x = 0.35;
    grp.add(head);
  }
  // 南入口雨棚
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(46, 2.2, 14), stdMat(0xD8DEE4, 0.2, 0.45));
  canopy.position.set(0, 12, RZ + 5);
  grp.add(canopy);
  return grp;
}

function citicTower() {
  const grp = new THREE.Group();
  const stone = stdMat(0xAFA393, 0.08, 0.62);
  const glass = facadeMat(0xA9C2D8, 0.16, 0.36);
  const body = new THREE.Mesh(new THREE.BoxGeometry(46, 330, 34), glass); body.position.y = 165; grp.add(body);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(38, 28, 28), stone); t2.position.y = 344; grp.add(t2);
  const t3 = new THREE.Mesh(new THREE.BoxGeometry(29, 18, 22), stone); t3.position.y = 367; grp.add(t3);
  for (const sx of [-13, 13]) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 19, 8), stone);
    sp.position.set(sx, 381.5, 0);
    grp.add(sp);
    grp.add(beacon(sx, 392, 0, 1.3));
  }
  // 裙楼 + 立面横向光带（夜里逐层亮起的楼层线）
  const podium = new THREE.Mesh(new THREE.BoxGeometry(78, 12, 62), stone);
  podium.position.y = 6; grp.add(podium);
  const bandMat = glowMat(0x3A3A34, 0xFFD98A, 0.02, 1.1);
  for (const y of [66, 132, 198, 264, 322]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(47.2, 1.7, 35.2), bandMat);
    band.position.y = y;
    grp.add(band);
  }
  return grp;
}


// v2.99 地标扩围：深圳/上海/北京/杭州地标按 DynCity.landmarkPlan 编排
// （轮廓剖面/真实高度/占地/色调）通用放样建模；广州沿用上面五处精细模型。
let curCity = '广州市', curSiteNames = SITES.map(x => x.name);
function genericLandmark(s) {
  const grp = new THREE.Group();
  const tone = new THREE.Color(s.tone || '#A8BCD0').getHex();
  const r = Math.max(6, (s.footprintM || 50) / 2);
  const cross = th => [r * Math.cos(th), r * Math.sin(th)];
  const sections = (s.profile || [[0, 1], [1, 0.6]]).map(p => ({ y: Math.max(0, p[0]) * s.heightM, s: Math.max(0.03, p[1]) }));
  const body = new THREE.Mesh(loft(cross, sections, Math.min(64, s.loftSegments || 40)), facadeMat(tone, 0.16, 0.36));
  grp.add(body);
  // 冠部光带：入夜亮灯（glowMat 随暗度连续点亮）
  const topW = sections[sections.length - 1].s;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * topW * 1.02, r * topW * 1.02, Math.max(2, s.heightM * 0.012), 40, 1, true),
    glowMat(tone, new THREE.Color((s.night && s.night.litTone) || '#FFD98A').getHex(), 0.04, 1.5));
  band.position.y = s.heightM * ((s.night && s.night.crownBand && s.night.crownBand.heightRatio) || 0.985);
  grp.add(band);
  if ((s.night && s.night.aviationLight) ? s.night.aviationLight.present : s.heightM >= 200) grp.add(beacon(0, s.heightM + 2, 0, 1.6));
  if (s.aspect && s.aspect > 1) grp.scale.x = s.aspect;
  if (s.leanDeg) grp.rotation.z = s.leanDeg * Math.PI / 180;
  return grp;
}
function sitesForCity(city) {
  const c = typeof city === 'string' ? city : '';
  if (!c || c === '广州市' || c === '广州') return SITES;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && DynCity.landmarkPlan) {
      const plan = DynCity.landmarkPlan({ city: c });
      if (plan && plan.known && plan.sites.length) {
        return plan.sites.map(s => ({
          name: s.name, lngLat: s.lngLat,
          shadowR: [Math.max(24, s.contactShadow.radiusM), Math.max(18, s.contactShadow.radiusM * 0.8)],
          build: () => genericLandmark(s)
        }));
      }
    }
  } catch (e) {}
  return []; // 未收录城市不摆别城地标
}
function disposeScene() {
  if (!scene) return;
  scene.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material !== _facadeTex) { try { o.material.dispose(); } catch (e) {} }
  });
  mats.length = 0; glowMats.length = 0; beaconMats.length = 0;
}

let renderer = null, scene = null, camera = null, curMap = null, darkSmooth = 0, siteInners = [];
let labelMarkers = [];
function refreshLabels() {
  for (const m of labelMarkers) { try { m.remove(); } catch (e) {} }
  labelMarkers = [];
  if (!curMap || typeof DynCity === 'undefined' || !DynCity.landmarkPlan) return;
  try {
    const plan = DynCity.landmarkPlan({ city: curCity });
    if (!plan || !plan.labels || !plan.labels.visible) return;
    for (const it of plan.labels.items) {
      const el = document.createElement('div');
      el.textContent = it.text;
      el.style.cssText = 'background:rgba(10,24,40,.82);color:#f3d98b;border:1px solid rgba(243,217,139,.55);border-radius:6px;padding:2px 8px;font-size:12px;white-space:nowrap;pointer-events:none;transform:translateY(-14px)';
      labelMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(it.lngLat).addTo(curMap));
    }
  } catch (e) {}
}
let hemiLight = null, sunLight = null;
const SUN_DAY = new THREE.Color(0xFFF1D8), SUN_NIGHT = new THREE.Color(0x7E96C4);

function buildScene(map) {
  scene = new THREE.Scene();
  hemiLight = new THREE.HemisphereLight(0xBDD3E8, 0x8A7F63, 0.85);
  scene.add(hemiLight);
  sunLight = new THREE.DirectionalLight(0xFFF1D8, 1.15);
  sunLight.position.set(-0.55, 0.85, 0.5);
  scene.add(sunLight);
  camera = new THREE.Camera();
  siteInners = [];
  const sites = sitesForCity(curCity);
  curSiteNames = sites.map(x => x.name);
  for (const site of sites) {
    const inner = site.build();
    const shadowR = site.shadowR || (site.name.includes('体育') ? [150, 118] : site.name.includes('广州塔') ? [58, 44] : [72, 54]);
    inner.add(contactShadow(shadowR[0], shadowR[1], 0.2));
    const obj = new THREE.Group();
    obj.add(inner);
    siteInners.push(inner);
    const mc = maplibregl.MercatorCoordinate.fromLngLat(site.lngLat, 0);
    const s = mc.meterInMercatorCoordinateUnits() * 1.05;
    const m = new THREE.Matrix4().makeTranslation(mc.x, mc.y, mc.z)
      .scale(new THREE.Vector3(s, -s, s))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    obj.applyMatrix4(m);
    scene.add(obj);
  }
}

const layer = {
  id: 'landmarks3d',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    renderer.autoClear = false;
    buildScene(map);
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.68;
    } catch (e) {}
  },
  render(gl, args) {
    if (!renderer || !scene) return;
    // 暗度优先读地图昼夜过渡的连续值（0 白天 → 1 深夜），旧口径只有 night 布尔时退回二值再平滑
    let darkTarget = 0;
    try {
      const st = window.CITYREAL && window.CITYREAL.state && window.CITYREAL.state();
      if (st) darkTarget = typeof st.dark === 'number' ? Math.max(0, Math.min(1, st.dark)) : (st.night ? 1 : 0);
    } catch (e) {}
    darkSmooth += (darkTarget - darkSmooth) * 0.1;
    if (Math.abs(darkTarget - darkSmooth) < 0.001) darkSmooth = darkTarget;
    for (const m of mats) {
      m.color.copy(m.userData.base).multiplyScalar(1 - darkSmooth * 0.52);
    }
    for (const m of glowMats) {
      m.emissiveIntensity = m.userData.dayI + (m.userData.nightI - m.userData.dayI) * darkSmooth;
    }
    // 障碍灯夜间闪烁：覆盖上面给的连续强度
    const blink = (performance.now() % 1600) < 800 ? 1 : 0.06;
    for (const m of beaconMats) m.emissiveIntensity = 0.05 + darkSmooth * 2.35 * blink;
    if (hemiLight) hemiLight.intensity = 0.85 - darkSmooth * 0.47;
    if (sunLight) {
      sunLight.intensity = 1.15 - darkSmooth * 0.8;
      sunLight.color.copy(SUN_DAY).lerp(SUN_NIGHT, darkSmooth);
    }
    if (scene.environmentIntensity !== undefined) scene.environmentIntensity = 0.68 - darkSmooth * 0.38;
    // 高度夸张与周边楼同口径（HEXAG 停靠点折算六成，超高层不冲天）
    try {
      const z = curMap ? curMap.getZoom() : 13.7;
      const stops = [[12.2, 3.0], [13.0, 2.2], [13.8, 1.65], [14.6, 1.35], [15.5, 1.18], [16.5, 1.08]];
      let f = stops[stops.length - 1][1];
      for (let i = 0; i < stops.length - 1; i++) {
        if (z >= stops[i][0] && z <= stops[i + 1][0]) { f = stops[i][1] + (stops[i + 1][1] - stops[i][1]) * ((z - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); break; }
      }
      if (z < stops[0][0]) f = stops[0][1];
      const sy = 1 + (f - 1) * 0.6;
      for (const inner of siteInners) inner.scale.y = sy;
    } catch (e) {}
    camera.projectionMatrix = new THREE.Matrix4().fromArray(Array.isArray(args) ? args : args.defaultProjectionData.mainMatrix);
    renderer.resetState();
    renderer.render(scene, camera);
    if (curMap) curMap.triggerRepaint();
  }
};

window.__LM = () => ({ scene, mats });
window.LANDMARKS = {
  _debug() { const out = { scene: !!scene, children: scene ? scene.children.length : 0, renderer: !!renderer, sites: curSiteNames.slice(), city: curCity, dark: +darkSmooth.toFixed(3), glow: glowMats.length, beacons: beaconMats.length }; if (scene) { out.boxes = scene.children.filter(c => c.type !== 'HemisphereLight' && c.type !== 'DirectionalLight').map(c => { const b = new THREE.Box3().setFromObject(c); return { min: [b.min.x.toFixed(4), b.min.y.toFixed(4), b.min.z.toFixed(6)], max: [b.max.x.toFixed(4), b.max.y.toFixed(4), b.max.z.toFixed(6)] }; }); const mc = maplibregl.MercatorCoordinate.fromLngLat([113.3256, 23.1189], 0); out.ifcMerc = [mc.x.toFixed(4), mc.y.toFixed(4), mc.z.toFixed(6), mc.meterInMercatorCoordinateUnits().toExponential(2)]; } return out; },
  attach(map, city) {
    if (city) curCity = city;
    if (curMap === map && map.getLayer && map.getLayer('landmarks3d')) { this.setCity(curCity); return; }
    curMap = map;
    try { if (!map.getLayer('landmarks3d')) map.addLayer(layer); } catch (e) {}
  },
  setCity(city) {
    if (!city || city === curCity && scene) return;
    curCity = city;
    if (!curMap || !scene) return;
    const env = scene.environment, envI = scene.environmentIntensity;
    disposeScene();
    buildScene(curMap);
    refreshLabels();
    if (env) { scene.environment = env; scene.environmentIntensity = envI; }
    try { curMap.triggerRepaint(); } catch (e) {}
  },
  refreshLabels() { refreshLabels(); },
  setVisible(v) {
    if (curMap) { try { curMap.setLayoutProperty('landmarks3d', 'visibility', v ? 'visible' : 'none'); } catch (e) {} }
  }
};
