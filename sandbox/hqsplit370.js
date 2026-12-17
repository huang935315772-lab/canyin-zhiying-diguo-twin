/* ================= 总部分组查看（sandbox/hqsplit370.js）v3.70 =================
 * 总部总览这一页卡越摆越多，一路往下翻半天找不到想看的
 * 那张。这一版先在页顶摆一条分组条：全部 / 经营门店 /
 * 财务税务 / 合规监管 / 人事组织 / 街坊生活，点哪一摊
 * 就只摆哪一摊的卡，其他的先收起来；点「全部」就全都
 * 回来。每颗按钮上写清这一摊有几张，正在看的那一摊带
 * 字标明，不只靠颜色认。
 *   · 归类先认卡的容器名（secHQ 里各 Box 的 id），认不
 *     出再看卡的标题里写的是哪一摊的事；两样都认不出
 *     的卡不硬塞进某一摊，一直摆着、不会被藏起来，免
 *     得要紧的卡找不着——总部概览与部门名单就属这类，
 *     哪一摊都看得见。
 *   · 只看不改账：点分组只是把卡摆出来或收起来，不动
 *     任何一笔钱、不改任何经营数，也不往存档里记东西；
 *     重新打开总部页，一律从「全部」看起。
 *   · 按钮不小于 44px、带字带形，分组条自己会换行，
 *     窄了也不挤、不压下面的卡。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hq.js 之后即可，本文件不读游戏
 *     状态、未拼入也不影响总部页照常打开；
 *   - 挂载：secHQ 里所有卡都挂完之后（kitchenMount 等
 *     最后一批挂载之后、mountTable 之前或之后均可）加
 *     一行 hqsplit370Mount(B)，分组条自己摆到总部页顶
 *     部；重复调用不会摆出第二条。想单独核对归类可调
 *     hqsplit370GroupOf(id, title)，想自己摆条可调
 *     hqsplit370BarHTML(counts, current) 配
 *     hqsplit370Bind(bar, B)，只数卡数调
 *     hqsplit370Counts(B)，摆哪一摊调
 *     hqsplit370Apply(B, group)；登记后补认了新卡、
 *     只想把按钮上的张数对齐，调
 *     hqsplit370RefreshCounts(B)（原地改字，不重摆
 *     整条，条里后来添的钮不会被冲掉）。
 * 函数名查重：hqsplit370 / _hqsplit370 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过）。 */
var _hqsplit370Groups = [
  { key: 'all', label: '全部', mark: '☰' },
  { key: 'ops', label: '经营门店', mark: '▣' },
  { key: 'fin', label: '财务税务', mark: '◆' },
  { key: 'reg', label: '合规监管', mark: '⚖' },
  { key: 'people', label: '人事组织', mark: '✦' },
  { key: 'life', label: '街坊生活', mark: '♡' },
];
var _hqsplit370Current = 'all';
/* secHQ 里已知的卡容器名（去掉尾巴 Box、小写）归哪一摊。
 * 因果那几张按它讲的事归：天气、扩张、建设传到店里归
 * 经营门店，街坊的钱归街坊生活，食安传到账上归合规
 * 监管。 */
var _hqsplit370Known = {
  utility354: 'ops', utility354list: 'ops',
  supply356: 'ops', inv358: 'ops', equip359: 'ops',
  causal360: 'ops', causal362: 'ops', causal364: 'ops',
  causal366: 'ops', marketing368: 'ops',
  cost354: 'fin', unitecon355: 'fin', funds363: 'fin',
  tax363: 'fin', tax367: 'fin',
  compliance360: 'reg', reg364: 'reg', reg366: 'reg',
  causal367: 'reg',
  employee362: 'people',
  fin371: 'fin', store371: 'ops', org370: 'people',
  causal363: 'life', family367: 'life',
  residents368: 'life', wealth368: 'life',
};
/* 哪一摊都得看得见的卡：总部概览里的装修入口、部门
 * 名单、去处目录与分组条自己，永不收起来。 */
var _hqsplit370KeepIds = {
  depttbl: true, v365dir: true, hqsplit370bar: true,
};
/* 标题里认摊的词，先认要紧的：食安监管排最前，免得
 * 「食安传到账上」被账字带去财务那摊；人事排在经营
 * 前头，免得「门店员工」被门店二字带走。 */
var _hqsplit370TitleWords = [
  ['reg', ['食品安全', '食安', '市场监管', '监管', '合规',
    '消防', '许可证', '抽检', '处罚', '投诉处理', '巡查']],
  ['fin', ['税务', '申报', '纳税', '发票', '资金结算',
    '成本结构', '一单的账', '账单', '账簿', '财务', '银行',
    '贷款', '预算', '现金流', '利润表', '资产负债']],
  ['people', ['员工', '人事', '组织', '部门', '招聘', '绩效',
    '编制', '汇报', '督导', '区域事业部', '人才', '高管']],
  ['life', ['街坊', '居民', '家人', '家庭', '一起过日子',
    '个人与财富', '邻里', '日子', '个人生活']],
  ['ops', ['门店', '采购', '库存', '设备', '营销', '活动值不值',
    '配送', '厨房', '订单', '水电', '供应商', '客流', '天气',
    '扩张', '建设', '传到店里', '传回店里', '巡店', '排队']],
];

function hqsplit370Groups() {
  return _hqsplit370Groups.map(function (g) {
    return { key: g.key, label: g.label, mark: g.mark };
  });
}
function _hqsplit370IsGroup(key) {
  return _hqsplit370Groups.some(function (g) { return g.key === key; });
}
function _hqsplit370NormId(id) {
  return String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
}
/* 这张卡归哪一摊：先认容器名，再认标题；都认不出回
 * 'other'，意思是没归进这几摊、一直摆着。 */
function hqsplit370GroupOf(id, title) {
  var nid = _hqsplit370NormId(id);
  if (nid && _hqsplit370KeepIds[nid]) return 'other';
  if (nid && _hqsplit370Known[nid]) return _hqsplit370Known[nid];
  if (nid) {
    if (/^(tax|funds|fin|cash|cost)/.test(nid)) return 'fin';
    if (/^(reg|compliance|gov|law|audit)/.test(nid)) return 'reg';
    if (/^(employee|org|hr|talent|people)/.test(nid)) return 'people';
    if (/^(family|resident|wealth|life|social|marry)/.test(nid)) return 'life';
    if (/^(supply|inv\d|equip|utility|marketing|store|kitchen|delivery|order|causal)/.test(nid)) return 'ops';
  }
  var t = String(title == null ? '' : title);
  for (var i = 0; i < _hqsplit370TitleWords.length; i++) {
    var words = _hqsplit370TitleWords[i][1];
    for (var j = 0; j < words.length; j++) {
      if (t.indexOf(words[j]) >= 0) return _hqsplit370TitleWords[i][0];
    }
  }
  return 'other';
}
function _hqsplit370Children(root) {
  if (!root) return [];
  if (Array.isArray(root)) return root.slice();
  var kids = root.children || root.childNodes;
  if (kids && typeof kids.length === 'number') {
    var out = [];
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] && (kids[i].nodeType == null || kids[i].nodeType === 1)) {
        out.push(kids[i]);
      }
    }
    return out;
  }
  return [];
}
function _hqsplit370TitleOf(card) {
  try {
    if (card.querySelector) {
      var h = card.querySelector('h4');
      if (h && h.textContent && String(h.textContent).trim()) {
        return String(h.textContent).trim();
      }
    }
  } catch (e) {}
  if (card.dataset && card.dataset.title) return String(card.dataset.title);
  try {
    if (card.getAttribute) {
      var dt = card.getAttribute('data-title');
      if (dt) return String(dt);
    }
  } catch (e) {}
  var txt = String(card.textContent == null ? '' : card.textContent);
  return txt.split('\n')[0].trim().slice(0, 60);
}
function _hqsplit370Protected(card) {
  var nid = _hqsplit370NormId(card && card.id);
  if (nid && _hqsplit370KeepIds[nid]) return true;
  try {
    if (card.querySelector &&
        (card.querySelector('#deptTbl') ||
         card.querySelector('#hqDecorBtn'))) return true;
  } catch (e) {}
  return false;
}
/* 空着的容器不算一张卡：挂载没来时留下的空盒子不计数、
 * 也不摆弄，免得按钮上的张数对不上眼前看到的卡。 */
function _hqsplit370IsEmpty(card) {
  if (String(card.textContent == null ? '' : card.textContent).trim()) {
    return false;
  }
  if (card.children && card.children.length) return false;
  if (card.innerHTML && String(card.innerHTML).trim()) return false;
  return true;
}
function _hqsplit370Cards(root) {
  return _hqsplit370Children(root).filter(function (card) {
    if (!card) return false;
    var tag = String(card.tagName == null ? '' : card.tagName).toLowerCase();
    if (tag === 'script' || tag === 'style') return false;
    var nid = _hqsplit370NormId(card.id);
    if (nid === 'hqsplit370bar' || nid === 'v365dir') return false;
    return !_hqsplit370IsEmpty(card);
  }).map(function (card) {
    var group = _hqsplit370Protected(card)
      ? 'other'
      : hqsplit370GroupOf(card.id, _hqsplit370TitleOf(card));
    return { card: card, group: group };
  });
}
function hqsplit370Counts(root) {
  var counts = { all: 0, ops: 0, fin: 0, reg: 0, people: 0, life: 0, other: 0 };
  _hqsplit370Cards(root).forEach(function (it) {
    counts.all += 1;
    counts[it.group] += 1;
  });
  return counts;
}
/* 摆哪一摊：这一摊的卡与没归类的卡摆出来，其余收起
 * 来；「全部」全都摆回来。收起前记下卡原先的样子，
 * 摆回来时原样恢复。回摆出与收起的张数。 */
function hqsplit370Apply(root, group) {
  var g = _hqsplit370IsGroup(group) ? group : 'all';
  _hqsplit370Current = g;
  var shown = 0, hidden = 0;
  var counts = { all: 0, ops: 0, fin: 0, reg: 0, people: 0, life: 0, other: 0 };
  _hqsplit370Cards(root).forEach(function (it) {
    counts.all += 1;
    counts[it.group] += 1;
    var show = g === 'all' || it.group === g || it.group === 'other';
    var card = it.card;
    if (!card.style) card.style = {};
    if (card._hqsplit370Display == null) {
      card._hqsplit370Display = card.style.display || '';
    }
    if (show) {
      card.style.display = card._hqsplit370Display;
      shown += 1;
    } else {
      card.style.display = 'none';
      hidden += 1;
    }
  });
  return { group: g, shown: shown, hidden: hidden,
    total: counts.all, counts: counts };
}
function _hqsplit370Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;',
      '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _hqsplit370BtnStyle(on) {
  return 'min-height:44px;min-width:44px;box-sizing:border-box;' +
    'max-width:100%;padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:13px;line-height:1.35;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    (on
      ? 'border:1px solid rgba(245,200,107,.95);' +
        'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B'
      : 'border:1px solid rgba(216,178,106,.65);' +
        'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
        'color:#F3EAD8');
}
function hqsplit370BarHTML(counts, current) {
  var c = counts || {};
  var cur = _hqsplit370IsGroup(current) ? current : 'all';
  var html = '<div style="box-sizing:border-box;max-width:100%;' +
    'display:flex;flex-wrap:wrap;gap:8px;align-items:center;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);border-radius:16px;' +
    'padding:10px 12px;color:#F3EAD8">';
  html += '<div style="box-sizing:border-box;max-width:100%;flex:1 1 100%;' +
    'font-size:12.5px;line-height:1.6;overflow-wrap:anywhere">' +
    '<b style="color:#E8C87E">☰ 总部这一页，想看哪一摊点哪一摊</b>' +
    '　卡多翻着累，先挑一摊看；没归进这几摊的卡一直摆着，' +
    '不会藏起来。点「全部」就都回来。</div>';
  _hqsplit370Groups.forEach(function (g) {
    var on = g.key === cur;
    var n = +c[g.key] || 0;
    html += '<button type="button" data-hqsplit370-group="' + g.key + '"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' style="' + _hqsplit370BtnStyle(on) + '">' +
      _hqsplit370Esc(g.mark + ' ' + g.label + ' · ' + n + ' 张' +
        (on ? ' · 正在看' : '')) + '</button>';
  });
  html += '</div>';
  return html;
}
function hqsplit370Bind(bar, root) {
  if (!bar || !bar.querySelectorAll || !root) return false;
  var btns = bar.querySelectorAll('[data-hqsplit370-group]');
  if (!btns || !btns.length) return false;
  Array.prototype.forEach.call(btns, function (b) {
    if (b._hqsplit370Bound) return;
    b._hqsplit370Bound = true;
    b.addEventListener('click', function () {
      var g = b.getAttribute
        ? b.getAttribute('data-hqsplit370-group') : '';
      var r = hqsplit370Apply(root, g);
      bar.innerHTML = hqsplit370BarHTML(r.counts, r.group);
      hqsplit370Bind(bar, root);
    });
  });
  return true;
}
/* 只把分组条按钮上的张数对齐：登记补认了新卡后调，
 * 原地改字、不重摆整条，条里后来添的钮与正在看的
 * 那一摊都照旧。 */
function hqsplit370RefreshCounts(root) {
  if (!root) return false;
  var bar = null;
  try {
    if (root.querySelector) bar = root.querySelector('#hqsplit370Bar');
  } catch (e) {}
  if (!bar && root.id === 'hqsplit370Bar') bar = root;
  if (!bar || !bar.querySelectorAll) return false;
  var counts = hqsplit370Counts(root);
  var btns = bar.querySelectorAll('[data-hqsplit370-group]');
  if (!btns || !btns.length) return false;
  var done = 0;
  Array.prototype.forEach.call(btns, function (b) {
    var key = b.getAttribute
      ? b.getAttribute('data-hqsplit370-group') : '';
    var g = null;
    _hqsplit370Groups.forEach(function (x) {
      if (x.key === key) g = x;
    });
    if (!g) return;
    var on = key === _hqsplit370Current;
    b.textContent = g.mark + ' ' + g.label + ' · ' +
      (+counts[key] || 0) + ' 张' + (on ? ' · 正在看' : '');
    if (b.setAttribute) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    done += 1;
  });
  return done > 0;
}
/* 总部页顶部摆分组条：secHQ 所有卡挂完后调用。重新
 * 打开总部页从「全部」看起，不记上回看的是哪一摊。 */
function hqsplit370Mount(B) {
  if (!B || typeof document === 'undefined' || !document.createElement) {
    return false;
  }
  try {
    if (B.querySelector && B.querySelector('#hqsplit370Bar')) return false;
  } catch (e) {}
  _hqsplit370Current = 'all';
  var bar = document.createElement('div');
  bar.id = 'hqsplit370Bar';
  if (!bar.style) { try { bar.style = {}; } catch (e) {} }
  bar.style.boxSizing = 'border-box';
  bar.style.maxWidth = '100%';
  bar.style.marginBottom = '12px';
  bar.innerHTML = hqsplit370BarHTML(hqsplit370Counts(B), 'all');
  if (B.insertBefore && B.firstChild) B.insertBefore(bar, B.firstChild);
  else if (B.appendChild) B.appendChild(bar);
  else return false;
  hqsplit370Bind(bar, B);
  return true;
}
/* ================= 总部分组查看结束 v3.70 ================= */
