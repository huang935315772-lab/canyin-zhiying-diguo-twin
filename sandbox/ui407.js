/* ================= 总部界面改进（sandbox/ui407.js）v4.07 =================
 * 集成说明（集成组）：拼版排在 ui406.js 之后（新块
 * start 标记即本文件首行，须同步把 ui406.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui407Install()），也
 * 可显式调 ui407Init() / ui407Mount()（同一入口），
 * 重复调不会摆出第二份。只动摆法与标签，不改一笔
 * 经营数值、不落存档键：
 * 一、本版可见改进：有事名单里只看没看过的——接着
 *     v4.06 的徽标名单往下做。点开名单后，名单头上
 *     多一行切换：「全部几张」与「只看没看过的几
 *     张」，两枚钮都写清眼下张数。没看过指的是还没
 *     从这份名单点过直达的卡：从名单点哪张去看，哪
 *     张就算看过了；切到没看过那档，看过的卡就从名
 *     单里消失，只剩还没点开办的，计数跟着变；切回
 *     全部，看过的还在，钮面淡一档认得出。名单里全
 *     看完了、没看过那档空着时直说，不留一片空白让
 *     人猜。在没看过那档点一张直达，那张随即从名单
 *     里消失，落点顺到下一张没看过的（没有下一张就
 *     落回切换钮），不把键盘落点丢在藏起来的钮上。
 *     只认名单直达这一种看过：点卡本身、用跳首尾跳
 *     有事各钮过去的，不算这份名单里看过，免得还没
 *     从名单挑着办就先被划掉。看过哪几张、眼下切的
 *     哪一档都只记在这一回里、不往存档里写，名单收
 *     起再点开还记着这一回的档与看过的卡。切换行就
 *     地占名单头上自己的一行、钮折行摆，不浮起来压
 *     邻卡、不遮卡里的字；名单没点开、或本摊没哪张
 *     有事时切换行跟着名单一起收着，不另占地方。弹
 *     层开着时不往页里添钮、不记看过、不切换，先让
 *     开，关了再摆。只藏名单里的卡名钮——卡本身一
 *     张不动：不碰全收题头、「只看有事的卡」、分组
 *     那一摊、「只看本摊新卡」收走的卡（它们本来就
 *     不进名单，这边也不硬摆出来），不碰跳有事第一
 *     张 / 最后一张 / 下一张 / 上一张与回到刚才看的
 *     卡的落点和金边，不换紧凑宽松空当与标出新卡的
 *     描金；徽标钮上的有事张数还是 v4.06 那句、照眼
 *     下摆着的卡现算，这边只在切换钮上同步全部与没
 *     看过的张数。被收走又摆回来的有事卡，看过没看
 *     过照这一回记着的认。切换钮不算一张卡、分组张
 *     数不变，钮至少 44px 高，长话折行不切半截。
 *     摆法上切换行摆在徽标钮与名单之间、名单头上，
 *     不塞进名单的子项里，免得跟 v4.06 名单重摆时
 *     按子项张数对齐的认法打架、把切换钮冲掉；这是
 *     同一个改进的等价摆法，点开名单第一眼就看见。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain407aBox / chain407bBox /
 *     asset407Box 三张登记归经营门店那摊（不改
 *     ui406 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui406 / ui404 / ui403 / ui402 / ui401 /
 *     ui400 的旧登记；同口径加固并置顶，卡自己已经
 *     排了先后的不抢。若本版新卡实际编号不是这三
 *     张、或讲的不是经营门店那摊，集成组须在拼版前
 *     先把实际编号登记进分组那本册子定好归摊，并知
 *     会界面组同步改本文件的登记表与认卡的写法，否
 *     则加固与置顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI407_CARDS = {
  chain407abox: 'ops', chain407bbox: 'ops', asset407box: 'ops'
};
var UI407_CSS = [
  /* —— 一、名单头上的切换行：占自己的一行，钮 44px，
   * 折行摆，不浮起来压邻卡；名单收着时整行不占地方 —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui407SeenRow{flex:1 1 100%;max-width:100%;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'align-items:center;gap:6px;padding:2px 0}',
  '#ui407SeenRow[hidden]{display:none!important}',
  '#ui407SeenRow button{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.6);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui407SeenRow button:hover{border-color:rgba(245,200,107,.95)}',
  '#ui407SeenRow button:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui407SeenRow button[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.98);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  '#ui407SeenEmpty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui407SeenEmpty[hidden]{display:none!important}',
  /* —— 全部那档里看过的卡名钮淡一档认得出；正看着
   * 的那张不淡 —— */
  '#ui406BusyList button.ui407Seen{opacity:.62}',
  '#ui406BusyList button.ui407Seen.ui406Here{opacity:1}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 407Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain407"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset407"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui407SeenRow button{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui406 / ui404 / ui403 / ui402 / ui401
 * / ui400 的旧登记。 */
function ui407Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI407_CARDS[nid]) return UI407_CARDS[nid];
  var olds = ['ui406Classify', 'ui404Classify', 'ui403Classify',
    'ui402Classify', 'ui401Classify', 'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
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
/* 看过哪几张、眼下切的哪一档，这一回记着，不往存
 * 档里写。看过只认从名单点直达那一种。 */
var _ui407Mode = 'all';
var _ui407Seen = {};
function ui407Mode() { return _ui407Mode; }
function _ui407ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui407All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui407HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui407SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不记看过不切
 * 换，免得底下的页在弹层背后动来动去。空盒子、藏
 * 起来的、没占地方的都不算开着。 */
function _ui407DialogOpen() {
  var found = false;
  _ui407All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui407HasClass(el, 'hidden')) return;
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
/* 名单里的卡名钮逐枚认：卡的记号与卡名是 v4.06 摆
 * 钮时留下的，照那个认看过没看过。 */
function _ui407Chips() {
  var list = _ui407ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui407KeyOf(chip) {
  var d = (chip && chip.dataset) || {};
  var id = String(d.ui406CardId || '');
  var title = String(d.ui406CardTitle || '');
  return id ? 'id:' + id : (title ? 'title:' + title : '');
}
function _ui407Counts() {
  var chips = _ui407Chips();
  var seen = 0;
  chips.forEach(function (chip) {
    var k = _ui407KeyOf(chip);
    if (k && _ui407Seen[k]) seen += 1;
  });
  return { total: chips.length, seen: seen,
    unseen: chips.length - seen };
}
function ui407Counts() { return _ui407Counts(); }
function _ui407ListOpen() {
  try {
    if (typeof ui406ListOpen === 'function') return !!ui406ListOpen();
  } catch (e) {}
  var list = _ui407ById('ui406BusyList');
  return !!(list && !list.hidden);
}
/* 从名单点了一张直达：真跳过去了才记成看过了，计
 * 数与名单随即对齐；跳卡没跳成（卡被收走、名单里
 * 认不着、弹层开着）不记看过，免得没看过的被划
 * 掉。跳成没成照 ui406 上一下跳卡的结果认，认的须
 * 是同一张，认完把那一下用掉，免得旧的一下给后来
 * 的点冒充。名单兜底认到卡名钮、而那枚钮自己的信
 * 还没补上时，这边先真跳一回，跳成了才记。 */
function _ui407NoteChip(chip, fromList) {
  if (_ui407DialogOpen()) return false;
  var k = _ui407KeyOf(chip);
  if (!k) return false;
  var go = null;
  try {
    if (typeof _ui406LastGo !== 'undefined') go = _ui406LastGo;
  } catch (e) {}
  try {
    if (typeof _ui406LastGo !== 'undefined') _ui406LastGo = null;
  } catch (e) {}
  if (_ui407Seen[k]) return false;
  var d = (chip && chip.dataset) || {};
  var same = !!go && ((d.ui406CardId &&
      String(go.id || '') === String(d.ui406CardId)) ||
    (!d.ui406CardId && d.ui406CardTitle &&
      String(go.title || '') === String(d.ui406CardTitle)));
  if (!go || !go.ok || !same) {
    if (!fromList) return false;
    var jumped = false;
    try {
      if (typeof ui406GoBusy === 'function') {
        jumped = !!ui406GoBusy(d.ui406CardId || '',
          d.ui406CardTitle || '');
      }
    } catch (e) {}
    try {
      if (typeof _ui406LastGo !== 'undefined') _ui406LastGo = null;
    } catch (e) {}
    if (!jumped) return false;
  }
  _ui407Seen[k] = true;
  _ui407Paint();
  return true;
}
/* 切档：全部 / 只看没看过的。弹层开着时不切换。 */
function ui407SetMode(mode) {
  if (_ui407DialogOpen()) return _ui407Mode;
  _ui407Mode = mode === 'unseen' ? 'unseen' : 'all';
  _ui407Paint();
  return _ui407Mode;
}
/* 切换钮上的话写清眼前名单全部几张、没看过几张，
 * 眼下哪档标出来；没看过那档里看过的卡名钮藏起来
 * （卡本身一张不动），全部那档里看过的淡一档、读
 * 屏名里写明已看过、停上去看全名；没看过的全看完
 * 了直说。名单没点开或没哪张有事时切换行跟着名单
 * 一起收着。正落在要藏起来的卡名钮上的落点顺到它
 * 后面下一张还摆着的卡名钮，没有就落回切换钮，落
 * 点挪过去时不把页再滚一截，不丢落点。 */
function _ui407Paint() {
  var row = _ui407ById('ui407SeenRow');
  var allBtn = _ui407ById('ui407AllBtn');
  var unseenBtn = _ui407ById('ui407UnseenBtn');
  var empty = _ui407ById('ui407SeenEmpty');
  var chips = _ui407Chips();
  var counts = _ui407Counts();
  var open = _ui407ListOpen() && counts.total > 0;
  var rescueFrom = -1;
  chips.forEach(function (chip, chipIdx) {
    var k = _ui407KeyOf(chip);
    var seen = !!(k && _ui407Seen[k]);
    _ui407SetClass(chip, 'ui407Seen', seen);
    var hide = _ui407Mode === 'unseen' && seen;
    if (chip.style) chip.style.display = hide ? 'none' : '';
    if (chip.setAttribute) {
      if (hide) chip.setAttribute('aria-hidden', 'true');
      else if (chip.removeAttribute) {
        chip.removeAttribute('aria-hidden');
      }
      var fullTitle = chip.dataset
        ? String(chip.dataset.ui406CardTitle || '') : '';
      if (fullTitle) chip.setAttribute('title', fullTitle);
      var label = chip.getAttribute
        ? String(chip.getAttribute('aria-label') || '') : '';
      if (label) {
        label = label.replace('，已看过', '');
        if (seen) {
          label = label.indexOf('，你正看的就是这张') >= 0
            ? label.replace('，你正看的就是这张',
                '，已看过，你正看的就是这张')
            : label + '，已看过';
        }
        chip.setAttribute('aria-label', label);
      }
    }
    if (hide) {
      var ae = null;
      try { ae = document.activeElement; } catch (e) {}
      if (ae === chip || chip.focused) {
        rescueFrom = chipIdx;
        chip.focused = false;
      }
    }
    /* 名单重摆出的新卡名钮也留个信：点直达就算看过。
     * v4.06 那下滚动先跑（它的信留得早），这边随后记。 */
    if (chip.addEventListener &&
        !(chip.dataset && chip.dataset.ui407Note)) {
      if (chip.dataset) chip.dataset.ui407Note = '1';
      (function (c) {
        c.addEventListener('click', function () {
          _ui407NoteChip(c);
        });
      })(chip);
    }
  });
  if (rescueFrom >= 0) {
    var next = null;
    for (var ci = rescueFrom + 1; ci < chips.length; ci++) {
      if ((!chips[ci].style ||
          chips[ci].style.display !== 'none') &&
          !/ui4(10|12|14|15|16|18|19|20|22|23|24|26)Hidden/.test(chips[ci].className || '')) { /* v4.26救援认全各档藏卡 */
        next = chips[ci];
        break;
      }
    }
    var target = next || unseenBtn;
    if (target && target.focus) {
      try { target.focus({ preventScroll: true }); }
      catch (e) {
        try { target.focus(); } catch (e2) {}
      }
    }
  }
  if (!row) return;
  row.hidden = !open;
  if (row.setAttribute) {
    row.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (allBtn) {
    allBtn.textContent = '全部 ' + counts.total + ' 张';
    if (allBtn.setAttribute) {
      allBtn.setAttribute('aria-pressed',
        _ui407Mode === 'all' ? 'true' : 'false');
      allBtn.setAttribute('aria-label',
        '眼前名单里全部有事的卡都摆出来，共 ' + counts.total + ' 张' +
        (_ui407Mode === 'all' ? '，眼下看的就是这一档' : ''));
      allBtn.setAttribute('title', '眼前名单里有事的卡全摆出来');
    }
  }
  if (unseenBtn) {
    unseenBtn.textContent =
      '只看没看过的 ' + counts.unseen + ' 张';
    if (unseenBtn.setAttribute) {
      unseenBtn.setAttribute('aria-pressed',
        _ui407Mode === 'unseen' ? 'true' : 'false');
      unseenBtn.setAttribute('aria-label',
        '眼前名单里只看还没从名单点开看过的有事卡，共 ' +
        counts.unseen + ' 张' +
        (_ui407Mode === 'unseen' ? '，眼下看的就是这一档' : ''));
      unseenBtn.setAttribute('title', '看过的先收走，剩下的接着办');
    }
  }
  if (empty) {
    var showEmpty = open && _ui407Mode === 'unseen' &&
      counts.unseen === 0;
    empty.hidden = !showEmpty;
    empty.textContent = showEmpty
      ? '没看过的都看完了 · 切回全部还能再看' : '';
    if (empty.setAttribute) {
      empty.setAttribute('aria-hidden',
        showEmpty ? 'false' : 'true');
    }
  }
}
/* 切换行摆在徽标钮与名单之间、名单头上：只摆一
 * 份，不另算一张卡，名单点开第一眼就看见。没徽标
 * 名单的页不摆（v4.06 还没摆好时下一拍再来）。徽
 * 标钮、分组条与长页上谁点了都等一拍把切换行与计
 * 数对齐（名单开没开、有事张数变没变都跟得上，名
 * 单重摆出新卡名钮也补上记看过的信）；名单本身也
 * 留个信兜底，卡名钮是重摆后还没补信就被点的，顺
 * 着落点认到那枚钮一样记看过。 */
function _ui407EnsureRow() {
  try {
    var body = _ui407ById('sheetBody');
    if (body && body.addEventListener &&
        !(body.dataset && body.dataset.ui407Listen)) {
      if (body.dataset) body.dataset.ui407Listen = '1';
      body.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui407Sync(); }, 0);
        }
      });
    }
    var bar = _ui407ById('hqsplit370Bar');
    if (bar && bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui407Listen)) {
      if (bar.dataset) bar.dataset.ui407Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui407Sync(); }, 0);
        }
      });
    }
    var badge = _ui407ById('ui406BusyBadgeBtn');
    var list = _ui407ById('ui406BusyList');
    if (!badge || !list || !list.parentNode) return false;
    if (badge.addEventListener &&
        !(badge.dataset && badge.dataset.ui407Listen)) {
      if (badge.dataset) badge.dataset.ui407Listen = '1';
      badge.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui407Sync(); }, 0);
        }
      });
    }
    if (list.addEventListener &&
        !(list.dataset && list.dataset.ui407Listen)) {
      if (list.dataset) list.dataset.ui407Listen = '1';
      list.addEventListener('click', function (ev) {
        var node = ev && ev.target;
        while (node && node.parentNode !== list) {
          node = node.parentNode;
        }
        if (node) _ui407NoteChip(node, true);
      });
    }
    var row = _ui407ById('ui407SeenRow');
    if (!row) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      row = document.createElement('div');
      row.id = 'ui407SeenRow';
      row.hidden = true;
      if (row.setAttribute) {
        row.setAttribute('role', 'group');
        row.setAttribute('aria-label',
          '有事名单挑着看');
      }
      var allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.id = 'ui407AllBtn';
      if (allBtn.addEventListener) {
        allBtn.addEventListener('click', function () {
          ui407SetMode('all');
        });
      }
      var unseenBtn = document.createElement('button');
      unseenBtn.type = 'button';
      unseenBtn.id = 'ui407UnseenBtn';
      if (unseenBtn.addEventListener) {
        unseenBtn.addEventListener('click', function () {
          ui407SetMode('unseen');
        });
      }
      var empty = document.createElement('span');
      empty.id = 'ui407SeenEmpty';
      empty.hidden = true;
      row.appendChild(allBtn);
      row.appendChild(unseenBtn);
      row.appendChild(empty);
    }
    /* 切换行紧挨名单前面：分组条重摆后位置对不上了
     * 就挪回去，不摆第二份 */
    if (row.parentNode !== list.parentNode ||
        row.nextSibling !== list) {
      if (list.parentNode.insertBefore) {
        list.parentNode.insertBefore(row, list);
      } else if (list.parentNode.appendChild) {
        list.parentNode.appendChild(row);
      } else {
        return false;
      }
    }
    _ui407Paint();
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
function _ui407NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI407_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI407_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui407ById('sheetBody');
  var bar = _ui407ById('hqsplit370Bar');
  var anchor = bar;
  _ui407All('#sheetBody [id^="chain407"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset407"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui407Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui407Top) {
        if (card.style && card.style.order) {
          card.dataset.ui407Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui407Top = '1';
          if (card.style) card.style.order = '-37';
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
function _ui407Sync() {
  if (_ui407DialogOpen()) return 0;
  _ui407NewCards();
  _ui407EnsureRow();
  _ui407Paint();
  return 1;
}
function ui407Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui407ById('ui407-style');
    var cssOk = el && el.textContent === UI407_CSS;
    _ui407Sync();
    if (cssOk) return false;
    return ui407Install();
  } catch (e) { return false; }
}
var _ui407Watching = false;
function ui407Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui407ById('ui407-style');
    if (old) { old.textContent = UI407_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui407-style';
      el.textContent = UI407_CSS;
      document.head.appendChild(el);
    }
    _ui407Sync();
    if (!_ui407Watching && typeof setInterval === 'function') {
      _ui407Watching = true;
      setInterval(ui407Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui407Mount() { return ui407Install(); }
function ui407Init() { return ui407Install(); }
ui407Install();
/* ================= 总部界面改进结束 v4.07 ================= */
