/* ================= 总部界面改进（sandbox/ui428.js）v4.28 =================
 * 随 hq.js 一起走（本块在文件尾，自执行
 * ui428Install()，也可显式调 ui428Init() /
 * ui428Mount()，重复调不会摆出第二份）。只动摆法
 * 与标签，不改一笔经营数值、不落存档键：
 * 本版可见改进：只看四年后到期的——接着 v4.26 只
 * 看后年到期的、v4.27 只看大后年到期的，再往后四
 * 年后才到期的长约还混在名单里：名单头再多一枚切
 * 换钮，点下去只摆卡面上明说四年后到期、四十八个
 * 月后到期，还有一千零九十六到一千四百六十天到期
 * 这类话的，其余先收走（卡本身一张不动），钮面写
 * 清四年后到期的几张、全部共几张；再点一回全摆回
 * 来。大后年到期、三年后到期、一千零九十五天内、
 * 一千四百六十一天后、五年后到期、临近到期没说清
 * 几天的、已逾期的、四年后无到期、四年后到期为零
 * 的都不算。
 * 与既有各档（含大后年档）叠着用不打架：那
 * 几档收走的照样收着，这边只再收走不是四年后到
 * 期的，眼前摆的就是几档交下来的那几张，这边计
 * 数照交集对得上眼前摆着的张数；叠得一张不剩只
 * 由排最前那档说一句。眼下没哪张四年后到期、或
 * 有事的都四年后到期时，这枚钮按不动，钮面直说
 * 不用挑。挑没挑只记在这一回里，不往存档里写、
 * 不碰卡本身。切档时落点顺到还摆着的第一张，没
 * 有就落回这枚钮。名单没点开时这枚钮跟着名单头
 * 一起收着。弹层开着时不添钮不切换。钮占名单头
 * 那一行、折行摆，不浮起来压邻卡，至少 44px
 * 高；不算一张卡、分组张数不变。
 * 界面话只说游戏世界的事。 */
var UI428_CSS = [
  /* v4.29 深查：弹层宽随视口、启动屏盖满、顶栏不截断 */
  '#sheet{width:min(1380px,96vw)!important;max-width:96vw!important;' +
    'height:min(840px,92dvh)!important;max-height:92dvh!important}',
  '#twin-start-screen{inset:0!important;width:auto!important;' +
    'height:auto!important;max-width:none!important;max-height:none!important}',
  '@media (max-width:1500px){#top{gap:7px!important;padding:0 9px!important}' +
    '.tstat{padding:4px 8px!important}.tstat .v{font-size:14px!important}' +
    '.tchip{font-size:11.5px!important;padding:5px 8px!important}' +
    '.brand .bs{display:none!important}}',
  '#ui407SeenRow button#ui428OnlyBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui428OnlyBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui428OnlyBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  '#ui406BusyList button.ui428Hidden{display:none!important}',
  '#ui428Empty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui428Empty[hidden]{display:none!important}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

function _ui428ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui428All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui428HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui428SetClass(el, name, on) {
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
function _ui428DialogOpen() {
  var found = false;
  _ui428All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui428HasClass(el, 'hidden')) return;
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
/* 只看四年后到期的：挑没挑这一档只记在这一回里，
 * 不往存档里写。四年后到期照卡面上写的话现认：明说
 * 四年后到期、四十八个月后到期、还有/还剩一千零九
 * 十六到一千四百六十天到期（数字与中文数都认）的算；
 * 大后年/三年后到期、一千零九十五天内、一千四百六
 * 十一天后、五年后到期、临近到期没说清几天的、已逾
 * 期到期未缴的、四年后无到期、四年后到期为零的都不
 * 算。 */
var _ui428Only = false;
function ui428Only() { return _ui428Only; }
var _UI428_CN_DIGIT = { '零': 0, '一': 1, '二': 2, '两': 2, '三': 3,
  '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
function _ui428CnNum(str) {
  var t = String(str || '');
  if (!t) return null;
  var unit = { '十': 10, '百': 100, '千': 1000 };
  var total = 0, num = null, seen = false;
  for (var i = 0; i < t.length; i++) {
    var ch = t[i];
    if (_UI428_CN_DIGIT[ch] != null) { num = _UI428_CN_DIGIT[ch]; seen = true; }
    else if (unit[ch]) {
      total += (num == null ? 1 : num) * unit[ch];
      num = null; seen = true;
    } else return null;
  }
  return seen ? total + (num || 0) : null;
}
function _ui428FourYearText(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/[^，。；、\n]{0,10}?(为零|零(件|项|条|个|家|张|逾期|到期))/g, ''); /* 为零不算 */
  /* 先抹掉不算的那类话：大后年/三年后是上一档，
   * 五年后更远，四年后无到期、四年后到期 0 件里的
   * 到期也不能算 */
  t = t.replace(/(大后年|三年后|三十六个月后|36个月后|五年后|六十个月后|60个月后|后年|两年后|二十四个月后|24个月后)[^，。；、\n]{0,6}?到期/g, '');
  t = t.replace(/(已逾期|逾期未|到期未)[^，。；、\n]{0,8}/g, ''); /* 已逾期不算四年后 */
  t = t.replace(/(暂无|没有|没发现|未见|无)[^，。；、\n]{0,8}?到期/g, '');
  t = t.replace(/四年后到期\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家|张)?\s*四年后到期/g, '');
  t = t.replace(/到期(已)?(处理完|办结|解决|续上|续期)/g, '');
  if (/(四年后到期|四十八个月后到期|48个月后到期)/.test(t)) return true;
  /* 几天内/几天后/还有几天到期：数字与中文数都认，
   * 一千零九十六到一千四百六十天才算四年后，一千零
   * 九十五天内是大后年那档、一千四百六十一天后不算 */
  var m, re = /(\d+|[零一二两三四五六七八九十百千]+)\s*(?:天|日)(内|后)?\s*(就)?到期/g;
  while ((m = re.exec(t)) !== null) {
    var n = /^\d+$/.test(m[1]) ? +m[1] : _ui428CnNum(m[1]);
    if (n != null && n >= 1096 && n <= 1460) return true;
  }
  return false;
}
function _ui428Chips() {
  var list = _ui428ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui428ChipFourYear(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui428ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui428FourYearText(text);
}
function ui428FourYearCount() {
  return _ui428Chips().filter(_ui428ChipFourYear).length;
}
/* 切换钮上的话写清四年后到期的几张、全部共几张；
 * 没哪张四年后到期、或都四年后到期时钮按不动、钮面
 * 直说不用挑。挑着那档就把不是四年后到期的收走：只添
 * 一层收着的摆法，不动它们原先的藏显与先后，只看
 * 没看过、只看最急五张收走的不会被这边摆回来，按
 * 急事排好的先后也不动；切回来只清这边添的那层。
 * 几档叠得眼前一张不剩时直说四年后到期的都收在别的
 * 档里了。名单重摆出的新卡名钮也留个信：点直达、
 * 切档之后这边随即对齐重挑。 */
function _ui428Paint() {
  var list = _ui428ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui428Note)) {
        if (chip.dataset) chip.dataset.ui428Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui428Paint(); }, 0);
          } else _ui428Paint();
        });
      }
    });
  }
  var chips = _ui428Chips();
  var total = chips.length;
  var over = chips.filter(_ui428ChipFourYear);
  var m = over.length;
  if (_ui428Only && (m === 0 || m === total)) _ui428Only = false;
  chips.forEach(function (chip) {
    var hide = _ui428Only && over.indexOf(chip) < 0;
    _ui428SetClass(chip, 'ui428Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui428-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui428-hidden');
    }
  });
  var empty = _ui428ById('ui428Empty');
  if (empty) {
    var showing = over.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui428HasClass(chip, 'ui410Hidden') &&
        !_ui428HasClass(chip, 'ui412Hidden') &&
        !_ui428HasClass(chip, 'ui414Hidden') &&
        !_ui428HasClass(chip, 'ui415Hidden') &&
        !_ui428HasClass(chip, 'ui416Hidden') &&
        !_ui428HasClass(chip, 'ui418Hidden') &&
        !_ui428HasClass(chip, 'ui419Hidden') &&
        !_ui428HasClass(chip, 'ui420Hidden') &&
        !_ui428HasClass(chip, 'ui422Hidden') &&
        !_ui428HasClass(chip, 'ui423Hidden') &&
        !_ui428HasClass(chip, 'ui424Hidden') &&
        !_ui428HasClass(chip, 'ui426Hidden') &&
        !_ui428HasClass(chip, 'ui427Hidden');
    }).length;
    var showEmpty = _ui428Only && m > 0 && showing === 0;
    /* 空态合并一句（v4.21 深查）：几档叠得一张不剩
     * 只由排最前那档说一句话，写明哪几档叠着、怎么
     * 摆回来，其余档的空态收起，不再同亮几句近义话
     * 把行撑高。亮起那一拍重写文案，读屏才播报。 */
    var _emptyOrder = [[412, '还没排上'], [414, '排上了'], [415, '已逾期'], [416, '本周到期'], [418, '本月到期'], [419, '下周到期'], [420, '下下周到期'], [422, '下月到期'], [423, '下季度到期'], [424, '明年到期'], [426, '后年到期'], [427, '大后年到期'], [428, '四年后到期']];
    var _activeNames = [], _firstActive = 0;
    _emptyOrder.forEach(function (pair) {
      var b = _ui428ById('ui' + pair[0] + 'OnlyBtn');
      var on = pair[0] === 428 ? _ui428Only
        : !!(b && b.getAttribute &&
          b.getAttribute('aria-pressed') === 'true');
      if (on) {
        _activeNames.push(pair[1]);
        if (!_firstActive) _firstActive = pair[0];
      }
    });
    var _mineEmpty = showEmpty && _firstActive === 428;
    var _wasHidden = empty.hidden;
    empty.hidden = !_mineEmpty;
    if (_mineEmpty) {
      var _emptyMsg = _activeNames.length > 1
        ? _activeNames.join('、') +
          '这几档叠着，眼前一张都没摆着；' +
          '再点一回挑着的钮就摆回来'
        : '四年后到期的这会儿都没摆在名单里；' +
          '再点一回挑着的钮就摆回来';
      if (_wasHidden || empty.textContent !== _emptyMsg) {
        empty.textContent = '';
        empty.textContent = _emptyMsg;
      }
    }
  }
  var btn = _ui428ById('ui428OnlyBtn');
  if (!btn) return;
  var visChips = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !_ui428HasClass(chip, 'ui410Hidden') &&
      !_ui428HasClass(chip, 'ui412Hidden') &&
      !_ui428HasClass(chip, 'ui414Hidden') &&
      !_ui428HasClass(chip, 'ui415Hidden') &&
      !_ui428HasClass(chip, 'ui416Hidden') &&
      !_ui428HasClass(chip, 'ui418Hidden') &&
      !_ui428HasClass(chip, 'ui419Hidden') &&
        !_ui428HasClass(chip, 'ui420Hidden') &&
        !_ui428HasClass(chip, 'ui422Hidden') &&
        !_ui428HasClass(chip, 'ui423Hidden') &&
        !_ui428HasClass(chip, 'ui424Hidden') &&
        !_ui428HasClass(chip, 'ui426Hidden') &&
        !_ui428HasClass(chip, 'ui427Hidden');
  });
  var visFourYear = visChips.filter(_ui428ChipFourYear).length;
  var showingNow = visFourYear; /* 未挑也报交集眼前数，点下去对得上 */
  var few = !_ui428Only && (visChips.length === 0 ||
    visFourYear === 0 || visFourYear === visChips.length);
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用挑'
    : m === 0
      ? '没哪张说四年后到期 · 共 ' + total + ' 张'
      : m === total
        ? '有事的都四年后到期 · 共 ' + total + ' 张'
        : _ui428Only
          ? '四年后到期的 ' + showingNow + ' 张摆着 · 看全部 ' + total + ' 张'
          : '只看四年后到期的 ' + showingNow + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled，读屏读得到原因 */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui428Only ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用再挑四年后到期的'
      : m === 0
        ? '眼前有事的 ' + total + ' 张没哪张说四年后到期，不用再挑'
        : m === total
          ? '眼前有事的 ' + total + ' 张都四年后到期，都摆在名单里，不用再挑'
          : _ui428Only
            ? '名单里只摆四年后到期的 ' + showingNow +
              ' 张，点开把全部 ' + total + ' 张都摆回来'
            : '名单里只看四年后到期的 ' + showingNow +
              ' 张，不是四年后到期的先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要挑的'
      : _ui428Only
        ? '把全部有事的卡名都摆回来'
        : '先看四年后到期的，其余先收走');
  }
}
/* 切只看四年后到期那档：弹层开着时不切换；没哪张
 * 四年后到期、或都四年后到期时不切。切过去时正落在要收
 * 走的卡名钮上的落点顺到还摆着的第一张，没有就落
 * 回这枚钮，不丢落点、不把页再滚一截。 */
function ui428ToggleOnly() {
  if (_ui428DialogOpen()) return _ui428Only;
  var chips = _ui428Chips();
  var m = chips.filter(_ui428ChipFourYear).length;
  if (m === 0 || m === chips.length) {
    _ui428Only = false;
    _ui428Paint();
    return _ui428Only;
  }
  if (!_ui428Only) {
    /* 交集为空、或眼前摆着的都合这档时按不动（钮面
     * aria-disabled 可聚焦，点了不切，免得叠出空名单
     * 或白切一档） */
    var _visNow = chips.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui428HasClass(chip, 'ui410Hidden') &&
        !_ui428HasClass(chip, 'ui412Hidden') &&
        !_ui428HasClass(chip, 'ui414Hidden') &&
        !_ui428HasClass(chip, 'ui415Hidden') &&
        !_ui428HasClass(chip, 'ui416Hidden') &&
        !_ui428HasClass(chip, 'ui418Hidden') &&
        !_ui428HasClass(chip, 'ui419Hidden') &&
        !_ui428HasClass(chip, 'ui420Hidden') &&
        !_ui428HasClass(chip, 'ui422Hidden') &&
        !_ui428HasClass(chip, 'ui423Hidden') &&
        !_ui428HasClass(chip, 'ui424Hidden') &&
        !_ui428HasClass(chip, 'ui426Hidden') &&
        !_ui428HasClass(chip, 'ui427Hidden');
    });
    var _visMine = _visNow.filter(_ui428ChipFourYear).length;
    if (_visNow.length === 0 || _visMine === 0 ||
        _visMine === _visNow.length) {
      _ui428Paint();
      return _ui428Only;
    }
  }
  _ui428Only = !_ui428Only;
  _ui428Paint();
  if (_ui428Only) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae && chips.indexOf(ae) >= 0 &&
        _ui428HasClass(ae, 'ui428Hidden')) {
      var target = null;
      chips.forEach(function (chip) {
        if (!target && !_ui428HasClass(chip, 'ui428Hidden') &&
            !_ui428HasClass(chip, 'ui412Hidden') &&
            !_ui428HasClass(chip, 'ui414Hidden') &&
            !_ui428HasClass(chip, 'ui415Hidden') &&
            !_ui428HasClass(chip, 'ui416Hidden') &&
            !_ui428HasClass(chip, 'ui418Hidden') &&
            !_ui428HasClass(chip, 'ui419Hidden') &&
        !_ui428HasClass(chip, 'ui420Hidden') &&
        !_ui428HasClass(chip, 'ui422Hidden') &&
            !_ui428HasClass(chip, 'ui423Hidden') &&
        !_ui428HasClass(chip, 'ui424Hidden') &&
        !_ui428HasClass(chip, 'ui426Hidden') &&
        !_ui428HasClass(chip, 'ui427Hidden') &&
            !_ui428HasClass(chip, 'ui410Hidden') &&
            (!chip.style || chip.style.display !== 'none')) {
          target = chip;
        }
      });
      target = target || _ui428ById('ui428OnlyBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui428Only;
}
/* 只看四年后到期切换钮添进 v4.07 名单头那一行里、
 * 排在切换钮、清标记钮、最急钮、按急事排钮、还没
 * 排上钮、排上了钮、已逾期钮、本周到期钮、本月到期钮、下周到期钮、下下周到期钮、下月到期钮、下季度到期钮、明年到期钮、后年到期钮、大后年到期钮后面：只摆一份，不另算一张卡；那一行
 * 重摆时这枚钮仍排最后，不挤到别人前面。名单头那
 * 一行还没摆好时下一拍再添。徽标钮、名单、分组条
 * 与长页上谁点了都等一拍把这枚钮与名单对齐（名单
 * 开没开、有事张数变没变都跟得上，分组条重摆换了
 * 新的一行也补上）。 */
function _ui428EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui428ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui428Listen)) {
        if (el.dataset) el.dataset.ui428Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui428Sync(); }, 0);
          }
        });
      }
    });
    /* 名单头那一行里别的钮点了也等一拍对齐：只看没
     * 看过、最急五张、按急事排、还没排上、排上了、已逾期、本周到期、本月到期、下周到期、下下周到期、下月到期、下季度到期、明年到期、后年到期、大后年到期那几档切了，这边计数
     * 与「都收在别的档里了」那句话随即跟上，不靠点
     * 击往上冒。 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui411SortBtn',
      'ui412OnlyBtn', 'ui414OnlyBtn', 'ui415OnlyBtn', 'ui416OnlyBtn',
      'ui418OnlyBtn', 'ui419OnlyBtn', 'ui420OnlyBtn',
      'ui422OnlyBtn', 'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn',
      'ui427OnlyBtn'].forEach(function (id) {
      var el = _ui428ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui428Note)) {
        if (el.dataset) el.dataset.ui428Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui428Paint(); }, 0);
          } else _ui428Paint();
        });
      }
    });
    var row = _ui428ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui428ById('ui428OnlyBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui428OnlyBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui428ToggleOnly();
        });
      }
    }
    var empty = _ui428ById('ui428Empty');
    if (!empty && typeof document !== 'undefined' &&
        document.createElement) {
      empty = document.createElement('span');
      empty.id = 'ui428Empty';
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
        'ui420OnlyBtn', 'ui420Empty',
        'ui422OnlyBtn', 'ui422Empty',
        'ui423OnlyBtn', 'ui423Empty',
        'ui424OnlyBtn', 'ui424Empty',
        'ui426OnlyBtn', 'ui426Empty',
        'ui427OnlyBtn', 'ui427Empty'].some(function (id) {
          var other = _ui428ById(id);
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
    _ui428Paint();
    return true;
  } catch (e) { return false; }
}
function _ui428Sync() {
  if (_ui428DialogOpen()) return 0;
  _ui428EnsureBtn();
  _ui428Paint();
  return 1;
}
function ui428Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui428ById('ui428-style');
    var cssOk = el && el.textContent === UI428_CSS;
    _ui428Sync();
    if (cssOk) return false;
    return ui428Install();
  } catch (e) { return false; }
}
var _ui428Watching = false;
function ui428Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui428ById('ui428-style');
    if (old) { old.textContent = UI428_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui428-style';
      el.textContent = UI428_CSS;
      document.head.appendChild(el);
    }
    _ui428Sync();
    if (!_ui428Watching && typeof setInterval === 'function') {
      _ui428Watching = true;
      setInterval(ui428Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui428Mount() { return ui428Install(); }
function ui428Init() { return ui428Install(); }
ui428Install();
/* ================= 总部界面改进结束 v4.28 ================= */
