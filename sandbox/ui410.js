/* ================= 总部界面改进（sandbox/ui410.js）v4.10 =================
 * 集成说明（集成组）：拼版排在 ui410.js 之后（新块
 * start 标记即本文件首行，须同步把 ui410.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui410Install()），也
 * 可显式调 ui410Init() / ui410Mount()（同一入口），
 * 重复调不会摆出第二份。只动摆法与标签，不改一笔
 * 经营数值、不落存档键：
 * 一、本版可见改进：只看最急的几张——接着 v4.06
 *     有事名单、v4.07 只看没看过的、v4.10 清看过
 *     标记往下做。名单头那一行再多一枚切换钮：有
 *     事的卡超过五张时点下去，名单里只摆最急的五
 *     张卡名钮，其余先收走（卡本身一张不动），钮
 *     面写清最急的几张摆着、全部共几张；再点一回
 *     全摆回来。急不急照卡面上写的话认：逾期、停
 *     业、处罚、欠费这类拖不得的话越重越靠前，待
 *     处理、预警这类排后面，同等急的照名单原先后。
 *     与只看没看过那档叠着用：没看过那档里看过的
 *     照样藏着，这边只在没被那档收走的里面挑最急
 *     的五张，两边计数各说各的、不打架。眼下有事
 *     的不超过五张时这枚钮按不动，钮面直说都摆着
 *     不用挑，不留一枚点了没反应的钮让人猜。切到
 *     最急那档时正落在要收走的卡名钮上的落点顺到
 *     还摆着的第一张，没有就落回这枚钮，不丢落
 *     点。挑哪几张只记在这一回里，不往存档里写、
 *     不碰卡本身一张：不碰徽标钮有事张数、不碰全
 *     部与没看过切换计数、不碰清看过标记、不碰跳
 *     卡落点与金边。名单没点开、或本摊没哪张有事
 *     时，这枚钮跟着名单头那一行一起收着，不另占
 *     地方。弹层开着时不往页里添钮、不切换，先让
 *     开，关了再摆。钮就地占名单头那一行、折行
 *     摆，不浮起来压邻卡、不遮卡里的字，至少
 *     44px 高，长话折行不切半截；不算一张卡、分
 *     组张数不变。
 *     摆法上这枚钮添进 v4.07 名单头那一行里、排在
 *     切换钮、清标记钮与「都看完了」那句后面，不
 *     改 ui407 / ui410 那个共享文件：卡名钮认
 *     v4.06 留下的记号，急不急现读卡面上的话，收
 *     走哪几枚只动卡名钮的摆法；名单头那一行还没
 *     摆好时下一拍再添。分组条重摆、名单头那一行
 *     换了新的，这枚钮跟着补上，只摆一份，切的档
 *     不丢。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain410aBox / chain410bBox /
 *     asset410Box 三张登记归经营门店那摊（不改
 *     ui410 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui410 / ui407 / ui406 / ui404 / ui403 /
 *     ui402 / ui401 / ui400 的旧登记；同口径加固
 *     并置顶，卡自己已经排了先后的不抢。若本版新
 *     卡实际编号不是这三张、或讲的不是经营门店那
 *     摊，集成组须在拼版前先把实际编号登记进分组
 *     那本册子定好归摊，并知会界面组同步改本文件
 *     的登记表与认卡的写法，否则加固与置顶都认不
 *     出那张卡。
 * 界面话只说游戏世界的事。 */
var UI410_CARDS = {
  chain410abox: 'ops', chain410bbox: 'ops', asset410box: 'ops'
};
var UI410_CSS = [
  /* —— 一、名单头那一行里的最急切换钮：跟着 v4.07 那
   * 行的钮一起折行摆，虚线边认得出是挑最急的，
   * 44px 高；有事的不超过五张时淡一档、按不动 —— */
  '#ui407SeenRow button#ui410UrgentBtn{min-width:44px;' +
    'min-height:44px;border-style:dashed}',
  '#ui407SeenRow button#ui410UrgentBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui410UrgentBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  /* v4.13深查：这边收走只添一层 class，不动别档的藏显，
   * 免先开最急再切没看过时把看过的摆回来。 */
  '#ui406BusyList button.ui410Hidden{display:none!important}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 410Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain410"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset410"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui407 / ui406 / ui404 / ui403 / ui402
 * / ui401 / ui400 的旧登记。 */
function ui410Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI410_CARDS[nid]) return UI410_CARDS[nid];
  var olds = ['ui408Classify', 'ui407Classify', 'ui406Classify', 'ui404Classify',
    'ui403Classify', 'ui402Classify', 'ui401Classify',
    'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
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
function _ui410ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui410All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui410HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui410SetClass(el, name, on) {
  try {
    if (el.classList && el.classList.toggle) {
      el.classList.toggle(name, !!on); return;
    }
  } catch (e) {}
  var cls = String(el.className || '').split(/\s+/)
    .filter(function (c) { return c && c !== name; });
  if (on) cls.push(name);
  el.className = cls.join(' ');
}
function _ui410VisibleByOthers(chip) {
  return (!chip.style || chip.style.display !== 'none') &&
    !_ui410HasClass(chip, 'ui412Hidden') &&
    !_ui410HasClass(chip, 'ui414Hidden') &&
    !_ui410HasClass(chip, 'ui415Hidden') &&
    !_ui410HasClass(chip, 'ui416Hidden') &&
        !_ui410HasClass(chip, 'ui418Hidden') &&
        !_ui410HasClass(chip, 'ui419Hidden') &&
        !_ui410HasClass(chip, 'ui420Hidden') &&
        !_ui410HasClass(chip, 'ui422Hidden') &&
        !_ui410HasClass(chip, 'ui423Hidden') &&
        !_ui410HasClass(chip, 'ui424Hidden') && !_ui410HasClass(chip, 'ui426Hidden');
}
/* 弹层开着没：开着就先让开，不添钮不切换，免得
 * 底下的页在弹层背后动来动去。空盒子、藏起来的、
 * 没占地方的都不算开着。 */
function _ui410DialogOpen() {
  var found = false;
  _ui410All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui410HasClass(el, 'hidden')) return;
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
/* 只看最急的几张：切没切这一档只记在这一回里，
 * 不往存档里写。急不急照卡面上写的话现认：拖不
 * 得的话越重分越高，同等急照名单原先后。 */
var _ui410UrgentOnly = false;
var UI410_URGENT_CAP = 5;
function ui410UrgentOnly() { return _ui410UrgentOnly; }
var _ui410UrgentWords = [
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
function _ui410ScoreText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  var score = 0;
  _ui410UrgentWords.forEach(function (w) {
    if (t.indexOf(w[0]) >= 0) score += w[1];
  });
  return score;
}
function _ui410Chips() {
  var list = _ui410ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui410ChipScore(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui410ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui410ScoreText(text);
}
/* 眼下名单里最急的几张：只在没被只看没看过那档收
 * 走的里面挑（那档藏起来的照样藏着），照急的程度
 * 排、同等急照名单原先后，取前五张的记号。 */
function _ui410UrgentKeys() {
  var chips = _ui410Chips();
  var rows = [];
  chips.forEach(function (chip, idx) {
    var hiddenBySeen = false;
    try {
      var k = (typeof _ui407KeyOf === 'function')
        ? _ui407KeyOf(chip) : '';
      var mode = (typeof ui407Mode === 'function')
        ? ui407Mode() : 'all';
      hiddenBySeen = mode === 'unseen' && !!k &&
        typeof _ui407Seen !== 'undefined' && !!_ui407Seen[k];
    } catch (e) {}
    if (hiddenBySeen || !_ui410VisibleByOthers(chip)) return;
    rows.push({ chip: chip, idx: idx,
      score: _ui410ChipScore(chip) });
  });
  rows.sort(function (a, b) {
    return (b.score - a.score) || (a.idx - b.idx);
  });
  return rows.slice(0, UI410_URGENT_CAP)
    .map(function (r) { return r.chip; });
}
function ui410UrgentCount() { return _ui410UrgentKeys().length; }
/* 切换钮上的话写清最急的几张、全部共几张；有事的
 * 不超过五张时钮按不动、钮面直说都摆着不用挑。切
 * 到最急那档就把名单里其余卡名钮先收走（卡本身一
 * 张不动），切回来全摆回来；只看没看过那档藏起来
 * 的不跟着摆回来。名单重摆出的新卡名钮也留个信：
 * 点直达、切档之后这边随即对齐。 */
function _ui410Paint() {
  var list = _ui410ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui410Note)) {
        if (chip.dataset) chip.dataset.ui410Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui410Paint(); }, 0);
          } else _ui410Paint();
        });
      }
    });
  }
  var chips = _ui410Chips();
  var total = chips.length;
  var urgent = _ui410UrgentKeys();
  var candidates = chips.filter(_ui410VisibleByOthers).length;
  if (_ui410UrgentOnly && candidates <= UI410_URGENT_CAP &&
      total <= UI410_URGENT_CAP) {
    _ui410UrgentOnly = false;
  }
  chips.forEach(function (chip) {
    var hide = _ui410UrgentOnly && urgent.indexOf(chip) < 0;
    _ui410SetClass(chip, 'ui410Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui410-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui410-hidden');
    }
  });
  var showing = urgent.filter(function (chip) {
    return _ui410VisibleByOthers(chip);
  }).length;
  var btn = _ui410ById('ui410UrgentBtn');
  if (!btn) return;
  var few = !_ui410UrgentOnly && candidates <= UI410_URGENT_CAP;
  btn.textContent = few
    ? (total <= UI410_URGENT_CAP
      ? '有事的就 ' + total + ' 张，都摆着'
      : '眼前摆着的就 ' + candidates + ' 张，不用再挑')
    : _ui410UrgentOnly
      ? '最急的 ' + showing + ' 张摆着 · 看全部 ' + total + ' 张'
      : '只看最急的 ' + UI410_URGENT_CAP + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui410UrgentOnly ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', few
      ? '眼前有事的就 ' + total + ' 张，都摆在名单里，不用再挑最急的'
      : _ui410UrgentOnly
        ? '名单里只摆最急的 ' + showing +
          ' 张，点开把全部 ' + total + ' 张都摆回来'
        : '名单里只看最急的 ' + UI410_URGENT_CAP +
          ' 张，其余先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '有事的就这几张，都摆着'
      : _ui410UrgentOnly
        ? '把全部有事的卡名都摆回来'
        : '先看最急的几张，其余先收走');
  }
}
/* 切最急那档：弹层开着时不切换；有事的不超过五张
 * 时不切。切过去时正落在要收走的卡名钮上的落点顺
 * 到还摆着的第一张，没有就落回这枚钮，不丢落点、
 * 不把页再滚一截。 */
function ui410ToggleUrgent() {
  if (_ui410DialogOpen()) return _ui410UrgentOnly;
  if (!_ui410UrgentOnly &&
      _ui410Chips().filter(_ui410VisibleByOthers).length <=
        UI410_URGENT_CAP) {
    _ui410UrgentOnly = false;
    _ui410Paint();
    return _ui410UrgentOnly;
  }
  _ui410UrgentOnly = !_ui410UrgentOnly;
  _ui410Paint();
  if (_ui410UrgentOnly) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    var chips = _ui410Chips();
    if (ae && chips.indexOf(ae) >= 0 &&
        (_ui410HasClass(ae, 'ui410Hidden') ||
         !_ui410VisibleByOthers(ae))) {
      var target = null;
      chips.slice().sort(function (a, b) {
        return ((+((a.style || {}).order) || 0) -
          (+((b.style || {}).order) || 0));
      }).forEach(function (chip) {
        if (!target && !_ui410HasClass(chip, 'ui410Hidden') &&
            _ui410VisibleByOthers(chip)) target = chip;
      });
      target = target || _ui410ById('ui410UrgentBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui410UrgentOnly;
}
/* 最急切换钮添进 v4.07 名单头那一行里、排在切换
 * 钮、清标记钮与「都看完了」那句后面：只摆一份，
 * 不另算一张卡。名单头那一行还没摆好时下一拍再
 * 添。徽标钮、名单、分组条与长页上谁点了都等一拍
 * 把这枚钮与名单对齐（名单开没开、有事张数变没变
 * 都跟得上，分组条重摆换了新的一行也补上）。 */
function _ui410EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui410ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui410Listen)) {
        if (el.dataset) el.dataset.ui410Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui410Sync(); }, 0);
          }
        });
      }
    });
    var row = _ui410ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui410ById('ui410UrgentBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui410UrgentBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui410ToggleUrgent();
        });
      }
    }
    if (btn.parentNode !== row) {
      if (btn.parentNode && btn.parentNode.removeChild) {
        btn.parentNode.removeChild(btn);
      }
      row.appendChild(btn);
    }
    _ui410Paint();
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
function _ui410NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI410_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI410_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui410ById('sheetBody');
  var bar = _ui410ById('hqsplit370Bar');
  var anchor = bar;
  _ui410All('#sheetBody [id^="chain410"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset410"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui410Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui410Top) {
        if (card.style && card.style.order) {
          card.dataset.ui410Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui410Top = '1';
          if (card.style) card.style.order = '-40';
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
function _ui410Sync() {
  if (_ui410DialogOpen()) return 0;
  _ui410NewCards();
  _ui410EnsureBtn();
  _ui410Paint();
  return 1;
}
function ui410Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui410ById('ui410-style');
    var cssOk = el && el.textContent === UI410_CSS;
    _ui410Sync();
    if (cssOk) return false;
    return ui410Install();
  } catch (e) { return false; }
}
var _ui410Watching = false;
function ui410Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui410ById('ui410-style');
    if (old) { old.textContent = UI410_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui410-style';
      el.textContent = UI410_CSS;
      document.head.appendChild(el);
    }
    _ui410Sync();
    if (!_ui410Watching && typeof setInterval === 'function') {
      _ui410Watching = true;
      setInterval(ui410Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui410Mount() { return ui410Install(); }
function ui410Init() { return ui410Install(); }
ui410Install();
/* ================= 总部界面改进结束 v4.10 ================= */
