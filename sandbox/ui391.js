/* ================= 总部界面改进（sandbox/ui391.js）v3.91 =================
 * 集成说明（集成组）：拼版排在 ui390.js 之后（新块
 * start 标记即本文件首行，须同步把 ui390.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui391Install()），也可显式调
 * ui391Init() / ui391Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部卡片「一键全收 / 全展」——
 *     分组条现成的那一行里多一枚钮，钮上写清眼下摆
 *     着几张可收的卡；点一下把卡都收成题头，一眼扫
 *     完总部都有什么，再点一下全展开逐张细看。部门
 *     名单与去处条照旧摆着，这钮收不走它们；没题头、
 *     没正文可收的卡不硬收，免得收成一团空壳。只收
 *     卡身、不动卡里的账：单张长卡自己收起的样子照
 *     旧算它自己的，全展只放回这一钮收的，不替它展
 *     开；「只看有事的卡」收走的、分组那一摊收起的
 *     卡也照旧归它们管，全收全展都不把它们摆出来。
 *     收没收这一回记着，翻去别的页再回来、卡重新摆
 *     一遍，还按上回那样摆（不往存档里写）。弹层开
 *     着时不往页里添钮、不收卡，先让开，关了再摆。
 *     钮摆在分组条现成的那一行里，不另占一行、不算
 *     一张卡、分组张数不变，钮至少 44px 高、长话折
 *     行不切半截；卡收起只留题头整段收走，不留半截、
 *     不压邻卡。
 * 二、本版新卡（391Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var UI391_CSS = [
  /* —— 一、一键全收钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui391AllBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui391AllBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui391AllBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui391AllBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 全收时只留题头（单张长卡的收起钮也留着，免得
   * 它自己的样子没处看），其余整段收走、不留半截 —— */
  '#sheetBody .ui391Folded>*:not(.ui391Keep):not(.v386FoldRow)' +
    '{display:none!important}',
  '#sheetBody .ui391Folded{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden}',
  /* —— 二、本版新卡同口径加固 —— */
  '#sheetBody [id$="391Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="391Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="391Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="391Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="391Box"] td,#sheetBody [id$="391Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="391Box"] tr,#sheetBody [id$="391Box"] li,' +
    '#sheetBody [id$="391Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="391Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="391Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="391Box"] input,#sheetBody [id$="391Box"] select,' +
    '#sheetBody [id$="391Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="391Box"] img,#sheetBody [id$="391Box"] svg,' +
    '#sheetBody [id$="391Box"] canvas,#sheetBody [id$="391Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="391Box"] pre,#sheetBody [id$="391Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui391AllBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody [id$="391Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function ui391Classify(id, title) {
  try {
    if (typeof v390Classify === 'function') {
      return v390Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v389Classify === 'function') {
      return v389Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 全收没收，这一回记着，不往存档里写。 */
var _ui391FoldedAll = false;
function ui391AllFolded() { return _ui391FoldedAll; }
function _ui391All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui391ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui391Kids(el) {
  var out = [];
  try {
    var kids = el && (el.children || el.childNodes);
    if (kids && typeof kids.length === 'number') {
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] && (kids[i].nodeType == null ||
            kids[i].nodeType === 1)) out.push(kids[i]);
      }
    }
  } catch (e) {}
  return out;
}
function _ui391HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui391SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不收卡，免得底下
 * 的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _ui391DialogOpen() {
  var found = false;
  _ui391All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui391HasClass(el, 'hidden')) return;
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
/* 哪一摊都得看得见的卡，这钮也收不走：部门名单
 * 与装修入口、去处条、分组条自己。 */
function _ui391Protected(card) {
  if (!card) return true;
  var id = String(card.id || '').toLowerCase();
  if (id === 'hqsplit370bar' || id === 'v365dir' ||
      id === 'depttbl') return true;
  try {
    if (card.querySelector &&
        (card.querySelector('#deptTbl') ||
         card.querySelector('#hqDecorBtn'))) return true;
  } catch (e) {}
  return false;
}
function _ui391TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 题头是哪一截：直接摆着的标题，或装着标题的那一截，
 * 与单张长卡收起认的是同一截。 */
function _ui391HeaderOf(card) {
  var kids = _ui391Kids(card);
  for (var i = 0; i < kids.length; i++) {
    var tag = String(kids[i].tagName || '').toLowerCase();
    if (tag === 'h4' || tag === 'h3') return kids[i];
    try {
      if (kids[i].querySelector && kids[i].querySelector('h4')) {
        return kids[i];
      }
    } catch (e) {}
  }
  return null;
}
/* 总部长页直属的卡逐张认一遍：卡多半是外层盒子包着
 * 一张内层卡，收的时候收内层那张的卡身（与单张长卡
 * 收起同一处），题头留着。认不出题头、题头外没正文
 * 可收的，不算可收，免得收成空壳。眼下被分组那一摊
 * 或「只看有事的卡」收走的标出来：张数只数摆在眼前
 * 的，收放本身不碰它们的摆法，等它们摆回来时也已
 * 是全收的样子。 */
function _ui391Cards() {
  var body = _ui391ById('sheetBody');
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
      var target = el;
      var kids = _ui391Kids(el);
      if (kids.length === 1 && _ui391Kids(kids[0]).length >= 2 &&
          _ui391TitleOf(kids[0])) {
        target = kids[0];
      }
      var header = _ui391HeaderOf(target);
      var bodyKids = _ui391Kids(target).filter(function (k) {
        return k !== header && !_ui391HasClass(k, 'v386FoldRow');
      });
      var st = el.style || {};
      var away = !!el.hidden || st.display === 'none' ||
        st.visibility === 'hidden' || _ui391HasClass(el, 'hidden') ||
        _ui391HasClass(el, 'v390Quiet') ||
        (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true');
      return { card: el, target: target, header: header,
        away: away, keep: _ui391Protected(el),
        foldable: !!header && bodyKids.length > 0 };
    });
}
function _ui391Counts() {
  var visible = 0, all = 0;
  _ui391Cards().forEach(function (it) {
    if (it.keep || !it.foldable) return;
    all += 1;
    if (!it.away) visible += 1;
  });
  return { visible: visible, all: all };
}
/* 收一张卡的卡身：只在它自己身上记这一钮的收法，
 * 单张长卡收起的记号、「只看有事的卡」与分组收卡
 * 的摆法一概不碰，全展时也只撤这一份。焦点正落在
 * 要收走的卡身里就先挪回这枚钮，不让人找不着落点；
 * 落在题头或单张收起钮上的不动。 */
function _ui391FoldOne(it) {
  if (it.header) _ui391SetClass(it.header, 'ui391Keep', true);
  _ui391SetClass(it.target, 'ui391Folded', true);
  try {
    var act = (typeof document !== 'undefined')
      ? document.activeElement : null;
    if (!act || act === it.header) return;
    var node = act, inside = false, kept = false;
    while (node) {
      if (node === it.header || _ui391HasClass(node, 'v386FoldRow')) {
        kept = true;
      }
      if (node === it.target) { inside = true; break; }
      node = node.parentNode;
    }
    if (inside && !kept) {
      var btn = _ui391ById('ui391AllBtn');
      if (btn && btn.focus) btn.focus();
      else if (act.blur) act.blur();
    }
  } catch (e) {}
}
function _ui391UnfoldOne(it) {
  _ui391SetClass(it.target, 'ui391Folded', false);
}
/* 按全收没收摆卡：收就把可收的卡都收成题头（部门
 * 名单照旧），展就只撤这一钮收的。眼下被别处收走
 * 的卡也一并记上这一份，但不改它被收走的样子。 */
function _ui391Apply() {
  _ui391Cards().forEach(function (it) {
    if (it.keep || !it.foldable) {
      _ui391UnfoldOne(it);
      return;
    }
    if (_ui391FoldedAll) _ui391FoldOne(it);
    else _ui391UnfoldOne(it);
  });
  return _ui391Counts();
}
/* 钮上的话跟着眼下摆着的卡走，读屏也听得清几张。 */
function _ui391PaintBtn(btn, counts) {
  if (!btn) return;
  var c = counts || _ui391Counts();
  if (!_ui391FoldedAll) {
    btn.textContent = c.visible > 0
      ? '一键收起全部卡 · ' + c.visible + ' 张'
      : '一键收起全部卡';
  } else if (c.all > 0) {
    btn.textContent = c.visible > 0
      ? '卡都收好了 · ' + c.visible + ' 张 · 点这里全展开'
      : '卡都收好了 · 点这里全展开';
  } else {
    btn.textContent = '眼下没有可收的卡 · 点这里关';
  }
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui391FoldedAll ? 'true' : 'false');
    btn.setAttribute('aria-label', !_ui391FoldedAll
      ? ('一键收起全部卡' + (c.visible > 0
          ? '，眼下摆着 ' + c.visible + ' 张可收的卡'
          : '，眼下摆着的卡里没有可收的') +
        '，部门名单照旧摆着')
      : (c.all > 0
          ? '卡都收好了，点这里把卡全展开'
          : '眼下没有可收的卡，点这里关掉'));
    btn.setAttribute('title', !_ui391FoldedAll
      ? '把卡都收成题头一眼扫完，部门名单照旧摆着'
      : '把卡全展开，逐张细看');
  }
}
/* 点一下这钮：只收放卡身，不动任何一笔账。弹层开
 * 着时不摆弄底下的页。 */
function ui391ToggleAll(force) {
  if (_ui391DialogOpen()) return _ui391FoldedAll;
  _ui391FoldedAll = (typeof force === 'boolean')
    ? force : !_ui391FoldedAll;
  var counts = _ui391Apply();
  var btn = _ui391ById('ui391AllBtn');
  if (btn) _ui391PaintBtn(btn, counts);
  return _ui391FoldedAll;
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与「只
 * 看有事的卡」点过后那一行会重摆、卡的来去会变，
 * 顺手在分组条上留个信：谁点了都等一拍再按全收没
 * 收重摆、把钮上的张数对齐。 */
function _ui391EnsureBtn() {
  try {
    var bar = _ui391ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui391Listen)) {
      if (bar.dataset) bar.dataset.ui391Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui391Sync(); }, 0);
        }
      });
    }
    var old = _ui391ById('ui391AllBtn');
    if (old) { _ui391PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui391AllBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui391ToggleAll();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui391PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _ui391NewCards() {
  var body = _ui391ById('sheetBody');
  var bar = _ui391ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _ui391All('#sheetBody [id$="391Box"]').forEach(function (card) {
    try {
      var group = ui391Classify(card.id, _ui391TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.ui391Top) {
        card.dataset.ui391Top = '1';
        if (card.style) card.style.order = '-24';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _ui391Sync() {
  if (_ui391DialogOpen()) return 0;
  _ui391NewCards();
  _ui391EnsureBtn();
  var counts = _ui391Apply();
  var btn = _ui391ById('ui391AllBtn');
  if (btn) _ui391PaintBtn(btn, counts);
  return 1;
}
function ui391Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui391ById('ui391-style');
    var cssOk = el && el.textContent === UI391_CSS;
    _ui391Sync();
    if (cssOk) return false;
    return ui391Install();
  } catch (e) { return false; }
}
var _ui391Watching = false;
function ui391Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui391ById('ui391-style');
    if (old) { old.textContent = UI391_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui391-style';
      el.textContent = UI391_CSS;
      document.head.appendChild(el);
    }
    _ui391Sync();
    if (!_ui391Watching && typeof setInterval === 'function') {
      _ui391Watching = true;
      setInterval(ui391Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui391Mount() { return ui391Install(); }
function ui391Init() { return ui391Install(); }
ui391Install();
/* ================= 总部界面改进结束 v3.91 ================= */
