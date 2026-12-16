/* ================= 界面深优 v3.53（sandbox/ui-deep-v353.js） =================
 * v3.50–v3.52 四处新界面深优：认识的人/去城里走走（沉浸暖调）、
 * 政府监管（企业冷调）、机构地图面板与四类开关钮（地图纸面）。
 * 字阶提档、小字去半透明提对比、按钮一律够高、禁用态可读带
 * 虚线边、键盘焦点金圈（纸面上用深金）、选中/展开带字带形
 * 不只靠颜色、回执带、减少动态。只动样式呈现，不改数值/
 * 存档/文案；选择器只圈四处。自己挂样式，重复拼入只挂一次。
 * 拼版须整文件带入。 */
var UI353_ROOTS = [
  '#social350Box', '#social351Box', '#gov352Box', '#gov352-panel'
];
var UI353_DARK = ['#social350Box', '#social351Box', '#gov352Box'];
function _ui353Sel(roots, suffix) {
  return roots.map(function (r) { return r + suffix; }).join(',');
}
var UI353_CSS = [
_ui353Sel(UI353_ROOTS, '') +
"{min-width:0;overflow-wrap:break-word;scroll-margin-top:70px;" +
" font-variant-numeric:tabular-nums}",
/* 地图面板别顶出屏幕：高了自己滚 */
"#gov352-panel{max-height:calc(100vh - 24px);overflow-y:auto;" +
" overscroll-behavior:contain;border-radius:14px}",
"/* 字阶提档：12→12.5，行高放宽，长句好读 */",
_ui353Sel(UI353_ROOTS, ' [style*="font-size:12px"]') +
"{font-size:12.5px!important;line-height:1.65}",
_ui353Sel(UI353_ROOTS, ' [style*="font-size:13px"]') +
"{line-height:1.65}",
"/* 小字去半透明：深底靠弱色分层，不靠看不清 */",
_ui353Sel(UI353_DARK, ' [style*="opacity:.75"]') + ',' +
_ui353Sel(UI353_DARK, ' [style*="opacity:.8"]') + ',' +
_ui353Sel(UI353_DARK, ' [style*="opacity:.85"]') +
"{opacity:1!important;color:var(--mut)}",
"/* 纸面小字加深一档，浅底上也读得清 */",
'#gov352-panel [style*="color:#8a7f6a"],button[data-gov352-cat][aria-pressed="false"]' +
"{color:#6f6450!important}",
"/* 触控一律够高够宽，长文案换行不截 */",
_ui353Sel(UI353_ROOTS, ' button') + ',button[data-gov352-cat]' +
"{font:inherit;font-size:13px;min-height:44px;min-width:44px;line-height:1.5;" +
" white-space:normal;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
"@media(hover:hover){",
" " + _ui353Sel(UI353_DARK, ' button:not([disabled]):hover') +
" {filter:brightness(1.18)}",
" #gov352-panel button:not([disabled]):hover," +
" button[data-gov352-cat]:hover{border-color:#b96a00!important}",
"}",
"/* 禁用钮：原因已写在钮上，去半透明、虚线边区分 */",
_ui353Sel(UI353_ROOTS, ' button[disabled]') +
"{opacity:1!important;color:var(--mut);border-style:dashed!important;" +
" box-shadow:none!important;cursor:not-allowed}",
"/* 焦点金圈：键盘走查四处不丢位置 */",
_ui353Sel(UI353_DARK, ' button:focus-visible') +
"{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;" +
" box-shadow:0 0 0 4px rgba(240,154,31,.22)}",
"#gov352-panel button:focus-visible,button[data-gov352-cat]:focus-visible" +
"{outline:2px solid #b96a00;outline-offset:2px;" +
" box-shadow:0 0 0 4px rgba(185,106,0,.20)}",
"/* 选中带字带形：场所钮加勾、开关钮明说已关，不只靠颜色 */",
'#social351Box button[aria-pressed="true"]' +
"{font-weight:900;text-decoration:underline;text-underline-offset:3px;" +
" box-shadow:inset 0 -3px 0 var(--gold,#F09A1F)}",
'#social351Box button[aria-pressed="true"]::after{content:" ✓"}',
'button[data-gov352-cat][aria-pressed="true"]' +
"{font-weight:900;box-shadow:inset 0 -3px 0 currentColor}",
'button[data-gov352-cat][aria-pressed="false"]' +
"{border-style:dashed!important}",
'button[data-gov352-cat][aria-pressed="false"]::after' +
'{content:"（已关）";font-size:12px}',
"/* 展开的行加粗带左杠，一眼看出正看着谁 */",
_ui353Sel(UI353_DARK, ' button[aria-expanded="true"]') +
"{font-weight:700;box-shadow:inset 3px 0 0 var(--gold,#F09A1F);" +
" padding-left:10px!important}",
"/* 回执带：刚办的事先看这句，三处各随自家色调 */",
'#social350Box [role="status"],#social351Box [role="status"]' +
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.09);" +
" padding:8px 12px;border-radius:0 10px 10px 0;line-height:1.65}",
'#gov352Box [role="status"]' +
"{border-left:3px solid #7fb0dd;background:rgba(90,140,200,.12);" +
" padding:8px 12px;border-radius:0 10px 10px 0;line-height:1.65}",
"@media(prefers-reduced-motion:reduce){",
" " + _ui353Sel(UI353_ROOTS, ' button') +
",button[data-gov352-cat]{transition:none!important;animation:none!important}",
" " + _ui353Sel(UI353_ROOTS, ' button:hover') +
" {filter:none!important;transform:none!important}",
"}"
].join("\n");
var _ui353Installed = false;
function ui353Install() {
  if (_ui353Installed) return false;
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    if (document.getElementById && document.getElementById('ui353Style')) { _ui353Installed = true; return false; }
    var style = document.createElement('style');
    style.id = 'ui353Style';
    style.textContent = UI353_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui353Installed = true;
  return true;
}
try { ui353Install(); } catch (e) {}
