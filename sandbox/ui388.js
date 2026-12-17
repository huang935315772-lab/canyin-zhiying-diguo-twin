/* ================= 总部界面改进（sandbox/ui388.js）v3.88 =================
 * 集成说明（集成组）：拼版排在 ui387.js 之后（新块
 * start 标记即本文件首行，须同步把 ui387.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v388Install()），也可显式调
 * ui388Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部长页逐张看卡——分组条那一行
 *     里多一枚「逐张看卡」钮，点一下带到第一张卡并给
 *     它描一圈金边，一眼知道正看到哪张；再点「下一张
 *     卡」依次往下走，走到最后一张钮变成「看完了，收
 *     起标记」，点下金边收掉、原样放回，随时可关。只
 *     描边和带路，不藏卡、不挪卡、不改字号、不缩钮
 *     （钮仍至少 44px 高），金边描在卡内侧，不占地方、
 *     不压邻卡、不会出现半截字。看到哪张这一回记着，
 *     翻去别的页再回来、卡重新摆一遍，金边还落在同一
 *     张上（不擅自滚动）。藏起来的卡、空卡不算数，逐
 *     张走时跳过。钮摆在分组条现成的那一行里，不另占
 *     一行、不算一张卡、分组张数不变。弹层开着时不往
 *     页里添钮、不挪标记，先让开，关了再摆。
 * 二、弹层与提示条四边钳制：宽不超屏边留白，长话
 *     折行，钮至少 44px，不被屏边切掉半截。
 * 三、本版新卡（388Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V388_CSS = [
  /* —— 一、逐张看卡钮：摆在分组条现成一行里，44px —— */
  '#v388WalkBtn{flex:0 0 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:nowrap;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#v388WalkBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#v388WalkBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#v388WalkBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 正看到的这张：金边描在内侧，不占地方不压邻卡 ——
   * 跳过去时卡头让开粘顶的分组条，不被条盖住半截。 */
  '#sheetBody>* .v388Here,#sheetBody>.v388Here{' +
    'outline:3px solid rgba(245,200,107,.95);outline-offset:-3px;' +
    'scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:56px}',
  /* —— 二、弹层与提示条钳制：不超屏、不切半截 —— */
  '#sheet,.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"],#toast{max-width:calc(100vw - 24px)!important;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '.modal,.drawer,.popover,.imm-dialog,#crSheet,[role="dialog"]' +
    '{max-height:calc(100dvh - 24px)!important;overflow:auto;' +
    'overscroll-behavior:contain;scrollbar-gutter:stable;' +
    'scroll-padding-top:16px;scroll-padding-bottom:56px}',
  '#toast{max-height:calc(100dvh - 24px);overflow-y:auto;' +
    'overscroll-behavior:contain;scrollbar-gutter:stable}',
  '#toast button,.modal button,.drawer button,.popover button,' +
    '.imm-dialog button,[role="dialog"] button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3;box-sizing:border-box}',
  '#toast *,.modal>*,.drawer>*,.popover>*,.imm-dialog>*,#crSheet>*,' +
    '[role="dialog"]>*{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box}',
  /* —— 三、本版新卡同口径加固 —— */
  '#sheetBody [id$="388Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="388Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="388Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="388Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="388Box"] td,#sheetBody [id$="388Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="388Box"] tr,#sheetBody [id$="388Box"] li,' +
    '#sheetBody [id$="388Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="388Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="388Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="388Box"] input,#sheetBody [id$="388Box"] select,' +
    '#sheetBody [id$="388Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="388Box"] img,#sheetBody [id$="388Box"] svg,' +
    '#sheetBody [id$="388Box"] canvas,#sheetBody [id$="388Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="388Box"] pre,#sheetBody [id$="388Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#v388WalkBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody [id$="388Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v388Classify(id, title) {
  try {
    if (typeof v387Classify === 'function') {
      return v387Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v386Classify === 'function') {
      return v386Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 正看到哪张，这一回记着，不往存档里写。空着就是没在逐张看。 */
var _v388HereId = '';
var _v388HereIdx = -1;
function v388Here() { return _v388HereId; }
function _v388All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v388ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v388HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _v388SetClass(el, name, on) {
  try {
    if (el.classList && el.classList.toggle) {
      el.classList.toggle(name, !!on);
      return;
    }
  } catch (e) {}
  var parts = String(el.className || '').split(/\s+/)
    .filter(function (p) { return p && p !== name; });
  if (on) parts.push(name);
  el.className = parts.join(' ');
}
/* 弹层开着没：开着就先让开，不添钮不挪标记，
 * 免得底下的页在弹层背后动来动去。空盒子、
 * 藏起来的、没占地方的都不算开着。 */
function _v388DialogOpen() {
  var found = false;
  _v388All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_v388HasClass(el, 'hidden')) return;
      var hasKids = el.children && el.children.length > 0;
      if (!hasKids &&
          !String(el.textContent || '').trim()) return;
      var h = +el.offsetHeight || 0;
      var w = +el.offsetWidth || 0;
      if (!h && !w) return;
      found = true;
    } catch (e) {}
  });
  return found;
}
/* 能逐张看的卡：总部长页直属的卡，分组条与去处条
 * 不是卡；藏起来的、空着的跳过，不带人去看空处。 */
function _v388Cards() {
  var body = _v388ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' || el.id === 'v365Dir') {
        return false;
      }
      try {
        if (el.hidden) return false;
        if (el.getAttribute &&
            el.getAttribute('aria-hidden') === 'true') return false;
        var st = el.style || {};
        if (st.display === 'none' || st.visibility === 'hidden') {
          return false;
        }
        if (_v388HasClass(el, 'hidden')) return false;
        var hasKids = el.children && el.children.length > 0;
        if (!hasKids && !String(el.textContent || '').trim()) {
          return false;
        }
      } catch (e) { return false; }
      return true;
    });
}
function _v388TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 钮上的话跟着走到哪张走，读屏也听得清正看哪张。 */
function _v388PaintBtn(btn) {
  if (!btn) return;
  var cards = _v388Cards();
  var idx = _v388HereIdx;
  cards.forEach(function (c, i) {
    if (c.id && c.id === _v388HereId) idx = i;
  });
  if (idx >= cards.length) idx = -1;
  var walking = idx >= 0;
  var last = walking && idx === cards.length - 1;
  btn.textContent = !walking ? '逐张看卡'
    : (last ? '看完了，收起标记' : '下一张卡');
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', walking ? 'true' : 'false');
    var title = walking ? _v388TitleOf(cards[idx]) : '';
    btn.setAttribute('aria-label', !walking
      ? '逐张看卡，从第一张带起'
      : ('正看到「' + (title || '这一张') + '」，' +
        (last ? '点这里收起标记' : '点这里看下一张')));
    btn.setAttribute('title', !walking
      ? '一张一张往下看，不漏卡'
      : (last ? '收起金边标记' : '带到下一张卡'));
  }
}
/* 把金边对到记着的那张上：页重新摆过也照旧，
 * 只描边不滚动，不擅自把人带走。 */
function _v388ApplyHere() {
  var cards = _v388Cards();
  var found = false;
  cards.forEach(function (c, i) {
    var on = _v388HereId ? c.id === _v388HereId
      : (_v388HereIdx >= 0 && i === _v388HereIdx);
    if (on) found = true;
    _v388SetClass(c, 'v388Here', on);
  });
  if ((_v388HereId || _v388HereIdx >= 0) && !found) {
    _v388HereId = ''; _v388HereIdx = -1;
  }
  var btn = _v388ById('v388WalkBtn');
  if (btn) _v388PaintBtn(btn);
  return found;
}
/* 收起标记：金边与记着的张一并放回原样。 */
function v388ClearHere() {
  _v388HereId = ''; _v388HereIdx = -1;
  _v388ApplyHere();
  return '';
}
/* 往下走一张：没在看就从第一张带起，走到尾再点
 * 就收起。只带路描边，不动卡里的任何东西。 */
function v388NextCard() {
  if (_v388DialogOpen()) return _v388HereId;
  var cards = _v388Cards();
  if (!cards.length) return v388ClearHere();
  var idx = _v388HereIdx;
  cards.forEach(function (c, i) {
    if (c.id && c.id === _v388HereId) idx = i;
  });
  if (idx >= cards.length - 1 && idx >= 0) return v388ClearHere();
  var next = cards[idx + 1];
  _v388HereId = next.id || '';
  _v388HereIdx = idx + 1;
  _v388ApplyHere();
  try {
    if (next.scrollIntoView) {
      var calm = false;
      try {
        calm = typeof matchMedia === 'function' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (e) {}
      next.scrollIntoView({ block: 'start',
        behavior: calm ? 'auto' : 'smooth' });
    }
  } catch (e) {
    try { if (next.scrollIntoView) next.scrollIntoView(); } catch (e2) {}
  }
  return _v388HereId || String(_v388HereIdx);
}
/* 逐张看卡钮摆进分组条现成的那一行：只摆一份，
 * 不另占一行、不算一张卡。没分组条的页不摆。 */
function _v388EnsureBtn() {
  try {
    var bar = _v388ById('hqsplit370Bar');
    if (!bar) return false;
    var old = _v388ById('v388WalkBtn');
    if (old) { _v388PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v388WalkBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        v388NextCard();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _v388PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v388NewCards() {
  var body = _v388ById('sheetBody');
  var bar = _v388ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v388All('#sheetBody [id$="388Box"]').forEach(function (card) {
    try {
      var group = v388Classify(card.id, _v388TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v388Top) {
        card.dataset.v388Top = '1';
        if (card.style) card.style.order = '-21';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _v388Sync() {
  if (_v388DialogOpen()) return 0;
  _v388NewCards();
  _v388EnsureBtn();
  _v388ApplyHere();
  return 1;
}
function v388Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v388ById('v388-style');
    var cssOk = el && el.textContent === V388_CSS;
    _v388Sync();
    if (cssOk) return false;
    return v388Install();
  } catch (e) { return false; }
}
var _v388Watching = false;
function v388Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v388ById('v388-style');
    if (old) { old.textContent = V388_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v388-style';
      el.textContent = V388_CSS;
      document.head.appendChild(el);
    }
    _v388Sync();
    if (!_v388Watching && typeof setInterval === 'function') {
      _v388Watching = true;
      setInterval(v388Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui388Mount() { return v388Install(); }
v388Install();
/* ================= 总部界面改进结束 v3.88 ================= */
