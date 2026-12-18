/* ================= 总部界面改进（sandbox/ui411.js）v4.11 =================
 * 集成说明（集成组）：拼版排在 ui410.js 之后（新块
 * start 标记即本文件首行，须同步把 ui410.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui411Install()），也
 * 可显式调 ui411Init() / ui411Mount()（同一入口），
 * 重复调不会摆出第二份。只动摆法与标签，不改一笔
 * 经营数值、不落存档键：
 * 一、本版可见改进：按急事排一排——接着 v4.06 有
 *     事名单、v4.07 只看没看过的、v4.08 清看过标
 *     记、v4.10 只看最急的五张往下做。名单头那一
 *     行再多一枚切换钮：点下去，名单里的卡名钮按
 *     急重排好摆——急不急照卡面上写的话认，逾期、
 *     停业、处罚、欠费这类拖不得的话越重越靠前，
 *     待处理、预警这类排后面，同等急的照名单原先
 *     后；再点一回，恢复名单原先后。排的只是卡名
 *     钮摆的先后，卡本身一张不动、名单里卡名钮的
 *     原位也不挪（免得名单重摆时卡名与点下去去的
 *     卡对不上），落点不丢。与只看没看过、只看最
 *     急五张叠着用不打架：那两档收走的照样收着，
 *     这边只管还摆着的按急重先后；三边计数各说各
 *     的、都对得上眼前有事的张数。眼下没哪张有
 *     事、或有事的就一张时，这枚钮按不动，钮面直
 *     说不用排，不留一枚点了没反应的钮让人猜。排
 *     没排只记在这一回里，不往存档里写、不碰卡本
 *     身一张：不碰徽标钮有事张数、不碰全部与没看
 *     过切换计数、不碰清看过标记、不碰最急五张收
 *     走哪几张、不碰跳卡落点与金边。名单没点开、
 *     或本摊没哪张有事时，这枚钮跟着名单头那一行
 *     一起收着，不另占地方。弹层开着时不往页里添
 *     钮、不切换，先让开，关了再摆。钮就地占名单
 *     头那一行、折行摆，不浮起来压邻卡、不遮卡里
 *     的字，至少 44px 高，长话折行不切半截；不算
 *     一张卡、分组张数不变。
 *     摆法上这枚钮添进 v4.07 名单头那一行里、排在
 *     切换钮、清标记钮、最急钮与「都看完了」那句
 *     后面，不改 ui407 / ui408 / ui410 那些共享文
 *     件：卡名钮认 v4.06 留下的记号，急不急现读卡
 *     面上的话（与最急五张同一套认法，免得两边排
 *     出两个先后），排先后只动卡名钮摆的次序；名
 *     单头那一行还没摆好时下一拍再添。分组条重
 *     摆、名单头那一行换了新的，这枚钮跟着补上，
 *     只摆一份，排没排的档不丢；名单里换了新卡名
 *     钮，排着的那档随即按新卡面重排。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain411aBox / chain411bBox /
 *     asset411Box 三张登记归经营门店那摊（不改
 *     ui410 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui410 / ui408 / ui407 / ui406 / ui404 /
 *     ui403 / ui402 / ui401 / ui400 的旧登记；同
 *     口径加固并置顶，卡自己已经排了先后的不抢。
 *     若本版新卡实际编号不是这三张、或讲的不是经
 *     营门店那摊，集成组须在拼版前先把实际编号登
 *     记进分组那本册子定好归摊，并知会界面组同步
 *     改本文件的登记表与认卡的写法，否则加固与置
 *     顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI411_CARDS = {
  chain411abox: 'ops', chain411bbox: 'ops', asset411box: 'ops'
};
var UI411_CSS = [
  /* —— 一、名单头那一行里的按急事排切换钮：跟着
   * v4.07 那行的钮一起折行摆，点线边认得出是排先
   * 后的，44px 高；没哪张有事时淡一档、按不动 —— */
  '#ui407SeenRow button#ui411SortBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui411SortBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui411SortBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 411Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain411"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset411"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui410 / ui408 / ui407 / ui406 / ui404
 * / ui403 / ui402 / ui401 / ui400 的旧登记。 */
function ui411Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI411_CARDS[nid]) return UI411_CARDS[nid];
  var olds = ['ui410Classify', 'ui408Classify', 'ui407Classify',
    'ui406Classify', 'ui404Classify', 'ui403Classify',
    'ui402Classify', 'ui401Classify', 'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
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
function _ui411ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui411All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui411HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
/* 弹层开着没：开着就先让开，不添钮不切换，免得
 * 底下的页在弹层背后动来动去。空盒子、藏起来的、
 * 没占地方的都不算开着。 */
function _ui411DialogOpen() {
  var found = false;
  _ui411All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui411HasClass(el, 'hidden')) return;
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
/* 按急事排一排：排没排这一档只记在这一回里，不往
 * 存档里写。急不急照卡面上写的话现认，与只看最急
 * 五张同一套认法（先借它那套，免得两边排出两个先
 * 后；它不在时用下面同一份话认）：拖不得的话越重
 * 分越高，同等急照名单原先后。 */
var _ui411SortOn = false;
function ui411SortOn() { return _ui411SortOn; }
var _ui411UrgentWords = [
  ['逾期', 50], ['停业', 50], ['处罚', 48], ['罚款', 46],
  ['欠费', 44], ['欠款', 44], ['未缴', 42], ['断供', 42],
  ['投诉', 40], ['故障', 38], ['缺货', 36], ['整改', 34],
  ['积压', 32], ['异常', 30], ['预警', 28], ['人手不足', 26],
  ['资金不足', 26], ['库存不足', 24], ['临期', 22],
  ['将到期', 22], ['快到期', 22], ['待整改', 20],
  ['待处理', 18], ['待审批', 16], ['待确认', 14],
  ['待申报', 14], ['未申报', 14], ['待办', 12],
  ['急需', 20], ['马上办', 20], ['立即处理', 20],
  ['⚠', 10], ['❗', 10], ['🔴', 10],
];
function _ui411ScoreText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  var score = 0;
  _ui411UrgentWords.forEach(function (w) {
    if (t.indexOf(w[0]) >= 0) score += w[1];
  });
  return score;
}
function _ui411Chips() {
  var list = _ui411ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui411ChipScore(chip) {
  try {
    if (typeof _ui410ChipScore === 'function') {
      return _ui410ChipScore(chip);
    }
  } catch (e) {}
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui411ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui411ScoreText(text);
}
/* 名单按急重排好的先后：全部卡名钮都排（被只看没
 * 看过、只看最急五张收走的也占着自己的位，摆回来
 * 时还在该在的先后上），照急的程度排、同等急照名
 * 单原先后。 */
function ui411SortedChips() {
  var rows = _ui411Chips().map(function (chip, idx) {
    return { chip: chip, idx: idx, score: _ui411ChipScore(chip) };
  });
  rows.sort(function (a, b) {
    return (b.score - a.score) || (a.idx - b.idx);
  });
  return rows.map(function (r) { return r.chip; });
}
/* 切换钮上的话写清按没按急事排、全部共几张；没哪
 * 张有事或就一张时钮按不动、钮面直说不用排。排着
 * 那档就给卡名钮标摆的先后（名单本身是一排折行摆
 * 的，标了先后就按急重摆，不挪卡名钮的原位、卡名
 * 与点下去去的卡不会对不上，落点也不丢）；切回来
 * 只清这边标的先后，名单恢复原先后。只看没看过、
 * 只看最急五张收走的卡名钮不跟着摆回来——这边不
 * 动它们的藏显。名单重摆出的新卡名钮也留个信：点
 * 直达、切档之后这边随即对齐重排。 */
function _ui411Paint() {
  var list = _ui411ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui411Note)) {
        if (chip.dataset) chip.dataset.ui411Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui411Paint(); }, 0);
          } else _ui411Paint();
        });
      }
    });
  }
  var chips = _ui411Chips();
  var total = chips.length;
  var visTotal = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !(_ui411HasClass(chip, 'ui410Hidden') || _ui411HasClass(chip, 'ui412Hidden') || _ui411HasClass(chip, 'ui414Hidden') || _ui411HasClass(chip, 'ui415Hidden') || _ui411HasClass(chip, 'ui416Hidden') || _ui411HasClass(chip, 'ui418Hidden') || _ui411HasClass(chip, 'ui419Hidden') ||
        _ui411HasClass(chip, 'ui420Hidden') ||
        _ui411HasClass(chip, 'ui422Hidden') ||
        _ui411HasClass(chip, 'ui423Hidden') ||
        _ui411HasClass(chip, 'ui424Hidden') || _ui411HasClass(chip, 'ui426Hidden'));
  }).length;
  if (_ui411SortOn && total < 2) _ui411SortOn = false;
  if (_ui411SortOn) {
    ui411SortedChips().forEach(function (chip, i) {
      if (chip.style) chip.style.order = String(i + 1);
      if (chip.setAttribute) {
        chip.setAttribute('data-ui411-order', '1');
        chip.setAttribute('aria-posinset', String(i + 1));
        chip.setAttribute('aria-setsize', String(total));
      }
    });
  } else {
    chips.forEach(function (chip) {
      if (chip.getAttribute &&
          chip.getAttribute('data-ui411-order') === '1') {
        if (chip.removeAttribute) {
          chip.removeAttribute('data-ui411-order');
        }
        if (chip.style) chip.style.order = '';
        if (chip.removeAttribute) {
          chip.removeAttribute('aria-posinset');
          chip.removeAttribute('aria-setsize');
        }
      }
    });
  }
  var btn = _ui411ById('ui411SortBtn');
  if (!btn) return;
  var few = !_ui411SortOn && visTotal < 2;
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用排'
    : total === 1
      ? '有事的就 1 张，不用排'
      : _ui411SortOn
        ? '已按急事排好 · 共 ' + total + ' 张，点回原先后'
        : '按急事排一排 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui411SortOn ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用按急事排'
      : total === 1
        ? '眼前有事的就 1 张，不用按急事排'
        : _ui411SortOn
          ? '名单已按急事排好，最急的排最前，共 ' + total +
            ' 张，点这里恢复名单原先后'
          : '把名单按急事排一排，逾期停业处罚欠费这类拖不得的排最前，共 ' +
            total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要排的'
      : _ui411SortOn
        ? '恢复名单原先后'
        : '最急的排最前，先办拖不得的');
  }
}
/* 切按急事排那档：弹层开着时不切换；没哪张有事或
 * 就一张时不切。只标摆的先后，不挪位，落点不丢、
 * 不把页再滚一截。 */
function ui411ToggleSort() {
  if (_ui411DialogOpen()) return _ui411SortOn;
  if (_ui411Chips().length < 2) {
    _ui411SortOn = false;
    _ui411Paint();
    return _ui411SortOn;
  }
  if (!_ui411SortOn) {
    /* 眼前摆着的不足两张时按不动（aria-disabled 可
     * 聚焦，点了不切）；眼前数认全各档收走的记号，
     * 含下下周那档 */
    var _vis411 = _ui411Chips().filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !(_ui411HasClass(chip, 'ui410Hidden') || _ui411HasClass(chip, 'ui412Hidden') || _ui411HasClass(chip, 'ui414Hidden') || _ui411HasClass(chip, 'ui415Hidden') || _ui411HasClass(chip, 'ui416Hidden') || _ui411HasClass(chip, 'ui418Hidden') || _ui411HasClass(chip, 'ui419Hidden') ||
        _ui411HasClass(chip, 'ui420Hidden') ||
        _ui411HasClass(chip, 'ui422Hidden') ||
        _ui411HasClass(chip, 'ui423Hidden') ||
        _ui411HasClass(chip, 'ui424Hidden') || _ui411HasClass(chip, 'ui426Hidden'));
    }).length;
    if (_vis411 < 2) { _ui411Paint(); return _ui411SortOn; }
  }
  _ui411SortOn = !_ui411SortOn;
  _ui411Paint();
  return _ui411SortOn;
}
/* 按急事排切换钮添进 v4.07 名单头那一行里、排在切
 * 换钮、清标记钮、最急钮与「都看完了」那句后面：
 * 只摆一份，不另算一张卡；那一行重摆时这枚钮仍排
 * 最后，不挤到别人前面。名单头那一行还没摆好时下
 * 一拍再添。徽标钮、名单、分组条与长页上谁点了都
 * 等一拍把这枚钮与名单对齐（名单开没开、有事张数
 * 变没变都跟得上，分组条重摆换了新的一行也补
 * 上）。 */
function _ui411EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui411ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui411Listen)) {
        if (el.dataset) el.dataset.ui411Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui411Sync(); }, 0);
          }
        });
      }
    });
    /* 各档钮点了也等一拍对齐：眼前数认全各档收走的
     * 记号（含下下周），不靠点击冒泡/巡检慢一拍 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui412OnlyBtn', 'ui414OnlyBtn',
      'ui415OnlyBtn', 'ui416OnlyBtn', 'ui418OnlyBtn',
      'ui419OnlyBtn', 'ui420OnlyBtn', 'ui422OnlyBtn', 'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn'].forEach(function (id) {
      var el = _ui411ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui411Note)) {
        if (el.dataset) el.dataset.ui411Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui411Paint(); }, 0);
          } else _ui411Paint();
        });
      }
    });
    var row = _ui411ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui411ById('ui411SortBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui411SortBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui411ToggleSort();
        });
      }
    }
    if (btn.parentNode !== row) {
      if (btn.parentNode && btn.parentNode.removeChild) {
        btn.parentNode.removeChild(btn);
      }
      row.appendChild(btn);
    } else if (row.children) {
      /* 名单头那一行重摆后清标记钮、最急钮可能排到
       * 这枚后面，顺手把这枚挪回最后。 */
      var kids = Array.prototype.slice.call(row.children);
      var mine = kids.indexOf(btn);
      var behind = ['ui408ClearBtn', 'ui410UrgentBtn'].some(
        function (id) {
          var other = _ui411ById(id);
          return other && other.parentNode === row &&
            kids.indexOf(other) > mine;
        });
      if (behind && row.removeChild) {
        row.removeChild(btn);
        row.appendChild(btn);
      }
    }
    _ui411Paint();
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
function _ui411NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI411_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI411_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui411ById('sheetBody');
  var bar = _ui411ById('hqsplit370Bar');
  var anchor = bar;
  _ui411All('#sheetBody [id^="chain411"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset411"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui411Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui411Top) {
        if (card.style && card.style.order) {
          card.dataset.ui411Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui411Top = '1';
          if (card.style) card.style.order = '-41';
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
function _ui411Sync() {
  if (_ui411DialogOpen()) return 0;
  _ui411NewCards();
  _ui411EnsureBtn();
  _ui411Paint();
  return 1;
}
function ui411Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui411ById('ui411-style');
    var cssOk = el && el.textContent === UI411_CSS;
    _ui411Sync();
    if (cssOk) return false;
    return ui411Install();
  } catch (e) { return false; }
}
var _ui411Watching = false;
function ui411Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui411ById('ui411-style');
    if (old) { old.textContent = UI411_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui411-style';
      el.textContent = UI411_CSS;
      document.head.appendChild(el);
    }
    _ui411Sync();
    if (!_ui411Watching && typeof setInterval === 'function') {
      _ui411Watching = true;
      setInterval(ui411Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui411Mount() { return ui411Install(); }
function ui411Init() { return ui411Install(); }
ui411Install();
/* ================= 总部界面改进结束 v4.11 ================= */
