// Scene mode: the app boots INTO the 3D world. Card flow is gone —
// the eight centers live as sheets floating over the scene.
(function () {
  const CENTERS = {
    home:    ['v-home', '经营总览'],
    finance: ['v-finance', '财务中心'],
    hr:      ['v-hr', '组织人事'],
    supply:  ['v-supply', '供应链'],
    expand:  ['v-expand', '市场扩张'],
    capital: ['v-capital', '资本市场'],
    founder: ['v-founder', '创始人'],
    stores:  ['v-stores', '门店数据']
  };
  const LAZY = { finance: 'initFin', capital: 'initCap', expand: 'buildChinaMap' };
  const sheet = document.getElementById('centerSheet');
  const body = document.getElementById('csBody');
  const title = document.getElementById('csTitle');
  const dock = document.getElementById('imDock');
  let cur = null, placeholder = null, hiddenCards = [];

  function restoreView() {
    if (!cur) return;
    const view = body.querySelector('.view');
    if (view && placeholder) {
      view.classList.remove('in-sheet');
      placeholder.replaceWith(view);
    }
    hiddenCards.forEach(el => { el.style.display = ''; });
    hiddenCards = [];
    placeholder = null;
    cur = null;
  }
  function closeSheet() {
    restoreView();
    sheet.classList.remove('on');
    [...dock.querySelectorAll('[data-center]')].forEach(b => b.classList.remove('on'));
  }
  function openCenter(key) {
    if (cur === key) { closeSheet(); return; }
    restoreView();
    const [vid, label] = CENTERS[key];
    const view = document.getElementById(vid);
    if (!view) return;
    placeholder = document.createComment('cs-home');
    view.parentNode.insertBefore(placeholder, view);
    body.appendChild(view);
    view.classList.add('in-sheet');
    if (key === 'home') {
      const hqCard = document.getElementById('hqgl')?.closest('.card');
      const shopCard = document.getElementById('ashop')?.closest('.card');
      [hqCard, shopCard].forEach(el => { if (el) { el.style.display = 'none'; hiddenCards.push(el); } });
    }
    title.textContent = label;
    sheet.classList.add('on');
    cur = key;
    [...dock.querySelectorAll('[data-center]')].forEach(b => b.classList.toggle('on', b.dataset.center === key));
    const fn = LAZY[key];
    if (fn && typeof window[fn] === 'function') { try { window[fn](); } catch (e) { /* already inited */ } }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 380);
    if (window.SFX) SFX.whoosh();
  }
  function buildDock() {
    dock.innerHTML =
      '<button data-scene="hq" class="on">总部</button>' +
      '<button data-scene="store">门店</button>' +
      '<button data-center="home">总览</button>' +
      '<button data-center="finance">财务</button>' +
      '<button data-center="hr">人事</button>' +
      '<button data-center="supply">供应</button>' +
      '<button data-center="expand">扩张</button>' +
      '<button data-center="capital">资本</button>' +
      '<button data-center="founder">创始人</button>' +
      '<button data-center="stores">门店数据</button>' +
      '<button data-panel="assets">资产</button>' +
      '<button data-panel="dept">部门</button>' +
      '<button data-panel="obj">目标</button>';
  }
  dock.addEventListener('click', e => {
    const cb = e.target.closest('[data-center]');
    if (cb) { openCenter(cb.dataset.center); return; }
    if (e.target.closest('[data-scene]')) closeSheet();
  });
  document.getElementById('csClose').addEventListener('click', closeSheet);

  function boot() {
    if (!window.HQ3D || !window.IMMERSIVE) { setTimeout(boot, 200); return; }
    document.body.classList.add('scene-mode');
    document.getElementById('hqFull').classList.add('on');
    window.HQ3D.attach();
    window.IMMERSIVE.setOpen(true);
    buildDock();
    const t = document.createElement('div');
    t.id = 'atoast';
    t.textContent = '你已身处总部 · 拖动旋转，点底部坞打开各中心';
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('on'), 600);
    setTimeout(() => t.classList.remove('on'), 3400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60));
  else setTimeout(boot, 60);
})();
