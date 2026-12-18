/* ================= 总部界面改进（sandbox/ui422.js）v4.22 =================
 * 集成说明（集成组）：拼版排在 ui420.js 之后（新块
 * start 标记即本文件首行，须同步把 ui420.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui422Install()），也
 * 可显式调 ui422Init() / ui422Mount()（同一入口），
 * 重复调不会摆出第二份。hq.js 无需改动。只动摆法
 * 与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：只看下月到期的——接着 v4.06
 *     有事名单、v4.07 只看没看过的、v4.10 只看最
 *     急的五张、v4.11 按急事排一排、v4.12 只看还
 *     没排上的、v4.14 只看排上了的、v4.15 只看已
 *     逾期的、v4.16 只看本周到期的、v4.18 只看本
 *     月到期的、v4.19 只看下周到期的、v4.20 只看
 *     下下周到期的。本月那档只挑三十天内的，下个
 *     月才到期的还混在名单里：名单头再多一枚切换
 *     钮，点下去只摆卡面上明说下月到期的——下个
 *     月/下月到期、一个月后到期、还有三十一到六
 *     十天到期这类话的，其余先收走（卡本身一张不
 *     动），钮面写清下月到期的几张、全部共几张；
 *     再点一回全摆回来。本月/本周/下周/下下周到
 *     期、三十天内、六十一天后、下下个月到期、临
 *     近到期没说清几天的、已逾期的、下月无到期、
 *     下月到期为零的都不算。与没看过、最急五张、
 *     按急事排、还没排上、排上了、已逾期、本周到
 *     期、本月到期、下周到期、下下周到期叠着用不
 *     打架：那几档收走的照样收着、排好的先后照样
 *     排着，这边只再收走不是下月到期的，眼前摆的
 *     就是几档交下来的那几张，这边计数照交集对得
 *     上眼前摆着的张数（ui410 / ui411 / ui412 /
 *     ui414 / ui415 / ui416 / ui418 / ui419 /
 *     ui420 已各加一处认这档收走的记号，那几边计
 *     数同步）；叠得一张不剩直说下月到期的都收在
 *     别的档里了。眼下没哪张下月到期、或有事的都
 *     下月到期时，这枚钮按不动，钮面直说不用挑。
 *     挑没挑只记在这一回里，不往存档里写、不碰卡
 *     本身。切档时落点顺到还摆着的第一张，没有就
 *     落回这枚钮。名单没点开时这枚钮跟着名单头一
 *     起收着。弹层开着时不添钮不切换。钮占名单头
 *     那一行、折行摆，不浮起来压邻卡，至少 44px
 *     高；不算一张卡、分组张数不变。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain422aBox / chain422bBox /
 *     asset422Box 三张登记归经营门店那摊：先认集成
 *     组已经登记好的那一摊，没登记的按经营门店那
 *     摊摆，再往下认 ui420 / ui419 / ui418 /
 *     ui416 / ui415 / ui414 / ui412 / ui411 /
 *     ui410 / ui408 / ui407 / ui406 / ui404 /
 *     ui403 / ui402 / ui401 / ui400 的旧登记；同
 *     口径加固并置顶，卡自己已经排了先后的不抢。
 *     若本版新卡实际编号不是这三张、或讲的不是经
 *     营门店那摊，集成组须在拼版前先把实际编号登
 *     记进分组那本册子定好归摊，并知会界面组同步
 *     改本文件的登记表与认卡的写法。
 * 界面话只说游戏世界的事。 */
var UI422_CARDS = {
  chain422abox: 'ops', chain422bbox: 'ops', asset422box: 'ops'
};
var UI422_CSS = [
  /* —— 一、名单头那一行里的下月到期切换钮：跟着
   * v4.07 那行的钮一起折行摆，点线边认得出是挑下月
   * 到期的，44px 高；没哪张下月到期、或都下月到期时
   * 淡一档、按不动 —— */
  '#ui407SeenRow button#ui422OnlyBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui422OnlyBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui422OnlyBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  /* —— 这边收走的卡名钮只添一层收着的摆法，不动它
   * 们原先的藏显：只看没看过、只看最急五张那几档
   * 重摆时也不会把这边收走的摆回来 —— */
  '#ui406BusyList button.ui422Hidden{display:none!important}',
  /* —— 几档叠得眼前一张不剩时那句话：占名单头那一
   * 行里自己的地方，折行摆，不压邻卡 —— */
  '#ui422Empty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui422Empty[hidden]{display:none!important}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 412Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain422"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset422"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui420 / ui419 / ui418 / ui416 / ui415 / ui414 / ui412 / ui411 / ui410 / ui408 / ui407
 * / ui406 / ui404 / ui403 / ui402 / ui401 / ui400 的旧
 * 登记。 */
function ui422Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI422_CARDS[nid]) return UI422_CARDS[nid];
  var olds = ['ui420Classify', 'ui419Classify', 'ui418Classify', 'ui416Classify', 'ui415Classify', 'ui414Classify', 'ui412Classify', 'ui411Classify', 'ui410Classify', 'ui408Classify',
    'ui407Classify', 'ui406Classify', 'ui404Classify',
    'ui403Classify', 'ui402Classify', 'ui401Classify',
    'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
      if (olds[i] === 'ui420Classify' &&
          typeof ui420Classify === 'function') fn = ui420Classify;
      if (olds[i] === 'ui419Classify' &&
          typeof ui419Classify === 'function') fn = ui419Classify;
      if (olds[i] === 'ui418Classify' &&
          typeof ui418Classify === 'function') fn = ui418Classify;
      if (olds[i] === 'ui416Classify' &&
          typeof ui416Classify === 'function') fn = ui416Classify;
      if (olds[i] === 'ui415Classify' &&
          typeof ui415Classify === 'function') fn = ui415Classify;
      if (olds[i] === 'ui414Classify' &&
          typeof ui414Classify === 'function') fn = ui414Classify;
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
function _ui422ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui422All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui422HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui422SetClass(el, name, on) {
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
function _ui422DialogOpen() {
  var found = false;
  _ui422All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui422HasClass(el, 'hidden')) return;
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
/* 只看下月到期的：挑没挑这一档只记在这一回里，
 * 不往存档里写。下月到期照卡面上写的话现认：明说
 * 下个月/下月到期、一个月后到期、还有/还剩三十
 * 一到六十天到期（数字与中文数都认）的算；本月/
 * 本周/下周/下下周到期、三十天内、六十一天后、
 * 下下个月到期、临近到期没说清几天的、已逾期到
 * 期未缴的、下月无到期、下月到期为零的都不算。 */
var _ui422Only = false;
function ui422Only() { return _ui422Only; }
var _UI422_CN_DIGIT = { '一': 1, '二': 2, '两': 2, '三': 3,
  '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
function _ui422CnNum(str) {
  var t = String(str || '');
  if (_UI422_CN_DIGIT[t]) return _UI422_CN_DIGIT[t];
  var m = t.match(/^([一二两三四五六七八九])?十([一二两三四五六七八九])?$/);
  if (!m) return null;
  return (m[1] ? _UI422_CN_DIGIT[m[1]] : 1) * 10 +
    (m[2] ? _UI422_CN_DIGIT[m[2]] : 0);
}
function _ui422NextMonthText(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/[^，。；、\n]{0,10}?(为零|零(件|项|条|个|家|张|逾期|到期))/g, ''); /* 为零不算 */
  /* 先抹掉不算的那类话：下下个月里带着下个月三字，
   * 不抹会误认；「下月无到期」「下个月到期 0 件」
   * 里的到期也不能算 */
  t = t.replace(/下下个?月[^，。；、\n]{0,6}?到期/g, '');
  t = t.replace(/(已逾期|逾期未|到期未)[^，。；、\n]{0,8}/g, ''); /* 已逾期不算下月 */
  t = t.replace(/(暂无|没有|没发现|未见|无)[^，。；、\n]{0,8}?到期/g, '');
  t = t.replace(/下个?月到期\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家|张)?\s*(下个?月)?到期/g, '');
  t = t.replace(/到期(已)?(处理完|办结|解决|续上|续期)/g, '');
  if (/(下个?月(内)?到期|一个月后到期)/.test(t)) return true;
  /* 几天内/几天后/还有几天到期：数字与中文数都认，
   * 三十一到六十天才算下月，三十天内是本月那档、
   * 六十一天后这类不算 */
  var m, re = /(\d+|[一二两三四五六七八九十]+)\s*(?:天|日)(内|后)?\s*(就)?到期/g;
  while ((m = re.exec(t)) !== null) {
    var n = /^\d+$/.test(m[1]) ? +m[1] : _ui422CnNum(m[1]);
    if (n != null && n >= 31 && n <= 60) return true;
  }
  return false;
}
function _ui422Chips() {
  var list = _ui422ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui422ChipNextMonth(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui422ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui422NextMonthText(text);
}
function ui422NextMonthCount() {
  return _ui422Chips().filter(_ui422ChipNextMonth).length;
}
/* 切换钮上的话写清下月到期的几张、全部共几张；
 * 没哪张下月到期、或都下月到期时钮按不动、钮面
 * 直说不用挑。挑着那档就把不是下月到期的收走：只添
 * 一层收着的摆法，不动它们原先的藏显与先后，只看
 * 没看过、只看最急五张收走的不会被这边摆回来，按
 * 急事排好的先后也不动；切回来只清这边添的那层。
 * 几档叠得眼前一张不剩时直说下月到期的都收在别的
 * 档里了。名单重摆出的新卡名钮也留个信：点直达、
 * 切档之后这边随即对齐重挑。 */
function _ui422Paint() {
  var list = _ui422ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui422Note)) {
        if (chip.dataset) chip.dataset.ui422Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui422Paint(); }, 0);
          } else _ui422Paint();
        });
      }
    });
  }
  var chips = _ui422Chips();
  var total = chips.length;
  var over = chips.filter(_ui422ChipNextMonth);
  var m = over.length;
  if (_ui422Only && (m === 0 || m === total)) _ui422Only = false;
  chips.forEach(function (chip) {
    var hide = _ui422Only && over.indexOf(chip) < 0;
    _ui422SetClass(chip, 'ui422Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui422-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui422-hidden');
    }
  });
  var empty = _ui422ById('ui422Empty');
  if (empty) {
    var showing = over.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui422HasClass(chip, 'ui410Hidden') &&
        !_ui422HasClass(chip, 'ui412Hidden') &&
        !_ui422HasClass(chip, 'ui414Hidden') &&
        !_ui422HasClass(chip, 'ui415Hidden') &&
        !_ui422HasClass(chip, 'ui416Hidden') &&
        !_ui422HasClass(chip, 'ui418Hidden') &&
        !_ui422HasClass(chip, 'ui419Hidden') &&
        !_ui422HasClass(chip, 'ui420Hidden') &&
        !_ui422HasClass(chip, 'ui423Hidden') &&
        !_ui422HasClass(chip, 'ui424Hidden') && !_ui422HasClass(chip, 'ui426Hidden');
    }).length;
    var showEmpty = _ui422Only && m > 0 && showing === 0;
    /* 空态合并一句（v4.21 深查）：几档叠得一张不剩
     * 只由排最前那档说一句话，写明哪几档叠着、怎么
     * 摆回来，其余档的空态收起，不再同亮几句近义话
     * 把行撑高。亮起那一拍重写文案，读屏才播报。 */
    var _emptyOrder = [[412, '还没排上'], [414, '排上了'], [415, '已逾期'], [416, '本周到期'], [418, '本月到期'], [419, '下周到期'], [420, '下月到期'], [422, '下月到期'], [423, '下季度到期'], [424, '明年到期'], [426, '后年到期']];
    var _activeNames = [], _firstActive = 0;
    _emptyOrder.forEach(function (pair) {
      var b = _ui422ById('ui' + pair[0] + 'OnlyBtn');
      var on = pair[0] === 422 ? _ui422Only
        : !!(b && b.getAttribute &&
          b.getAttribute('aria-pressed') === 'true');
      if (on) {
        _activeNames.push(pair[1]);
        if (!_firstActive) _firstActive = pair[0];
      }
    });
    var _mineEmpty = showEmpty && _firstActive === 422;
    var _wasHidden = empty.hidden;
    empty.hidden = !_mineEmpty;
    if (_mineEmpty) {
      var _emptyMsg = _activeNames.length > 1
        ? _activeNames.join('、') +
          '这几档叠着，眼前一张都没摆着；' +
          '再点一回挑着的钮就摆回来'
        : '下月到期的这会儿都没摆在名单里；' +
          '再点一回挑着的钮就摆回来';
      if (_wasHidden || empty.textContent !== _emptyMsg) {
        empty.textContent = '';
        empty.textContent = _emptyMsg;
      }
    }
  }
  var btn = _ui422ById('ui422OnlyBtn');
  if (!btn) return;
  var visChips = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !_ui422HasClass(chip, 'ui410Hidden') &&
      !_ui422HasClass(chip, 'ui412Hidden') &&
      !_ui422HasClass(chip, 'ui414Hidden') &&
      !_ui422HasClass(chip, 'ui415Hidden') &&
      !_ui422HasClass(chip, 'ui416Hidden') &&
      !_ui422HasClass(chip, 'ui418Hidden') &&
      !_ui422HasClass(chip, 'ui419Hidden') &&
        !_ui422HasClass(chip, 'ui420Hidden') &&
        !_ui422HasClass(chip, 'ui423Hidden') &&
        !_ui422HasClass(chip, 'ui424Hidden') && !_ui422HasClass(chip, 'ui426Hidden');
  });
  var visNextMonth = visChips.filter(_ui422ChipNextMonth).length;
  var showingNow = visNextMonth; /* 未挑也报交集眼前数，点下去对得上 */
  var few = !_ui422Only && (visChips.length === 0 ||
    visNextMonth === 0 || visNextMonth === visChips.length);
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用挑'
    : m === 0
      ? '没哪张说下月到期 · 共 ' + total + ' 张'
      : m === total
        ? '有事的都下月到期 · 共 ' + total + ' 张'
        : _ui422Only
          ? '下月到期的 ' + showingNow + ' 张摆着 · 看全部 ' + total + ' 张'
          : '只看下月到期的 ' + showingNow + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled，读屏读得到原因 */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui422Only ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用再挑下月到期的'
      : m === 0
        ? '眼前有事的 ' + total + ' 张没哪张说下月到期，不用再挑'
        : m === total
          ? '眼前有事的 ' + total + ' 张都下月到期，都摆在名单里，不用再挑'
          : _ui422Only
            ? '名单里只摆下月到期的 ' + showingNow +
              ' 张，点开把全部 ' + total + ' 张都摆回来'
            : '名单里只看下月到期的 ' + showingNow +
              ' 张，不是下月到期的先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要挑的'
      : _ui422Only
        ? '把全部有事的卡名都摆回来'
        : '先看下月到期的，其余先收走');
  }
}
/* 切只看下月到期那档：弹层开着时不切换；没哪张
 * 下月到期、或都下月到期时不切。切过去时正落在要收
 * 走的卡名钮上的落点顺到还摆着的第一张，没有就落
 * 回这枚钮，不丢落点、不把页再滚一截。 */
function ui422ToggleOnly() {
  if (_ui422DialogOpen()) return _ui422Only;
  var chips = _ui422Chips();
  var m = chips.filter(_ui422ChipNextMonth).length;
  if (m === 0 || m === chips.length) {
    _ui422Only = false;
    _ui422Paint();
    return _ui422Only;
  }
  if (!_ui422Only) {
    /* 交集为空、或眼前摆着的都合这档时按不动（钮面
     * aria-disabled 可聚焦，点了不切，免得叠出空名单
     * 或白切一档） */
    var _visNow = chips.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui422HasClass(chip, 'ui410Hidden') &&
        !_ui422HasClass(chip, 'ui412Hidden') &&
        !_ui422HasClass(chip, 'ui414Hidden') &&
        !_ui422HasClass(chip, 'ui415Hidden') &&
        !_ui422HasClass(chip, 'ui416Hidden') &&
        !_ui422HasClass(chip, 'ui418Hidden') &&
        !_ui422HasClass(chip, 'ui419Hidden') &&
        !_ui422HasClass(chip, 'ui420Hidden') &&
        !_ui422HasClass(chip, 'ui423Hidden') &&
        !_ui422HasClass(chip, 'ui424Hidden') && !_ui422HasClass(chip, 'ui426Hidden');
    });
    var _visMine = _visNow.filter(_ui422ChipNextMonth).length;
    if (_visNow.length === 0 || _visMine === 0 ||
        _visMine === _visNow.length) {
      _ui422Paint();
      return _ui422Only;
    }
  }
  _ui422Only = !_ui422Only;
  _ui422Paint();
  if (_ui422Only) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae && chips.indexOf(ae) >= 0 &&
        _ui422HasClass(ae, 'ui422Hidden')) {
      var target = null;
      chips.forEach(function (chip) {
        if (!target && !_ui422HasClass(chip, 'ui422Hidden') &&
            !_ui422HasClass(chip, 'ui412Hidden') &&
            !_ui422HasClass(chip, 'ui414Hidden') &&
            !_ui422HasClass(chip, 'ui415Hidden') &&
            !_ui422HasClass(chip, 'ui416Hidden') &&
            !_ui422HasClass(chip, 'ui418Hidden') &&
            !_ui422HasClass(chip, 'ui419Hidden') &&
        !_ui422HasClass(chip, 'ui420Hidden') &&
        !_ui422HasClass(chip, 'ui423Hidden') &&
        !_ui422HasClass(chip, 'ui424Hidden') && !_ui422HasClass(chip, 'ui426Hidden') &&
            !_ui422HasClass(chip, 'ui410Hidden') &&
            (!chip.style || chip.style.display !== 'none')) {
          target = chip;
        }
      });
      target = target || _ui422ById('ui422OnlyBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui422Only;
}
/* 只看下月到期切换钮添进 v4.07 名单头那一行里、
 * 排在切换钮、清标记钮、最急钮、按急事排钮、还没
 * 排上钮、排上了钮、已逾期钮、本周到期钮、本月到期钮、下周到期钮后面：只摆一份，不另算一张卡；那一行
 * 重摆时这枚钮仍排最后，不挤到别人前面。名单头那
 * 一行还没摆好时下一拍再添。徽标钮、名单、分组条
 * 与长页上谁点了都等一拍把这枚钮与名单对齐（名单
 * 开没开、有事张数变没变都跟得上，分组条重摆换了
 * 新的一行也补上）。 */
function _ui422EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui422ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui422Listen)) {
        if (el.dataset) el.dataset.ui422Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui422Sync(); }, 0);
          }
        });
      }
    });
    /* 名单头那一行里别的钮点了也等一拍对齐：只看没
     * 看过、最急五张、按急事排、还没排上、排上了、已逾期、本周到期、本月到期、下周到期那几档切了，这边计数
     * 与「都收在别的档里了」那句话随即跟上，不靠点
     * 击往上冒。 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui411SortBtn',
      'ui412OnlyBtn', 'ui414OnlyBtn', 'ui415OnlyBtn', 'ui416OnlyBtn',
      'ui418OnlyBtn', 'ui419OnlyBtn', 'ui420OnlyBtn',
      'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn'].forEach(function (id) {
      var el = _ui422ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui422Note)) {
        if (el.dataset) el.dataset.ui422Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui422Paint(); }, 0);
          } else _ui422Paint();
        });
      }
    });
    var row = _ui422ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui422ById('ui422OnlyBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui422OnlyBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui422ToggleOnly();
        });
      }
    }
    var empty = _ui422ById('ui422Empty');
    if (!empty && typeof document !== 'undefined' &&
        document.createElement) {
      empty = document.createElement('span');
      empty.id = 'ui422Empty';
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
       * 排钮、还没排上钮、排上了钮、已逾期钮可能排到这枚后面，顺手把这
       * 枚挪回最后。 */
      var kids = Array.prototype.slice.call(row.children);
      var mine = kids.indexOf(btn);
      var behind = ['ui408ClearBtn', 'ui410UrgentBtn',
        'ui411SortBtn', 'ui412OnlyBtn', 'ui412Empty',
        'ui414OnlyBtn', 'ui414Empty', 'ui415OnlyBtn',
        'ui415Empty', 'ui416OnlyBtn', 'ui416Empty',
        'ui418OnlyBtn', 'ui418Empty',
        'ui419OnlyBtn', 'ui419Empty',
        'ui420OnlyBtn', 'ui420Empty'].some(function (id) {
          var other = _ui422ById(id);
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
    _ui422Paint();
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
function _ui422NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI422_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI422_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui422ById('sheetBody');
  var bar = _ui422ById('hqsplit370Bar');
  var anchor = bar;
  _ui422All('#sheetBody [id^="chain422"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset422"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui422Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui422Top) {
        if (card.style && card.style.order) {
          card.dataset.ui422Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui422Top = '1';
          if (card.style) card.style.order = '-51';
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
function _ui422Sync() {
  if (_ui422DialogOpen()) return 0;
  _ui422NewCards();
  _ui422EnsureBtn();
  _ui422Paint();
  return 1;
}
function ui422Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui422ById('ui422-style');
    var cssOk = el && el.textContent === UI422_CSS;
    _ui422Sync();
    if (cssOk) return false;
    return ui422Install();
  } catch (e) { return false; }
}
var _ui422Watching = false;
function ui422Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui422ById('ui422-style');
    if (old) { old.textContent = UI422_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui422-style';
      el.textContent = UI422_CSS;
      document.head.appendChild(el);
    }
    _ui422Sync();
    if (!_ui422Watching && typeof setInterval === 'function') {
      _ui422Watching = true;
      setInterval(ui422Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui422Mount() { return ui422Install(); }
function ui422Init() { return ui422Install(); }
ui422Install();
/* ================= 总部界面改进结束 v4.22 ================= */
