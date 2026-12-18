/* ================= 总部界面改进（sandbox/ui414.js）v4.14 =================
 * 集成说明（集成组）：拼版排在 ui412.js 之后（新块
 * start 标记即本文件首行，须同步把 ui412.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui414Install()），也
 * 可显式调 ui414Init() / ui414Mount()（同一入口），
 * 重复调不会摆出第二份。hq.js 无需改动：与
 * ui406–ui412 同样靠自执行挂载，hq.js 里没有这
 * 些文件的接线点。只动摆法与标签，不改一笔经营
 * 数值、不落存档键：
 * 一、本版可见改进：只看排上了的——接着 v4.06 有
 *     事名单、v4.07 只看没看过的、v4.08 清看过标
 *     记、v4.10 只看最急的五张、v4.11 按急事排一
 *     排、v4.12 只看还没排上的往下做。还没排上的
 *     挑出来催着排，排上了的也该能单独挑出来核对
 *     到底排了哪几张：名单头那一行再多一枚切换
 *     钮，点下去只摆卡面上说排上了的那几张——已
 *     排好、排上了、班表已排、已安排、排班已定这
 *     类话的，其余先收走（卡本身一张不动），钮面
 *     写清排上了的几张、全部共几张；再点一回全摆
 *     回来。与只看还没排上正好互补：还没排、未排
 *     班、待排期、排班未定的不算排上了，同一张卡
 *     不会两边都算；排队等位、不用排的、没提排没
 *     排的也不算。与只看没看过、只看最急五张、按
 *     急事排一排、只看还没排上叠着用不打架：那几
 *     档收走的照样收着、排好的先后照样排着，这边
 *     只再收走没排上的，眼前摆的就是几档交下来的
 *     那几张（与还没排上那档同开时交集为空，直说
 *     排上了的都收在别的档里了，不留空名单让人
 *     猜）；几边计数各说各的、都对得上眼前有事的
 *     张数。眼下没哪张说排上了、或有事的都排上了
 *     时，这枚钮按不动，钮面直说不用挑。挑没挑这
 *     一档只记在这一回里，不往存档里写、不碰卡本
 *     身一张：不碰徽标钮有事张数、不碰各档计数与
 *     收走哪几张、不碰按急事排的先后、不碰跳卡落
 *     点与金边。切到这一档时正落在要收走的卡名钮
 *     上的落点顺到还摆着的第一张，没有就落回这枚
 *     钮。名单没点开、或本摊没哪张有事时，这枚钮
 *     跟着名单头那一行一起收着。弹层开着时不添钮
 *     不切换，先让开。钮就地占名单头那一行、折行
 *     摆，不浮起来压邻卡，至少 44px 高；不算一张
 *     卡、分组张数不变。
 *     摆法上这枚钮添进 v4.07 名单头那一行里、排在
 *     切换钮、清标记钮、最急钮、按急事排钮、还没
 *     排上钮与「都看完了」那句后面，不改 ui407 /
 *     ui408 / ui410 / ui411 / ui412 那些共享文件：
 *     卡名钮认 v4.06 留下的记号，排没排上现读卡面
 *     上的话；收走哪几枚只给卡名钮添一层收着的摆
 *     法，不动它们原先的藏显与先后；名单头那一行
 *     还没摆好时下一拍再添。分组条重摆、名单头那
 *     一行换了新的，这枚钮跟着补上，只摆一份，挑
 *     没挑的档不丢；名单里换了新卡名钮，挑着的那
 *     档随即按新卡面重挑。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain414aBox / chain414bBox /
 *     asset414Box 三张登记归经营门店那摊（不改
 *     ui412 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui412 / ui411 / ui410 / ui408 / ui407 /
 *     ui406 / ui404 / ui403 / ui402 / ui401 /
 *     ui400 的旧登记；同口径加固并置顶，卡自己已
 *     经排了先后的不抢。若本版新卡实际编号不是这
 *     三张、或讲的不是经营门店那摊，集成组须在拼
 *     版前先把实际编号登记进分组那本册子定好归
 *     摊，并知会界面组同步改本文件的登记表与认卡
 *     的写法，否则加固与置顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI414_CARDS = {
  chain414abox: 'ops', chain414bbox: 'ops', asset414box: 'ops'
};
var UI414_CSS = [
  /* —— 一、名单头那一行里的排上了切换钮：跟着
   * v4.07 那行的钮一起折行摆，点线边认得出是挑排
   * 上了的，44px 高；没哪张排上了、或都排上了时
   * 淡一档、按不动 —— */
  '#ui407SeenRow button#ui414OnlyBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui414OnlyBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui414OnlyBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  /* —— 这边收走的卡名钮只添一层收着的摆法，不动它
   * 们原先的藏显：只看没看过、只看最急五张那几档
   * 重摆时也不会把这边收走的摆回来 —— */
  '#ui406BusyList button.ui414Hidden{display:none!important}',
  /* —— 几档叠得眼前一张不剩时那句话：占名单头那一
   * 行里自己的地方，折行摆，不压邻卡 —— */
  '#ui414Empty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui414Empty[hidden]{display:none!important}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 412Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain414"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset414"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui412 / ui411 / ui410 / ui408 / ui407
 * / ui406 / ui404 / ui403 / ui402 / ui401 / ui400 的旧
 * 登记。 */
function ui414Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI414_CARDS[nid]) return UI414_CARDS[nid];
  var olds = ['ui412Classify', 'ui411Classify', 'ui410Classify', 'ui408Classify',
    'ui407Classify', 'ui406Classify', 'ui404Classify',
    'ui403Classify', 'ui402Classify', 'ui401Classify',
    'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
      if (olds[i] === 'ui412Classify' &&
          typeof ui412Classify === 'function') fn = ui412Classify;
      if (olds[i] === 'ui411Classify' &&
          typeof ui411Classify === 'function') fn = ui411Classify;
      if (olds[i] === 'ui410Classify' &&
          typeof ui410Classify === 'function') fn = ui410Classify;
      if (olds[i] === 'ui408Classify' &&
          typeof ui408Classify === 'function') fn = ui408Classify;
      if (olds[i] === 'ui407Classify' &&
          typeof ui407Classify === 'function') fn = ui407Classify;
      if (olds[i] === 'ui406Classify' &&
          typeof ui406Classify === 'function') fn = ui406Classify;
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
function _ui414ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui414All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui414HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui414SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不切换，免得
 * 底下的页在弹层背后动来动去。空盒子、藏起来的、
 * 没占地方的都不算开着。 */
function _ui414DialogOpen() {
  var found = false;
  _ui414All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui414HasClass(el, 'hidden')) return;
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
/* 只看排上了的：挑没挑这一档只记在这一回里，不往
 * 存档里写。排没排上照卡面上写的话现认：已排好、
 * 排上了、班表已排、已安排、排班已定这类算排上了；
 * 还没排、未排班、待排期、排班未定不算（与只看还
 * 没排上那档正好互补，同一张卡不会两边都算），排
 * 队等位、不用排的、没提排没排的也不算排上了。 */
var _ui414Only = false;
function ui414Only() { return _ui414Only; }
function _ui414ScheduledText(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/[^，。；、\n]{0,10}?(为零|零(件|项|条|个|家|张|逾期|到期))/g, ''); /* v4.17为零不算 */
  /* 先抹掉还没排上那类话，免得「还没排上」里的排上、
   * 「排班未定」里的排班被误认成排上了 */
  t = t.replace(/(还没|尚未|没|未|待)(排|安排)[^，。；、\n]{0,4}/g, '');
  t = t.replace(/(排班|排期|班次|班表)(未定|还没定|待定)/g, '');
  t = t.replace(/(不用|无需|不必|不需要)(排|安排)/g, '');
  t = t.replace(/(暂无|没有|没发现|未见|不曾|无)[^，。；、\n]{0,6}?(已排|排上|已安排|安排好)/g, '');
  return /(已排|排好了|排上了|排定|班表已|排班已定|排期已定|班次已定|已定班|已安排|安排好了|安排上了|都排上|全排上)/.test(t);
}
function _ui414Chips() {
  var list = _ui414ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui414ChipScheduled(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui414ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui414ScheduledText(text);
}
function ui414ScheduledCount() {
  return _ui414Chips().filter(_ui414ChipScheduled).length;
}
/* 切换钮上的话写清排上了的几张、全部共几张；没
 * 哪张排上了、或都排上了时钮按不动、钮面直说不
 * 用挑。挑着那档就把没排上的卡名钮收走：只添
 * 一层收着的摆法，不动它们原先的藏显与先后，只看
 * 没看过、只看最急五张收走的不会被这边摆回来，按
 * 急事排好的先后也不动；切回来只清这边添的那层。
 * 几档叠得眼前一张不剩时直说排上了的都收在别的
 * 档里了。名单重摆出的新卡名钮也留个信：点直达、
 * 切档之后这边随即对齐重挑。 */
function _ui414Paint() {
  var list = _ui414ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui414Note)) {
        if (chip.dataset) chip.dataset.ui414Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui414Paint(); }, 0);
          } else _ui414Paint();
        });
      }
    });
  }
  var chips = _ui414Chips();
  var total = chips.length;
  var sched = chips.filter(_ui414ChipScheduled);
  var m = sched.length;
  if (_ui414Only && (m === 0 || m === total)) _ui414Only = false;
  chips.forEach(function (chip) {
    var hide = _ui414Only && sched.indexOf(chip) < 0;
    _ui414SetClass(chip, 'ui414Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui414-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui414-hidden');
    }
  });
  var empty = _ui414ById('ui414Empty');
  if (empty) {
    var showing = sched.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui414HasClass(chip, 'ui410Hidden') &&
        !_ui414HasClass(chip, 'ui412Hidden') &&
        !_ui414HasClass(chip, 'ui415Hidden') &&
        !_ui414HasClass(chip, 'ui416Hidden') &&
        !_ui414HasClass(chip, 'ui418Hidden') &&
        !_ui414HasClass(chip, 'ui419Hidden') &&
        !_ui414HasClass(chip, 'ui420Hidden') &&
        !_ui414HasClass(chip, 'ui422Hidden') &&
        !_ui414HasClass(chip, 'ui423Hidden') &&
        !_ui414HasClass(chip, 'ui424Hidden') && !_ui414HasClass(chip, 'ui426Hidden');
    }).length;
    var showEmpty = _ui414Only && m > 0 && showing === 0;
    /* 空态合并一句（v4.21 深查）：几档叠得一张不剩
     * 只由排最前那档说一句话，写明哪几档叠着、怎么
     * 摆回来，其余档的空态收起，不再同亮几句近义话
     * 把行撑高。亮起那一拍重写文案，读屏才播报。 */
    var _emptyOrder = [[412, '还没排上'], [414, '排上了'], [415, '已逾期'], [416, '本周到期'], [418, '本月到期'], [419, '下周到期'], [420, '下下周到期'], [422, '下月到期'], [423, '下季度到期'], [424, '明年到期'], [426, '后年到期']];
    var _activeNames = [], _firstActive = 0;
    _emptyOrder.forEach(function (pair) {
      var b = _ui414ById('ui' + pair[0] + 'OnlyBtn');
      var on = pair[0] === 414 ? _ui414Only
        : !!(b && b.getAttribute &&
          b.getAttribute('aria-pressed') === 'true');
      if (on) {
        _activeNames.push(pair[1]);
        if (!_firstActive) _firstActive = pair[0];
      }
    });
    var _mineEmpty = showEmpty && _firstActive === 414;
    var _wasHidden = empty.hidden;
    empty.hidden = !_mineEmpty;
    if (_mineEmpty) {
      var _emptyMsg = _activeNames.length > 1
        ? _activeNames.join('、') +
          '这几档叠着，眼前一张都没摆着；' +
          '再点一回挑着的钮就摆回来'
        : '排上了的这会儿都没摆在名单里；' +
          '再点一回挑着的钮就摆回来';
      if (_wasHidden || empty.textContent !== _emptyMsg) {
        empty.textContent = '';
        empty.textContent = _emptyMsg;
      }
    }
  }
  var btn = _ui414ById('ui414OnlyBtn');
  if (!btn) return;
  var visChips = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !_ui414HasClass(chip, 'ui410Hidden') &&
      !_ui414HasClass(chip, 'ui412Hidden') &&
      !_ui414HasClass(chip, 'ui415Hidden') &&
      !_ui414HasClass(chip, 'ui416Hidden') &&
        !_ui414HasClass(chip, 'ui418Hidden') &&
        !_ui414HasClass(chip, 'ui419Hidden') &&
        !_ui414HasClass(chip, 'ui420Hidden') &&
        !_ui414HasClass(chip, 'ui422Hidden') &&
        !_ui414HasClass(chip, 'ui423Hidden') &&
        !_ui414HasClass(chip, 'ui424Hidden') && !_ui414HasClass(chip, 'ui426Hidden');
  });
  var visSched = visChips.filter(_ui414ChipScheduled).length;
  var showingNow = visSched; /* 未挑也报交集眼前数，点下去对得上 */
  var few = !_ui414Only && (visChips.length === 0 ||
    visSched === 0 || visSched === visChips.length);
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用挑'
    : m === 0
      ? '没哪张说排上了 · 共 ' + total + ' 张'
      : m === total
        ? '有事的都排上了 · 共 ' + total + ' 张'
        : _ui414Only
          ? '排上了的 ' + showingNow + ' 张摆着 · 看全部 ' + total + ' 张'
          : '只看排上了的 ' + showingNow + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled，读屏读得到原因 */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui414Only ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用再挑排上了的'
      : m === 0
        ? '眼前有事的 ' + total + ' 张没哪张说排上了，不用再挑'
        : m === total
          ? '眼前有事的 ' + total + ' 张都排上了，都摆在名单里，不用再挑'
          : _ui414Only
            ? '名单里只摆排上了的 ' + showingNow +
              ' 张，点开把全部 ' + total + ' 张都摆回来'
            : '名单里只看排上了的 ' + showingNow +
              ' 张，没排上的先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要挑的'
      : _ui414Only
        ? '把全部有事的卡名都摆回来'
        : '先看排上了的，没排上的先收走');
  }
}
/* 切只看排上了那档：弹层开着时不切换；没哪张排
 * 上了、或都排上了时不切。切过去时正落在要收
 * 走的卡名钮上的落点顺到还摆着的第一张，没有就落
 * 回这枚钮，不丢落点、不把页再滚一截。 */
function ui414ToggleOnly() {
  if (_ui414DialogOpen()) return _ui414Only;
  var chips = _ui414Chips();
  var m = chips.filter(_ui414ChipScheduled).length;
  if (m === 0 || m === chips.length) {
    _ui414Only = false;
    _ui414Paint();
    return _ui414Only;
  }
  if (!_ui414Only) {
    /* 交集为空、或眼前摆着的都合这档时按不动（钮面
     * aria-disabled 可聚焦，点了不切，免得叠出空名单
     * 或白切一档） */
    var _visNow = chips.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui414HasClass(chip, 'ui410Hidden') &&
        !_ui414HasClass(chip, 'ui412Hidden') &&
        !_ui414HasClass(chip, 'ui415Hidden') &&
        !_ui414HasClass(chip, 'ui416Hidden') &&
        !_ui414HasClass(chip, 'ui418Hidden') &&
        !_ui414HasClass(chip, 'ui419Hidden') &&
        !_ui414HasClass(chip, 'ui420Hidden') &&
        !_ui414HasClass(chip, 'ui422Hidden') &&
        !_ui414HasClass(chip, 'ui423Hidden') &&
        !_ui414HasClass(chip, 'ui424Hidden') && !_ui414HasClass(chip, 'ui426Hidden');
    });
    var _visMine = _visNow.filter(_ui414ChipScheduled).length;
    if (_visNow.length === 0 || _visMine === 0 ||
        _visMine === _visNow.length) {
      _ui414Paint();
      return _ui414Only;
    }
  }
  _ui414Only = !_ui414Only;
  _ui414Paint();
  if (_ui414Only) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae && chips.indexOf(ae) >= 0 &&
        _ui414HasClass(ae, 'ui414Hidden')) {
      var target = null;
      chips.forEach(function (chip) {
        if (!target && !_ui414HasClass(chip, 'ui414Hidden') &&
            !_ui414HasClass(chip, 'ui412Hidden') &&
            !_ui414HasClass(chip, 'ui415Hidden') &&
            !_ui414HasClass(chip, 'ui416Hidden') &&
            !_ui414HasClass(chip, 'ui418Hidden') &&
            !_ui414HasClass(chip, 'ui419Hidden') &&
        !_ui414HasClass(chip, 'ui420Hidden') &&
        !_ui414HasClass(chip, 'ui422Hidden') &&
        !_ui414HasClass(chip, 'ui423Hidden') &&
        !_ui414HasClass(chip, 'ui424Hidden') && !_ui414HasClass(chip, 'ui426Hidden') &&
            !_ui414HasClass(chip, 'ui410Hidden') &&
            (!chip.style || chip.style.display !== 'none')) {
          target = chip;
        }
      });
      target = target || _ui414ById('ui414OnlyBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui414Only;
}
/* 只看排上了切换钮添进 v4.07 名单头那一行里、排
 * 在切换钮、清标记钮、最急钮、按急事排钮、还没排
 * 上钮与「都看完了」那句后面：只摆一份，不另算一张卡；那一行
 * 重摆时这枚钮仍排最后，不挤到别人前面。名单头那
 * 一行还没摆好时下一拍再添。徽标钮、名单、分组条
 * 与长页上谁点了都等一拍把这枚钮与名单对齐（名单
 * 开没开、有事张数变没变都跟得上，分组条重摆换了
 * 新的一行也补上）。 */
function _ui414EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui414ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui414Listen)) {
        if (el.dataset) el.dataset.ui414Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui414Sync(); }, 0);
          }
        });
      }
    });
    /* 名单头那一行里别的钮点了也等一拍对齐：只看没
     * 看过、最急五张、按急事排、还没排上那几档切了，这边计数
     * 与「都收在别的档里了」那句话随即跟上，不靠点
     * 击往上冒。 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui411SortBtn',
      'ui412OnlyBtn', 'ui415OnlyBtn', 'ui416OnlyBtn', 'ui418OnlyBtn', 'ui419OnlyBtn', 'ui420OnlyBtn', 'ui422OnlyBtn', 'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn'].forEach(function (id) {
      var el = _ui414ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui414Note)) {
        if (el.dataset) el.dataset.ui414Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui414Paint(); }, 0);
          } else _ui414Paint();
        });
      }
    });
    var row = _ui414ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui414ById('ui414OnlyBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui414OnlyBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui414ToggleOnly();
        });
      }
    }
    var empty = _ui414ById('ui414Empty');
    if (!empty && typeof document !== 'undefined' &&
        document.createElement) {
      empty = document.createElement('span');
      empty.id = 'ui414Empty';
      empty.setAttribute('role', 'status');
      empty.setAttribute('aria-live', 'polite');
      empty.setAttribute('aria-atomic', 'true');
      empty.hidden = true;
    }
    if (btn.parentNode !== row) {
      if (btn.parentNode && btn.parentNode.removeChild) {
        btn.parentNode.removeChild(btn);
      }
      row.appendChild(btn);
    } else if (row.children) {
      /* 名单头那一行重摆后清标记钮、最急钮、按急事
       * 排钮、还没排上钮可能排到这枚后面，顺手把这
       * 枚挪回最后。 */
      var kids = Array.prototype.slice.call(row.children);
      var mine = kids.indexOf(btn);
      var behind = ['ui408ClearBtn', 'ui410UrgentBtn',
        'ui411SortBtn', 'ui412OnlyBtn', 'ui412Empty'].some(function (id) {
          var other = _ui414ById(id);
          return other && other.parentNode === row &&
            kids.indexOf(other) > mine;
        });
      if (behind && row.removeChild) {
        row.removeChild(btn);
        row.appendChild(btn);
      }
    }
    if (empty) {
      var kids2 = row.children
        ? Array.prototype.slice.call(row.children) : [];
      if (empty.parentNode !== row ||
          kids2.indexOf(empty) < kids2.indexOf(btn)) {
        if (empty.parentNode && empty.parentNode.removeChild) {
          empty.parentNode.removeChild(empty);
        }
        row.appendChild(empty);
      }
    }
    _ui414Paint();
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
function _ui414NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI414_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI414_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui414ById('sheetBody');
  var bar = _ui414ById('hqsplit370Bar');
  var anchor = bar;
  _ui414All('#sheetBody [id^="chain414"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset414"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui414Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui414Top) {
        if (card.style && card.style.order) {
          card.dataset.ui414Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui414Top = '1';
          if (card.style) card.style.order = '-43';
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
function _ui414Sync() {
  if (_ui414DialogOpen()) return 0;
  _ui414NewCards();
  _ui414EnsureBtn();
  _ui414Paint();
  return 1;
}
function ui414Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui414ById('ui414-style');
    var cssOk = el && el.textContent === UI414_CSS;
    _ui414Sync();
    if (cssOk) return false;
    return ui414Install();
  } catch (e) { return false; }
}
var _ui414Watching = false;
function ui414Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui414ById('ui414-style');
    if (old) { old.textContent = UI414_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui414-style';
      el.textContent = UI414_CSS;
      document.head.appendChild(el);
    }
    _ui414Sync();
    if (!_ui414Watching && typeof setInterval === 'function') {
      _ui414Watching = true;
      setInterval(ui414Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui414Mount() { return ui414Install(); }
function ui414Init() { return ui414Install(); }
ui414Install();
/* ================= 总部界面改进结束 v4.14 ================= */
