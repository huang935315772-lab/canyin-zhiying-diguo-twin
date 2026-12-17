// Immersive mode: the 3D scene IS the game. HUD/dock/panels float over the world.
// Scenes: HQ (hq3d.js) and Store (live3d.js) share one fullscreen stage.
(function () {
  const stage = document.getElementById('hqStage');
  const full = document.getElementById('hqFull');
  const panel = document.getElementById('imPanel');
  const dock = document.getElementById('imDock');
  const title = document.getElementById('imTitle');
  let open = false, scene = 'hq', panelKind = null, flyGoal = null, lastStaffHTML = '';

  const STORE_HOME = { theta: 0.62, phi: 0.94, radius: 25, tx: 0, tz: 0.3 };
  function mountStore() {
    stage.appendChild(window.STORE3D.canvas);
    window.__storeActive = true;
    window.__storeOrbit = { ...STORE_HOME, radius: 26 };
    requestAnimationFrame(() => window.STORE3D.resize(stage.clientWidth, stage.clientHeight));
  }
  function unmountStore() {
    const gl = document.getElementById('gl');
    gl.appendChild(window.STORE3D.canvas);
    window.__storeActive = false;
    window.__storeOrbit = null;
    requestAnimationFrame(() => window.STORE3D.resize(gl.clientWidth, gl.clientHeight));
  }
  function setScene(next) {
    if (next === scene && open) return;
    if (next === 'store' && scene === 'hq') {
      if (!window.STORE3D) { // models still loading — wait instead of breaking the stage
        setTimeout(() => { if (open && scene === 'hq') setScene('store'); }, 450);
        return;
      }
      window.HQ3D.detach(); mountStore();
    }
    if (next === 'hq' && scene === 'store') { unmountStore(); window.HQ3D.attach(); }
    scene = next;
    title.textContent = next === 'hq' ? '🏢 总部大楼' : '🍜 上海 1 号店';
    [...dock.querySelectorAll('[data-scene]')].forEach(b => b.classList.toggle('on', b.dataset.scene === next));
    closePanel();
  }
  function openImmersive(which) {
    if (!window.HQ3D || !window.STORE3D) { setTimeout(() => openImmersive(which), 250); return; }
    full.classList.add('on');
    open = true;
    scene = which === 'store' ? 'hq' : 'hq'; // setScene flips from hq baseline
    if (which === 'store') { window.HQ3D.detach(); scene = 'hq'; setScene('store'); }
    else { window.HQ3D.attach(); scene = 'hq'; title.textContent = '🏢 总部大楼'; [...dock.querySelectorAll('[data-scene]')].forEach(b => b.classList.toggle('on', b.dataset.scene === 'hq')); }
    updateCash();
  }
  function closeImmersive() {
    if (scene === 'store') unmountStore();
    open = false;
    closePanel();
  }
  document.getElementById('storeEnter').addEventListener('click', e => { e.stopPropagation(); openImmersive('store'); });
  document.getElementById('hqEnter').addEventListener('click', () => { setTimeout(() => { open = true; scene = 'hq'; updateCash(); }, 60); });
  document.getElementById('hqExit').addEventListener('click', closeImmersive);
  dock.addEventListener('click', e => {
    const sb = e.target.closest('[data-scene]');
    const pb = e.target.closest('[data-panel]');
    if (sb) { setScene(sb.dataset.scene); if (window.SFX) SFX.whoosh(); }
    if (pb) togglePanel(pb.dataset.panel);
  });

  /* ---------- panels ---------- */
  function closePanel() { panel.classList.remove('on'); panelKind = null; [...dock.querySelectorAll('[data-panel]')].forEach(b => b.classList.remove('on')); }
  function togglePanel(kind) {
    if (panelKind === kind) { closePanel(); return; }
    panelKind = kind;
    [...dock.querySelectorAll('[data-panel]')].forEach(b => b.classList.toggle('on', b.dataset.panel === kind));
    renderPanel();
    panel.classList.add('on');
  }
  function renderPanel() {
    if (!panelKind) return;
    if (panelKind === 'assets') {
      const A = window.ASSETS;
      panel.innerHTML = `<button class="px2" onclick="document.getElementById('imPanel').classList.remove('on')">✕</button>
        <h4>🛋️ 办公资产 <span>现金 ${A.fmt(A.cash())} · 评分 ${A.score()} · ${A.gradeOf(A.score())}</span></h4>` +
        A.CATALOG.map(it => {
          const owned = A.owned(it.id);
          const left = window.HQ.slotsLeft(it.slot);
          const dis = A.cash() < it.price || left <= 0;
          return `<div class="irow"><span class="ic2">${it.icon}</span>
            <div><div class="in2">${it.name} ${owned ? `<span class="io2">已购 ×${owned}</span>` : ''}</div><div class="is2">${it.spec}</div></div>
            <span class="ip2">¥${it.price.toLocaleString()}</span>
            <button class="ib2" data-buy="${it.id}" ${dis ? 'disabled' : ''}>${left <= 0 ? '已摆满' : '购买'}</button></div>`;
        }).join('');
      panel.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
        if (window.ASSETS.buy(b.dataset.buy)) {
          if (window.SFX) { SFX.buy(); setTimeout(() => SFX.pop(), 180); }
          updateCash(); renderPanel();
        }
      });
    } else if (panelKind === 'dept') {
      if (scene === 'hq') {
        panel.innerHTML = `<button class="px2" onclick="document.getElementById('imPanel').classList.remove('on')">✕</button>
          <h4>📋 部门导航 <span>点部门飞过去</span></h4>` +
          window.HQ3D.zones.map(z => `<div class="irow"><span class="ic2">🏢</span>
            <div><div class="in2">${z.name}</div><div class="is2">${z.head}</div></div>
            <button class="ib2" data-zone="${z.id}">前往</button></div>`).join('');
        panel.querySelectorAll('[data-zone]').forEach(b => b.onclick = () => {
          const z = window.HQ3D.zones.find(x => x.id === b.dataset.zone);
          window.HQ3D.selectZone(z);
          flyGoal = { tx: z.cx, tz: z.cz, radius: 14.5 };
          closePanel();
          if (window.SFX) SFX.whoosh();
        });
      } else {
        const o = window.STORE3D.objectives();
        panel.innerHTML = `<h4>📋 门店一览</h4>
          <div class="irow"><span class="ic2">🍜</span><div><div class="in2">上海 1 号店</div><div class="is2">已接待 ${o.tables} 桌 · 满意度 ${o.sat} · 出餐 ${o.time}</div></div></div>
          <div style="color:#93A7BC;font-size:12px;line-height:1.6;margin-top:6px">点场景里的员工或顾客可以看档案；厨师、服务员、顾客都由模拟系统实时驱动。</div>`;
      }
    } else if (panelKind === 'obj') {
      if (scene === 'hq') {
        const A = window.ASSETS;
        panel.innerHTML = `<h4>🎯 今日目标</h4>
          <div class="irow"><span class="ic2">🏢</span><div><div class="in2">总部建设</div><div class="is2">办公评分 ${A.score()} · ${A.gradeOf(A.score())} · 资产总值 ${A.fmt(A.CATALOG.reduce((s, it) => s + A.owned(it.id) * it.price, 0))}</div></div></div>
          <div class="irow"><span class="ic2">📈</span><div><div class="in2">全国营收目标</div><div class="is2">今日 ¥8.53万 / 目标 ¥9.2万 · 华东区领跑</div></div></div>
          <div class="irow"><span class="ic2">🆕</span><div><div class="in2">滨江新店</div><div class="is2">签约文件在创始人桌上待批 · 预计下周开业</div></div></div>`;
      } else {
        const o = window.STORE3D.objectives();
        panel.innerHTML = `<h4>🎯 本店今日目标</h4>
          <div class="irow"><span class="ic2">🧾</span><div><div class="in2">接待桌数</div><div class="is2">${o.tables} / 120 桌</div></div></div>
          <div class="irow"><span class="ic2">😊</span><div><div class="in2">顾客满意度</div><div class="is2">${o.sat}（目标 ≥90%）</div></div></div>
          <div class="irow"><span class="ic2">⏱️</span><div><div class="in2">平均出餐时长</div><div class="is2">${o.time}</div></div></div>`;
      }
    }
  }

  /* ---------- HUD cash + fly-to + staff mirror ---------- */
  function updateCash() {
    if (window.ASSETS) document.getElementById('imCash').textContent = window.ASSETS.fmt(window.ASSETS.cash());
  }
  setInterval(() => {
    if (!open) return;
    updateCash();
    if (flyGoal && scene === 'hq') {
      const o = window.HQ3D.orbit;
      o.tx += (flyGoal.tx - o.tx) * 0.1;
      o.tz += (flyGoal.tz - o.tz) * 0.1;
      o.radius += (flyGoal.radius - o.radius) * 0.1;
      if (Math.abs(flyGoal.tx - o.tx) < 0.1) flyGoal = null;
    }
    if (scene === 'store') {
      const html = window.STORE3D.staffHTML();
      if (html && html !== lastStaffHTML) {
        lastStaffHTML = html;
        panelKind = 'staff';
        panel.innerHTML = `<button class="px2" onclick="document.getElementById('imPanel').classList.remove('on')">✕</button>` + html;
        panel.classList.add('on');
      }
    }
  }, 600);

  /* ---------- store scene orbit controls (drag / pinch) ---------- */
  const pointers = new Map();
  let pinchD = 0;
  function storeCanvas() { return window.STORE3D && window.STORE3D.canvas; }
  document.addEventListener('pointerdown', e => {
    if (!open || scene !== 'store' || e.target !== storeCanvas()) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
  }, true);
  document.addEventListener('pointermove', e => {
    if (!open || scene !== 'store' || !pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const o = window.__storeOrbit; if (!o) return;
    if (pointers.size === 1) {
      o.theta -= dx * 0.0052;
      o.phi = Math.min(1.38, Math.max(0.55, o.phi - dy * 0.0042));
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchD > 0) o.radius = Math.min(46, Math.max(10, o.radius * (pinchD / d)));
      pinchD = d;
    }
  }, true);
  const endP = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchD = 0; };
  document.addEventListener('pointerup', endP, true);
  document.addEventListener('pointercancel', endP, true);
  window.IMMERSIVE = { setScene, getScene: () => scene, closePanel, setOpen: v => { open = v; } };
})();
