/* ================= 总部界面改进（sandbox/ui452.js）v4.52 =================
 * 随 hq.js 一起走（本块在文件尾、排在 ui451 块之后，
 * 自执行 ui452Install()，也可显式调 ui452Init() /
 * ui452Mount()，重复调不会摆出第二份）。只动摆法
 * 与标签，不改一笔经营数值、不落存档键：
 * 本版可见改进：只看二十一到二十二年内到期的——接着
 * v4.51 只看二十到二十一年内到期的，再往后二十三年
 * 后才到期的长约还混在名单里：名单头再多一枚切换
 * 钮，点下去只摆卡面上明说二十二年后到期、二百六
 * 十四个月后到期，还有七千六百六十六到八千零三
 * 十天到期这类话的，其余先收走（卡本身一张不
 * 动），钮面写清二十二年后到期的几张、全部共几
 * 张；再点一回全摆回来。
 * 档位接续上一档不重叠不漏段：上一档收二十一年后/
 * 二百五十二个月后/七千三百零一到七千六百六十五
 * 天，本档收二十二年后/二百六十四个月后/七千六
 * 百六十六到八千零三十天。二十一年后到期、二百五
 * 十二个月后到期、七千六百六十五天内、八千零三
 * 十一天后、二十三年后到期、临近到期没说清几天的、
 * 已逾期的、二十二年后无到期、二十二年后到期为零
 * 的都不算。
 * 与既有各档（含二十到二十一年内档）叠着用不打架：
 * 那几档收走的照样收着（旧档回补认 ui446Hidden/
 * ui447Hidden/ui448Hidden/ui450Hidden/ui451Hidden），这边只再
 * 收走不是二十二年后到期的，眼前摆的就是几档交
 * 下来的那几张，这边计数照交集对得上眼前摆着的
 * 张数；叠得一张不剩只由排最前那档说一句。眼下
 * 没哪张二十二年后到期、或有事的都二十二年后到
 * 期时，这枚钮按不动，钮面直说不用挑。挑没挑只
 * 记在这一回里，不往存档里写、不碰卡本身。
 * 切档时落点顺到还摆着的第一张，没有就落回这枚
 * 钮。名单没点开时这枚钮跟着名单头一起收着。弹
 * 层开着时不添钮不切换。钮占名单头那一行、折行
 * 摆，不浮起来压邻卡，至少 44px 高；不算一张
 * 卡、分组张数不变。
 * 界面话只写游戏世界的事。
 * 集成（集成组）：拼入顺序排在 ui451.js 之后（随
 * hq.js 尾部），自执行 ui452Install()，也可显式调
 * ui452Mount()/ui452Init()，重复调不摆第二份；无
 * 存档键、无读档接线。 */
var UI452_CSS = [
  '#ui407SeenRow button#ui452OnlyBtn{min-width:44px;' +
    'min-height:44px;border-style:dotted}',
  '#ui407SeenRow button#ui452OnlyBtn[aria-disabled="true"]{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui452OnlyBtn[aria-disabled="true"]:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  '#ui406BusyList button.ui452Hidden{display:none!important}',
  '#ui452Empty{flex:0 1 auto;max-width:100%;' +
    'box-sizing:border-box;padding:8px 4px;font-weight:700;' +
    'font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;color:#F7E8C8}',
  '#ui452Empty[hidden]{display:none!important}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
  /* v4.45深查摆法：底卡底行整行露——底栏行加高、末行
   * 留白收回屏内，不贴卡底边半截。 */
  '#twin{grid-template-rows:58px minmax(0,1fr) 204px 32px!important}',
  '#bottom .bcard{padding-bottom:16px!important;' +
    'scroll-padding-bottom:16px!important}',
  '#bottom .bcard>*:last-child{margin-bottom:10px!important}',
  '#bottom .kpi3{padding:5px 8px 4px!important}',
  /* 左导航只占中间行，下半不被底卡遮住，里面自己滚。 */
  '#rail{grid-row:2!important;min-height:0!important;' +
    'max-height:100%!important;overflow-y:auto!important;' +
    'overflow-x:hidden!important;scroll-padding-bottom:24px}',
  /* 顶栏 1440 档：收紧间距字号、副标先让位，数据不省略。 */
  '@media (max-width:1500px){#top{gap:6px!important;' +
    'padding:0 8px!important}' +
    '#top .brand .bm,#top .brand .bs{display:none!important}' +
    '#top .tstat{padding:4px 7px!important;gap:5px!important}' +
    '#top .tstat .v{font-size:13.5px!important}' +
    '#top .tstat .l{font-size:9.5px!important}' +
    '#top .tchip{font-size:11px!important;padding:4px 7px!important}' +
    '#top #stCashCard{min-width:0!important}' +
    '#top #stStoreCard{min-width:0!important}' +
    '#immPrestige{display:none!important}}',
  /* 徽标名单筛选钮三十来枚占满首屏：按不动的默认折叠，
   * 只摆有事能点的；正挑着的那枚照摆。 */
  '#ui407SeenRow button[aria-disabled="true"]:not([aria-pressed="true"]){display:none!important}',
].join('\n');

function _ui452ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui452All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui452HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui452SetClass(el, name, on) {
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
function _ui452DialogOpen() {
  var found = false;
  _ui452All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui452HasClass(el, 'hidden')) return;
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
/* 只看二十一到二十二年内到期的：挑没挑这一档只记在这一回里，
 * 不往存档里写。二十二年后到期照卡面上写的话现认：明说
 * 二十二年后到期、二百六十四个月后到期、还有/还剩七千
 * 六百六十六到八千零三十天到期（数字与中文数都
 * 认）的算；二十一年后/二百五十二个月后到期、七千
 * 六百六十五天内、八千零三十一天后、二十三年后到期、临
 * 近到期没说清几天的、已逾期到期未缴的、二十二年后无
 * 到期、二十二年后到期为零的都不算。 */
var _ui452Only = false;
function ui452Only() { return _ui452Only; }
var _UI452_CN_DIGIT = { '零': 0, '一': 1, '二': 2, '两': 2, '三': 3,
  '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
function _ui452CnNum(str) {
  var t = String(str || '');
  if (!t) return null;
  var unit = { '十': 10, '百': 100, '千': 1000 };
  var total = 0, num = null, seen = false;
  for (var i = 0; i < t.length; i++) {
    var ch = t[i];
    if (_UI452_CN_DIGIT[ch] != null) { num = _UI452_CN_DIGIT[ch]; seen = true; }
    else if (unit[ch]) {
      total += (num == null ? 1 : num) * unit[ch];
      num = null; seen = true;
    } else return null;
  }
  return seen ? total + (num || 0) : null;
}
function _ui452TwentyTwoYearText(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/[^，。；、\n]{0,10}?(为零|零(件|项|条|个|家|张|逾期|到期))/g, ''); /* 为零不算 */
  /* 先抹掉不算的那类话：二十一年后/二百五十二个月后是
   * 上一档，二十三年后更远，二十二年后无到期、二十二年后
   * 到期 0 件里的到期也不能算 */
  t = t.replace(/(二十年后|二百四十个月后|240个月后|十九年后|二百二十八个月后|228个月后|十八年后|二百一十六个月后|216个月后|十七年后|二百零四个月后|204个月后|十六年后|一百九十二个月后|192个月后|十五年后|一百八十个月后|180个月后|十四年后|一百六十八个月后|168个月后|(?<!二)十三年后|一百五十六个月后|156个月后|(?<!二)十二年后|一百四十四个月后|144个月后|二十一年后|二百五十二个月后|252个月后|二十三年后|二百七十六个月后|276个月后|(?<!二)十一年后|一百三十二个月后|132个月后|(?<!二)十年后|一百二十个月后|120个月后|(?<!十)九年后|一百零八个月后|108个月后|(?<!十)八年后|九十六个月后|96个月后|(?<!十)七年后|八十四个月后|84个月后|(?<!十)六年后|七十二个月后|72个月后|(?<!十)五年后|六十个月后|60个月后|大后年|(?<!十)三年后|三十六个月后|36个月后|(?<!十)四年后|四十八个月后|48个月后|后年|两年后|二十四个月后|24个月后)[^，。；、\n]{0,6}?到期/g, '');
  t = t.replace(/(已逾期|逾期未|到期未)[^，。；、\n]{0,8}/g, ''); /* 已逾期不算二十二年后 */
  t = t.replace(/(暂无|没有|没发现|未见|无)[^，。；、\n]{0,8}?到期/g, '');
  t = t.replace(/二十二年后到期\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家|张)?\s*二十二年后到期/g, '');
  t = t.replace(/到期(已)?(处理完|办结|解决|续上|续期)/g, '');
  if (/(二十二年后到期|二百六十四个月后到期|264个月后到期)/.test(t)) return true;
  /* 几天内/几天后/还有几天到期：数字与中文数都认，
   * 七千六百六十六到八千零三十天才算二十二年后，
   * 七千六百六十五天内是二十一年后那档、八千零三十一
   * 天后不算 */
  var m, re = /(\d+|[零一二两三四五六七八九十百千]+)\s*(?:天|日)(内|后)?\s*(就)?到期/g;
  while ((m = re.exec(t)) !== null) {
    var n = /^\d+$/.test(m[1]) ? +m[1] : _ui452CnNum(m[1]);
    if (n != null && n >= 7666 && n <= 8030) return true;
  }
  return false;
}
function _ui452Chips() {
  var list = _ui452ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui452ChipTwentyTwoYear(chip) {
  var d = (chip && chip.dataset) || {};
  var card = d.ui406CardId ? _ui452ById(String(d.ui406CardId)) : null;
  var text = card ? String(card.textContent || '')
    : String((chip && chip.textContent) || '');
  return _ui452TwentyTwoYearText(text);
}
function ui452TwentyTwoYearCount() {
  return _ui452Chips().filter(_ui452ChipTwentyTwoYear).length;
}
/* 切换钮上的话写清二十二年后到期的几张、全部共几张；
 * 没哪张二十二年后到期、或都二十二年后到期时钮按不动、钮面
 * 直说不用挑。挑着那档就把不是二十二年后到期的收走：只添
 * 一层收着的摆法，不动它们原先的藏显与先后，只看
 * 没看过、只看最急五张收走的不会被这边摆回来，按
 * 急事排好的先后也不动；切回来只清这边添的那层。
 * 几档叠得眼前一张不剩时直说二十二年后到期的都收在别的
 * 档里了。名单重摆出的新卡名钮也留个信：点直达、
 * 切档之后这边随即对齐重挑。 */
function _ui452Paint() {
  var list = _ui452ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui452Note)) {
        if (chip.dataset) chip.dataset.ui452Note = '1';
        chip.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui452Paint(); }, 0);
          } else _ui452Paint();
        });
      }
    });
  }
  var chips = _ui452Chips();
  var total = chips.length;
  var over = chips.filter(_ui452ChipTwentyTwoYear);
  var m = over.length;
  if (_ui452Only && (m === 0 || m === total)) _ui452Only = false;
  chips.forEach(function (chip) {
    var hide = _ui452Only && over.indexOf(chip) < 0;
    _ui452SetClass(chip, 'ui452Hidden', hide);
    if (chip.setAttribute && hide) {
      chip.setAttribute('data-ui452-hidden', '1');
    } else if (chip.removeAttribute) {
      chip.removeAttribute('data-ui452-hidden');
    }
  });
  var empty = _ui452ById('ui452Empty');
  if (empty) {
    var showing = over.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui452HasClass(chip, 'ui410Hidden') &&
        !_ui452HasClass(chip, 'ui412Hidden') &&
        !_ui452HasClass(chip, 'ui414Hidden') &&
        !_ui452HasClass(chip, 'ui415Hidden') &&
        !_ui452HasClass(chip, 'ui416Hidden') &&
        !_ui452HasClass(chip, 'ui418Hidden') &&
        !_ui452HasClass(chip, 'ui419Hidden') &&
        !_ui452HasClass(chip, 'ui420Hidden') &&
        !_ui452HasClass(chip, 'ui422Hidden') &&
        !_ui452HasClass(chip, 'ui423Hidden') &&
        !_ui452HasClass(chip, 'ui424Hidden') &&
        !_ui452HasClass(chip, 'ui426Hidden') &&
        !_ui452HasClass(chip, 'ui427Hidden') &&
        !_ui452HasClass(chip, 'ui428Hidden') &&
        !_ui452HasClass(chip, 'ui430Hidden') &&
        !_ui452HasClass(chip, 'ui431Hidden') &&
        !_ui452HasClass(chip, 'ui432Hidden') &&
        !_ui452HasClass(chip, 'ui434Hidden') &&
        !_ui452HasClass(chip, 'ui435Hidden') &&
        !_ui452HasClass(chip, 'ui436Hidden') &&
        !_ui452HasClass(chip, 'ui438Hidden') &&
        !_ui452HasClass(chip, 'ui439Hidden') &&
        !_ui452HasClass(chip, 'ui440Hidden') &&
        !_ui452HasClass(chip, 'ui442Hidden') &&
        !_ui452HasClass(chip, 'ui443Hidden') &&
        !_ui452HasClass(chip, 'ui444Hidden') &&
        !_ui452HasClass(chip, 'ui446Hidden') &&
        !_ui452HasClass(chip, 'ui447Hidden') &&
        !_ui452HasClass(chip, 'ui448Hidden') &&
        !_ui452HasClass(chip, 'ui450Hidden') &&
        !_ui452HasClass(chip, 'ui451Hidden');
    }).length;
    var showEmpty = _ui452Only && m > 0 && showing === 0;
    /* 空态合并一句（v4.21 深查）：几档叠得一张不剩
     * 只由排最前那档说一句话，写明哪几档叠着、怎么
     * 摆回来，其余档的空态收起，不再同亮几句近义话
     * 把行撑高。亮起那一拍重写文案，读屏才播报。 */
    var _emptyOrder = [[412, '还没排上'], [414, '排上了'], [415, '已逾期'], [416, '本周到期'], [418, '本月到期'], [419, '下周到期'], [420, '下下周到期'], [422, '下月到期'], [423, '下季度到期'], [424, '明年到期'], [426, '后年到期'], [427, '大后年到期'], [428, '四年后到期'], [430, '五年后到期'], [431, '六年后到期'], [432, '七年后到期'], [434, '七到八年内到期'], [435, '八到九年内到期'], [436, '九到十年内到期'], [438, '十一年后到期'], [439, '十二年后到期'], [440, '十三年后到期'], [442, '十四年后到期'], [443, '十五年后到期'], [444, '十六年后到期'], [446, '十七年后到期'], [447, '十八年后到期'], [448, '二十年后到期'], [450, '二十年后到期'], [451, '二十一年后到期'], [452, '二十二年后到期']];
    var _activeNames = [], _firstActive = 0;
    _emptyOrder.forEach(function (pair) {
      var b = _ui452ById('ui' + pair[0] + 'OnlyBtn');
      var on = pair[0] === 452 ? _ui452Only
        : !!(b && b.getAttribute &&
          b.getAttribute('aria-pressed') === 'true');
      if (on) {
        _activeNames.push(pair[1]);
        if (!_firstActive) _firstActive = pair[0];
      }
    });
    var _mineEmpty = showEmpty && _firstActive === 452;
    var _wasHidden = empty.hidden;
    empty.hidden = !_mineEmpty;
    if (_mineEmpty) {
      var _emptyMsg = _activeNames.length > 1
        ? _activeNames.join('、') +
          '这几档叠着，眼前一张都没摆着；' +
          '再点一回挑着的钮就摆回来'
        : '二十二年后到期的这会儿都没摆在名单里；' +
          '再点一回挑着的钮就摆回来';
      if (_wasHidden || empty.textContent !== _emptyMsg) {
        empty.textContent = '';
        empty.textContent = _emptyMsg;
      }
    }
  }
  var btn = _ui452ById('ui452OnlyBtn');
  if (!btn) return;
  var visChips = chips.filter(function (chip) {
    return (!chip.style || chip.style.display !== 'none') &&
      !_ui452HasClass(chip, 'ui410Hidden') &&
      !_ui452HasClass(chip, 'ui412Hidden') &&
      !_ui452HasClass(chip, 'ui414Hidden') &&
      !_ui452HasClass(chip, 'ui415Hidden') &&
      !_ui452HasClass(chip, 'ui416Hidden') &&
      !_ui452HasClass(chip, 'ui418Hidden') &&
      !_ui452HasClass(chip, 'ui419Hidden') &&
        !_ui452HasClass(chip, 'ui420Hidden') &&
        !_ui452HasClass(chip, 'ui422Hidden') &&
        !_ui452HasClass(chip, 'ui423Hidden') &&
        !_ui452HasClass(chip, 'ui424Hidden') &&
        !_ui452HasClass(chip, 'ui426Hidden') &&
        !_ui452HasClass(chip, 'ui427Hidden') &&
        !_ui452HasClass(chip, 'ui428Hidden') &&
        !_ui452HasClass(chip, 'ui430Hidden') &&
        !_ui452HasClass(chip, 'ui431Hidden') &&
        !_ui452HasClass(chip, 'ui432Hidden') &&
      !_ui452HasClass(chip, 'ui434Hidden') &&
        !_ui452HasClass(chip, 'ui435Hidden') &&
        !_ui452HasClass(chip, 'ui436Hidden') &&
        !_ui452HasClass(chip, 'ui438Hidden') &&
        !_ui452HasClass(chip, 'ui439Hidden') &&
        !_ui452HasClass(chip, 'ui440Hidden') &&
        !_ui452HasClass(chip, 'ui442Hidden') &&
        !_ui452HasClass(chip, 'ui443Hidden') &&
        !_ui452HasClass(chip, 'ui444Hidden') &&
        !_ui452HasClass(chip, 'ui446Hidden') &&
        !_ui452HasClass(chip, 'ui447Hidden') &&
        !_ui452HasClass(chip, 'ui448Hidden') &&
        !_ui452HasClass(chip, 'ui450Hidden') &&
        !_ui452HasClass(chip, 'ui451Hidden');
  });
  var visTwentyTwoYear = visChips.filter(_ui452ChipTwentyTwoYear).length;
  var showingNow = visTwentyTwoYear; /* 未挑也报交集眼前数，点下去对得上 */
  var few = !_ui452Only && (visChips.length === 0 ||
    visTwentyTwoYear === 0 || visTwentyTwoYear === visChips.length);
  btn.textContent = total === 0
    ? '眼前没哪张有事，不用挑'
    : m === 0
      ? '没哪张说二十二年后到期 · 共 ' + total + ' 张'
      : m === total
        ? '有事的都二十二年后到期 · 共 ' + total + ' 张'
        : _ui452Only
          ? '二十二年后到期的 ' + showingNow + ' 张摆着 · 看全部 ' + total + ' 张'
          : '只看二十一到二十二年内到期的 ' + showingNow + ' 张 · 共 ' + total + ' 张';
  btn.disabled = false; /* 禁用改可聚焦 aria-disabled，读屏读得到原因 */
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed',
      _ui452Only ? 'true' : 'false');
    btn.setAttribute('aria-disabled', few ? 'true' : 'false');
    if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', total === 0
      ? '眼前没哪张有事，名单不用再挑二十二年后到期的'
      : m === 0
        ? '眼前有事的 ' + total + ' 张没哪张说二十二年后到期，不用再挑'
        : m === total
          ? '眼前有事的 ' + total + ' 张都二十二年后到期，都摆在名单里，不用再挑'
          : _ui452Only
            ? '名单里只摆二十二年后到期的 ' + showingNow +
              ' 张，点开把全部 ' + total + ' 张都摆回来'
            : '名单里只看二十一到二十二年内到期的 ' + showingNow +
              ' 张，不是二十二年后到期的先收走，全部共 ' + total + ' 张');
    btn.setAttribute('title', few
      ? '没什么要挑的'
      : _ui452Only
        ? '把全部有事的卡名都摆回来'
        : '先看二十二年后到期的，其余先收走');
  }
}
/* 切只看二十二年后到期那档：弹层开着时不切换；没哪张
 * 二十二年后到期、或都二十二年后到期时不切。切过去时正落在要收
 * 走的卡名钮上的落点顺到还摆着的第一张，没有就落
 * 回这枚钮，不丢落点、不把页再滚一截。 */
function ui452ToggleOnly() {
  if (_ui452DialogOpen()) return _ui452Only;
  var chips = _ui452Chips();
  var m = chips.filter(_ui452ChipTwentyTwoYear).length;
  if (m === 0 || m === chips.length) {
    _ui452Only = false;
    _ui452Paint();
    return _ui452Only;
  }
  if (!_ui452Only) {
    /* 交集为空、或眼前摆着的都合这档时按不动（钮面
     * aria-disabled 可聚焦，点了不切，免得叠出空名单
     * 或白切一档） */
    var _visNow = chips.filter(function (chip) {
      return (!chip.style || chip.style.display !== 'none') &&
        !_ui452HasClass(chip, 'ui410Hidden') &&
        !_ui452HasClass(chip, 'ui412Hidden') &&
        !_ui452HasClass(chip, 'ui414Hidden') &&
        !_ui452HasClass(chip, 'ui415Hidden') &&
        !_ui452HasClass(chip, 'ui416Hidden') &&
        !_ui452HasClass(chip, 'ui418Hidden') &&
        !_ui452HasClass(chip, 'ui419Hidden') &&
        !_ui452HasClass(chip, 'ui420Hidden') &&
        !_ui452HasClass(chip, 'ui422Hidden') &&
        !_ui452HasClass(chip, 'ui423Hidden') &&
        !_ui452HasClass(chip, 'ui424Hidden') &&
        !_ui452HasClass(chip, 'ui426Hidden') &&
        !_ui452HasClass(chip, 'ui427Hidden') &&
        !_ui452HasClass(chip, 'ui428Hidden') &&
        !_ui452HasClass(chip, 'ui430Hidden') &&
        !_ui452HasClass(chip, 'ui431Hidden') &&
        !_ui452HasClass(chip, 'ui432Hidden') &&
        !_ui452HasClass(chip, 'ui434Hidden') &&
        !_ui452HasClass(chip, 'ui435Hidden') &&
        !_ui452HasClass(chip, 'ui436Hidden') &&
        !_ui452HasClass(chip, 'ui438Hidden') &&
        !_ui452HasClass(chip, 'ui439Hidden') &&
        !_ui452HasClass(chip, 'ui440Hidden') &&
        !_ui452HasClass(chip, 'ui442Hidden') &&
        !_ui452HasClass(chip, 'ui443Hidden') &&
        !_ui452HasClass(chip, 'ui444Hidden') &&
        !_ui452HasClass(chip, 'ui446Hidden') &&
        !_ui452HasClass(chip, 'ui447Hidden') &&
        !_ui452HasClass(chip, 'ui448Hidden') &&
        !_ui452HasClass(chip, 'ui450Hidden') &&
        !_ui452HasClass(chip, 'ui451Hidden');
    });
    var _visMine = _visNow.filter(_ui452ChipTwentyTwoYear).length;
    if (_visNow.length === 0 || _visMine === 0 ||
        _visMine === _visNow.length) {
      _ui452Paint();
      return _ui452Only;
    }
  }
  _ui452Only = !_ui452Only;
  _ui452Paint();
  if (_ui452Only) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae && chips.indexOf(ae) >= 0 &&
        _ui452HasClass(ae, 'ui452Hidden')) {
      var target = null;
      chips.forEach(function (chip) {
        if (!target && !_ui452HasClass(chip, 'ui452Hidden') &&
            !_ui452HasClass(chip, 'ui412Hidden') &&
            !_ui452HasClass(chip, 'ui414Hidden') &&
            !_ui452HasClass(chip, 'ui415Hidden') &&
            !_ui452HasClass(chip, 'ui416Hidden') &&
            !_ui452HasClass(chip, 'ui418Hidden') &&
            !_ui452HasClass(chip, 'ui419Hidden') &&
        !_ui452HasClass(chip, 'ui420Hidden') &&
        !_ui452HasClass(chip, 'ui422Hidden') &&
            !_ui452HasClass(chip, 'ui423Hidden') &&
        !_ui452HasClass(chip, 'ui424Hidden') &&
        !_ui452HasClass(chip, 'ui426Hidden') &&
        !_ui452HasClass(chip, 'ui427Hidden') &&
        !_ui452HasClass(chip, 'ui428Hidden') &&
        !_ui452HasClass(chip, 'ui430Hidden') &&
        !_ui452HasClass(chip, 'ui431Hidden') &&
        !_ui452HasClass(chip, 'ui432Hidden') &&
        !_ui452HasClass(chip, 'ui434Hidden') &&
        !_ui452HasClass(chip, 'ui435Hidden') &&
        !_ui452HasClass(chip, 'ui436Hidden') &&
        !_ui452HasClass(chip, 'ui438Hidden') &&
        !_ui452HasClass(chip, 'ui439Hidden') &&
            !_ui452HasClass(chip, 'ui440Hidden') &&
            !_ui452HasClass(chip, 'ui442Hidden') &&
            !_ui452HasClass(chip, 'ui443Hidden') &&
        !_ui452HasClass(chip, 'ui444Hidden') &&
        !_ui452HasClass(chip, 'ui446Hidden') &&
        !_ui452HasClass(chip, 'ui447Hidden') &&
        !_ui452HasClass(chip, 'ui448Hidden') &&
        !_ui452HasClass(chip, 'ui450Hidden') &&
        !_ui452HasClass(chip, 'ui451Hidden') &&
            !_ui452HasClass(chip, 'ui410Hidden') &&
            (!chip.style || chip.style.display !== 'none')) {
          target = chip;
        }
      });
      target = target || _ui452ById('ui452OnlyBtn');
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); }
        catch (e) {
          try { target.focus(); } catch (e2) {}
        }
      }
    }
  }
  return _ui452Only;
}
/* 只看二十二年后到期切换钮添进 v4.07 名单头那一行里、
 * 排在切换钮、清标记钮、最急钮、按急事排钮、还没
 * 排上钮、排上了钮、已逾期钮、本周到期钮、本月到期钮、下周到期钮、下下周到期钮、下月到期钮、下季度到期钮、明年到期钮、后年到期钮、大后年到期钮、四年后到期钮、五年后到期钮、六年后到期钮、七年后到期钮、八年后到期钮、九年后到期钮、十年后到期钮、十一年后到期钮、十二年后到期钮、十三年后到期钮、十四年后到期钮、十五年后到期钮、十六年后到期钮、十七年后到期钮、十八年后到期钮、十九年后到期钮、二十年后到期钮、二十一年后到期钮后面：只摆一份，不另算一张卡；那一行
 * 重摆时这枚钮仍排最后，不挤到别人前面。名单头那
 * 一行还没摆好时下一拍再添。徽标钮、名单、分组条
 * 与长页上谁点了都等一拍把这枚钮与名单对齐（名单
 * 开没开、有事张数变没变都跟得上，分组条重摆换了
 * 新的一行也补上）。 */
function _ui452EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui452ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui452Listen)) {
        if (el.dataset) el.dataset.ui452Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui452Sync(); }, 0);
          }
        });
      }
    });
    /* 名单头那一行里别的钮点了也等一拍对齐：只看没
     * 看过、最急五张、按急事排、还没排上、排上了、已逾期、本周到期、本月到期、下周到期、下下周到期、下月到期、下季度到期、明年到期、后年到期、大后年到期、四年后到期、五年后到期、六年后到期、七年后到期、八年后到期、九年后到期、十年后到期、十一年后到期、十二年后到期、十三年后到期、十四年后到期、十五年后到期、十六年后到期、十七年后到期、十八年后到期、十九年后到期、二十年后到期、二十一年后到期那几档切了，这边计数
     * 与「都收在别的档里了」那句话随即跟上，不靠点
     * 击往上冒。 */
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui408ClearBtn',
      'ui410UrgentBtn', 'ui411SortBtn',
      'ui412OnlyBtn', 'ui414OnlyBtn', 'ui415OnlyBtn', 'ui416OnlyBtn',
      'ui418OnlyBtn', 'ui419OnlyBtn', 'ui420OnlyBtn',
      'ui422OnlyBtn', 'ui423OnlyBtn', 'ui424OnlyBtn', 'ui426OnlyBtn',
      'ui427OnlyBtn', 'ui428OnlyBtn', 'ui430OnlyBtn',
      'ui431OnlyBtn', 'ui432OnlyBtn', 'ui434OnlyBtn',
      'ui435OnlyBtn', 'ui436OnlyBtn', 'ui438OnlyBtn', 'ui439OnlyBtn', 'ui440OnlyBtn', 'ui442OnlyBtn', 'ui443OnlyBtn', 'ui444OnlyBtn', 'ui446OnlyBtn', 'ui447OnlyBtn', 'ui448OnlyBtn', 'ui450OnlyBtn', 'ui451OnlyBtn'].forEach(function (id) {
      var el = _ui452ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui452Note)) {
        if (el.dataset) el.dataset.ui452Note = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui452Paint(); }, 0);
          } else _ui452Paint();
        });
      }
    });
    var row = _ui452ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui452ById('ui452OnlyBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui452OnlyBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui452ToggleOnly();
        });
      }
    }
    var empty = _ui452ById('ui452Empty');
    if (!empty && typeof document !== 'undefined' &&
        document.createElement) {
      empty = document.createElement('span');
      empty.id = 'ui452Empty';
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
        'ui427OnlyBtn', 'ui427Empty',
        'ui428OnlyBtn', 'ui428Empty',
        'ui430OnlyBtn', 'ui430Empty',
        'ui431OnlyBtn', 'ui431Empty', 'ui432OnlyBtn', 'ui432Empty',
        'ui434OnlyBtn', 'ui434Empty',
        'ui435OnlyBtn', 'ui435Empty',
        'ui436OnlyBtn', 'ui436Empty',
        'ui438OnlyBtn', 'ui438Empty',
        'ui439OnlyBtn', 'ui439Empty',
        'ui440OnlyBtn', 'ui440Empty',
        'ui442OnlyBtn', 'ui442Empty',
        'ui443OnlyBtn', 'ui443Empty',
        'ui444OnlyBtn', 'ui444Empty',
        'ui446OnlyBtn', 'ui446Empty',
        'ui447OnlyBtn', 'ui447Empty',
        'ui448OnlyBtn', 'ui448Empty',
        'ui450OnlyBtn', 'ui450Empty',
        'ui451OnlyBtn', 'ui451Empty'].some(function (id) {
          var other = _ui452ById(id);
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
    _ui452Paint();
    return true;
  } catch (e) { return false; }
}
function _ui452Sync() {
  if (_ui452DialogOpen()) return 0;
  _ui452EnsureBtn();
  _ui452Paint();
  return 1;
}
function ui452Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui452ById('ui452-style');
    var cssOk = el && el.textContent === UI452_CSS;
    _ui452Sync();
    if (cssOk) return false;
    return ui452Install();
  } catch (e) { return false; }
}
var _ui452Watching = false;
function ui452Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui452ById('ui452-style');
    if (old) { old.textContent = UI452_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui452-style';
      el.textContent = UI452_CSS;
      document.head.appendChild(el);
    }
    _ui452Sync();
    if (!_ui452Watching && typeof setInterval === 'function') {
      _ui452Watching = true;
      setInterval(ui452Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui452Mount() { return ui452Install(); }
function ui452Init() { return ui452Install(); }
ui452Install();
/* ================= 总部界面改进结束 v4.52 ================= */
