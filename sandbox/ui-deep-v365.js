/* ================= 界面深查修复与零重叠 v3.65（sandbox/ui-deep-v365.js） =================
 * 全面深查后修内部层：新卡选店按钮未选中态可读、左导航一屏
 * 放下、底卡副标签与待办不裁切、右面板长词不断字、总部
 * 长页加去处目录。纯视觉与定位，不改经营数值、不落存档键。 */
var V365_CSS = [
  /* 奶油底按钮一律深字，压过深玻璃全局浅字 */
  '#sheet button[style*="background:#fbf6ea"],#sheetBody button[style*="background:#fbf6ea"]' +
    '{color:#17352b!important;font-weight:800}',
  '#sheet button[style*="background:#fbf6ea"] *,#sheetBody button[style*="background:#fbf6ea"] *' +
    '{color:#17352b!important}',
  /* 左导航 15 颗一屏：紧凑行高、隐藏副标、底部渐隐提示可滚 */
  '@media (min-width:961px){#rail{gap:2px!important;padding:8px 6px 14px!important;' +
    'mask-image:linear-gradient(180deg,#000 calc(100% - 18px),transparent)}' +
    '#rail button{min-height:36px!important;height:36px;padding:3px 2px!important;gap:2px!important;font-size:11.5px}' +
    '#rail button .sub{display:none!important}#rail button .ic{font-size:14px;line-height:1}}',
  '@media (min-width:961px) and (max-height:860px){#rail{gap:1px!important;padding:6px 6px 10px!important}#rail button{min-height:30px!important;height:30px;font-size:11px}}',
  /* 底卡：副标签单行省略、待办行高锁定不贴底裁切 */
  '#bottom .kpi3 .d,#bottom .kpi3 .l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#bottom .todoRow,#bottom .rankRow{min-height:34px;align-items:center;overflow:hidden}',
  '#bottom .todoRow *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  /* 右面板：长词整词换行不断字，来源小字行距放宽 */
  '#cityPanel{overflow-wrap:normal;word-break:keep-all}',
  '#cityPanel .cpSrc,#cityPanel .cpCap{line-height:1.7;overflow-wrap:anywhere}',
  /* 新卡正文略放大行距，减轻文字墙 */
  '#employee362Box,#causal362Box,#funds363Box,#tax363Box,#causal363Box,#reg364Box,#causal364Box' +
    '{font-size:12.5px;line-height:1.65}',
  /* 总部去处目录：粘在抽屉正文顶部，不压内容 */
  '#v365Dir{position:sticky;top:-16px;z-index:8;display:flex;flex-wrap:wrap;gap:6px;' +
    'padding:10px 12px;margin:-16px -18px 14px;background:rgba(13,30,54,.94);' +
    'border-bottom:1px solid rgba(245,200,107,.35);box-sizing:border-box}',
  '#v365Dir button{min-height:36px;padding:6px 12px;border-radius:999px;cursor:pointer;' +
    'background:rgba(125,195,255,.14);color:#FFF3D6!important;border:1px solid rgba(245,200,107,.45);' +
    'font-weight:800;font-size:12.5px;white-space:nowrap}',
  '#v365Dir button:focus-visible{outline:2px solid #F5C86B;outline-offset:2px}',
].join('\n');
var V365_DIR = [
  ['employee362Box', '员工运营'], ['causal362Box', '天气传到店里'],
  ['funds363Box', '资金结算'], ['tax363Box', '税务台账'],
  ['causal363Box', '街坊的钱'], ['reg364Box', '市场监管'],
  ['causal364Box', '扩张传回店里'],
];
function v365Directory() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) return false;
    var body = document.getElementById('sheetBody');
    if (!body || document.getElementById('v365Dir')) return false;
    var present = V365_DIR.filter(function (d) {
      return !!document.getElementById(d[0]);
    });
    if (present.length < 3) return false;
    var nav = document.createElement('div');
    nav.id = 'v365Dir';
    present.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = d[1];
      b.setAttribute('data-v365-go', d[0]);
      b.addEventListener('click', function () {
        var el = document.getElementById(d[0]);
        if (el && el.scrollIntoView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      nav.appendChild(b);
    });
    if (body.firstChild) body.insertBefore(nav, body.firstChild);
    else body.appendChild(nav);
    return true;
  } catch (e) { return false; }
}
var _v365Watching = false;
function v365Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v365-style');
    if (old) { old.textContent = V365_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v365-style';
      el.textContent = V365_CSS;
      document.head.appendChild(el);
    }
    v365Directory();
    if (!_v365Watching && typeof setInterval === 'function') {
      _v365Watching = true;
      setInterval(v365Directory, 1200);
    }
    return true;
  } catch (e) { return false; }
}
v365Install();
/* ================= 界面深查修复与零重叠结束 v3.65 ================= */
