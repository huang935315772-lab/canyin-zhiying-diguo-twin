/* ================= 总部界面改进（sandbox/ui427.js）v4.27 =================
 * 随 hq.js 一起走（本块在文件尾，自执行
 * ui427Install()，也可显式调 ui427Init() /
 * ui427Mount()，重复调不会摆出第二份）。只动摆法
 * 与标签，不改一笔经营数值、不落存档键：
 * 本版可见改进：只看大后年到期的——接着 v4.24 只
 * 看明年到期的、v4.26 只看后年到期的，再往后大后
 * 年才到期的长约还混在名单里：名单头再多一枚切
 * 换钮，点下去只摆卡面上明说大后年到期、三年后
 * 到期、三十六个月后到期，还有七百三十一到一千
 * 零九十五天到期这类话的，其余先收走（卡本身一
 * 张不动），钮面写清大后年到期的几张、全部共几
 * 张；再点一回全摆回来。后年到期、两年后到期、
 * 七百三十天内、一千零九十六天后、四年后到期、
 * 临近到期没说清几天的、已逾期的、大后年无到
 * 期、大后年到期为零的都不算。
 * 与既有各档（含明年、后年档）叠着用不打架：那
 * 几档收走的照样收着，这边只再收走不是大后年到
 * 期的，眼前摆的就是几档交下来的那几张，这边计
 * 数照交集对得上眼前摆着的张数；叠得一张不剩只
 * 由排最前那档说一句。眼下没哪张大后年到期、或
 * 有事的都大后年到期时，这枚钮按不动，钮面直说
 * 不用挑。挑没挑只记在这一回里，不往存档里写、
 * 不碰卡本身。切档时落点顺到还摆着的第一张，没
 * 有就落回这枚钮。名单没点开时这枚钮跟着名单头
 * 一起收着。弹层开着时不添钮不切换。钮占名单头
 * 那一行、折行摆，不浮起来压邻卡，至少 44px
 * 高；不算一张卡、分组张数不变。
 * 界面话只说游戏世界的事。 */
var UI427_CSS = [
  '#ui407SeenRow button#ui427OnlyBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui427OnlyBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui427OnlyBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  '#ui406BusyList button.ui427Hidden{display:none!important}',
  '#ui427Empty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui427Empty[hidden]{display:none!important}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

function _ui427ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui427All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui427HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui427SetClass(el, name, on) {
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
function _ui427DialogOpen() {
  var found = false;
  _ui427All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui427HasClass(el, 'hidden')) return;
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
/* 只看大后年到期的：挑没挑这一档只记在这一回里，
 * 不往存档里写。大后年到期照卡面上写的话现认：明说
 * 大后年到期、三年后到期、三十六个月后到期、还有/还
 * 剩七百三十一到一千零九十五天到期（数字与中文数都认）
 * 的算；后年/两年后到期、七百三十天内、一千零九
 * 十六天后、四年后到期、临近到期没说清几天的、已
 * 逾期到期未缴的、大后年无到期、大后年到期为零的都不
 * 算。 */
var _ui427Only = false;
function ui427Only() { return _ui427Only; }
var _UI427_CN_DIGIT = { '零': 0, '一': 1, '二': 2, '两': 2, '三': 3,
  '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
function _ui427CnNum(str) {
  var t = String(str || '');
  if (!t) return null;
  var unit = { '十': 10, '百': 100, '千': 1000 };
  var total = 0, num = null, seen = false;
  for (var i = 0; i < t.length; i++) {
    var ch = t[i];
    if (_UI427_CN_DIGIT[ch] != null) { num = _UI427_CN_DIGIT[ch]; seen = true; }
    else if (unit[ch]) {
      total += (num == null ? 1 : num) * unit[ch];
      num = null; seen = true;
    } else return null;
  }
  return seen ? total + (num || 0) : null;
}
function _ui427BigLaterYearText(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/[^，。；、\n]{0,10}?(为零|零(件|项|条|个|家|张|逾期|到期))/g, ''); /* 为零不算 */
  /* 先护住大后年，再抹掉不算的那类话：后年/两年后是
   * 上一档，四年后更远，大后年无到期、大后年到期
   * 0 件里的到期也不能算 */
  t = t.replace(/大后年/g, '\u0001');
  t = t.replace(/(后年|两年后|二十四个月后|24个月后|四年后|四十八个月后|48个月后)[^，。；、\n]{0,6}?到期/g, '');
  t = t.replace(/(已逾期|逾期未|到期未)[^，。；、\n]{0,8}/g, ''); /* 已逾期不算大后年 */
  t = t.replace(/(暂无|没有|没发现|未见|无)[^，。；、\n]{0,8}?到期/g, '');
  t = t.replace(/\u0001(内)?到期\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家|张)?\s*(\u0001)?到期/g, '');
  t = t.replace(/到期(已)?(处理完|办结|解决|续上|续期)/g, '');
  t = t.replace(/\u0001/g, '大后年');
  if (/(大后年(内)?到期|三年后到期|三十六个月后到期|36个月后到期)/.test(t)) return true;
  /* 几天内/几天后/还有几天到期：数字与中文数都认，
   * 七百三十一到一千零九十五天才算大后年，七百三
   * 十天内是后年那档、一千零九十六天后这类不算 */
  var m, re = /(\d+|[零一二两三四五六七八九十百千]+)\s*(?:天|日)(内|后)?\s*(就)?到期/g;
  while ((m = re.exec(t)) !== null) {
    var n = /^\d+$/.test(m[1]) ? +m[1] : _ui427CnNum(m[1]);
    if (n != null && n >= 731 && n <= 1095) return true;
  }
  return false;
}
function _ui427Chips() {
  var list = _ui427ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui427ChipBigLaterYear(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui427ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui427BigLaterYearText(text);
}
function ui427BigLaterYearCount() {
  return _ui427Chips().filter(_ui427ChipBigLaterYear).length;
}
/* 切换钮上的话写清大后年到期的几张、全部共几张；
 * 没哪张大后年到期、或都大后年到期时钮按不动、钮面
 * 直说不用挑。挑着那档就把不是大后年到期的收走：只添
 * 一层收着的摆法，不动它们原先的藏显与先后，只看
 * 没看过、只看最急五张收走的不会被这边摆回来，按
 * 急事排好的先后也不动；切回来只清这边添的那层。
 * 几档叠得眼前一张不剩时直说大后年到期的都收在别的
 * 档里了。名单重摆出的新卡名钮也留个信：点直达、
 * 切档之后这边随即对齐重挑。 */
function _ui427Paint() {
  var list = _ui427ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui427Note)) {
        if (chip.dataset) chip.dataset.ui427Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui427Paint(); }, 0);
          } else _ui427Paint();
        });
      }
    });
  }
  var chips = _ui427Chips();
  var total = chips.length;
  var over = chips.filter(_ui427ChipBigLaterYear);
  var m = over.length;
  if (_ui427Only && (m === 0 || m === total)) _ui427Only = false;
  chips.forEach(function (chip) {
    var hide = _ui427Only && over.indexOf(chip) < 0;
    _ui427SetClass(chip, 'ui427Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui427-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui427-hidden');
    }
  });
  var empty = _ui427ById('ui427Empty');
  if (empty) {
    var showing = over.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui427HasClass(chip, 'ui410Hidden') &&
        !_ui427HasClass(chip, 'ui412Hidden') &&
        !_ui427HasClass(chip, 'ui414Hidden') &&
        !_ui427HasClass(chip, 'ui415Hidden') &&
        !_ui427HasClass(chip, 'ui416Hidden') &&
        !_ui427HasClass(chip, 'ui418Hidden') &&
        !_ui427HasClass(chip, 'ui419Hidden') &&
        !_ui427HasClass(chip, 'ui420Hidden') &&
        !_ui427HasClass(chip, 'ui422Hidden') &&
        !_ui427HasClass(chip, 'ui423Hidden') &&
        !_ui427HasClass(chip, 'ui424Hidden') &&
        !_ui427HasClass(chip, 'ui426Hidden');
    }).length;
    var showEmpty = _ui427Only && m > 0 && showing === 0;
    /* 空态合并一句（v4.21 深查）：几档叠得一张不剩
     * 只由排最前那档说一句话，写明哪几档叠着、怎么
     * 摆回来，其余档的空态收起，不再同亮几句近义话
     * 把行撑高。亮起那一拍重写文案，读屏才播报。 */
    var _emptyOrder = [[412, '还没排上'], [414, '排上了'], [415, '已逾期'], [416, '本周到期'], [418, '本月到期'], [419, '下周到期'], [420, '下下周到期'], [422, '下月到期'], [423, '下季度到期'], [424, '明年到期'], [426, '后年到期'], [427, '大后年到期']];
    var _activeNames = [], _firstActive = 0;
    _emptyOrder.forEach(function (pair) {
      var b = _ui427ById('ui' + pair[0] + 'OnlyBtn');
      var on = pair[0] === 427 ? _ui427Only
        : !!(b && b.getAttribute &&
          b.getAttribute('aria-pressed') === 'true');
      if (on) {
        _activeNames.push(pair[1]);
        if (!_firstActive) _firstActive = pair[0];
      }
    });
    var _mineEmpty = showEmpty && _firstActive === 427;
    var _wasHidden = empty.hidden;
    empty.hidden = !_mineEmpty;
    if (_mineEmpty) {
      var _emptyMsg = _activeNames.length > 1
        ? _activeNames.join('、') +
          '这几档叠着，眼前一张都没摆着；' +
          '再点一回挑着的钮就摆回来'
        : '大后年到期的这会儿都没摆在名单里；' +
          '再点一回挑着的钮就摆回来';
      if (_wasHidden || empty.textContent !== _emptyMsg) {
        empty.textContent = '';
        empty.textContent = _emptyMsg;
      }
    }
  }
  var btn = _ui427ById('ui427OnlyBtn');
  if (!btn) return;
  var visChips = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !_ui427HasClass(chip, 'ui410Hidden') &&
      !_ui427HasClass(chip, 'ui412Hidden') &&
      !_ui427HasClass(chip, 'ui414Hidden') &&
      !_ui427HasClass(chip, 'ui415Hidden') &&
      !_ui427HasClass(chip, 'ui416Hidden') &&
      !_ui427HasClass(chip, 'ui418Hidden') &&
      !_ui427HasClass(chip, 'ui419Hidden') &&
        !_ui427HasClass(chip, 'ui420Hidden') &&
        !_ui427HasClass(chip, 'ui422Hidden') &&
        !_ui427HasClass(chip, 'ui423Hidden') &&
        !_ui427HasClass(chip, 'ui424Hidden') &&
        !_ui427HasClass(chip, 'ui426Hidden');
  });
  var visBigLaterYear = visChips.filter(_ui427ChipBigLaterYear).length;
  var showingNow = visBigLaterYear; /* 未挑也报交集眼前数，点下去对得上 */
  var few = !_ui427Only && (visChips.length === 0 ||
    visBigLaterYear === 0 || visBigLaterYear === visChips.length);
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用挑'
    : m === 0
      ? '没哪张说大后年到期 · 共 ' + total + ' 张'
      : m === total
        ? '有事的都大后年到期 · 共 ' + total + ' 张'
        : _ui427Only
          ? '大后年到期的 ' + showingNow + ' 张摆着 · 看全部 ' + total + ' 张'
          : '只看大后年到期的 ' + showingNow + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled，读屏读得到原因 */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui427Only ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用再挑大后年到期的'
      : m === 0
        ? '眼前有事的 ' + total + ' 张没哪张说大后年到期，不用再挑'
        : m === total
          ? '眼前有事的 ' + total + ' 张都大后年到期，都摆在名单里，不用再挑'
          : _ui427Only
            ? '名单里只摆大后年到期的 ' + showingNow +
              ' 张，点开把全部 ' + total + ' 张都摆回来'
            : '名单里只看大后年到期的 ' + showingNow +
              ' 张，不是大后年到期的先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要挑的'
      : _ui427Only
        ? '把全部有事的卡名都摆回来'
        : '先看大后年到期的，其余先收走');
  }
}
/* 切只看大后年到期那档：弹层开着时不切换；没哪张
 * 大后年到期、或都大后年到期时不切。切过去时正落在要收
 * 走的卡名钮上的落点顺到还摆着的第一张，没有就落
 * 回这枚钮，不丢落点、不把页再滚一截。 */
function ui427ToggleOnly() {
  if (_ui427DialogOpen()) return _ui427Only;
  var chips = _ui427Chips();
  var m = chips.filter(_ui427ChipBigLaterYear).length;
  if (m === 0 || m === chips.length) {
    _ui427Only = false;
    _ui427Paint();
    return _ui427Only;
  }
  if (!_ui427Only) {
    /* 交集为空、或眼前摆着的都合这档时按不动（钮面
     * aria-disabled 可聚焦，点了不切，免得叠出空名单
     * 或白切一档） */
    var _visNow = chips.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui427HasClass(chip, 'ui410Hidden') &&
        !_ui427HasClass(chip, 'ui412Hidden') &&
        !_ui427HasClass(chip, 'ui414Hidden') &&
        !_ui427HasClass(chip, 'ui415Hidden') &&
        !_ui427HasClass(chip, 'ui416Hidden') &&
        !_ui427HasClass(chip, 'ui418Hidden') &&
        !_ui427HasClass(chip, 'ui419Hidden') &&
        !_ui427HasClass(chip, 'ui420Hidden') &&
        !_ui427HasClass(chip, 'ui422Hidden') &&
        !_ui427HasClass(chip, 'ui423Hidden') &&
        !_ui427HasClass(chip, 'ui424Hidden') &&
        !_ui427HasClass(chip, 'ui426Hidden');
    });
    var _visMine = _visNow.filter(_ui427ChipBigLaterYear).length;
    if (_visNow.length === 0 || _visMine === 0 ||
        _visMine === _visNow.length) {
      _ui427Paint();
      return _ui427Only;
    }
  }
  _ui427Only = !_ui427Only;
  _ui427Paint();
  if (_ui427Only) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae && chips.indexOf(ae) >= 0 &&
        _ui427HasClass(ae, 'ui427Hidden')) {
      var target = null;
      chips.forEach(function (chip) {
        if (!target && !_ui427HasClass(chip, 'ui427Hidden') &&
            !_ui427HasClass(chip, 'ui412Hidden') &&
            !_ui427HasClass(chip, 'ui414Hidden') &&
            !_ui427HasClass(chip, 'ui415Hidden') &&
            !_ui427HasClass(chip, 'ui416Hidden') &&
            !_ui427HasClass(chip, 'ui418Hidden') &&
            !_ui427HasClass(chip, 'ui419Hidden') &&
        !_ui427HasClass(chip, 'ui420Hidden') &&
        !_ui427HasClass(chip, 'ui422Hidden') &&
            !_ui427HasClass(chip, 'ui423Hidden') &&
        !_ui427HasClass(chip, 'ui424Hidden') &&
        !_ui427HasClass(chip, 'ui426Hidden') &&
            !_ui427HasClass(chip, 'ui410Hidden') &&
            (!chip.style || chip.style.display !== 'none')) {
          target = chip;
        }
      });
      target = target || _ui427ById('ui427OnlyBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui427Only;
}
/* 只看大后年到期切换钮添进 v4.07 名单头那一行里、
 * 排在切换钮、清标记钮、最急钮、按急事排钮、还没
 * 排上钮、排上了钮、已逾期钮、本周到期钮、本月到期钮、下周到期钮、下下周到期钮、下月到期钮、下季度到期钮、明年到期钮、后年到期钮后面：只摆一份，不另算一张卡；那一行
 * 重摆时这枚钮仍排最后，不挤到别人前面。名单头那
 * 一行还没摆好时下一拍再添。徽标钮、名单、分组条
 * 与长页上谁点了都等一拍把这枚钮与名单对齐（名单
 * 开没开、有事张数变没变都跟得上，分组条重摆换了
 * 新的一行也补上）。 */
function _ui427EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui427ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui427Listen)) {
        if (el.dataset) el.dataset.ui427Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui427Sync(); }, 0);
          }
        });
      }
    });
    /* 名单头那一行里别的钮点了也等一拍对齐：只看没
     * 看过、最急五张、按急事排、还没排上、排上了、已逾期、本周到期、本月到期、下周到期、下下周到期、下月到期、下季度到期、明年到期、后年到期那几档切了，这边计数
     * 与「都收在别的档里了」那句话随即跟上，不靠点
     * 击往上冒。 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui411SortBtn',
      'ui412OnlyBtn', 'ui414OnlyBtn', 'ui415OnlyBtn', 'ui416OnlyBtn',
      'ui418OnlyBtn', 'ui419OnlyBtn', 'ui420OnlyBtn',
      'ui422OnlyBtn', 'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn'].forEach(function (id) {
      var el = _ui427ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui427Note)) {
        if (el.dataset) el.dataset.ui427Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui427Paint(); }, 0);
          } else _ui427Paint();
        });
      }
    });
    var row = _ui427ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui427ById('ui427OnlyBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui427OnlyBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui427ToggleOnly();
        });
      }
    }
    var empty = _ui427ById('ui427Empty');
    if (!empty && typeof document !== 'undefined' &&
        document.createElement) {
      empty = document.createElement('span');
      empty.id = 'ui427Empty';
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
        'ui426OnlyBtn', 'ui426Empty'].some(function (id) {
          var other = _ui427ById(id);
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
    _ui427Paint();
    return true;
  } catch (e) { return false; }
}
function _ui427Sync() {
  if (_ui427DialogOpen()) return 0;
  _ui427EnsureBtn();
  _ui427Paint();
  return 1;
}
function ui427Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui427ById('ui427-style');
    var cssOk = el && el.textContent === UI427_CSS;
    _ui427Sync();
    if (cssOk) return false;
    return ui427Install();
  } catch (e) { return false; }
}
var _ui427Watching = false;
function ui427Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui427ById('ui427-style');
    if (old) { old.textContent = UI427_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui427-style';
      el.textContent = UI427_CSS;
      document.head.appendChild(el);
    }
    _ui427Sync();
    if (!_ui427Watching && typeof setInterval === 'function') {
      _ui427Watching = true;
      setInterval(ui427Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui427Mount() { return ui427Install(); }
function ui427Init() { return ui427Install(); }
ui427Install();
/* ================= 总部界面改进结束 v4.27 ================= */
