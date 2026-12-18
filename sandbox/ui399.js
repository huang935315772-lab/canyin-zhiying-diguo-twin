/* ================= 总部界面改进（sandbox/ui399.js）v3.99 =================
 * 集成说明（集成组）：拼版排在 ui398.js 之后（新块
 * start 标记即本文件首行，须同步把 ui398.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui399Install()），也可显式调
 * ui399Init() / ui399Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：跳到本摊第一张——分组条现成
 *     的那一行里多一枚钮，钮上写清眼下摆着的卡里排
 *     最前的是哪张，点一下直接滚到那张卡的题头处，
 *     不用一张张往下翻。翻深后右下角那排浮钮已有
 *     「回到顶部」与「摊位定位」，上一版已有「跳到本摊
 *     最后一张」，本钮补的是反方向：
 *     一下到本摊开头，与浮钮不重复。这一回不记任何
 *     状态、不往存档里写，钮上的话每次按眼下摆着的
 *     卡现算；没分组条的页不摆这钮。弹层开着时不往
 *     页里添钮、点了也不滚页，先让开，关了再摆。
 *     只滚页，不碰既有六样、各管各的：全收成题头的
 *     卡题头还摆着，照样能跳到题头处，不替全收那钮
 *     展开；「只看有事的卡」、分组那一摊与「只看本
 *     摊新卡」收走的卡一律跳过、不硬摆出来，钮上说
 *     的第一张就是眼前真摆着的第一张（只看本摊
 *     新卡时，本版新卡不在那份名单里，照旧收着、不
 *     往它身上跳）；「回到刚才看的卡」的金边与记着
 *     的那张不碰，落点留在本钮上；紧凑宽松两档空当
 *     照旧；「标出本摊新卡」的题头一句与描金不碰。
 *     本摊一张卡都没摆在眼前时钮上直说、点了不动。
 *     钮摆在分组条现成的那一行里，不另占一行、不算
 *     一张卡、分组张数不变，钮至少 44px 高、长卡名
 *     在钮上截短、读屏听全名，长话折行不切半截；滚
 *     到时卡头让开粘性条，不压邻卡、不遮卡里的字。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain399aBox / chain399bBox /
 *     asset399Box 三张登记（不改 ui398 那个共享文
 *     件）：先认集成组已经登记好的那一摊（它知道这
 *     张卡讲的是哪摊的事，登记过的不改口），没登记
 *     的按经营门店那摊摆，再往下认 ui398 / ui396 / ui395 /
 *     ui394 的旧登记；同口径加固并置顶，卡自己已经
 *     排了先后的不抢。若本版新卡实际编号不是这三
 *     张、或讲的不是经营门店那摊，集成组须在拼版前
 *     先把实际编号登记进分组那本册子定好归摊，并知
 *     会界面组同步改本文件的登记表与认卡的写法，否
 *     则加固与置顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI399_CARDS = {
  chain399abox: 'ops', chain399bbox: 'ops', asset399box: 'ops'
};
var UI399_CSS = [
  /* —— 一、跳到本摊第一张钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui399FirstBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui399FirstBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui399FirstBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui399FirstBtn[aria-disabled="true"]{opacity:.72;cursor:default}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 399Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain399"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset399"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui399FirstBtn{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui396 / ui395 / ui394 的旧登记。 */
function ui399Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI399_CARDS[nid]) return UI399_CARDS[nid];
  try {
    if (typeof ui398Classify === 'function') {
      var g398 = ui398Classify(id, title);
      if (g398) return g398;
    }
  } catch (e) {}
  try {
    if (typeof ui396Classify === 'function') {
      var g396 = ui396Classify(id, title);
      if (g396) return g396;
    }
  } catch (e) {}
  try {
    if (typeof ui395Classify === 'function') {
      var g395 = ui395Classify(id, title);
      if (g395) return g395;
    }
  } catch (e) {}
  try {
    if (typeof ui394Classify === 'function') {
      return ui394Classify(id, title);
    }
  } catch (e) {}
  return '';
}
function _ui399All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui399ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui399HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
/* 弹层开着没：开着就先让开，不添钮不滚页，免得底
 * 下的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _ui399DialogOpen() {
  var found = false;
  _ui399All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui399HasClass(el, 'hidden')) return;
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
function _ui399TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 这一层摆没摆在眼前：藏起来的、只看有事收走的都
 * 不算（全收成题头的题头还摆着，算摆在眼前）。 */
function _ui399NodeHidden(node) {
  var st = node.style || {};
  return !!(node.hidden || st.display === 'none' ||
    st.visibility === 'hidden' ||
    _ui399HasClass(node, 'hidden') ||
    _ui399HasClass(node, 'v390Quiet') ||
    (node.getAttribute &&
      node.getAttribute('aria-hidden') === 'true'));
}
/* 「只看本摊新卡」开着时眼前只剩它名单里的卡，其余
 * 整张收走：那份名单照 ui396 的摆法认，本版新卡不
 * 在名单里，照旧收着，不往它身上跳。 */
function _ui399OnlyNewKeeps(body, el) {
  if (!_ui399HasClass(body, 'ui396OnlyNew')) return true;
  var id = String(el.id || '');
  if (id === 'v365Dir' || id === 'deptTbl' ||
      id === 'chain396aBox' || id === 'chain396bBox' ||
      id === 'asset396Box') return true;
  try {
    return !!(el.querySelector &&
      (el.querySelector('#deptTbl') ||
       el.querySelector('#hqDecorBtn')));
  } catch (e) { return false; }
}
/* 眼下摆在眼前的卡逐张认一遍：只认总部长页直属、
 * 有题头的卡，分组条、去处条与页尾那句提示不算卡；
 * 被只看有事、分组那一摊或只看本摊新卡收走的跳过。 */
function _ui399ShownCards() {
  var body = _ui399ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' ||
          el.id === 'v365Dir' || el.id === 'v383RowHint') {
        return false;
      }
      if (_ui399NodeHidden(el)) return false;
      if (!_ui399OnlyNewKeeps(body, el)) return false;
      return !!_ui399TitleOf(el);
    })
    .map(function (el) {
      return { card: el, id: String(el.id || ''),
        title: _ui399TitleOf(el) };
    });
}
function _ui399FirstShown() {
  var cards = _ui399ShownCards();
  return cards.length ? cards[0] : null;
}
function _ui399Short(title) {
  var t = String(title || '');
  return t.length > 18 ? t.slice(0, 18) + '…' : t;
}
/* 钮上的话写清第一张是哪张，长卡名截短、读屏听
 * 全名；一张都没摆着时直说。 */
function _ui399PaintBtn(btn) {
  if (!btn) return;
  var hit = _ui399FirstShown();
  btn.textContent = hit
    ? '跳到本摊第一张 · 《' + _ui399Short(hit.title) + '》'
    : '本摊眼下没摆着卡';
  if (btn.setAttribute) {
    btn.setAttribute('aria-disabled', hit ? 'false' : 'true');
    btn.setAttribute('aria-label', hit
      ? '跳到本摊第一张《' + hit.title +
        '》，眼下摆着的卡里排最前的那张'
      : '本摊眼下没摆着卡，先切到摆着卡的那一摊');
    btn.setAttribute('title', hit
      ? '直接滚到本摊第一张卡，不收不展、不换摆法'
      : '本摊眼下没摆着卡');
  }
}
/* 点一下这钮：滚到眼下摆着的第一张卡的题头处。
 * 只滚页——不展开全收的卡、不摆回被收走的卡、不碰
 * 回到刚才看的卡的金边与落点、不换空当与标记。弹
 * 层开着时不摆弄底下的页；一张都没摆着时不动。 */
function ui399GoFirst() {
  if (_ui399DialogOpen()) return false;
  var hit = _ui399FirstShown();
  var btn = _ui399ById('ui399FirstBtn');
  if (!hit) {
    if (btn) _ui399PaintBtn(btn);
    return false;
  }
  var done = false;
  try {
    var calm = false;
    try {
      calm = typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    if (hit.card.scrollIntoView) {
      try {
        hit.card.scrollIntoView({ block: 'start',
          behavior: calm ? 'auto' : 'smooth' });
      } catch (e) { hit.card.scrollIntoView(); }
      done = true;
    } else {
      var body = _ui399ById('sheetBody');
      if (body && typeof hit.card.offsetTop === 'number') {
        body.scrollTop = Math.max(0, hit.card.offsetTop);
        done = true;
      }
    }
  } catch (e) {}
  if (btn) _ui399PaintBtn(btn);
  return done;
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与全收、
 * 只看有事、回到刚才看的卡、紧凑宽松、标出新卡、
 * 只看本摊新卡那几枚钮点过后眼下摆着的卡可能变、
 * 那一行也可能重摆，顺手在分组条上留个信：谁点了
 * 都等一拍把这枚钮与第一张的话对齐（重摆也不会
 * 摆出第二份）。 */
function _ui399EnsureBtn() {
  try {
    var bar = _ui399ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui399Listen)) {
      if (bar.dataset) bar.dataset.ui399Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui399Sync(); }, 0);
        }
      });
    }
    var old = _ui399ById('ui399FirstBtn');
    if (old) { _ui399PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui399FirstBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui399GoFirst();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui399PaintBtn(btn);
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
function _ui399NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI399_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI399_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui399ById('sheetBody');
  var bar = _ui399ById('hqsplit370Bar');
  var anchor = bar;
  _ui399All('#sheetBody [id^="chain399"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset399"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui399Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui399Top) {
        if (card.style && card.style.order) {
          card.dataset.ui399Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui399Top = '1';
          if (card.style) card.style.order = '-30';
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
function _ui399Sync() {
  if (_ui399DialogOpen()) return 0;
  _ui399NewCards();
  _ui399EnsureBtn();
  var btn = _ui399ById('ui399FirstBtn');
  if (btn) _ui399PaintBtn(btn);
  return 1;
}
function ui399Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui399ById('ui399-style');
    var cssOk = el && el.textContent === UI399_CSS;
    _ui399Sync();
    if (cssOk) return false;
    return ui399Install();
  } catch (e) { return false; }
}
var _ui399Watching = false;
function ui399Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui399ById('ui399-style');
    if (old) { old.textContent = UI399_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui399-style';
      el.textContent = UI399_CSS;
      document.head.appendChild(el);
    }
    _ui399Sync();
    if (!_ui399Watching && typeof setInterval === 'function') {
      _ui399Watching = true;
      setInterval(ui399Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui399Mount() { return ui399Install(); }
function ui399Init() { return ui399Install(); }
ui399Install();
/* ================= 总部界面改进结束 v3.99 ================= */
