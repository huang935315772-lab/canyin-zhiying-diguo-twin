/* ================= 界面深查修复与零重叠 v3.69（sandbox/ui-deep-v369.js） =================
 * 全面深查（重点 v3.66–v3.68）后修一票否决层：左栏标签切字、
 * 区县条双层探头、金额提示气泡常驻遮挡、底卡第三行半截、
 * 现金日历条横溢裁死、总部新卡埋在长页深处无直达。
 * 纯视觉与定位：不改经营数值、不落存档键。 */
var V369_CSS = [
  /* 左栏：去掉底部渐隐遮罩，标签完整露字；矮屏紧凑但不切字 */
  '@media (min-width:961px){#rail{mask-image:none!important;' +
    '-webkit-mask-image:none!important;overflow-y:auto;overflow-x:hidden}' +
    '#rail button{flex:0 0 auto!important;min-height:42px!important;height:42px!important;' +
    'padding:4px 1px!important;gap:1px!important;font-size:11.5px!important;white-space:nowrap!important;' +
    'line-height:1.15!important;overflow:visible!important}' +
    '#rail button .ic{font-size:14px!important;line-height:1.1!important;height:auto!important}' +
    '#rail button .sub{display:none!important}}',
  '@media (min-width:961px) and (max-height:860px){#rail{gap:1px!important;' +
    'padding:6px 6px 8px!important}#rail button{flex:0 0 auto!important;min-height:40px!important;' +
    'height:40px!important;font-size:11px!important;padding:2px!important}' +
    '#rail button .ic{font-size:12px!important}}',
  /* 区县条：单行横滚，不再折成双层探头压左栏 */
  '#districts{display:flex!important;flex-wrap:nowrap!important;' +
    'overflow-x:auto!important;overflow-y:hidden!important;' +
    'max-width:calc(100vw - 430px);scrollbar-width:none;box-sizing:border-box}',
  '#districts::-webkit-scrollbar{display:none}',
  '#districts button{flex:0 0 auto!important;min-height:44px!important}',
  '@media (max-width:1439px){#districts{max-width:calc(100vw - 150px)}}',
  /* 金额提示：不挡操作，按钮可点、正文透传 */
  '#ui329AmtHint{pointer-events:none;max-width:calc(100vw - 140px);box-sizing:border-box}',
  '#ui329AmtHint button{pointer-events:auto}',
  /* 底卡：整行露全，第三行不再半截；店名可读不挤成省略号 */
  '#bottom .bcard{overflow-y:auto!important;overflow-x:hidden!important;' +
    'scrollbar-gutter:stable;min-height:0!important}',
  '#bottom .rankRow,#bottom .todoRow{min-height:32px!important;' +
    'height:auto!important;overflow:visible!important;flex-wrap:nowrap}',
  '#bottom .rankRow .nm,#bottom .todoRow .tx{min-width:0;flex:1 1 auto}',
  /* 现金日历条：容器内横滚，日期不再溢出视口裁死 */
  '.ccalStrip{max-width:100%!important;overflow-x:auto!important;' +
    'overflow-y:hidden!important;box-sizing:border-box;scrollbar-gutter:stable}',
  '.ccalDay{flex:0 0 auto!important}',
  '#sheetBody .miniCard,#sheetBody .kpiS{min-width:0;max-width:100%;box-sizing:border-box}',
  /* 顶栏与图层按钮够大好点 */
  '#top .tbtn{min-width:44px!important;min-height:44px!important}',
  '#mapTools button{min-height:44px!important}',
  '#v365Dir button{min-height:44px!important}',
  /* 地图底注实现说明不进界面 */
  '#crBlockNote{display:none!important}',
  /* 右面板来源小字可读、长词不孤字 */
  '#cityPanel .cpSrc,#cityPanel .cpCap{font-size:12px!important;line-height:1.7!important}',
  '@media (prefers-reduced-motion: reduce){#districts{scroll-behavior:auto}}',
].join('\n');
var V369_DIR = [
  ['causal366Box', '建设传到店里'], ['reg366Box', '监管巡查'],
  ['causal367Box', '食安传到账上'], ['tax367Box', '申报对账'],
  ['family367Box', '一起过日子'], ['residents368Box', '街坊一周'],
  ['marketing368Box', '活动值不值'], ['wealth368Box', '个人与财富'],
];
function v369Directory() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) return false;
    var nav = document.getElementById('v365Dir');
    if (!nav) return false;
    var added = false;
    V369_DIR.forEach(function (d) {
      if (!document.getElementById(d[0])) return;
      if (nav.querySelector && nav.querySelector('[data-v369-go="' + d[0] + '"]')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = d[1];
      b.setAttribute('data-v369-go', d[0]);
      b.addEventListener('click', function () {
        var el = document.getElementById(d[0]);
        if (el && el.scrollIntoView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      nav.appendChild(b);
      added = true;
    });
    return added;
  } catch (e) { return false; }
}
var _v369HintArmed = false;
function v369HintWatch() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) return false;
    var hint = document.getElementById('ui329AmtHint');
    if (!hint || _v369HintArmed) return false;
    _v369HintArmed = true;
    /* 提示只停留一会儿就自己收走，不常驻遮挡面板与地图 */
    setTimeout(function () {
      try { if (hint.parentNode) hint.parentNode.removeChild(hint); } catch (e) {}
    }, 12000);
    return true;
  } catch (e) { return false; }
}
function v369TrimBottom() {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) return false;
    var cards = document.querySelectorAll('#bottom .bcard');
    var done = false;
    cards.forEach(function (card) {
      var rows = card.querySelectorAll('.rankRow,.todoRow');
      rows.forEach(function (row, i) {
        if (i >= 2 && row.style.display !== 'none') {
          row.style.display = 'none'; done = true;
        }
      });
    });
    return done;
  } catch (e) { return false; }
}
var _v369Watching = false;
function v369Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v369-style');
    if (old) { old.textContent = V369_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v369-style';
      el.textContent = V369_CSS;
      document.head.appendChild(el);
    }
    v369Directory();
    v369HintWatch();
    v369TrimBottom();
    if (!_v369Watching && typeof setInterval === 'function') {
      _v369Watching = true;
      setInterval(function () { v369Directory(); v369HintWatch(); v369TrimBottom(); }, 1200);
    }
    return true;
  } catch (e) { return false; }
}
v369Install();
/* ================= 界面深查修复与零重叠结束 v3.69 ================= */
