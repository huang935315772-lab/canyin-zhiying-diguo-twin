/* ================= 总部界面改进（sandbox/ui401.js）v4.01 =================
 * 集成说明（集成组）：拼版排在 ui400.js 之后（新块
 * start 标记即本文件首行，须同步把 ui400.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui401Install()），也可显式调
 * ui401Init() / ui401Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与归摊，不改一笔经营数值、不落存档键：
 * 一、总部长页拆摊补齐：先前没归进摊子的卡逐张登记
 *     进分组那本册子——组织那几张归人事组织，政府监
 *     管归合规监管，后厨、订单、设备、配送、收银、
 *     班组、巡店、自家建筑、装修图册、老板今日三件
 *     事、等位安抚、委托经营归经营门店，周边居民与
 *     街坊灯火归街坊生活，公司三表、现金日历与储值
 *     卡归财务税务，员工餐归人事组织，退菜、餐具、
 *     等位、骑手与食材册那几张归经营门店。外层没写
 *     名字的卡，照它里层盒子的名字认，认准了给外层
 *     补个名字，分组时就收得走、摆得回，不再哪一摊
 *     都赖着不走。总部概览与部门名单照旧一直摆着。
 * 二、默认只摆经营门店那一摊：刚进总部先摆经营门店
 *     的卡（没归摊的概览照旧摆着），想看全点「全部」
 *     就都回来；同一页里点过别的摊不再被抢回去，离
 *     开再进总部才重新从经营门店那摊看起。
 * 三、分组条工具钮折叠：摊位钮、「只看有事的卡」与
 *     找卡目录常摆在眼前，其余工具钮收进「更多工具」
 *     展开的那一行，默认收起，点开才摆、再点收回；
 *     摆紧摆松只留后面那一枚，前面重复的那枚不再摆。
 * 界面话只说游戏世界的事。 */
var UI401_CARDS = {
  /* 人事组织：组织那几张 + 员工餐 */
  orgalign: 'people', orgexec: 'people', orgregion: 'people',
  orgstaff: 'people', orgpage: 'people', orgdyn: 'people',
  orgloop: 'people', orgpeople: 'people', orgreport: 'people',
  org370: 'people', org375: 'people', chain398b: 'people',
  /* 合规监管 */
  gov352: 'reg',
  /* 经营门店 */
  kitchen: 'ops', kitchen331: 'ops',
  orderinv: 'ops', orderinv334: 'ops', orderreview336: 'ops',
  equipsafe339: 'ops', delivery342: 'ops',
  storecheckout343: 'ops', storecrew344: 'ops',
  storeorder: 'ops', storeorder328: 'ops',
  patrol: 'ops', pt326: 'ops',
  scene3d346: 'ops', assetlib348: 'ops',
  morningbrief: 'ops', mbwrap: 'ops',
  queuecare: 'ops', qcare325: 'ops', delegate347: 'ops',
  chain399a: 'ops', chain399b: 'ops',
  chain400a: 'ops', chain400b: 'ops',
  asset398: 'ops', asset399: 'ops', asset400: 'ops',
  /* 街坊生活 */
  popops: 'life', pop: 'life', popstreet: 'life', pstwrap: 'life',
  /* 财务税务 */
  fin3: 'fin', cashcal: 'fin', ccalwrap: 'fin', chain398a: 'fin'
};
var UI401_TOOL_IDS = ['ui391AllBtn', 'ui392BackBtn',
  'ui394DensityBtn', 'ui395MarkBtn', 'ui396OnlyNewBtn',
  'ui398LastBtn', 'ui399FirstBtn', 'ui400BusyBtn',
  'v388WalkBtn'];
var UI401_CSS = [
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui401ToolsBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui401ToolsBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui401ToolsBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui401ToolRow{flex:1 1 100%;display:flex;flex-wrap:wrap;' +
    'gap:5px;max-width:100%;min-width:0;box-sizing:border-box}',
  '#ui401ToolRow[hidden]{display:none!important}',
  '#ui401ToolRow button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere}',
  /* 摆紧摆松只留一枚，重复的那枚不再摆 */
  '#v387DensityBtn{display:none!important}',
  '@media (max-width:640px){' +
    '#ui401ToolsBtn{padding:8px 11px;font-size:12px}}',
].join('\n');
var _ui401ToolsOpen = false;

function _ui401NormId(id) {
  return String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
}
function ui401Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return '';
  var bare = _ui401NormId(id);
  if (UI401_CARDS[bare]) return UI401_CARDS[bare];
  if (/^org/.test(bare)) return 'people';
  try {
    if (typeof ui400Classify === 'function') {
      return ui400Classify(id, title);
    }
  } catch (e) {}
  return '';
}
function _ui401ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui401All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui401HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui401DialogOpen() {
  var found = false;
  _ui401All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui401HasClass(el, 'hidden')) return;
      var hasKids = el.children && el.children.length > 0;
      if (!hasKids && !String(el.textContent || '').trim()) return;
      if (!(+el.offsetHeight || 0) && !(+el.offsetWidth || 0)) return;
      found = true;
    } catch (e) {}
  });
  return found;
}
/* 登记进分组那本册子：这一回认准的归摊照此定，前面
 * 登记错了摊的（储值卡、员工餐）也照此改过来。 */
function _ui401Register() {
  var n = 0;
  try {
    if (typeof _hqsplit370Known === 'undefined' ||
        !_hqsplit370Known) return 0;
    Object.keys(UI401_CARDS).forEach(function (bare) {
      if (_hqsplit370Known[bare] !== UI401_CARDS[bare]) {
        _hqsplit370Known[bare] = UI401_CARDS[bare];
        n += 1;
      }
    });
  } catch (e) {}
  return n;
}
function _ui401DescendantIds(el, out, depth) {
  if (!el || depth > 6 || out.length > 80) return out;
  var kids = el.children || [];
  for (var i = 0; i < kids.length; i++) {
    var c = kids[i];
    if (!c) continue;
    if (c.id) out.push(String(c.id));
    _ui401DescendantIds(c, out, depth + 1);
  }
  return out;
}
/* 外层没写名字的卡照里层盒子认摊，认准了给外层补个
 * 名字并登记，分组收卡时才认得它；概览与部门名单
 * 不碰，一直摆着。 */
function _ui401TagCards(body) {
  if (!body || !body.children) return 0;
  var tagged = 0;
  Array.prototype.slice.call(body.children).forEach(function (card) {
    try {
      if (!card || card.id === 'hqsplit370Bar' ||
          card.id === 'v365Dir' || card.id === 'v383RowHint') return;
      if (card.querySelector &&
          (card.querySelector('#deptTbl') ||
           card.querySelector('#hqDecorBtn'))) return;
      var ids = [];
      if (card.id) ids.push(String(card.id));
      _ui401DescendantIds(card, ids, 0);
      for (var i = 0; i < ids.length; i++) {
        var group = ui401Classify(ids[i], '');
        if (!group) continue;
        if (typeof _hqsplit370Known !== 'undefined' &&
            _hqsplit370Known) {
          _hqsplit370Known[_ui401NormId(ids[i])] = group;
          if (!card.id) {
            card.id = ids[i] + 'Wrap';
            _hqsplit370Known[_ui401NormId(card.id)] = group;
          } else {
            _hqsplit370Known[_ui401NormId(card.id)] = group;
          }
        } else if (!card.id) {
          card.id = ids[i] + 'Wrap';
        }
        if (card.dataset) card.dataset.ui401Group = group;
        tagged += 1;
        break;
      }
    } catch (e) {}
  });
  return tagged;
}
function _ui401PaintTools(btn, row) {
  if (btn) {
    btn.textContent = _ui401ToolsOpen ? '收起工具' : '更多工具';
    if (btn.setAttribute) {
      btn.setAttribute('aria-expanded',
        _ui401ToolsOpen ? 'true' : 'false');
      btn.setAttribute('aria-label', _ui401ToolsOpen
        ? '收起工具钮，只留摊位、只看有事的卡与找卡目录'
        : '展开更多工具钮');
    }
  }
  if (row) {
    row.hidden = !_ui401ToolsOpen;
    if (!row.style) { try { row.style = {}; } catch (e) {} }
    if (row.style) {
      row.style.display = _ui401ToolsOpen ? 'flex' : 'none';
    }
  }
}
function ui401ToggleTools(force) {
  _ui401ToolsOpen = typeof force === 'boolean'
    ? force : !_ui401ToolsOpen;
  _ui401PaintTools(_ui401ById('ui401ToolsBtn'),
    _ui401ById('ui401ToolRow'));
  return _ui401ToolsOpen;
}
/* 工具钮收进可折叠那一行：摊位钮、「只看有事的卡」
 * 与找卡目录留在眼前，其余搬进折叠行；重复的那枚
 * 摆紧摆松钮直接收走。分组条重摆后这一行跟着重摆，
 * 开着还是收着照上回记着的样子。 */
function _ui401FoldTools(bar) {
  if (!bar) return false;
  try {
    var dup = _ui401ById('v387DensityBtn');
    if (dup && dup.parentNode && dup.parentNode.removeChild) {
      dup.parentNode.removeChild(dup);
    } else if (dup && dup.remove) dup.remove();
    var inner = (bar.children && bar.children[0]) || bar;
    if (!inner || !inner.appendChild) return false;
    var btn = _ui401ById('ui401ToolsBtn');
    var row = _ui401ById('ui401ToolRow');
    if (typeof document === 'undefined' ||
        !document.createElement) return false;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui401ToolsBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui401ToggleTools();
        });
      }
      inner.appendChild(btn);
    }
    if (!row) {
      row = document.createElement('div');
      row.id = 'ui401ToolRow';
      inner.appendChild(row);
    }
    UI401_TOOL_IDS.forEach(function (id) {
      var tool = _ui401ById(id);
      if (tool && tool !== btn && row.appendChild) {
        row.appendChild(tool);
      }
    });
    _ui401PaintTools(btn, row);
    return true;
  } catch (e) { return false; }
}
function _ui401Sync() {
  if (_ui401DialogOpen()) return 0;
  _ui401Register();
  var body = _ui401ById('sheetBody');
  var bar = _ui401ById('hqsplit370Bar');
  if (!body || !bar) return 1;
  _ui401TagCards(body);
  if (bar.addEventListener &&
      !(bar.dataset && bar.dataset.ui401Listen)) {
    if (bar.dataset) bar.dataset.ui401Listen = '1';
    bar.addEventListener('click', function () {
      if (typeof setTimeout === 'function') {
        setTimeout(function () { _ui401Sync(); }, 0);
      }
    });
  }
  /* 刚进总部默认只摆经营门店那一摊；同一条分组条只
   * 摆这一回，用户点「全部」或别的摊不再被抢回去。 */
  if (!(bar.dataset && bar.dataset.ui401Seen)) {
    if (bar.dataset) bar.dataset.ui401Seen = '1';
    try {
      if (typeof hqsplit370Apply === 'function') {
        hqsplit370Apply(body, 'ops');
      }
    } catch (e) {}
  }
  try {
    if (typeof hqsplit370RefreshCounts === 'function') {
      hqsplit370RefreshCounts(body);
    }
  } catch (e) {}
  _ui401FoldTools(bar);
  return 1;
}
function ui401Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui401ById('ui401-style');
    var cssOk = el && el.textContent === UI401_CSS;
    _ui401Sync();
    if (cssOk) return false;
    return ui401Install();
  } catch (e) { return false; }
}
var _ui401Watching = false;
function ui401Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui401ById('ui401-style');
    if (old) { old.textContent = UI401_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui401-style';
      el.textContent = UI401_CSS;
      document.head.appendChild(el);
    }
    _ui401Sync();
    if (!_ui401Watching && typeof setInterval === 'function') {
      _ui401Watching = true;
      setInterval(ui401Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui401Mount() { return ui401Install(); }
function ui401Init() { return ui401Install(); }
ui401Install();
/* ================= 总部界面改进结束 v4.01 ================= */
