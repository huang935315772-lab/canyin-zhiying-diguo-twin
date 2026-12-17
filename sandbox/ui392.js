/* ================= 总部界面改进（sandbox/ui392.js）v3.92 =================
 * 集成说明（集成组）：拼版排在 ui391.js 之后（新块
 * start 标记即本文件首行，须同步把 ui391.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui392Install()），也可显式调
 * ui392Init() / ui392Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部卡片「回到刚才看的卡」——
 *     在总部长页里点开哪张卡（点卡身、卡里的钮都
 *     算，键盘落进卡里也算），分组条现成的那一行
 *     里多一枚钮，钮上写清刚才看的是哪张；翻到长
 *     页别处、或去别的页再回来，点这枚钮就滚回那
 *     张卡、给它描一圈金边，落点也挪到那张卡上，
 *     不用从头一张张找。只记这一回看的哪张，不往
 *     存档里写；页重摆、卡换成新的同名卡，照样认
 *     得。还没点开过哪张卡，钮上直说、点了不动。
 *     刚才看的卡眼下被分组那一摊或「只看有事的
 *     卡」收走的，钮上直说它没摆出来，不替它们把
 *     卡硬摆出来；它摆回来，钮自己变回能带人回去
 *     的话。全收成题头的卡题头还摆着，照样能滚回
 *     题头处，不替全收那钮展开。弹层开着时不往页
 *     里添钮、不记卡、不滚页，先让开，关了再摆。
 *     钮摆在分组条现成的那一行里，不另占一行、不
 *     算一张卡、分组张数不变，钮至少 44px 高、长
 *     卡名在钮上截短、读屏听全名，长话折行不切半
 *     截；滚回时卡头让开顶栏，金边描在卡内侧，不
 *     压邻卡、不遮卡里的字。
 * 二、本版新卡（392Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var UI392_CSS = [
  /* —— 一、回到刚才看的卡钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui392BackBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui392BackBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui392BackBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui392BackBtn[aria-disabled="true"]{opacity:.72;cursor:default}',
  /* —— 滚回的那张卡：金边描内侧，卡头让开顶栏 —— */
  '#sheetBody>.ui392Here{outline:2px solid rgba(245,200,107,.95);' +
    'outline-offset:-2px;scroll-margin-top:76px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  /* —— 二、本版新卡同口径加固 —— */
  '#sheetBody [id$="392Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="392Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="392Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="392Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="392Box"] td,#sheetBody [id$="392Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="392Box"] tr,#sheetBody [id$="392Box"] li,' +
    '#sheetBody [id$="392Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="392Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="392Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="392Box"] input,#sheetBody [id$="392Box"] select,' +
    '#sheetBody [id$="392Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="392Box"] img,#sheetBody [id$="392Box"] svg,' +
    '#sheetBody [id$="392Box"] canvas,#sheetBody [id$="392Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="392Box"] pre,#sheetBody [id$="392Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui392BackBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody [id$="392Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function ui392Classify(id, title) {
  try {
    if (typeof ui391Classify === 'function') {
      return ui391Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v390Classify === 'function') {
      return v390Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 刚才看的哪张，这一回记着，不往存档里写。 */
var _ui392Last = null;
function ui392Last() {
  return _ui392Last
    ? { id: _ui392Last.id, title: _ui392Last.title } : null;
}
function _ui392All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui392ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui392HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui392SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不记卡不滚页，
 * 免得底下的页在弹层背后动来动去。空盒子、藏起来
 * 的、没占地方的都不算开着。 */
function _ui392DialogOpen() {
  var found = false;
  _ui392All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui392HasClass(el, 'hidden')) return;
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
function _ui392TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 总部长页直属的卡逐张认一遍；分组条与去处条不算
 * 卡。眼下被分组那一摊或「只看有事的卡」收走的标
 * 出来：这类卡不硬摆出来。全收成题头的卡题头还摆
 * 着，不算收走。 */
function _ui392Cards() {
  var body = _ui392ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' || el.id === 'v365Dir') {
        return false;
      }
      try {
        var hasKids = el.children && el.children.length > 0;
        if (!hasKids && !String(el.textContent || '').trim()) {
          return false;
        }
      } catch (e) { return false; }
      return true;
    })
    .map(function (el) {
      var st = el.style || {};
      var away = !!el.hidden || st.display === 'none' ||
        st.visibility === 'hidden' || _ui392HasClass(el, 'hidden') ||
        _ui392HasClass(el, 'v390Quiet') ||
        (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true');
      return { card: el, id: String(el.id || ''),
        title: _ui392TitleOf(el), away: away };
    });
}
/* 刚才看的那张眼下在哪：先按卡的记号认，页重摆换
 * 了新卡就按卡名认；认不着或被别处收走的如实说。 */
function _ui392FindLast() {
  if (!_ui392Last) return null;
  var cards = _ui392Cards();
  var hit = null;
  if (_ui392Last.id) {
    cards.forEach(function (it) {
      if (!hit && it.id === _ui392Last.id) hit = it;
    });
  }
  if (!hit && _ui392Last.title) {
    cards.forEach(function (it) {
      if (!hit && it.title === _ui392Last.title) hit = it;
    });
  }
  return hit;
}
function _ui392Short(title) {
  var t = String(title || '');
  return t.length > 18 ? t.slice(0, 18) + '…' : t;
}
/* 钮上的话跟着刚才看的卡与它眼下的摆法走，读屏听
 * 全名。 */
function _ui392PaintBtn(btn) {
  if (!btn) return;
  var hit = _ui392FindLast();
  var can = !!hit && !hit.away;
  if (!_ui392Last) {
    btn.textContent = '点开一张卡，这里能带你回来';
  } else if (can) {
    btn.textContent = '回到刚才看的《' +
      _ui392Short(_ui392Last.title) + '》';
  } else {
    btn.textContent = '刚才看的《' +
      _ui392Short(_ui392Last.title) + '》眼下没摆出来';
  }
  if (btn.setAttribute) {
    btn.setAttribute('aria-disabled', can ? 'false' : 'true');
    btn.setAttribute('aria-label', !_ui392Last
      ? '还没点开哪张卡，点开一张，这里能带你回来'
      : can
        ? '回到刚才看的《' + _ui392Last.title + '》'
        : '刚才看的《' + _ui392Last.title +
          '》眼下没摆出来，先切回它摆着的那一摊');
    btn.setAttribute('title', !_ui392Last
      ? '在总部点开一张卡，这里记着，翻远了能带你回来'
      : can
        ? '滚回刚才看的这张卡'
        : '这张卡眼下收着，先切回它摆着的那一摊');
  }
}
/* 记下刚点开的卡：只记卡名与记号，不动卡里的账。
 * 换了新卡就撤掉旧卡的金边；还是同一张就留着。 */
function _ui392Remember(card) {
  if (!card) return false;
  var title = _ui392TitleOf(card);
  if (!title) return false;
  var id = String(card.id || '');
  var same = !!_ui392Last && _ui392Last.id === id &&
    _ui392Last.title === title;
  _ui392Last = { id: id, title: title };
  if (!same) {
    _ui392Cards().forEach(function (it) {
      if (it.card !== card) _ui392SetClass(it.card, 'ui392Here', false);
    });
  }
  var btn = _ui392ById('ui392BackBtn');
  if (btn) _ui392PaintBtn(btn);
  return true;
}
/* 点了、键盘落进了哪张卡：顺着落点往上认到总部长
 * 页直属的那张。分组条与去处条上的点不算看卡，弹
 * 层开着时不记。 */
function _ui392NoteEvent(ev) {
  try {
    if (_ui392DialogOpen()) return;
    var body = _ui392ById('sheetBody');
    var node = ev && ev.target;
    if (!body || !node) return;
    while (node && node.parentNode !== body) node = node.parentNode;
    if (!node || node.id === 'hqsplit370Bar' ||
        node.id === 'v365Dir') return;
    _ui392Remember(node);
  } catch (e) {}
}
/* 点这枚钮：滚回刚才看的卡、描金边、落点挪过去。
 * 卡被别处收走的、弹层开着的，都不动页。 */
function ui392Back() {
  if (_ui392DialogOpen()) return false;
  var hit = _ui392FindLast();
  var btn = _ui392ById('ui392BackBtn');
  if (!hit || hit.away) {
    if (btn) _ui392PaintBtn(btn);
    return false;
  }
  _ui392Cards().forEach(function (it) {
    _ui392SetClass(it.card, 'ui392Here', it.card === hit.card);
  });
  try {
    if (hit.card.scrollIntoView) {
      hit.card.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  } catch (e) {
    try { hit.card.scrollIntoView(); } catch (e2) {}
  }
  try {
    if (hit.card.setAttribute &&
        !(hit.card.getAttribute &&
          hit.card.getAttribute('tabindex') != null)) {
      hit.card.setAttribute('tabindex', '-1');
    }
    if (hit.card.focus) {
      try { hit.card.focus({ preventScroll: true }); }
      catch (e3) { hit.card.focus(); }
    }
  } catch (e) {}
  if (btn) _ui392PaintBtn(btn);
  return true;
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与「只
 * 看有事的卡」点过后卡的来去会变，顺手在分组条上
 * 留个信：谁点了都等一拍把钮上的话对齐。记卡的信
 * 留在总部长页上，页换了新的一张就重新留。 */
function _ui392EnsureBtn() {
  try {
    var body = _ui392ById('sheetBody');
    if (body && body.addEventListener &&
        !(body.dataset && body.dataset.ui392Listen)) {
      if (body.dataset) body.dataset.ui392Listen = '1';
      body.addEventListener('click', _ui392NoteEvent);
      body.addEventListener('focusin', _ui392NoteEvent);
    }
    var bar = _ui392ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui392Listen)) {
      if (bar.dataset) bar.dataset.ui392Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui392Sync(); }, 0);
        }
      });
    }
    var old = _ui392ById('ui392BackBtn');
    if (old) { _ui392PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui392BackBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () { ui392Back(); });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui392PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _ui392NewCards() {
  var body = _ui392ById('sheetBody');
  var bar = _ui392ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _ui392All('#sheetBody [id$="392Box"]').forEach(function (card) {
    try {
      var group = ui392Classify(card.id, _ui392TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.ui392Top) {
        card.dataset.ui392Top = '1';
        if (card.style) card.style.order = '-25';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _ui392Sync() {
  if (_ui392DialogOpen()) return 0;
  _ui392NewCards();
  _ui392EnsureBtn();
  var btn = _ui392ById('ui392BackBtn');
  if (btn) _ui392PaintBtn(btn);
  return 1;
}
function ui392Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui392ById('ui392-style');
    var cssOk = el && el.textContent === UI392_CSS;
    _ui392Sync();
    if (cssOk) return false;
    return ui392Install();
  } catch (e) { return false; }
}
var _ui392Watching = false;
function ui392Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui392ById('ui392-style');
    if (old) { old.textContent = UI392_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui392-style';
      el.textContent = UI392_CSS;
      document.head.appendChild(el);
    }
    _ui392Sync();
    if (!_ui392Watching && typeof setInterval === 'function') {
      _ui392Watching = true;
      setInterval(ui392Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui392Mount() { return ui392Install(); }
function ui392Init() { return ui392Install(); }
ui392Install();
/* ================= 总部界面改进结束 v3.92 ================= */
