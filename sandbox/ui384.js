/* ================= 回到顶部与摊位定位浮钮 v3.84（sandbox/ui384.js） =================
 * 集成说明（集成组）：拼版排在 ui383.js 之后（新块
 * start 标记即本文件首行，须同步把 ui383.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v384Install()），也可显式调
 * ui384Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进选浮钮（卡片折叠不做）：总部与功能页
 *     往下翻过一大截后，右下角浮出一排小钮——「摊位
 *     定位」带回总部分组条并展开找卡目录、「回到顶部」
 *     滚回页首、「×」先收起这排钮。没翻深不浮、弹层
 *     开着不浮，不挡眼前的信息；每枚钮至少 44px 高，
 *     四边离屏边至少留 12px，窄屏也不横溢。收起后回到
 *     页首，下回翻深还会再浮出来。上一版条内已有回页首
 *     的钮，本版补的是翻深后不用先找条、功能页也能用。
 * 二、弹层与抽屉四边钳制：宽高不超屏边留白，摆出屏外
 *     的固定弹层拉回屏内，里面长话折行、宽表自滚，
 *     不遮屏外、不被屏边切掉半截。
 * 三、本版新卡（384Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V384_CSS = [
  /* —— 一、浮钮：翻深才浮，钳在右下角，不盖信息 —— */
  '#v384Dock{position:fixed;z-index:95;display:flex;gap:6px;' +
    'align-items:center;box-sizing:border-box;' +
    'right:max(clamp(12px,2vw,24px),env(safe-area-inset-right));' +
    'bottom:max(clamp(12px,2vh,24px),env(safe-area-inset-bottom));' +
    'max-width:calc(100vw - 24px);padding:6px;' +
    'border:1px solid rgba(216,178,106,.65);border-radius:999px;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.94),' +
    'rgba(24,42,50,.92));box-shadow:0 10px 28px rgba(1,4,10,.45)}',
  '#v384Dock[hidden]{display:none!important}',
  '#v384Dock button{flex:0 1 auto;min-width:44px;min-height:44px;' +
    'max-width:100%;box-sizing:border-box;padding:8px 14px;' +
    'border-radius:999px;cursor:pointer;font-weight:800;' +
    'font-size:13px;line-height:1.3;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#v384Dock button:hover{border-color:rgba(245,200,107,.95)}',
  '#v384Dock button:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:2px}',
  '#v384Dock #v384TopBtn{border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);' +
    'color:#17352B}',
  '#v384Dock #v384CloseBtn{flex:0 0 44px;width:44px;padding:8px 0}',
  '#v384Dock button[hidden]{display:none!important}',
  /* 浮钮高约一排，页尾留白盖得住，末行滑得出来不被埋 */
  '#sheetBody{scroll-padding-bottom:84px;' +
    'padding-bottom:84px!important}',
  /* —— 二、弹层抽屉四边钳制：不超屏、不出屏、不切半截 —— */
  '#sheet,.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]{max-width:calc(100vw - 24px)!important;' +
    'max-height:calc(100dvh - 24px)!important;' +
    'box-sizing:border-box;overflow:auto;' +
    'overscroll-behavior:contain;scrollbar-gutter:stable;' +
    'scroll-padding-top:16px;scroll-padding-bottom:56px}',
  '.modal>*,.drawer>*,.popover>*,.imm-dialog>*,#crSheet>*,' +
    '[role="dialog"]>*{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '.modal img,.drawer img,.popover img,.imm-dialog img,' +
    '[role="dialog"] img,.modal svg,.drawer svg,' +
    '[role="dialog"] svg,.modal canvas,.drawer canvas,' +
    '[role="dialog"] canvas,.modal video,.drawer video,' +
    '[role="dialog"] video{max-width:100%;height:auto}',
  '.modal table,.drawer table,[role="dialog"] table{' +
    'display:block;max-width:100%;overflow-x:auto;' +
    'overflow-y:hidden;scrollbar-gutter:stable;' +
    'font-variant-numeric:tabular-nums}',
  '.modal td,.modal th,.drawer td,.drawer th,' +
    '[role="dialog"] td,[role="dialog"] th{line-height:1.45;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'word-break:break-word;box-sizing:border-box}',
  '.modal pre,.drawer pre,[role="dialog"] pre,.modal code,' +
    '.drawer code,[role="dialog"] code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '.modal button,.drawer button,.popover button,' +
    '.imm-dialog button,[role="dialog"] button{' +
    'min-height:44px;max-width:100%;white-space:normal;' +
    'overflow-wrap:anywhere;line-height:1.3;box-sizing:border-box}',
  '.modal input,.modal select,.modal textarea,.drawer input,' +
    '.drawer select,.drawer textarea,[role="dialog"] input,' +
    '[role="dialog"] select,[role="dialog"] textarea{' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  /* —— 三、本版新卡同口径加固 —— */
  '#sheetBody [id$="384Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="384Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="384Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="384Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="384Box"] td,#sheetBody [id$="384Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="384Box"] tr,#sheetBody [id$="384Box"] li,' +
    '#sheetBody [id$="384Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="384Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="384Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="384Box"] input,#sheetBody [id$="384Box"] select,' +
    '#sheetBody [id$="384Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="384Box"] img,#sheetBody [id$="384Box"] svg,' +
    '#sheetBody [id$="384Box"] canvas,#sheetBody [id$="384Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="384Box"] pre,#sheetBody [id$="384Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  /* —— 三档宽度：浮钮边距与字号跟着收，始终不横溢 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#v384Dock{right:max(16px,env(safe-area-inset-right));' +
    'bottom:max(16px,env(safe-area-inset-bottom))}' +
    '#v384Dock button{padding:8px 12px}}',
  '@media (max-width:960px){' +
    '#v384Dock{right:max(12px,env(safe-area-inset-right));' +
    'bottom:max(12px,env(safe-area-inset-bottom));gap:5px;' +
    'padding:5px}' +
    '#v384Dock button{padding:8px 11px;font-size:12.5px}' +
    '#sheetBody{scroll-padding-bottom:80px;' +
    'padding-bottom:80px!important}}',
  '@media (max-width:640px){' +
    '#v384Dock{max-width:calc(100vw - 24px)}' +
    '#v384Dock button{flex:1 1 auto;padding:8px 9px;' +
    'font-size:12px}' +
    '#v384Dock #v384CloseBtn{flex:0 0 44px}' +
    '#sheetBody [id$="384Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v384Classify(id, title) {
  try {
    if (typeof v383Classify === 'function') {
      return v383Classify(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost|wealth|bank|credit|price)/.test(nid)) {
    return 'fin';
  }
  if (/^(reg|compliance|gov|law|audit|safe)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people|staff)/.test(nid)) {
    return 'people';
  }
  if (/^(family|resident|life|social|marry|neighbor)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv|equip|utility|marketing|store|kitchen|delivery|dish|order|causal|member|city|map|eng|build|ingredient|rent|cannibal)/.test(nid)) {
    return 'ops';
  }
  return '';
}
/* 浮钮什么时候浮出来：翻过一大截才浮，弹层开着、页没
 * 摆出来、先收起时都不浮；没分组条的功能页只留回页首。
 * 只判定，不改任何经营数。 */
function v384DockState(input) {
  var o = input || {};
  var st = +o.scrollTop || 0;
  var sh = +o.scrollHeight || 0;
  var ch = +o.clientHeight || 0;
  var scrollable = sh > ch + 2;
  var deep = scrollable && st > 480;
  var visible = deep && !o.dismissed && !o.modalOpen &&
    o.sheetVisible !== false;
  return {
    scrollable: scrollable,
    deep: deep,
    visible: visible,
    showStall: visible && !!o.hasBar,
    showTop: visible,
    reason: visible ? 'deep'
      : (o.modalOpen ? 'modal'
        : (o.dismissed ? 'dismissed'
          : (o.sheetVisible === false ? 'hidden' : 'shallow'))),
  };
}
/* 浮钮离屏边多远：宽屏多留一点，窄屏至少 12px，
 * 怎么收都钳在 12 到 24px 之间，不贴边不出屏。 */
function v384DockMargin(viewportW, viewportH) {
  var w = +viewportW || 0;
  var h = +viewportH || 0;
  function clamp(v) {
    if (!(v > 0)) return 12;
    return Math.min(24, Math.max(12, Math.round(v)));
  }
  return { right: clamp(w * 0.02), bottom: clamp(h * 0.02) };
}
/* 弹层四边钳制：宽高先收进屏边留白里，位置再拉回
 * 留白之内；量不到屏宽就原样返回，不乱挪。只算摆法。 */
function v384ClampBox(input) {
  var o = input || {};
  var vw = +o.viewportW || 0;
  var vh = +o.viewportH || 0;
  var m = Math.min(24, Math.max(8, Math.round(+o.margin || 12)));
  var width = Math.max(0, Math.round(+o.width || 0));
  var height = Math.max(0, Math.round(+o.height || 0));
  var left = Math.round(+o.left || 0);
  var top = Math.round(+o.top || 0);
  if (vw <= 0 || vh <= 0) {
    return { left: left, top: top, width: width, height: height,
      margin: m, clamped: false };
  }
  var maxW = Math.max(0, vw - m * 2);
  var maxH = Math.max(0, vh - m * 2);
  var w2 = Math.min(width, maxW);
  var h2 = Math.min(height, maxH);
  var l2 = Math.min(Math.max(left, m), Math.max(m, vw - m - w2));
  var t2 = Math.min(Math.max(top, m), Math.max(m, vh - m - h2));
  return {
    left: l2, top: t2, width: w2, height: h2, margin: m,
    clamped: l2 !== left || t2 !== top || w2 !== width ||
      h2 !== height,
  };
}
function _v384All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v384ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
var _v384Dismissed = false;
/* 弹层正开着没有：摆在屏上才算，藏着的不算。 */
function _v384ModalOpen() {
  var open = false;
  _v384All('.modal,.drawer,.popover,.imm-dialog,[role="dialog"]')
    .forEach(function (el) {
      try {
        if (open || !el || el.hidden) return;
        if (el.style && el.style.display === 'none') return;
        var w = +el.offsetWidth || 0;
        var h = +el.offsetHeight || 0;
        if (w > 0 && h > 0) open = true;
      } catch (e) {}
    });
  return open;
}
/* 回到这一页最上面：平滑滚回，滚不动就直接回顶。 */
function _v384Top() {
  var body = _v384ById('sheetBody');
  if (!body) return false;
  try {
    var calm = false;
    try {
      calm = typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    if (body.scrollTo) {
      try {
        body.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      } catch (e) { body.scrollTop = 0; }
    } else { body.scrollTop = 0; }
    return true;
  } catch (e) { return false; }
}
/* 摊位定位：带回总部分组条，目录收着就展开找卡，
 * 条亮一圈金边好认；这一页没分组条就不硬凑。 */
function _v384Stall() {
  var bar = _v384ById('hqsplit370Bar');
  if (!bar) return false;
  _v384Top();
  try {
    var open = !!(bar.classList && bar.classList.contains &&
      bar.classList.contains('v377Open'));
    if (!open) {
      var toggle = _v384ById('v377DirToggle');
      if (toggle && toggle.click) toggle.click();
      else if (bar.classList && bar.classList.add) {
        bar.classList.add('v377Open');
      }
    }
    if (bar.scrollIntoView) {
      try { bar.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (e) { bar.scrollIntoView(); }
    }
    if (bar.style) {
      var prev = bar.style.outline || '';
      bar.style.outline = '2px solid rgba(245,200,107,.95)';
      bar.style.outlineOffset = '2px';
      if (typeof setTimeout === 'function') {
        setTimeout(function () {
          try {
            bar.style.outline = prev;
            bar.style.outlineOffset = '';
          } catch (e) {}
        }, 1400);
      }
    }
    return true;
  } catch (e) { return false; }
}
/* 浮钮只摆一份：三枚钮各管一件事，收起后回页首再浮。 */
function _v384Dock() {
  if (typeof document === 'undefined' || !document.createElement) {
    return null;
  }
  var dock = _v384ById('v384Dock');
  if (dock && dock._v384Btns) return dock;
  try {
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'v384Dock';
      dock.hidden = true;
      if (dock.setAttribute) {
        dock.setAttribute('role', 'group');
        dock.setAttribute('aria-label', '翻页小钮');
      }
      var host = document.body || _v384ById('sheet');
      if (!host || !host.appendChild) return null;
      host.appendChild(dock);
    }
    function mkBtn(id, text, label, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.textContent = text;
      if (b.setAttribute) {
        b.setAttribute('aria-label', label);
        b.setAttribute('title', label);
      }
      if (b.addEventListener) b.addEventListener('click', onClick);
      dock.appendChild(b);
      return b;
    }
    var stall = mkBtn('v384StallBtn', '◎ 摊位定位',
      '回到总部分组条，展开找卡目录', function () { _v384Stall(); });
    var top = mkBtn('v384TopBtn', '↑ 回到顶部',
      '回到这一页最上面', function () { _v384Top(); });
    var close = mkBtn('v384CloseBtn', '×',
      '先收起这排小钮，回到页首后下回翻深再出现', function () {
        _v384Dismissed = true;
        _v384Sync();
      });
    dock._v384Btns = { stall: stall, top: top, close: close };
  } catch (e) { return null; }
  return dock;
}
/* 随翻动对齐浮钮显隐：翻深浮出、回页首收起并解除
 * 先收起、弹层开着让开。只动浮钮，不碰页上信息。 */
function _v384Sync() {
  var body = _v384ById('sheetBody');
  var dock = _v384Dock();
  if (!body || !dock) return null;
  try {
    if ((+body.scrollTop || 0) < 120) _v384Dismissed = false;
    var state = v384DockState({
      scrollTop: body.scrollTop,
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      dismissed: _v384Dismissed,
      hasBar: !!_v384ById('hqsplit370Bar'),
      sheetVisible: (+body.clientHeight || 0) > 0,
      modalOpen: _v384ModalOpen(),
    });
    dock.hidden = !state.visible;
    if (dock.dataset) dock.dataset.v384State = state.reason;
    if (dock._v384Btns && dock._v384Btns.stall) {
      dock._v384Btns.stall.hidden = !state.showStall;
    }
    if (body.addEventListener && body.dataset &&
        !body.dataset.v384Bound) {
      body.dataset.v384Bound = '1';
      body.addEventListener('scroll', _v384Sync, { passive: true });
    }
    return state;
  } catch (e) { return null; }
}
/* 摆出屏外的固定弹层拉回屏内：只挪真出界的，
 * 居中摆好的不碰，免得把好好的弹层挪歪。 */
function _v384ModalClamp() {
  var moved = 0;
  var vw = 0;
  var vh = 0;
  try {
    vw = (typeof innerWidth === 'number' && innerWidth) ||
      (document.documentElement &&
        document.documentElement.clientWidth) || 0;
    vh = (typeof innerHeight === 'number' && innerHeight) ||
      (document.documentElement &&
        document.documentElement.clientHeight) || 0;
  } catch (e) {}
  if (!(vw > 0 && vh > 0)) return 0;
  _v384All('.modal,.drawer,.popover,.imm-dialog,[role="dialog"]')
    .forEach(function (el) {
      try {
        if (!el || el.hidden || !el.getBoundingClientRect) return;
        if (el.style && el.style.display === 'none') return;
        var pos = '';
        var transform = '';
        if (typeof getComputedStyle === 'function') {
          var cs = getComputedStyle(el);
          pos = cs && cs.position ? String(cs.position) : '';
          transform = cs && cs.transform ? String(cs.transform) : '';
        }
        if (pos !== 'fixed' && pos !== 'absolute') return;
        if (transform && transform !== 'none') return;
        var r = el.getBoundingClientRect();
        if (!r || !(r.width > 0) || !(r.height > 0)) return;
        var box = v384ClampBox({
          viewportW: vw, viewportH: vh, margin: 12,
          left: r.left, top: r.top, width: r.width, height: r.height,
        });
        if (!box.clamped || !el.style) return;
        el.style.left = box.left + 'px';
        el.style.top = box.top + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        moved += 1;
      } catch (e) {}
    });
  return moved;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v384NewCards() {
  var body = _v384ById('sheetBody');
  var bar = _v384ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v384All('#sheetBody [id$="384Box"]').forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      var group = v384Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v384Top) {
        card.dataset.v384Top = '1';
        if (card.style) card.style.order = '-17';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v384Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v384ById('v384-style');
    var cssOk = el && el.textContent === V384_CSS;
    _v384NewCards();
    _v384Sync();
    _v384ModalClamp();
    if (cssOk) return false;
    return v384Install();
  } catch (e) { return false; }
}
var _v384Watching = false;
function v384Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v384ById('v384-style');
    if (old) { old.textContent = V384_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v384-style';
      el.textContent = V384_CSS;
      document.head.appendChild(el);
    }
    _v384NewCards();
    _v384Sync();
    _v384ModalClamp();
    if (!_v384Watching && typeof setInterval === 'function') {
      _v384Watching = true;
      setInterval(v384Guard, 1500);
      try {
        if (typeof addEventListener === 'function') {
          addEventListener('resize', _v384Sync);
        }
      } catch (e) {}
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui384Mount() { return v384Install(); }
v384Install();
/* ================= 回到顶部与摊位定位浮钮结束 v3.84 ================= */
