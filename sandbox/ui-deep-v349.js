/* ================= 界面深优 v3.49（sandbox/ui-deep-v349.js） =================
 * v3.46–v3.48 六张新卡深优：汇报协作/委托经营/地图上的自家建筑/
 * 装修图册/名下房产出租买卖/这栋楼。字阶提档、焦点金圈、禁用态
 * 可读带虚线边、减少动态、小字去半透明提对比、危险钮弱化不抢眼；
 * 三处屋里顶栏按钮够高、选中钮带下划线加粗，不只靠颜色。只动
 * 样式呈现，不改数值/存档/文案；选择器只圈六卡与三处屋里顶栏。
 * 自己挂样式，重复拼入只挂一次。拼版须整文件带入。 */
var UI349_ROOTS = [
  '#orgReportCard', '#delegate347Card', '#scene3d346Box',
  '#assetlib348Box', '#property348Card', '#property3d348Card'
];
var UI349_TOPS = ['#decor3dRoot', '#hqDecorRoot', '#homeDecorRoot'];
function _ui349Sel(suffix) {
  return UI349_ROOTS.map(function (r) { return r + suffix; }).join(',');
}
function _ui349TopSel(suffix) {
  return UI349_TOPS.map(function (r) { return r + suffix; }).join(',');
}
var UI349_CSS = [
_ui349Sel('') + "{min-width:0;overflow-wrap:break-word;scroll-margin-top:70px;" +
" font-variant-numeric:tabular-nums}",
"/* 字阶提档：11→12、11.5→12.5、12→12.5、12.5→13 */",
_ui349Sel(' [style*="font-size:11.5px"]') +
"{font-size:12.5px!important;line-height:1.65}",
_ui349Sel(' [style*="font-size:11px"]') +
"{font-size:12px!important;line-height:1.6}",
_ui349Sel(' [style*="font-size:12px"]') +
"{font-size:12.5px!important;line-height:1.65}",
_ui349Sel(' [style*="font-size:12.5px"]') +
"{font-size:13px!important;line-height:1.65}",
_ui349Sel(' .cpNote') + "{font-size:12.5px;line-height:1.65;text-wrap:pretty}",
"/* 小字去半透明：深底上靠弱色分层，不靠看不清 */",
_ui349Sel(' [style*="opacity:.75"]') + ',' +
_ui349Sel(' [style*="opacity:.85"]') + ',' +
_ui349Sel(' [style*="opacity:.65"]') +
"{opacity:1!important;color:var(--mut)}",
"/* 触控与表单一律够高，长文案换行不截 */",
_ui349Sel(' button') + ',' + _ui349Sel(' select') + ',' +
_ui349Sel(' input') +
"{font:inherit;font-size:13px;min-height:44px;min-width:44px;line-height:1.5;" +
" white-space:normal;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
_ui349Sel(' select') + ',' + _ui349Sel(' input') +
"{max-width:100%;box-sizing:border-box;background:rgba(10,28,52,.88);color:#EAF2FB}",
"/* 禁用钮：原因写在钮上或提示里，去半透明、虚线边区分 */",
_ui349Sel(' button[disabled]') +
"{opacity:1!important;color:var(--mut);border-style:dashed!important;" +
" box-shadow:none!important;cursor:not-allowed}",
"/* 焦点金圈：键盘走查六卡不丢位置 */",
_ui349Sel(' button:focus-visible') + ',' +
_ui349Sel(' select:focus-visible') + ',' +
_ui349Sel(' input:focus-visible') +
"{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;" +
" box-shadow:0 0 0 4px rgba(240,154,31,.22)}",
"/* 选中态带字之外再加下划线加粗，不只靠颜色 */",
_ui349Sel(' button[aria-pressed="true"]') +
"{font-weight:900;text-decoration:underline;text-underline-offset:3px;" +
" box-shadow:inset 0 -3px 0 var(--gold,#F09A1F)}",
"/* 回执带：有话先看这句 */",
_ui349Sel(' [role="status"]') +
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0}",
"/* 危险钮弱化：卖房急售不做成最抢眼的钮 */",
'#property348Card .property348-danger' +
"{background:transparent!important;color:var(--mut);border:1px dashed rgba(255,122,107,.55)}",
'#property348Card .property348-danger:hover' +
"{color:#FF9D8A;border-style:solid}",
"/* 三处屋里顶栏：按钮够高、选中带下划线加粗、焦点金圈 */",
_ui349TopSel(' .d3-btn') + ',' + _ui349TopSel(' .hq3-btn') + ',' +
_ui349TopSel(' .hd3-btn') +
"{min-height:44px;min-width:44px;padding:10px 14px;line-height:1.5;" +
" touch-action:manipulation}",
_ui349TopSel(' .d3-btn.on') + ',' + _ui349TopSel(' .hq3-btn.on') + ',' +
_ui349TopSel(' .hd3-btn.on') +
"{font-weight:900;text-decoration:underline;text-underline-offset:3px}",
_ui349TopSel(' button:focus-visible') +
"{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;" +
" box-shadow:0 0 0 4px rgba(240,154,31,.22)}",
_ui349TopSel(' button[disabled]') +
"{opacity:1!important;color:#9fc6dd;border-style:dashed!important;cursor:not-allowed}",
"@media(prefers-reduced-motion:reduce){",
" " + _ui349Sel(' button') + ',' + _ui349Sel(' select') + ',' +
_ui349TopSel(' button') +
" {transition:none!important;animation:none!important}",
" " + _ui349Sel(' button:hover') + ',' + _ui349TopSel(' button:hover') +
" {transform:none!important}",
"}"
].join("\n");
var _ui349Installed = false;
function ui349Install() {
  if (_ui349Installed) return false;
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    if (document.getElementById && document.getElementById('ui349Style')) { _ui349Installed = true; return false; }
    var style = document.createElement('style');
    style.id = 'ui349Style';
    style.textContent = UI349_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui349Installed = true;
  return true;
}
try { ui349Install(); } catch (e) {}
