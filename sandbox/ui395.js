/* ================= 总部界面改进（sandbox/ui395.js）v3.95 =================
 * 集成说明（集成组）：拼版排在 ui395.js 之后（新块
 * start 标记即本文件首行，须同步把 ui395.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui395Install()），也可显式调
 * ui395Init() / ui395Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：标出本摊新卡——分组条现成的那
 *     一行里多一枚钮，钮上写清眼下标没标、点下去换
 *     成哪样。标出时本摊三张新卡（团购核销、预制菜
 *     半成品、九册复用核对与食材抽样第七批）题头后
 *     多一句「本摊新卡」、卡边描金，一眼认得出哪几
 *     张是这一摊新摆的；收起标记就回到原样。标记只
 *     在总部长页自己身上记一笔、只记这一回，翻去别
 *     的页再回来还按上回那样，不往存档里写；没分组
 *     条的页不摆这钮、也不把标记带过去。弹层开着时
 *     不往页里添钮、不换标记，先让开，关了再摆。
 *     全收成题头的卡照旧只留题头，「只看有事的卡」
 *     与分组那一摊收走的卡照旧收着、不会被标出来摆
 *     到眼前，「回到刚才看的卡」的金边、紧凑宽松两
 *     档空当也照旧，各管各的、不打架。钮摆在分组条
 *     现成的那一行里，不另占一行、不算一张卡、分组
 *     张数不变，钮至少 44px 高、长话折行不切半截；
 *     标记只加题头一句与描边，不改卡高矮、不藏字、
 *     不挪卡，零重叠、不切半截。
 * 二、本版新卡 chain395aBox / chain395bBox /
 *     asset395Box 照 ui395 的样子在本文件里逐张登记
 *     归摊（不改 ui395 那个共享文件）：先认集成组已
 *     经登记好的那一摊，没登记的按经营门店那摊摆，
 *     再往下认 ui395 / ui393 的旧登记；同口径加固并
 *     置顶，卡自己已经排了先后的不抢。
 * 界面话只说游戏世界的事。 */
var UI395_CARDS = {
  chain395abox: 'ops', chain395bbox: 'ops', asset395box: 'ops'
};
var UI395_CSS = [
  /* —— 一、标出本摊新卡钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui395MarkBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui395MarkBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui395MarkBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui395MarkBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 395Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain395"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset395"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  /* —— 三、标出本摊新卡：题头多一句、卡边描金。
   * 不写 display / visibility，不定高、不藏字、不挪
   * 卡，全收、只看有事、分组收卡、回到刚才看的卡与
   * 紧凑宽松各管各的。 */
  '#sheetBody.ui395MarkNew [id^="chain395"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody.ui395MarkNew [id^="asset395"][id$="Box"]:not([id$="CardBox"]){' +
    'outline:2px solid rgba(245,200,107,.95);outline-offset:-2px}',
  '#sheetBody.ui395MarkNew [id^="chain395"][id$="Box"]:not([id$="CardBox"]) h4::after,' +
    '#sheetBody.ui395MarkNew [id^="asset395"][id$="Box"]:not([id$="CardBox"]) h4::after{' +
    'content:" · 本摊新卡";color:#F5C86B;font-size:12px;' +
    'font-weight:800;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui395MarkBtn{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui394 / ui393 的旧登记。 */
function ui395Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI395_CARDS[nid]) return UI395_CARDS[nid];
  try {
    if (typeof ui394Classify === 'function') {
      var g394 = ui394Classify(id, title);
      if (g394) return g394;
    }
  } catch (e) {}
  try {
    if (typeof ui393Classify === 'function') {
      return ui393Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 这一回标没标本摊新卡，记着，不往存档里写。 */
var _ui395Mark = false;
function ui395Mark() { return _ui395Mark; }
function _ui395All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui395ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui395HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui395SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不换摆法，免得底
 * 下的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _ui395DialogOpen() {
  var found = false;
  _ui395All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui395HasClass(el, 'hidden')) return;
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
/* 按这一回记的标记摆总部长页：只在长页自己身上记
 * 一笔，不逐张碰卡——全收的题头、只看有事与分组收
 * 走的卡、回到刚才看的卡的金边，一概不碰。没分组
 * 条的页不是总部长页，把标记撤掉，不带过去。 */
function _ui395Apply() {
  var body = _ui395ById('sheetBody');
  if (!body) return false;
  var onHq = !!_ui395ById('hqsplit370Bar');
  _ui395SetClass(body, 'ui395MarkNew', onHq && _ui395Mark);
  return onHq;
}
/* 钮上的话写清眼下标没标、点下去换成哪样。 */
function _ui395PaintBtn(btn) {
  if (!btn) return;
  btn.textContent = _ui395Mark
    ? '本摊新卡已标出 · 点这里收起标记'
    : '标出本摊新卡 · 点这里标出';
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', _ui395Mark ? 'true' : 'false');
    btn.setAttribute('aria-label', _ui395Mark
      ? '本摊新卡眼下已标出，点这里收起标记'
      : '点这里标出本摊新卡，题头多一句本摊新卡、卡边描金');
    btn.setAttribute('title', _ui395Mark
      ? '收起本摊新卡的标记'
      : '把本摊三张新卡标出来，一眼认得出');
  }
}
/* 点一下这钮标出或收起，也可直接点名标没标；只换标记，
 * 不动任何一笔账。弹层开着时不摆弄底下的页，记的
 * 标记也不换。 */
function ui395SetMark(on) {
  if (_ui395DialogOpen()) return _ui395Mark;
  _ui395Mark = on === true;
  _ui395Apply();
  var btn = _ui395ById('ui395MarkBtn');
  if (btn) _ui395PaintBtn(btn);
  return _ui395Mark;
}
function ui395ToggleMark(force) {
  if (force === true || force === false) return ui395SetMark(force);
  return ui395SetMark(!_ui395Mark);
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与全收、
 * 只看有事、回到刚才看的卡那几枚钮点过后那一行可
 * 能重摆，顺手在分组条上留个信：谁点了都等一拍把
 * 这枚钮与这一档空当对齐（重摆也不会摆出第二份）。 */
function _ui395EnsureBtn() {
  try {
    var bar = _ui395ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui395Listen)) {
      if (bar.dataset) bar.dataset.ui395Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui395Sync(); }, 0);
        }
      });
    }
    var old = _ui395ById('ui395MarkBtn');
    if (old) { _ui395PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui395MarkBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui395ToggleMark();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui395PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
/* 本版新卡归摊登记 + 置顶，只摆一次：登记先行——卡
 * 还没摆上页也先把本摊三张记进分组那本册子（已经
 * 登记过的不改口），分组条首访数张数时就认得，不等
 * 巡检补登记；登记是这一拍补上的，就把分组条按钮上
 * 的张数原地对齐。置顶真挪位到分组条后（长页不是
 * 一排摆的，光写先后序挪不动卡），卡自己已经排了
 * 先后的不抢；没分组条或卡不在长页直属时不记号，
 * 下一拍再挪。卡里的内层盒子（编号以 CardBox 结
 * 尾）不是一张卡，不登记、不挪位、不描金边。 */
function _ui395NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI395_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI395_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui395ById('sheetBody');
  var bar = _ui395ById('hqsplit370Bar');
  var anchor = bar;
  /* 更晚一摊的新卡已经摆在条后时让它在前，不抢它的位 */
  while (anchor && anchor.nextSibling &&
      /^(chain396|asset396)[ab]?Box$/.test(String(anchor.nextSibling.id || ''))) {
    anchor = anchor.nextSibling;
  }
  _ui395All('#sheetBody [id^="chain395"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset395"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui395Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui395Top) {
        if (card.style && card.style.order) {
          card.dataset.ui395Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui395Top = '1';
          if (card.style) card.style.order = '-27';
          body.insertBefore(card, anchor.nextSibling || null);
          anchor = card;
          moved += 1;
        }
      }
    } catch (e) {}
  });
  if (registered > 0 && body) {
    try {
      if (typeof hqsplit370RefreshCounts === 'function') {
        hqsplit370RefreshCounts(body);
      }
    } catch (e) {}
  }
  return moved;
}
function _ui395Sync() {
  if (_ui395DialogOpen()) return 0;
  _ui395NewCards();
  _ui395Apply();
  _ui395EnsureBtn();
  var btn = _ui395ById('ui395MarkBtn');
  if (btn) _ui395PaintBtn(btn);
  return 1;
}
function ui395Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui395ById('ui395-style');
    var cssOk = el && el.textContent === UI395_CSS;
    _ui395Sync();
    if (cssOk) return false;
    return ui395Install();
  } catch (e) { return false; }
}
var _ui395Watching = false;
function ui395Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui395ById('ui395-style');
    if (old) { old.textContent = UI395_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui395-style';
      el.textContent = UI395_CSS;
      document.head.appendChild(el);
    }
    _ui395Sync();
    if (!_ui395Watching && typeof setInterval === 'function') {
      _ui395Watching = true;
      setInterval(ui395Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui395Mount() { return ui395Install(); }
function ui395Init() { return ui395Install(); }
ui395Install();
/* ================= 总部界面改进结束 v3.95 ================= */
