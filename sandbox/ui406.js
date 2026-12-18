/* ================= 总部界面改进（sandbox/ui406.js）v4.06 =================
 * 集成说明（集成组）：拼版排在 ui404.js 之后（v4.05
 * 为深查版、无界面块；新块 start 标记即本文件首行，
 * 须同步把 ui404.js 块的 end 标记改成本行，再加本
 * 块、end 指向企业项目管理系统那行；若深查版另有界
 * 面块排在中间，改排在它之后、道理一样）；同步 twin
 * 仓库 sandbox/ 镜像再拼版。本文件自执行（文件末尾
 * ui406Install()），也可显式调 ui406Init() /
 * ui406Mount()（同一入口），重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：眼前有事几张一眼看清、点开看哪
 *     几张——分组条现成的那一行里、紧挨「跳到本摊有
 *     事的最后一张」那枚钮前面多一枚常摆着的徽标钮
 *     （不进「更多工具」折叠行，急事几张要一眼看得
 *     见），钮上写清眼下摆着的卡里几张带急事标记
 *     （逾期、待处理、投诉、故障、缺货这类话写在卡
 *     上，或卡里带提醒色标，与「只看有事的卡」同一
 *     把尺）。点一下，钮下面就地展开一行名单，哪几
 *     张有事逐张写清卡名，点哪张就滚到哪张题头处；
 *     再点徽标钮名单收回。已有「只看有事的卡」管把
 *     没事的收走、「跳到本摊有事的第一张 / 最后一
 *     张 / 下一张 / 上一张」管一张张往下往回办，本钮
 *     补的是先看清一共几张、都是哪几张，再挑着办，
 *     与它们不重复。名单就地展开占自己的行、卡名钮
 *     折行摆，不浮起来压邻卡、不遮卡里的字。当前卡
 *     是这一回点开、键盘落进或刚跳到的那张，与有事
 *     的第一张、本摊第一张、本摊最后一张、回到刚才
 *     看的卡、下一张、上一张、有事的最后一张那几枚
 *     钮共用同一张当前卡：那几枚钮跳到的这边跟着
 *     认，名单里正看着的那张标出来；从名单点过去的
 *     也同步回去，它们钮上的话随即跟着换，免得几枚
 *     钮各记各的、跳来跳去对不上；当前卡与名单开没
 *     开都只记在这一回里、不往存档里写。当前卡被换
 *     摊、收走或页重摆认不着时，名单里就不标哪张，
 *     张数照眼下摆着的卡现算。没分组条的页不摆这
 *     钮。弹层开着时不往页里添钮、不记当前卡、点了
 *     也不展开不滚页，先让开，关了再摆。只展开名单
 *     与滚页，不碰既有各样、各管各的：全收成题头的
 *     卡题头还摆着，带急事标记照样进名单、能跳到题
 *     头处，不替全收那钮展开；「只看有事的卡」、分
 *     组那一摊与「只看本摊新卡」收走的卡一律不进名
 *     单、不硬摆出来，徽标上的张数就是眼前真摆着的
 *     卡里有事的张数（只看本摊新卡时，本版新卡不在
 *     那份名单里，照旧收着、不进这份名单）；「跳到
 *     本摊第一张」「跳到本摊最后一张」「跳到本摊有
 *     事的第一张」「跳到本摊下一张有事的卡」「跳到
 *     本摊上一张有事的卡」「跳到本摊有事的最后一
 *     张」那几枚钮的话与落点不碰，只与它们共用当前
 *     卡；「回到刚才看的卡」的金边与记着的那张不
 *     碰，从名单跳过去落点留在名单那枚卡名钮上；紧
 *     凑宽松两档空当照旧；「标出本摊新卡」的题头一
 *     句与描金不碰。眼前没哪张有事时钮上直说、
 *     点了不展开。钮与名单里的卡名钮都不算一张卡、
 *     分组张数不变，钮至少 44px 高、长卡名截短、读
 *     屏听全名，长话折行不切半截；滚到时卡头让开粘
 *     性条，不压邻卡、不遮卡里的字。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain406aBox / chain406bBox /
 *     asset406Box 三张登记归经营门店那摊（不改
 *     ui404 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui404 / ui403 / ui402 / ui401 / ui400 的旧登
 *     记；同口径加固并置顶，卡自己已经排了先后的不
 *     抢。若本版新卡实际编号不是这三张、或讲的不是
 *     经营门店那摊，集成组须在拼版前先把实际编号登
 *     记进分组那本册子定好归摊，并知会界面组同步改
 *     本文件的登记表与认卡的写法，否则加固与置顶都
 *     认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI406_CARDS = {
  chain406abox: 'ops', chain406bbox: 'ops', asset406box: 'ops'
};
var UI406_CSS = [
  /* —— 一、眼前有事几张徽标钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui406BusyBadgeBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(245,200,107,.8);' +
    'background:rgba(74,52,32,.94);color:#F7E8C8}',
  '#ui406BusyBadgeBtn:hover{border-color:rgba(245,200,107,.98)}',
  '#ui406BusyBadgeBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui406BusyBadgeBtn[aria-expanded="true"]{' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  '#ui406BusyBadgeBtn[aria-disabled="true"]{opacity:.72;cursor:default}',
  /* —— 名单就地展开占自己的行，卡名钮折行摆，不浮
   * 起来压邻卡；收起时整行不占地方 —— */
  '#ui406BusyList{flex:1 1 100%;max-width:100%;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'gap:6px;padding:2px 0}',
  '#ui406BusyList[hidden]{display:none!important}',
  '#ui406BusyList button{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 12px;border-radius:999px;cursor:pointer;' +
    'font-weight:700;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.6);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui406BusyList button:hover{border-color:rgba(245,200,107,.95)}',
  '#ui406BusyList button:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui406BusyList button.ui406Here{' +
    'border-color:rgba(245,200,107,.98);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 406Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain406"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset406"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui406BusyBadgeBtn,#ui406BusyList button{' +
    'padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui404 / ui403 / ui402 / ui401 / ui400
 * 的旧登记。 */
function ui406Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI406_CARDS[nid]) return UI406_CARDS[nid];
  var olds = ['ui404Classify', 'ui403Classify', 'ui402Classify',
    'ui401Classify', 'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
      if (olds[i] === 'ui404Classify' &&
          typeof ui404Classify === 'function') fn = ui404Classify;
      if (olds[i] === 'ui403Classify' &&
          typeof ui403Classify === 'function') fn = ui403Classify;
      if (olds[i] === 'ui402Classify' &&
          typeof ui402Classify === 'function') fn = ui402Classify;
      if (olds[i] === 'ui401Classify' &&
          typeof ui401Classify === 'function') fn = ui401Classify;
      if (olds[i] === 'ui400Classify' &&
          typeof ui400Classify === 'function') fn = ui400Classify;
      if (fn) {
        var g = fn(id, title);
        if (g) return g;
      }
    } catch (e) {}
  }
  return '';
}
/* 当前卡是哪张、名单开没开，这一回记着，不往存档
 * 里写。点开、键盘落进或刚跳到的那张就是当前卡，
 * 与有事的最后一张、下一张、上一张那几枚钮共用同
 * 一张：它们跳到的也算当前卡，它们那边记的当前卡
 * 变了，这边就跟着认，并同步给其余几枚，免得几枚
 * 钮各记各的、跳来跳去对不上；这边从名单点过去的
 * 也同步回去，它们钮上的话随即跟着换。有事的第一
 * 张、本摊第一张、本摊最后一张与回到刚才看的卡那
 * 几枚钮自己不记共用的当前卡，它们被点时 ui404 那
 * 边已经把跳到的那张记成共用的当前卡，这边跟着认
 * 就够了。 */
var _ui406Current = null;
var _ui406Open = false;
var _ui406LastGo = null; /* 上一下从名单跳卡成没成，记看过那边照这个认 */
var _ui406Seen404 = null;
var _ui406Seen403 = null;
var _ui406Seen402 = null;
var _ui406ListSig = '';
function _ui406Sig(c) {
  return c ? String(c.id || '') + '|' +
    String(c.title || '') : '';
}
function _ui406AdoptShared() {
  var got = {};
  try {
    if (typeof ui404Current === 'function') got.c404 = ui404Current();
  } catch (e) {}
  try {
    if (typeof ui403Current === 'function') got.c403 = ui403Current();
  } catch (e) {}
  try {
    if (typeof ui402Current === 'function') got.c402 = ui402Current();
  } catch (e) {}
  var changed = null;
  [['c404', '_ui406Seen404'], ['c403', '_ui406Seen403'],
   ['c402', '_ui406Seen402']].forEach(function (pair) {
    var c = got[pair[0]] || null;
    var sig = _ui406Sig(c);
    var seen = pair[1] === '_ui406Seen404' ? _ui406Seen404
      : pair[1] === '_ui406Seen403' ? _ui406Seen403 : _ui406Seen402;
    if (pair[1] === '_ui406Seen404') _ui406Seen404 = sig;
    if (pair[1] === '_ui406Seen403') _ui406Seen403 = sig;
    if (pair[1] === '_ui406Seen402') _ui406Seen402 = sig;
    if (!changed && sig !== seen && c && (c.id || c.title)) {
      changed = c;
    }
  });
  if (!changed) return;
  _ui406Current = { id: String(changed.id || ''),
    title: String(changed.title || '') };
  _ui406SyncShared();
}
/* 把当前卡同步给有事的最后一张、上一张、下一张那
 * 几枚钮：它们记的当前卡换成这张，钮上的话跟着
 * 换。同步前先把各边的记号对齐，免得下一拍又把自
 * 己同步回去的当成新变化来回认。 */
function _ui406SyncShared() {
  if (!_ui406Current) return;
  var sig = _ui406Sig(_ui406Current);
  _ui406Seen404 = sig;
  _ui406Seen403 = sig;
  _ui406Seen402 = sig;
  try {
    if (typeof _ui404Current !== 'undefined') {
      _ui404Current = { id: _ui406Current.id,
        title: _ui406Current.title };
      if (typeof _ui404Seen403 !== 'undefined') {
        _ui404Seen403 = sig;
      }
      if (typeof _ui404Seen402 !== 'undefined') {
        _ui404Seen402 = sig;
      }
      var lastBtn = _ui406ById('ui404LastBusyBtn');
      if (lastBtn && typeof _ui404PaintBtn === 'function') {
        _ui404PaintBtn(lastBtn);
      }
    }
  } catch (e) {}
  try {
    if (typeof _ui403Current !== 'undefined') {
      _ui403Current = { id: _ui406Current.id,
        title: _ui406Current.title };
      var prevBtn = _ui406ById('ui403PrevBusyBtn');
      if (prevBtn && typeof _ui403PaintBtn === 'function') {
        _ui403PaintBtn(prevBtn);
      }
    }
  } catch (e) {}
  try {
    if (typeof _ui402Current !== 'undefined') {
      _ui402Current = { id: _ui406Current.id,
        title: _ui406Current.title };
      var nextBtn = _ui406ById('ui402NextBusyBtn');
      if (nextBtn && typeof _ui402PaintBtn === 'function') {
        _ui402PaintBtn(nextBtn);
      }
    }
  } catch (e) {}
}
function ui406Current() {
  _ui406AdoptShared();
  return _ui406Current
    ? { id: _ui406Current.id, title: _ui406Current.title } : null;
}
function _ui406All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui406ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui406HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui406SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不记卡不展开不
 * 滚页，免得底下的页在弹层背后动来动去。空盒子、
 * 藏起来的、没占地方的都不算开着。 */
function _ui406DialogOpen() {
  var found = false;
  _ui406All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui406HasClass(el, 'hidden')) return;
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
function _ui406TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 这一层摆没摆在眼前：藏起来的、只看有事收走的都
 * 不算（全收成题头的题头还摆着，算摆在眼前）。 */
function _ui406NodeHidden(node) {
  var st = node.style || {};
  return !!(node.hidden || st.display === 'none' ||
    st.visibility === 'hidden' ||
    _ui406HasClass(node, 'hidden') ||
    _ui406HasClass(node, 'v390Quiet') ||
    (node.getAttribute &&
      node.getAttribute('aria-hidden') === 'true'));
}
/* 「只看本摊新卡」开着时眼前只剩它名单里的卡，其余
 * 整张收走：那份名单照 ui396 的摆法认，本版新卡不
 * 在名单里，照旧收着，不进这份名单。 */
function _ui406OnlyNewKeeps(body, el) {
  if (!_ui406HasClass(body, 'ui396OnlyNew')) return true;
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
function _ui406ShownCards() {
  var body = _ui406ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' ||
          el.id === 'v365Dir' || el.id === 'v383RowHint') {
        return false;
      }
      if (_ui406NodeHidden(el)) return false;
      if (!_ui406OnlyNewKeeps(body, el)) return false;
      return !!_ui406TitleOf(el);
    })
    .map(function (el) {
      return { card: el, id: String(el.id || ''),
        title: _ui406TitleOf(el) };
    });
}
/* 这张卡带没带急事标记：与「只看有事的卡」同一把
 * 尺——那把尺在场就借它认，免得几枚钮说的有事不是
 * 一回事；不在场时照同一口径自己认：卡面上写着逾
 * 期、待处理、投诉、故障、缺货这类要人去办去看的
 * 话，或卡里带提醒色标。「暂无逾期」「没有投诉」
 * 「待办 0 件」这类话是没事，先摘掉再认，免得把安
 * 稳的卡算进有事张数；品牌名里的「无」不算否定，
 * 先护住。只认不改，卡面一个字不动。 */
var _ui406BusyWords = ['逾期', '已到期', '将到期', '临近到期',
  '快到期', '即将到期', '要到期', '临期', '到期未', '欠费', '欠款', '未缴', '未申报',
  '待申报', '待处理', '待办', '待审批', '待确认', '待整改',
  '整改', '投诉', '异常', '故障', '停业', '处罚', '罚款',
  '预警', '缺货', '断供', '库存不足', '人手不足', '资金不足',
  '积压', '急需', '马上办', '去处理', '马上处理', '立即处理',
  '赶紧', '⚠', '❗', '🔴'];
function _ui406BusyText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家)?\s*(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)/g, '');
  t = t.replace(/(尚未|未)(逾期|到期|投诉|异常|故障|欠费|积压|缺货|断供|停业)/g, '');
  t = t.replace(/已(整改|处理|办结|缴清|申报|补齐|清零|解决)/g, '');
  t = t.replace(/(整改|投诉|故障|异常|逾期|欠费|积压|缺货|待办|待处理)(已)?(完成|办结|处理完|解决|清零|消除|归零)/g, '');
  t = t.replace(/风险(低|不高|可控)/g, '');
  for (var i =  0; i < _ui406BusyWords.length; i++) {
    if (t.indexOf(_ui406BusyWords[i]) >= 0) return true;
  }
  return false;
}
function _ui406BusyMark(el) {
  if (!el) return false;
  var cls = String(el.className || '');
  if (/(^|\s)[\w-]*(warn|danger|alert|urgent|overdue|todo)[\w-]*(\s|$)/i
      .test(cls)) return true;
  var kids = el.children || [];
  for (var i = 0; i < kids.length; i++) {
    if (_ui406BusyMark(kids[i])) return true;
  }
  return false;
}
function _ui406CardBusy(card) {
  if (!card) return false;
  try {
    if (typeof v390CardBusy === 'function') {
      return !!v390CardBusy(card);
    }
  } catch (e) {}
  try {
    return _ui406BusyText(card.textContent) ||
      _ui406BusyMark(card);
  } catch (e) { return false; }
}
/* 眼下摆着的卡里哪几张有事，照摆着的先后逐张列，
 * 与当前卡在哪张无关；被收走的卡在 _ui406ShownCards
 * 那一步已经跳过，不进名单。顺带认一下当前卡是名
 * 单里第几张，名单里好标出正看着的那张。 */
function _ui406BusyCards() {
  _ui406AdoptShared();
  var out = [];
  _ui406ShownCards().forEach(function (it) {
    if (_ui406CardBusy(it.card)) {
      out.push({ card: it.card, id: it.id, title: it.title,
        isCurrent: !!_ui406Current &&
          ((_ui406Current.id && it.id === _ui406Current.id) ||
           (!_ui406Current.id &&
             it.title === _ui406Current.title)) });
    }
  });
  return out;
}
function _ui406Short(title) {
  var t = String(title || '');
  return t.length > 18 ? t.slice(0, 18) + '…' : t;
}
/* 记下当前卡：只记卡名与记号，不动卡里的账；有事
 * 的最后一张、上一张、下一张那几枚钮那边记的当前
 * 卡也同步成这张，它们钮上的话跟着换，几枚钮认同
 * 一张当前卡；名单里正看着的那张随即换标。 */
function _ui406Remember(card) {
  if (!card) return false;
  var title = _ui406TitleOf(card);
  if (!title) return false;
  _ui406Current = { id: String(card.id || ''), title: title };
  _ui406SyncShared();
  _ui406Paint();
  return true;
}
/* 点了、键盘落进了哪张卡：顺着落点往上认到总部长
 * 页直属的那张，那就是当前卡。分组条与去处条上的
 * 点不算看卡（点徽标钮与名单里的卡名钮都不直接改
 * 当前卡，跳到了才改），弹层开着时不记。 */
function _ui406NoteEvent(ev) {
  try {
    if (_ui406DialogOpen()) return;
    var body = _ui406ById('sheetBody');
    var node = ev && ev.target;
    if (!body || !node) return;
    while (node && node.parentNode !== body) node = node.parentNode;
    if (!node || node.id === 'hqsplit370Bar' ||
        node.id === 'v365Dir' || node.id === 'v383RowHint') return;
    _ui406Remember(node);
  } catch (e) {}
}
/* 从名单点一张：滚到它题头处，到了它就成当前卡，
 * 名单还展开着、落点留在那枚卡名钮上，接着挑下一
 * 张办。只滚页——不展开全收的卡、不摆回被收走的
 * 卡、不碰跳首尾跳有事第一张跳下一张跳上一张跳有
 * 事最后一张与回到刚才看的卡的金边与落点（只与它
 * 们共用当前卡）、不换空当与标记。弹层开着时不摆
 * 弄底下的页；名单里认不着这张时不动。 */
function ui406GoBusy(id, title) {
  if (_ui406DialogOpen()) {
    _ui406LastGo = { id: String(id || ''), title: String(title || ''),
      ok: false };
    return false;
  }
  var hit = null;
  _ui406BusyCards().forEach(function (it) {
    if (hit) return;
    if (id && it.id === String(id)) hit = it;
    else if (!id && title && it.title === String(title)) hit = it;
  });
  if (!hit) {
    _ui406LastGo = { id: String(id || ''), title: String(title || ''),
      ok: false };
    _ui406Paint();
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
      var body = _ui406ById('sheetBody');
      if (body && typeof hit.card.offsetTop === 'number') {
        body.scrollTop = Math.max(0, hit.card.offsetTop);
        done = true;
      }
    }
  } catch (e) {}
  _ui406LastGo = { id: hit.id, title: hit.title, ok: !!done };
  if (done) _ui406Remember(hit.card);
  return done;
}
/* 点徽标钮：名单展开或收回。没哪张有事时不展开；
 * 弹层开着时不摆弄底下的页。刚展开时把分组条里
 * 名单头那一行（切换行摆出来了就它、还没摆出来就
 * 名单本身）滚到眼前，免得名单展开在看不见的地方。 */
function ui406ToggleList(force) {
  if (_ui406DialogOpen()) return _ui406Open;
  var wasOpen = _ui406Open;
  var busy = _ui406BusyCards();
  _ui406Open = (typeof force === 'boolean')
    ? force : !_ui406Open;
  if (!busy.length) _ui406Open = false;
  _ui406Paint();
  if (_ui406Open && !wasOpen) {
    var target = _ui406ById('ui407SeenRow');
    if (!target || target.hidden) target = _ui406ById('ui406BusyList');
    if (target && target.scrollIntoView) {
      var calm = false;
      try {
        calm = typeof matchMedia === 'function' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (e) {}
      try {
        target.scrollIntoView({ block: 'nearest',
          behavior: calm ? 'auto' : 'smooth' });
      } catch (e) {
        try { target.scrollIntoView(); } catch (e2) {}
      }
    }
  }
  return _ui406Open;
}
function ui406ListOpen() { return _ui406Open; }
/* 徽标钮上的话写清眼前有事几张、点开看哪几张（数
 * 的是眼前摆着的卡，被分组收走的不在这个数里）；名
 * 单展开时逐张摆卡名钮，长卡名截短、读屏听全名、
 * 停上去也看全名，看过的读屏名里写明已看过，正看
 * 着的那张标出来。名单没变时不重摆卡名钮，免得正
 * 落在卡名钮上的键盘落点被冲掉；只把正看着的标原
 * 地换过去。眼前没哪张有事时直说、名单收回。 */
function _ui406Paint() {
  var btn = _ui406ById('ui406BusyBadgeBtn');
  var list = _ui406ById('ui406BusyList');
  if (!btn && !list) return;
  var busy = _ui406BusyCards();
  if (!busy.length) _ui406Open = false;
  if (btn) {
    btn.textContent = busy.length
      ? '眼前有事 ' + busy.length + ' 张 · ' +
        (_ui406Open ? '收起名单' : '点开看哪几张')
      : '眼前没哪张有事';
    if (btn.setAttribute) {
      btn.setAttribute('aria-disabled',
        busy.length ? 'false' : 'true');
      btn.disabled = !busy.length;
      if (busy.length) {
        if (btn.removeAttribute) btn.removeAttribute('disabled');
      } else {
        btn.setAttribute('disabled', '');
      }
      btn.setAttribute('aria-expanded',
        _ui406Open ? 'true' : 'false');
      btn.setAttribute('aria-controls', 'ui406BusyList');
      btn.setAttribute('aria-label', busy.length
        ? '眼前有事 ' + busy.length + ' 张，' +
          (_ui406Open
            ? '名单正展开着，点这里收回'
            : '点开看哪几张有事')
        : '眼前没哪张有事');
      btn.setAttribute('title', busy.length
        ? '眼前摆着的卡里先看清哪几张有事，再挑着办'
        : '眼前没哪张有事');
    }
  }
  if (!list) return;
  list.hidden = !_ui406Open;
  if (list.setAttribute) {
    list.setAttribute('aria-hidden',
      _ui406Open ? 'false' : 'true');
  }
  var sig = busy.map(function (it) {
    return it.id + '|' + it.title;
  }).join(';;');
  if (sig !== _ui406ListSig ||
      (list.children || []).length !== busy.length) {
    _ui406ListSig = sig;
    while (list.children && list.children.length) {
      var old = list.children[0];
      if (list.removeChild) list.removeChild(old);
      else list.children.splice(0, 1);
    }
    if (typeof document !== 'undefined' && document.createElement) {
      busy.forEach(function (it, idx) {
        var chip = document.createElement('button');
        chip.type = 'button';
        if (chip.dataset) {
          chip.dataset.ui406CardId = it.id;
          chip.dataset.ui406CardTitle = it.title;
        }
        if (chip.addEventListener) {
          chip.addEventListener('click', function () {
            ui406GoBusy(it.id, it.title);
          });
        }
        chip._ui406Idx = idx;
        list.appendChild(chip);
      });
    }
  }
  Array.prototype.slice.call(list.children || [])
    .forEach(function (chip, idx) {
      var it = busy[idx];
      if (!it) return;
      chip.textContent = '《' + _ui406Short(it.title) + '》' +
        (it.isCurrent ? ' · 正看着' : '');
      _ui406SetClass(chip, 'ui406Here', it.isCurrent);
      var seen406 = false;
      try {
        if (typeof _ui407Seen !== 'undefined' && _ui407Seen) {
          seen406 = !!_ui407Seen[it.id ? 'id:' + it.id
            : 'title:' + it.title];
        }
      } catch (e) {}
      if (chip.setAttribute) {
        chip.setAttribute('title', it.title);
        chip.setAttribute('aria-label',
          '去看有事的卡《' + it.title + '》，眼前有事的第 ' +
          (idx + 1) + ' 张，共 ' + busy.length + ' 张' +
          (seen406 ? '，已看过' : '') +
          (it.isCurrent ? '，你正看的就是这张' : ''));
        if (it.isCurrent) {
          chip.setAttribute('aria-current', 'true');
        } else if (chip.removeAttribute) {
          chip.removeAttribute('aria-current');
        }
      }
    });
}
/* 这钮与名单摆进分组条现成的那一行常摆着：只摆一
 * 份，不另占一行、不算一张卡，排在「有事的最后一
 * 张」那枚钮前面（没有它时排在「上一张有事的卡」
 * 前面，再没有排在「下一张有事的卡」前面，再没有
 * 排在「更多工具」前面），名单紧跟徽标钮后面就地
 * 展开，折叠行展开收起都不挪它们的位。没分组条的
 * 页不摆。记当前卡的信留在总部长页上，页换了新的
 * 一张就重新留；分组钮与全收、只看有事、只看本摊
 * 新卡、跳第一张、跳最后一张、跳有事第一张、跳下
 * 一张、跳上一张、跳有事最后一张、回到刚才看的
 * 卡、紧凑宽松、标出新卡那几枚钮点过后眼下摆着的
 * 卡可能变、那一行也可能重摆，顺手在分组条上留个
 * 信：谁点了都等一拍把徽标张数与名单对齐（那几枚
 * 钮跳到的卡也在这时跟着认，重摆也不会摆出第二
 * 份）。 */
function _ui406EnsureBtn() {
  try {
    var body = _ui406ById('sheetBody');
    if (body && body.addEventListener &&
        !(body.dataset && body.dataset.ui406Note)) {
      if (body.dataset) body.dataset.ui406Note = '1';
      body.addEventListener('click', _ui406NoteEvent);
      body.addEventListener('focusin', _ui406NoteEvent);
    }
    var bar = _ui406ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui406Listen)) {
      if (bar.dataset) bar.dataset.ui406Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui406Sync(); }, 0);
        }
      });
    }
    var old = _ui406ById('ui406BusyBadgeBtn');
    var oldList = _ui406ById('ui406BusyList');
    if (old && oldList) { _ui406Paint(); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = old || document.createElement('button');
    if (!old) {
      btn.type = 'button';
      btn.id = 'ui406BusyBadgeBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui406ToggleList();
        });
      }
    }
    var list = oldList || document.createElement('div');
    if (!oldList) {
      list.id = 'ui406BusyList';
      list.hidden = true;
      _ui406ListSig = '';
    }
    var anchor = _ui406ById('ui404LastBusyBtn') ||
      _ui406ById('ui403PrevBusyBtn') ||
      _ui406ById('ui402NextBusyBtn') ||
      _ui406ById('ui401ToolsBtn') ||
      _ui406ById('ui401ToolRow');
    if (!old) {
      if (anchor && anchor.parentNode === inner &&
          inner.insertBefore) {
        inner.insertBefore(btn, anchor);
      } else if (inner.appendChild) {
        inner.appendChild(btn);
      } else {
        return false;
      }
    }
    if (!oldList) {
      /* 名单紧跟徽标钮后面：徽标钮的下一位就是它，
       * 展开时占自己的行，不压后面的钮 */
      var ref = btn.nextSibling || null;
      if (inner.insertBefore) inner.insertBefore(list, ref);
      else if (inner.appendChild) inner.appendChild(list);
      else return false;
    }
    _ui406Paint();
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
function _ui406NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI406_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI406_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui406ById('sheetBody');
  var bar = _ui406ById('hqsplit370Bar');
  var anchor = bar;
  _ui406All('#sheetBody [id^="chain406"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset406"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui406Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui406Top) {
        if (card.style && card.style.order) {
          card.dataset.ui406Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui406Top = '1';
          if (card.style) card.style.order = '-36';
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
function _ui406Sync() {
  if (_ui406DialogOpen()) return 0;
  _ui406NewCards();
  _ui406EnsureBtn();
  _ui406Paint();
  return 1;
}
function ui406Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui406ById('ui406-style');
    var cssOk = el && el.textContent === UI406_CSS;
    _ui406Sync();
    if (cssOk) return false;
    return ui406Install();
  } catch (e) { return false; }
}
var _ui406Watching = false;
function ui406Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui406ById('ui406-style');
    if (old) { old.textContent = UI406_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui406-style';
      el.textContent = UI406_CSS;
      document.head.appendChild(el);
    }
    _ui406Sync();
    if (!_ui406Watching && typeof setInterval === 'function') {
      _ui406Watching = true;
      setInterval(ui406Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui406Mount() { return ui406Install(); }
function ui406Init() { return ui406Install(); }
ui406Install();
/* ================= 总部界面改进结束 v4.06 ================= */
