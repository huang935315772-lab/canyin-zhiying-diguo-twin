// 地标建筑真模型：广州塔 / 西塔(IFC) / 东塔(CTF) / 中信广场
// 程序化建模（真实高度与轮廓比例），通过 MapLibre 自定义图层与地图共享 GL 上下文渲染。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SITES = [
  { name: '广州塔', lngLat: [113.3240, 23.1089], build: cantonTower },
  { name: '广州国际金融中心（西塔）', lngLat: [113.3256, 23.1189], build: ifcTower },
  { name: '广州周大福金融中心（东塔）', lngLat: [113.3307, 23.1185], build: ctfTower },
  { name: '中信广场', lngLat: [113.3252, 23.1419], build: citicTower }
];

const mats = [];
function stdMat(color, metalness, roughness) {
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  m.userData.base = new THREE.Color(color);
  mats.push(m);
  return m;
}

// 通用放样：cross(θ)->[x,z] 单位轮廓，sections=[{y, s}] 逐层缩放
function loft(cross, sections, seg = 72) {
  const pos = [], idx = [];
  for (const sec of sections) {
    for (let i = 0; i < seg; i++) {
      const th = (i / seg) * Math.PI * 2;
      const [x, z] = cross(th);
      pos.push(x * sec.s, sec.y, z * sec.s);
    }
  }
  for (let r = 0; r < sections.length - 1; r++) {
    for (let i = 0; i < seg; i++) {
      const a = r * seg + i, b = r * seg + (i + 1) % seg, c = a + seg, d = b + seg;
      idx.push(a, c, b, b, c, d);
    }
  }
  const topY = sections[sections.length - 1].y;
  const centerIdx = pos.length / 3;
  pos.push(0, topY, 0);
  const last = (sections.length - 1) * seg;
  for (let i = 0; i < seg; i++) idx.push(last + i, centerIdx, last + (i + 1) % seg);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cantonTower() {
  const grp = new THREE.Group();
  const steel = stdMat(0xD6DEE6, 0.24, 0.44);
  const prof = [[25, 0], [25.5, 24], [22, 84], [17.5, 164], [13, 244], [11.2, 292], [12.2, 344], [15, 404], [16.8, 444], [14.5, 454], [2, 458]].map(p => new THREE.Vector2(p[0], p[1]));
  grp.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 56), steel));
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
  return grp;
}

function ifcTower() {
  const cross = th => { const r = 34 * (0.86 + 0.14 * Math.cos(3 * th)); return [r * Math.cos(th), r * Math.sin(th)]; };
  const geo = loft(cross, [{ y: 0, s: 1.0 }, { y: 110, s: 0.97 }, { y: 220, s: 0.93 }, { y: 330, s: 0.88 }, { y: 439, s: 0.83 }]);
  return new THREE.Mesh(geo, stdMat(0x9DBFD9, 0.16, 0.32));
}

function ctfTower() {
  const cross = th => { const c = Math.cos(th), s = Math.sin(th); const px = 31 * Math.sign(c) * Math.pow(Math.abs(c), 0.5), pz = 31 * Math.sign(s) * Math.pow(Math.abs(s), 0.5); return [px, pz]; };
  const geo = loft(cross, [{ y: 0, s: 1.0 }, { y: 150, s: 0.95 }, { y: 300, s: 0.89 }, { y: 450, s: 0.84 }, { y: 500, s: 0.80 }, { y: 530, s: 0.72 }]);
  return new THREE.Mesh(geo, stdMat(0xADC4D6, 0.16, 0.34));
}

function citicTower() {
  const grp = new THREE.Group();
  const stone = stdMat(0xAFA393, 0.08, 0.62);
  const glass = stdMat(0x87A8C2, 0.16, 0.36);
  const body = new THREE.Mesh(new THREE.BoxGeometry(46, 330, 34), glass); body.position.y = 165; grp.add(body);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(38, 28, 28), stone); t2.position.y = 344; grp.add(t2);
  const t3 = new THREE.Mesh(new THREE.BoxGeometry(29, 18, 22), stone); t3.position.y = 367; grp.add(t3);
  for (const sx of [-13, 13]) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 19, 8), stone);
    sp.position.set(sx, 381.5, 0);
    grp.add(sp);
  }
  return grp;
}

let renderer = null, scene = null, camera = null, curMap = null, darkSmooth = 0;

function buildScene(map) {
  scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xBDD3E8, 0x8A7F63, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFF1D8, 1.15);
  sun.position.set(-0.55, 0.85, 0.5);
  scene.add(sun);
  camera = new THREE.Camera();
  for (const site of SITES) {
    const obj = site.build();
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
    const night = (window.CITYREAL && window.CITYREAL.state && window.CITYREAL.state().night) ? 1 : 0;
    darkSmooth += (night - darkSmooth) * 0.06;
    for (const m of mats) {
      m.color.copy(m.userData.base).multiplyScalar(1 - darkSmooth * 0.52);
    }
    camera.projectionMatrix = new THREE.Matrix4().fromArray(Array.isArray(args) ? args : args.defaultProjectionData.mainMatrix);
    renderer.resetState();
    renderer.render(scene, camera);
    if (curMap) curMap.triggerRepaint();
  }
};

window.__LM = () => ({ scene, mats });
window.LANDMARKS = {
  _debug() { const out = { scene: !!scene, children: scene ? scene.children.length : 0, renderer: !!renderer }; if (scene) { out.boxes = scene.children.filter(c => c.type !== 'HemisphereLight' && c.type !== 'DirectionalLight').map(c => { const b = new THREE.Box3().setFromObject(c); return { min: [b.min.x.toFixed(4), b.min.y.toFixed(4), b.min.z.toFixed(6)], max: [b.max.x.toFixed(4), b.max.y.toFixed(4), b.max.z.toFixed(6)] }; }); const mc = maplibregl.MercatorCoordinate.fromLngLat([113.3256, 23.1189], 0); out.ifcMerc = [mc.x.toFixed(4), mc.y.toFixed(4), mc.z.toFixed(6), mc.meterInMercatorCoordinateUnits().toExponential(2)]; } return out; },
  attach(map) {
    if (curMap === map) return;
    curMap = map;
    try { if (!map.getLayer('landmarks3d')) map.addLayer(layer); } catch (e) {}
  },
  setVisible(v) {
    if (curMap) { try { curMap.setLayoutProperty('landmarks3d', 'visibility', v ? 'visible' : 'none'); } catch (e) {} }
  }
};
