// Office asset pack: shop UI + wallet + persistence. Placement lives in hq3d.js (window.HQ).
const CATALOG = [
  { id: 'ws_basic', icon: '🖥️', name: '标准工位套装', spec: '实木桌 1.6m · 办公椅 · 24″ 显示器电脑', price: 4999, pts: 6, slot: 'ws' },
  { id: 'ws_pro', icon: '🖥️', name: '双屏高级工位', spec: 'L 型桌 · 人体工学椅 · 双屏 + 工作站', price: 9999, pts: 10, slot: 'ws' },
  { id: 'printer', icon: '🖨️', name: '激光打印机', spec: '黑白双面 · 35 页/分钟 · 网络打印', price: 1599, pts: 3, slot: 'print' },
  { id: 'mfp', icon: '🖨️', name: '多功能一体机', spec: '打印/复印/扫描 · 彩色 · 自动输稿器', price: 3299, pts: 5, slot: 'print' },
  { id: 'sofa', icon: '🛋️', name: '休闲沙发', spec: '三人位 · 棉麻面料 · 会客/休息区', price: 2800, pts: 5, slot: 'sofa' },
  { id: 'plant', icon: '🌿', name: '大型绿植', spec: '绿宝树 1.4m · 含陶瓷盆 · 净化空气', price: 399, pts: 2, slot: 'plant' },
  { id: 'coffee', icon: '☕', name: '意式咖啡机', spec: '全自动研磨 · 奶泡系统 · 茶水间标配', price: 2499, pts: 6, slot: 'coffee' },
  { id: 'server', icon: '🗄️', name: '服务器机柜', spec: '42U · 双路 UPS · 支撑云存档扩容', price: 12000, pts: 12, slot: 'server' },
  { id: 'shelf', icon: '📚', name: '实木书柜', spec: '胡桃木 · 三层隔板 · 行业图书角', price: 1200, pts: 3, slot: 'shelf' },
  { id: 'cabinet', icon: '🗃️', name: '钢制文件柜', spec: '三抽带锁 · 财务档案专用', price: 899, pts: 2, slot: 'cabinet' },
  { id: 'projector', icon: '📽️', name: '会议投影仪', spec: '4K · 3800 流明 · 会议室吊装', price: 3999, pts: 8, slot: 'projector' },
  { id: 'whiteboard', icon: '🖼️', name: '智能白板', spec: '1.9m 磁性白板 · 移动支架 · 讨论区', price: 1899, pts: 4, slot: 'whiteboard' },
  { id: 'snack', icon: '🍪', name: '零食柜', spec: '玻璃门冷藏 · 下午茶补给站', price: 1599, pts: 4, slot: 'snack' },
  { id: 'purifier', icon: '🌬️', name: '空气净化器', spec: 'HEPA 滤芯 · 适用 60㎡ · 静音档', price: 1299, pts: 3, slot: 'purifier' }
];
const START_CASH = 265700;
const KEY = 'tui_hq_assets_v1';
let state = { owned: {} };
try { state = JSON.parse(localStorage.getItem(KEY)) || state; } catch (e) { /* fresh */ }
if (!state.owned) state.owned = {};
const spent = () => CATALOG.reduce((s, it) => s + (state.owned[it.id] || 0) * it.price, 0);
const score = () => CATALOG.reduce((s, it) => s + (state.owned[it.id] || 0) * it.pts, 0);
const fmt = n => n >= 10000 ? '¥' + (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : '¥' + n.toLocaleString();
function gradeOf(sc) { return sc >= 140 ? '豪华办公' : sc >= 90 ? '精致办公' : sc >= 50 ? '舒适办公' : sc >= 20 ? '标准办公' : '简陋起步'; }
function toast(msg) {
  let t = document.getElementById('atoast');
  if (!t) { t = document.createElement('div'); t.id = 'atoast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
}
function renderShop() {
  const cash = START_CASH - spent();
  document.getElementById('ascore').textContent = score();
  document.getElementById('agrade').textContent = gradeOf(score());
  document.getElementById('aassets').textContent = fmt(spent());
  document.getElementById('abuff').textContent = '+' + Math.min(18, Math.floor(score() / 8)) + '%';
  document.getElementById('acash').textContent = fmt(cash);
  const wrap = document.getElementById('ashop');
  wrap.innerHTML = '';
  CATALOG.forEach(it => {
    const owned = state.owned[it.id] || 0;
    const slotsLeft = window.HQ ? window.HQ.slotsLeft(it.slot) : 0;
    const dis = cash < it.price || slotsLeft <= 0;
    const btn = slotsLeft <= 0 ? '已摆满' : cash < it.price ? '现金不足' : '购买';
    const d = document.createElement('div');
    d.className = 'aitem';
    d.innerHTML = `${owned ? `<span class="owned">已购 ×${owned}</span>` : ''}<div class="ic">${it.icon}</div>
      <div class="an">${it.name}</div><div class="as">${it.spec}<br>办公评分 +${it.pts}</div>
      <div class="ap"><span class="price">¥${it.price.toLocaleString()}</span>
      <button class="buybtn" ${dis ? 'disabled' : ''}>${btn}</button></div>`;
    d.querySelector('.buybtn').onclick = () => buyItem(it);
    wrap.appendChild(d);
  });
}
function buyItem(it) {
  if (!window.HQ) return;
  if (!window.HQ.buy(it.id, false)) { toast('办公室没有空位了'); renderShop(); return; }
  state.owned[it.id] = (state.owned[it.id] || 0) + 1;
  localStorage.setItem(KEY, JSON.stringify(state));
  toast(`✅ 已购入${it.name}，摆进总部了`);
  renderShop();
}
window.ASSETS = {
  CATALOG,
  owned: id => state.owned[id] || 0,
  cash: () => START_CASH - spent(),
  score, gradeOf, fmt,
  buy(id) {
    const it = CATALOG.find(c => c.id === id);
    if (!it || !window.HQ) return false;
    if (START_CASH - spent() < it.price) return false;
    if (!window.HQ.buy(id, false)) return false;
    state.owned[id] = (state.owned[id] || 0) + 1;
    localStorage.setItem(KEY, JSON.stringify(state));
    renderShop();
    return true;
  }
};
(function boot() {
  if (!window.HQ || !document.getElementById('ashop')) { setTimeout(boot, 250); return; }
  // replay owned items instantly (no pop animation on load)
  CATALOG.forEach(it => { for (let i = 0; i < (state.owned[it.id] || 0); i++) window.HQ.buy(it.id, true); });
  renderShop();
})();
