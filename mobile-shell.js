/* ============================================================================
 * mobile-shell.js · 手机端独有接线（只做手机形态适配，不含业务逻辑）
 * 业务渲染全部走 sandbox/*.js + mobile-sections.js（twin 提取段）；这里只做：
 *   ① 启动（与 twin 同顺序：补跑 → 读档 → 云同步 → 首屏数字 → 地图随后）
 *   ② 地图启动（数字先行、弱网先显示数字；__MAP_BASE__ hosted 逻辑与 twin 一致）
 *   ③ 审批滑动：左滑批准 · 右滑驳回（PC 用按钮；滑动是手机形态适配）
 *   ④ 底栏卡片点按进对应页签（PC 上这些卡片是静态展示）
 *   ⑤ 一处有意的分歧：见 openSheet 包装里的注释（PC 的 map 页签会顶着
 *      「城市地图」标题显示旧内容；手机直接关弹层回到地图）。
 * 不碰 twin.html、game-repo、twin 仓库根目录 index.html；不要自己 push。
 * ========================================================================== */
(function () {
  'use strict';
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function loadJs(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  /* ⑤ 有意分歧：PC 的「在城市地图上看」调 openSheet('map')，但 renderSection
   * 没有 map 分支，弹层会顶着「城市地图」标题显示上一页的旧内容；手机端
   * 直接关弹层回到地图（按钮本意就是看地图）。其余页签原样走 twin 的 openSheet。 */
  var _openSheet = openSheet;
  openSheet = function (k, title) {
    if (k === 'map') { closeSheet(); return; }
    return _openSheet(k, title);
  };

  /* ④ 底栏卡片点按 → 对应页签 */
  function wireBottomCards() {
    $$('#bottom .bcard').forEach(function (c) {
      var h = (c.querySelector('h3') || {}).textContent || '';
      c.style.cursor = 'pointer';
      c.addEventListener('click', function (e) {
        /* v2.15：点待办行（#todoList .todoRow 自有处理器，走 act 深链）时不触发卡片导航；
         * 否则点击冒泡到这里会再跑 openSheet + 审批中心，把深链落点盖掉（S6 在手机端
         * 落不到税务模块即因此；PC 端底栏卡片不可点，无此冲突）。「更多 ›」不在
         * #todoList 内，仍走卡片导航去审批中心。 */
        if (e.target && e.target.closest && e.target.closest('#todoList')) return;
        if (h.indexOf('经营数据') >= 0) openSheet('analysis', '经营分析');
        else if (h.indexOf('排名') >= 0) openSheet('stores', '门店管理');
        else if (h.indexOf('待办') >= 0) { openSheet('hq', '总部管理'); renderSection('hq', '审批中心'); }
      });
    });
  }

  /* ③ 审批滑动：左滑批准 · 右滑驳回（卡片是 renderAppr 画的 #apprList .miniCard，
   * 审批 id 取卡片里 [data-ok] 按钮；按钮/输入框上起手的不算滑动） */
  function bindSwipe() {
    var body = document.getElementById('sheetBody');
    if (!body) return;
    var sx = 0, sy = 0, card = null, tracking = false, lastDx = 0;
    body.addEventListener('touchstart', function (e) {
      var c = e.target.closest ? e.target.closest('#apprList .miniCard') : null;
      if (!c || (e.target.closest && e.target.closest('button, input, select, textarea, a'))) return;
      card = c; sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; lastDx = 0;
    }, { passive: true });
    body.addEventListener('touchmove', function (e) {
      if (!tracking || !card) return;
      var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (Math.abs(dy) > 24) { tracking = false; card.style.transform = ''; return; }
      lastDx = dx;
      card.style.transform = 'translateX(' + Math.max(-90, Math.min(90, dx)) + 'px)';
      card.style.opacity = Math.abs(dx) > 60 ? '0.75' : '1';
    }, { passive: true });
    body.addEventListener('touchend', function (e) {
      if (!tracking || !card) return;
      var dx = lastDx;
      try { if (e.changedTouches && e.changedTouches[0]) dx = e.changedTouches[0].clientX - sx; } catch (err) {}
      var okBtn = card.querySelector('[data-ok]');
      var id = okBtn ? +okBtn.dataset.ok : NaN;
      card.style.transform = ''; card.style.opacity = '';
      tracking = false; card = null;
      if (!id && id !== 0) return;
      if (dx < -60) { apprAct(id, 'approve', '同意'); updateTopCounters(); }
      else if (dx > 60) { apprAct(id, 'reject', '驳回'); updateTopCounters(); }
    }, { passive: true });
  }

  /* ② 地图：数字先行，地图随后（弱网也不等地图） */
  var mapBooted = false, mapBooting = false;
  function bootMap() {
    if (mapBooted || mapBooting) return;
    mapBooting = true;
    var ld = document.getElementById('mapLoading');
    (async function () {
      try {
        await Promise.all([loadJs('vendor/pmtiles.js'), loadJs('vendor/maplibre-gl.js')]);
        if (/\.github\.io$/.test(location.hostname)) window.__MAP_BASE__ = location.origin + location.pathname.replace(/[^/]*$/, '') + 'assets/';
        await loadJs('cityreal.js');
        CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', center: [113.30, 23.175], zoom: 11.4, pitch: 52, bearing: -16, stores: window.MOCK.stores.filter(function (s) { return s.city === '广州'; }).map(function (s) { return s.name; }), rev: 253.7, score: 88 });
        CITYREAL.syncClock(gDay, gMin / 60);
        if (typeof DeliveryMap !== 'undefined') { DeliveryMap.attach(); DeliveryMap.bindCityreal(); DeliveryMap.mountControls(document.getElementById('top'));
          /* 城市菜单移到 body 下：它挂在 #top 里时会被 #top 的 overflow-x:auto 裁掉
           * （fixed 元素在滚动容器祖先下仍被裁剪、点按落在地图上，切城失效）；
           * 菜单本身是 position:fixed 按视口定位，移出来外观不变，开关/点按接线
           * 都绑在元素自身上，不受影响。 */ 
          var dmMenu = document.getElementById('dmCityMenu');
          if (dmMenu) document.body.appendChild(dmMenu); }
        try { await import('./landmarks.js'); } catch (e) {}
        mapBooted = true; mapBooting = false;
        if (ld) ld.style.display = 'none';
      } catch (e) {
        mapBooting = false;
        console.warn('mobile map boot failed', e);
        if (ld) {
          ld.innerHTML = '<div class="big">地图暂时打不开</div><div>数字照常可用，稍后可以重试。<br>' + esc((e && e.message) || '') + '</div><button class="actBtn" id="mapRetry2" style="margin-top:6px">重试加载地图</button>';
          var r2 = document.getElementById('mapRetry2');
          if (r2) r2.addEventListener('click', function () { bootMap(); });
        }
      }
    })();
  }
  var mr = document.getElementById('mapRetry');
  if (mr) mr.addEventListener('click', function () { bootMap(); });

  /* ① 启动：与 twin 同顺序（补跑 → 读档 → 云同步 → 首屏数字 → 地图随后） */
  /* twin 的启动补跑：7:00 开市 → 当前时间，今日数字从真实客流累计起 */
  if (SIM.min > 420) { var _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); }
  /* 存档里有没有门店表（毒档 list=[] 时无）：二次启动的放行条件。 */
  function _saveHasStores() {
    try {
      var raw = localStorage.getItem('twin_save_v1');
      if (!raw) return false;
      var p = JSON.parse(raw);
      return !!(p && p.game && p.game.stores && p.game.stores.list && p.game.stores.list.length);
    } catch (e) { return false; }
  }
  /* v2.17：二次启动只在存档有门店时跑——save.js 尾行首启在 wireBIZ 之前，
   * 恢复的门店表会被 wireBIZ 的 8 家种子盖掉（电脑端开的新店会丢，跨端
   * 存档断链）；新鲜开局（restored=false）或毒档（list=[]）不跑，避免把
   * 毒档恢复回来盖掉已接线的 8 家店。下行 if (!_boot.restored) 读的仍是
   * 首启留下的全局 window._boot。 */
  if (window._boot && window._boot.restored && _saveHasStores()) { twinSaveBoot(); }
  twinSaveInstallAuto();
  /* 云同步与电脑端同模块（sandbox/save-cloud.js）：只调它暴露的 twinCloudBoot()，不写 Supabase 代码 */
  if (typeof twinCloudBoot === 'function') { try { twinCloudBoot(); } catch (e) { console.warn('cloud boot failed', e); } }
  if (!_boot.restored) { if (SIM.min > 420) { var _nm = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nm - 420); } twinSaveNow(); }

  wireBottomCards();
  bindSwipe();
  renderClock();
  updateTopCounters();
  refreshBottom();
  try { if (typeof refreshCityPanel === 'function') refreshCityPanel(); } catch (e) {}
  /* v1.1：每日结算后刷新底栏与城市面板。twin 把这段订阅放在 sim 拼入段
   * （SIM.emit 定义之后），sandbox/sim.js 里没有这段订阅；手机端 sandbox
   * 先加载、SIM 已初始化，此处直接订阅即可（时钟区提取段已按 twin 新版
   * 去掉顶层订阅，顶层访问在 twin 拼入顺序下会触发 TDZ 错误）。 */
  if (typeof SIM !== 'undefined' && typeof SIM.on === 'function') {
    SIM.on('daySettle', function () {
      if (typeof refreshBottom === 'function') refreshBottom();
      if (typeof refreshCityPanel === 'function') refreshCityPanel();
    });
  }
  bootMap();
  window.__mobileReady = true;
})();
