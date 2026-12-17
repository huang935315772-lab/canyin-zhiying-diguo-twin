/* ================= 总部界面改进（sandbox/ui387.js）v3.87 =================
 * 集成说明（集成组）：拼版排在 ui386.js 之后（新块
 * start 标记即本文件首行，须同步把 ui386.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v387Install()），也可显式调
 * ui387Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进（二选一选更稳的）：总部长页卡片
 *     密度切换——分组条那一行里多一枚「卡片摆紧些」
 *     钮，点一下各卡上下留白与卡间空当收紧，一屏多
 *     看几张、少翻几下；再点「卡片摆松些」原样放回，
 *     随时可关。只收留白，不藏卡、不改字号、不缩钮
 *     （钮仍至少 44px 高），不设死高度、不裁内容，
 *     不会出现半截字。选哪种这一回记着，翻去别的页
 *     再回来、卡重新摆一遍，也还是选中的样子。钮摆
 *     在分组条现成的那一行里，不另占一行、不算一张
 *     卡、分组张数不变；条本身高度不变，不多压下面的
 *     卡。弹层开着时不往页里添钮、不挪卡，先让开，
 *     关了再摆。
 * 二、弹层与提示条四边钳制：宽不超屏边留白，长话
 *     折行，钮至少 44px，不被屏边切掉半截。
 * 三、本版新卡（387Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V387_CSS = [
  /* —— 一、密度钮：摆在分组条现成一行里，44px —— */
  '#v387DensityBtn{flex:0 0 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:nowrap;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#v387DensityBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#v387DensityBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#v387DensityBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 摆紧些：只收卡的上下留白与卡间空当 ——
   * 不碰分组条与去处条（粘顶高度不变、不多压卡），
   * 不改字号、不缩钮、不设死高度、不藏内容。 */
  '#sheetBody.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir)' +
    '{margin-bottom:8px!important;padding-top:10px!important;' +
    'padding-bottom:10px!important}',
  '#sheetBody.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir) h4' +
    '{margin-top:2px!important;margin-bottom:6px!important}',
  '#sheetBody.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir) td,' +
    '#sheetBody.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir) th' +
    '{padding-top:4px!important;padding-bottom:4px!important;' +
    'line-height:1.4}',
  '#sheetBody.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir) li' +
    '{margin-top:2px!important;margin-bottom:2px!important;' +
    'line-height:1.45}',
  /* 摆紧了钮也不许矮过 44px，免得点不准 */
  '#sheetBody.v387Compact button{min-height:44px}',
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
  '#sheetBody [id$="387Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="387Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="387Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="387Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="387Box"] td,#sheetBody [id$="387Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="387Box"] tr,#sheetBody [id$="387Box"] li,' +
    '#sheetBody [id$="387Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="387Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="387Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="387Box"] input,#sheetBody [id$="387Box"] select,' +
    '#sheetBody [id$="387Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="387Box"] img,#sheetBody [id$="387Box"] svg,' +
    '#sheetBody [id$="387Box"] canvas,#sheetBody [id$="387Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="387Box"] pre,#sheetBody [id$="387Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#v387DensityBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody [id$="387Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v387Classify(id, title) {
  try {
    if (typeof v386Classify === 'function') {
      return v386Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v385Classify === 'function') {
      return v385Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 摆紧还是摆松，这一回记着，不往存档里写。
 * 只认这两个说法，别的都当摆松（原样）。 */
var _v387Compact = false;
function v387Density() { return _v387Compact ? 'compact' : 'roomy'; }
function v387SetDensity(mode) {
  _v387Compact = String(mode == null ? '' : mode) === 'compact';
  _v387ApplyDensity();
  return v387Density();
}
function v387ToggleDensity() {
  return v387SetDensity(_v387Compact ? 'roomy' : 'compact');
}
function _v387All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v387ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v387HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _v387SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不挪卡，
 * 免得底下的页在弹层背后动来动去。空盒子、
 * 藏起来的、没占地方的都不算开着。 */
function _v387DialogOpen() {
  var found = false;
  _v387All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_v387HasClass(el, 'hidden')) return;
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
/* 钮上的话跟着摆紧摆松走，读屏也听得清。 */
function _v387PaintBtn(btn) {
  if (!btn) return;
  btn.textContent = _v387Compact ? '卡片摆松些' : '卡片摆紧些';
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', _v387Compact ? 'true' : 'false');
    btn.setAttribute('aria-label', _v387Compact
      ? '卡片摆松些，留白放回来'
      : '卡片摆紧些，一屏多看几张');
    btn.setAttribute('title', _v387Compact
      ? '把卡片留白放回来'
      : '收紧卡片留白，少翻几下');
  }
}
/* 把记着的摆法对到页上：页重新摆过也照旧。 */
function _v387ApplyDensity() {
  var body = _v387ById('sheetBody');
  if (!body) return false;
  _v387SetClass(body, 'v387Compact', _v387Compact);
  var btn = _v387ById('v387DensityBtn');
  if (btn) _v387PaintBtn(btn);
  return true;
}
/* 密度钮摆进分组条现成的那一行：只摆一份，
 * 不另占一行、不算一张卡。没分组条的页不摆。 */
function _v387EnsureBtn() {
  try {
    var bar = _v387ById('hqsplit370Bar');
    if (!bar) return false;
    var old = _v387ById('v387DensityBtn');
    if (old) { _v387PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v387DensityBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        v387ToggleDensity();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _v387PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
function _v387TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v387NewCards() {
  var body = _v387ById('sheetBody');
  var bar = _v387ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v387All('#sheetBody [id$="387Box"]').forEach(function (card) {
    try {
      var group = v387Classify(card.id, _v387TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v387Top) {
        card.dataset.v387Top = '1';
        if (card.style) card.style.order = '-20';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _v387Sync() {
  if (_v387DialogOpen()) return 0;
  _v387NewCards();
  _v387EnsureBtn();
  _v387ApplyDensity();
  return 1;
}
function v387Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v387ById('v387-style');
    var cssOk = el && el.textContent === V387_CSS;
    _v387Sync();
    if (cssOk) return false;
    return v387Install();
  } catch (e) { return false; }
}
var _v387Watching = false;
function v387Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v387ById('v387-style');
    if (old) { old.textContent = V387_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v387-style';
      el.textContent = V387_CSS;
      document.head.appendChild(el);
    }
    _v387Sync();
    if (!_v387Watching && typeof setInterval === 'function') {
      _v387Watching = true;
      setInterval(v387Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui387Mount() { return v387Install(); }
v387Install();
/* ================= 总部界面改进结束 v3.87 ================= */
