/* ================= 沉浸感 15 项 · 界面层 v1.6（sandbox/immersion-ui.js） =================
 * 界面组交付 · 只写界面，不碰 twin.html，不改任何逻辑代码。
 * 逻辑层：sandbox/immersion.js（代码开发组并行实现）。
 * 拼入位置（集成组注意，见文件末尾 IMMERSION_UI_SPLICE）：
 *   1) 本文件拼在 portraits.js 之后、immersion.js 之后（渲染要用到 portraitImg，
 *      选项回调要调逻辑层 IMMERSION API）。
 *   2) immersion-ui.css 拼入 twin.html <style> 末尾（z-index 1000/1010，见 CSS 文件头）。
 *   3) 顶栏声望三段 + 铃铛入口：集成组在 twin.html 顶栏加两处挂点
 *      <span id="immPrestige"></span> 与 <button id="immBell">，本文件只负责渲染内容。
 *   4) toast 守卫：toastMsg 入口加一行 `if (typeof immToastGuard === 'function' && immToastGuard(msg)) return;`
 *     （#toast z-index 700、#sheetToast z-index 900；本弹层 z-index 1000/1010，
 *      递事弹窗打开期间 toast 一律进缓冲，关闭后 1 秒内按序吐出）。
 * 适配层：ImmUI.api 优先调逻辑层 window.IMMERSION（immGetCurrent / immChoose /
 *   immSnooze / immQueueList），其次调 immersion.js 的全局 imm* 函数；
 *   逻辑层尚未就绪时，渲染函数仍可凭传入的事项数据独立工作（演示/冒烟用），
 *   选项点击走传入的 onPick 回调，不伪造任何数值后果。
 * 头像：只经 portraitImg / portraitPid 现查，存档只落 pid；供应商、对手、媒体
 *   无头像，用首字圆牌，绝不盗用员工头像冒充。
 * 文案红线：界面只写游戏世界里的事；架构术语与功能清单式副标题一律不进界面。
 *   交付前已按 game_ui_copy_audit 逐条自查（见回执）。
 * v1.8 #4 重版（推门进店全景 + 后厨状态模拟）：场景数据 immStoreScene（immersion.js）、
 *   场景界面 immStoreSceneUI / ImmUI.openStoreScene（本文件）、样式 .imm-scene-*（CSS）。
 *   集成组注意：单店详情处给 immStoreVisitUI 的 store 补一个 id（`{ id: s.id, ... }`），
 *   汇报区根节点即带 data-imm-store，点「推门进店」直接开场景，不用再改 twin.html 的
 *   onAction；轻版三按钮的回调与重绘逻辑一字不动。
 */
var IMMERSION_UI_READY = true;

/* ---------- 小工具 ---------- */
function immUIEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function immUIDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function immUIFmt(n) {
  if (n == null || isNaN(+n)) return '—';
  return '¥' + Math.round(+n).toLocaleString('en-US');
}
function immUIFmtWan(n) { /* 万元口径：发薪单等大额用 */
  if (n == null || isNaN(+n)) return '—';
  return '¥' + (Math.round(+n) / 10000).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' 万';
}
function immUIAvatar(person, px) {
  /* person 可为姓名 / pid / EMP 对象 / 门店对象；未命中时 portraitImg 已回落首字圆牌 */
  if (typeof portraitImg === 'function') return portraitImg(person, px || 64);
  var ch = immUIEsc((person && person.name) || person || '?').charAt(0);
  return '<span class="imm-disc">' + ch + '</span>';
}
function immUIDisc(text, px) {
  /* 无头像的来信人（供应商 / 对手品牌 / 媒体记者）：首字圆牌 + 身份字，不用员工头像 */
  return '<span class="imm-disc" style="width:' + (px || 64) + 'px;height:' + (px || 64) + 'px;font-size:' + Math.round((px || 64) * 0.4) + 'px">' + immUIEsc(String(text || '?').charAt(0)) + '</span>';
}

/* ---------- 薄适配层：只调逻辑层 IMMERSION API ---------- */
var ImmUI = {
  api: null,
  _toastBuf: [],
  _open: false,
  _currentId: null,
  resolveApi: function () {
    if (this.api) return this.api;
    if (typeof window !== 'undefined' && window.IMMERSION) { this.api = window.IMMERSION; return this.api; }
    /* immersion.js 全局函数形态（设计稿 §6.1；函数名以代码开发组回执为准：
     * immGetCurrent / immChoose / immSnooze / immQueueList / immShowNext /
     * immOpenItem 由集成桥接提供，immPayOne / immPayAll / immMeetingDecide） */
    if (typeof immShowNext === 'function' || typeof immEnqueue === 'function') {
      this.api = {
        getCurrent: function () { return (typeof immGetCurrent === 'function') ? immGetCurrent() : null; },
        choose: function (id, optId, extra) {
          if (typeof immChoose === 'function') {
            var o = extra;
            if (typeof extra === 'string' && /^\d+$/.test(extra)) o = { amt: +extra }; /* 投诉信补券档位 ¥15/20/30 */
            return immChoose(id, optId, o);
          }
          if (typeof immCloseCurrent === 'function') return immCloseCurrent({ id: id, option: optId, extra: extra });
          return false;
        },
        snooze: function (id) { if (typeof immSnooze === 'function') return immSnooze(id); return false; },
        queueList: function () { if (typeof immQueueList === 'function') return immQueueList(); return []; },
        jump: function (target) { if (typeof immJumpTo === 'function') return immJumpTo(target); return false; },
        showNext: function () {
          if (typeof immShowNext === 'function') { var it = immShowNext(); return it ? immRenderItem(it) : null; }
          return null;
        },
        openItem: function (id) { if (typeof immOpenItem === 'function') return immOpenItem(id); return null; },
        visitAction: function (action, storeId) {
          if (action === 'praise' && typeof immVisitPraise === 'function') return immVisitPraise(storeId);
          if (action === 'scold' && typeof immVisitScold === 'function') return immVisitScold(storeId);
          if (action === 'rectify' && typeof immVisitRectify === 'function') return immVisitRectify(storeId);
          return null;
        },
        sceneData: function (storeId) {
          if (typeof immStoreScene === 'function') return immStoreScene(storeId);
          return null;
        },
        payOne: function (id) { if (typeof immPayOne === 'function') return immPayOne(id); return null; },
        payAll: function () { if (typeof immPayAll === 'function') return immPayAll(); return null; },
        decideAgenda: function (meetingId, idx) { if (typeof immMeetingDecide === 'function') return immMeetingDecide(meetingId, idx); return null; }
      };
      return this.api;
    }
    this.api = null;
    return null;
  },
  /* 选项点击：队列里的真事项走逻辑层 immChoose（执行真实后果）；
   * 签字/请款等非队列弹窗（id 不在队列里）直接走渲染时传入的 onPick；
   * onPick 返回 false 表示它自己管关闭（如签字盖章动效 450ms 后再关）。
   * 执行失败（ok:false，如现金不够）不关弹窗，让玩家换个选项。 */
  pick: function (itemId, optId, extra, onPick) {
    var api = this.resolveApi();
    var inQueue = false;
    if (api && typeof api.queueList === 'function') {
      try { inQueue = api.queueList().some(function (q) { return q.id === itemId; }); } catch (e) {}
    }
    if (inQueue && api && typeof api.choose === 'function') {
      var r = api.choose(itemId, optId, extra);
      if (r && r.ok) {
        if (r.goto) {
          ImmUI._suppressUntil = Date.now() + 5000;
          ImmUI.close();
          if (typeof immJumpTo === 'function') immJumpTo(r.goto);
          return;
        }
        ImmUI.close();
        return;
      }
      if (r && r.ok === false) {
        if (typeof toastMsg === 'function') toastMsg(r.reason || '这件事现在办不了');
        return;
      }
    }
    if (typeof onPick === 'function') { var keep = onPick(optId, extra); if (keep === false) return; ImmUI.close(); return; }
    ImmUI.close();
  },
  snooze: function (itemId, onSnooze) {
    var api = this.resolveApi();
    if (api && typeof api.snooze === 'function') api.snooze(itemId);
    if (typeof onSnooze === 'function') onSnooze();
    ImmUI.close();
  },
  /* toast 守卫：弹层打开期间 toast 不直接渲染，进缓冲（上限 5 条，超限只留最新 5 条） */
  toastGuard: function (msg) {
    if (!this._open) return false;
    this._toastBuf.push(msg);
    if (this._toastBuf.length > 5) this._toastBuf = this._toastBuf.slice(-5);
    return true;
  },
  flushToastBuffer: function () {
    var buf = this._toastBuf.slice(); this._toastBuf = [];
    if (!buf.length || typeof toastMsg !== 'function') return;
    buf.forEach(function (m, i) { setTimeout(function () { toastMsg(m); }, 1000 + i * 300); });
  }
};
function immToastGuard(msg) { return ImmUI.toastGuard(msg); }
function immFlushToastBuffer() { ImmUI.flushToastBuffer(); }

/* ---------- 弹窗通用壳（设计稿 §1.3，所有 12 项共用） ---------- */
/* opts: { item, kindLabel, speaker:{name,pid,role,place}|{disc,role,place},
 *   title, body:[句...], facts:[{k,v}...], options:[{id,label,hint,primary,disabled,disabledReason}],
 *   snoozable, expired, expiredNote, onPick, onSnooze, wide, extraHtml, footerNote } */
function immShell(opts) {
  var it = opts.item || {};
  var sp = opts.speaker || (it.speaker || {});
  var avatar = sp.disc ? immUIDisc(sp.disc, 64)
    : immUIAvatar(sp.pid != null ? sp.pid : sp.name, 64);
  var facts = (opts.facts || []).map(function (f) {
    return '<div class="imm-fact"><span class="imm-fk">' + immUIEsc(f.k) + '</span><span class="imm-fv">' + f.v + '</span></div>';
  }).join('');
  var body = (opts.body || []).map(function (p) {
    return '<p class="imm-body-p">' + p + '</p>';
  }).join('');
  var optBtns = (opts.options || []).map(function (o) {
    var dis = o.disabled ? ' disabled' : '';
    var hint = o.hint ? '<span class="imm-opt-hint">' + immUIEsc(o.hint) + '</span>' : '';
    var why = (o.disabled && o.disabledReason) ? '<span class="imm-opt-hint">' + immUIEsc(o.disabledReason) + '</span>' : '';
    return '<button class="imm-opt' + (o.primary ? ' imm-opt-gold' : '') + '"' + dis +
      ' data-imm-opt="' + immUIEsc(o.id) + '">' + immUIEsc(o.label) + hint + why + '</button>';
  }).join('');
  var snoozeBtn = opts.snoozable
    ? '<button class="imm-snooze" data-imm-snooze="1">稍后再说</button>' : '';
  var expired = opts.expired
    ? '<div class="imm-expired">这件事已经过了处理时间：' + immUIEsc(opts.expiredNote || '按原来的规矩办了') + '</div>' : '';
  var html =
    '<div class="imm-overlay" id="immOverlay">' +
      '<div class="imm-dialog' + (opts.wide ? ' imm-wide' : '') + '" role="dialog" aria-label="' + immUIEsc(opts.title || '') + '">' +
        '<div class="imm-head">' +
          '<div class="imm-speaker">' + avatar +
            '<div><div class="imm-sp-name">' + immUIEsc(sp.name || sp.disc || '') + '</div>' +
            '<div class="imm-sp-role">' + immUIEsc([sp.role, sp.place].filter(Boolean).join(' · ')) + '</div></div>' +
          '</div>' +
          (opts.kindLabel ? '<span class="imm-kind">' + immUIEsc(opts.kindLabel) + '</span>' : '') +
        '</div>' +
        '<h3 class="imm-title">' + immUIEsc(opts.title || '') + '</h3>' +
        body + (opts.extraHtml || '') +
        (facts ? '<div class="imm-facts">' + facts + '</div>' : '') +
        expired +
        '<div class="imm-opts">' + optBtns + '</div>' +
        '<div class="imm-foot">' + snoozeBtn +
          (opts.footerNote ? '<span class="imm-foot-note">' + immUIEsc(opts.footerNote) + '</span>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  ImmUI._open = true; ImmUI._currentId = it.id || null;
  var host = document.getElementById('immHost');
  if (!host) { host = document.createElement('div'); host.id = 'immHost'; document.body.appendChild(host); }
  host.innerHTML = html;
  host.querySelectorAll('[data-imm-opt]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      var extra = null;
      var sel = host.querySelector('[data-imm-extra]');
      if (sel) extra = sel.value;
      ImmUI.pick(it.id, b.dataset.immOpt, extra, opts.onPick);
    });
  });
  var sn = host.querySelector('[data-imm-snooze]');
  if (sn) sn.addEventListener('click', function () { ImmUI.snooze(it.id, opts.onSnooze); });
  var ov = host.querySelector('#immOverlay');
  if (ov) ov.addEventListener('click', function (e) { if (e.target === ov && opts.dismissable !== false) ImmUI.close(); });
  return host;
}
function immClose() { ImmUI.close(); }
ImmUI.close = function () {
  var host = document.getElementById('immHost');
  if (host) host.innerHTML = '';
  ImmUI._open = false; ImmUI._currentId = null;
  setTimeout(function () { ImmUI.flushToastBuffer(); }, 1000);
  if (ImmUI._suppressUntil && Date.now() < ImmUI._suppressUntil) return; /* 跳转后 5 秒内不自动弹下一件 */
  var api = ImmUI.resolveApi();
  if (api && typeof api.showNext === 'function') api.showNext();
  else if (typeof immShowNext === 'function') immShowNext();
};

/* 信纸式弹层（#11 投诉信、#14 来信共用）：米色信纸 + 署名行 */
function immLetterShell(opts) {
  var o = Object.assign({}, opts, { extraHtml:
    '<div class="imm-letter">' + (opts.letterHtml || '') +
    (opts.signoff ? '<div class="imm-signoff">' + opts.signoff + '</div>' : '') + '</div>' +
    (opts.extraHtml || '') });
  return immShell(o);
}

/* ---------- #7 老板声望顶栏常驻（§2） ---------- */
/* prestige: { value, title, pressLine }；集成组把返回值拼进顶栏 #immPrestige */
function immPrestigeBar(prestige) {
  var p = prestige || {};
  var v = (p.value == null ? '—' : p.value);
  return '<span class="imm-prestige" title="' + immUIEsc(p.pressLine || '') + '">' +
    '<span class="imm-prestige-title">董事长 · ' + immUIEsc(p.title || '新锐掌舵人') + '</span>' +
    '<span class="imm-prestige-val">声望 ' + v + '</span>' +
    (p.pressLine ? '<span class="imm-prestige-press">' + immUIEsc(p.pressLine) + '</span>' : '') +
    '</span>';
}
function immRenderPrestige(prestige) {
  var el = document.getElementById('immPrestige');
  if (el) el.innerHTML = immPrestigeBar(prestige);
}

/* ---------- 顶栏铃铛 / 待办入口：队列清单（§1.1） ---------- */
/* 按类别看待办（v2.64）：类别与挑法以 immersion.js 的
 * immTodoCategories / immTodoFilter 为准；逻辑层不在场时
 * 用下面这份同名说法兜底，免得清单白屏。选了哪一类只记
 * 在 ImmUI._todoCat（界面手里），不进存档、不落键；每次
 * 从铃铛打开都先回到「全部」，免得以为别的事不见了。 */
var IMM_UI_TODO_CATS = [
  { id: 'all', label: '全部', kinds: null,
    empty: '眼下没有等着你拿主意的事，有新情况会有人来找你。' },
  { id: 'strategy', label: '战略', kinds: ['summit'],
    empty: '眼下没有战略上的事等着你，季度追踪到日子了，秘书会把这一季的账送到你桌上。' },
  { id: 'urgent', label: '急事', kinds: ['crisis', 'delivery'],
    empty: '眼下没有火烧眉毛的事，店里还算太平。' },
  { id: 'money', label: '钱的事', kinds: ['pay', 'payroll'],
    empty: '眼下没有等着你签字的钱，账房还没把单子送上来。' },
  { id: 'store', label: '店里事', kinds: ['complaint', 'supplier', 'rival', 'letter'],
    empty: '眼下没有店里的事等着你，顾客、供货和对手那边都还安静。' },
  { id: 'people', label: '自己人', kinds: ['talk', 'ask', 'meeting', 'morning'],
    empty: '眼下自己人没事找你，晨报和例会到点会有人来请。' },
  { id: 'other', label: '其他', kinds: [],
    empty: '眼下没有这一类的事等着你。' },
];
function immUITodoCats(items) {
  if (typeof immTodoCategories === 'function') return immTodoCategories(items);
  var counts = { all: items.length };
  items.forEach(function (q) {
    var id = 'other';
    IMM_UI_TODO_CATS.forEach(function (c) {
      if (c.kinds && c.kinds.indexOf(q && q.kind) >= 0) id = c.id;
    });
    counts[id] = (counts[id] || 0) + 1;
  });
  return IMM_UI_TODO_CATS.filter(function (c) {
    return c.id !== 'other' || counts.other > 0;
  }).map(function (c) {
    return { id: c.id, label: c.label, count: counts[c.id] || 0,
      kinds: c.kinds, empty: c.empty };
  });
}
function immUITodoPick(items, categoryId) {
  if (typeof immTodoFilter === 'function') return immTodoFilter(categoryId, items);
  var def = null;
  IMM_UI_TODO_CATS.forEach(function (c) { if (c.id === categoryId) def = c; });
  if (!def || def.id === 'all') return items.slice();
  return items.filter(function (q) {
    var id = 'other';
    IMM_UI_TODO_CATS.forEach(function (c) {
      if (c.kinds && c.kinds.indexOf(q && q.kind) >= 0) id = c.id;
    });
    return id === def.id;
  });
}
function immUITodoLabel(kind) {
  var label = '其他';
  IMM_UI_TODO_CATS.forEach(function (c) {
    if (c.kinds && c.kinds.indexOf(kind) >= 0) label = c.label;
  });
  return label;
}
function immQueueListUI(items, categoryId) {
  var list = Array.isArray(items) ? items : [];
  var cats = immUITodoCats(list);
  var cat = null;
  cats.forEach(function (c) { if (c.id === categoryId) cat = c; });
  if (!cat) cat = cats[0]; /* 没选或不认识的类别，先看全部 */
  var shown = immUITodoPick(list, cat.id);
  var tabs = cats.map(function (c) {
    var on = c.id === cat.id;
    return '<button class="actBtn" data-imm-qcat="' + immUIEsc(c.id) + '"' +
      (on ? ' aria-current="true" style="font-weight:800;opacity:1"'
          : ' style="opacity:.65"') + '>' +
      immUIEsc(c.label) + ' · ' + c.count + '</button>';
  }).join('');
  var head = '<div style="display:flex;align-items:center;gap:8px">' +
    '<h4 style="flex:1;margin:0">待办' +
    (list.length
      ? (cat.id === 'all' ? ' · ' + list.length + ' 件'
        : ' · ' + immUIEsc(cat.label) + ' ' + shown.length +
          ' 件（共 ' + list.length + ' 件）')
      : '') + '</h4>' +
    '<button class="actBtn" data-imm-qclose="1">收起</button></div>' +
    '<div class="imm-q-cats" style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px">' +
    tabs + '</div>';
  if (!shown.length) {
    return '<div class="imm-queue glass">' + head +
      '<div class="imm-empty">' + immUIEsc(cat.empty) + '</div></div>';
  }
  var rows = shown.map(function (it) {
    var sp = it.speaker || {};
    return '<div class="imm-qrow">' +
      immUIAvatar(sp.pid != null ? sp.pid : sp.name, 36) +
      '<div class="imm-q-main"><div class="imm-q-title">' + immUIEsc(it.title || '') + '</div>' +
      '<div class="imm-q-sub">' + immUIEsc(immUITodoLabel(it.kind) +
        ((sp.name || sp.role) ? ' · ' + (sp.name || '') + (sp.role ? ' · ' + sp.role : '') : '')) +
      (it.dueDay != null ? ' · 剩 ' + Math.max(0, it.dueDay - (typeof gDay !== 'undefined' ? gDay : 0)) + ' 天' : '') + '</div></div>' +
      '<button class="actBtn" data-imm-qgo="' + immUIEsc(it.id) + '">处理</button></div>';
  }).join('');
  return '<div class="imm-queue glass">' + head +
    '<div class="imm-q-list">' + rows + '</div>' +
    '<div class="imm-q-note">一件一件来，急的排在前面。↑↓ 选一件，回车打开，Esc 收起。</div></div>';
}
function immQueueIsOpen() {
  try {
    var host = document.getElementById('immQueueHost');
    return !!(host && host.innerHTML);
  } catch (e) { return false; }
}
function immCloseQueue() {
  try {
    var host = document.getElementById('immQueueHost');
    if (!host || !host.innerHTML) return null;
    host.innerHTML = '';
    var bell = document.getElementById('immBell');
    if (bell && bell.setAttribute) bell.setAttribute('aria-expanded', 'false');
    return 'queue-close';
  } catch (e) { return null; }
}
function immOpenQueue(categoryId) {
  /* 铃铛再点收起（没带类别 = 开关）；带类别是换一类看，不收 */
  if (categoryId == null && immQueueIsOpen()) return immCloseQueue();
  var api = ImmUI.resolveApi();
  var items = (api && typeof api.queueList === 'function') ? api.queueList() : [];
  /* 从铃铛打开（没带类别）先看全部；点类别页签才换一类看 */
  ImmUI._todoCat = categoryId || 'all';
  var host = document.getElementById('immQueueHost');
  if (!host) { host = document.createElement('div'); host.id = 'immQueueHost'; document.body.appendChild(host); }
  host.innerHTML = immQueueListUI(items, ImmUI._todoCat);
  var bell = document.getElementById('immBell');
  if (bell && bell.setAttribute) bell.setAttribute('aria-expanded', 'true');
  host.querySelectorAll('[data-imm-qclose]').forEach(function (b) {
    b.addEventListener('click', function () { immCloseQueue(); });
  });
  host.querySelectorAll('[data-imm-qcat]').forEach(function (b) {
    b.addEventListener('click', function () { immOpenQueue(b.dataset.immQcat); });
  });
  host.querySelectorAll('[data-imm-qgo]').forEach(function (b) {
    b.addEventListener('click', function () {
      host.innerHTML = '';
      if (api && typeof api.openItem === 'function') api.openItem(b.dataset.immQgo);
      else if (typeof immOpenItem === 'function') immOpenItem(b.dataset.immQgo);
    });
  });
}

/* ---------- #1 秘书晨报（全屏 / 大弹层） ---------- */
/* data: { secretary:{name:'林静姝',pid:1,role:'董事会秘书',place:'CEO 办公室'},
 *   settle:{rev,profit,topStore,warnCount}|null, urgent:[{title}...3],
 *   weather, rivalLine, apprCount, apprTop:{title,amount}|null,
 *   cashNote:'够用到月底'|'勉强够用，要留神'|'不够，先想办法', cash, dayLabel } */
function immMorningBriefUI(data, cbs) {
  cbs = cbs || {};
  var d = data || {};
  var sec = d.secretary || { name: '林静姝', pid: 1, role: '董事会秘书', place: 'CEO 办公室' };
  var settle = d.settle
    ? '昨日营收 ' + immUIFmt(d.settle.rev) + '，赚了 ' + immUIFmt(d.settle.profit) +
      (d.settle.topStore ? '，卖得最好的是' + d.settle.topStore : '') +
      (d.settle.warnCount ? '，有 ' + d.settle.warnCount + ' 家店亏了钱' : '，没有店亏钱')
    : '昨日还没有结算数字';
  var urgent = (d.urgent || []).slice(0, 3).map(function (u, i) {
    return '<div class="imm-mrow" data-imm-jump="urgent:' + i + '"><span class="imm-mnum">' + (i + 1) + '</span><span>' + immUIEsc(u.title || '') + '</span><span class="imm-mgo">去看看 ›</span></div>';
  }).join('') || '<div class="imm-mrow"><span>今日暂无急事</span></div>';
  var rows =
    '<div class="imm-mrow" data-imm-jump="finance"><span class="imm-mk">昨日营收</span><span>' + immUIEsc(settle) + '</span><span class="imm-mgo">去看看 ›</span></div>' +
    '<div class="imm-msec">今日最急的 3 件事</div>' + urgent +
    '<div class="imm-mrow"><span class="imm-mk">天气与对手</span><span>' + immUIEsc((d.weather || '') + (d.rivalLine ? '；' + d.rivalLine : '；对手今天没新动作')) + '</span>' +
      (d.rivalLine ? '<span class="imm-mgo" data-imm-jump="rival">去看看 ›</span>' : '') + '</div>' +
    '<div class="imm-mrow" data-imm-jump="appr"><span class="imm-mk">等你批的单子</span><span>' + (d.apprCount || 0) + ' 件' +
      (d.apprTop ? '，最大的一笔是「' + immUIEsc(d.apprTop.title) + '」' + immUIFmt(d.apprTop.amount) : '') + '</span><span class="imm-mgo">去看看 ›</span></div>' +
    '<div class="imm-mrow"><span class="imm-mk">账上的钱</span><span>' + immUIEsc(d.cashNote || '') +
      (d.cash != null ? '（现在账上有 ' + immUIFmt(d.cash) + '）' : '') + '</span></div>';
  return immShell({
    item: { id: (d._itemId || 'IMM-morning'), kind: 'morning' },
    speaker: sec, kindLabel: '晨报', title: '早安，董事长',
    body: ['今天是' + (d.dayLabel || '') + '，先把昨天的账和今天要紧的事跟您过一遍。'],
    extraHtml: '<div class="imm-morning">' + rows + '</div>',
    options: [
      { id: 'ok', label: '知道了', hint: '今天不再提醒', primary: true },
      { id: 'urgent', label: '去处理最急的一件', hint: '直接打开排在最前面的事' }
    ],
    snoozable: true,
    wide: true,
    onPick: function (optId) {
      if (optId === 'urgent' && typeof cbs.onUrgent === 'function') cbs.onUrgent();
      if (typeof cbs.onPick === 'function') cbs.onPick(optId);
    },
    onSnooze: cbs.onSnooze
  });
}
/* 晨报行内跳转：集成组把 data-imm-jump 交给现有页面跳转（只打开现有页面，不新做页面） */
document.addEventListener('click', function (e) {
  var t = e.target.closest ? e.target.closest('[data-imm-jump]') : null;
  if (!t) return;
  var api = ImmUI.resolveApi();
  if (api && typeof api.jump === 'function') api.jump(t.dataset.immJump);
});

/* ---------- #2 员工主动请示 ---------- */
function immAskUI(item, cbs) {
  return immShell({
    item: item,
    speaker: item.speaker, kindLabel: '请示', title: item.title || '有人找你拿主意',
    body: item.body ? [item.body] : [],
    facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: item.snoozable !== false,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #3 审批签字仪式 ---------- */
/* appr: { id, no, type, title, applicant, dept, detail, amount, levels:[{role,name,status,opinion,time}], execLabel } */
function immSignApprUI(appr, cbs) {
  cbs = cbs || {};
  var chain = (appr.levels || []).map(function (l) {
    var mark = l.status === 'done' ? '✓ ' : l.status === 'current' ? '▶ ' : '○ ';
    return '<div class="imm-chain-lv ' + immUIEsc(l.status || '') + '"><div><b>' + mark + immUIEsc(l.role) + '</b> ' +
      (l.name === '创始人' ? '' : immUIAvatar(l.name, 24) + ' ') + immUIEsc(l.name) +
      (l.limit ? ' · 权限 ' + immUIEsc(l.limit) : '') + '</div>' +
      (l.opinion ? '<div class="imm-opinion">「' + immUIEsc(l.opinion) + '」</div>' : '') +
      (l.time ? '<div class="imm-lv-time">' + immUIEsc(l.time) + '</div>' : '') + '</div>';
  }).join('');
  var host = immShell({
    item: { id: 'IMM-sign-' + appr.id, kind: 'sign' },
    speaker: { name: appr.applicant, role: '申请人', place: appr.dept },
    kindLabel: '签字', title: appr.title || '审批单',
    body: [immUIEsc(appr.detail || '')],
    facts: [
      { k: '单号', v: immUIEsc(appr.no || '') },
      { k: '类型', v: immUIEsc(appr.type || '') },
      { k: '金额', v: appr.amount ? immUIFmt(appr.amount) : '无金额' },
      { k: '执行说明', v: immUIEsc(appr.execLabel || '批准后进待执行') }
    ],
    extraHtml: '<div class="imm-chain">' + chain + '</div>' +
      '<div class="imm-reason"><label for="immReason">驳回 / 退回请写一句话理由</label>' +
      '<input id="immReason" maxlength="120" placeholder="比如：这笔钱先缓一缓，等下个月再说">' +
      '<div class="imm-reason-note">批了只是同意花这笔钱，钱要另外再付；驳回会把占着的预算放出来。</div></div>' +
      '<div class="imm-seal" id="immSeal" hidden>行无疆</div>',
    options: [
      { id: 'approve', label: '签名批准', hint: '落款董事长，盖章后进已办', primary: true },
      { id: 'reject', label: '驳回', hint: '要写一句话理由' },
      { id: 'return', label: '退回修改', hint: '要写一句话理由' }
    ],
    snoozable: true,
    footerNote: '先不签，单子留在待审批',
    onPick: function (optId) {
      var reason = ((document.getElementById('immReason') || {}).value || '').trim();
      if ((optId === 'reject' || optId === 'return') && !reason) return; /* 按钮层已置灰，此处再守一次 */
      if (optId === 'approve') {
        var seal = document.getElementById('immSeal');
        if (seal) { seal.hidden = false; seal.classList.add('imm-seal-drop'); }
        var dlg = document.querySelector('.imm-dialog');
        if (dlg) dlg.classList.add('imm-fly');
        setTimeout(function () { if (typeof cbs.onPick === 'function') cbs.onPick(optId, reason); ImmUI.close(); }, 450);
        return false; /* 盖章动效 450ms 后再关，ImmUI.pick 见到 false 不抢关 */
      }
      if (typeof cbs.onPick === 'function') cbs.onPick(optId, reason);
    }
  });
  /* 驳回 / 退回：理由为空时按钮置灰（与现有审批卡片校验一致） */
  var reasonEl = host.querySelector('#immReason');
  var sync = function () {
    var has = (reasonEl.value || '').trim().length > 0;
    host.querySelectorAll('[data-imm-opt="reject"],[data-imm-opt="return"]').forEach(function (b) { b.disabled = !has; });
  };
  if (reasonEl) { reasonEl.addEventListener('input', sync); sync(); }
  return host;
}

/* ---------- #4 进店视察 · 轻版（单店详情顶部汇报区，非弹窗） ---------- */
/* store: { name, mgr, health }；report: { line, orders, cookNote, cookMin, praiseCooldown } */
function immStoreVisitUI(store, report, cbs) {
  cbs = cbs || {};
  var r = report || {};
  var praiseDis = r.praiseCooldown ? ' disabled' : '';
  var praiseWhy = r.praiseCooldown ? '（这家店 7 天内已经表扬过一次了）' : '';
  var storeId = (store && (store.id != null ? store.id : store.storeId)) || r.storeId || '';
  return '<div class="imm-visit glass"' + (storeId !== '' ? ' data-imm-store="' + storeId + '"' : '') + '>' +
    '<div class="imm-visit-head">' + immUIAvatar(store.mgr, 48) +
      '<div><div class="imm-visit-title">店长汇报 · ' + immUIEsc(store.name || '') + '</div>' +
      '<div class="imm-visit-line">「' + immUIEsc(r.line || '今天店里一切正常。') + '」</div></div></div>' +
    '<div class="imm-visit-facts">' +
      '<span>今日客流 <b>' + (r.orders != null ? r.orders + ' 单' : '—') + '</b></span>' +
      '<span>出餐 <b>' + immUIEsc(r.cookNote || '—') + '</b>' + (r.cookMin != null ? '（平均 ' + r.cookMin + ' 分钟）' : '') + '</span>' +
      '<span>健康分 <b>' + (store.health != null ? store.health : '—') + '</b></span>' +
      (r.mgrSatisfaction != null ? '<span>店长状态 <b>满意度 ' + r.mgrSatisfaction + ' · 心情 ' + (r.mgrMood != null ? r.mgrMood : '—') + ' · 压力 ' + (r.mgrStress != null ? r.mgrStress : '—') + '</b></span>' : '') + '</div>' +
    '<div class="imm-visit-btns">' +
      '<button class="actBtn" data-imm-visit="scene">🚪 推门进店</button>' +
      '<button class="actBtn" data-imm-visit="praise"' + praiseDis + '>表扬店长' + praiseWhy + '</button>' +
      '<button class="actBtn" data-imm-visit="scold">训话</button>' +
      '<button class="actBtn" data-imm-visit="rectify">下令整改</button></div>' +
    '<div class="imm-visit-note">表扬提士气，训话压担子，整改要三天后见分晓。推门进店可以看看前厅、后厨和收银台的实时动静。</div>' +
      (storeId !== '' && typeof immStoreOpsUI === 'function' ? immStoreOpsUI(storeId) : '') + '</div>';
}
function immWireStoreVisit(container, cbs) {
  if (!container) return;
  container.querySelectorAll('[data-imm-visit]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      var act = b.dataset.immVisit;
      if (act === 'scene') {
        /* v1.8 重版：推门进店——店号从汇报区根节点 data-imm-store 取；取不到时走原回调
         * （集成组在单店详情处给 immStoreVisitUI 的 store 补 id 即可，见文件头）。 */
        var sid = null;
        try {
          if (container.dataset && container.dataset.immStore) sid = container.dataset.immStore;
          else if (container.querySelector) { var r0 = container.querySelector('[data-imm-store]'); if (r0) sid = r0.dataset.immStore; }
          if ((sid == null || sid === '') && b.closest) { var b2 = b.closest('[data-imm-store]'); if (b2) sid = b2.dataset.immStore; }
        } catch (e) {}
        if (sid != null && sid !== '' && typeof ImmUI.openStoreScene === 'function') {
          ImmUI._sceneOnAction = (cbs && typeof cbs.onAction === 'function') ? cbs.onAction : null;
          ImmUI.openStoreScene(sid);
          return;
        }
      }
      /* 单次分发（v1.8 修）：只走一路。详情页的 onAction 已执行一次并重绘详情页，
       * 就只调它；没有 onAction 时才走 api.visitAction。两路都调会让训话/整改
       * 各执行两次（满意度 -8、两个同名整改任务）。 */
      if (cbs && typeof cbs.onAction === 'function') cbs.onAction(b.dataset.immVisit);
      else { var api = ImmUI.resolveApi(); if (api && typeof api.visitAction === 'function') api.visitAction(b.dataset.immVisit); }
    });
  });
}

/* ---------- #4 进店视察 · 重版（v1.8）：推门进店全景 + 后厨状态模拟 ---------- */
/* 场景弹层挂在 #immSceneHost（与队列弹层 #immHost 分开，互不抢占）；关闭时只清
 * 自己的 host，不触队列（不调 ImmUI.close / showNext）。场景里三个拍板按钮与
 * 轻版同一批后果，但只走一路分发：单店详情的 onAction 执行一次并重绘背后详情页
 * （无 onAction 时才走 api.visitAction），再用最新数重绘场景本身；成功后在场景
 * 消息处留一句话，失败只在消息处留原因。两路都调会让训话/整改各执行两次。 */
/* 场景内成功反馈：只写游戏世界里的事。 */
var IMM_SCENE_OK_MSG = {
  praise: '店长笑呵呵地应下了，说一定好好干。',
  scold: '店长点头记下了，说这就去盯着改。',
  rectify: '整改的话已经传下去了，三天后回来验收。',
};
var IMM_SCENE_ZONES = [
  { id: 'hall', label: '前厅', hint: '排队、在座、上桌的客人' },
  { id: 'kitchen', label: '后厨', hint: '灶上、等着做、做好等上的单' },
  { id: 'till', label: '收银台', hint: '今天结了多少账' },
];
function immStoreSceneBodyHTML(scene, zone) {
  var s = scene || {};
  var z = zone || 'hall';
  var tabs = '<div class="imm-scene-tabs">' + IMM_SCENE_ZONES.map(function (t) {
    return '<button class="actBtn' + (t.id === z ? '' : ' blue') + '" data-imm-zone="' + t.id + '" title="' + immUIEsc(t.hint) + '">' + t.label + '</button>';
  }).join('') + '</div>';
  var num = function (v, unit) { return (v == null ? '—' : v + (unit || '')); };
  var body = '';
  if (z === 'hall') {
    var h = s.hall || {};
    /* v1.9 顾客到店（SIM V2 阶段 2）：前厅补四类客人构成、流失原因拆分与平均等候。
     * 只读 CUST2UI 适配层（typeof 守卫）；cust2-ui.js 未拼入或日统计未到时，
     * 只展示原有行，不估、不编。文案只写店里的事。 */
    var c2hall = '';
    try {
      if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.storeToday === 'function' && s.storeId != null) {
        var _t = CUST2UI.storeToday({ id: s.storeId });
        if (_t && _t.bySeg && _t.arrived > 0) {
          var _segTxt = ['office', 'student', 'family', 'tourist'].map(function (sg) {
            var _lb = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' }[sg];
            return _lb + ' ' + (_t.bySeg[sg] || 0) + ' 人';
          }).join(' · ');
          c2hall += '<div class="imm-fact"><span class="imm-fk">今天谁来了</span><span class="imm-fv">' + _segTxt + '</span></div>';
        }
        if (_t && (_t.lostWait != null || _t.lostFull != null) && _t.lost > 0) {
          var _lostParts = [];
          if (_t.lostWait != null && _t.lostWait > 0) _lostParts.push('等太久走了 ' + _t.lostWait + ' 人');
          if (_t.lostFull != null && _t.lostFull > 0) _lostParts.push('排满了没进来 ' + _t.lostFull + ' 人');
          if (_lostParts.length) c2hall += '<div class="imm-fact"><span class="imm-fk">走了的客人</span><span class="imm-fv">' + _lostParts.join(' · ') + '</span></div>';
        }
        if (_t && _t.waitAvgMin != null) {
          c2hall += '<div class="imm-fact"><span class="imm-fk">客人平均等了</span><span class="imm-fv">' + (Math.round(_t.waitAvgMin * 10) / 10) + ' 分钟</span></div>';
        }
      }
    } catch (e) {}
    body = '<div class="imm-scene-note">' + immUIEsc(h.note || '') + '</div>' +
      '<div class="imm-facts">' +
      '<div class="imm-fact"><span class="imm-fk">今日到店</span><span class="imm-fv">' + num(h.arrived, ' 位') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">门口排队</span><span class="imm-fv">' + num(h.queue, ' 人') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">在座用餐</span><span class="imm-fv">' + num(h.seated, ' 人') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">已上桌</span><span class="imm-fv">' + num(h.served, ' 人') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">正在结账</span><span class="imm-fv">' + num(h.paying, ' 人') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">等不及走了</span><span class="imm-fv">' + num(h.lost, ' 人') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">座位占用</span><span class="imm-fv">' + num(h.seated) + ' / ' + num(s.seats, ' 位') + '</span></div>' +
      c2hall +
      '</div>';
  } else if (z === 'kitchen') {
    var k = s.kitchen || {};
    body = '<div class="imm-scene-note">' + immUIEsc(k.note || '') + '</div>' +
      '<div class="imm-facts">' +
      '<div class="imm-fact"><span class="imm-fk">等着下锅</span><span class="imm-fv">' + num(k.toCook, ' 单') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">灶上正做</span><span class="imm-fv">' + num(k.cooking, ' 单') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">做好等上</span><span class="imm-fv">' + num(k.ready, ' 单') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">出餐平均</span><span class="imm-fv">' + (s.cookAvg != null ? Math.round(s.cookAvg) + ' 分钟 · ' + immUIEsc(s.cookLabel || '') : '暂无数据') + '</span></div>' +
      (k.covName ? '<div class="imm-fact"><span class="imm-fk">半成品供货</span><span class="imm-fv">' + immUIEsc(k.covName) + (k.covKm != null ? ' · ' + k.covKm + ' 公里' : '') + '</span></div>' : '') +
      '<div class="imm-fact"><span class="imm-fk">在店员工</span><span class="imm-fv">' + num(s.staff, ' 人') + '</span></div>' +
      '</div>';
  } else {
    body = '<div class="imm-scene-note">收银台这边账算得清清楚楚。</div>' +
      '<div class="imm-facts">' +
      '<div class="imm-fact"><span class="imm-fk">今日已结账</span><span class="imm-fv">' + num(s.todayOrders, ' 单') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">今日营收</span><span class="imm-fv">' + immUIFmt(s.todayRev) + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">今日外卖</span><span class="imm-fv">' + num(s.todayDeliv, ' 单') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">今日到店</span><span class="imm-fv">' + num(s.todayArrived, ' 位') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">本店评分</span><span class="imm-fv">' + (s.rating != null ? s.rating + ' 分' : '—') + '</span></div>' +
      '<div class="imm-fact"><span class="imm-fk">健康分</span><span class="imm-fv">' + num(s.health, ' 分') + '</span></div>' +
      '</div>';
  }
  return tabs + body;
}
function immStoreSceneUI(scene, zone) {
  var s = scene || {};
  var z = zone || 'hall';
  var praiseDis = s.canPraise ? '' : ' disabled';
  var praiseWhy = s.canPraise ? '' : '（这家店 7 天内已经表扬过一次了）';
  var staffNote = '';
  try {
    if (typeof staffServiceView === 'function' && s.storeId != null) {
      staffNote = staffServiceView({ id: s.storeId, mgr: s.mgrName }).text || '';
    }
  } catch (e) { staffNote = ''; }
  return '<div class="imm-scene">' +
    '<div class="imm-scene-head">' + immUIAvatar(s.mgrName || (s.mgrPid ? s.mgrPid : '店长'), 48) +
      '<div><div class="imm-visit-title">推门进店 · ' + immUIEsc(s.storeName || '') + '</div>' +
      '<div class="imm-visit-line">「' + immUIEsc(s.line || '今天店里一切正常。') + '」</div>' +
      '<div class="imm-scene-sub">' + immUIEsc([s.city, s.zone].filter(Boolean).join(' · ')) + (s.status ? ' · ' + immUIEsc(s.status) : '') + ' · 店长 ' + immUIEsc(s.mgrName || '') + '</div></div>' +
      '<button class="imm-scene-x" data-imm-scene-close="1" aria-label="离开这家店">✕</button></div>' +
    immStoreSceneBodyHTML(s, z) +
    '<div class="imm-visit-facts"><span>健康分 <b>' + (s.health != null ? s.health : '—') + '</b></span>' +
      (s.mgrSatisfaction != null ? '<span>店长状态 <b>满意度 ' + s.mgrSatisfaction + ' · 心情 ' + (s.mgrMood != null ? s.mgrMood : '—') + ' · 压力 ' + (s.mgrStress != null ? s.mgrStress : '—') + '</b></span>' : '') + '</div>' +
    '<div class="imm-visit-btns">' +
      '<button class="actBtn" data-imm-scene-act="praise"' + praiseDis + '>表扬店长' + praiseWhy + '</button>' +
      '<button class="actBtn" data-imm-scene-act="scold">训话</button>' +
      '<button class="actBtn" data-imm-scene-act="rectify">下令整改</button></div>' +
    '<div class="imm-visit-note">表扬提士气，训话压担子，整改要三天后见分晓。</div>' +
    (staffNote ? '<div class="imm-visit-note">' + immUIEsc(staffNote) + '</div>' : '') +
    '<div class="imm-scene-msg" data-imm-scene-msg></div></div>';
}
ImmUI.openStoreScene = function (storeId, zone) {
  var api = ImmUI.resolveApi();
  var scene = null;
  try { scene = (api && typeof api.sceneData === 'function') ? api.sceneData(storeId) : (typeof immStoreScene === 'function' ? immStoreScene(storeId) : null); } catch (e) {}
  if (!scene) { if (typeof toastMsg === 'function') toastMsg('这家店现在进不去'); return false; }
  ImmUI._sceneStoreId = storeId;
  ImmUI._sceneZone = zone || 'hall';
  ImmUI._open = true; /* 弹层打开期间 toast 进缓冲 */
  var host = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('immSceneHost') : null;
  if (!host && typeof document !== 'undefined' && document.createElement) {
    host = document.createElement('div'); host.id = 'immSceneHost';
    if (document.body && document.body.appendChild) document.body.appendChild(host);
  }
  if (!host) return false;
  ImmUI._renderScene(host);
  return true;
};
ImmUI._renderScene = function (host) {
  host = host || ((typeof document !== 'undefined' && document.getElementById) ? document.getElementById('immSceneHost') : null);
  if (!host) return;
  var api = ImmUI.resolveApi();
  var scene = null;
  try { scene = (api && typeof api.sceneData === 'function') ? api.sceneData(ImmUI._sceneStoreId) : (typeof immStoreScene === 'function' ? immStoreScene(ImmUI._sceneStoreId) : null); } catch (e) {}
  if (!scene) { ImmUI.closeStoreScene(); return; }
  host.innerHTML = '<div class="imm-overlay" id="immSceneOverlay"><div class="imm-dialog imm-wide" role="dialog" aria-label="进店视察">' + immStoreSceneUI(scene, ImmUI._sceneZone) + '</div></div>';
  var ov = host.querySelector ? host.querySelector('#immSceneOverlay') : null;
  if (ov && ov.addEventListener) ov.addEventListener('click', function (e) { if (e.target === ov) ImmUI.closeStoreScene(); });
  if (host.querySelectorAll) {
    host.querySelectorAll('[data-imm-zone]').forEach(function (b) {
      b.addEventListener('click', function () { ImmUI._sceneZone = b.dataset.immZone; ImmUI._renderScene(host); });
    });
    host.querySelectorAll('[data-imm-scene-close]').forEach(function (b) {
      b.addEventListener('click', function () { ImmUI.closeStoreScene(); });
    });
    host.querySelectorAll('[data-imm-scene-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        var act = b.dataset.immSceneAct;
        /* 单次分发（v1.8 修）：只走一路。存下的 _sceneOnAction 就是单店详情的
         * onAction，它执行一次并重绘背后详情页；没有它时才走 api.visitAction。
         * 两路都调会让训话/整改各执行两次（满意度 -8、两个同名整改任务）。 */
        var r = null;
        var ran = false;
        if (ImmUI._sceneOnAction) {
          try { ImmUI._sceneOnAction(act); ran = true; } catch (e) {}
        } else {
          try { var api2 = ImmUI.resolveApi(); if (api2 && typeof api2.visitAction === 'function') r = api2.visitAction(act, ImmUI._sceneStoreId); } catch (e) {}
          if (r && r.ok === false) {
            var msg0 = host.querySelector ? host.querySelector('[data-imm-scene-msg]') : null;
            if (msg0) msg0.textContent = r.reason || '这次没办成';
            if (typeof toastMsg === 'function') toastMsg(r.reason || '这次没办成');
            return;
          }
          if (r) ran = true;
        }
        ImmUI._renderScene(host);
        var msg = host.querySelector ? host.querySelector('[data-imm-scene-msg]') : null;
        if (msg && ran) msg.textContent = IMM_SCENE_OK_MSG[act] || '';
      });
    });
  }
};
ImmUI.closeStoreScene = function () {
  var host = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('immSceneHost') : null;
  if (host) host.innerHTML = '';
  ImmUI._open = false; ImmUI._sceneStoreId = null; ImmUI._sceneOnAction = null;
  setTimeout(function () { ImmUI.flushToastBuffer(); }, 1000);
};

/* ---------- #5 对手出招新闻 ---------- */
function immRivalFlashUI(item, cbs) {
  return immShell({
    item: item, speaker: item.speaker || { name: '孙悦', pid: 78, role: '品牌总监', place: '品牌营销中心' },
    kindLabel: '本地餐饮头条', title: item.title || '对手有新动作',
    body: item.body ? [item.body] : [], facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: item.snoozable !== false,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #6 危机总监急报 ---------- */
function immCrisisAlertUI(item, cbs) {
  var daysLeft = item.daysLeft;
  if (daysLeft == null && item.dueDay != null) {
    var _d = (typeof gDay !== 'undefined' ? gDay : 0);
    daysLeft = Math.max(0, item.dueDay - _d);
  }
  return immShell({
    item: item, speaker: item.speaker, kindLabel: '急报',
    title: item.title || '出事了，得马上拿主意',
    body: (item.body ? [item.body] : []).concat(daysLeft != null
      ? ['还剩 ' + daysLeft + ' 天，再拖下去事情会更大。'] : []),
    facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: false,
    footerNote: '急事不能一直拖着，先选一个办法',
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #8 员工主动找老板 ---------- */
function immTalkUI(item, cbs) {
  return immShell({
    item: item, speaker: item.speaker, kindLabel: '当面谈',
    title: item.title || '有人想跟你聊聊',
    body: item.body ? [item.body] : [], facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: true,
    footerNote: '放着不回，对方心里会有数',
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #9 配送异常 ---------- */
function immDeliveryAlertUI(item, cbs) {
  return immShell({
    item: item, speaker: item.speaker || { name: '杨阳', pid: 191, role: '调度主管', place: '配送管理中心' },
    kindLabel: '配送异常', title: item.title || '有单子出问题了',
    body: item.body ? [item.body] : [], facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: item.snoozable !== false,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #10 供应商亲自来谈价 ---------- */
function immSupplierTalkUI(item, cbs) {
  return immShell({
    item: item,
    speaker: { disc: (item.supplierName || '白').charAt(0), name: item.supplierName || '供应商', role: '供应商', place: item.category || '' },
    kindLabel: '谈价', title: item.title || '供应商亲自来了',
    body: item.body ? [item.body] : [], facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: true,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #11 顾客投诉信（信纸式） ---------- */
function immComplaintLetterUI(item, cbs) {
  var amt = (item.couponOptions || [15, 20, 30]);
  var couponSel = '<label class="imm-coupon">补几张券：<select data-imm-extra>' +
    amt.map(function (a) { return '<option value="' + a + '"' + (a === 20 ? ' selected' : '') + '>¥' + a + '</option>'; }).join('') +
    '</select></label>';
  return immLetterShell({
    item: item,
    speaker: item.speaker || { name: '宋洋', pid: 185, role: '客诉处理专员', place: '客户服务中心' },
    kindLabel: '顾客来信', title: '老板亲启',
    letterHtml: '<div class="imm-letter-body">' + (item.body ? [item.body].map(function (p) { return '<p>' + p + '</p>'; }).join('') : '') + '</div>' +
      '<div class="imm-letter-want">客人想要：' + immUIEsc(item.want || '一个说法') + '</div>' +
      '<div class="imm-letter-from">—— 一位在店里等了很久的客人（由客服专员代递）</div>',
    facts: item.facts || [],
    extraHtml: couponSel,
    options: [
      { id: 'coupon', label: '致歉补券', hint: '按上面选的金额补一张券', primary: true },
      { id: 'refund', label: '退款', hint: item.refundHint || '退这一单的钱' },
      { id: 'wait', label: '先晾着', hint: '三天没回，客人会再闹大' }
    ],
    snoozable: true,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #12 执行付款仪式（攒单制：每日 17:00 汇总；≥¥50,000 大单即时请款） ---------- */
function immPayRequestUI(payItems, cbs, itemId) {
  cbs = cbs || {};
  var items = payItems || [];
  var total = items.reduce(function (s, a) { return s + (+a.amount || 0); }, 0);
  var rows = items.map(function (a) {
    return '<div class="imm-pay-row"><div class="imm-pay-main"><div class="imm-pay-title">' + immUIEsc(a.title || '') + '</div>' +
      '<div class="imm-pay-sub">' + immUIEsc(a.no || '') + ' · ' + immUIEsc(a.execLabel || '执行付款') + '</div></div>' +
      '<span class="imm-pay-amt">' + immUIFmt(a.amount) + '</span>' +
      '<button class="actBtn" data-imm-pay="' + a.id + '">付款</button></div>';
  }).join('');
  var host = immShell({
    item: { id: (itemId || 'IMM-pay-' + (typeof gDay !== 'undefined' ? gDay : 'today')), kind: 'pay' },
    speaker: { name: '郑会计', pid: 98, role: '财务总监', place: '财务管理中心' },
    kindLabel: '请款', title: items.length > 1 ? '今天这几笔可以付了' : '这笔可以付了',
    body: ['批过的单子都在这里，一笔一笔付，付完就清账。'],
    extraHtml: '<div class="imm-pay-list">' + (rows || '<div class="imm-empty">没有等着付款的单子。</div>') + '</div>' +
      '<div class="imm-pay-total">一共 ' + immUIFmt(total) + ' · 现金不够的那笔会停下来，剩下的先留着</div>',
    options: [
      { id: 'payAll', label: '全部付款', hint: '一笔一笔付，现金不够就停', primary: true, disabled: !items.length },
      { id: 'later', label: '先不付', hint: '单子留在待执行里，晚点再付' }
    ],
    snoozable: false,
    onPick: function (optId) {
      if (optId === 'payAll' && typeof cbs.onPayAll === 'function') cbs.onPayAll();
      if (typeof cbs.onPick === 'function') cbs.onPick(optId);
    }
  });
  host.querySelectorAll('[data-imm-pay]').forEach(function (b) {
    b.addEventListener('click', function () {
      var api = ImmUI.resolveApi();
      if (api && typeof api.payOne === 'function') api.payOne(+b.dataset.immPay);
      if (typeof cbs.onPayOne === 'function') cbs.onPayOne(+b.dataset.immPay);
      b.textContent = '已付'; b.disabled = true;
    });
  });
  return host;
}

/* ---------- #13 发薪日仪式 ---------- */
/* summary: { count, gross, netPay, corpExtra, totalCost, storeAccrued, cash, founderNote } */
function immPayrollCeremonyUI(summary, cbs, itemId) {
  cbs = cbs || {};
  var s = summary || {};
  var enough = (s.cash != null && s.totalCost != null) ? s.cash >= s.totalCost : true;
  return immShell({
    item: { id: (itemId || 'IMM-payroll-' + (typeof gDay !== 'undefined' ? gDay : 'today')), kind: 'payroll' },
    speaker: { name: '郑会计', pid: 98, role: '财务总监', place: '财务管理中心' },
    kindLabel: '发薪', title: '本月发薪单，请您签字',
    body: ['单子已经算好了，您签个字，钱就发到每个人账上。'],
    facts: [
      { k: '本月发薪', v: immUIFmtWan(s.totalCost) },
      { k: '人数', v: (s.count != null ? s.count + ' 人' : '—') },
      { k: '人均', v: (s.count && s.totalCost) ? immUIFmt(s.totalCost / s.count) : '—' },
      { k: '五险一金', v: immUIFmtWan(s.corpExtra) },
      { k: '门店工资', v: immUIFmtWan(s.storeAccrued) },
      { k: '账上现金', v: immUIFmt(s.cash) }
    ],
    extraHtml: '<div class="imm-payroll-note">创始人月薪另走资本账户，不混在这张单子里。' +
      (enough ? '' : '现金不够发全月，先去筹钱再来签字。') + '</div>',
    options: [
      { id: 'sign', label: '签字确认，发放', hint: '签完字马上发到每个人账上', primary: true, disabled: !enough, disabledReason: !enough ? '现金不够发全月，先去筹钱' : '' },
      { id: 'later', label: '先不发', hint: '今天 17:00 再提醒一次，明天还没发会记一笔欠薪' }
    ],
    snoozable: false,
    onPick: function (optId) { if (typeof cbs.onPick === 'function') cbs.onPick(optId); }
  });
}

/* ---------- #14 对手与媒体来信（信纸式；只影响口碑与声望，不影响股价） ---------- */
function immLetterUI(item, cbs) {
  var isPress = item.letterKind === 'press';
  return immLetterShell({
    item: item,
    speaker: { disc: (item.fromName || (isPress ? '记' : '粤')).charAt(0), name: item.fromName || '', role: isPress ? '媒体记者' : '对手品牌', place: '' },
    kindLabel: isPress ? '媒体来信' : '对手来信',
    title: item.title || '来信',
    letterHtml: '<div class="imm-letter-body">' + (item.body ? [item.body].map(function (p) { return '<p>' + p + '</p>'; }).join('') : '') + '</div>',
    facts: item.facts || [],
    options: (item.options || []).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary, disabled: o.disabled, disabledReason: o.disabledReason }; }),
    snoozable: true,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}

/* ---------- #15 周例会 ---------- */
/* meeting: { weekNo, title, agenda:[{id,title,speaker:{name,pid,role,place},line,detail,decisionLabel}],
 *   hasUrgent }；拍板 = 执行该事项在队列里的主选项，不另写新后果 */
function immWeeklyMeetingUI(meeting, cbs) {
  cbs = cbs || {};
  var m = meeting || {};
  var agenda = (m.agenda || []).map(function (a, i) {
    return '<div class="imm-agenda" data-imm-agenda="' + i + '">' +
      '<div class="imm-agenda-head">' + immUIAvatar(a.speaker.pid != null ? a.speaker.pid : a.speaker.name, 48) +
        '<div><div class="imm-agenda-who">' + immUIEsc(a.speaker.name) + ' · ' + immUIEsc(a.speaker.role || '') + '</div>' +
        '<div class="imm-agenda-line">「' + immUIEsc(a.line || '') + '」</div></div>' +
        '<span class="imm-agenda-no">第 ' + (i + 1) + ' 项</span></div>' +
      '<div class="imm-agenda-detail" hidden>' + immUIEsc(a.detail || a.line || '') + '</div>' +
      '<div class="imm-agenda-btns">' +
        '<button class="actBtn" data-imm-ask="' + i + '">追问</button>' +
        '<button class="actBtn" data-imm-decide="' + i + '">' + immUIEsc(a.decisionLabel || '就按这个办') + '</button>' +
      '</div></div>';
  }).join('');
  var host = immShell({
    item: { id: (m._itemId || 'IMM-meeting-' + (m.weekNo || '')), kind: 'meeting' },
    speaker: { name: '林静姝', pid: 1, role: '董事会秘书', place: 'CEO 办公室' },
    kindLabel: '周例会', title: '周例会 · 第 ' + (m.weekNo || '—') + ' 周',
    body: [m.hasUrgent ? '这周有几件急事，先过一遍再散会。' : '这周的事不多，一项一项过。'],
    extraHtml: '<div class="imm-meeting">' + (agenda || '<div class="imm-empty">这周没有需要上会的事。</div>') + '</div>',
    options: [
      { id: 'close-minutes', label: '散会，纪要进任务督办', hint: '每项拍板都变成一条督办任务', primary: true },
      { id: 'close-no-minutes', label: '今天先散会，纪要不记', hint: '不生成任务，也不记会议' }
    ],
    snoozable: false, wide: true,
    onPick: function (optId) { if (typeof cbs.onPick === 'function') cbs.onPick(optId); }
  });
  host.querySelectorAll('[data-imm-ask]').forEach(function (b) {
    b.addEventListener('click', function () {
      var row = host.querySelector('[data-imm-agenda="' + b.dataset.immAsk + '"] .imm-agenda-detail');
      if (row) row.hidden = !row.hidden;
      b.disabled = true; b.textContent = '已追问';
      if (typeof cbs.onAsk === 'function') cbs.onAsk(b.dataset.immAsk);
    });
  });
  host.querySelectorAll('[data-imm-decide]').forEach(function (b) {
    b.addEventListener('click', function () {
      var api = ImmUI.resolveApi();
      if (api && typeof api.decideAgenda === 'function') api.decideAgenda(m._itemId, +b.dataset.immDecide);
      if (typeof cbs.onDecide === 'function') cbs.onDecide(b.dataset.immDecide);
      b.textContent = '已拍板'; b.disabled = true;
    });
  });
  return host;
}

/* ---------- 分发：按事项 kind 选渲染 ---------- */
/* 集成桥接（v1.6）：逻辑层 immEnqueue 只保留 title/speaker/body/options/payload，
 * 其余渲染字段（晨报五行、请款清单、发薪单、例会议程、事实行）一律由 payload 现拼，
 * 不改 immersion.js，不伪造数值。 */
var IMM_UI_RENDER = {
  morning: function (item, cbs) {
    var p = (item.payload && item.payload.lines) || {};
    var data = {
      _itemId: item.id,
      secretary: { name: '林静姝', pid: 1, role: '董事会秘书', place: 'CEO 办公室' },
      settle: p.settle || null,
      urgent: (p.urgent || []).map(function (t) { return { title: t }; }),
      weather: p.weather || '',
      rivalLine: p.rivalText || '',
      apprCount: p.apprCount || 0,
      apprTop: p.apprMax || null,
      cashNote: p.cashVerdict || '',
      cash: (typeof p.cash === 'number' ? p.cash : null),
      dayLabel: immUIDateTxt(item.createdDay)
    };
    return immMorningBriefUI(data, cbs);
  },
  ask: immAskUI,
  sign: function (item, cbs) { return immSignApprUI(item.data || item.payload || {}, cbs); },
  rival: function (item, cbs) {
    var p = item.payload || {};
    item.facts = [{ k: '对手', v: p.brandName || '' }, { k: '相关门店', v: p.anchorStoreName || '—' }];
    return immRivalFlashUI(item, cbs);
  },
  crisis: function (item, cbs) {
    var p = item.payload || {};
    item.facts = [{ k: '门店', v: p.storeName || '' }, { k: '类型', v: p.kind || '' }];
    return immCrisisAlertUI(item, cbs);
  },
  talk: immTalkUI,
  delivery: function (item, cbs) {
    var p = item.payload || {};
    item.facts = [{ k: '单号', v: p.orderId || '' }, { k: '门店', v: p.storeName || '' },
      { k: '已等', v: (p.waitMin != null ? p.waitMin + ' 分钟' : '—') },
      { k: '订单金额', v: '¥' + (p.amount || 0) }];
    return immDeliveryAlertUI(item, cbs);
  },
  supplier: function (item, cbs) {
    var p = item.payload || {};
    item.supplierName = p.supplierName || '供应商';
    item.category = p.cat || '';
    item.facts = [{ k: '价格指数', v: (p.idx != null ? String(p.idx) : '—') },
      { k: '准时率', v: (p.onTimeRate != null ? p.onTimeRate + '%' : '—') }];
    return immSupplierTalkUI(item, cbs);
  },
  complaint: function (item, cbs) {
    var p = item.payload || {};
    var k = String(p.kind || '');
    item.want = (k.indexOf('卫生') >= 0 || k.indexOf('食安') >= 0 || k.indexOf('异物') >= 0) ? '退款和整改'
      : (k.indexOf('态度') >= 0 ? '一句道歉' : '一个说法和一张券');
    item.facts = [{ k: '门店', v: p.storeName || '' },
      { k: '等了', v: (p.cookAvg != null ? Math.round(p.cookAvg) + ' 分钟' : '—') },
      { k: '订单金额', v: (p.orderAmount ? '¥' + p.orderAmount : '¥33') }];
    item.refundHint = '退这一单的钱' + (p.orderAmount ? ' ¥' + p.orderAmount : '（无订单按 ¥33）');
    return immComplaintLetterUI(item, cbs);
  },
  pay: function (item, cbs) {
    var p = item.payload || {};
    var items = [];
    try {
      var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
      if (Array.isArray(list)) {
        items = (p.apprIds || []).map(function (id) {
          return list.filter(function (a) { return a.id === id; })[0];
        }).filter(Boolean);
      }
    } catch (e) {}
    return immPayRequestUI(items, cbs, item.id);
  },
  payroll: function (item, cbs) {
    var p = item.payload || {};
    return immPayrollCeremonyUI({ count: p.count, totalCost: p.totalCost, netPay: p.netPay, cash: p.cash }, cbs, item.id);
  },
  letter: function (item, cbs) {
    var p = item.payload || {};
    item.letterKind = (p.sub === 'press') ? 'press' : 'rival';
    item.fromName = p.brandName || (p.sub === 'press' ? '本地餐饮头条记者' : '');
    return immLetterUI(item, cbs);
  },
  meeting: function (item, cbs) {
    var p = item.payload || {};
    var agenda = (p.agenda || []).map(function (a) {
      return {
        title: a.title,
        speaker: { name: a.speakerName, pid: a.speakerPid, role: a.dept || '', place: '' },
        line: a.title, detail: a.title, decisionLabel: '就按这个办'
      };
    });
    return immWeeklyMeetingUI({
      _itemId: item.id,
      weekNo: (typeof p.weekNo === 'number' ? p.weekNo + 1 : '—'),
      agenda: agenda, hasUrgent: agenda.length > 0
    }, cbs);
  }
};
function immRenderItem(item, cbs) {
  if (!item) return null;
  var fn = IMM_UI_RENDER[item.kind];
  if (typeof fn === 'function') return fn(item, cbs);
  /* 未知 kind：退回通用壳，不白屏 */
  return immShell({
    item: item, speaker: item.speaker || {}, kindLabel: '待办',
    title: item.title || '有件事等你拿主意',
    body: item.body ? [item.body] : [], facts: item.facts || [],
    options: (item.options || [{ id: 'ok', label: '知道了', primary: true }]).map(function (o) { return { id: o.id, label: o.label, hint: o.hint, primary: o.primary }; }),
    snoozable: true,
    onPick: function (optId, extra) { if (cbs && typeof cbs.onPick === 'function') cbs.onPick(optId, extra); }
  });
}
function immOpenCurrent() {
  var api = ImmUI.resolveApi();
  if (!api || typeof api.getCurrent !== 'function') return null;
  return immRenderItem(api.getCurrent());
}

/* ---------- 拼入点（集成组照此执行，不改本文件） ----------
 * IMMERSION_UI_SPLICE = {
 *   js: 'sandbox/immersion-ui.js 拼在 portraits.js 与 immersion.js 之后（build-twin.mjs 清单追加）',
 *   css: 'sandbox/immersion-ui.css 内容拼入 twin.html <style> 末尾；.imm-overlay z-index 1000、.imm-dialog z-index 1010，高于 #toast(700) 与 #sheetToast(900)',
 *   topbar: '顶栏加 <span id="immPrestige"></span>（声望三段，immRenderPrestige 填内容）与铃铛按钮 <button id="immBell" onclick="immOpenQueue()">待办</button>',
 *   toast: 'toastMsg 入口首行加 immToastGuard(msg) 守卫；弹层关闭回调已调 immFlushToastBuffer()',
 *   appr: 'renderAppr 的 data-ok/data-no/data-rt 改为打开 immSignApprUI(appr)，onPick 里调 apprAct；列表与 apprAct 不动',
 *   storeDetail: '单店详情顶部插入 immStoreVisitUI(store, report)，按钮用 immWireStoreVisit 接线',
 *   morning: '日界/读档后调 immMorningBriefUI(immMorningBrief 数据)；行内跳转走现有页面',
 *   meeting: '周一 9:00 调 immWeeklyMeetingUI；纪要按钮 onPick 里调现有 addTask 与会议记录写入'
 * };
 */

/* ---------- 集成桥接（v1.6 集成组追加；逻辑层 ↔ 界面层接线，只做接线，不改数值） ----------
 * 逻辑层 immersion.js 只管入队/执行（immEnqueue/immChoose/immShowNext…），
 * 从不直接碰 DOM；本段把“取队首并弹出”“签字仪式入口”“行内跳转”“待办直达”
 * 四件事接起来。twin.html 与 mobile.html 都加载本文件，所以桥接只写一份。
 * 浏览器外（node:vm 单元测试）不启动轮询、不碰 window/document。 */
var _immPumpPrestigeDay = -1;
function immSuppressPump(ms) {
  try { ImmUI._suppressUntil = Date.now() + (ms || 5000); } catch (e) {}
}
/* 待办直达：把指定事项置为当前并弹出（铃铛清单「处理」按钮走这里） */
function immOpenItem(id) {
  try {
    if (typeof immQueueList !== 'function') return null;
    var list = immQueueList();
    var it = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) it = list[i];
    if (!it) return null;
    var st = (typeof immState === 'function') ? immState() : null;
    if (st && Array.isArray(st.queue)) {
      for (var j = 0; j < st.queue.length; j++) {
        if (st.queue[j].id === id) st.queue[j].status = 'showing';
        else if (st.queue[j].status === 'showing') st.queue[j].status = 'queued';
      }
      st.current = id;
    }
    return immRenderItem(it);
  } catch (e) { return null; }
}
/* 审批签字仪式入口（immersion.js immSignAppr 调这里；未注册时它直接执行，与旧按钮一致） */
function immRenderSign(data, action) {
  if (typeof immSignApprUI !== 'function') return false;
  immSignApprUI(data, {
    onPick: function (act, reason) {
      var r = null;
      try { if (typeof immSignAct === 'function') r = immSignAct(data.id, act, reason); } catch (e) {}
      if (r && r.ok && typeof refreshApprUI === 'function') { try { refreshApprUI(); } catch (e) {} }
      if (r && !r.ok && typeof toastMsg === 'function') toastMsg(r.reason || '签不上去');
      return r;
    }
  });
  return true;
}
/* 行内跳转：只打开现有页面，不新做页面。target: 'urgent:N' | 'finance' | 'appr' |
 * 'rival' | 'bank-loan' | 'appr-exec' | 'rivalry' */
function immJumpTo(target) {
  try {
    if (typeof target !== 'string' || !target) return false;
    immSuppressPump(5000);
    var cur = null;
    try { cur = (typeof immGetCurrent === 'function') ? immGetCurrent() : null; } catch (e) {}
    /* 从晨报里跳走 = 这份晨报已看完，结案，免得 5 秒后又弹回来 */
    if (cur && cur.kind === 'morning' && typeof immChoose === 'function') {
      try { immChoose(cur.id, 'ok'); } catch (e) {}
    }
    try { var host = document.getElementById('immHost'); if (host) host.innerHTML = ''; } catch (e) {}
    try { ImmUI._open = false; ImmUI._currentId = null; } catch (e) {}
    var open = function (k, title, tab, deptId) {
      try {
        if (typeof openSheet === 'function') openSheet(k, title);
        if (deptId && typeof deptById === 'function') { try { curDept = deptById(deptId); } catch (e) {} }
        if (tab && typeof renderSection === 'function') renderSection(k, tab);
      } catch (e) {}
    };
    if (target.indexOf('urgent:') === 0) {
      var idx = +target.slice(7) || 0;
      var list = (typeof immQueueList === 'function') ? immQueueList() : [];
      var rest = list.filter(function (q) { return q.kind !== 'morning'; });
      var it = rest[idx] || list[idx] || null;
      if (it) return !!immOpenItem(it.id);
      return true;
    }
    if (target === 'finance' || target === 'bank-loan') {
      try {
        var _fd = (typeof deptById === 'function') ? deptById('fin') : null;
        if (_fd) {
          curDept = _fd;
          if (typeof openSheet === 'function') openSheet('hq', '总部管理');
          curDept = _fd; // v2.15：twin 的 DEF['hq']='总部总览'，openSheet 经 secHQ 清零 curDept，须在此补置一次；sandbox DEF 为'部门总览'时此行无害
          var _fB = (typeof $ === 'function') ? $('#sheetBody') : null;
          if (_fB && typeof deptWorkbench === 'function') deptWorkbench(_fB, _fd, 0);
        }
      } catch (e) {}
      return true;
    }
    if (target === 'appr' || target === 'appr-exec') { open('hq', '总部管理', '审批中心'); return true; }
    if (target === 'rival' || target === 'rivalry') { open('analysis', '经营分析', '城市市场'); return true; }
    if (target === 'summit') {
      /* 战略峰会卡在 CEO 经营总览里（v2.63 待办带路） */
      try {
        var _cd = (typeof deptById === 'function') ? deptById('ceo') : null;
        if (_cd) {
          curDept = _cd;
          if (typeof openSheet === 'function') openSheet('hq', '总部管理');
          curDept = _cd;
          var _cB = (typeof $ === 'function') ? $('#sheetBody') : null;
          if (_cB && typeof deptWorkbench === 'function') deptWorkbench(_cB, _cd, 0);
        }
      } catch (e) {}
      return true;
    }
    return false;
  } catch (e) { return false; }
}
/* 轮询泵：没有弹层时取队首弹出；每天换天时刷新一次声望顶栏。
 * 晨报只由日界总入口 immDayBoundary 递一次（RUN-10：泵里重复的晨报触发已删，
 * 免得同一天递两份、EVLOG 记两笔）。只在浏览器里启动；
 * 渲染抛错时把该事项结案，避免同一事项反复弹。 */
function immPump() {
  try {
    if (typeof IMMERSION_READY === 'undefined' || !IMMERSION_READY) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ImmUI._suppressUntil && Date.now() < ImmUI._suppressUntil) return;
    if (typeof document !== 'undefined' && document.querySelector && document.querySelector('.imm-overlay')) return;
    var day = null;
    try { day = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.time.day : null; } catch (e) {}
    if (day == null) return;
    if (day !== _immPumpPrestigeDay) {
      _immPumpPrestigeDay = day;
      try { if (typeof immPrestige === 'function') immRenderPrestige(immPrestige()); } catch (e) {}
    }
    var cur = null;
    try { cur = (typeof immGetCurrent === 'function') ? immGetCurrent() : null; } catch (e) {}
    if (!cur) { try { cur = (typeof immShowNext === 'function') ? immShowNext() : null; } catch (e) {} }
    if (cur) {
      try { immRenderItem(cur); } catch (e) {
        try { if (typeof immCloseCurrent === 'function') immCloseCurrent('render-error'); } catch (e2) {}
      }
    }
  } catch (e) {}
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  try { if (typeof setInterval === 'function') setInterval(immPump, 1500); } catch (e) {}
  try {
    var _immApi = ImmUI.resolveApi();
    if (_immApi) window.IMMERSION = _immApi;
  } catch (e) {}
}

/* ---------- 门店深化（v2.42）：单店诊断 / 店长授权 / 神秘顾客 ----------
 * 只写店里的事：这家店赚亏多少、亏在哪、整改花多少钱、店长能自己
 * 定多大的事、暗访报告说了什么。按钮走 immStoreOpsClick 真执行。 */
function immStoreOpsUI(storeId) {
  if (typeof immStoreDiag !== 'function') return '';
  var d = null;
  try { d = immStoreDiag(storeId); } catch (e) {}
  if (!d) return '';
  var pl = d.pl;
  var btn = function (action, arg, label) {
    return '<button class="actBtn" style="margin:2px 6px 2px 0" onclick="immStoreOpsClick(\'' + action + '\',\'' + storeId + '\',\'' + (arg || '') + '\')">' + label + '</button>';
  };
  var causes = d.causes.length ? d.causes.map(function (c) {
    var doing = d.activeFixes.some(function (f) { return f.kind === c.kind; });
    return '<div class="imm-fact"><span class="imm-fk">' + immUIEsc(c.text) + '</span><span class="imm-fv">' +
      (doing ? '整改中' : btn('fix', c.kind, c.fix.name + ' · ¥' + c.fix.cost.toLocaleString())) + '</span></div>';
  }).join('') : '<div class="imm-fact"><span class="imm-fk">账面上没看出大毛病，照常经营就好</span><span class="imm-fv"></span></div>';
  var authBtns = [0, 1, 2].map(function (lv) {
    var names = ['收紧', '标准', '放手'];
    return btn('auth', String(lv), (d.auth.level === lv ? '● ' : '') + names[lv]);
  }).join('');
  var pending = (d.auth.pending || []).map(function (inc) {
    return '<div class="imm-fact"><span class="imm-fk">⚠️ ' + immUIEsc(inc.text) + '，多花了 ¥' + inc.amount.toLocaleString() + '</span><span class="imm-fv">' +
      btn('incident-warn', inc.id, '训诫并收授权') + btn('incident-fine', inc.id, '罚款追回') + btn('incident-forgive', inc.id, '不追究') + '</span></div>';
  }).join('');
  var mys = d.lastMystery
    ? '上次暗访 ' + d.lastMystery.total + ' 分（' + d.lastMystery.grade + '）：' + immUIEsc(d.lastMystery.findings[0] || '')
    : '还没派过神秘顾客去这家店';
  return '<div class="imm-visit-note" style="margin-top:10px"><b>这家店的账</b>：' + immUIEsc(d.verdict) +
    '。' + (pl.settled ? '昨日' : '眼下估算') + '营收 ' + immUIFmt(pl.rev) + '，扣完食材、房租和人工' +
    (pl.profit >= 0 ? '还剩 ' + immUIFmt(pl.profit) : '亏 ' + immUIFmt(-pl.profit)) + '。</div>' +
    '<div class="imm-facts">' + causes + pending + '</div>' +
    '<div class="imm-visit-note">店长授权眼下是「' + d.auth.name + '」：' + immUIEsc(d.auth.priceBand) + '，' + immUIEsc(d.auth.schedule) +
    '，每月活动钱 ¥' + d.auth.promoBudget.toLocaleString() + '。放得越开店里越有劲，越权的事也越容易出。</div>' +
    '<div class="imm-visit-btns">' + authBtns + btn('mystery', '', '派神秘顾客暗访 · ¥3,000') + '</div>' +
    '<div class="imm-visit-note">' + mys + '</div>';
}
function immStoreOpsClick(action, storeId, arg) {
  var r = null;
  try {
    if (action === 'fix' && typeof immStoreFixStart === 'function') r = immStoreFixStart(storeId, arg);
    else if (action === 'auth' && typeof immMgrAuthSet === 'function') r = immMgrAuthSet(storeId, +arg);
    else if (action === 'mystery' && typeof immMysterySend === 'function') r = immMysterySend(storeId);
    else if (action.indexOf('incident-') === 0 && typeof immAuthIncidentAct === 'function') r = immAuthIncidentAct(arg, action.slice(9));
  } catch (e) { r = { ok: false, reason: '没办成，再试一次' }; }
  var msg = r && r.ok
    ? (r.report ? '暗访报告回来了：' + r.report.grade + '（' + r.report.total + ' 分），' + (r.report.findings[0] || '')
      : r.text || (r.fix ? '整改开始了，' + r.fix.name + '，到期验收' : '办好了'))
    : ((r && r.reason) || '没办成');
  try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {}
  try { if (typeof renderSection === 'function') renderSection('stores', '门店总览'); } catch (e) {}
  return r;
}

/* ---------- v3.05 界面深优：全屏一套样子 ----------
 * 逐屏把样子收成一套：间距走 4/8/12/16/20，圆角走
 * 8/12/16，字号分标题、正文、注脚三档，颜色守深蓝底、
 * 暖金点题、墨绿只作安稳的底色。顶栏、左栏、地图、
 * 城市面板、底卡、总部与各中心、门店、行情、私人银行、
 * 创始人、设置、弹窗待办共用同一套卡片、按钮、徽标、
 * 账表与空态。纯样式：不改字、不改数、不绑新动作、
 * 不落存档键；键盘走到哪儿金圈跟到哪儿，系统开了
 * 「减少动态」就静止。放在 v2.89 块之前，旧切片不受扰。 */
var UI_DEEP_CSS = [
  ':root{--ui305-s1:4px;--ui305-s2:8px;--ui305-s3:12px;--ui305-s4:16px;--ui305-s5:20px;--ui305-r1:8px;--ui305-r2:12px;--ui305-r3:16px;--ui305-gold:#F09A1F;--ui305-gold2:#FFD98A;--ui305-jade:#2FBF8F;--ui305-jade-deep:#0E3B2E;--ui305-line:rgba(125,195,255,.30);--ui305-line-soft:rgba(125,195,255,.16);--ui305-card:linear-gradient(165deg,rgba(23,48,80,.62),rgba(11,22,40,.66));--ui305-shadow:0 10px 26px rgba(1,4,10,.42);--ui305-shadow-lift:0 16px 36px rgba(1,4,10,.52)}',
  'html{color-scheme:dark}',
  'body{font-variant-numeric:tabular-nums;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}',
  '::selection{background:rgba(240,154,31,.38);color:#FFF7E6}',
  'button,select,input,textarea{touch-action:manipulation}',
  'button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--ui305-gold2);outline-offset:2px;box-shadow:0 0 0 4px rgba(240,154,31,.22)}',
  'input::placeholder,textarea::placeholder{color:rgba(172,199,226,.62)}',
  'select{background-color:rgba(14,30,52,.92);color:#EAF2FB}',
  '#sheetBody,#cityPanel,#rail,#evPanel,.imm-dialog,.wbBody,.kbCol{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(245,200,107,.42) rgba(10,20,36,.35)}',
  '#sheetBody::-webkit-scrollbar,#cityPanel::-webkit-scrollbar,#rail::-webkit-scrollbar,#evPanel::-webkit-scrollbar,.imm-dialog::-webkit-scrollbar,.wbBody::-webkit-scrollbar{width:9px;height:9px}',
  '#sheetBody::-webkit-scrollbar-thumb,#cityPanel::-webkit-scrollbar-thumb,#rail::-webkit-scrollbar-thumb,#evPanel::-webkit-scrollbar-thumb,.imm-dialog::-webkit-scrollbar-thumb,.wbBody::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(245,200,107,.52),rgba(240,154,31,.34));border-radius:99px;border:2px solid rgba(8,17,32,.85)}',
  '#sheetBody::-webkit-scrollbar-thumb:hover,#cityPanel::-webkit-scrollbar-thumb:hover,#rail::-webkit-scrollbar-thumb:hover{background:rgba(255,217,138,.72)}',
  '#sheetBody::-webkit-scrollbar-track,#cityPanel::-webkit-scrollbar-track,#rail::-webkit-scrollbar-track{background:rgba(10,20,36,.35)}',
  /* 顶栏与左栏：金色只点题，数字一眼对齐 */
  '#top{gap:var(--ui305-s3);box-shadow:0 10px 28px rgba(1,4,10,.38)}',
  '.tstat{border-radius:var(--ui305-r2);padding:6px var(--ui305-s3);transition:border-color .16s ease,background-color .16s ease,transform .16s ease}',
  '.tstat .v{letter-spacing:.01em;font-variant-numeric:tabular-nums}',
  '.tstat .l{letter-spacing:.06em}',
  '.tbtn{border-radius:10px;transition:border-color .16s ease,color .16s ease,background-color .16s ease,transform .16s ease}',
  '.tbtn:hover{transform:translateY(-1px)}',
  '#rail{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow)}',
  '#rail button{border-radius:10px;padding:8px 2px 7px;transition:background-color .16s ease,color .16s ease,border-color .16s ease,transform .16s ease}',
  '#rail button.on{background:linear-gradient(160deg,rgba(240,154,31,.20),rgba(14,59,46,.34));box-shadow:inset 3px 0 0 var(--ui305-gold),0 6px 16px rgba(1,4,10,.30)}',
  '#ticker{letter-spacing:.01em}',
  '.spd button{border-radius:99px;transition:background-color .16s ease,color .16s ease,border-color .16s ease}',
  /* 地图与城市面板 */
  '#districts button{border-radius:99px;padding:7px 16px;transition:background-color .16s ease,color .16s ease,border-color .16s ease,transform .16s ease}',
  '#districts button:hover{transform:translateY(-1px);border-color:rgba(245,200,107,.55);color:#FFF3D6}',
  '#mapTools{border-radius:var(--ui305-r2);box-shadow:var(--ui305-shadow)}',
  '#mapTools button{border-radius:99px;padding:5px 11px;transition:background-color .16s ease,color .16s ease,border-color .16s ease}',
  '#tradeCard{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow-lift);padding:var(--ui305-s3) var(--ui305-s4)}',
  '#tradeCard .tn{text-wrap:balance}',
  '#tradeCard .tr b,.cpRow b{font-variant-numeric:tabular-nums;text-align:right}',
  '#cityPanel{border-radius:var(--ui305-r3);padding:var(--ui305-s4);box-shadow:var(--ui305-shadow)}',
  '.cityHead .cn{text-wrap:balance;letter-spacing:.02em}',
  '.cityHead img{border-radius:var(--ui305-r2)}',
  '.cpSec{margin-top:var(--ui305-s3);padding-top:var(--ui305-s3)}',
  '.cpRow{padding:3px 0;gap:var(--ui305-s3)}',
  '.cpRow>span{min-width:0}',
  '.cpTbl th,.cpTbl td{padding:5px 4px;font-variant-numeric:tabular-nums}',
  '.cpBar{height:8px;border-radius:99px;background:rgba(255,255,255,.08)}',
  '.cpBar i{border-radius:99px;background:linear-gradient(90deg,var(--ui305-jade),var(--ui305-gold))}',
  '.cpBar i.blue{background:linear-gradient(90deg,#2B7FD4,#5FC2F7)}',
  /* 底卡：营收、排行、待办、机会同一层级 */
  '.bcard{border-radius:var(--ui305-r3);padding:var(--ui305-s3) var(--ui305-s4);box-shadow:var(--ui305-shadow)}',
  '#cityPanel h3,.bcard h3{font-size:14px;letter-spacing:.04em;text-wrap:balance}',
  '.kpis3{gap:var(--ui305-s2)}',
  '.kpi3{border-radius:var(--ui305-r2);background:var(--ui305-card);border-color:var(--ui305-line-soft);padding:var(--ui305-s2) 10px 6px;min-width:0}',
  '.kpi3 .v{font-variant-numeric:tabular-nums;letter-spacing:.01em}',
  '.rankRow,.todoRow{gap:var(--ui305-s2);border-radius:var(--ui305-r1);transition:background-color .16s ease}',
  '.rankRow .rn,.todoRow .tg{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.rankRow .rv2{font-variant-numeric:tabular-nums;text-align:right}',
  '.badge{border-radius:99px;font-variant-numeric:tabular-nums;box-shadow:0 4px 12px rgba(229,72,77,.35)}',
  '#oppCard{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow)}',
  '#oppCard .ot{text-wrap:balance}',
  /* 大页共用：总部、各中心、门店、行情、私人银行、创始人、设置 */
  '#sheet{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow-lift)}',
  '#sheet .sh{padding:var(--ui305-s4) var(--ui305-s5) var(--ui305-s3)}',
  '#sheet .sh .st{font-size:18px;letter-spacing:.03em;text-wrap:balance}',
  '#sheet .sh .ss{color:#B9CFE8;line-height:1.55;text-wrap:pretty}',
  '.crumb{letter-spacing:.04em}',
  '#sheetBody{padding:var(--ui305-s4) var(--ui305-s5) var(--ui305-s5);line-height:1.55}',
  '#sheetTabs{gap:var(--ui305-s1);padding:0 var(--ui305-s5)}',
  '#sheetTabs button{border-radius:10px 10px 0 0;padding:8px 16px;transition:background-color .16s ease,color .16s ease,border-color .16s ease}',
  '#sheetTabs button:hover{color:#FFF3D6;border-color:rgba(245,200,107,.5)}',
  '#sheetTabs button.on{background:linear-gradient(180deg,rgba(240,154,31,.24),rgba(14,59,46,.30));color:#FFF3D6;box-shadow:inset 0 2px 0 var(--ui305-gold)}',
  '.grid2{gap:var(--ui305-s3)}',
  '.miniCard{border-radius:var(--ui305-r2);background:var(--ui305-card);border-color:var(--ui305-line-soft);padding:var(--ui305-s4);box-shadow:0 6px 18px rgba(1,4,10,.28);transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease}',
  '.miniCard:hover{border-color:rgba(245,200,107,.38);box-shadow:var(--ui305-shadow);transform:translateY(-1px)}',
  '.miniCard h4{font-size:14px;letter-spacing:.03em;text-wrap:balance;margin-bottom:var(--ui305-s2)}',
  '.kpiRow{gap:var(--ui305-s3)}',
  '.kpiS{border-radius:var(--ui305-r2);background:var(--ui305-card);border-color:var(--ui305-line-soft);padding:var(--ui305-s3) var(--ui305-s4);min-width:0}',
  '.kpiS .l{letter-spacing:.05em}',
  '.kpiS .v{font-variant-numeric:tabular-nums;letter-spacing:.01em}',
  '.kvR{gap:var(--ui305-s4);padding:7px 0}',
  '.kvR>span{min-width:0}',
  '.kvR b{font-variant-numeric:tabular-nums;text-align:right}',
  '.cpNote{line-height:1.7;text-wrap:pretty}',
  '.dept,.camp,.revCard{border-radius:var(--ui305-r2);transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease}',
  '.dept:hover,.camp:hover,.revCard:hover{border-color:rgba(245,200,107,.42);box-shadow:var(--ui305-shadow);transform:translateY(-1px)}',
  '.kbCol{border-radius:var(--ui305-r2)}',
  '.kbCard{border-radius:10px;transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease}',
  '.kbCard:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(1,4,10,.34)}',
  '.orgNode{border-radius:10px}',
  '.wbNav{gap:var(--ui305-s1)}',
  '.wbNav button{border-radius:10px;padding:9px var(--ui305-s3);transition:background-color .16s ease,color .16s ease,border-color .16s ease}',
  '.wbNav button:hover{background:rgba(83,183,245,.10);color:#fff}',
  '.wbNav button.on{background:linear-gradient(90deg,rgba(240,154,31,.22),rgba(14,59,46,.32));box-shadow:inset 3px 0 0 var(--ui305-gold)}',
  '.pipeNode,.apprLv{border-radius:10px}',
  '.gTask{border-radius:6px}',
  '.heatC{border-radius:4px}',
  /* 按钮、徽标、提醒 */
  '.actBtn{border-radius:10px;padding:7px 14px;letter-spacing:.02em;transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease,transform .16s ease}',
  '.actBtn:hover:not(:disabled){box-shadow:0 6px 16px rgba(240,154,31,.22);transform:translateY(-1px)}',
  '.actBtn:active:not(:disabled){transform:translateY(0) scale(.98)}',
  '.actBtn:disabled{opacity:.48;cursor:not-allowed;box-shadow:none}',
  '.pill{border-radius:99px;padding:2px 10px;letter-spacing:.03em;white-space:nowrap}',
  '.alertStrip{gap:var(--ui305-s2)}',
  '.alertChip{border-radius:99px;padding:5px 12px;transition:border-color .16s ease,background-color .16s ease,transform .16s ease}',
  '.alertChip:hover{transform:translateY(-1px)}',
  /* 账表：数字右对齐、表头稳住、行间有呼吸 */
  'table.pl,table.tbl{border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums}',
  'table.pl th,table.tbl th{padding:8px 10px;letter-spacing:.04em;white-space:nowrap}',
  'table.pl td,table.tbl td{padding:8px 10px;line-height:1.45}',
  'table.pl td.r,table.pl th.r,table.tbl td.r,table.tbl th.r{text-align:right;font-variant-numeric:tabular-nums}',
  'table.pl tr.tot td{border-top:1px solid rgba(245,200,107,.45);color:#FFF3D6}',
  '.tabulator{border-radius:var(--ui305-r2);overflow:hidden;font-variant-numeric:tabular-nums}',
  '.tabulator .tabulator-cell{padding:7px 10px}',
  /* 填数与挑选：边框、焦点、禁用一律说清 */
  '.toolbar,.toolRow{gap:var(--ui305-s2)}',
  '.toolbar select,.toolbar input,.toolRow input,.toolRow select,.formGrid select,.formGrid input{border-radius:10px;padding:8px 11px;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}',
  '.toolbar select:hover,.toolbar input:hover,.toolRow input:hover,.toolRow select:hover,.formGrid select:hover,.formGrid input:hover{border-color:rgba(245,200,107,.5)}',
  '.toolbar select:focus,.toolbar input:focus,.toolRow input:focus,.toolRow select:focus,.formGrid select:focus,.formGrid input:focus{border-color:var(--ui305-gold2);box-shadow:0 0 0 3px rgba(240,154,31,.20)}',
  '.formGrid{gap:var(--ui305-s3)}',
  '.formGrid label{letter-spacing:.03em}',
  'input:disabled,select:disabled,textarea:disabled{opacity:.52;cursor:not-allowed}',
  '.setRow{gap:var(--ui305-s3);padding:12px 0}',
  '.setRow .sd{line-height:1.6;color:#B9CFE8}',
  '.tgl{transition:background-color .18s ease,box-shadow .18s ease}',
  '.tgl.on{background:linear-gradient(90deg,var(--ui305-jade-deep),var(--ui305-jade));box-shadow:0 0 0 1px rgba(47,191,143,.45),0 6px 16px rgba(47,191,143,.22)}',
  '.bar2,.progWrap{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}',
  '.bar2 i,.progWrap i{border-radius:99px;background:linear-gradient(90deg,var(--ui305-jade),var(--ui305-gold))}',
  '.bar2.blue i{background:linear-gradient(90deg,#2B7FD4,#5FC2F7)}',
  /* 弹窗、待办、来信、轻提示 */
  '.imm-dialog{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow-lift);padding:var(--ui305-s5)}',
  '.imm-title{text-wrap:balance;letter-spacing:.02em}',
  '.imm-body-p{line-height:1.75;text-wrap:pretty}',
  '.imm-facts{gap:var(--ui305-s2)}',
  '.imm-fact{border-radius:10px;padding:var(--ui305-s2) var(--ui305-s3)}',
  '.imm-fv{font-variant-numeric:tabular-nums;text-align:right}',
  '.imm-opt{border-radius:var(--ui305-r2);padding:11px var(--ui305-s4);transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease,transform .16s ease}',
  '.imm-opt:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 20px rgba(1,4,10,.34)}',
  '.imm-opt:disabled{opacity:.5;cursor:not-allowed}',
  '.imm-qrow,.imm-pay-row,.imm-mrow{gap:var(--ui305-s3);border-radius:10px;padding:9px var(--ui305-s2);transition:background-color .16s ease}',
  '.imm-qrow:hover,.imm-pay-row:hover,.imm-mrow:hover{background:rgba(83,183,245,.07)}',
  '.imm-pay-amt,.imm-mnum{font-variant-numeric:tabular-nums;text-align:right}',
  '.imm-empty{border:1px dashed rgba(125,195,255,.34);border-radius:var(--ui305-r2);padding:var(--ui305-s5) var(--ui305-s4);text-align:center;color:#B9CFE8;line-height:1.7;background:rgba(14,30,52,.34)}',
  '.imm-letter{border-radius:var(--ui305-r2)}',
  '#toast{border-radius:99px;box-shadow:var(--ui305-shadow-lift);transition:opacity .32s ease,transform .32s ease}',
  '#evPanel{border-radius:var(--ui305-r3);box-shadow:var(--ui305-shadow-lift)}',
  '#evPanel .ev{border-radius:10px;padding:9px var(--ui305-s2);transition:background-color .16s ease}',
  '#evPanel .ev:hover{background:rgba(83,183,245,.07)}',
  '@media (prefers-reduced-motion:reduce){.tbtn:hover,#districts button:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.actBtn:hover:not(:disabled),.alertChip:hover,.imm-opt:hover:not(:disabled){transform:none}.tstat,.tbtn,#rail button,#districts button,#mapTools button,.bcard,.miniCard,.dept,.camp,.revCard,.kbCard,.actBtn,.alertChip,.imm-opt,#toast{transition:none}}'
].join('\n');
var _uiDeepInstalled = false;
function uiInstallDeep() {
  if (_uiDeepInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeepStyle')) {
      _uiDeepInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeepStyle';
    style.textContent = UI_DEEP_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiDeepInstalled = true;
  return true;
}
try { uiInstallDeep(); } catch (e) {}

/* ---------- v3.09 界面深优：层级再分明一档 ----------
 * 在 v3.05 一套样子之上再收一档：阴影分三层（浮起、
 * 悬停、压住），细线分实虚，字号补一档大数字与注脚，
 * 涨跌、提醒、安稳各有固定颜色，动效只走位移与透明、
 * 时长统一。顶栏、左栏、地图、城市面板、总部各中心、
 * 部门工作台、门店与装修、行情、私人银行、创始人、
 * 房产、设置、弹窗待办来信逐屏对齐：标题压得住、正文
 * 读得顺、数字排成列、长名字截得干净、空着的地方也
 * 体面，键盘走到哪儿金圈跟到哪儿。纯样式：不改字、
 * 不改数、不绑新动作、不落存档键；系统开了「减少
 * 动态」就静止。放在 v3.05 块之后、v2.89 块之前。 */
var UI_LAYER309_CSS = [
  ':root{--ui309-e1:0 4px 14px rgba(1,4,10,.30);--ui309-e2:0 10px 26px rgba(1,4,10,.42);--ui309-e3:0 20px 44px rgba(1,4,10,.56);--ui309-hair:rgba(125,195,255,.14);--ui309-hair-strong:rgba(245,200,107,.42);--ui309-ink:#EAF2FB;--ui309-mut:#A9C2DC;--ui309-faint:#7E97B4;--ui309-up:#3ED598;--ui309-down:#FF7A7A;--ui309-warn:#FFC24D;--ui309-ring:0 0 0 3px rgba(240,154,31,.26);--ui309-dur:.16s;--ui309-ease:cubic-bezier(.2,.7,.3,1)}',
  'body{-webkit-tap-highlight-color:rgba(240,154,31,.18)}',
  '#sheetBody h3,#sheetBody h4,.miniCard h4,.bcard h3,#cityPanel h3{scroll-margin-top:14px}',
  '.toolbar:focus-within,.toolRow:focus-within,.formGrid:focus-within{border-color:var(--ui309-hair-strong)}',
  'button[aria-disabled="true"],.actBtn[aria-disabled="true"]{opacity:.48;cursor:not-allowed}',
  'img{max-width:100%}',
  /* 顶栏：大数字压阵，小注脚退后，速度档选中说清 */
  '#top{border-bottom:1px solid var(--ui309-hair)}',
  '.tstat{box-shadow:var(--ui309-e1);border:1px solid var(--ui309-hair)}',
  '.tstat:hover{border-color:var(--ui309-hair-strong);transform:translateY(-1px)}',
  '.tstat .v{font-size:16px;line-height:1.15;color:#FFF7E6}',
  '.tstat .l{font-size:10.5px;color:var(--ui309-faint);text-transform:none}',
  '.tbtn:active{transform:translateY(0) scale(.97)}',
  '.spd button.on{background:linear-gradient(160deg,rgba(240,154,31,.30),rgba(14,59,46,.40));color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui309-hair-strong)}',
  '#ticker{-webkit-mask-image:linear-gradient(90deg,transparent,#000 28px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,transparent,#000 28px,#000 calc(100% - 28px),transparent)}',
  '.badge{min-width:18px;text-align:center;line-height:1.5}',
  /* 左栏：选中一道金边，悬停亮一档，名字不挤 */
  '#rail button{line-height:1.35}',
  '#rail button:hover{background:rgba(83,183,245,.10);color:#fff}',
  '#rail button:active{transform:scale(.97)}',
  '#rail button.on{color:#FFF3D6}',
  /* 地图与城市面板：选中商圈、工具开关、行间细线 */
  '#districts button.on{background:linear-gradient(160deg,rgba(240,154,31,.30),rgba(14,59,46,.40));color:#FFF3D6;border-color:var(--ui309-hair-strong);box-shadow:var(--ui309-e1)}',
  '#mapTools button.on{background:rgba(240,154,31,.24);color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui309-hair-strong)}',
  '#mapTools button:hover{color:#FFF3D6}',
  '#tradeCard .tn{font-size:15px;line-height:1.35}',
  '#tradeCard .tr{padding:3px 0;border-bottom:1px dashed var(--ui309-hair)}',
  '#tradeCard .tr:last-child{border-bottom:none}',
  '.cpT{letter-spacing:.04em}',
  '.cpRow{border-bottom:1px dashed var(--ui309-hair)}',
  '.cpRow:last-child{border-bottom:none}',
  '.cpRow>span{color:var(--ui309-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cpTbl tbody tr:nth-child(even) td{background:rgba(83,183,245,.05)}',
  '.cpTbl tbody tr:hover td{background:rgba(240,154,31,.08)}',
  '.cpCap{color:var(--ui309-faint);line-height:1.6}',
  '#cpCurveCv{border-radius:var(--ui305-r2);box-shadow:var(--ui309-e1)}',
  /* 底卡：题下细线、排行悬停、待办名字截断 */
  '.bcard h3,#cityPanel h3{padding-bottom:6px;border-bottom:1px solid var(--ui309-hair);margin-bottom:8px}',
  '.rankRow,.todoRow{padding:5px 6px}',
  '.rankRow:hover,.todoRow:hover{background:rgba(83,183,245,.08)}',
  '.kpi3 .l{color:var(--ui309-faint);letter-spacing:.05em}',
  '.kpi3 .v{font-size:17px;line-height:1.2}',
  '#oppCard .ot{line-height:1.45}',
  /* 大页与总部各中心：标题层级、卡片题、部门卡 */
  '#sheet .sh{border-bottom:1px solid var(--ui309-hair)}',
  '#sheetBody h3{font-size:15px;letter-spacing:.03em;text-wrap:balance;margin:14px 0 8px}',
  '#sheetBody h3:first-child{margin-top:0}',
  '.miniCard{line-height:1.6}',
  '.miniCard h4{padding-bottom:6px;border-bottom:1px dashed var(--ui309-hair)}',
  '.kpiS{box-shadow:var(--ui309-e1)}',
  '.kpiS .l{color:var(--ui309-faint)}',
  '.kpiS .v{font-size:20px;line-height:1.2;color:#FFF7E6}',
  '.kpiS .d{color:var(--ui309-mut);line-height:1.55}',
  '.kvR{border-bottom:1px dashed var(--ui309-hair)}',
  '.kvR:last-child{border-bottom:none}',
  '.kvR>span{color:var(--ui309-mut)}',
  '.dept,.camp,.revCard{box-shadow:var(--ui309-e1);line-height:1.55}',
  '.dept:active,.camp:active,.revCard:active{transform:translateY(0) scale(.995)}',
  '.orgNode{transition:border-color var(--ui309-dur) var(--ui309-ease),background-color var(--ui309-dur) var(--ui309-ease)}',
  '.orgNode:hover{border-color:var(--ui309-hair-strong);background:rgba(83,183,245,.08)}',
  '.staffBar{border-radius:99px;overflow:hidden;background:rgba(255,255,255,.08)}',
  /* 部门工作台：导航、看板列、卡片、流程节点 */
  '.wbWrap{gap:var(--ui305-s3)}',
  '.wbBody{line-height:1.6;overscroll-behavior:contain}',
  '.wbNav button:active{transform:scale(.985)}',
  '.kbCol{background:rgba(11,22,40,.42);border:1px solid var(--ui309-hair);padding:var(--ui305-s2)}',
  '.kbCard{box-shadow:var(--ui309-e1);line-height:1.55}',
  '.kbCard .sn,.kbCard .rc{color:var(--ui309-mut)}',
  '.pipeNode,.apprLv{border:1px solid var(--ui309-hair);line-height:1.5}',
  '.pipeNode.on,.apprLv.on{border-color:var(--ui309-hair-strong);background:rgba(240,154,31,.14);color:#FFF3D6}',
  '.heatC{transition:opacity var(--ui309-dur) var(--ui309-ease)}',
  /* 门店与装修：工具钮、页签、色板、底条数字 */
  '.d3-btn,.hd3-btn{border-radius:10px;transition:background-color var(--ui309-dur) var(--ui309-ease),border-color var(--ui309-dur) var(--ui309-ease),color var(--ui309-dur) var(--ui309-ease),transform var(--ui309-dur) var(--ui309-ease)}',
  '.d3-btn:hover,.hd3-btn:hover{color:#FFF3D6;border-color:var(--ui309-hair-strong)}',
  '.d3-btn:active,.hd3-btn:active{transform:scale(.97)}',
  '.d3-btn.on,.hd3-btn.on{background:linear-gradient(160deg,rgba(240,154,31,.30),rgba(14,59,46,.40));color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui309-hair-strong)}',
  '.d3-tab,.hd3-tab{border-radius:99px;transition:background-color var(--ui309-dur) var(--ui309-ease),color var(--ui309-dur) var(--ui309-ease)}',
  '.d3-tab.on,.hd3-tab.on{background:rgba(240,154,31,.26);color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui309-hair-strong)}',
  '.d3-card,.d3-tpl{border-radius:var(--ui305-r2);box-shadow:var(--ui309-e1);transition:border-color var(--ui309-dur) var(--ui309-ease),transform var(--ui309-dur) var(--ui309-ease)}',
  '.d3-card:hover,.d3-tpl:hover{border-color:var(--ui309-hair-strong);transform:translateY(-1px)}',
  '.d3-swatch,.hd3-swatch{border-radius:8px;transition:box-shadow var(--ui309-dur) var(--ui309-ease),transform var(--ui309-dur) var(--ui309-ease)}',
  '.d3-swatch:hover,.hd3-swatch:hover{transform:translateY(-1px);box-shadow:0 0 0 2px var(--ui309-hair-strong)}',
  '.d3-stats,.hd3-stats{font-variant-numeric:tabular-nums}',
  '.d3-bottom,.hd3-bottom{box-shadow:0 -10px 26px rgba(1,4,10,.40)}',
  '.d3-hint,.hd3-hint{color:var(--ui309-mut);line-height:1.6}',
  '.d3-toast,.hd3-toast{border-radius:99px;box-shadow:var(--ui309-e3)}',
  '.d3-title,.hd3-title{text-wrap:balance;letter-spacing:.02em}',
  '.d3-selbar,.hd3-selbar{border-radius:var(--ui305-r2);box-shadow:var(--ui309-e2)}',
  /* 行情、私人银行、创始人、房产：账表稳住、涨跌分明 */
  '.cap-table-wrap{overflow-x:auto;overscroll-behavior:contain;border-radius:var(--ui305-r2);border:1px solid var(--ui309-hair)}',
  '.cap-table-wrap table{min-width:100%}',
  'table.pl thead th,table.tbl thead th{position:sticky;top:0;background:rgba(14,30,52,.96);z-index:1}',
  'table.pl tbody tr,table.tbl tbody tr{transition:background-color var(--ui309-dur) var(--ui309-ease)}',
  'table.pl tbody tr:nth-child(even) td,table.tbl tbody tr:nth-child(even) td{background:rgba(83,183,245,.04)}',
  'table.pl tbody tr:hover td,table.tbl tbody tr:hover td{background:rgba(240,154,31,.08)}',
  '.pill.warn{color:#FFE1A8;border-color:rgba(255,194,77,.55);background:rgba(255,194,77,.14)}',
  '.pill.mid{color:#CFE6F7;border-color:var(--ui309-hair)}',
  '.pill.gold{color:#FFF3D6;border-color:var(--ui309-hair-strong);background:rgba(240,154,31,.18)}',
  '.pill.blue{color:#CDEBFF;border-color:rgba(95,194,247,.5);background:rgba(43,127,212,.20)}',
  '.alertChip.warn{border-color:rgba(255,194,77,.55);color:#FFE1A8}',
  '.glass{box-shadow:var(--ui309-e1)}',
  /* 设置与填数：行间细线、开关焦点、标签退后 */
  '.setRow{border-bottom:1px dashed var(--ui309-hair)}',
  '.setRow:last-child{border-bottom:none}',
  '.tgl:focus-visible{outline:2px solid var(--ui305-gold2);outline-offset:2px;box-shadow:var(--ui309-ring)}',
  '.formGrid label{color:var(--ui309-mut)}',
  '.toolbar input::placeholder,.toolRow input::placeholder,.formGrid input::placeholder{color:var(--ui309-faint)}',
  /* 弹窗、待办、来信、轻提示：遮罩沉一档，信纸有影 */
  '.imm-overlay{backdrop-filter:blur(3px)}',
  '.imm-dialog{border:1px solid var(--ui309-hair-strong)}',
  '.imm-opt:focus-visible{outline:2px solid var(--ui305-gold2);outline-offset:2px;box-shadow:var(--ui309-ring)}',
  '.imm-opt:active:not(:disabled){transform:translateY(0) scale(.99)}',
  '.imm-kind{letter-spacing:.04em}',
  '.imm-sp-role{color:var(--ui309-faint)}',
  '.imm-fact{border-bottom:1px dashed var(--ui309-hair);padding-bottom:4px}',
  '.imm-letter{box-shadow:var(--ui309-e2);line-height:1.8}',
  '.imm-empty{border-color:var(--ui309-hair-strong)}',
  '.imm-expired{border-radius:var(--ui305-r1);line-height:1.6}',
  '#toast{border:1px solid var(--ui309-hair-strong);letter-spacing:.01em}',
  '#evPanel .ev{border-bottom:1px dashed var(--ui309-hair)}',
  '#evPanel .ev:last-child{border-bottom:none}',
  '@media (prefers-reduced-motion:reduce){.tstat:hover,.d3-card:hover,.d3-tpl:hover,.d3-swatch:hover,.hd3-swatch:hover{transform:none}.tstat,.d3-btn,.hd3-btn,.d3-tab,.hd3-tab,.d3-card,.d3-tpl,.d3-swatch,.hd3-swatch,.orgNode,.heatC,table.pl tbody tr,table.tbl tbody tr{transition:none}.imm-overlay{backdrop-filter:none}}'
].join('\n');
var _uiLayer309Installed = false;
function uiInstallLayer309() {
  if (_uiLayer309Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeep2Style')) {
      _uiLayer309Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeep2Style';
    style.textContent = UI_LAYER309_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiLayer309Installed = true;
  return true;
}
try { uiInstallLayer309(); } catch (e) {}

/* ---------- v3.13 界面深优：柔光一档，字与数各就其位 ----------
 * 在 v3.05 一套样子、v3.09 层级之上再提质感：深蓝底不变，
 * 卡面顶边多一道暖白柔光（像店里吊灯落在桌面上），墨绿
 * 只在安稳处垫底，黄铜金只点题与指路。字分四档（大题、
 * 卡题、正文、注脚），注脚提亮一档读得清；长名字两行
 * 截断、长账目不断行乱跑，数字一律等宽对齐。悬停只在
 * 真有鼠标时亮，按压沉半步，禁用明说不可点，键盘焦点
 * 双圈金边，选中态不只靠颜色（另加内描边与字重）。
 * 动效只走位移与透明；系统开了「减少动态」就静止。
 * 顶栏、左栏、地图与城市面板、底卡、总部各中心、部门
 * 工作台、门店与装修、行情、私人银行、创始人、房产、
 * 设置、弹窗待办来信逐屏对齐。纯样式：不改字、不改数、
 * 不绑新动作、不落存档键。放在 v3.09 块之后、v2.89
 * 块之前，注入顺序在后，同等分量时这一档说了算。 */
var UI_LAYER313_CSS = [
  ':root{--ui313-ink:#F2F7FF;--ui313-mut:#B7CBE2;--ui313-faint:#97AEC9;--ui313-gold:#F0A832;--ui313-gold2:#FFDF9E;--ui313-jade:#35C79A;--ui313-jade-deep:#0E3B2E;--ui313-sheen:inset 0 1px 0 rgba(255,247,230,.16);--ui313-sheen-soft:inset 0 1px 0 rgba(255,247,230,.09);--ui313-ring:0 0 0 2px rgba(6,18,38,.9),0 0 0 4px var(--ui313-gold2);--ui313-t-big:20px;--ui313-t-title:15px;--ui313-t-body:13px;--ui313-t-note:11.5px;--ui313-lh:1.6;--ui313-dur:.18s;--ui313-ease:cubic-bezier(.22,.61,.21,1)}',
  'body{color:var(--ui313-ink);line-height:var(--ui313-lh)}',
  'input,select,textarea{caret-color:var(--ui313-gold2);accent-color:var(--ui313-gold)}',
  'input[type="checkbox"],input[type="radio"]{accent-color:var(--ui313-gold)}',
  'button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid transparent;outline-offset:2px;box-shadow:var(--ui313-ring)}',
  'button[aria-current="true"],button[aria-selected="true"],button[aria-pressed="true"]{color:#FFF3D6;font-weight:900;box-shadow:inset 0 0 0 1px rgba(245,200,107,.55)}',
  '#rail button:disabled,.wbNav button:disabled,#sheetTabs button:disabled,#districts button:disabled,#mapTools button:disabled,.spd button:disabled,.d3-btn:disabled,.hd3-btn:disabled,.d3-tab:disabled,.hd3-tab:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.kbCol,.cap-table-wrap,.d3-panel,.hd3-panel{scrollbar-width:thin;scrollbar-color:rgba(245,200,107,.42) rgba(10,20,36,.35)}',
  '.kbCol::-webkit-scrollbar,.cap-table-wrap::-webkit-scrollbar{width:9px;height:9px}',
  '.kbCol::-webkit-scrollbar-thumb,.cap-table-wrap::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(245,200,107,.52),rgba(240,154,31,.34));border-radius:99px;border:2px solid rgba(8,17,32,.85)}',
  /* 顶栏与左栏：柔光顶边，大数暖白，注脚提亮 */
  '#top{box-shadow:var(--ui313-sheen-soft),0 12px 30px rgba(1,4,10,.42)}',
  '.tstat{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1);min-width:0}',
  '.tstat .v{color:#FFF9EC;white-space:nowrap;font-size:clamp(14px,1.35vw,16px)}',
  '.tstat .l{color:var(--ui313-faint);font-size:var(--ui313-t-note)}',
  '.tbtn{min-height:34px}',
  '.spd button{min-height:30px;font-variant-numeric:tabular-nums}',
  '#rail{box-shadow:var(--ui313-sheen-soft),var(--ui309-e2)}',
  '#rail button{min-height:44px;overflow-wrap:break-word}',
  '#rail button.on{box-shadow:inset 3px 0 0 var(--ui313-gold),var(--ui313-sheen-soft),0 8px 18px rgba(1,4,10,.34)}',
  '#ticker{font-size:var(--ui313-t-body);color:var(--ui313-mut)}',
  /* 地图与城市面板：商圈牌、工具钮够得着，行名截干净 */
  '#districts button{min-height:36px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#mapTools{box-shadow:var(--ui313-sheen-soft),var(--ui309-e2)}',
  '#mapTools button{min-height:32px}',
  '#tradeCard{box-shadow:var(--ui313-sheen),var(--ui309-e3)}',
  '#tradeCard .tn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '#tradeCard .tr>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui313-mut)}',
  '#tradeCard .tr b{font-variant-numeric:tabular-nums;white-space:nowrap}',
  '#cityPanel{box-shadow:var(--ui313-sheen-soft),var(--ui309-e2)}',
  '.cityHead .cn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '.cpRow b{white-space:nowrap}',
  '.cpNote{color:var(--ui313-mut);font-size:var(--ui313-t-note)}',
  '.cpCap{font-size:var(--ui313-t-note)}',
  /* 底卡：题、排行、待办、机会同一道柔光 */
  '.bcard{box-shadow:var(--ui313-sheen-soft),var(--ui309-e2);min-width:0}',
  '.bcard h3,#cityPanel h3{font-size:var(--ui313-t-title);color:#FFF6E0}',
  '.kpi3{box-shadow:var(--ui313-sheen-soft)}',
  '.kpi3 .v{white-space:nowrap;font-size:clamp(15px,1.5vw,17px)}',
  '.rankRow .rn,.todoRow .tg{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;overflow-wrap:break-word}',
  '.todoRow{min-height:34px}',
  '#oppCard{box-shadow:var(--ui313-sheen),var(--ui309-e2)}',
  '#oppCard .ot{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  /* 大页与总部各中心：标题压阵，卡题两行封顶 */
  '#sheet{box-shadow:var(--ui313-sheen-soft),var(--ui309-e3)}',
  '#sheet .sh .st{font-size:19px;color:#FFF9EC}',
  '#sheet .sh .ss{color:var(--ui313-mut);font-size:var(--ui313-t-body);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.crumb{color:var(--ui313-faint);font-size:var(--ui313-t-note)}',
  '#sheetTabs button{min-height:38px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#sheetBody{font-size:var(--ui313-t-body)}',
  '#sheetBody h3{font-size:var(--ui313-t-title);color:#FFF6E0}',
  '.miniCard{box-shadow:var(--ui313-sheen-soft),0 8px 20px rgba(1,4,10,.32);min-width:0;overflow-wrap:break-word}',
  '.miniCard h4{font-size:var(--ui313-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.kpiS{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1)}',
  '.kpiS .v{font-size:clamp(17px,1.8vw,var(--ui313-t-big));white-space:nowrap}',
  '.kpiS .l,.kpiS .d{color:var(--ui313-faint)}',
  '.kvR>span{overflow-wrap:break-word}',
  '.kvR b{white-space:nowrap;flex:none}',
  '.dept,.camp,.revCard{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1);min-width:0;overflow-wrap:break-word}',
  '.orgNode{min-width:0;overflow-wrap:break-word}',
  '.orgNode.gold{box-shadow:var(--ui313-sheen),var(--ui309-e1)}',
  /* 部门工作台：导航够高，看板卡长题截断 */
  '.wbNav button{min-height:40px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}',
  '.wbNav button.on{font-weight:900;color:#FFF3D6}',
  '.kbCol{box-shadow:var(--ui313-sheen-soft)}',
  '.kbCard{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1);overflow-wrap:break-word}',
  '.kbCard .sn,.kbCard .rc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.pipeNode,.apprLv{overflow-wrap:break-word}',
  '.staffBar{box-shadow:inset 0 1px 3px rgba(1,4,10,.45)}',
  /* 按钮、徽标、提醒：按压沉半步，禁用不装能点 */
  '.actBtn{min-height:36px;box-shadow:var(--ui313-sheen-soft)}',
  '.actBtn:active:not(:disabled){transform:translateY(1px) scale(.98)}',
  '.pill{font-size:var(--ui313-t-note);font-variant-numeric:tabular-nums;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}',
  '.alertChip{min-height:32px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* 门店与装修：工具与页签够得着，底条数字等宽 */
  '.d3-btn,.hd3-btn{min-height:36px;box-shadow:var(--ui313-sheen-soft)}',
  '.d3-tab,.hd3-tab{min-height:32px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.d3-card,.d3-tpl{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1);overflow-wrap:break-word}',
  '.d3-swatch,.hd3-swatch{min-width:28px;min-height:28px}',
  '.d3-stats,.hd3-stats{font-size:var(--ui313-t-body)}',
  '.d3-bottom,.hd3-bottom{box-shadow:var(--ui313-sheen-soft),0 -12px 28px rgba(1,4,10,.44)}',
  '.d3-hint,.hd3-hint{font-size:var(--ui313-t-note)}',
  '.d3-title,.hd3-title{font-size:var(--ui313-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.d3-selbar,.hd3-selbar{box-shadow:var(--ui313-sheen),var(--ui309-e2)}',
  /* 行情、私人银行、创始人、房产：账表数字成列，长名不断 */
  '.cap-table-wrap{box-shadow:var(--ui313-sheen-soft)}',
  'table.pl,table.tbl{font-size:var(--ui313-t-body)}',
  'table.pl td,table.tbl td{overflow-wrap:break-word}',
  'table.pl td.r,table.tbl td.r{white-space:nowrap}',
  'table.pl caption,table.tbl caption{text-align:left;font-size:var(--ui313-t-title);color:#FFF6E0;padding:8px 10px;text-wrap:balance}',
  'table.pl tfoot td,table.tbl tfoot td{border-top:1px solid rgba(245,200,107,.45);color:#FFF3D6;font-variant-numeric:tabular-nums}',
  '.glass{box-shadow:var(--ui313-sheen-soft),var(--ui309-e1)}',
  '.bar2,.progWrap{box-shadow:inset 0 1px 3px rgba(1,4,10,.45)}',
  /* 设置与填数：标签退后但读得清，开关够大 */
  '.setRow{min-height:48px}',
  '.setRow .sd{color:var(--ui313-mut);font-size:var(--ui313-t-note);overflow-wrap:break-word}',
  '.tgl{min-width:44px;min-height:26px}',
  '.toolbar input,.toolRow input,.formGrid input{min-height:38px}',
  '.toolbar select,.toolRow select,.formGrid select{min-height:38px}',
  '.formGrid label{font-size:var(--ui313-t-note)}',
  /* 弹窗、待办、来信、轻提示：遮罩沉，信纸暖，空态体面 */
  '.imm-overlay{overscroll-behavior:contain}',
  '.imm-dialog{box-shadow:var(--ui313-sheen),var(--ui309-e3)}',
  '.imm-title{font-size:19px;color:#FFF9EC}',
  '.imm-body-p{color:var(--ui313-ink);overflow-wrap:break-word}',
  '.imm-sp-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.imm-sp-role{color:var(--ui313-faint);font-size:var(--ui313-t-note)}',
  '.imm-opt{min-height:48px;box-shadow:var(--ui313-sheen-soft)}',
  '.imm-opt-hint{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.imm-qrow,.imm-pay-row,.imm-mrow{min-height:40px;min-width:0}',
  '.imm-empty{min-height:72px;display:flex;align-items:center;justify-content:center;text-wrap:pretty}',
  '.imm-letter{box-shadow:var(--ui313-sheen),var(--ui309-e2)}',
  '.imm-letter-body p{overflow-wrap:break-word}',
  '#toast{max-width:min(560px,92vw);overflow-wrap:break-word;text-align:center}',
  '#evPanel{box-shadow:var(--ui313-sheen-soft),var(--ui309-e3)}',
  '#evPanel .ev{min-height:38px;overflow-wrap:break-word}',
  /* 悬停只给真鼠标，按压人人有份；动效只走位移与透明 */
  '@media (hover:hover){.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover{transform:translateY(-1px)}}',
  '@media (hover:none){.tstat:hover,.tbtn:hover,#districts button:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.actBtn:hover:not(:disabled),.alertChip:hover,.imm-opt:hover:not(:disabled),.d3-card:hover,.d3-tpl:hover,.d3-swatch:hover,.hd3-swatch:hover{transform:none}}',
  '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.actBtn:active:not(:disabled),.tbtn:active,#rail button:active,.wbNav button:active,.d3-btn:active,.hd3-btn:active,.imm-opt:active:not(:disabled){transform:none}.tstat,.tbtn,#rail button,#districts button,#mapTools button,.miniCard,.dept,.camp,.revCard,.kbCard,.actBtn,.alertChip,.imm-opt,.d3-btn,.hd3-btn,.d3-tab,.hd3-tab,.d3-card,.d3-tpl,.d3-swatch,.hd3-swatch,#toast{transition:none;animation:none}}'
].join('\n');
var _uiLayer313Installed = false;
function uiInstallLayer313() {
  if (_uiLayer313Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeep3Style')) {
      _uiLayer313Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeep3Style';
    style.textContent = UI_LAYER313_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiLayer313Installed = true;
  return true;
}
try { uiInstallLayer313(); } catch (e) {}

/* ---------- v3.17 界面深优：江夜柔光，账册有脊 ---------- 
 * 这一档不换样子，只把质感做实：深蓝是江夜，黄铜金是
 * 店招与账册烫金，墨绿只垫安稳处，暖白柔光落在卡面
 * 顶边，像吊灯落在桌面。顶栏数字下加一道细刻度，账表
 * 行间是账册横线、合计行双线封口，待办像桌上便签留
 * 一道金脊，私人银行与房产底条沉一档、行情表头钉住。
 * 字分四档不变，注脚再提亮半档；长名两行封顶，金额
 * 永不截断；悬停只给真鼠标，键盘金圈双层，选中另加
 * 内描边不只靠颜色，禁用明说。动效只走位移与透明，
 * 系统开了「减少动态」就静止。顶栏、左栏、地图、城市
 * 面板、底卡、总部各中心、部门工作台、门店装修、资本
 * 市场、私人银行、创始人房产、设置、弹窗、待办逐屏
 * 对齐。纯样式：不改字、不改数、不绑新动作、不落存档
 * 键。放在 v3.13 块之后、v2.89 块之前，注入在后。 */
var UI_LAYER317_CSS = [
  ':root{--ui317-night:#071426;--ui317-ink:#F4F8FF;--ui317-mut:#BFD2E8;--ui317-faint:#A3BAD3;--ui317-brass:#E8B85C;--ui317-brass-hi:#FFE1A1;--ui317-jade:#2FBF96;--ui317-jade-deep:#0B3328;--ui317-hair:rgba(163,186,211,.18);--ui317-hair-gold:rgba(232,184,92,.46);--ui317-sheen:inset 0 1px 0 rgba(255,244,214,.18);--ui317-sheen-soft:inset 0 1px 0 rgba(255,244,214,.10);--ui317-spine:inset 3px 0 0 var(--ui317-brass);--ui317-tick:linear-gradient(90deg,var(--ui317-brass) 0 18px,transparent 18px);--ui317-ring:0 0 0 2px rgba(7,20,38,.92),0 0 0 4px var(--ui317-brass-hi);--ui317-e1:0 6px 18px rgba(1,4,10,.34);--ui317-e2:0 14px 34px rgba(1,4,10,.48);--ui317-e3:0 24px 54px rgba(1,4,10,.60);--ui317-t-big:21px;--ui317-t-title:15.5px;--ui317-t-body:13px;--ui317-t-note:11.5px;--ui317-dur:.18s;--ui317-ease:cubic-bezier(.22,.61,.21,1)}',
  '::selection{background:rgba(232,184,92,.40);color:#FFF8E2}',
  'body{color:var(--ui317-ink)}',
  'button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid transparent;outline-offset:2px;box-shadow:var(--ui317-ring)}',
  'button[aria-current="true"],button[aria-selected="true"],button[aria-pressed="true"]{color:#FFF3D6;font-weight:900;box-shadow:inset 0 0 0 1px var(--ui317-hair-gold),var(--ui317-sheen-soft)}',
  'input,select,textarea{caret-color:var(--ui317-brass-hi);accent-color:var(--ui317-brass)}',
  '.wbBody,.kbCol,.cap-table-wrap,#sheetBody,#evPanel{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(232,184,92,.44) rgba(10,20,36,.35)}',
  /* 顶栏：毛玻璃江夜底，数字下黄铜刻度，速度档选中说清 */
  '#top{background:linear-gradient(180deg,rgba(16,38,66,.92),rgba(7,20,38,.94));box-shadow:var(--ui317-sheen-soft),0 14px 34px rgba(1,4,10,.46);border-bottom:1px solid var(--ui317-hair-gold)}',
  '.tstat{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1);min-width:0;border:1px solid var(--ui317-hair)}',
  '.tstat .v{color:#FFF9EC;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(14px,1.35vw,16.5px);padding-bottom:3px;background-image:var(--ui317-tick);background-repeat:no-repeat;background-size:100% 1px;background-position:0 100%}',
  '.tstat .l{color:var(--ui317-faint);font-size:var(--ui317-t-note);letter-spacing:.04em}',
  '.tbtn{min-height:36px;box-shadow:var(--ui317-sheen-soft)}',
  '.tbtn:active{transform:translateY(1px) scale(.98)}',
  '.spd button{min-height:32px;font-variant-numeric:tabular-nums}',
  '.spd button.on{background:linear-gradient(160deg,rgba(232,184,92,.34),rgba(11,51,40,.46));color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui317-hair-gold),var(--ui317-sheen-soft);font-weight:900}',
  '#ticker{color:var(--ui317-mut);font-size:var(--ui317-t-body)}',
  '.badge{font-variant-numeric:tabular-nums;box-shadow:var(--ui317-sheen-soft)}',
  /* 左栏：选中金脊加柔光，名字两行封顶 */
  '#rail{box-shadow:var(--ui317-sheen-soft),var(--ui317-e2);border-right:1px solid var(--ui317-hair)}',
  '#rail button{min-height:46px;overflow-wrap:break-word;line-height:1.35}',
  '#rail button.on{box-shadow:var(--ui317-spine),var(--ui317-sheen-soft),0 10px 22px rgba(1,4,10,.38);color:#FFF3D6;font-weight:900}',
  '#rail button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  /* 地图与城市面板：商圈牌像店招，工具钮够得着，热力只留柔光边 */
  '#districts button{min-height:38px;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:var(--ui317-sheen-soft)}',
  '#districts button.on{background:linear-gradient(160deg,rgba(232,184,92,.32),rgba(11,51,40,.44));color:#FFF3D6;border-color:var(--ui317-hair-gold);font-weight:900}',
  '#mapTools{box-shadow:var(--ui317-sheen-soft),var(--ui317-e2);border:1px solid var(--ui317-hair)}',
  '#mapTools button{min-height:34px}',
  '#mapTools button.on{background:rgba(232,184,92,.26);color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui317-hair-gold);font-weight:900}',
  '#tradeCard{box-shadow:var(--ui317-sheen),var(--ui317-e3);border:1px solid var(--ui317-hair-gold)}',
  '#tradeCard .tn{font-size:var(--ui317-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '#tradeCard .tr{border-bottom:1px dashed var(--ui317-hair);padding:4px 0}',
  '#tradeCard .tr:last-child{border-bottom:none}',
  '#tradeCard .tr b{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFDF9E}',
  '#cityPanel{box-shadow:var(--ui317-sheen-soft),var(--ui317-e2)}',
  '.cityHead .cn{font-size:var(--ui317-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '.cpRow{border-bottom:1px dashed var(--ui317-hair)}',
  '.cpRow:last-child{border-bottom:none}',
  '.cpRow>span{color:var(--ui317-mut);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cpRow b{font-variant-numeric:tabular-nums;white-space:nowrap}',
  '.cpNote,.cpCap{color:var(--ui317-mut);font-size:var(--ui317-t-note);line-height:1.65;text-wrap:pretty}',
  /* 底卡：排行与待办便签金脊，机会卡柔光压阵 */
  '.bcard{box-shadow:var(--ui317-sheen-soft),var(--ui317-e2);min-width:0}',
  '.bcard h3,#cityPanel h3{font-size:var(--ui317-t-title);color:#FFF6E0;padding-bottom:7px;border-bottom:1px solid var(--ui317-hair);background-image:var(--ui317-tick);background-repeat:no-repeat;background-size:100% 1px;background-position:0 100%}',
  '.kpi3 .v{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(15px,1.5vw,17.5px);color:#FFF9EC}',
  '.kpi3 .l{color:var(--ui317-faint);font-size:var(--ui317-t-note)}',
  '.rankRow,.todoRow{min-height:36px;border-bottom:1px dashed var(--ui317-hair)}',
  '.rankRow:last-child,.todoRow:last-child{border-bottom:none}',
  '.todoRow{box-shadow:var(--ui317-spine);padding-left:10px}',
  '.rankRow .rn,.todoRow .tg{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '#oppCard{box-shadow:var(--ui317-sheen),var(--ui317-e2);border:1px solid var(--ui317-hair-gold)}',
  '#oppCard .ot{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;line-height:1.6}',
  /* 总部各中心：大题压阵，部门卡题下刻度，组织节点安稳墨绿垫底 */
  '#sheet{box-shadow:var(--ui317-sheen-soft),var(--ui317-e3)}',
  '#sheet .sh{border-bottom:1px solid var(--ui317-hair-gold)}',
  '#sheet .sh .st{font-size:20px;color:#FFF9EC;text-wrap:balance}',
  '#sheet .sh .ss{color:var(--ui317-mut);font-size:var(--ui317-t-body);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:pretty}',
  '.crumb{color:var(--ui317-faint);font-size:var(--ui317-t-note)}',
  '#sheetTabs button{min-height:40px;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#sheetBody{font-size:var(--ui317-t-body);line-height:1.65}',
  '#sheetBody h3{font-size:var(--ui317-t-title);color:#FFF6E0;text-wrap:balance;scroll-margin-top:14px}',
  '.miniCard{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1);min-width:0;overflow-wrap:break-word}',
  '.miniCard h4{font-size:var(--ui317-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-bottom:6px;border-bottom:1px dashed var(--ui317-hair)}',
  '.kpiS{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1);min-width:0}',
  '.kpiS .v{font-size:clamp(17px,1.8vw,var(--ui317-t-big));white-space:nowrap;font-variant-numeric:tabular-nums;color:#FFF9EC}',
  '.kpiS .l,.kpiS .d{color:var(--ui317-faint);font-size:var(--ui317-t-note);line-height:1.55}',
  '.kvR{border-bottom:1px dashed var(--ui317-hair)}',
  '.kvR:last-child{border-bottom:none}',
  '.kvR>span{color:var(--ui317-mut);min-width:0;overflow-wrap:break-word}',
  '.kvR b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFDF9E}',
  '.dept,.camp,.revCard{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1);min-width:0;overflow-wrap:break-word}',
  '.dept:active,.camp:active,.revCard:active{transform:translateY(1px) scale(.995)}',
  '.orgNode{min-width:0;overflow-wrap:break-word;border:1px solid var(--ui317-hair)}',
  '.orgNode.gold{box-shadow:var(--ui317-sheen),var(--ui317-e1);border-color:var(--ui317-hair-gold);background:linear-gradient(160deg,rgba(232,184,92,.16),rgba(11,51,40,.34))}',
  '.staffBar{box-shadow:inset 0 1px 3px rgba(1,4,10,.48);border-radius:99px;overflow:hidden}',
  '.bar2,.progWrap{box-shadow:inset 0 1px 3px rgba(1,4,10,.48)}',
  /* 部门工作台：导航金脊，看板列沉底，卡片便签感 */
  '.wbNav button{min-height:42px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}',
  '.wbNav button.on{font-weight:900;color:#FFF3D6;box-shadow:var(--ui317-spine),var(--ui317-sheen-soft)}',
  '.wbNav button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.wbBody{line-height:1.65;min-width:0}',
  '.kbCol{background:rgba(7,20,38,.46);border:1px solid var(--ui317-hair);box-shadow:var(--ui317-sheen-soft)}',
  '.kbCard{box-shadow:var(--ui317-spine),var(--ui317-sheen-soft),var(--ui317-e1);overflow-wrap:break-word}',
  '.kbCard .sn,.kbCard .rc{color:var(--ui317-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.pipeNode,.apprLv{border:1px solid var(--ui317-hair);overflow-wrap:break-word;line-height:1.55}',
  '.pipeNode.on,.apprLv.on{border-color:var(--ui317-hair-gold);background:linear-gradient(160deg,rgba(232,184,92,.20),rgba(11,51,40,.34));color:#FFF3D6;font-weight:900}',
  /* 按钮徽标提醒：按压沉半步，禁用不装能点 */
  '.actBtn{min-height:38px;box-shadow:var(--ui317-sheen-soft)}',
  '.actBtn:active:not(:disabled){transform:translateY(1px) scale(.98)}',
  '.actBtn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.pill{font-size:var(--ui317-t-note);font-variant-numeric:tabular-nums;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}',
  '.pill.gold{color:#FFF3D6;border-color:var(--ui317-hair-gold);background:rgba(232,184,92,.18)}',
  '.pill.warn{color:#FFE1A8;border-color:rgba(255,194,77,.58);background:rgba(255,194,77,.15)}',
  '.alertChip,.alertStrip{min-height:34px;max-width:100%;overflow-wrap:break-word;line-height:1.6}',
  '.alertStrip{box-shadow:var(--ui317-spine),var(--ui317-sheen-soft)}',
  '.glass{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1)}',
  /* 门店装修与创始人房产：工具够得着，底条账册沉底，数字等宽 */
  '.d3-btn,.hd3-btn{min-height:38px;box-shadow:var(--ui317-sheen-soft)}',
  '.d3-btn.on,.hd3-btn.on{background:linear-gradient(160deg,rgba(232,184,92,.32),rgba(11,51,40,.44));color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui317-hair-gold),var(--ui317-sheen-soft);font-weight:900}',
  '.d3-btn:disabled,.hd3-btn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.d3-tab,.hd3-tab{min-height:34px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.d3-tab.on,.hd3-tab.on{background:rgba(232,184,92,.28);color:#FFF3D6;box-shadow:inset 0 0 0 1px var(--ui317-hair-gold);font-weight:900}',
  '.d3-card,.d3-tpl,.hd3-card{box-shadow:var(--ui317-sheen-soft),var(--ui317-e1);overflow-wrap:break-word;min-width:0}',
  '.d3-swatch,.hd3-swatch{min-width:30px;min-height:30px;box-shadow:var(--ui317-sheen-soft)}',
  '.d3-title,.hd3-title{font-size:var(--ui317-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}',
  '.d3-stats,.hd3-stats{font-variant-numeric:tabular-nums;font-size:var(--ui317-t-body)}',
  '.d3-bottom,.hd3-bottom{background:linear-gradient(180deg,rgba(11,51,40,.42),rgba(7,20,38,.94));box-shadow:var(--ui317-sheen-soft),0 -14px 32px rgba(1,4,10,.50);border-top:1px solid var(--ui317-hair-gold)}',
  '.d3-hint,.hd3-hint{color:var(--ui317-mut);font-size:var(--ui317-t-note);line-height:1.65;text-wrap:pretty}',
  '.d3-selbar,.hd3-selbar{box-shadow:var(--ui317-sheen),var(--ui317-e2);border:1px solid var(--ui317-hair-gold)}',
  '.d3-toast,.hd3-toast{box-shadow:var(--ui317-e3);border:1px solid var(--ui317-hair-gold)}',
  /* 资本市场与私人银行：账册横线，表头钉住，合计双线封口 */
  '.cap-table-wrap{overflow-x:auto;overscroll-behavior:contain;border:1px solid var(--ui317-hair);box-shadow:var(--ui317-sheen-soft)}',
  'table.pl,table.tbl{font-size:var(--ui317-t-body);font-variant-numeric:tabular-nums}',
  'table.pl caption,table.tbl caption{text-align:left;font-size:var(--ui317-t-title);color:#FFF6E0;padding:9px 10px;text-wrap:balance}',
  'table.pl thead th,table.tbl thead th{position:sticky;top:0;background:rgba(10,28,50,.97);color:#FFDF9E;border-bottom:1px solid var(--ui317-hair-gold);z-index:1}',
  'table.pl tbody td,table.tbl tbody td{border-bottom:1px dashed var(--ui317-hair);overflow-wrap:break-word}',
  'table.pl tbody tr:nth-child(even) td,table.tbl tbody tr:nth-child(even) td{background:rgba(163,186,211,.05)}',
  'table.pl td.r,table.tbl td.r{white-space:nowrap;text-align:right}',
  'table.pl tfoot td,table.tbl tfoot td{border-top:3px double var(--ui317-hair-gold);color:#FFF3D6;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}',
  /* 设置与填数：标签退后读得清，开关够大，错处就近说 */
  '.setRow{min-height:50px;border-bottom:1px dashed var(--ui317-hair)}',
  '.setRow:last-child{border-bottom:none}',
  '.setRow .sd{color:var(--ui317-mut);font-size:var(--ui317-t-note);overflow-wrap:break-word;line-height:1.6}',
  '.tgl{min-width:46px;min-height:28px;box-shadow:var(--ui317-sheen-soft)}',
  '.toolbar input,.toolRow input,.formGrid input,.toolbar select,.toolRow select,.formGrid select{min-height:40px;font-variant-numeric:tabular-nums}',
  '.formGrid label{color:var(--ui317-mut);font-size:var(--ui317-t-note)}',
  '.toolbar:focus-within,.toolRow:focus-within,.formGrid:focus-within{border-color:var(--ui317-hair-gold)}',
  /* 弹窗待办来信：遮罩沉，信纸暖，待办便签金脊，空态体面 */
  '.imm-overlay{overscroll-behavior:contain;backdrop-filter:blur(3px)}',
  '.imm-dialog{box-shadow:var(--ui317-sheen),var(--ui317-e3);border:1px solid var(--ui317-hair-gold)}',
  '.imm-title{font-size:20px;color:#FFF9EC;text-wrap:balance}',
  '.imm-body-p{color:var(--ui317-ink);overflow-wrap:break-word;line-height:1.75;text-wrap:pretty}',
  '.imm-sp-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.imm-sp-role{color:var(--ui317-faint);font-size:var(--ui317-t-note)}',
  '.imm-kind{letter-spacing:.04em;border-color:var(--ui317-hair-gold);color:#FFDF9E}',
  '.imm-fact{border-bottom:1px dashed var(--ui317-hair);padding-bottom:5px}',
  '.imm-fv{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFDF9E}',
  '.imm-opt{min-height:50px;box-shadow:var(--ui317-sheen-soft)}',
  '.imm-opt:active:not(:disabled){transform:translateY(1px) scale(.99)}',
  '.imm-opt:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.imm-opt-hint{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.imm-qrow,.imm-pay-row,.imm-mrow{min-height:42px;min-width:0;border-bottom:1px dashed var(--ui317-hair)}',
  '.imm-qrow{box-shadow:var(--ui317-spine);padding-left:10px}',
  '.imm-q-title,.imm-pay-title{overflow-wrap:break-word}',
  '.imm-q-sub,.imm-pay-sub{color:var(--ui317-mut);font-size:var(--ui317-t-note)}',
  '.imm-pay-amt{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFDF9E}',
  '.imm-empty{min-height:76px;display:flex;align-items:center;justify-content:center;text-wrap:pretty;color:var(--ui317-mut);line-height:1.7}',
  '.imm-letter{box-shadow:var(--ui317-sheen),var(--ui317-e2);line-height:1.85}',
  '.imm-letter-body p{overflow-wrap:break-word;text-wrap:pretty}',
  '#immQueueHost .imm-queue{box-shadow:var(--ui317-sheen),var(--ui317-e3);border:1px solid var(--ui317-hair-gold)}',
  '#toast{max-width:min(580px,92vw);overflow-wrap:break-word;text-align:center;border:1px solid var(--ui317-hair-gold);box-shadow:var(--ui317-e3)}',
  '#evPanel{box-shadow:var(--ui317-sheen-soft),var(--ui317-e3)}',
  '#evPanel .ev{min-height:40px;overflow-wrap:break-word;border-bottom:1px dashed var(--ui317-hair)}',
  '#evPanel .ev:last-child{border-bottom:none}',
  /* 悬停只给真鼠标；动效只走位移与透明 */
  '@media (hover:hover){.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover{transform:translateY(-1px)}table.pl tbody tr:hover td,table.tbl tbody tr:hover td{background:rgba(232,184,92,.09)}.rankRow:hover,.todoRow:hover{background:rgba(232,184,92,.07)}}',
  '@media (hover:none){.tstat:hover,.tbtn:hover,#rail button:hover,#districts button:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.actBtn:hover:not(:disabled),.imm-opt:hover:not(:disabled),.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.d3-swatch:hover,.hd3-swatch:hover{transform:none}}',
  '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.actBtn:active:not(:disabled),.tbtn:active,#rail button:active,.wbNav button:active,.d3-btn:active,.hd3-btn:active,.imm-opt:active:not(:disabled){transform:none}.tstat,.tbtn,#rail button,#districts button,#mapTools button,.miniCard,.dept,.camp,.revCard,.kbCard,.actBtn,.imm-opt,.d3-btn,.hd3-btn,.d3-tab,.hd3-tab,.d3-card,.d3-tpl,.hd3-card,.d3-swatch,.hd3-swatch,#toast{transition:none;animation:none}.imm-overlay{backdrop-filter:none}}'
].join('\n');
var _uiLayer317Installed = false;
function uiInstallLayer317() {
  if (_uiLayer317Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeep4Style')) {
      _uiLayer317Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeep4Style';
    style.textContent = UI_LAYER317_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiLayer317Installed = true;
  return true;
}
try { uiInstallLayer317(); } catch (e) {}

/* ---------- v3.21 界面深优：晨光落在账房，选中看得见 ---------- 
 * 江夜底子不动，这一档把清晨第一道光引进账房：暖金是
 * 店招刚亮起来的灯，亮玉是后厨刚洗好的青菜，河蓝只
 * 垫在钱与货流动的地方。大胆只花在一处——菜品来路
 * 的链条与联名热度条像河一样横贯卡面；其余屏面克制：
 * 选中不只靠颜色，左脊加底线刻度加粗字三样一起说；
 * 焦点双圈，禁用明说，长名截断、金额永不截，悬停只
 * 给真鼠标，系统开了「减少动态」就静止。顶栏、左栏、
 * 地图、城市面板、底卡、总部各中心、部门工作台、门店
 * 装修、资本市场、私人银行、创始人房产、设置、弹窗、
 * 待办、启动屏逐屏对齐。纯样式：不改字、不改数、不绑
 * 新动作、不落存档键。放在 v3.17 块之后、v2.89 块
 * 之前，注入在后。 */
var UI_LAYER321_CSS = [
  ':root{--ui321-night:#081831;--ui321-ink:#F7FAFF;--ui321-mut:#C6D8EE;--ui321-faint:#ABC2DC;--ui321-dawn:#FFD9A0;--ui321-brass:#EFC26B;--ui321-jade:#35D0A5;--ui321-jade-deep:#0C3B2E;--ui321-river:#4FB3E8;--ui321-hair:rgba(171,194,220,.20);--ui321-hair-gold:rgba(239,194,107,.52);--ui321-sheen:inset 0 1px 0 rgba(255,246,220,.20);--ui321-spine:inset 4px 0 0 var(--ui321-brass);--ui321-under:linear-gradient(90deg,var(--ui321-brass) 0 26px,rgba(53,208,165,.55) 26px 44px,transparent 44px);--ui321-ring:0 0 0 2px rgba(8,24,49,.95),0 0 0 4px var(--ui321-dawn),0 0 0 6px rgba(53,208,165,.55);--ui321-e1:0 7px 20px rgba(1,4,10,.36);--ui321-e2:0 16px 38px rgba(1,4,10,.50);--ui321-e3:0 26px 58px rgba(1,4,10,.62);--ui321-t-big:21.5px;--ui321-t-title:15.5px;--ui321-t-body:13px;--ui321-t-note:11.5px;--ui321-dur:.18s;--ui321-ease:cubic-bezier(.22,.61,.21,1)}',
  '::selection{background:rgba(239,194,107,.44);color:#FFF8E2}',
  'body{color:var(--ui321-ink)}',
  'button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid transparent;outline-offset:2px;box-shadow:var(--ui321-ring)}',
  'button[aria-current="true"],button[aria-selected="true"],button[aria-pressed="true"]{color:#FFF3D6;font-weight:900;box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  'input,select,textarea{caret-color:var(--ui321-dawn);accent-color:var(--ui321-jade)}',
  'input[aria-invalid="true"],select[aria-invalid="true"],textarea[aria-invalid="true"]{box-shadow:inset 0 0 0 1px rgba(255,157,157,.75),var(--ui321-spine)}',
  '.wbBody,.kbCol,.cap-table-wrap,#sheetBody,#evPanel,.trace321-scroll{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(239,194,107,.48) rgba(10,20,36,.35)}',
  /* 顶栏：晨光压住江夜，数字下金玉双刻度 */
  '#top{background:linear-gradient(180deg,rgba(19,44,76,.93),rgba(8,24,49,.95));box-shadow:var(--ui321-sheen),0 14px 36px rgba(1,4,10,.48);border-bottom:1px solid var(--ui321-hair-gold)}',
  '.tstat{box-shadow:var(--ui321-sheen),var(--ui321-e1);min-width:0;border:1px solid var(--ui321-hair)}',
  '.tstat .v{color:#FFFBF0;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(14px,1.35vw,16.5px);padding-bottom:4px;background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  '.tstat .l{color:var(--ui321-faint);font-size:var(--ui321-t-note);letter-spacing:.04em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.tbtn{min-height:38px;box-shadow:var(--ui321-sheen)}',
  '.tbtn:active{transform:translateY(1px) scale(.98)}',
  '.tbtn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.spd button{min-height:34px;font-variant-numeric:tabular-nums}',
  '.spd button.on{background:linear-gradient(160deg,rgba(239,194,107,.36),rgba(12,59,46,.48));color:#FFF3D6;box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);font-weight:900}',
  '#ticker{color:var(--ui321-mut);font-size:var(--ui321-t-body);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.badge{font-variant-numeric:tabular-nums;box-shadow:var(--ui321-sheen)}',
  /* 左栏：选中金脊加底线，长名两行封顶 */
  '#rail{box-shadow:var(--ui321-sheen),var(--ui321-e2);border-right:1px solid var(--ui321-hair)}',
  '#rail button{min-height:48px;overflow-wrap:break-word;line-height:1.35;min-width:0}',
  '#rail button.on{box-shadow:var(--ui321-spine),var(--ui321-sheen),0 10px 24px rgba(1,4,10,.40);color:#FFF3D6;font-weight:900;background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  '#rail button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  /* 地图与城市面板：商圈牌像店招，工具钮够得着 */
  '#districts button{min-height:40px;max-width:236px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:var(--ui321-sheen)}',
  '#districts button.on{background:linear-gradient(160deg,rgba(239,194,107,.34),rgba(12,59,46,.46));color:#FFF3D6;border-color:var(--ui321-hair-gold);font-weight:900;box-shadow:var(--ui321-spine)}',
  '#mapTools{box-shadow:var(--ui321-sheen),var(--ui321-e2);border:1px solid var(--ui321-hair)}',
  '#mapTools button{min-height:36px}',
  '#mapTools button.on{background:rgba(239,194,107,.28);color:#FFF3D6;box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);font-weight:900}',
  '#mapTools button:disabled{opacity:.45;cursor:not-allowed}',
  '#tradeCard{box-shadow:var(--ui321-sheen),var(--ui321-e3);border:1px solid var(--ui321-hair-gold)}',
  '#tradeCard .tn{font-size:var(--ui321-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;text-wrap:balance}',
  '#tradeCard .tr{border-bottom:1px dashed var(--ui321-hair);padding:4px 0}',
  '#tradeCard .tr:last-child{border-bottom:none}',
  '#tradeCard .tr b{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFE3A6}',
  '#cityPanel{box-shadow:var(--ui321-sheen),var(--ui321-e2)}',
  '.cityHead .cn{font-size:var(--ui321-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
  '.cpRow{border-bottom:1px dashed var(--ui321-hair)}',
  '.cpRow:last-child{border-bottom:none}',
  '.cpRow>span{color:var(--ui321-mut);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cpRow b{font-variant-numeric:tabular-nums;white-space:nowrap}',
  '.cpNote,.cpCap{color:var(--ui321-mut);font-size:var(--ui321-t-note);line-height:1.65;text-wrap:pretty}',
  '.cpBar{box-shadow:inset 0 1px 3px rgba(1,4,10,.5)}',
  /* 底卡：排行与待办便签金脊，机会卡晨光压阵 */
  '.bcard{box-shadow:var(--ui321-sheen),var(--ui321-e2);min-width:0}',
  '.bcard h3,#cityPanel h3{font-size:var(--ui321-t-title);color:#FFF6E0;padding-bottom:8px;border-bottom:1px solid var(--ui321-hair);background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  '.kpi3 .v{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(15px,1.5vw,17.5px);color:#FFFBF0}',
  '.kpi3 .l{color:var(--ui321-faint);font-size:var(--ui321-t-note)}',
  '.rankRow,.todoRow{min-height:38px;border-bottom:1px dashed var(--ui321-hair)}',
  '.rankRow:last-child,.todoRow:last-child{border-bottom:none}',
  '.todoRow{box-shadow:var(--ui321-spine);padding-left:11px}',
  '.rankRow .rn,.todoRow .tg{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;min-width:0}',
  '#oppCard{box-shadow:var(--ui321-sheen),var(--ui321-e2);border:1px solid var(--ui321-hair-gold)}',
  '#oppCard .ot{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;line-height:1.6}',
  /* 总部各中心：大题压阵，部门卡题下双刻度 */
  '#sheet{box-shadow:var(--ui321-sheen),var(--ui321-e3)}',
  '#sheet .sh{border-bottom:1px solid var(--ui321-hair-gold)}',
  '#sheet .sh .st{font-size:20px;color:#FFFBF0;text-wrap:balance;min-width:0;overflow-wrap:break-word}',
  '#sheet .sh .ss{color:var(--ui321-mut);font-size:var(--ui321-t-body);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:pretty}',
  '.crumb{color:var(--ui321-faint);font-size:var(--ui321-t-note);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#sheetTabs button{min-height:42px;max-width:214px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#sheetTabs button.on{box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);font-weight:900;color:#FFF3D6}',
  '#sheetBody{font-size:var(--ui321-t-body);line-height:1.65}',
  '#sheetBody h3{font-size:var(--ui321-t-title);color:#FFF6E0;text-wrap:balance;scroll-margin-top:14px}',
  '.miniCard{box-shadow:var(--ui321-sheen),var(--ui321-e1);min-width:0;overflow-wrap:break-word}',
  '.miniCard h4{font-size:var(--ui321-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-bottom:7px;border-bottom:1px dashed var(--ui321-hair);background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  '.kpiS{box-shadow:var(--ui321-sheen),var(--ui321-e1);min-width:0}',
  '.kpiS .v{font-size:clamp(17px,1.8vw,var(--ui321-t-big));white-space:nowrap;font-variant-numeric:tabular-nums;color:#FFFBF0}',
  '.kpiS .l,.kpiS .d{color:var(--ui321-faint);font-size:var(--ui321-t-note);line-height:1.55}',
  '.kvR{border-bottom:1px dashed var(--ui321-hair)}',
  '.kvR:last-child{border-bottom:none}',
  '.kvR>span{color:var(--ui321-mut);min-width:0;overflow-wrap:break-word}',
  '.kvR b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFE3A6}',
  '.dept,.camp,.revCard{box-shadow:var(--ui321-sheen),var(--ui321-e1);min-width:0;overflow-wrap:break-word}',
  '.dept:active,.camp:active,.revCard:active{transform:translateY(1px) scale(.995)}',
  '.orgNode{min-width:0;overflow-wrap:break-word;border:1px solid var(--ui321-hair)}',
  '.orgNode.gold{box-shadow:var(--ui321-sheen),var(--ui321-e1);border-color:var(--ui321-hair-gold);background:linear-gradient(160deg,rgba(239,194,107,.17),rgba(12,59,46,.36))}',
  '.staffBar{box-shadow:inset 0 1px 3px rgba(1,4,10,.5);border-radius:99px;overflow:hidden}',
  '.bar2,.progWrap{box-shadow:inset 0 1px 3px rgba(1,4,10,.5)}',
  /* 部门工作台：导航金脊，看板列沉底，卡片便签感 */
  '.wbNav button{min-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}',
  '.wbNav button.on{font-weight:900;color:#FFF3D6;box-shadow:var(--ui321-spine),var(--ui321-sheen);background-image:var(--ui321-under);background-repeat:no-repeat;background-size:100% 2px;background-position:0 100%}',
  '.wbNav button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.wbBody{line-height:1.65;min-width:0}',
  '.kbCol{background:rgba(8,24,49,.48);border:1px solid var(--ui321-hair);box-shadow:var(--ui321-sheen)}',
  '.kbCard{box-shadow:var(--ui321-spine),var(--ui321-sheen),var(--ui321-e1);overflow-wrap:break-word;min-width:0}',
  '.kbCard .sn,.kbCard .rc{color:var(--ui321-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.pipeNode,.apprLv{border:1px solid var(--ui321-hair);overflow-wrap:break-word;line-height:1.55}',
  '.pipeNode.on,.apprLv.on{border-color:var(--ui321-hair-gold);background:linear-gradient(160deg,rgba(239,194,107,.22),rgba(12,59,46,.36));color:#FFF3D6;font-weight:900;box-shadow:var(--ui321-spine)}',
  /* 按钮徽标提醒：按压沉半步，禁用不装能点 */
  '.actBtn{min-height:40px;box-shadow:var(--ui321-sheen)}',
  '.actBtn:active:not(:disabled){transform:translateY(1px) scale(.98)}',
  '.actBtn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.pill{font-size:var(--ui321-t-note);font-variant-numeric:tabular-nums;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}',
  '.pill.gold{color:#FFF3D6;border-color:var(--ui321-hair-gold);background:rgba(239,194,107,.19)}',
  '.pill.warn{color:#FFE1A8;border-color:rgba(255,194,77,.6);background:rgba(255,194,77,.16)}',
  '.alertChip,.alertStrip{min-height:36px;max-width:100%;overflow-wrap:break-word;line-height:1.6}',
  '.alertStrip{box-shadow:var(--ui321-spine),var(--ui321-sheen)}',
  '.glass{box-shadow:var(--ui321-sheen),var(--ui321-e1)}',
  /* 门店装修与创始人房产：工具够得着，底条账册沉底 */
  '.d3-btn,.hd3-btn{min-height:40px;box-shadow:var(--ui321-sheen)}',
  '.d3-btn.on,.hd3-btn.on{background:linear-gradient(160deg,rgba(239,194,107,.34),rgba(12,59,46,.46));color:#FFF3D6;box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);font-weight:900}',
  '.d3-btn:disabled,.hd3-btn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.d3-tab,.hd3-tab{min-height:36px;max-width:194px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.d3-tab.on,.hd3-tab.on{background:rgba(239,194,107,.30);color:#FFF3D6;box-shadow:var(--ui321-spine),inset 0 0 0 1px var(--ui321-hair-gold);font-weight:900}',
  '.d3-card,.d3-tpl,.hd3-card{box-shadow:var(--ui321-sheen),var(--ui321-e1);overflow-wrap:break-word;min-width:0}',
  '.d3-swatch,.hd3-swatch{min-width:32px;min-height:32px;box-shadow:var(--ui321-sheen)}',
  '.d3-swatch.on,.hd3-swatch.on{box-shadow:0 0 0 2px var(--ui321-night),0 0 0 4px var(--ui321-dawn)}',
  '.d3-title,.hd3-title{font-size:var(--ui321-t-title);color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}',
  '.d3-stats,.hd3-stats{font-variant-numeric:tabular-nums;font-size:var(--ui321-t-body)}',
  '.d3-bottom,.hd3-bottom{background:linear-gradient(180deg,rgba(12,59,46,.44),rgba(8,24,49,.95));box-shadow:var(--ui321-sheen),0 -14px 34px rgba(1,4,10,.52);border-top:1px solid var(--ui321-hair-gold)}',
  '.d3-hint,.hd3-hint{color:var(--ui321-mut);font-size:var(--ui321-t-note);line-height:1.65;text-wrap:pretty}',
  '.d3-selbar,.hd3-selbar{box-shadow:var(--ui321-sheen),var(--ui321-e2);border:1px solid var(--ui321-hair-gold)}',
  '.d3-toast,.hd3-toast{box-shadow:var(--ui321-e3);border:1px solid var(--ui321-hair-gold)}',
  /* 资本市场与私人银行：账册横线，表头钉住，合计双线 */
  '.cap-table-wrap{overflow-x:auto;overscroll-behavior:contain;border:1px solid var(--ui321-hair);box-shadow:var(--ui321-sheen)}',
  'table.pl,table.tbl{font-size:var(--ui321-t-body);font-variant-numeric:tabular-nums}',
  'table.pl caption,table.tbl caption{text-align:left;font-size:var(--ui321-t-title);color:#FFF6E0;padding:9px 10px;text-wrap:balance}',
  'table.pl thead th,table.tbl thead th{position:sticky;top:0;background:rgba(11,31,56,.97);color:#FFE3A6;border-bottom:1px solid var(--ui321-hair-gold);z-index:1}',
  'table.pl tbody td,table.tbl tbody td{border-bottom:1px dashed var(--ui321-hair);overflow-wrap:break-word}',
  'table.pl tbody tr:nth-child(even) td,table.tbl tbody tr:nth-child(even) td{background:rgba(171,194,220,.055)}',
  'table.pl td.r,table.tbl td.r{white-space:nowrap;text-align:right}',
  'table.pl tfoot td,table.tbl tfoot td{border-top:3px double var(--ui321-hair-gold);color:#FFF3D6;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}',
  /* 设置与填数：标签退后读得清，开关够大 */
  '.setRow{min-height:52px;border-bottom:1px dashed var(--ui321-hair)}',
  '.setRow:last-child{border-bottom:none}',
  '.setRow .sd{color:var(--ui321-mut);font-size:var(--ui321-t-note);overflow-wrap:break-word;line-height:1.6}',
  '.tgl{min-width:48px;min-height:30px;box-shadow:var(--ui321-sheen)}',
  '.toolbar input,.toolRow input,.formGrid input,.toolbar select,.toolRow select,.formGrid select{min-height:42px;font-variant-numeric:tabular-nums}',
  '.formGrid label{color:var(--ui321-mut);font-size:var(--ui321-t-note)}',
  '.toolbar:focus-within,.toolRow:focus-within,.formGrid:focus-within{border-color:var(--ui321-hair-gold)}',
  /* 弹窗待办来信：遮罩沉，信纸暖，空态体面 */
  '.imm-overlay{overscroll-behavior:contain;backdrop-filter:blur(3px)}',
  '.imm-dialog{box-shadow:var(--ui321-sheen),var(--ui321-e3);border:1px solid var(--ui321-hair-gold)}',
  '.imm-title{font-size:20px;color:#FFFBF0;text-wrap:balance}',
  '.imm-body-p{color:var(--ui321-ink);overflow-wrap:break-word;line-height:1.75;text-wrap:pretty}',
  '.imm-sp-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.imm-sp-role{color:var(--ui321-faint);font-size:var(--ui321-t-note)}',
  '.imm-kind{letter-spacing:.04em;border-color:var(--ui321-hair-gold);color:#FFE3A6}',
  '.imm-fact{border-bottom:1px dashed var(--ui321-hair);padding-bottom:5px}',
  '.imm-fv{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFE3A6}',
  '.imm-opt{min-height:52px;box-shadow:var(--ui321-sheen)}',
  '.imm-opt:active:not(:disabled){transform:translateY(1px) scale(.99)}',
  '.imm-opt:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.imm-opt-hint{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.imm-qrow,.imm-pay-row,.imm-mrow{min-height:44px;min-width:0;border-bottom:1px dashed var(--ui321-hair)}',
  '.imm-qrow{box-shadow:var(--ui321-spine);padding-left:11px}',
  '.imm-q-title,.imm-pay-title{overflow-wrap:break-word}',
  '.imm-q-sub,.imm-pay-sub{color:var(--ui321-mut);font-size:var(--ui321-t-note)}',
  '.imm-pay-amt{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFE3A6}',
  '.imm-empty{min-height:78px;display:flex;align-items:center;justify-content:center;text-wrap:pretty;color:var(--ui321-mut);line-height:1.7}',
  '.imm-letter{box-shadow:var(--ui321-sheen),var(--ui321-e2);line-height:1.85}',
  '.imm-letter-body p{overflow-wrap:break-word;text-wrap:pretty}',
  '#immQueueHost .imm-queue{box-shadow:var(--ui321-sheen),var(--ui321-e3);border:1px solid var(--ui321-hair-gold)}',
  '#toast{max-width:min(580px,92vw);overflow-wrap:break-word;text-align:center;border:1px solid var(--ui321-hair-gold);box-shadow:var(--ui321-e3)}',
  '#evPanel{box-shadow:var(--ui321-sheen),var(--ui321-e3)}',
  '#evPanel .ev{min-height:42px;overflow-wrap:break-word;border-bottom:1px dashed var(--ui321-hair)}',
  '#evPanel .ev:last-child{border-bottom:none}',
  /* 菜品来路：链条横贯卡面，节点像河上的码头 */
  '.trace321-chain{display:flex;align-items:stretch;gap:0;overflow-x:auto;padding:4px 2px 8px}',
  '.trace321-node{flex:1 1 0;min-width:132px;box-shadow:var(--ui321-sheen),var(--ui321-e1);border:1px solid var(--ui321-hair);border-radius:10px;padding:9px 11px;background:linear-gradient(165deg,rgba(79,179,232,.10),rgba(12,59,46,.30))}',
  '.trace321-node b{display:block;color:#FFF6E0;font-size:var(--ui321-t-body);overflow-wrap:break-word;line-height:1.5}',
  '.trace321-node span{display:block;color:var(--ui321-mut);font-size:var(--ui321-t-note);line-height:1.6;overflow-wrap:break-word}',
  '.trace321-arrow{flex:none;align-self:center;padding:0 6px;color:var(--ui321-brass);font-weight:900}',
  '.trace321-row{display:flex;align-items:center;gap:10px;min-height:40px;border-bottom:1px dashed var(--ui321-hair);padding:5px 0}',
  '.trace321-row:last-child{border-bottom:none}',
  '.trace321-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.trace321-bar{flex:0 1 180px;height:9px;border-radius:99px;background:rgba(171,194,220,.16);overflow:hidden;box-shadow:inset 0 1px 3px rgba(1,4,10,.5)}',
  '.trace321-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ui321-river),var(--ui321-jade),var(--ui321-brass))}',
  '.trace321-amt{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums;color:#FFE3A6;font-weight:900}',
  '.trace321-note{color:var(--ui321-mut);font-size:var(--ui321-t-note);line-height:1.7;text-wrap:pretty}',
  '.trace321-pick{display:flex;flex-wrap:wrap;gap:7px;margin:6px 0 10px}',
  /* 联名热度：条与字一起说，不只靠颜色 */
  '.ipHeat321{display:flex;align-items:center;gap:10px;margin-top:7px;min-width:0}',
  '.ipHeat321-bar{flex:0 1 220px;height:10px;border-radius:99px;background:rgba(171,194,220,.16);overflow:hidden;box-shadow:inset 0 1px 3px rgba(1,4,10,.5)}',
  '.ipHeat321-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ui321-jade),var(--ui321-brass),#FF9D6B)}',
  '.ipHeat321-txt{flex:1;min-width:0;color:var(--ui321-mut);font-size:var(--ui321-t-note);line-height:1.65;overflow-wrap:break-word}',
  '.ipHeat321-txt b{color:#FFE3A6;white-space:nowrap}',
  /* 启动屏同档：菜单选中金脊，账本晨光边 */
  '#twin-start-screen button.ss-btn:focus-visible{outline:2px solid transparent;outline-offset:3px;box-shadow:var(--ui321-ring)}',
  '#twin-start-screen .ss-ledger{box-shadow:inset 4px 0 0 rgba(239,194,107,.78),var(--ui321-sheen),0 18px 46px rgba(3,8,24,.50)}',
  '#twin-start-screen .ss-line{max-width:32em;text-wrap:pretty}',
  '#twin-start-screen .ss-moment{font-variant-numeric:tabular-nums;max-width:88vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* 悬停只给真鼠标；动效只走位移与透明 */
  '@media (hover:hover){.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.trace321-node:hover{transform:translateY(-1px)}table.pl tbody tr:hover td,table.tbl tbody tr:hover td{background:rgba(239,194,107,.10)}.rankRow:hover,.todoRow:hover{background:rgba(239,194,107,.08)}}',
  '@media (hover:none){.tstat:hover,.tbtn:hover,#rail button:hover,#districts button:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.actBtn:hover:not(:disabled),.imm-opt:hover:not(:disabled),.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.d3-swatch:hover,.hd3-swatch:hover,.trace321-node:hover{transform:none}}',
  '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.trace321-node:hover,.actBtn:active:not(:disabled),.tbtn:active,#rail button:active,.wbNav button:active,.d3-btn:active,.hd3-btn:active,.imm-opt:active:not(:disabled){transform:none}.tstat,.tbtn,#rail button,#districts button,#mapTools button,.miniCard,.dept,.camp,.revCard,.kbCard,.actBtn,.imm-opt,.d3-btn,.hd3-btn,.d3-tab,.hd3-tab,.d3-card,.d3-tpl,.hd3-card,.d3-swatch,.hd3-swatch,.trace321-node,#toast{transition:none;animation:none}.imm-overlay{backdrop-filter:none}}'
].join('\n');
var _uiLayer321Installed = false;
function uiInstallLayer321() {
  if (_uiLayer321Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeep5Style')) {
      _uiLayer321Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeep5Style';
    style.textContent = UI_LAYER321_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiLayer321Installed = true;
  return true;
}
try { uiInstallLayer321(); } catch (e) {}

/* ---------- v3.25 界面深优：铜牌刻度，门牌立体 ---------- 
 * 这一档学店门口的黄铜门牌：选中像门牌被灯照亮——微凸
 * 浮雕（上亮下暗两道边）加粗字加实心点，不只靠颜色；
 * 数字像刻在铜牌上，等宽对齐、金额永不截、长了就把字
 * 缩小半档；长名字尾巴收起、全称留在悬停牌上；能点的
 * 地方至少 44px 高，装修工具浮在磨砂玻璃上不挡店面；
 * 焦点双圈，禁用明说，悬停只给真鼠标，系统开了「减少
 * 动态」就静止。顶栏、左栏、地图、城市面板、底卡、总部
 * 各中心、部门工作台、门店装修、资本市场、私人银行、
 * 创始人房产、设置、弹窗、待办、启动屏、等位安抚逐屏
 * 对齐。纯样式：不改字、不改数、不绑新动作、不落存档键。
 * 放在 v3.21 块之后、v2.89 块之前，注入在后。 */
var UI_LAYER325_CSS = [
  ':root{--ui325-copper:#D9A45B;--ui325-copper-hi:#FFE9BC;--ui325-copper-lo:rgba(90,55,8,.72);--ui325-jade:#2FBF9B;--ui325-ink:#F8FBFF;--ui325-mut:#C9DAF0;--ui325-faint:#A9C0DA;--ui325-hair:rgba(169,192,218,.22);--ui325-hair-copper:rgba(217,164,91,.58);--ui325-emboss:inset 0 1px 0 rgba(255,233,188,.55),inset 0 -2px 0 var(--ui325-copper-lo),0 6px 16px rgba(1,4,10,.42);--ui325-emboss-soft:inset 0 1px 0 rgba(255,233,188,.30),inset 0 -1px 0 rgba(90,55,8,.45);--ui325-tick:repeating-linear-gradient(90deg,var(--ui325-copper) 0 10px,transparent 10px 18px);--ui325-ring:0 0 0 2px rgba(6,18,38,.96),0 0 0 4px var(--ui325-copper-hi),0 0 0 6px rgba(47,191,155,.60);--ui325-glass:rgba(10,28,52,.72);--ui325-dur:.16s;--ui325-ease:cubic-bezier(.22,.61,.21,1)}',
  '::selection{background:rgba(217,164,91,.50);color:#FFF8E2}',
  'button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid transparent;outline-offset:2px;box-shadow:var(--ui325-ring)}',
  'button[aria-current="true"],button[aria-selected="true"],button[aria-pressed="true"]{color:#FFF3D6;font-weight:900;box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper)}',
  'input,select,textarea{caret-color:var(--ui325-copper-hi);accent-color:var(--ui325-jade)}',
  '.wbBody,.kbCol,.cap-table-wrap,#sheetBody,#evPanel{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(217,164,91,.55) rgba(10,20,36,.35)}',
  /* 顶栏：钱数刻在铜牌上，长了缩字不截断 */
  '#top{border-bottom:2px solid var(--ui325-hair-copper);box-shadow:inset 0 1px 0 rgba(255,233,188,.28),0 14px 36px rgba(1,4,10,.50)}',
  '.tstat{box-shadow:var(--ui325-emboss-soft);min-width:0}',
  '.tstat .v{white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:-.01em;font-size:clamp(13px,1.3vw,16.5px);color:#FFFBF0}',
  '.tstat .l{color:var(--ui325-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
  '.tbtn{min-height:44px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.tbtn:active{transform:translateY(1px)}',
  '.tbtn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.spd button{min-height:44px;min-width:44px;font-variant-numeric:tabular-nums;touch-action:manipulation}',
  '.spd button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '#ticker{color:var(--ui325-mut);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.badge{font-variant-numeric:tabular-nums;box-shadow:var(--ui325-emboss-soft)}',
  /* 左栏：门牌浮雕，选中凸起、未选沉下去 */
  '#rail{border-right:1px solid var(--ui325-hair)}',
  '#rail button{min-height:48px;min-width:0;overflow-wrap:break-word;line-height:1.35;touch-action:manipulation}',
  '#rail button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '#rail button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  /* 地图与城市面板：商圈牌够大，长名收尾、金额钉右 */
  '#districts button{min-height:44px;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '#districts button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900;border-color:var(--ui325-hair-copper)}',
  '#mapTools{background:var(--ui325-glass);backdrop-filter:blur(6px);border:1px solid var(--ui325-hair);box-shadow:var(--ui325-emboss-soft)}',
  '#mapTools button{min-height:44px;min-width:44px;touch-action:manipulation}',
  '#mapTools button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '#mapTools button:disabled{opacity:.45;cursor:not-allowed}',
  '#tradeCard{border:1px solid var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft),0 22px 52px rgba(1,4,10,.58)}',
  '#tradeCard .tn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;text-wrap:balance;color:#FFF6E0}',
  '#tradeCard .tr{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed var(--ui325-hair);padding:5px 0;min-width:0}',
  '#tradeCard .tr b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFE3A6}',
  '#cityPanel{box-shadow:var(--ui325-emboss-soft),0 18px 44px rgba(1,4,10,.52)}',
  '.cityHead .cn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;color:#FFF6E0}',
  '.cpRow{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed var(--ui325-hair);min-width:0}',
  '.cpRow>span{color:var(--ui325-mut);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cpRow b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}',
  '.cpNote,.cpCap{color:var(--ui325-mut);line-height:1.65;text-wrap:pretty}',
  /* 底卡：标题下铜刻度，排行待办一行够得着 */
  '.bcard{box-shadow:var(--ui325-emboss-soft);min-width:0}',
  '.bcard h3,#cityPanel h3{color:#FFF6E0;padding-bottom:9px;background-image:var(--ui325-tick);background-repeat:no-repeat;background-size:72px 2px;background-position:0 100%}',
  '.kpi3 .v{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(14px,1.45vw,17.5px);color:#FFFBF0}',
  '.kpi3 .l{color:var(--ui325-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.rankRow,.todoRow{min-height:44px;border-bottom:1px dashed var(--ui325-hair);min-width:0}',
  '.todoRow{box-shadow:inset 4px 0 0 var(--ui325-copper);padding-left:11px}',
  '.rankRow .rn,.todoRow .tg{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;min-width:0}',
  '#oppCard{border:1px solid var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft)}',
  '#oppCard .ot{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;line-height:1.6}',
  /* 总部各中心与部门工作台：大题压阵，导航门牌 */
  '#sheet{box-shadow:var(--ui325-emboss-soft),0 26px 58px rgba(1,4,10,.62)}',
  '#sheet .sh{border-bottom:2px solid var(--ui325-hair-copper)}',
  '#sheet .sh .st{color:#FFFBF0;text-wrap:balance;min-width:0;overflow-wrap:break-word}',
  '#sheet .sh .ss{color:var(--ui325-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:pretty}',
  '.crumb{color:var(--ui325-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#sheetTabs button{min-height:44px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;touch-action:manipulation}',
  '#sheetTabs button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '#sheetBody{line-height:1.65}',
  '#sheetBody h3{color:#FFF6E0;text-wrap:balance;scroll-margin-top:14px}',
  '.miniCard{box-shadow:var(--ui325-emboss-soft);min-width:0;overflow-wrap:break-word}',
  '.miniCard h4{color:#FFF6E0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-bottom:8px;background-image:var(--ui325-tick);background-repeat:no-repeat;background-size:64px 2px;background-position:0 100%}',
  '.kpiS{box-shadow:var(--ui325-emboss-soft);min-width:0}',
  '.kpiS .v{white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:-.01em;font-size:clamp(15px,1.7vw,21.5px);color:#FFFBF0}',
  '.kpiS .l,.kpiS .d{color:var(--ui325-faint);line-height:1.55;overflow-wrap:break-word}',
  '.kvR{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed var(--ui325-hair);min-width:0}',
  '.kvR>span{color:var(--ui325-mut);min-width:0;overflow-wrap:break-word}',
  '.kvR b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFE3A6}',
  '.dept,.camp,.revCard{box-shadow:var(--ui325-emboss-soft);min-width:0;overflow-wrap:break-word;touch-action:manipulation}',
  '.dept:active,.camp:active,.revCard:active{transform:translateY(1px)}',
  '.orgNode{min-width:0;overflow-wrap:break-word;border:1px solid var(--ui325-hair)}',
  '.orgNode.gold{border-color:var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft);background:linear-gradient(160deg,rgba(217,164,91,.18),rgba(12,59,46,.36))}',
  '.wbNav button{min-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;touch-action:manipulation}',
  '.wbNav button.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '.wbNav button:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.wbBody{line-height:1.65;min-width:0}',
  '.kbCol{background:rgba(8,24,49,.50);border:1px solid var(--ui325-hair)}',
  '.kbCard{box-shadow:inset 4px 0 0 var(--ui325-copper),var(--ui325-emboss-soft);overflow-wrap:break-word;min-width:0}',
  '.kbCard .sn,.kbCard .rc{color:var(--ui325-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.pipeNode,.apprLv{border:1px solid var(--ui325-hair);overflow-wrap:break-word;line-height:1.55}',
  '.pipeNode.on,.apprLv.on{border-color:var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '.actBtn{min-height:44px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.actBtn:active:not(:disabled){transform:translateY(1px)}',
  '.actBtn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.pill{font-variant-numeric:tabular-nums;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}',
  '.pill.gold{color:#FFF3D6;border-color:var(--ui325-hair-copper);background:rgba(217,164,91,.20)}',
  '.alertChip,.alertStrip{min-height:44px;max-width:100%;overflow-wrap:break-word;line-height:1.6}',
  '.alertStrip{box-shadow:inset 4px 0 0 var(--ui325-copper),var(--ui325-emboss-soft)}',
  /* 门店装修与创始人房产：工具浮在磨砂玻璃上，不挡店面 */
  '.d3-btn,.hd3-btn{min-height:44px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.d3-btn.on,.hd3-btn.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '.d3-btn:disabled,.hd3-btn:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.d3-tab,.hd3-tab{min-height:44px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;touch-action:manipulation}',
  '.d3-tab.on,.hd3-tab.on{box-shadow:var(--ui325-emboss),inset 4px 0 0 var(--ui325-copper);color:#FFF3D6;font-weight:900}',
  '.d3-card,.d3-tpl,.hd3-card{box-shadow:var(--ui325-emboss-soft);overflow-wrap:break-word;min-width:0}',
  '.d3-swatch,.hd3-swatch{min-width:44px;min-height:44px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.d3-swatch.on,.hd3-swatch.on{box-shadow:0 0 0 2px rgba(6,18,38,.96),0 0 0 4px var(--ui325-copper-hi),inset 0 0 0 2px rgba(6,18,38,.55)}',
  '.d3-title,.hd3-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance;color:#FFF6E0}',
  '.d3-stats,.hd3-stats{font-variant-numeric:tabular-nums;white-space:nowrap}',
  '.d3-bottom,.hd3-bottom{background:var(--ui325-glass);backdrop-filter:blur(8px);border-top:2px solid var(--ui325-hair-copper);box-shadow:0 -14px 34px rgba(1,4,10,.52)}',
  '.d3-hint,.hd3-hint{color:var(--ui325-mut);line-height:1.65;text-wrap:pretty}',
  '.d3-selbar,.hd3-selbar{background:var(--ui325-glass);backdrop-filter:blur(8px);border:1px solid var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft)}',
  '.d3-toast,.hd3-toast{border:1px solid var(--ui325-hair-copper);box-shadow:0 22px 52px rgba(1,4,10,.58)}',
  /* 资本市场与私人银行：账册横线，表头钉住，合计双线 */
  '.cap-table-wrap{overflow-x:auto;overscroll-behavior:contain;border:1px solid var(--ui325-hair);box-shadow:var(--ui325-emboss-soft)}',
  'table.pl,table.tbl{font-variant-numeric:tabular-nums}',
  'table.pl caption,table.tbl caption{text-align:left;color:#FFF6E0;padding:9px 10px;text-wrap:balance}',
  'table.pl thead th,table.tbl thead th{position:sticky;top:0;background:rgba(11,31,56,.97);color:#FFE3A6;border-bottom:2px solid var(--ui325-hair-copper);z-index:1}',
  'table.pl tbody td,table.tbl tbody td{border-bottom:1px dashed var(--ui325-hair);overflow-wrap:break-word}',
  'table.pl tbody tr:nth-child(even) td,table.tbl tbody tr:nth-child(even) td{background:rgba(169,192,218,.055)}',
  'table.pl td.r,table.tbl td.r{white-space:nowrap;text-align:right}',
  'table.pl tfoot td,table.tbl tfoot td{border-top:3px double var(--ui325-hair-copper);color:#FFF3D6;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}',
  /* 设置与填数：开关够大，标签退后读得清 */
  '.setRow{min-height:52px;border-bottom:1px dashed var(--ui325-hair)}',
  '.setRow .sd{color:var(--ui325-mut);overflow-wrap:break-word;line-height:1.6}',
  '.tgl{min-width:52px;min-height:44px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.toolbar input,.toolRow input,.formGrid input,.toolbar select,.toolRow select,.formGrid select{min-height:44px;font-variant-numeric:tabular-nums}',
  '.formGrid label{color:var(--ui325-mut)}',
  '.toolbar:focus-within,.toolRow:focus-within,.formGrid:focus-within{border-color:var(--ui325-hair-copper)}',
  /* 弹窗待办来信：遮罩沉，信纸暖，空态体面 */
  '.imm-overlay{overscroll-behavior:contain;backdrop-filter:blur(3px)}',
  '.imm-dialog{border:1px solid var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft),0 26px 58px rgba(1,4,10,.62)}',
  '.imm-title{color:#FFFBF0;text-wrap:balance}',
  '.imm-body-p{color:var(--ui325-ink);overflow-wrap:break-word;line-height:1.75;text-wrap:pretty}',
  '.imm-sp-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
  '.imm-sp-role{color:var(--ui325-faint)}',
  '.imm-kind{border-color:var(--ui325-hair-copper);color:#FFE3A6}',
  '.imm-fact{border-bottom:1px dashed var(--ui325-hair);padding-bottom:5px}',
  '.imm-fv{font-variant-numeric:tabular-nums;white-space:nowrap;color:#FFE3A6}',
  '.imm-opt{min-height:52px;box-shadow:var(--ui325-emboss-soft);touch-action:manipulation}',
  '.imm-opt:active:not(:disabled){transform:translateY(1px)}',
  '.imm-opt:disabled{opacity:.45;cursor:not-allowed;transform:none}',
  '.imm-opt-hint{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.imm-qrow,.imm-pay-row,.imm-mrow{min-height:44px;min-width:0;border-bottom:1px dashed var(--ui325-hair)}',
  '.imm-qrow{box-shadow:inset 4px 0 0 var(--ui325-copper);padding-left:11px}',
  '.imm-q-title,.imm-pay-title{overflow-wrap:break-word;min-width:0}',
  '.imm-q-sub,.imm-pay-sub{color:var(--ui325-mut)}',
  '.imm-pay-amt{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFE3A6}',
  '.imm-empty{min-height:80px;display:flex;align-items:center;justify-content:center;text-wrap:pretty;color:var(--ui325-mut);line-height:1.7}',
  '.imm-letter{box-shadow:var(--ui325-emboss-soft);line-height:1.85}',
  '.imm-letter-body p{overflow-wrap:break-word;text-wrap:pretty}',
  '#immQueueHost .imm-queue{border:1px solid var(--ui325-hair-copper);box-shadow:var(--ui325-emboss-soft),0 22px 52px rgba(1,4,10,.58)}',
  '#toast{max-width:min(580px,92vw);overflow-wrap:break-word;text-align:center;border:1px solid var(--ui325-hair-copper);box-shadow:0 22px 52px rgba(1,4,10,.58)}',
  '#evPanel{box-shadow:var(--ui325-emboss-soft),0 22px 52px rgba(1,4,10,.58)}',
  '#evPanel .ev{min-height:44px;overflow-wrap:break-word;border-bottom:1px dashed var(--ui325-hair)}',
  /* 等位安抚对账牌：峰值条与字一起说，不只靠颜色 */
  '.qcare325-note{color:var(--ui325-mut);line-height:1.7;text-wrap:pretty;overflow-wrap:break-word}',
  '.qcare325-msg{color:#FFE3A6;line-height:1.7;overflow-wrap:break-word;margin:8px 0}',
  '.qcare325-row{border-bottom:1px dashed var(--ui325-hair);min-width:0}',
  '.qcare325-row.on{box-shadow:inset 4px 0 0 var(--ui325-copper);padding-left:11px}',
  '.qcare325-pick{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;text-align:left;touch-action:manipulation;min-width:0}',
  '.qcare325-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.qcare325-amt{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums;color:#FFE3A6;font-weight:900}',
  '.qcare325-detail{padding:4px 0 12px}',
  '.qcare325-bar{height:10px;border-radius:99px;background:rgba(169,192,218,.16);overflow:hidden;box-shadow:inset 0 1px 3px rgba(1,4,10,.5);margin-bottom:8px}',
  '.qcare325-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ui325-jade),var(--ui325-copper),#FF9D6B)}',
  '.qcare325-line{display:flex;justify-content:space-between;gap:12px;min-height:32px;align-items:center;border-bottom:1px dashed var(--ui325-hair);min-width:0}',
  '.qcare325-line>span{color:var(--ui325-mut);min-width:0;overflow-wrap:break-word}',
  '.qcare325-line b{font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:#FFE3A6}',
  '.qcare325-go{margin-top:10px}',
  '.qcare325-log{margin-top:10px}',
  /* 启动屏同档：门牌浮雕，账本铜边 */
  '#twin-start-screen button.ss-btn:focus-visible{outline:2px solid transparent;outline-offset:3px;box-shadow:var(--ui325-ring)}',
  '#twin-start-screen .ss-ledger{box-shadow:inset 4px 0 0 rgba(217,164,91,.82),var(--ui325-emboss-soft),0 20px 48px rgba(3,8,24,.52);font-variant-numeric:tabular-nums}',
  '#twin-start-screen .ss-line{max-width:32em;text-wrap:pretty}',
  '#twin-start-screen .ss-moment{font-variant-numeric:tabular-nums;max-width:88vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* 悬停只给真鼠标；动效只走位移与透明 */
  '@media (hover:hover){.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover{transform:translateY(-1px)}table.pl tbody tr:hover td,table.tbl tbody tr:hover td{background:rgba(217,164,91,.10)}.rankRow:hover,.todoRow:hover,.qcare325-row:hover{background:rgba(217,164,91,.08)}}',
  '@media (hover:none){.tstat:hover,.tbtn:hover,#rail button:hover,#districts button:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.actBtn:hover:not(:disabled),.imm-opt:hover:not(:disabled),.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.d3-swatch:hover,.hd3-swatch:hover{transform:none}}',
  '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.tstat:hover,.miniCard:hover,.dept:hover,.camp:hover,.revCard:hover,.kbCard:hover,.d3-card:hover,.d3-tpl:hover,.hd3-card:hover,.actBtn:active:not(:disabled),.tbtn:active,#rail button:active,.wbNav button:active,.d3-btn:active,.hd3-btn:active,.imm-opt:active:not(:disabled){transform:none}.tstat,.tbtn,#rail button,#districts button,#mapTools button,.miniCard,.dept,.camp,.revCard,.kbCard,.actBtn,.imm-opt,.d3-btn,.hd3-btn,.d3-tab,.hd3-tab,.d3-card,.d3-tpl,.hd3-card,.d3-swatch,.hd3-swatch,#toast{transition:none;animation:none}.imm-overlay,#mapTools,.d3-bottom,.hd3-bottom,.d3-selbar,.hd3-selbar{backdrop-filter:none}}'
].join('\n');
var _uiLayer325Installed = false;
function uiInstallLayer325() {
  if (_uiLayer325Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDeep6Style')) {
      _uiLayer325Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiDeep6Style';
    style.textContent = UI_LAYER325_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiLayer325Installed = true;
  return true;
}
try { uiInstallLayer325(); } catch (e) {}

/* ---------- v2.89 界面手感：账表十字对数格 ----------
 * 纯样式层，只上色、不改字不改数、不绑按键、不落存档键：
 * 钉住一行、只看一列（或按一列排顺序）一起用时，行与列
 * 交汇的那一格最亮、带一圈金边，眼睛顺着钉住的行横过去、
 * 顺着亮着的列竖下来，正好落在要对的那个数上，不用在
 * 两层淡金底里猜哪格是交汇。放开钉子、恢复整表、恢复
 * 原序，金格跟着收起；只钉行或只看列时样子照旧。系统
 * 开了「减少动态」也静止：本块不带动效，直接上色。
 * 本块放在 v2.88 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_CROSS_CSS = [
  'table.pl tbody tr.ui-row-pin td.ui-sort-col,table.pl tr.ui-row-pin>td.ui-sort-col{background:rgba(245,200,107,.26);box-shadow:inset 0 0 0 1px rgba(245,200,107,.55)}',
  'table.pl tbody tr.ui-row-pin td.ui-focus-col,table.pl tr.ui-row-pin>td.ui-focus-col{background:rgba(245,200,107,.34);box-shadow:inset 0 0 0 1px rgba(245,200,107,.75);color:#FFF3D6}',
  'table.pl th.ui-focus-col.ui-sort-asc,table.pl th.ui-focus-col.ui-sort-desc{color:#FFF3D6}'
].join('\n');
var _uiCrossInstalled = false;
function uiInstallCrosshair() {
  if (_uiCrossInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiCrossStyle')) {
      _uiCrossInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiCrossStyle';
    style.textContent = UI_CROSS_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiCrossInstalled = true;
  return true;
}
try { uiInstallCrosshair(); } catch (e) {}

/* ---------- v2.88 界面手感：记住你的排版 ----------
 * 疏密与列宽的遗留收尾：选好的样子会记住，刷新、关掉
 * 再打开，还是你摆的样子。疏密记一档（紧凑/舒展），列
 * 宽按这张表的样子（表头几列写的是什么）加列序记，双
 * 击恢复原样就把记住的宽一并忘掉。两样各记各的、与存
 * 档分开，不动经营数字；记不住的地方（这台机器不让记、
 * 记下的字坏了）就静默回到舒展与原样，不报错、不挡看
 * 账。列宽记下的数再离谱也钳回 56–480 之间摆。左导航
 * 小钮与细金边的提示都明说会记住。减少动态照旧：本块
 * 不添样式、不带动效，疏密与列宽原来的静止规矩不变。
 * 本块放在 v2.87 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。做法是包住疏密、列宽原来的几个动
 * 作：切换/拖动照旧走原路，走完再把样子记下来；恢复
 * 等整页装好后才摆，免得跟原来的初始化抢先后。 */
var UI_PREF_DENSITY_KEY = 'twin_ui_density_v1';
var UI_PREF_COLS_KEY = 'twin_ui_col_widths_v1';
var UI_PREF_GRIP_TITLE = '拖动改这一列的宽，双击恢复原样；拖好的宽会记住，下次打开还是这样';
var _uiPrefInstalled = false;
var _uiPrefRestoring = false; /* 恢复时只摆样子，不回写记下的字 */
var _uiPrefReady = false; /* 恢复过一次后，新挂的细金边提示才换新说法 */
var _uiPrefDragDirty = false; /* 拖着改过宽：松手时才记一次，不逐下写 */
function uiPrefStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage &&
        typeof localStorage.getItem === 'function' &&
        typeof localStorage.setItem === 'function') return localStorage;
  } catch (e) {}
  try {
    if (typeof window !== 'undefined' && window && window.localStorage &&
        typeof window.localStorage.getItem === 'function' &&
        typeof window.localStorage.setItem === 'function') return window.localStorage;
  } catch (e) {}
  return null;
}
function uiPrefPersistDensity(compact) {
  var st = uiPrefStorage();
  if (!st) return false;
  try { st.setItem(UI_PREF_DENSITY_KEY, compact ? 'compact' : 'roomy'); return true; }
  catch (e) { return false; }
}
var UI_PREF_SIG_MAX = 512; /* 表样子再长也不是正经表头拼出来的 */
var UI_PREF_TXT_MAX = 32768; /* 整份记下的字长得离谱就整份回原样 */
/* 记下的列宽逐样验：表样子得是写了字的、列序得是正经
 * 列号、宽得是数；宽钳回 56–480，验不过的样直接丢，
 * 不连累别的表。样子过长、或是 __proto__ 这类怪名字
 * （正经表头拼不出、留着会串到别处）一律丢。 */
function uiPrefSanitizeCols(raw) {
  var out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw).forEach(function (sig) {
    if (!sig || sig.length > UI_PREF_SIG_MAX || Object.keys(out).length >= 40) return;
    if (sig === '__proto__' || sig === 'constructor' || sig === 'prototype') return;
    var cols = raw[sig];
    if (!cols || typeof cols !== 'object' || Array.isArray(cols)) return;
    var clean = {};
    Object.keys(cols).forEach(function (k) {
      var col = Number(k);
      var w = Number(cols[k]);
      if (!isFinite(col) || Math.floor(col) !== col || col < 0 || col >= 64) return;
      if (!isFinite(w)) return;
      clean[col] = uiColClamp(w);
    });
    if (Object.keys(clean).length) out[sig] = clean;
  });
  return out;
}
function uiPrefPersistCols() {
  var st = uiPrefStorage();
  if (!st) return false;
  try {
    var clean = uiPrefSanitizeCols(_uiColWidths);
    if (!Object.keys(clean).length) {
      if (typeof st.removeItem === 'function') st.removeItem(UI_PREF_COLS_KEY);
      else st.setItem(UI_PREF_COLS_KEY, '{}');
    } else st.setItem(UI_PREF_COLS_KEY, JSON.stringify(clean));
    return true;
  } catch (e) { return false; }
}
function uiPrefPaintGrips(table) {
  try {
    var info = uiColTableInfo(table);
    if (!info) return;
    info.heads.forEach(function (th) {
      var grip = uiColGripOf(th);
      if (grip && grip.title !== UI_PREF_GRIP_TITLE) grip.title = UI_PREF_GRIP_TITLE;
    });
  } catch (e) {}
}
/* 把记住的样子摆回来：疏密没记过就不动眼下（免得抢在
 * 人手前头），记坏了回舒展；列宽并进这一页的记性再扫
 * 一遍表摆上，之后新画的表照旧按记性摆。 */
function uiLayoutPrefRestore() {
  var density = null, colTables = 0;
  _uiPrefRestoring = true;
  _uiPrefReady = true;
  try {
    var st = uiPrefStorage();
    var raw = null;
    if (st) { try { raw = st.getItem(UI_PREF_DENSITY_KEY); } catch (e) { raw = null; } }
    if (raw === 'compact' || raw === 'roomy') {
      uiDensityToggle(raw === 'compact');
      density = raw;
    } else if (raw != null && raw !== '') {
      uiDensityToggle(false); /* 记下的字认不出：静默回舒展 */
      density = 'roomy';
    } else {
      density = (typeof uiDensityState === 'function') ? uiDensityState() : 'roomy';
    }
    var saved = {};
    if (st) {
      try {
        var txt = st.getItem(UI_PREF_COLS_KEY);
        if (txt && txt.length <= UI_PREF_TXT_MAX) {
          saved = uiPrefSanitizeCols(JSON.parse(txt));
        }
      } catch (e) { saved = {}; }
    }
    Object.keys(saved).forEach(function (sig) {
      if (!_uiColWidths[sig] && Object.keys(_uiColWidths).length >= 40) return;
      if (!_uiColWidths[sig]) _uiColWidths[sig] = {};
      Object.keys(saved[sig]).forEach(function (col) {
        _uiColWidths[sig][col] = saved[sig][col];
      });
      colTables++;
    });
    try { uiColScan(); } catch (e) {}
    try {
      if (typeof document !== 'undefined' && document &&
          typeof document.querySelectorAll === 'function') {
        var list = document.querySelectorAll('table.pl') || [];
        for (var i = 0; i < list.length; i++) uiPrefPaintGrips(list[i]);
      }
    } catch (e) {}
  } catch (e) {
    if (density == null) density = 'roomy';
  }
  _uiPrefRestoring = false;
  return { density: density, colTables: colTables };
}
function uiInstallLayoutPref() {
  if (_uiPrefInstalled) return false;
  _uiPrefInstalled = true;
  /* 包住原来的动作：样子照旧摆，走完再记；小钮提示明说
   * 会记住。原函数都在本文件里，声明先于执行，包得住。 */
  var origPaintChip = uiDensityPaintChip;
  uiDensityPaintChip = function (chip) {
    origPaintChip(chip);
    if (!chip) return;
    chip.title = _uiDensityCompact
      ? '账表正紧凑着，一屏多看几行；点一下恢复舒展，选好的样子会记住，下次打开还是这样'
      : '点一下把账表收紧，一屏多看几行；再点恢复舒展，选好的样子会记住，下次打开还是这样';
  };
  var origToggle = uiDensityToggle;
  uiDensityToggle = function (force) {
    var r = origToggle(force);
    if (r != null && !_uiPrefRestoring) uiPrefPersistDensity(r === 'density-compact');
    return r;
  };
  var origColApply = uiColApply;
  uiColApply = function (table, col, width) {
    /* 样子真变了才记：重画/扫描把记住的宽摆回去、或同一个
     * 宽再摆一遍，都不重复写记事本；拖着的时候先不写，
     * 松手那一下记最后的样子（逐个 mousemove 写会拖慢手感）。 */
    var before = null;
    try { before = JSON.stringify(uiPrefSanitizeCols(_uiColWidths)); } catch (e) {}
    var r = origColApply(table, col, width);
    if (r != null) {
      if (_uiPrefReady) uiPrefPaintGrips(table);
      var changed = true;
      try {
        changed = before !== JSON.stringify(uiPrefSanitizeCols(_uiColWidths));
      } catch (e) {}
      if (changed && !_uiPrefRestoring) {
        if (typeof _uiColDrag !== 'undefined' && _uiColDrag) _uiPrefDragDirty = true;
        else uiPrefPersistCols();
      }
    }
    return r;
  };
  var origColOnUp = uiColOnUp;
  uiColOnUp = function () {
    var r = origColOnUp();
    if (r != null && _uiPrefDragDirty) {
      _uiPrefDragDirty = false;
      if (!_uiPrefRestoring) uiPrefPersistCols();
    }
    return r;
  };
  var origColMark = uiColMark;
  uiColMark = function (table) {
    var n = origColMark(table);
    if (_uiPrefReady) uiPrefPaintGrips(table);
    return n;
  };
  /* 恢复等整页装好：还在装就等装好那一下，已经装好就
   * 排到这一轮末尾——疏密小钮、列宽记性都已就位再摆。 */
  try {
    if (typeof document !== 'undefined' && document &&
        document.readyState === 'loading' &&
        typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', function () { uiLayoutPrefRestore(); });
    } else if (typeof setTimeout === 'function') {
      setTimeout(function () { uiLayoutPrefRestore(); }, 0);
    }
  } catch (e) {}
  return true;
}
try { uiInstallLayoutPref(); } catch (e) {}

/* ---------- v2.87 界面手感：账表钉住这一行 ----------
 * 纯排版层，只上色、不改字不改数、不绑按键：账目、门店
 * 这类表，每行头一格添一颗小钉钮，点一下就把这一行钉住
 * ——整行亮金底、左边一道金边，横着对这一家的数，眼睛
 * 离开一会儿回来也不怕看串行；点别的行的小钉钮换一行
 * 钉，再点同一颗放开。一张表同时只钉一行，两张表互不
 * 沾；排顺序时钉跟着这一行走，只看这一列照常，两样一
 * 起用正好十字对数。钉只记在这一行上，换页重画、刷新
 * 页面都放开，这是看账的习惯，不进存档。点小钉钮不顺
 * 带点中这一行（免得跳去别处），点行里别的钮、点标题
 * 排顺序、拖细金边改列宽、疏密切换照常。系统开了「减
 * 少动态」就直接上色、不带过渡。
 * 本块放在 v2.86 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_PIN_CSS = [
  'table.pl td .ui-pin-btn{display:inline-block;margin-right:6px;width:16px;height:16px;line-height:15px;text-align:center;border:1px solid rgba(245,200,107,.3);border-radius:50%;color:rgba(245,200,107,.45);font-size:9px;cursor:pointer;vertical-align:middle;transition:color .15s ease,background .15s ease,border-color .15s ease}',
  'table.pl td .ui-pin-btn::before{content:"◆"}',
  'table.pl td .ui-pin-btn:hover{color:#F5C86B;border-color:rgba(245,200,107,.8);background:rgba(232,137,12,.16)}',
  'table.pl td .ui-pin-btn.ui-pin-on{background:#F5C86B;border-color:#F5C86B;color:#2A1D05}',
  'table.pl tbody tr.ui-row-pin td,table.pl tr.ui-row-pin>td{background:rgba(245,200,107,.17)}',
  'table.pl tbody tr.ui-row-pin td:first-child,table.pl tr.ui-row-pin>td:first-child{box-shadow:inset 3px 0 0 #F5C86B}',
  'table.pl tr.ui-row-pin td{transition:background .15s ease}',
  '@media (prefers-reduced-motion:reduce){table.pl td .ui-pin-btn,table.pl tr.ui-row-pin td{transition:none}}'
].join('\n');
var UI_PIN_TITLES = ['钉住这一行', '这一行钉住了，再点放开'];
function uiPinTag(el) {
  return el && el.tagName ? String(el.tagName).toUpperCase() : '';
}
function uiPinHasCls(el, name) {
  return (' ' + String((el && el.className) || '') + ' ').indexOf(' ' + name + ' ') >= 0;
}
function uiPinCells(row) {
  var out = [], kids = (row && row.children) || [];
  for (var i = 0; i < kids.length; i++) {
    var t = uiPinTag(kids[i]);
    if (t === 'TD' || t === 'TH') out.push(kids[i]);
  }
  return out;
}
function uiPinSpan(cell) {
  var v = cell && cell.colSpan;
  if (v == null && cell && cell.getAttribute) v = cell.getAttribute('colspan');
  v = parseInt(v, 10);
  return isFinite(v) && v > 0 ? v : 1;
}
function uiPinBtnOf(row) {
  var cells = uiPinCells(row);
  if (!cells.length) return null;
  var kids = cells[0].children || [];
  for (var i = 0; i < kids.length; i++) {
    if (uiPinHasCls(kids[i], 'ui-pin-btn')) return kids[i];
  }
  return null;
}
/* 拆一张表，挑出能钉的行：有表头、格数跟表头对得上、
 * 没跨列、头一格写了字且里面没有按钮/输入框这类自己
 * 能点的东西。合计行、跨列的空态行、形状对不上的行
 * 就跳过这一行，不挡整张表——钉是一行一行的事。 */
function uiPinTableInfo(table) {
  if (!table || uiPinTag(table) !== 'TABLE' || !uiPinHasCls(table, 'pl')) return null;
  var trs = [];
  (function walk(node, isRoot) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      var t = uiPinTag(kids[i]);
      if (t === 'TABLE' && !isRoot) continue;
      if (t === 'TR') trs.push(kids[i]);
      walk(kids[i], false);
    }
  })(table, true);
  var head = null, heads = [], rows = [];
  for (var i = 0; i < trs.length; i++) {
    var cells = uiPinCells(trs[i]);
    if (!head) {
      if (cells.some(function (c) { return uiPinTag(c) === 'TH'; })) {
        head = trs[i]; heads = cells;
      }
      continue;
    }
    if (!cells.length || cells.length !== heads.length) continue;
    if (cells.some(function (c) { return uiPinTag(c) !== 'TD' || uiPinSpan(c) > 1; })) continue;
    var first = String(cells[0].textContent || '').trim();
    if (!first) continue;
    if (uiPinHasCls(trs[i], 'tot') || uiPinHasCls(trs[i], 'total') ||
        /^(已入账合计|合计|总计|小计)/.test(first)) continue;
    var bad = false;
    (function walk2(node) {
      var kids = (node && node.children) || [];
      for (var j = 0; j < kids.length; j++) {
        if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(uiPinTag(kids[j]))) bad = true;
        walk2(kids[j]);
      }
    })(cells[0]);
    if (bad) continue;
    rows.push(trs[i]);
  }
  if (!head || heads.length < 2 || !rows.length) return null;
  return { head: head, heads: heads, rows: rows };
}
/* 按眼下钉的是哪一行上色：一张表同时只钉一行，别的行
 * 全放开；没钉就全收起。只挂记号，格子里的字与数一
 * 个不动。 */
function uiPinPaint(table, info, pinnedRow) {
  info.rows.forEach(function (r) {
    var on = r === pinnedRow;
    if (r.classList) {
      if (on) r.classList.add('ui-row-pin');
      else r.classList.remove('ui-row-pin');
    }
    var btn = uiPinBtnOf(r);
    if (!btn) return;
    if (btn.classList) {
      if (on) btn.classList.add('ui-pin-on');
      else btn.classList.remove('ui-pin-on');
    }
    btn.title = on ? UI_PIN_TITLES[1] : UI_PIN_TITLES[0];
  });
  return pinnedRow ? info.rows.indexOf(pinnedRow) : -1;
}
/* 点一颗小钉钮：没钉就钉这一行，钉着这一行就放开，
 * 钉着别的行就换过来。 */
function uiPinDo(table, row) {
  var info = uiPinTableInfo(table);
  if (!info || info.rows.indexOf(row) < 0) return null;
  var was = uiPinHasCls(row, 'ui-row-pin');
  var at = uiPinPaint(table, info, was ? null : row);
  return at < 0 ? 'pin-off' : 'pin-row-' + at;
}
/* 给能钉的行挂小钉钮；已经挂好的不动，眼下钉着的那一
 * 行也不动（排过顺序、新添了行也跟得上）。 */
function uiPinMark(table) {
  var info = uiPinTableInfo(table);
  if (!info) return 0;
  var added = 0;
  info.rows.forEach(function (r) {
    if (uiPinBtnOf(r)) return;
    if (typeof document === 'undefined' || !document ||
        typeof document.createElement !== 'function') return;
    var cell = uiPinCells(r)[0];
    if (!cell || !cell.insertBefore || !cell.firstChild && !cell.appendChild) return;
    var btn = document.createElement('span');
    btn.className = 'ui-pin-btn';
    btn.title = UI_PIN_TITLES[0];
    if (btn.setAttribute) btn.setAttribute('aria-label', UI_PIN_TITLES[0]);
    if (cell.insertBefore && cell.firstChild) cell.insertBefore(btn, cell.firstChild);
    else if (cell.appendChild) cell.appendChild(btn);
    else return;
    added++;
  });
  return added;
}
function uiPinScan() {
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('table.pl') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) n += uiPinMark(list[i]);
  return n;
}
var _uiPinScanTimer = null;
function uiPinSchedule() {
  if (_uiPinScanTimer != null) return;
  try {
    _uiPinScanTimer = setTimeout(function () {
      _uiPinScanTimer = null;
      uiPinScan();
    }, 120);
  } catch (e) { uiPinScan(); }
}
/* 从小钉钮往上找它在哪一行、哪张表；找不着就不管。 */
function uiPinLocate(node) {
  var btn = null, row = null, table = null, guard = 0;
  while (node && guard++ < 30) {
    if (uiPinHasCls(node, 'ui-pin-btn')) btn = node;
    else if (!row && uiPinTag(node) === 'TR') row = node;
    else if (uiPinTag(node) === 'TABLE') { table = node; break; }
    node = node.parentNode;
  }
  if (!btn || !row || !table) return null;
  var info = uiPinTableInfo(table);
  if (!info || info.rows.indexOf(row) < 0) return null;
  return { btn: btn, row: row, table: table };
}
/* 点在小钉钮上才钉这一行，并拦下这一下，免得顺带点中
 * 这一行跳去别处；点格子、点标题一律放行照常。 */
function uiPinOnClick(e) {
  var at = uiPinLocate(e && e.target);
  if (!at) return null;
  if (e.stopPropagation) e.stopPropagation();
  if (e.preventDefault) e.preventDefault();
  return uiPinDo(at.table, at.row);
}
var _uiPinInstalled = false;
function uiInstallPinRow() {
  if (_uiPinInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiPinStyle')) {
      _uiPinInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiPinStyle';
    style.textContent = UI_PIN_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiPinInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('click', uiPinOnClick, true);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', uiPinSchedule);
      }
    }
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiPinSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try { uiPinScan(); } catch (e) {}
  return true;
}
try { uiInstallPinRow(); } catch (e) {}

/* ---------- v2.86 界面手感：账表只看这一列 ----------
 * 纯排版层，只明暗、不改字不改数、不绑按键：账目、门店这类
 * 表，每列标题旁添一颗小圆钮，点一下就只看这一列——这一列
 * 亮金底，别的列淡下去，横着对一列数不被旁边的数晃眼；点
 * 别的列的小圆钮换一列看，再点同一颗恢复整表。只记在这一
 * 张表上，换页重画、刷新页面都回到整表，这是看账的习惯，
 * 不进存档。点小圆钮不排顺序，点标题排顺序、拖细金边改列
 * 宽、疏密切换照常。系统开了「减少动态」就直接明暗、不带
 * 过渡。
 * 本块放在 v2.84 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_FOCUS_CSS = [
  'table.pl th .ui-focus-eye{display:inline-block;margin-left:6px;width:16px;height:16px;line-height:15px;text-align:center;border:1px solid rgba(245,200,107,.35);border-radius:50%;color:rgba(245,200,107,.55);font-size:10px;cursor:pointer;vertical-align:middle;transition:color .15s ease,background .15s ease,border-color .15s ease}',
  'table.pl th .ui-focus-eye::before{content:"◎"}',
  'table.pl th .ui-focus-eye:hover{color:#F5C86B;border-color:rgba(245,200,107,.8);background:rgba(232,137,12,.16)}',
  'table.pl th .ui-focus-eye.ui-focus-on{background:#F5C86B;border-color:#F5C86B;color:#2A1D05}',
  'table.pl th.ui-focus-col{color:#F5C86B}',
  'table.pl td.ui-focus-col{background:rgba(245,200,107,.12)}',
  'table.pl td.ui-focus-dim{opacity:.3}',
  'table.pl th.ui-focus-dim{color:rgba(210,220,235,.38)}',
  'table.pl td.ui-focus-col,table.pl td.ui-focus-dim{transition:opacity .15s ease}',
  '@media (prefers-reduced-motion:reduce){table.pl th .ui-focus-eye,table.pl td.ui-focus-col,table.pl td.ui-focus-dim{transition:none}}'
].join('\n');
var UI_FOCUS_TITLES = ['只看这一列', '正在只看这一列，再点恢复整表'];
var _uiFocusState = (typeof WeakMap === 'function') ? new WeakMap() : null;
function uiFocusTag(el) {
  return el && el.tagName ? String(el.tagName).toUpperCase() : '';
}
function uiFocusHasCls(el, name) {
  return (' ' + String((el && el.className) || '') + ' ').indexOf(' ' + name + ' ') >= 0;
}
function uiFocusCells(row) {
  var out = [], kids = (row && row.children) || [];
  for (var i = 0; i < kids.length; i++) {
    var t = uiFocusTag(kids[i]);
    if (t === 'TD' || t === 'TH') out.push(kids[i]);
  }
  return out;
}
function uiFocusSpan(cell) {
  var v = cell && cell.colSpan;
  if (v == null && cell && cell.getAttribute) v = cell.getAttribute('colspan');
  v = parseInt(v, 10);
  return isFinite(v) && v > 0 ? v : 1;
}
/* 拆一张表：表头行与形状对得上的数据行。有一行对不上
 * （跨列的空态行之类）就整表不挂，宁可不看不可看乱。
 * 合计行同排序口径豁免：格数对得上就跟着明暗，对不上
 * 就原样留着，不挡整表。 */
function uiFocusTableInfo(table) {
  if (!table || uiFocusTag(table) !== 'TABLE' || !uiFocusHasCls(table, 'pl')) return null;
  var trs = [];
  (function walk(node, isRoot) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      var t = uiFocusTag(kids[i]);
      if (t === 'TABLE' && !isRoot) continue;
      if (t === 'TR') trs.push(kids[i]);
      walk(kids[i], false);
    }
  })(table, true);
  var head = null, heads = [], rows = [], pinned = [];
  for (var i = 0; i < trs.length; i++) {
    var cells = uiFocusCells(trs[i]);
    if (!head) {
      if (cells.some(function (c) { return uiFocusTag(c) === 'TH'; })) {
        head = trs[i]; heads = cells;
      }
      continue;
    }
    if (!cells.length) continue;
    var first = String(cells[0].textContent || '').trim();
    if (uiFocusHasCls(trs[i], 'tot') || uiFocusHasCls(trs[i], 'total') ||
        /^(已入账合计|合计|总计|小计)/.test(first)) { pinned.push(trs[i]); continue; }
    if (cells.length !== heads.length) return null;
    for (var j = 0; j < cells.length; j++) {
      if (uiFocusSpan(cells[j]) > 1) return null;
    }
    rows.push(trs[i]);
  }
  if (!head || heads.length < 2 || !rows.length) return null;
  return { head: head, heads: heads, rows: rows, pinned: pinned };
}
/* 哪些列能只看：标题写了字、没跨列、里面没有按钮/输入框
 * 这类自己能点的东西。小圆钮是空字，不改标题原话，也不
 * 挡点标题排顺序、拖细金边改列宽。 */
function uiFocusEligibleTh(th, info) {
  if (!th || uiFocusTag(th) !== 'TH' || !info) return false;
  if (info.heads.indexOf(th) < 0) return false;
  if (!String(th.textContent || '').trim()) return false;
  if (uiFocusSpan(th) > 1) return false;
  var bad = false;
  (function walk(node) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(uiFocusTag(kids[i]))) bad = true;
      walk(kids[i]);
    }
  })(th);
  return !bad;
}
function uiFocusEyeOf(th) {
  var kids = (th && th.children) || [];
  for (var i = 0; i < kids.length; i++) {
    if (uiFocusHasCls(kids[i], 'ui-focus-eye')) return kids[i];
  }
  return null;
}
function uiFocusGetState(table) {
  var st = _uiFocusState ? _uiFocusState.get(table) : table._uiFocusState;
  if (!st) {
    st = { col: -1 };
    if (_uiFocusState) _uiFocusState.set(table, st); else table._uiFocusState = st;
  }
  return st;
}
/* 按眼下只看哪一列摆明暗：那一列亮金底，别的列淡下去；
 * 没在只看就全收起。只挂记号，格子里的字与数一个不动。 */
function uiFocusPaint(table, info) {
  var col = uiFocusGetState(table).col;
  if (col >= info.heads.length) col = -1;
  var paintRow = function (r) {
    uiFocusCells(r).forEach(function (cell, ci) {
      if (!cell.classList) return;
      if (col < 0) {
        cell.classList.remove('ui-focus-col');
        cell.classList.remove('ui-focus-dim');
      } else if (ci === col) {
        cell.classList.add('ui-focus-col');
        cell.classList.remove('ui-focus-dim');
      } else {
        cell.classList.remove('ui-focus-col');
        cell.classList.add('ui-focus-dim');
      }
    });
  };
  paintRow(info.head);
  info.rows.forEach(paintRow);
  info.pinned.forEach(function (r) {
    if (uiFocusCells(r).length === info.heads.length) paintRow(r);
  });
  info.heads.forEach(function (th, ci) {
    var eye = uiFocusEyeOf(th);
    if (!eye) return;
    if (eye.classList) {
      if (ci === col) eye.classList.add('ui-focus-on');
      else eye.classList.remove('ui-focus-on');
    }
    eye.title = ci === col ? UI_FOCUS_TITLES[1] : UI_FOCUS_TITLES[0];
  });
  return col;
}
/* 点一颗小圆钮：没在看就只看这一列，看着这一列就恢复
 * 整表，看着别的列就换过来。 */
function uiFocusDo(table, col) {
  var info = uiFocusTableInfo(table);
  if (!info || col < 0 || col >= info.heads.length) return null;
  if (!uiFocusEligibleTh(info.heads[col], info)) return null;
  var st = uiFocusGetState(table);
  st.col = st.col === col ? -1 : col;
  uiFocusPaint(table, info);
  return st.col < 0 ? 'focus-off' : 'focus-col-' + st.col;
}
/* 给能看的列挂小圆钮，并按眼下只看的那一列摆明暗（排过
 * 顺序、新添了行也跟得上）；已经挂好的不动。 */
function uiFocusMark(table) {
  var info = uiFocusTableInfo(table);
  if (!info) return 0;
  var added = 0;
  info.heads.forEach(function (th) {
    if (!uiFocusEligibleTh(th, info) || uiFocusEyeOf(th)) return;
    if (typeof document === 'undefined' || !document ||
        typeof document.createElement !== 'function' || !th.appendChild) return;
    var eye = document.createElement('span');
    eye.className = 'ui-focus-eye';
    eye.title = UI_FOCUS_TITLES[0];
    if (eye.setAttribute) eye.setAttribute('aria-label', UI_FOCUS_TITLES[0]);
    th.appendChild(eye);
    added++;
  });
  if (uiFocusGetState(table).col >= 0) uiFocusPaint(table, info);
  return added;
}
function uiFocusScan() {
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('table.pl') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) n += uiFocusMark(list[i]);
  return n;
}
var _uiFocusScanTimer = null;
function uiFocusSchedule() {
  if (_uiFocusScanTimer != null) return;
  try {
    _uiFocusScanTimer = setTimeout(function () {
      _uiFocusScanTimer = null;
      uiFocusScan();
    }, 120);
  } catch (e) { uiFocusScan(); }
}
/* 从小圆钮往上找它在哪一列、哪张表；找不着就不管。 */
function uiFocusLocate(node) {
  var eye = null, th = null, table = null, guard = 0;
  while (node && guard++ < 30) {
    if (uiFocusHasCls(node, 'ui-focus-eye')) eye = node;
    else if (!th && uiFocusTag(node) === 'TH') th = node;
    else if (uiFocusTag(node) === 'TABLE') { table = node; break; }
    node = node.parentNode;
  }
  if (!eye || !th || !table) return null;
  var info = uiFocusTableInfo(table);
  if (!info || !uiFocusEligibleTh(th, info)) return null;
  return { eye: eye, th: th, table: table, col: info.heads.indexOf(th) };
}
/* 点在小圆钮上才只看这一列，并拦下这一下，免得顺带把
 * 顺序也排了；点标题、点数据行一律放行照常。 */
function uiFocusOnClick(e) {
  var at = uiFocusLocate(e && e.target);
  if (!at) return null;
  if (e.stopPropagation) e.stopPropagation();
  if (e.preventDefault) e.preventDefault();
  return uiFocusDo(at.table, at.col);
}
var _uiFocusInstalled = false;
function uiInstallFocusCol() {
  if (_uiFocusInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiFocusStyle')) {
      _uiFocusInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiFocusStyle';
    style.textContent = UI_FOCUS_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiFocusInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('click', uiFocusOnClick, true);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', uiFocusSchedule);
      }
    }
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiFocusSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try { uiFocusScan(); } catch (e) {}
  return true;
}
try { uiInstallFocusCol(); } catch (e) {}

/* ---------- v2.84 界面手感：账表列宽拖一拖 ----------
 * 纯排版层，只改列宽、不改字不改数、不绑按键：
 * 账目、门店这类表，表头右边添一道细金边，鼠标按住左右拖，
 * 这一列就跟着宽窄走——店名太长看不全就拉宽，钱那列太占地方
 * 就收窄；双击细金边恢复原样。拖过的宽窄只记在这一页里，
 * 同一张表换页回来、重画一遍还按你拖的样子摆；刷新页面就
 * 回到原样，这是看账的习惯，不进存档。拖的时候不触发点表头
 * 排顺序，排序、疏密、表头粘住照常。系统开了「减少动态」
 * 金边静止变色、不带过渡。
 * 本块放在 v2.83 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_COL_CSS = [
  'table.pl th .ui-col-grip{position:absolute;top:0;right:-4px;width:9px;height:100%;cursor:col-resize;z-index:6}',
  'table.pl th .ui-col-grip::after{content:"";position:absolute;top:22%;right:4px;width:2px;height:56%;border-radius:2px;background:rgba(245,200,107,0);transition:background .15s ease}',
  'table.pl th:hover .ui-col-grip::after{background:rgba(245,200,107,.45)}',
  'table.pl th .ui-col-grip:hover::after,table.pl th .ui-col-grip.ui-col-dragging::after{background:#F5C86B}',
  'table.pl .ui-col-sized{box-sizing:border-box}',
  'body.ui-col-resizing{cursor:col-resize;user-select:none}',
  '@media (prefers-reduced-motion:reduce){table.pl th .ui-col-grip::after{transition:none}}'
].join('\n');
var UI_COL_MIN = 56; /* 再窄钱数就挤成一团了 */
var UI_COL_MAX = 480; /* 再宽一列占掉大半张表 */
var _uiColWidths = {}; /* 表头样子 -> {列号: 宽}，只活在这一页 */
var _uiColDrag = null;
var _uiColSuppressUntil = 0; /* 拖完松手那一下 click 的抑制截止时刻 */
var _uiColSuppressTable = null; /* 抑制只认刚拖过的那张表 */
function uiColTag(el) {
  return el && el.tagName ? String(el.tagName).toUpperCase() : '';
}
function uiColHasCls(el, name) {
  return (' ' + String((el && el.className) || '') + ' ').indexOf(' ' + name + ' ') >= 0;
}
function uiColCells(row) {
  var out = [], kids = (row && row.children) || [];
  for (var i = 0; i < kids.length; i++) {
    var t = uiColTag(kids[i]);
    if (t === 'TD' || t === 'TH') out.push(kids[i]);
  }
  return out;
}
function uiColSpan(cell) {
  var v = cell && cell.colSpan;
  if (v == null && cell && cell.getAttribute) v = cell.getAttribute('colspan');
  v = parseInt(v, 10);
  return isFinite(v) && v > 0 ? v : 1;
}
/* 拆一张表：表头行与形状对得上的数据行。有一行对不上
 * （跨列的空态行之类）就整表不挂，宁可不拖不可拖乱。 */
function uiColTableInfo(table) {
  if (!table || uiColTag(table) !== 'TABLE' || !uiColHasCls(table, 'pl')) return null;
  var trs = [];
  (function walk(node, isRoot) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      var t = uiColTag(kids[i]);
      if (t === 'TABLE' && !isRoot) continue;
      if (t === 'TR') trs.push(kids[i]);
      walk(kids[i], false);
    }
  })(table, true);
  var head = null, heads = [], rows = [];
  for (var i = 0; i < trs.length; i++) {
    var cells = uiColCells(trs[i]);
    if (!head) {
      if (cells.some(function (c) { return uiColTag(c) === 'TH'; })) {
        head = trs[i]; heads = cells;
      }
      continue;
    }
    if (!cells.length) continue;
    /* 合计行常跨列写总数，同排序口径豁免：不挡整表挂金边，
     * 摆宽窄时也不动它；别的跨列行（空态之类）照旧整表不挂。 */
    var first = String(cells[0].textContent || '').trim();
    if (uiColHasCls(trs[i], 'tot') || uiColHasCls(trs[i], 'total') ||
        /^(已入账合计|合计|总计|小计)/.test(first)) continue;
    if (cells.length !== heads.length) return null;
    for (var j = 0; j < cells.length; j++) {
      if (uiColSpan(cells[j]) > 1) return null;
    }
    rows.push(trs[i]);
  }
  if (!head || heads.length < 2 || !rows.length) return null;
  return { head: head, heads: heads, rows: rows };
}
/* 哪些列能拖：表头写了字、没跨列、里面没有按钮/输入框这类
 * 自己能点的东西。细金边本身是空字，不改表头原话。 */
function uiColEligibleTh(th, info) {
  if (!th || uiColTag(th) !== 'TH' || !info) return false;
  if (info.heads.indexOf(th) < 0) return false;
  if (!String(th.textContent || '').trim()) return false;
  if (uiColSpan(th) > 1) return false;
  var bad = false;
  (function walk(node) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(uiColTag(kids[i]))) bad = true;
      walk(kids[i]);
    }
  })(th);
  return !bad;
}
function uiColGripOf(th) {
  var kids = (th && th.children) || [];
  for (var i = 0; i < kids.length; i++) {
    if (uiColHasCls(kids[i], 'ui-col-grip')) return kids[i];
  }
  return null;
}
/* 这张表的样子：表头几列写的是什么，换页回来还是它就认得。
 * 表头里的数字不算样子（营收（12月）换到 1 月还是同一张表），
 * 免得换月就把拖过的宽窄丢了。 */
function uiColSig(info) {
  return info.heads.map(function (th) {
    return String(th.textContent || '').replace(/\d+/g, '').replace(/\s+/g, ' ').trim();
  }).join('\u0001');
}
function uiColClamp(w) {
  w = Math.round(+w || 0);
  return w < UI_COL_MIN ? UI_COL_MIN : (w > UI_COL_MAX ? UI_COL_MAX : w);
}
/* 把一列摆成某个宽窄（width 给空就恢复原样）；只动样子，
 * 格子里的字与数一个不动。 */
function uiColApply(table, col, width) {
  var info = uiColTableInfo(table);
  if (!info || col < 0 || col >= info.heads.length) return null;
  var px = width == null ? null : uiColClamp(width);
  var cells = [info.heads[col]].concat(info.rows.map(function (r) {
    return uiColCells(r)[col];
  }));
  cells.forEach(function (cell) {
    if (!cell || !cell.style) return;
    cell.style.width = px == null ? '' : px + 'px';
    cell.style.minWidth = px == null ? '' : px + 'px';
    cell.style.maxWidth = px == null ? '' : px + 'px';
    if (cell.classList) {
      if (px == null) cell.classList.remove('ui-col-sized');
      else cell.classList.add('ui-col-sized');
    }
  });
  var sig = uiColSig(info);
  if (px == null) {
    if (_uiColWidths[sig]) {
      delete _uiColWidths[sig][col];
      if (!Object.keys(_uiColWidths[sig]).length) delete _uiColWidths[sig];
    }
    return 'col-reset';
  }
  if (!_uiColWidths[sig]) {
    var sigs = Object.keys(_uiColWidths);
    if (sigs.length >= 40) delete _uiColWidths[sigs[0]]; /* 记太多就忘最早的 */
    _uiColWidths[sig] = {};
  }
  _uiColWidths[sig][col] = px;
  return 'col-width-' + px;
}
/* 给能拖的列挂细金边，并把这一页里拖过的宽窄摆回去；
 * 已经挂好的不动，免得页面一动就反复改。 */
function uiColMark(table) {
  var info = uiColTableInfo(table);
  if (!info) return 0;
  var added = 0;
  info.heads.forEach(function (th) {
    if (!uiColEligibleTh(th, info) || uiColGripOf(th)) return;
    if (typeof document === 'undefined' || !document ||
        typeof document.createElement !== 'function' || !th.appendChild) return;
    var grip = document.createElement('span');
    grip.className = 'ui-col-grip';
    grip.title = '拖动改这一列的宽，双击恢复原样';
    if (grip.setAttribute) grip.setAttribute('aria-hidden', 'true');
    th.appendChild(grip);
    added++;
  });
  var saved = _uiColWidths[uiColSig(info)];
  if (saved) {
    Object.keys(saved).forEach(function (col) {
      uiColApply(table, +col, saved[col]);
    });
  }
  return added;
}
function uiColScan() {
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('table.pl') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) n += uiColMark(list[i]);
  return n;
}
var _uiColScanTimer = null;
function uiColSchedule() {
  if (_uiColScanTimer != null) return;
  try {
    _uiColScanTimer = setTimeout(function () {
      _uiColScanTimer = null;
      uiColScan();
    }, 120);
  } catch (e) { uiColScan(); }
}
/* 从细金边往上找它在哪一列、哪张表；找不着就不管。 */
function uiColLocate(node) {
  var grip = null, th = null, table = null, guard = 0;
  while (node && guard++ < 30) {
    if (uiColHasCls(node, 'ui-col-grip')) grip = node;
    else if (!th && uiColTag(node) === 'TH') th = node;
    else if (uiColTag(node) === 'TABLE') { table = node; break; }
    node = node.parentNode;
  }
  if (!grip || !th || !table) return null;
  var info = uiColTableInfo(table);
  if (!info || !uiColEligibleTh(th, info)) return null;
  return { grip: grip, th: th, table: table, col: info.heads.indexOf(th) };
}
function uiColOnDown(e) {
  if (!e || (e.button != null && e.button !== 0)) return null;
  var at = uiColLocate(e.target);
  if (!at) return null;
  var startW = +at.th.offsetWidth ||
    parseInt(at.th.style && at.th.style.width, 10) || 140;
  _uiColDrag = {
    table: at.table, col: at.col, grip: at.grip,
    startX: +e.clientX || 0, startW: startW, moved: false
  };
  if (at.grip.classList) at.grip.classList.add('ui-col-dragging');
  try {
    if (document.body && document.body.classList) {
      document.body.classList.add('ui-col-resizing');
    }
  } catch (err) {}
  if (e.preventDefault) e.preventDefault(); /* 拖的时候不选中表里的字 */
  return 'col-drag-start';
}
function uiColOnMove(e) {
  if (!_uiColDrag || !e) return null;
  /* 在窗外松了手、鼠标移回来时左键已经不在了：只收尾，
   * 不再跟着鼠标改列宽（松手那一下没送到页面）。 */
  if (e.buttons != null && !(e.buttons & 1)) {
    _uiColDrag.lost = true;
    return uiColOnUp();
  }
  var dx = (+e.clientX || 0) - _uiColDrag.startX;
  if (Math.abs(dx) > 2) _uiColDrag.moved = true;
  return uiColApply(_uiColDrag.table, _uiColDrag.col, _uiColDrag.startW + dx);
}
function uiColOnUp() {
  if (!_uiColDrag) return null;
  var moved = _uiColDrag.moved;
  /* 真拖动过、又是在页内松的手：紧接着那一下 click 不算点
   * 表头。收窄时 click 落在表头格上（按下与松开的共同祖先），
   * 不在细金边内，只认细金边会漏、误触发排顺序。窗外丢了
   * 松手的收尾没有 click 跟着，不抑制下一次真点击。 */
  if (moved && !_uiColDrag.lost) {
    _uiColSuppressUntil = Date.now() + 350;
    _uiColSuppressTable = _uiColDrag.table;
  }
  if (_uiColDrag.grip && _uiColDrag.grip.classList) {
    _uiColDrag.grip.classList.remove('ui-col-dragging');
  }
  _uiColDrag = null;
  try {
    if (document.body && document.body.classList) {
      document.body.classList.remove('ui-col-resizing');
    }
  } catch (err) {}
  return moved ? 'col-drag-end' : 'col-drag-none';
}
/* 窗口失焦（切走/弹窗抢走）时拖拽一并收尾，光标与选字状态
 * 不卡在页面上。 */
function uiColOnBlur() {
  if (!_uiColDrag) return null;
  _uiColDrag.lost = true;
  return uiColOnUp();
}
/* 拖完松手那一下、或点在细金边上，不算点表头排顺序。 */
function uiColOnClick(e) {
  var node = e && e.target, guard = 0, table = null, onGrip = false;
  while (node && guard++ < 30) {
    if (uiColHasCls(node, 'ui-col-grip')) onGrip = true;
    else if (uiColTag(node) === 'TABLE') { table = node; break; }
    node = node.parentNode;
  }
  if (onGrip) {
    if (e.stopPropagation) e.stopPropagation();
    if (e.preventDefault) e.preventDefault();
    return 'col-click-block';
  }
  if (_uiColSuppressTable && Date.now() <= _uiColSuppressUntil) {
    if (table && table === _uiColSuppressTable) {
      _uiColSuppressUntil = 0;
      _uiColSuppressTable = null;
      if (e.stopPropagation) e.stopPropagation();
      if (e.preventDefault) e.preventDefault();
      return 'col-click-block';
    }
    return null; /* 别的表的点击不误伤，抑制留给拖完那一下 */
  }
  _uiColSuppressUntil = 0;
  _uiColSuppressTable = null;
  return null;
}
function uiColOnDblClick(e) {
  var at = uiColLocate(e && e.target);
  if (!at) return null;
  if (e.stopPropagation) e.stopPropagation();
  if (e.preventDefault) e.preventDefault();
  return uiColApply(at.table, at.col, null);
}
var _uiColInstalled = false;
function uiInstallColResize() {
  if (_uiColInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiColStyle')) {
      _uiColInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiColStyle';
    style.textContent = UI_COL_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiColInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('mousedown', uiColOnDown, true);
      document.addEventListener('mousemove', uiColOnMove, true);
      document.addEventListener('mouseup', uiColOnUp, true);
      document.addEventListener('click', uiColOnClick, true);
      document.addEventListener('dblclick', uiColOnDblClick, true);
      if (typeof window !== 'undefined' && window &&
          typeof window.addEventListener === 'function') {
        window.addEventListener('blur', uiColOnBlur);
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', uiColSchedule);
      }
    }
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiColSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try { uiColScan(); } catch (e) {}
  return true;
}
try { uiInstallColResize(); } catch (e) {}

/* ---------- v2.83 界面手感：账表疏密一键切换 ----------
 * 纯排版层，只收放行距、不改字不改数、不落存档键、不绑按键：
 * 左导航添一颗「疏密」小钮，点一下账目、门店这类表行距收紧、
 * 字略小，一屏多看几行，钮上亮起写着「紧凑」；再点一下恢复
 * 舒展。只给页面挂/摘一个记号，表里每一行、每一个数原地不
 * 动，排序与表头粘住照常。刷新页面回到舒展——这是看账的
 * 习惯，不进存档。系统开了「减少动态」就直接变、不带过渡。 */
var UI_DENSITY_CSS = [
  '#rail button.uiDensityChip{margin-top:6px;border:1px dashed rgba(245,200,107,.35);color:#FFD98A;font-size:10.5px}',
  '#rail button.uiDensityChip .ic{color:#F5C86B;font-weight:900}',
  '#rail button.uiDensityChip:hover{background:rgba(232,137,12,.14);border-color:rgba(245,200,107,.6)}',
  '#rail button.uiDensityChip.ui-density-on{background:rgba(232,137,12,.22);border-style:solid;color:#FFF3D6}',
  'table.pl th,table.pl td{transition:padding .15s ease}',
  'body.ui-density-compact table.pl th,body.ui-density-compact table.pl td{padding-top:2px;padding-bottom:2px;font-size:11.5px;line-height:1.35}',
  '@media (prefers-reduced-motion:reduce){table.pl th,table.pl td{transition:none}}'
].join('\n');
var _uiDensityCompact = false;
function uiDensityState() {
  return _uiDensityCompact ? 'compact' : 'roomy';
}
function uiDensityPaintChip(chip) {
  if (!chip) return;
  if (chip.classList) {
    if (_uiDensityCompact) chip.classList.add('ui-density-on');
    else chip.classList.remove('ui-density-on');
  }
  chip.innerHTML = '<span class="ic">≡</span>' + (_uiDensityCompact ? '紧凑' : '疏密');
  chip.title = _uiDensityCompact
    ? '账表正紧凑着，一屏多看几行；点一下恢复舒展'
    : '点一下把账表收紧，一屏多看几行；再点恢复舒展';
  if (chip.setAttribute) chip.setAttribute('aria-pressed', _uiDensityCompact ? 'true' : 'false');
}
/* 点一下收紧、再点恢复；force 给定就按给定来（重复同档不动）。
 * 只挂/摘页面记号与钮的样子，经营数字零变化。 */
function uiDensityToggle(force) {
  if (typeof document === 'undefined' || !document || !document.body) return null;
  var next = (typeof force === 'boolean') ? force : !_uiDensityCompact;
  _uiDensityCompact = next;
  if (document.body.classList) {
    if (next) document.body.classList.add('ui-density-compact');
    else document.body.classList.remove('ui-density-compact');
  }
  try {
    uiDensityPaintChip(document.getElementById ? document.getElementById('uiDensityChip') : null);
  } catch (e) {}
  return next ? 'density-compact' : 'density-roomy';
}
var _uiDensityInstalled = false;
function uiInstallDensity() {
  if (_uiDensityInstalled) return false;
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiDensityStyle')) { _uiDensityInstalled = true; return false; }
    var style = document.createElement('style');
    style.id = 'uiDensityStyle';
    style.textContent = UI_DENSITY_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiDensityInstalled = true;
  function armChip() {
    try {
      var rail = document.getElementById ? document.getElementById('rail') : null;
      if (!rail || !rail.appendChild) return;
      if (document.getElementById('uiDensityChip')) return;
      var chip = document.createElement('button');
      chip.id = 'uiDensityChip';
      chip.className = 'uiDensityChip';
      uiDensityPaintChip(chip);
      if (chip.addEventListener) chip.addEventListener('click', function () { uiDensityToggle(); });
      rail.appendChild(chip);
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', armChip);
    } else armChip();
  } catch (e) {}
  /* 左导航被重画时钮会被摘掉：盯着页面，钮没了就挂回去，
   * 紧凑状态还在身上、样子照状态画，不会无钮可切回。 */
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { armChip(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  return true;
}
try { uiInstallDensity(); } catch (e) {}

/* ---------- v2.82 界面手感：账表点表头排顺序 ----------
 * 纯排版层，只挪行不改数、不落存档键、不绑任何按键：
 * 账目、门店这类表，点一下表头就按这一列排——钱和分数这类
 * 数先从大到小（谁挣得多一眼看清），名字这类字先从小到大；
 * 再点一下倒过来，第三下恢复原来的顺序。表头亮金箭头标着
 * 眼下按哪列排、往哪头排，那一列整列淡金底。合计行始终钉在表底，空着的格
 * （—）始终沉底，不跟真数混排。表头里有按钮、跨了列的、
 * 没写字的、行数太少的表不挂，免得点错。系统开了「减少
 * 动态」就静止变色。换页重画后是新表，顺序自然回到原样。
 * 本块放在 v2.81 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_SORT_CSS = [
  'table.pl th.ui-sortable{cursor:pointer;user-select:none;transition:color .15s ease}',
  'table.pl th.ui-sortable:hover{color:#FFF3D6}',
  'table.pl th.ui-sortable::after{content:" ↕";color:rgba(245,200,107,.38);font-size:10px}',
  'table.pl th.ui-sort-asc,table.pl th.ui-sort-desc{color:#F5C86B}',
  'table.pl th.ui-sort-asc::after{content:" ▲";color:#F5C86B}',
  'table.pl th.ui-sort-desc::after{content:" ▼";color:#F5C86B}',
  'table.pl td.ui-sort-col{background:rgba(245,200,107,.07)}',
  '@media (prefers-reduced-motion:reduce){table.pl th.ui-sortable{transition:none}}'
].join('\n');
var UI_SORT_TITLES = ['点一下按这一列排', '再点一下倒过来排', '再点一下恢复原来的顺序'];
function uiSortTag(el) {
  return el && el.tagName ? String(el.tagName).toUpperCase() : '';
}
function uiSortHasCls(el, name) {
  return (' ' + String((el && el.className) || '') + ' ').indexOf(' ' + name + ' ') >= 0;
}
function uiSortCells(row) {
  var out = [], kids = (row && row.children) || [];
  for (var i = 0; i < kids.length; i++) {
    var t = uiSortTag(kids[i]);
    if (t === 'TD' || t === 'TH') out.push(kids[i]);
  }
  return out;
}
/* 只收这张表自己的行，表里套的表不算进来。 */
function uiSortOwnRows(table) {
  var out = [];
  (function walk(node, isRoot) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      var t = uiSortTag(kids[i]);
      if (t === 'TABLE' && !isRoot) continue;
      if (t === 'TR') out.push(kids[i]);
      walk(kids[i], false);
    }
  })(table, true);
  return out;
}
function uiSortSpan(cell) {
  var v = cell && cell.colSpan;
  if (v == null && cell && cell.getAttribute) v = cell.getAttribute('colspan');
  v = parseInt(v, 10);
  return isFinite(v) && v > 0 ? v : 1;
}
/* 拆一张表：表头行、可排的行、钉在表底的合计行。
 * 有一行形状对不上（跨列的空态行之类）就整表不排，宁可不排不可排乱。 */
function uiSortTableInfo(table) {
  if (!table || uiSortTag(table) !== 'TABLE' || !uiSortHasCls(table, 'pl')) return null;
  var trs = uiSortOwnRows(table), head = null, heads = [], rows = [], pinned = [];
  for (var i = 0; i < trs.length; i++) {
    var cells = uiSortCells(trs[i]);
    if (!head) {
      var hasTh = cells.some(function (c) { return uiSortTag(c) === 'TH'; });
      if (hasTh) { head = trs[i]; heads = cells; }
      continue;
    }
    if (!cells.length) continue;
    var first = String(cells[0].textContent || '').trim();
    if (uiSortHasCls(trs[i], 'tot') || uiSortHasCls(trs[i], 'total') ||
        /^(已入账合计|合计|总计|小计)/.test(first)) { pinned.push(trs[i]); continue; }
    if (cells.length !== heads.length) return null;
    for (var j = 0; j < cells.length; j++) {
      if (uiSortSpan(cells[j]) > 1) return null;
    }
    rows.push(trs[i]);
  }
  if (!head || heads.length < 2) return null;
  return { head: head, heads: heads, rows: rows, pinned: pinned };
}
/* 哪些表头能点：写了字、没跨列、里面没有按钮/输入框这类
 * 自己能点的东西，且表里至少有两行可排。 */
function uiSortEligibleTh(th, info) {
  if (!th || uiSortTag(th) !== 'TH' || !info || info.rows.length < 2) return false;
  if (info.heads.indexOf(th) < 0) return false;
  if (!String(th.textContent || '').trim()) return false;
  if (uiSortSpan(th) > 1) return false;
  var bad = false;
  (function walk(node) {
    var kids = (node && node.children) || [];
    for (var i = 0; i < kids.length; i++) {
      if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(uiSortTag(kids[i]))) bad = true;
      walk(kids[i]);
    }
  })(th);
  return !bad;
}
/* 格子里的字拆成可比的数：¥1,234、12.5 万、3.2%、在岗/编
 * 这类分数、2026-12-14 这类日期都认；认不出的按字比；
 * 空格和「—」记为空，排的时候始终沉底。 */
function uiSortValue(text) {
  var s = String(text == null ? '' : text).trim();
  if (!s || s === '—' || s === '–' || s === '-') return { n: null, t: '', empty: true };
  var d = s.match(/^(\d{4})[-/年](\d{1,2})(?:[-/月](\d{1,2}))?/);
  if (d) return { n: (+d[1]) * 10000 + (+d[2]) * 100 + (+(d[3] || 0)), t: s, empty: false };
  var f = s.match(/^(-?[\d,]+(?:\.\d+)?)\s*\/\s*([\d,]+(?:\.\d+)?)$/);
  if (f && parseFloat(f[2].replace(/,/g, '')) !== 0) {
    return { n: parseFloat(f[1].replace(/,/g, '')) / parseFloat(f[2].replace(/,/g, '')),
      t: s, empty: false };
  }
  var negParen = /^\(.*\)$/.test(s);
  var m = s.replace(/^[▲▼↑↓+]\s*/, '')
    .match(/^\(?\s*(-)?\s*[¥￥$]?\s*(-?[\d,]+(?:\.\d+)?)\s*(亿|万|千)?\s*(%|元|份|家|人|天|次|分|年|月|个|单|公斤|kg)?\s*\)?$/i);
  if (m) {
    var n = parseFloat(m[2].replace(/,/g, ''));
    if (m[1] === '-') n = -Math.abs(n);
    if (negParen) n = -Math.abs(n);
    if (m[3] === '亿') n *= 1e8;
    else if (m[3] === '万') n *= 1e4;
    else if (m[3] === '千') n *= 1e3;
    return { n: n, t: s, empty: false };
  }
  return { n: null, t: s, empty: false };
}
function uiSortCompare(a, b, dir) {
  if (a.empty || b.empty) return a.empty === b.empty ? 0 : (a.empty ? 1 : -1);
  if (a.n != null && b.n != null) return (a.n - b.n) * dir;
  if (a.n != null || b.n != null) return a.n != null ? -1 : 1; /* 数在前、字在后，不随方向翻 */
  var c;
  try { c = a.t.localeCompare(b.t, 'zh-Hans-CN'); }
  catch (e) { c = a.t < b.t ? -1 : (a.t > b.t ? 1 : 0); }
  return c * dir;
}
var _uiSortState = (typeof WeakMap === 'function') ? new WeakMap() : null;
function uiSortGetState(table) {
  var st = _uiSortState ? _uiSortState.get(table) : table._uiSortState;
  if (!st) {
    st = { col: -1, dir: 0, firstDir: 0, orig: null };
    if (_uiSortState) _uiSortState.set(table, st); else table._uiSortState = st;
  }
  return st;
}
function uiSortSetTitle(th, title) {
  if (th.title === title) return;
  if (th.title && UI_SORT_TITLES.indexOf(th.title) < 0) return; /* 别人写的说明不盖掉 */
  th.title = title;
}
function uiSortPaintHeads(info, activeTh, dir, nextTitle) {
  /* 按哪列排，那一列整列淡金底，横着对数一眼找得到；
   * 换列金底跟走，恢复原样就收起。只挂记号，不动字与数。 */
  var activeCol = (activeTh && dir) ? info.heads.indexOf(activeTh) : -1;
  info.rows.concat(info.pinned).forEach(function (r) {
    uiSortCells(r).forEach(function (cell, ci) {
      if (!cell.classList) return;
      if (ci === activeCol) cell.classList.add('ui-sort-col');
      else cell.classList.remove('ui-sort-col');
    });
  });
  info.heads.forEach(function (th) {
    if (!th.classList) return;
    th.classList.remove('ui-sort-asc');
    th.classList.remove('ui-sort-desc');
    if (th.removeAttribute) th.removeAttribute('aria-sort');
    if (th !== activeTh && uiSortEligibleTh(th, info)) {
      uiSortSetTitle(th, UI_SORT_TITLES[0]);
    }
  });
  if (activeTh && dir) {
    if (activeTh.classList) {
      activeTh.classList.add(dir > 0 ? 'ui-sort-asc' : 'ui-sort-desc');
    }
    if (activeTh.setAttribute) {
      activeTh.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
    }
    uiSortSetTitle(activeTh, nextTitle);
  } else if (activeTh) {
    uiSortSetTitle(activeTh, UI_SORT_TITLES[0]);
  }
}
/* 点表头排顺序：第一下数从大到小、字从小到大，第二下倒过来，
 * 第三下恢复原样。只挪行，格子里的字一个不动。 */
function uiSortDo(th) {
  var table = th, guard = 0;
  while (table && uiSortTag(table) !== 'TABLE' && guard++ < 30) table = table.parentNode;
  var info = uiSortTableInfo(table);
  if (!info || !uiSortEligibleTh(th, info)) return null;
  var col = info.heads.indexOf(th);
  var st = uiSortGetState(table);
  if (!st.orig) st.orig = info.rows.slice();
  var parent = info.rows[0].parentNode;
  if (!parent || !parent.appendChild) return null;
  function layOut(ordered) {
    ordered.forEach(function (r) { parent.appendChild(r); });
    info.pinned.forEach(function (r) {
      if (r.parentNode === parent) parent.appendChild(r); /* 合计钉表底 */
    });
  }
  if (st.col === col && st.dir === -st.firstDir) {
    var present = st.orig.filter(function (r) { return info.rows.indexOf(r) >= 0; });
    var extra = info.rows.filter(function (r) { return present.indexOf(r) < 0; });
    layOut(present.concat(extra));
    st.col = -1; st.dir = 0; st.firstDir = 0;
    uiSortPaintHeads(info, th, 0, UI_SORT_TITLES[0]);
    return 'sort-restore';
  }
  var vals = info.rows.map(function (r) {
    return uiSortValue(uiSortCells(r)[col].textContent);
  });
  var numeric = vals.filter(function (v) { return v.n != null; }).length;
  var dir;
  if (st.col === col && st.dir) dir = -st.dir;
  else {
    dir = numeric * 2 >= vals.length && numeric > 0 ? -1 : 1;
    st.firstDir = dir;
  }
  var decorated = info.rows.map(function (r, i) {
    var oi = st.orig.indexOf(r);
    return { row: r, val: vals[i], tie: oi >= 0 ? oi : info.rows.length + i };
  });
  decorated.sort(function (a, b) {
    return uiSortCompare(a.val, b.val, dir) || (a.tie - b.tie);
  });
  layOut(decorated.map(function (x) { return x.row; }));
  st.col = col; st.dir = dir;
  uiSortPaintHeads(info, th, dir,
    dir === st.firstDir ? UI_SORT_TITLES[1] : UI_SORT_TITLES[2]);
  return dir > 0 ? 'sort-asc' : 'sort-desc';
}
/* 给能点的表头挂上小箭头和说明；已经挂好的不动，
 * 免得页面一动就反复改、自己触发自己。 */
function uiSortMark(table) {
  var info = uiSortTableInfo(table);
  if (!info) return 0;
  var n = 0;
  info.heads.forEach(function (th) {
    if (!uiSortEligibleTh(th, info)) return;
    n++;
    if (th.classList && !th.classList.contains('ui-sortable')) {
      th.classList.add('ui-sortable');
    }
    if (!uiSortHasCls(th, 'ui-sort-asc') && !uiSortHasCls(th, 'ui-sort-desc')) {
      uiSortSetTitle(th, UI_SORT_TITLES[0]);
    }
  });
  return n;
}
function uiSortScan() {
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('table.pl') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) n += uiSortMark(list[i]);
  return n;
}
var _uiSortScanTimer = null;
function uiSortSchedule() {
  if (_uiSortScanTimer != null) return;
  try {
    _uiSortScanTimer = setTimeout(function () {
      _uiSortScanTimer = null;
      uiSortScan();
    }, 120);
  } catch (e) { uiSortScan(); }
}
/* 点在表头上才排；点到表头里的按钮、输入框先放行，
 * 点数据行、点别的表一律不管。 */
function uiSortOnClick(e) {
  var node = e && e.target, guard = 0;
  while (node && guard++ < 30) {
    var t = uiSortTag(node);
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t)) return null;
    if (t === 'TH') return uiSortDo(node);
    if (t === 'TD' || t === 'TABLE') return null;
    node = node.parentNode;
  }
  return null;
}
var _uiSortInstalled = false;
function uiInstallSortHead() {
  if (_uiSortInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiSortStyle')) {
      _uiSortInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiSortStyle';
    style.textContent = UI_SORT_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiSortInstalled = true;
  try {
    if (document.addEventListener) document.addEventListener('click', uiSortOnClick, false);
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiSortSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try { uiSortScan(); } catch (e) {}
  return true;
}
try { uiInstallSortHead(); } catch (e) {}

/* ---------- v2.81 界面手感：长表表头粘住 · 行高亮 ----------
 * 纯样式层，不读不写经营数字、不落存档键、不绑任何按键：
 * 账目、订单这类长表往下翻时，表头粘在表顶不跟着滚走，
 * 每一列是什么始终看得清；鼠标滑到哪行、键盘焦点落到哪行，
 * 那行就亮一层暖底，横着对数不容易看串行。
 * 样式只注入一次；系统开了「减少动态」就去掉高亮过渡。
 * 本块放在 v2.80 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_TABLE_CSS = [
  'table.pl th{position:sticky;top:0;z-index:5;background:rgba(10,24,44,.97);box-shadow:0 1px 0 rgba(245,200,107,.35)}',
  'table.pl tr{transition:background .15s ease}',
  'table.pl tr:hover td{background:rgba(232,137,12,.08)}',
  'table.pl tr:focus-within td{background:rgba(232,137,12,.14);box-shadow:inset 3px 0 0 #F5C86B}',
  '@media (prefers-reduced-motion:reduce){table.pl tr{transition:none}}'
].join('\n');
var _uiTableInstalled = false;
function uiInstallTableHead() {
  if (_uiTableInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiTableStyle')) {
      _uiTableInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiTableStyle';
    style.textContent = UI_TABLE_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiTableInstalled = true;
  return true;
}
try { uiInstallTableHead(); } catch (e) {}

/* ---------- v2.80 界面手感：数字框大步进钮 ----------
 * 纯数字框小钮层，不读不写经营数字、不落存档键、不绑任何按键：
 * 数字框内右侧浮一对深蓝金「− / ＋」大钮（浏览器自带的小箭头
 * 又小又难戳，换成看得清、点得准的），点它按框自己的步长
 * 增减、守住框的上下限，页面马上跟着刷新，焦点还留在框里；
 * 挂上钮不动框里原有的数，到限那颗钮自己变淡。
 * 关着、只读、标了不要步进的框不挂；框太窄不露面，免得压住
 * 数字。系统开了「减少动态」就静止出现。页面切换、框被摘掉
 * 后小钮跟着清理，不残留。
 * 本块放在 v2.79 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_STEP_CSS = [
  '.uiStepBtn{position:absolute;z-index:30;width:20px;height:20px;padding:0;border-radius:999px;border:1px solid rgba(245,200,107,.55);background:rgba(10,24,44,.94);color:#F5C86B;font:inherit;font-size:12px;font-weight:900;line-height:18px;text-align:center;cursor:pointer;opacity:0;visibility:hidden;transform:scale(.8);pointer-events:none;transition:opacity .15s ease,transform .15s ease,visibility 0s linear .15s}',
  '.uiStepBtn.ui-step-show{opacity:1;visibility:visible;transform:none;pointer-events:auto;transition:opacity .15s ease,transform .15s ease}',
  '.uiStepBtn.ui-step-off{opacity:.35;pointer-events:none}',
  '.uiStepBtn:hover{border-color:#F5C86B;background:rgba(18,40,68,.96);color:#FFF3D6}',
  '.uiStepBtn:focus-visible{outline:2px solid #F5C86B;outline-offset:1px}',
  'input.ui-step-host{padding-right:52px!important;-moz-appearance:textfield;appearance:textfield}',
  'input.ui-step-host::-webkit-outer-spin-button,input.ui-step-host::-webkit-inner-spin-button{-webkit-appearance:none;appearance:none;margin:0}',
  '@media (prefers-reduced-motion:reduce){.uiStepBtn{transition:none;transform:none}}'
].join('\n');
function uiStepAttr(el, name) {
  try { if (el && el.getAttribute) return el.getAttribute(name); } catch (e) {}
  return null;
}
/* 哪些框挂步进钮：只挂数字框。文字、搜索、密码、日期这类
 * 不挂；关着、只读的框不挂；标了 data-no-step / ui-no-step
 * 的不挂；银行卡号这类敏感框也不挂。拿不准就绕开。 */
function uiStepEligible(el) {
  if (!el || !el.tagName || String(el.tagName).toUpperCase() !== 'INPUT') return false;
  if (String(el.type || '').toLowerCase() !== 'number') return false;
  if (el.disabled || el.readOnly) return false;
  if (el.dataset && (el.dataset.noStep != null || el.dataset.uiNoStep != null)) return false;
  if (uiStepAttr(el, 'data-no-step') != null) return false;
  var cls = ' ' + String(el.className || '') + ' ';
  if (/ (ui-no-step|no-step) /.test(cls)) return false;
  var ac = String(el.autocomplete || uiStepAttr(el, 'autocomplete') || '').toLowerCase();
  if (/one-time-code|cc-|password/.test(ac)) return false;
  return true;
}
/* 框自己的步长与上下限：没写步长按 1，没写上下限就不封顶。 */
function uiStepSpec(el) {
  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : null;
  }
  var step = num(el.step != null && el.step !== '' ? el.step : uiStepAttr(el, 'step'));
  if (step == null || step <= 0) step = 1;
  return {
    step: step,
    min: num(el.min != null && el.min !== '' ? el.min : uiStepAttr(el, 'min')),
    max: num(el.max != null && el.max !== '' ? el.max : uiStepAttr(el, 'max')),
  };
}
var _uiStepMounted = []; /* {input, minus, plus} 一框一对钮，重复扫描不叠钮 */
function uiStepEntry(el) {
  for (var i = 0; i < _uiStepMounted.length; i++) {
    if (_uiStepMounted[i].input === el) return _uiStepMounted[i];
  }
  return null;
}
/* 一对钮贴在框内右侧：以框的父层为参照，父层没定位就补上，
 * 绝对定位不占排版位置，页面滚动时跟着框一起走。 */
function uiStepPlace(entry) {
  var el = entry.input, parent = el.parentNode;
  if (!parent) return;
  try {
    if (parent.style) {
      if (typeof getComputedStyle === 'function') {
        var pos = getComputedStyle(parent).position;
        if (!pos || pos === 'static') parent.style.position = 'relative';
      } else if (!parent.style.position) parent.style.position = 'relative';
    }
  } catch (e) {}
  var w = +el.offsetWidth || 0, h = +el.offsetHeight || 0;
  if (w > 0) {
    var top = ((+el.offsetTop || 0) + Math.max(0, (h - 20) / 2)) + 'px';
    if (entry.minus && entry.minus.style) {
      entry.minus.style.left = ((+el.offsetLeft || 0) + w - 48) + 'px';
      entry.minus.style.top = top;
    }
    if (entry.plus && entry.plus.style) {
      entry.plus.style.left = ((+el.offsetLeft || 0) + w - 24) + 'px';
      entry.plus.style.top = top;
    }
  }
}
/* 露面与到限变淡：框太窄或整页藏起来（宽归零）时不露面；
 * 数已到下限「−」变淡、到上限「＋」变淡。 */
function uiStepSync(el) {
  var entry = uiStepEntry(el);
  if (!entry || !entry.minus || !entry.plus) return null;
  var show = uiStepEligible(el);
  var w = +el.offsetWidth || 0;
  if (show && (w === 0 || w < 96)) show = false;
  if (show) uiStepPlace(entry);
  var spec = uiStepSpec(el);
  var val = parseFloat(el.value);
  var atMin = spec.min != null && isFinite(val) && val <= spec.min;
  var atMax = spec.max != null && isFinite(val) && val >= spec.max;
  [[entry.minus, atMin], [entry.plus, atMax]].forEach(function (pair) {
    var btn = pair[0];
    if (!btn.classList) return;
    if (show) btn.classList.add('ui-step-show'); else btn.classList.remove('ui-step-show');
    if (pair[1]) btn.classList.add('ui-step-off'); else btn.classList.remove('ui-step-off');
  });
  return show ? 'step-show' : 'step-hide';
}
function uiStepMakeBtn(el, dir, label, title) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'uiStepBtn';
  btn.textContent = label;
  btn.title = title;
  btn.tabIndex = -1; /* 不抢键盘次序，点它才增减 */
  if (btn.setAttribute) btn.setAttribute('aria-label', title);
  if (btn.addEventListener) {
    /* 按下时先稳住焦点，免得框先失焦把别的东西关掉 */
    btn.addEventListener('mousedown', function (e) {
      if (e && e.preventDefault) e.preventDefault();
    });
    btn.addEventListener('click', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      uiStepDo(el, dir);
    });
  }
  return btn;
}
function uiStepMount(el) {
  if (!uiStepEligible(el) || !el.parentNode) return null;
  var entry = uiStepEntry(el);
  if (entry && entry.minus && entry.minus.parentNode &&
      entry.plus && entry.plus.parentNode) {
    uiStepSync(el);
    return entry.plus;
  }
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return null;
  var minus = uiStepMakeBtn(el, -1, '−', '少填一点');
  var plus = uiStepMakeBtn(el, 1, '＋', '多填一点');
  el.parentNode.appendChild(minus);
  el.parentNode.appendChild(plus);
  if (el.classList) el.classList.add('ui-step-host');
  if (el.dataset) el.dataset.uiStep = '1';
  if (entry) { entry.minus = minus; entry.plus = plus; }
  else { entry = { input: el, minus: minus, plus: plus }; _uiStepMounted.push(entry); }
  uiStepSync(el); /* 只贴钮，不动框里原有的数 */
  return plus;
}
/* 点钮增减：按步长走、守住上下限、小数不带浮点尾巴；
 * 数没变（已到限）就不派发。改完派发 input 与 change
 * 让页面即时刷新，焦点留回框里。 */
function uiStepDo(el, dir) {
  if (!el || !uiStepEligible(el) || (dir !== 1 && dir !== -1)) return null;
  var spec = uiStepSpec(el);
  var val = parseFloat(el.value);
  if (!isFinite(val)) val = (spec.min != null ? spec.min : 0) + dir * spec.step;
  else val = val + dir * spec.step;
  if (spec.min != null && val < spec.min) val = spec.min;
  if (spec.max != null && val > spec.max) val = spec.max;
  var decimals = (String(spec.step).split('.')[1] || '').length;
  val = parseFloat(val.toFixed(Math.min(decimals, 10)));
  if (String(el.value == null ? '' : el.value) === String(val)) {
    uiStepSync(el);
    return null;
  }
  el.value = String(val);
  ['input', 'change'].forEach(function (type) {
    try {
      var ev = null;
      if (typeof Event === 'function') ev = new Event(type, { bubbles: true });
      else if (typeof document !== 'undefined' && document && document.createEvent) {
        ev = document.createEvent('Event');
        ev.initEvent(type, true, false);
      }
      if (el.dispatchEvent) {
        el.dispatchEvent(ev || { type: type, bubbles: true, target: el });
      }
    } catch (e) {}
  });
  uiStepSync(el);
  try { if (el.focus) el.focus(); } catch (e) {}
  return dir > 0 ? 'step-up' : 'step-down';
}
function uiStepAlive(el) {
  try {
    if (typeof document !== 'undefined' && document && document.contains) {
      return !!document.contains(el);
    }
  } catch (e) {}
  var n = el;
  while (n && n.parentNode) n = n.parentNode;
  return n !== el;
}
/* 框被摘掉（换页、关窗）后把它的一对钮一并收走，不残留。 */
function uiStepCleanup() {
  var removed = 0;
  for (var i = _uiStepMounted.length - 1; i >= 0; i--) {
    var entry = _uiStepMounted[i];
    if (!uiStepAlive(entry.input)) {
      [entry.minus, entry.plus].forEach(function (btn) {
        try {
          if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
          else if (btn && btn.remove) btn.remove();
        } catch (e) {}
      });
      if (entry.input.dataset) delete entry.input.dataset.uiStep;
      if (entry.input.classList) entry.input.classList.remove('ui-step-host');
      _uiStepMounted.splice(i, 1);
      removed++;
    }
  }
  return removed;
}
function uiStepScan() {
  uiStepCleanup();
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('input') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    if (uiStepMount(list[i])) n++;
  }
  return n;
}
/* 页面有增删时合并成一次扫描，免得频繁重排时反复扫。 */
var _uiStepScanTimer = null;
function uiStepSchedule() {
  if (_uiStepScanTimer != null) return;
  try {
    _uiStepScanTimer = setTimeout(function () {
      _uiStepScanTimer = null;
      uiStepScan();
    }, 120);
  } catch (e) { uiStepScan(); }
}
function uiStepOnEvent(e) {
  var el = e && e.target;
  if (!el || !el.tagName || String(el.tagName).toUpperCase() !== 'INPUT') return null;
  if (!uiStepEntry(el)) return uiStepMount(el) ? 'step-mount' : null;
  return uiStepSync(el);
}
var _uiStepInstalled = false;
function uiInstallStepBtn() {
  if (_uiStepInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiStepStyle')) {
      _uiStepInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiStepStyle';
    style.textContent = UI_STEP_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiStepInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('focusin', uiStepOnEvent, true);
      document.addEventListener('input', uiStepOnEvent, true);
    }
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiStepSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try {
    if (typeof addEventListener === 'function') {
      addEventListener('resize', function () {
        _uiStepMounted.forEach(function (en) { uiStepSync(en.input); });
      });
    }
  } catch (e) {}
  try { uiStepScan(); } catch (e) {}
  return true;
}
try { uiInstallStepBtn(); } catch (e) {}

/* ---------- v2.79 界面手感：搜索筛选一键清空 ----------
 * 纯输入框小钮层，不读不写经营数字、不落存档键、不绑任何按键：
 * 搜索/筛选这类文字框里有字时，框内右侧浮一颗深蓝金小「✕」，
 * 点它把字清掉、让筛选马上刷新，焦点还留在框里；没字自己收起。
 * 金额草稿这类清掉会误事的框不挂：数字键盘、金额味的名字、
 * 明确标了不要清的，一律绕开，宁可少挂不可误挂。
 * 输入法组字时不闪不动；系统开了「减少动态」就静止出现。
 * 页面切换、框被摘掉后小钮跟着清理，不残留。
 * 本块放在 v2.78 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_CLEAR_CSS = [
  '.uiClearBtn{position:absolute;z-index:30;width:20px;height:20px;padding:0;border-radius:999px;border:1px solid rgba(245,200,107,.55);background:rgba(10,24,44,.94);color:#F5C86B;font:inherit;font-size:11px;font-weight:900;line-height:18px;text-align:center;cursor:pointer;opacity:0;visibility:hidden;transform:scale(.8);pointer-events:none;transition:opacity .15s ease,transform .15s ease,visibility 0s linear .15s}',
  '.uiClearBtn.ui-clear-show{opacity:1;visibility:visible;transform:none;pointer-events:auto;transition:opacity .15s ease,transform .15s ease}',
  '.uiClearBtn:hover{border-color:#F5C86B;background:rgba(18,40,68,.96);color:#FFF3D6}',
  '.uiClearBtn:focus-visible{outline:2px solid #F5C86B;outline-offset:1px}',
  'input.ui-clear-host{padding-right:30px!important}',
  'input.ui-clear-host::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}',
  '@media (prefers-reduced-motion:reduce){.uiClearBtn{transition:none;transform:none}}'
].join('\n');
function uiClearAttr(el, name) {
  try { if (el && el.getAttribute) return el.getAttribute(name); } catch (e) {}
  return null;
}
/* 哪些框挂小钮：只挂能打字的文字框/搜索框。密码、数字、日期、
 * 邮箱这类不挂；金额草稿（数字键盘、名字带金额味、提示语写着
 * 金额）不挂；标了 data-no-clear / ui-no-clear 的不挂；
 * 关着、只读的框也不挂。拿不准就绕开。 */
function uiClearEligible(el) {
  if (!el || !el.tagName || String(el.tagName).toUpperCase() !== 'INPUT') return false;
  var type = String(el.type || '').toLowerCase();
  if (type && type !== 'text' && type !== 'search') return false;
  if (el.disabled || el.readOnly) return false;
  var mode = String(el.inputMode || uiClearAttr(el, 'inputmode') || '').toLowerCase();
  if (mode === 'numeric' || mode === 'decimal' || mode === 'tel') return false;
  if (el.dataset && (el.dataset.noClear != null || el.dataset.uiNoClear != null)) return false;
  if (uiClearAttr(el, 'data-no-clear') != null) return false;
  var cls = ' ' + String(el.className || '') + ' ';
  if (/ (ui-no-clear|no-clear) /.test(cls)) return false;
  var pat = String(uiClearAttr(el, 'pattern') || '');
  if (pat && /\[0-9\]|\\d/.test(pat)) return false;
  var ac = String(el.autocomplete || uiClearAttr(el, 'autocomplete') || '').toLowerCase();
  if (/one-time-code|cc-|password/.test(ac)) return false;
  var name = String(el.id || '') + ' ' + String(el.name || '') + ' ' + String(el.className || '');
  if (/(^|[^a-zA-Z])(amt|amount|money|price|budget|salary|wage|qty|fee|cost)([^a-zA-Z]|$)/i.test(name)) return false;
  if (/(Amt|Amount|Money|Price|Budget|Salary)(?![a-z])/.test(name)) return false;
  var ph = String(el.placeholder || '');
  if (/金额|票面|单价|售价|工资|薪资/.test(ph)) return false;
  return true;
}
var _uiClearMounted = []; /* {input, btn} 一框一钮，重复扫描不叠钮 */
function uiClearEntry(el) {
  for (var i = 0; i < _uiClearMounted.length; i++) {
    if (_uiClearMounted[i].input === el) return _uiClearMounted[i];
  }
  return null;
}
/* 小钮贴在框内右侧：以框的父层为参照，父层没定位就补上，
 * 绝对定位不占排版位置，页面滚动时跟着框一起走。 */
function uiClearPlace(entry) {
  var el = entry.input, btn = entry.btn, parent = el.parentNode;
  if (!parent || !btn) return;
  try {
    if (parent.style) {
      if (typeof getComputedStyle === 'function') {
        var pos = getComputedStyle(parent).position;
        if (!pos || pos === 'static') parent.style.position = 'relative';
      } else if (!parent.style.position) parent.style.position = 'relative';
    }
  } catch (e) {}
  var w = +el.offsetWidth || 0, h = +el.offsetHeight || 0;
  if (w > 0 && btn.style) {
    btn.style.left = ((+el.offsetLeft || 0) + w - 26) + 'px';
    btn.style.top = ((+el.offsetTop || 0) + Math.max(0, (h - 20) / 2)) + 'px';
  }
}
/* 有字出钮、没字收起；组字期间保持原样不闪；
 * 框太窄或整页藏起来（宽高归零）时也不露面。 */
function uiClearSync(el) {
  var entry = uiClearEntry(el);
  if (!entry || !entry.btn) return null;
  if (el.dataset && el.dataset.uiComposing != null) return null;
  var show = uiClearEligible(el) &&
    String(el.value == null ? '' : el.value).length > 0;
  var w = +el.offsetWidth || 0;
  if (show && (w === 0 || w < 64)) show = false;
  if (show) uiClearPlace(entry);
  var btn = entry.btn;
  var was = !!(btn.classList && btn.classList.contains('ui-clear-show'));
  if (btn.classList) {
    if (show) btn.classList.add('ui-clear-show');
    else btn.classList.remove('ui-clear-show');
  }
  return show ? (was ? null : 'clear-show') : (was ? 'clear-hide' : null);
}
function uiClearMount(el) {
  if (!uiClearEligible(el) || !el.parentNode) return null;
  var entry = uiClearEntry(el);
  if (entry && entry.btn && entry.btn.parentNode) {
    uiClearSync(el);
    return entry.btn;
  }
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return null;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'uiClearBtn';
  btn.textContent = '✕';
  btn.title = '清掉填的字';
  btn.tabIndex = -1; /* 不抢键盘次序，点它才清 */
  if (btn.setAttribute) btn.setAttribute('aria-label', '清掉填的字');
  if (btn.addEventListener) {
    /* 按下时先稳住焦点，免得框先失焦把别的东西关掉 */
    btn.addEventListener('mousedown', function (e) {
      if (e && e.preventDefault) e.preventDefault();
    });
    btn.addEventListener('click', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      uiClearDo(el);
    });
  }
  el.parentNode.appendChild(btn);
  if (el.classList) el.classList.add('ui-clear-host');
  if (el.dataset) el.dataset.uiClear = '1';
  if (entry) entry.btn = btn;
  else { entry = { input: el, btn: btn }; _uiClearMounted.push(entry); }
  uiClearSync(el);
  return btn;
}
/* 点钮清字：清完派发 input 让筛选即时刷新，焦点留回框里。 */
function uiClearDo(el) {
  if (!el || !uiClearEligible(el)) return null;
  if (!String(el.value == null ? '' : el.value).length) {
    uiClearSync(el);
    return null;
  }
  el.value = '';
  try {
    var ev = null;
    if (typeof Event === 'function') ev = new Event('input', { bubbles: true });
    else if (typeof document !== 'undefined' && document && document.createEvent) {
      ev = document.createEvent('Event');
      ev.initEvent('input', true, false);
    }
    if (el.dispatchEvent) {
      el.dispatchEvent(ev || { type: 'input', bubbles: true, target: el });
    }
  } catch (e) {}
  uiClearSync(el);
  try { if (el.focus) el.focus(); } catch (e) {}
  return 'clear-do';
}
function uiClearAlive(el) {
  try {
    if (typeof document !== 'undefined' && document && document.contains) {
      return !!document.contains(el);
    }
  } catch (e) {}
  var n = el;
  while (n && n.parentNode) n = n.parentNode;
  return n !== el;
}
/* 框被摘掉（换页、关窗）后把它的钮一并收走，不残留。 */
function uiClearCleanup() {
  var removed = 0;
  for (var i = _uiClearMounted.length - 1; i >= 0; i--) {
    var entry = _uiClearMounted[i];
    if (!uiClearAlive(entry.input)) {
      try {
        if (entry.btn && entry.btn.parentNode) {
          entry.btn.parentNode.removeChild(entry.btn);
        } else if (entry.btn && entry.btn.remove) entry.btn.remove();
      } catch (e) {}
      if (entry.input.dataset) delete entry.input.dataset.uiClear;
      if (entry.input.classList) entry.input.classList.remove('ui-clear-host');
      _uiClearMounted.splice(i, 1);
      removed++;
    }
  }
  return removed;
}
function uiClearScan() {
  uiClearCleanup();
  if (typeof document === 'undefined' || !document ||
      typeof document.querySelectorAll !== 'function') return 0;
  var list = [];
  try { list = document.querySelectorAll('input') || []; } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    if (uiClearMount(list[i])) n++;
  }
  return n;
}
/* 页面有增删时合并成一次扫描，免得频繁重排时反复扫。 */
var _uiClearScanTimer = null;
function uiClearSchedule() {
  if (_uiClearScanTimer != null) return;
  try {
    _uiClearScanTimer = setTimeout(function () {
      _uiClearScanTimer = null;
      uiClearScan();
    }, 120);
  } catch (e) { uiClearScan(); }
}
function uiClearOnEvent(e) {
  var el = e && e.target;
  if (!el || !el.tagName || String(el.tagName).toUpperCase() !== 'INPUT') return null;
  if (e.isComposing) return null; /* 组字中不闪不动 */
  if (!uiClearEntry(el)) return uiClearMount(el) ? 'clear-mount' : null;
  return uiClearSync(el);
}
function uiClearOnComposeStart(e) {
  var el = e && e.target;
  if (el && el.dataset) el.dataset.uiComposing = '1';
  return null;
}
function uiClearOnComposeEnd(e) {
  var el = e && e.target;
  if (!el) return null;
  if (el.dataset) delete el.dataset.uiComposing;
  if (!uiClearEntry(el)) uiClearMount(el);
  return uiClearSync(el);
}
var _uiClearInstalled = false;
function uiInstallClearBtn() {
  if (_uiClearInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiClearStyle')) {
      _uiClearInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiClearStyle';
    style.textContent = UI_CLEAR_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiClearInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('input', uiClearOnEvent, true);
      document.addEventListener('focusin', uiClearOnEvent, true);
      document.addEventListener('compositionstart', uiClearOnComposeStart, true);
      document.addEventListener('compositionend', uiClearOnComposeEnd, true);
    }
  } catch (e) {}
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { uiClearSchedule(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  try {
    if (typeof addEventListener === 'function') {
      addEventListener('resize', function () {
        _uiClearMounted.forEach(function (en) { uiClearSync(en.input); });
      });
    }
  } catch (e) {}
  try { uiClearScan(); } catch (e) {}
  return true;
}
try { uiInstallClearBtn(); } catch (e) {}

/* ---------- v2.78 界面手感：长页回到页首 ----------
 * 纯滚动位置层，不读不写经营数字、不落存档键、不抢任何按键：
 * 长页往下翻过一段，右下角浮出一颗「回到页首」，还标着这一页
 * 读到了几成；点它滑回开头，翻回上段它自己收起。小窗里的短
 * 清单不算长页，不打扰。页面关掉后它跟着收，不留在地图上。
 * 系统开了「减少动态」就静止出现、一步回顶，不滑不动。
 * 本块放在 v2.77 块之前：旧几版测试按各自标记切片断言，
 * 新块不算进那几段。 */
var UI_BACKTOP_CSS = [
  '#uiBackTop{position:fixed;right:22px;bottom:22px;z-index:680;padding:9px 14px;border-radius:999px;border:1px solid rgba(245,200,107,.55);background:rgba(10,24,44,.94);color:#FFF3D6;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;box-shadow:0 10px 28px rgba(1,4,10,.5);opacity:0;visibility:hidden;transform:translateY(8px);pointer-events:none;transition:opacity .2s ease,transform .2s ease,visibility 0s linear .2s}',
  '#uiBackTop.ui-top-show{opacity:1;visibility:visible;transform:none;pointer-events:auto;transition:opacity .2s ease,transform .2s ease}',
  '#uiBackTop:hover{border-color:#F5C86B;background:rgba(18,40,68,.96)}',
  '#uiBackTop:focus-visible{outline:2px solid #F5C86B;outline-offset:2px}',
  '@media (prefers-reduced-motion:reduce){#uiBackTop{transition:none;transform:none}}'
].join('\n');
var UI_BACKTOP_MIN = 480; /* 翻过这么多才浮出来，短页不打扰 */
var _uiBackTop = { btn: null, target: null, shown: false, label: '' };
/* 算不算长页：够高、内容比一屏长出一大截的滚动区才算，
 * 小窗清单、页内小表这类短滚动不挂浮钮。 */
function uiBackTopEligible(el) {
  if (!el || typeof el.scrollTop !== 'number') return false;
  var view = +el.clientHeight || 0;
  var total = +el.scrollHeight || 0;
  return view >= 320 && total - view > UI_BACKTOP_MIN;
}
/* 这一页读到了几成：按能翻的距离算，封顶 100。 */
function uiBackTopPct(el) {
  if (!el) return 0;
  var room = (+el.scrollHeight || 0) - (+el.clientHeight || 0);
  if (room <= 0) return 0;
  var pct = Math.round((+el.scrollTop || 0) / room * 100);
  return pct < 0 ? 0 : (pct > 100 ? 100 : pct);
}
function uiBackTopReduced() {
  try {
    return !!(typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { return false; }
}
function uiBackTopRender() {
  var btn = _uiBackTop.btn;
  if (!btn) return;
  if (_uiBackTop.shown && _uiBackTop.target) {
    var label = '↑ 回到页首 · ' + uiBackTopPct(_uiBackTop.target) + '%';
    if (label !== _uiBackTop.label) { _uiBackTop.label = label; btn.textContent = label; }
  }
  if (btn.classList) {
    if (_uiBackTop.shown) btn.classList.add('ui-top-show');
    else btn.classList.remove('ui-top-show');
  }
}
function uiBackTopHide() {
  if (!_uiBackTop.shown) return null;
  _uiBackTop.shown = false;
  _uiBackTop.target = null;
  uiBackTopRender();
  return 'top-hide';
}
/* 页面还开着吗：关掉的页面高度归零或已不在页面里，浮钮就收。 */
function uiBackTopAlive(el) {
  if (!el || (+el.clientHeight || 0) < 320) return false;
  try {
    if (typeof document !== 'undefined' && document && document.contains) {
      return !!document.contains(el);
    }
  } catch (e) {}
  var n = el;
  while (n && n.parentNode) n = n.parentNode;
  return n === el ? false : true;
}
function uiBackTopSync() {
  if (!_uiBackTop.shown) return null;
  var el = _uiBackTop.target;
  if (!uiBackTopAlive(el) || !uiBackTopEligible(el) ||
      (+el.scrollTop || 0) <= UI_BACKTOP_MIN) return uiBackTopHide();
  uiBackTopRender();
  return null;
}
function uiBackTopOnScroll(e) {
  var el = e && e.target;
  try {
    if (typeof document !== 'undefined' && el === document) {
      el = document.scrollingElement || document.documentElement;
    }
  } catch (err) {}
  if (!uiBackTopEligible(el)) return null;
  if ((+el.scrollTop || 0) > UI_BACKTOP_MIN) {
    var fresh = !_uiBackTop.shown || _uiBackTop.target !== el;
    _uiBackTop.target = el;
    _uiBackTop.shown = true;
    uiBackTopRender();
    return fresh ? 'top-show' : null;
  }
  if (_uiBackTop.shown && _uiBackTop.target === el) return uiBackTopHide();
  return null;
}
function uiBackTopGo() {
  var el = _uiBackTop.target;
  if (!_uiBackTop.shown || !el) return null;
  if (!uiBackTopAlive(el)) return uiBackTopHide();
  var behavior = uiBackTopReduced() ? 'auto' : 'smooth';
  try {
    if (typeof el.scrollTo === 'function') el.scrollTo({ top: 0, behavior: behavior });
    else el.scrollTop = 0;
  } catch (e) { try { el.scrollTop = 0; } catch (err) {} }
  uiBackTopHide();
  try { if (_uiBackTop.btn && _uiBackTop.btn.blur) _uiBackTop.btn.blur(); } catch (e) {}
  return 'top-go';
}
/* 关页多半由一次点击或按键引起：等这一按办完再核对浮钮该不该收。 */
function uiBackTopRecheck() {
  if (!_uiBackTop.shown) return;
  try { setTimeout(uiBackTopSync, 0); } catch (e) { uiBackTopSync(); }
}
var _uiBackTopInstalled = false;
function uiInstallBackTop() {
  if (_uiBackTopInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiBackTopStyle')) {
      _uiBackTopInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiBackTopStyle';
    style.textContent = UI_BACKTOP_CSS;
    (document.head || document.documentElement).appendChild(style);
    var btn = document.createElement('button');
    btn.id = 'uiBackTop';
    btn.type = 'button';
    btn.textContent = '↑ 回到页首';
    btn.title = '回到这一页的开头';
    if (btn.setAttribute) btn.setAttribute('aria-label', '回到这一页的开头');
    btn.addEventListener('click', function () { uiBackTopGo(); });
    (document.body || document.documentElement).appendChild(btn);
    _uiBackTop.btn = btn;
  } catch (e) { return false; }
  _uiBackTopInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('scroll', uiBackTopOnScroll, true);
      document.addEventListener('click', uiBackTopRecheck, true);
      document.addEventListener('keydown', uiBackTopRecheck, true);
    }
  } catch (e) {}
  return true;
}
try { uiInstallBackTop(); } catch (e) {}

/* ---------- v2.77 界面手感：执行按钮防连点 ----------
 * 纯按键与按钮状态层，不读不写经营数字、不落存档键：
 * 办事情的按钮（actBtn）点下后短暂禁用、字改「办理中…」，
 * 一秒不到自己恢复原样；这段时间里再点同一颗不算数，
 * 免得手快连点把同一件事办两遍。页签、收起、快速跳转行
 * 这类只是换看法的按钮不拦。系统开了「减少动态」就静止，
 * 只换字与禁用，不闪不动。 */
var UI_BUSY_CSS = [
  'button.ui-busy{opacity:.65;cursor:wait}',
  '@media (prefers-reduced-motion:reduce){button.ui-busy{transition:none;animation:none}}'
].join('\n');
var UI_BUSY_MS = 900;
function uiBusyButtonOf(e) {
  var t = e && e.target;
  while (t && t !== (typeof document !== 'undefined' ? document : null)) {
    if (t.tagName && String(t.tagName).toUpperCase() === 'BUTTON') return t;
    t = t.parentNode;
  }
  return null;
}
function uiBusyEligible(btn) {
  if (!btn || btn.disabled) return false;
  if (btn.type && String(btn.type).toLowerCase() === 'submit') return false;
  var cls = String(btn.className || '');
  if (cls.indexOf('actBtn') < 0) return false;
  if (btn.dataset && (btn.dataset.immQcat != null ||
      btn.dataset.immQclose != null)) return false;
  return true;
}
/* 捕获阶段先拦：已经在办理中的按钮，再点不进原处理 */
function uiBusyGuard(e) {
  var btn = uiBusyButtonOf(e);
  if (!btn || !btn.dataset || btn.dataset.uiBusy == null) return null;
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
  if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  return 'busy-block';
}
/* 冒泡阶段收尾：原处理已经办完，再把按钮按住一小会儿 */
function uiBusyMark(e) {
  var btn = uiBusyButtonOf(e);
  if (!uiBusyEligible(btn)) return null;
  if (btn.dataset && btn.dataset.uiBusy != null) return null;
  var oldHtml = btn.innerHTML;
  if (btn.dataset) btn.dataset.uiBusy = '1';
  btn.disabled = true;
  if (btn.classList) btn.classList.add('ui-busy');
  if (btn.setAttribute) btn.setAttribute('aria-disabled', 'true');
  btn.innerHTML = '办理中…';
  setTimeout(function () {
    try {
      if (btn.dataset) delete btn.dataset.uiBusy;
      btn.disabled = false;
      if (btn.classList) btn.classList.remove('ui-busy');
      if (btn.removeAttribute) btn.removeAttribute('aria-disabled');
      btn.innerHTML = oldHtml;
    } catch (err) {}
  }, UI_BUSY_MS);
  return 'busy-mark';
}
var _uiBusyInstalled = false;
function uiInstallBusyGuard() {
  if (_uiBusyInstalled) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiBusyStyle')) {
      _uiBusyInstalled = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'uiBusyStyle';
    style.textContent = UI_BUSY_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiBusyInstalled = true;
  try {
    if (document.addEventListener) {
      document.addEventListener('click', uiBusyGuard, true);
      document.addEventListener('click', uiBusyMark, false);
    }
  } catch (e) {}
  return true;
}
try { uiInstallBusyGuard(); } catch (e) {}

/* ---------- v2.76 界面手感：快速跳转 ---------- 
 * 纯按键与选单层，不读不写经营数字、不落存档键：
 *  1) Ctrl/⌘+K 打开小窗，报个地名就能去：常去的地方、各家门店、
 *     总部各中心都在一处，打字即筛，↑↓ 选、回车前往、Esc 收起，
 *     鼠标滑过跟随选中、点哪行去哪行；
 *  2) 前往只走现成的路：地图靠关页、门店靠单店详情、中心靠原有
 *     打开法子、审批靠 immJumpTo，不新开页面、不改去向口径；
 *  3) 正在打字、输入法组字、递事弹窗或键盘小卡在前时不抢键；
 *     小窗开着时 Esc 只收小窗，不连带关掉底下的页面。
 * 系统开了「减少动态」就全部静止，选中滚动也一步到位。
 * 本块放在 v2.75 块之前：按键先到这里，Esc 收窗才拦得住底下各层；
 * v275/v274/v273 测试按各自标记切片断言，新块不算进那几段。 */
var UI_QUICK_CSS = [
  '#uiQuickGo{position:fixed;inset:0;z-index:1060;background:rgba(2,6,14,.6);display:flex;align-items:flex-start;justify-content:center;padding:12vh 18px 18px;animation:uiOverlayIn .18s ease both}',
  '.uiQuickCard{width:460px;max-width:calc(100vw - 24px);background:rgba(10,24,44,.97);border:1px solid rgba(245,200,107,.55);border-radius:12px;box-shadow:0 18px 48px rgba(0,0,0,.6);padding:16px 18px 12px;color:#EAF2FB;animation:uiDialogIn .22s cubic-bezier(.2,.9,.3,1) both}',
  '.uiQuickCard h3{margin:0 0 4px;font-size:16px;font-weight:900;color:#FFF3D6}',
  '.uiQuickSub{font-size:12px;color:#8FA6BE;font-weight:700;margin-bottom:10px}',
  '.uiQuickInput{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:9px;border:1px solid rgba(245,200,107,.5);background:rgba(18,40,68,.85);color:#FFF3D6;font:inherit;font-size:14px;font-weight:700;outline:none}',
  '.uiQuickInput:focus{border-color:#F5C86B;box-shadow:0 0 0 2px rgba(245,200,107,.25)}',
  '.uiQuickList{margin-top:8px;max-height:46vh;overflow:auto}',
  '.uiQuickRow{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:#EAF2FB;font:inherit;cursor:pointer;transition:background .15s ease,box-shadow .15s ease}',
  '.uiQuickRow.ui-q-sel{background:rgba(232,137,12,.14);box-shadow:inset 3px 0 0 #F5C86B}',
  '.uiQuickTag{flex:none;min-width:34px;text-align:center;padding:2px 6px;border-radius:6px;border:1px solid rgba(245,200,107,.4);color:#FFD98A;font-size:11px;font-weight:900}',
  '.uiQuickMain{flex:1;min-width:0}',
  '.uiQuickName{display:block;font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.uiQuickRow.ui-q-sel .uiQuickName{color:#FFF3D6}',
  '.uiQuickNote{display:block;font-size:11.5px;color:#8FA6BE;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.uiQuickGo{flex:none;color:#FFD98A;font-size:12px;font-weight:900;opacity:0}',
  '.uiQuickRow.ui-q-sel .uiQuickGo{opacity:1}',
  '.uiQuickEmpty{padding:14px 10px;font-size:13px;color:#8FA6BE;font-weight:700}',
  '.uiQuickFoot{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;color:#8FA6BE;font-weight:700}',
  '@media (prefers-reduced-motion:reduce){#uiQuickGo,.uiQuickCard{animation:none}.uiQuickRow{transition:none}}'
].join('\n');

/* 现成的去处：只认已经在用的打开法子，找不到就安静放下，不编路。 */
function uiQuickCall(name, args) {
  try {
    var fn = null;
    if (name === 'openSheet' && typeof openSheet === 'function') fn = openSheet;
    else if (name === 'renderSection' && typeof renderSection === 'function') fn = renderSection;
    else if (name === 'closeSheet' && typeof closeSheet === 'function') fn = closeSheet;
    else if (name === 'deptWorkbench' && typeof deptWorkbench === 'function') fn = deptWorkbench;
    if (!fn) return false;
    fn.apply(null, args || []);
    return true;
  } catch (e) { return false; }
}
function uiQuickStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.storeList === 'function') {
      var a = GAME.sel.storeList();
      if (Array.isArray(a)) return a;
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        GAME.state.stores && Array.isArray(GAME.state.stores.list)) {
      return GAME.state.stores.list;
    }
  } catch (e) {}
  try {
    if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX;
  } catch (e) {}
  return [];
}
function uiQuickDepts() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) return DEPTS;
  } catch (e) {}
  return [];
}
/* 去处清单每次打开现查：新开的店、刚添的中心都跟得上。 */
function uiQuickDests() {
  var out = [
    { id: 'map', kind: '常去', label: '回到地图', sub: '看看各家店都在哪儿',
      keys: '地图 首页 map',
      go: function () { return uiQuickCall('closeSheet'); } },
    { id: 'stores', kind: '常去', label: '门店总览', sub: '所有店排在一起看',
      keys: '门店 店铺 stores',
      go: function () { return uiQuickCall('openSheet', ['stores', '门店总览']); } },
    { id: 'hq', kind: '常去', label: '行无疆总部', sub: '各中心都在这里',
      keys: '总部 hq',
      go: function () {
        try { curDept = null; } catch (e) {}
        var ok = uiQuickCall('openSheet', ['hq', '总部管理']);
        uiQuickCall('renderSection', ['hq', '总部总览']);
        return ok;
      } },
    { id: 'appr', kind: '常去', label: '审批中心', sub: '等你签字的单子',
      keys: '审批 签字 单子 appr',
      go: function () {
        try { if (typeof immJumpTo === 'function') return immJumpTo('appr'); } catch (e) {}
        return false;
      } },
    { id: 'analysis', kind: '常去', label: '经营分析', sub: '这段时间赚亏多少',
      keys: '经营 分析 报表 analysis',
      go: function () { return uiQuickCall('openSheet', ['analysis', '经营分析']); } },
    { id: 'develop', kind: '常去', label: '城市发展', sub: '新店开到哪里去',
      keys: '城市 发展 开店 扩张 develop',
      go: function () { return uiQuickCall('openSheet', ['develop', '城市发展']); } },
    { id: 'todo', kind: '常去', label: '待办清单', sub: '等着你拿主意的事',
      keys: '待办 铃铛 todo',
      go: function () {
        try { if (typeof immOpenQueue === 'function') { immOpenQueue('all'); return true; } } catch (e) {}
        return false;
      } }
  ];
  uiQuickStores().forEach(function (s) {
    if (!s || !s.name) return;
    out.push({
      id: 'store:' + (s.id != null ? s.id : s.name), kind: '门店', label: s.name,
      sub: [s.city, s.zone, s.mgr ? '店长 ' + s.mgr : ''].filter(Boolean).join(' · '),
      keys: [s.city, s.zone, s.mgr, s.kind].filter(Boolean).join(' '),
      go: function () {
        var ok = uiQuickCall('openSheet', ['stores', '门店总览']);
        /* 单店详情走原有页签带店过去，与点门店行进去是同一扇门 */
        if (!uiQuickCall('renderSection', ['stores', '单店详情', s])) return ok;
        return true;
      }
    });
  });
  uiQuickDepts().forEach(function (d) {
    if (!d || !d.name) return;
    out.push({
      id: 'dept:' + (d.id || d.name), kind: '总部', label: d.name,
      sub: d.lead || '',
      keys: [d.id, d.lead].filter(Boolean).join(' '),
      go: function () {
        /* 与晨报去财务、去 CEO 同一路：先开总部页，再把人送到这个中心 */
        try { curDept = d; } catch (e) {}
        var ok = uiQuickCall('openSheet', ['hq', '总部管理']);
        try { curDept = d; } catch (e) {}
        var body = null;
        try { if (typeof $ === 'function') body = $('#sheetBody'); } catch (e) {}
        if (body && uiQuickCall('deptWorkbench', [body, d, 0])) return true;
        return ok;
      }
    });
  });
  return out;
}
/* 打字筛去处：店名、城市、商圈、店长、中心名都能对上；
 * 名字打头的排前面，其次名字里有的，再其次说明里有的。 */
function uiQuickFilter(dests, query) {
  var list = Array.isArray(dests) ? dests : [];
  var q = String(query == null ? '' : query).toLowerCase().replace(/\s+/g, '');
  if (!q) return list.slice();
  var scored = [];
  list.forEach(function (d, i) {
    var name = String(d.label || '').toLowerCase().replace(/\s+/g, '');
    var rest = String((d.sub || '') + ' ' + (d.keys || '') + ' ' + (d.kind || ''))
      .toLowerCase().replace(/\s+/g, '');
    var rank = -1;
    if (name.indexOf(q) === 0) rank = 0;
    else if (name.indexOf(q) > 0) rank = 1;
    else if (rest.indexOf(q) >= 0) rank = 2;
    if (rank >= 0) scored.push({ d: d, rank: rank, i: i });
  });
  scored.sort(function (a, b) { return a.rank - b.rank || a.i - b.i; });
  return scored.map(function (x) { return x.d; });
}

var _uiQuick = { open: false, all: [], shown: [], sel: 0, host: null, input: null, list: null, foot: null, backFocus: null };
var UI_QUICK_MAX = 12;
function uiQuickIsOpen() { return !!_uiQuick.open; }
function uiQuickPaint(scroll) {
  if (!_uiQuick.list) return -1;
  var rows = _uiQuick.list.children || [];
  if (!_uiQuick.shown.length) { _uiQuick.sel = 0; return -1; }
  if (_uiQuick.sel < 0) _uiQuick.sel = _uiQuick.shown.length - 1;
  if (_uiQuick.sel >= _uiQuick.shown.length) _uiQuick.sel = 0;
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (!row.classList) continue;
    if (i === _uiQuick.sel) row.classList.add('ui-q-sel');
    else row.classList.remove('ui-q-sel');
    if (row.setAttribute) row.setAttribute('aria-selected', i === _uiQuick.sel ? 'true' : 'false');
  }
  var cur = rows[_uiQuick.sel];
  if (scroll && cur && cur.scrollIntoView) {
    var calm = false;
    try {
      calm = !!(typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {}
    try { cur.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } catch (e) {}
  }
  return _uiQuick.sel;
}
function uiQuickRender() {
  if (!_uiQuick.list || typeof document === 'undefined' || !document.createElement) return;
  var q = _uiQuick.input ? _uiQuick.input.value : '';
  var found = uiQuickFilter(_uiQuick.all, q);
  _uiQuick.shown = found.slice(0, UI_QUICK_MAX);
  _uiQuick.sel = 0;
  _uiQuick.list.innerHTML = '';
  if (!_uiQuick.shown.length) {
    var empty = document.createElement('div');
    empty.className = 'uiQuickEmpty';
    empty.textContent = '没找到这个地方，换个说法试试。';
    _uiQuick.list.appendChild(empty);
  } else {
    _uiQuick.shown.forEach(function (d, i) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'uiQuickRow';
      if (row.setAttribute) row.setAttribute('role', 'option');
      var tag = document.createElement('span');
      tag.className = 'uiQuickTag'; tag.textContent = d.kind || '';
      var main = document.createElement('span');
      main.className = 'uiQuickMain';
      var name = document.createElement('span');
      name.className = 'uiQuickName'; name.textContent = d.label || '';
      var note = document.createElement('span');
      note.className = 'uiQuickNote'; note.textContent = d.sub || '';
      main.appendChild(name); main.appendChild(note);
      var go = document.createElement('span');
      go.className = 'uiQuickGo'; go.textContent = '前往 ›';
      row.appendChild(tag); row.appendChild(main); row.appendChild(go);
      if (row.addEventListener) {
        row.addEventListener('mouseenter', function () {
          if (_uiQuick.sel === i) return;
          _uiQuick.sel = i;
          uiQuickPaint(false);
        });
        row.addEventListener('click', function () { uiQuickGo(i); });
      }
      _uiQuick.list.appendChild(row);
    });
  }
  if (_uiQuick.foot) {
    _uiQuick.foot.textContent = found.length > _uiQuick.shown.length
      ? '还有 ' + (found.length - _uiQuick.shown.length) + ' 处，多打几个字就找得准。↑↓ 选一处，回车前往，Esc 收起。'
      : '↑↓ 选一处，回车前往，Esc 收起。';
  }
  uiQuickPaint(false);
}
function uiQuickOpen() {
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return null;
  if (_uiQuick.open) return 'quick-open';
  var host = document.createElement('div');
  host.id = 'uiQuickGo';
  var card = document.createElement('div');
  card.className = 'uiQuickCard';
  if (card.setAttribute) { card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '快速跳转'); }
  var title = document.createElement('h3');
  title.textContent = '想去哪儿？';
  var sub = document.createElement('div');
  sub.className = 'uiQuickSub';
  sub.textContent = '报个地名，马上带你过去。';
  var input = document.createElement('input');
  input.id = 'uiQuickInput';
  input.className = 'uiQuickInput';
  input.type = 'text';
  input.placeholder = '打几个字：店名、城市，或哪个中心';
  if (input.setAttribute) input.setAttribute('aria-label', '想去的地方');
  var list = document.createElement('div');
  list.className = 'uiQuickList';
  if (list.setAttribute) list.setAttribute('role', 'listbox');
  var foot = document.createElement('div');
  foot.className = 'uiQuickFoot';
  card.appendChild(title); card.appendChild(sub); card.appendChild(input);
  card.appendChild(list); card.appendChild(foot);
  host.appendChild(card);
  if (host.addEventListener) host.addEventListener('click', function (e) {
    if (e && e.target === host) uiQuickClose();
  });
  if (input.addEventListener) input.addEventListener('input', function () { uiQuickRender(); });
  try { _uiQuick.backFocus = document.activeElement || null; } catch (e) { _uiQuick.backFocus = null; }
  (document.body || document.documentElement).appendChild(host);
  _uiQuick.open = true;
  _uiQuick.host = host; _uiQuick.input = input; _uiQuick.list = list; _uiQuick.foot = foot;
  _uiQuick.all = uiQuickDests();
  uiQuickRender();
  try { if (input.focus) input.focus(); } catch (e) {}
  return 'quick-open';
}
function uiQuickClose() {
  if (!_uiQuick.open) return null;
  var host = _uiQuick.host;
  _uiQuick.open = false;
  _uiQuick.host = null; _uiQuick.input = null; _uiQuick.list = null; _uiQuick.foot = null;
  _uiQuick.shown = []; _uiQuick.sel = 0;
  if (host) {
    if (host.parentNode && host.parentNode.removeChild) host.parentNode.removeChild(host);
    else if (host.remove) host.remove();
  }
  var back = _uiQuick.backFocus;
  _uiQuick.backFocus = null;
  try { if (back && back.focus) back.focus(); } catch (e) {}
  return 'quick-close';
}
/* 前往选中的那处：先收小窗，再走现成的路；没选中就不动。 */
function uiQuickGo(index) {
  var i = (index == null ? _uiQuick.sel : index);
  var d = _uiQuick.shown[i];
  if (!d) return null;
  uiQuickClose();
  var ok = false;
  try { ok = !!d.go(); } catch (e) { ok = false; }
  return ok ? d.id : false;
}
/* 按键处理：小窗没开时只认 Ctrl/⌘+K，且打字、组字、弹窗在前不抢；
 * 小窗开着时 ↑↓/回车/Esc 归小窗，并拦下免得底下跟着动。 */
function uiQuickOnKey(e) {
  if (!e || e.isComposing) return null;
  var k = String(e.key || '');
  if (_uiQuick.open) {
    if (k === 'Escape' || ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || k === 'K'))) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      return uiQuickClose();
    }
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') {
      if (!_uiQuick.shown.length) return null;
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (k === 'ArrowDown') _uiQuick.sel += 1;
      else if (k === 'ArrowUp') _uiQuick.sel -= 1;
      else if (k === 'Home') _uiQuick.sel = 0;
      else _uiQuick.sel = _uiQuick.shown.length - 1;
      uiQuickPaint(true);
      return 'quick-move';
    }
    if (k === 'Enter') {
      if (!_uiQuick.shown.length) return null;
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      var id = uiQuickGo();
      return id ? 'quick-go:' + id : null;
    }
    return null; /* 其余键归输入框打字 */
  }
  if (!(e.ctrlKey || e.metaKey) || e.altKey || (k !== 'k' && k !== 'K')) return null;
  var t = e.target || {};
  var tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return null;
  if (typeof document !== 'undefined' && document) {
    if (document.querySelector && document.querySelector('.imm-overlay')) return null;
    if (document.getElementById && document.getElementById('uiKeysHelp')) return null;
  }
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
  return uiQuickOpen();
}

var _uiQuickInstalled = false;
function uiInstallQuickGo() {
  if (_uiQuickInstalled) return false;
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiQuickStyle')) { _uiQuickInstalled = true; return false; }
    var style = document.createElement('style');
    style.id = 'uiQuickStyle';
    style.textContent = UI_QUICK_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiQuickInstalled = true;
  try {
    if (document.addEventListener) document.addEventListener('keydown', uiQuickOnKey, true);
  } catch (e) {}
  return true;
}
try { uiInstallQuickGo(); } catch (e) {}

/* ---------- v2.75 界面手感：待办清单键盘选件 ---------- 
 * 纯按键与选中态，不读不写经营状态、不落存档键：
 *  1) 待办清单打开就选中第一件（金色左边线 + 暖底），↑↓ 上下选、
 *     首尾绕回，Home/End 直达头尾，回车打开选中的那件——
 *     走该行「处理」按钮原有的点击路子，打开口径一字不变；
 *  2) 鼠标滑到哪行选中跟到哪行，点行身只选中不打开，
 *     点「处理」照旧；选中不抢焦点，空格暂停不受影响；
 *  3) 打字、组合键、递事弹窗或键盘小卡开着时一律不抢键，
 *     清单没开（无行）时方向键与回车原样放行。
 * 系统开了「减少动态」就去掉选中过渡，滚动也一步到位。
 * 本块放在 v2.74 块之前：v274/v273 测试按各自标记切片断言，
 * 新块的绑定不该算进那两段。 */
var UI_QUEUE_CSS = [
  '.imm-qrow{border-radius:8px;padding-left:8px;padding-right:8px;cursor:pointer;transition:background .15s ease,box-shadow .15s ease}',
  '.imm-qrow.ui-q-sel{background:rgba(232,137,12,.14);box-shadow:inset 3px 0 0 #F5C86B}',
  '.imm-qrow.ui-q-sel .imm-q-title{color:#FFF3D6}',
  '.imm-qrow.ui-q-sel [data-imm-qgo]{border-color:rgba(245,200,107,.75);color:#FFD98A}',
  '@media (prefers-reduced-motion:reduce){.imm-qrow{transition:none}}'
].join('\n');

var _uiQueueSel = 0;
function uiQueueRows() {
  if (typeof document === 'undefined' || !document || !document.getElementById) return [];
  var host = document.getElementById('immQueueHost');
  if (!host || !host.querySelectorAll) return [];
  var rows = host.querySelectorAll('.imm-qrow');
  var out = [];
  for (var i = 0; i < rows.length; i++) out.push(rows[i]);
  return out;
}
function uiQueuePaint(rows, scroll) {
  if (!rows.length) { _uiQueueSel = 0; return -1; }
  if (_uiQueueSel < 0) _uiQueueSel = rows.length - 1;
  if (_uiQueueSel >= rows.length) _uiQueueSel = 0;
  rows.forEach(function (row, i) {
    if (!row.classList) return;
    if (i === _uiQueueSel) row.classList.add('ui-q-sel');
    else row.classList.remove('ui-q-sel');
  });
  var cur = rows[_uiQueueSel];
  if (scroll && cur && cur.scrollIntoView) {
    var calm = false;
    try {
      calm = !!(typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {}
    try { cur.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } catch (e) {}
  }
  return _uiQueueSel;
}
/* 清单刚摆好时调用：选中回到第一件，行身滑过/点选跟随选中。
 * 行是每次打开新摆的节点，绑定随行一起换，不会叠。 */
function uiQueueArm() {
  var rows = uiQueueRows();
  _uiQueueSel = 0;
  rows.forEach(function (row, i) {
    if (!row.addEventListener) return;
    row.addEventListener('mouseenter', function () {
      if (_uiQueueSel === i) return;
      _uiQueueSel = i;
      uiQueuePaint(uiQueueRows(), false);
    });
    row.addEventListener('click', function (e) {
      var t = e && e.target;
      if (t && t !== row && t.dataset && t.dataset.immQgo != null) return; /* 「处理」走原路 */
      _uiQueueSel = i;
      uiQueuePaint(uiQueueRows(), false);
    });
  });
  return uiQueuePaint(rows, false);
}
function uiQueueOnKey(e) {
  if (!e || e.ctrlKey || e.metaKey || e.altKey) return null;
  var k = e.key;
  if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'Enter' &&
      k !== 'Home' && k !== 'End') return null;
  var t = e.target || {};
  var tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return null;
  if (k === 'Enter' && tag === 'BUTTON') return null; /* 焦点在按钮上，回车归按钮自己 */
  /* 快速跳转小窗开着时键全归小窗（焦点不在输入框也一样） */
  if (typeof document !== 'undefined' && document && document.getElementById &&
      document.getElementById('uiQuickGo')) return null;
  var rows = uiQueueRows();
  if (!rows.length) return null;
  /* 眼前有递事弹窗或键盘小卡时，键归它们，清单在底下不抢 */
  if (document.querySelector && document.querySelector('.imm-overlay')) return null;
  if (document.getElementById && document.getElementById('uiKeysHelp')) return null;
  if (k === 'Enter') {
    uiQueuePaint(rows, false); /* 行数变过先把选中收回界内 */
    var btn = rows[_uiQueueSel] && rows[_uiQueueSel].querySelector
      ? rows[_uiQueueSel].querySelector('[data-imm-qgo]') : null;
    if (!btn || !btn.click) return null;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    btn.click();
    return 'queue-open';
  }
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
  if (k === 'ArrowDown') _uiQueueSel += 1;
  else if (k === 'ArrowUp') _uiQueueSel -= 1;
  else if (k === 'Home') _uiQueueSel = 0;
  else _uiQueueSel = rows.length - 1;
  uiQueuePaint(rows, true);
  return 'queue-move';
}

var _uiQueueInstalled = false;
function uiInstallQueueKeys() {
  if (_uiQueueInstalled) return false;
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiQueueStyle')) { _uiQueueInstalled = true; return false; }
    var style = document.createElement('style');
    style.id = 'uiQueueStyle';
    style.textContent = UI_QUEUE_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiQueueInstalled = true;
  try {
    if (document.addEventListener) document.addEventListener('keydown', uiQueueOnKey, true);
  } catch (e) {}
  /* 打开清单后选中第一件：包一层原入口，参数与返回值原样透传，
   * 类别页签重摆清单也走这里，选中随之回到新清单第一件。 */
  try {
    if (typeof immOpenQueue === 'function' && !immOpenQueue._uiQueueWrapped) {
      var origOpenQueue = immOpenQueue;
      immOpenQueue = function (categoryId) {
        var r = origOpenQueue(categoryId);
        try { uiQueueArm(); } catch (e) {}
        return r;
      };
      immOpenQueue._uiQueueWrapped = true;
    }
  } catch (e) {}
  return true;
}
try { uiInstallQueueKeys(); } catch (e) {}

/* ---------- v2.74 界面手感：弹窗入场 · Esc 关窗 · 键盘小卡 ----------
 * 纯视觉与按键层，不读不写经营状态、不落存档键：
 *  1) 递事/视察弹窗打开时遮罩淡入、卡片轻轻浮起，不再硬切；
 *  2) Esc 先关最上面那扇窗：键盘小卡 > 弹窗 > 底下的页面，
 *     关弹窗走遮罩原有的点击路子，原本不让关的弹窗照样关不掉；
 *  3) 左导航末尾添一颗「快捷键」小钮，按 ? 或点它打开键盘小卡，
 *     把已有的空格/1·2·3/M/Esc 写在一处，不新增速度与导航键位
 *     （数字键已被速度占用，不抢）。系统开了「减少动态」就全部静止。
 * 本块放在 v2.73 块之前：v273 测试按其标记切到文件尾断言无点击绑定，
 * 新块的绑定不该算进那一段。 */
var UI_KEYS_CSS = [
  '@keyframes uiOverlayIn{from{opacity:0}to{opacity:1}}',
  '@keyframes uiDialogIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
  '.imm-overlay{animation:uiOverlayIn .18s ease both}',
  '.imm-dialog{animation:uiDialogIn .22s cubic-bezier(.2,.9,.3,1) both}',
  '#rail button.uiKeysChip{margin-top:6px;border:1px dashed rgba(245,200,107,.35);color:#FFD98A;font-size:10.5px}',
  '#rail button.uiKeysChip .ic{color:#F5C86B;font-weight:900}',
  '#rail button.uiKeysChip:hover{background:rgba(232,137,12,.14);border-color:rgba(245,200,107,.6)}',
  '#uiKeysHelp{position:fixed;inset:0;z-index:1050;background:rgba(2,6,14,.6);display:flex;align-items:center;justify-content:center;padding:18px;animation:uiOverlayIn .18s ease both}',
  '.uiKeysCard{width:340px;max-width:calc(100vw - 24px);background:rgba(10,24,44,.97);border:1px solid rgba(245,200,107,.55);border-radius:12px;box-shadow:0 18px 48px rgba(0,0,0,.6);padding:16px 18px 14px;color:#EAF2FB;animation:uiDialogIn .22s cubic-bezier(.2,.9,.3,1) both}',
  '.uiKeysCard h3{margin:0 0 4px;font-size:16px;font-weight:900;color:#FFF3D6}',
  '.uiKeysCard .uiKeysSub{font-size:12px;color:#8FA6BE;font-weight:700;margin-bottom:10px}',
  '.uiKeysRow{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid rgba(255,255,255,.08);font-size:13px;font-weight:700}',
  '.uiKbd{flex:none;min-width:52px;text-align:center;padding:3px 8px;border-radius:6px;border:1px solid rgba(245,200,107,.5);border-bottom-width:2px;background:rgba(232,137,12,.14);color:#FFD98A;font-size:12px;font-weight:900;font-variant-numeric:tabular-nums}',
  '.uiKeysCard .uiKeysOk{width:100%;margin-top:12px;min-height:40px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13.5px;font-weight:900;color:#FFD98A;background:rgba(232,137,12,.18);border:1px solid rgba(245,200,107,.5)}',
  '.uiKeysCard .uiKeysOk:hover{background:rgba(232,137,12,.32)}',
  '@media (prefers-reduced-motion:reduce){.imm-overlay,.imm-dialog,#uiKeysHelp,.uiKeysCard{animation:none}}'
].join('\n');

/* 键盘小卡的条目：只写已有的键位，速度三档与顶栏按钮一一对应。 */
var UI_KEYS_ROWS = [
  ['空格', '暂停 / 继续'],
  ['1 / 2 / 3', '一倍速 / 两倍速 / 四倍速'],
  ['M', '回到地图'],
  ['Ctrl/⌘ K', '报个地名，马上过去'],
  ['Esc', '关掉眼前的窗口'],
  ['?', '打开或收起这张小卡']
];
function uiKeysHelpHtml() {
  var rows = UI_KEYS_ROWS.map(function (r) {
    return '<div class="uiKeysRow"><span class="uiKbd">' + r[0] + '</span><span>' + r[1] + '</span></div>';
  }).join('');
  return '<div class="uiKeysCard" role="dialog" aria-label="键盘小卡">' +
    '<h3>键盘小卡</h3><div class="uiKeysSub">手不离键盘，也能把店看住。</div>' +
    rows +
    '<button class="uiKeysOk" id="uiKeysOk" type="button">知道了</button></div>';
}
function uiKeysHelpOpen() {
  return !!(typeof document !== 'undefined' && document && document.getElementById &&
    document.getElementById('uiKeysHelp'));
}
/* 开/收小卡：返回动作名供测试与调用方判断；重复开不叠第二张。 */
function uiToggleKeysHelp(force) {
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return null;
  var old = document.getElementById ? document.getElementById('uiKeysHelp') : null;
  if (old && force !== true) {
    if (old.parentNode && old.parentNode.removeChild) old.parentNode.removeChild(old);
    else if (old.remove) old.remove();
    return 'help-close';
  }
  if (old) return 'help-open';
  if (force === false) return null;
  var host = document.createElement('div');
  host.id = 'uiKeysHelp';
  host.innerHTML = uiKeysHelpHtml();
  if (host.addEventListener) host.addEventListener('click', function (e) {
    var t = e && e.target;
    if (t === host || (t && t.className && String(t.className).indexOf('uiKeysOk') >= 0)) uiToggleKeysHelp(false);
  });
  (document.body || document.documentElement).appendChild(host);
  return 'help-open';
}
/* 按键处理：打字时不抢键，带 Ctrl/Alt/⌘ 的组合不碰。
 * Esc 关弹窗走遮罩点击原路（不让关的弹窗点遮罩也关不掉，口径不变），
 * 并拦下这一按，免得底下的页面跟着一起关。 */
function uiKeysOnKey(e) {
  if (!e || e.ctrlKey || e.metaKey || e.altKey) return null;
  /* 快速跳转小窗开着时 ?/Esc 归小窗，不叠开小卡、不双关 */
  if (typeof document !== 'undefined' && document && document.getElementById &&
      document.getElementById('uiQuickGo')) return null;
  var t = e.target || {};
  var tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return null;
  if (e.key === '?') {
    if (e.preventDefault) e.preventDefault();
    return uiToggleKeysHelp();
  }
  if (e.key === 'Escape') {
    if (uiKeysHelpOpen()) {
      if (e.stopPropagation) e.stopPropagation();
      return uiToggleKeysHelp(false);
    }
    var ov = (typeof document !== 'undefined' && document && document.querySelector)
      ? document.querySelector('.imm-overlay') : null;
    if (ov) {
      if (e.stopPropagation) e.stopPropagation();
      if (ov.click) ov.click();
      return 'dialog-close';
    }
    /* 再往下是待办清单：Esc 收起，底下的页面不动 */
    if (typeof immCloseQueue === 'function' && immQueueIsOpen()) {
      if (e.stopPropagation) e.stopPropagation();
      return immCloseQueue();
    }
  }
  return null;
}

var _uiKeysInstalled = false;
function uiInstallKeys() {
  if (_uiKeysInstalled) return false;
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiKeysStyle')) { _uiKeysInstalled = true; return false; }
    var style = document.createElement('style');
    style.id = 'uiKeysStyle';
    style.textContent = UI_KEYS_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiKeysInstalled = true;
  try {
    if (document.addEventListener) document.addEventListener('keydown', uiKeysOnKey, true);
  } catch (e) {}
  function armChip() {
    try {
      var rail = document.getElementById ? document.getElementById('rail') : null;
      if (!rail || !rail.appendChild) return;
      if (document.getElementById('uiKeysChip')) return;
      var chip = document.createElement('button');
      chip.id = 'uiKeysChip';
      chip.className = 'uiKeysChip';
      chip.title = '键盘快捷键（按 ? 打开）';
      chip.innerHTML = '<span class="ic">?</span>快捷键';
      if (chip.addEventListener) chip.addEventListener('click', function () { uiToggleKeysHelp(); });
      rail.appendChild(chip);
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', armChip);
    } else armChip();
  } catch (e) {}
  /* 左导航被重画时钮会被摘掉：盯着页面，钮没了就挂回去。 */
  try {
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(function () { armChip(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) {}
  return true;
}
try { uiInstallKeys(); } catch (e) {}

/* ---------- v2.73 界面手感：按压反馈 · 待办角标 · 数字变化 ----------
 * 纯视觉层，不读不写经营状态、不改任何入口与绑定：
 *  1) 按钮按下去有回弹，底部卡片悬停微微抬起，左导航悬停向右探一点；
 *  2) 待办为零时红角标收起，有新待办时角标跳一下，顶栏铃铛同步挂数；
 *  3) 今日营收/订单/客流数字变了闪一下金光，涨跌一眼能分。
 * 样式只注入一次；观察只盯角标与四个数字的文字变化，不回写它们，
 * 不会自己触发自己。系统开了「减少动态」就全部静止。 */
var UI_POLISH_CSS = [
  'button:active:not(:disabled){transform:translateY(1px) scale(.98);filter:brightness(1.12)}',
  'button:disabled{opacity:.45;cursor:not-allowed}',
  '#rail button:hover{transform:translateX(2px)}',
  '#rail button:active:not(:disabled){transform:translateX(2px) scale(.97)}',
  '.bcard{transition:border-color .2s ease,box-shadow .2s ease,transform .2s ease}',
  '.bcard:hover{border-color:rgba(245,200,107,.45);box-shadow:0 10px 28px rgba(1,4,10,.45),0 0 0 1px rgba(245,200,107,.12);transform:translateY(-2px)}',
  '#immBell{position:relative}',
  '.uiBellBadge{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:#E5484D;color:#fff;font-size:10px;font-weight:900;line-height:16px;text-align:center;box-shadow:0 0 10px rgba(229,72,77,.55);pointer-events:none}',
  '@keyframes uiBadgePop{0%{transform:scale(1)}40%{transform:scale(1.45)}100%{transform:scale(1)}}',
  '.ui-badge-pop{animation:uiBadgePop .45s ease}',
  '@keyframes uiNumUp{0%{color:#FFD98A;text-shadow:0 0 14px rgba(245,200,107,.85)}100%{text-shadow:none}}',
  '@keyframes uiNumDown{0%{color:#FF9A8A;text-shadow:0 0 14px rgba(229,72,77,.7)}100%{text-shadow:none}}',
  '.ui-num-up{animation:uiNumUp .65s ease}',
  '.ui-num-down{animation:uiNumDown .65s ease}',
  '@media (prefers-reduced-motion:reduce){button:active:not(:disabled),#rail button:hover,#rail button:active:not(:disabled),.bcard:hover{transform:none}button:active:not(:disabled){filter:none}.bcard{transition:none}.ui-badge-pop,.ui-num-up,.ui-num-down{animation:none}}'
].join('\n');

/* 角标显隐口径：零收起，正数挂数，读不出数也收起（不编数）。 */
function uiBadgeState(text) {
  var n = parseInt(String(text == null ? '' : text).replace(/[^0-9-]/g, ''), 10);
  if (isNaN(n) || n <= 0) return { show: false, count: 0, label: '' };
  return { show: true, count: n, label: n > 99 ? '99+' : String(n) };
}
/* 数字文字取值：¥97,186 / 8.1 / 0.018% 都能读；读不出返回 null。 */
function uiParseNum(text) {
  var m = /-?[0-9][0-9,]*(\.[0-9]+)?/.exec(String(text == null ? '' : text));
  if (!m) return null;
  var n = parseFloat(m[0].replace(/,/g, ''));
  return isNaN(n) ? null : n;
}

var _uiPolishInstalled = false;
function uiInstallPolish() {
  if (_uiPolishInstalled) return false;
  if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('uiPolishStyle')) { _uiPolishInstalled = true; return false; }
    var style = document.createElement('style');
    style.id = 'uiPolishStyle';
    style.textContent = UI_POLISH_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _uiPolishInstalled = true;

  var prevTodo = null;
  function syncBadges(pop) {
    try {
      var todo = document.getElementById('bkTodoBadge');
      var st = uiBadgeState(todo ? todo.textContent : '');
      if (todo) {
        todo.style.display = st.show ? '' : 'none';
        if (pop && st.show && prevTodo !== null && st.count > prevTodo && todo.classList) {
          todo.classList.remove('ui-badge-pop');
          void todo.offsetWidth;
          todo.classList.add('ui-badge-pop');
        }
      }
      var bell = document.getElementById('immBell');
      if (bell) {
        var tag = bell.querySelector ? bell.querySelector('.uiBellBadge') : null;
        if (st.show) {
          if (!tag) {
            tag = document.createElement('span');
            tag.className = 'uiBellBadge';
            bell.appendChild(tag);
          }
          tag.textContent = st.label;
          tag.style.display = '';
          if (pop && prevTodo !== null && st.count > prevTodo && tag.classList) {
            tag.classList.remove('ui-badge-pop');
            void tag.offsetWidth;
            tag.classList.add('ui-badge-pop');
          }
          bell.title = '待办 ' + st.count + ' 件';
        } else {
          if (tag) tag.style.display = 'none';
          bell.title = '待办';
        }
      }
      prevTodo = st.count;
      var ev = document.getElementById('evBadge');
      if (ev) ev.style.display = uiBadgeState(ev.textContent).show ? '' : 'none';
    } catch (e) {}
  }

  var numPrev = {}, numLast = {};
  function watchNum(id) {
    var el = document.getElementById(id);
    if (!el) return;
    numPrev[id] = uiParseNum(el.textContent);
    if (typeof MutationObserver !== 'function') return;
    new MutationObserver(function () {
      try {
        var now = uiParseNum(el.textContent);
        var before = numPrev[id];
        numPrev[id] = now;
        if (now === null || before === null || now === before) return;
        var t = Date.now();
        if (numLast[id] && t - numLast[id] < 2500) return;
        numLast[id] = t;
        var cls = now > before ? 'ui-num-up' : 'ui-num-down';
        el.classList.remove('ui-num-up', 'ui-num-down');
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(function () { try { el.classList.remove(cls); } catch (e) {} }, 700);
      } catch (e) {}
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  function arm() {
    syncBadges(false);
    if (typeof MutationObserver === 'function') {
      ['bkTodoBadge', 'evBadge'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) new MutationObserver(function () { syncBadges(true); })
          .observe(el, { childList: true, characterData: true, subtree: true });
      });
    }
    ['bkRev', 'bkOrd', 'bkFlow', 'cpOurRev'].forEach(watchNum);
  }
  try {
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', arm);
    } else arm();
  } catch (e) {}
  return true;
}
try { uiInstallPolish(); } catch (e) {}
