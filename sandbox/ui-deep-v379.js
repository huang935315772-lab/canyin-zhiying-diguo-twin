/* ================= 零重叠加固 v3.79（sandbox/ui-deep-v379.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v378.js 之后、
 * hqsplit379.js 之后；同步 twin 仓库 sandbox/ 镜像再
 * 拼版。本文件自执行（文件末尾 v379Install()，与
 * v3.78 同法），集成组也可显式调 ui379Mount()，重复
 * 调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本摊先看这三张进折叠条：总部条收着只剩一行时，
 *     这一行与小目录、找卡、常看、哪摊有事一样先收
 *     着，不挤占那一行、不压下面的卡；点「找卡与目
 *     录」展开后在不透明条里整行摆下、自己换行，长
 *     卡名完整换行。跳过去的那张卡金边只圈边不盖字，
 *     卡头不被粘顶的那一行盖住。
 * 二、本版新卡同口径：卡号尾巴带 379Box 的新卡按卡名
 *     归进对应那一摊，摆到总部页最前带金边；空盒子不
 *     占地方，表太宽在卡里自己横滚，按钮不小于 44px，
 *     长话完整换行不溢出。
 * 三、旧残留清干净：条里同一行摆出两份（小目录、找
 *     卡、常看、哪摊有事、先看这三张）只留第一份；一
 *     颗分组按钮挂两块红牌只留一块；空着的新卡盒子不
 *     留边不留空。
 * 四、抽屉弹层四边钳制、横向不溢出：抽屉与弹层不宽
 *     过窗口、不高过窗口，四边都留得出空，里面自己
 *     滚；总部页里的卡不宽过页本身，长词换行，图与
 *     画布不撑破卡；条与页在 1280、1440、1920 三档都
 *     不宽过窗口，1280 窄宽下先看这三张那一行也自己
 *     换行不横溢。
 * 界面话只说游戏世界的事。 */
var V379_CSS = [
  /* —— 一、先看这三张进折叠条，金边只圈边 —— */
  '#hqsplit370Bar:not(.v377Open) #hqsplit379Row{display:none!important}',
  '#hqsplit379Row{background:#10263F;border-radius:10px;' +
    'padding:10px 12px;margin-top:8px;box-sizing:border-box;' +
    'max-width:100%;min-width:0;overflow-x:hidden}',
  '#hqsplit379Row .hqsplit379Chip{min-height:44px;min-width:44px;' +
    'max-width:100%;box-sizing:border-box;white-space:normal;' +
    'overflow-wrap:anywhere}',
  '#hqsplit379Status{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '#sheetBody .hqsplit379Flash{outline:3px solid ' +
    'rgba(245,200,107,.95)!important;outline-offset:-3px;' +
    'scroll-margin-top:76px;max-width:100%;box-sizing:border-box}',
  /* 展开的条内部自己滚，不压卡字（接 v3.78 不回退） */
  '#hqsplit370Bar.v377Open{max-height:min(72dvh,720px);' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;' +
    'background:#0D1E36!important;max-width:100%;' +
    'box-sizing:border-box}',
  '#v372HqDir,#hqsplit375Tools,#hqsplit376Row,#hqsplit378Row,' +
    '#hqsplit379Row{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden}',
  /* —— 二、本版新卡同口径、带金边认得出是新摆上来的 —— */
  '#sheetBody [id$="379Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="379Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="379Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="379Box"] td,#sheetBody [id$="379Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="379Box"] button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="379Box"] input,#sheetBody [id$="379Box"] select,' +
    '#sheetBody [id$="379Box"] textarea{max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id$="379Box"] img,#sheetBody [id$="379Box"] svg,' +
    '#sheetBody [id$="379Box"] canvas,#sheetBody [id$="379Box"] video{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  /* —— 四、抽屉弹层四边钳制、总部页横向不溢出 —— */
  '#sheet{max-width:min(1120px,calc(100dvw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  '[role="dialog"]{max-width:calc(100dvw - 32px);' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden;overflow-y:auto;' +
    'overflow-wrap:anywhere}',
  '#toast,#cityPanel{max-width:calc(100dvw - 32px);' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere}',
  '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box;' +
    'scroll-margin-top:76px}',
  '#sheetBody h4{max-width:100%;overflow-wrap:anywhere}',
  '#sheetBody img,#sheetBody svg,#sheetBody canvas,' +
    '#sheetBody video{max-width:100%;box-sizing:border-box}',
  '#sheetBody{padding-bottom:52px!important;' +
    'scroll-padding-bottom:52px;overflow-x:hidden}',
  /* —— 壳层三档复核（接 v3.78，不回退） —— */
  'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;' +
    'box-sizing:border-box}',
  '@media (min-width:961px) and (max-width:1280px){' +
    '#hqsplit370Bar{max-width:100%;box-sizing:border-box}' +
    '#hqsplit379Row .hqsplit379Chip{flex:1 1 100%}' +
    '#sheet{max-width:calc(100dvw - 24px);' +
    'max-height:calc(100dvh - 24px)}' +
    '[role="dialog"]{max-width:calc(100dvw - 24px);' +
    'max-height:calc(100dvh - 24px)}}',
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#hqsplit370Bar{max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 40px));' +
    'max-height:calc(100dvh - 40px)}}',
  '@media (min-width:1441px) and (max-width:1920px){' +
    '#hqsplit370Bar{max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 48px));' +
    'max-height:calc(100dvh - 48px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit370Bar{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：上一版的归法在场就用它，两版认的是
 * 同一摊；不在场先认卡号头，再认卡名里的事，认不出
 * 回 ''，那张卡就一直摆着，不硬塞。 */
function v379Classify(id, title) {
  try {
    if (typeof v378Classify === 'function') {
      return v378Classify(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost|wealth|bank)/.test(nid)) return 'fin';
  if (/^(reg|compliance|gov|law|audit|safe)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people|staff)/.test(nid)) {
    return 'people';
  }
  if (/^(family|resident|life|social|marry|neighbor)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv|equip|utility|marketing|store|kitchen|delivery|dish|order|causal|member|city|map|eng|build)/.test(nid)) {
    return 'ops';
  }
  var t = String(title == null ? '' : title);
  var rules = [
    ['reg', ['食品安全', '食安', '市场监管', '监管', '合规', '消防',
      '许可证', '抽检', '巡查']],
    ['fin', ['税务', '申报', '纳税', '发票', '资金', '成本', '账单',
      '财务', '银行', '贷款', '预算', '现金', '利润']],
    ['people', ['员工', '人事', '组织', '招聘', '绩效', '编制',
      '汇报', '督导', '人才', '高管', '接班']],
    ['life', ['街坊', '居民', '家人', '家庭', '日子', '邻里',
      '个人生活']],
    ['ops', ['门店', '采购', '库存', '设备', '营销', '配送', '厨房',
      '订单', '水电', '供应商', '客流', '天气', '扩张', '建设',
      '巡店', '排队', '菜品', '会员', '工程', '施工']],
  ];
  for (var i = 0; i < rules.length; i++) {
    for (var j = 0; j < rules[i][1].length; j++) {
      if (t.indexOf(rules[i][1][j]) >= 0) return rules[i][0];
    }
  }
  return '';
}
function _v379All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v379ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v379Children(root) {
  if (!root) return [];
  var kids = root.children || root.childNodes;
  if (!kids || typeof kids.length !== 'number') return [];
  var out = [];
  for (var i = 0; i < kids.length; i++) {
    if (kids[i] && (kids[i].nodeType == null || kids[i].nodeType === 1)) {
      out.push(kids[i]);
    }
  }
  return out;
}
/* 新卡归组 + 置顶：登记归摊，摆到分组条后面最前；
 * 只摆一次，巡检反复对齐不来回挪。 */
function _v379NewCards() {
  var body = _v379ById('sheetBody');
  var bar = _v379ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var cards = _v379All('#sheetBody [id$="379Box"]');
  var moved = 0;
  cards.forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      if (!title && card.dataset && card.dataset.title) {
        title = String(card.dataset.title);
      }
      var group = v379Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v379Top) {
        card.dataset.v379Top = '1';
        if (card.style) card.style.order = '-12';
        var ref = bar.nextSibling;
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, ref || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
/* 旧残留清干净：条里同一行两份只留第一份，一颗分组
 * 按钮两块红牌只留一块。只摘多出来的那份，不动卡、
 * 不动正在看的那一摊。 */
var _v379RowIds = ['v372HqDir', 'hqsplit375Tools',
  'hqsplit376Row', 'hqsplit378Row', 'hqsplit379Row'];
function _v379Dedupe() {
  var removed = 0;
  var bar = _v379ById('hqsplit370Bar');
  if (!bar) return 0;
  var seen = {};
  var walk = function (node) {
    _v379Children(node).slice().forEach(function (child) {
      if (child.id && _v379RowIds.indexOf(child.id) >= 0) {
        if (seen[child.id]) {
          if (node.removeChild) {
            node.removeChild(child);
            removed += 1;
          }
          return;
        }
        seen[child.id] = true;
      }
      walk(child);
    });
  };
  walk(bar);
  _v379All('#hqsplit370Bar [data-hqsplit370-group]')
    .forEach(function (btn) {
      var badges = _v379Children(btn).filter(function (c) {
        return (' ' + String(c.className || '') + ' ')
          .indexOf(' hqsplit378Badge ') >= 0;
      });
      badges.slice(1).forEach(function (b) {
        if (btn.removeChild) {
          btn.removeChild(b);
          removed += 1;
        }
      });
    });
  return removed;
}
function v379Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v379ById('v379-style');
    var cssOk = el && el.textContent === V379_CSS;
    _v379Dedupe();
    _v379NewCards();
    if (cssOk) return false;
    return v379Install();
  } catch (e) { return false; }
}
var _v379Watching = false;
function v379Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v379ById('v379-style');
    if (old) { old.textContent = V379_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v379-style';
      el.textContent = V379_CSS;
      document.head.appendChild(el);
    }
    _v379Dedupe();
    _v379NewCards();
    if (!_v379Watching && typeof setInterval === 'function') {
      _v379Watching = true;
      setInterval(v379Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui379Mount() { return v379Install(); }
v379Install();
/* ================= 零重叠加固结束 v3.79 ================= */
