/* ================= 零重叠加固 v3.78（sandbox/ui-deep-v378.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v377.js 之后、
 * hqsplit378.js 之后；同步 twin 仓库 sandbox/ 镜像再
 * 拼版。本文件自执行（文件末尾 v378Install()，与
 * v3.77 同法），集成组也可显式调 ui378Mount()，重复
 * 调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、哪摊有事那一行进折叠条：总部条收着只剩一行时，
 *     「哪摊有事」与小目录、找卡、常看一样先收着，不
 *     挤占那一行、不压下面的卡；点「找卡与目录」展开
 *     后在不透明条里整行摆下、自己换行。分组按钮上的
 *     红牌收着时也看得见，只报数不接点击，不撑高按
 *     钮、不把按钮挤出条外。
 * 二、本版新卡同口径：卡号尾巴带 378Box 的新卡按卡名
 *     归进对应那一摊，摆到总部页最前带金边；空盒子不
 *     占地方，表太宽在卡里自己横滚，按钮不小于 44px，
 *     长话完整换行不溢出。
 * 三、旧残留清干净：条里同一行摆出两份（小目录、找
 *     卡、常看、哪摊有事）只留第一份；一颗分组按钮挂
 *     两块红牌只留一块；空着的新卡盒子不留边不留空。
 * 四、总部页横向不溢出：页里的卡不宽过页本身，长词
 *     换行，图与画布不撑破卡；条与页在 1280、1440、
 *     1920 三档都不宽过窗口，点卡名跳过去时卡头不被
 *     粘顶的那一行盖住。
 * 界面话只说游戏世界的事。 */
var V378_CSS = [
  /* —— 一、哪摊有事进折叠条，红牌收着也看得见 —— */
  '#hqsplit370Bar:not(.v377Open) #hqsplit378Row{display:none!important}',
  '#hqsplit378Row{background:#10263F;border-radius:10px;' +
    'padding:10px 12px;margin-top:8px;box-sizing:border-box;' +
    'max-width:100%;min-width:0;overflow-x:hidden}',
  '#hqsplit378Row .hqsplit378Chip,#hqsplit378Row .hqsplit378AllBtn{' +
    'min-height:44px;min-width:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;' +
    'overflow-wrap:anywhere}',
  '#hqsplit378Status{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  /* 红牌只报数：不接点击、不撑高分组按钮 */
  '#hqsplit370Bar .hqsplit378Badge{pointer-events:none;' +
    'flex:0 0 auto;max-width:100%;box-sizing:border-box;' +
    'white-space:nowrap;line-height:1.5}',
  '#hqsplit370Bar [data-hqsplit370-group]{min-height:44px;' +
    'max-width:100%;box-sizing:border-box}',
  /* 展开的条内部自己滚，不压卡字（接 v3.77 不回退） */
  '#hqsplit370Bar.v377Open{max-height:min(72dvh,720px);' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;' +
    'background:#0D1E36!important;max-width:100%;' +
    'box-sizing:border-box}',
  '#v372HqDir,#hqsplit375Tools,#hqsplit376Row,#hqsplit378Row{' +
    'max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}',
  /* —— 二、本版新卡同口径、带金边认得出是新摆上来的 —— */
  '#sheetBody [id$="378Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="378Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="378Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="378Box"] td,#sheetBody [id$="378Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="378Box"] button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="378Box"] input,#sheetBody [id$="378Box"] select,' +
    '#sheetBody [id$="378Box"] textarea{max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id$="378Box"] img,#sheetBody [id$="378Box"] svg,' +
    '#sheetBody [id$="378Box"] canvas,#sheetBody [id$="378Box"] video{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  /* —— 四、总部页横向不溢出、跳卡不被粘顶行盖住 —— */
  '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box;' +
    'scroll-margin-top:76px}',
  '#sheetBody h4{max-width:100%;overflow-wrap:anywhere}',
  '#sheetBody img,#sheetBody svg,#sheetBody canvas,' +
    '#sheetBody video{max-width:100%;box-sizing:border-box}',
  '#sheetBody{padding-bottom:52px!important;' +
    'scroll-padding-bottom:52px;overflow-x:hidden}',
  /* —— 壳层三档复核（接 v3.77，不回退） —— */
  'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;' +
    'box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100dvw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  '@media (min-width:961px) and (max-width:1280px){' +
    '#hqsplit370Bar{max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:calc(100dvw - 24px);' +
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
function v378Classify(id, title) {
  try {
    if (typeof v377Classify === 'function') {
      return v377Classify(id, title);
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
function _v378All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v378ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v378Children(root) {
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
function _v378NewCards() {
  var body = _v378ById('sheetBody');
  var bar = _v378ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var cards = _v378All('#sheetBody [id$="378Box"]');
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
      var group = v378Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v378Top) {
        card.dataset.v378Top = '1';
        if (card.style) card.style.order = '-11';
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
var _v378RowIds = ['v372HqDir', 'hqsplit375Tools',
  'hqsplit376Row', 'hqsplit378Row'];
function _v378Dedupe() {
  var removed = 0;
  var bar = _v378ById('hqsplit370Bar');
  if (!bar) return 0;
  var seen = {};
  var walk = function (node) {
    _v378Children(node).slice().forEach(function (child) {
      if (child.id && _v378RowIds.indexOf(child.id) >= 0) {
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
  _v378All('#hqsplit370Bar [data-hqsplit370-group]')
    .forEach(function (btn) {
      var badges = _v378Children(btn).filter(function (c) {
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
function v378Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v378ById('v378-style');
    var cssOk = el && el.textContent === V378_CSS;
    _v378Dedupe();
    _v378NewCards();
    if (cssOk) return false;
    return v378Install();
  } catch (e) { return false; }
}
var _v378Watching = false;
function v378Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v378ById('v378-style');
    if (old) { old.textContent = V378_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v378-style';
      el.textContent = V378_CSS;
      document.head.appendChild(el);
    }
    _v378Dedupe();
    _v378NewCards();
    if (!_v378Watching && typeof setInterval === 'function') {
      _v378Watching = true;
      setInterval(v378Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui378Mount() { return v378Install(); }
v378Install();
/* ================= 零重叠加固结束 v3.78 ================= */
