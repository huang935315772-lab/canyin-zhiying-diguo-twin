/* ================= 零重叠旧残留横向溢出加固 v3.76（sandbox/ui-deep-v376.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v375.js 之后、
 * hqsplit376.js 之后（本层给常看与最近那一行同口径
 * 兜底）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行挂载（文件末尾 v376Install()，与 v3.75 同法），
 * 集成组也可显式调 ui376Mount()，重复调不会摆出第二份。
 * 老板原话（2026-12-17）：旧 UI 清掉后界面横向拉长、
 * 信息溢出；另有顶栏下旧空带与背面重叠的前车之鉴。
 * v3.73/v3.75 已钳壳层、改完整换行；这一层再加固：
 * 一、空带残留一律不占位：页签带、播报带、空卡、空的
 *     本版挂载框只要里头真没东西就不摆那条带、不留边
 *     框与内距；一旦有内容照常摆出，不藏真东西。
 * 二、常看与最近那一行（hqsplit376）同口径：整行换行、
 *     卡名按钮可收窄完整换行、按钮不小于 44px；跳卡
 *     落点留出页眉的空，不被页眉压住卡名。
 * 三、长数字与长单号完整断行且对齐：金额、单号这类
 *     一长串在卡里表里断得开、数字等宽对齐，不横着
 *     溢出去，也不靠省略号藏掉尾巴。
 * 四、折叠行、分组框、画布与媒体不超容器：折叠标题
 *     完整换行、点按区不小于 44px，画布只钳宽不改高
 *     （地图画布不受影响）。
 * 五、键盘焦点金边收在元素内侧：焦点看得清，又不往
 *     外溢一圈压到旁边的卡。
 * 六、本版新卡（376 结尾的挂载区）同 v3.75 口径：宽表
 *     卡内横滚、按钮不小于 44px、长话断行。
 * 七、1280 / 1440 / 1920 三档逐档复核：底卡四列可收
 *     窄、右面板与抽屉不出界、大屏抽屉封顶不拉满；
 *     三档都要逐页目检内容完整，不只看有没有横滚。
 * 纯视觉/查看层：不改经营数值、不落存档键。 */
var V376_CSS = [
  /* —— 一、空带残留不占位：真没东西就不摆那条带 —— */
  '#sheetTabs:empty,#ticker:empty{display:none!important;' +
    'padding:0!important;min-height:0!important;border:0!important;' +
    'margin:0!important}',
  '#sheetBody .miniCard:empty,#bottom .bcard:empty,' +
    '#cityPanel .miniCard:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="376Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  /* —— 二、常看与最近那一行 + 跳卡落点不被页眉压住 —— */
  '#hqsplit376Row{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;flex-wrap:wrap}',
  '#hqsplit376Chips{display:inline-flex;flex-wrap:wrap;gap:8px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  '.hqsplit376Item{display:inline-flex;flex-wrap:wrap;gap:4px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  '.hqsplit376Chip,.hqsplit376PinBtn,.hqsplit376ClearBtn{' +
    'min-height:44px;min-width:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#hqsplit376Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '.hqsplit376Pinned{outline:2px solid rgba(245,200,107,.9);' +
    'outline-offset:-2px}',
  '#sheetBody>*{scroll-margin-top:12px;min-width:0;max-width:100%;' +
    'box-sizing:border-box}',
  /* —— 三、长数字长单号完整断行、数字等宽对齐 —— */
  '#sheetBody td,#sheetBody th,#cityPanel td,#cityPanel th,' +
    '#bottom td,#bottom th{overflow-wrap:anywhere;' +
    'word-break:break-word;min-width:0;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody .num,#cityPanel .num,#bottom .num,' +
    '#sheetBody [class*="amt"],#bottom [class*="amt"]{' +
    'overflow-wrap:anywhere;min-width:0;max-width:100%;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody a,#cityPanel a,#bottom a{overflow-wrap:anywhere;' +
    'max-width:100%}',
  /* —— 四、折叠行、分组框、画布与媒体不超容器 —— */
  '#sheetBody details,#cityPanel details{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden}',
  '#sheetBody summary,#cityPanel summary{min-height:44px;' +
    'max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;' +
    'line-height:1.5}',
  '#sheetBody fieldset,#cityPanel fieldset{min-width:0;max-width:100%;' +
    'box-sizing:border-box}',
  '#sheetBody legend,#cityPanel legend{max-width:100%;' +
    'overflow-wrap:anywhere}',
  '#sheetBody canvas,#cityPanel canvas,#bottom canvas{' +
    'max-width:100%;box-sizing:border-box}',
  '#sheetBody iframe,#sheetBody embed,#sheetBody object{' +
    'max-width:100%;box-sizing:border-box}',
  /* —— 五、键盘焦点金边收在内侧，不压旁边的卡 —— */
  '#sheetBody :focus-visible,#cityPanel :focus-visible,' +
    '#bottom :focus-visible,#top :focus-visible,' +
    '#rail :focus-visible{outline:2px solid rgba(245,200,107,.95);' +
    'outline-offset:-2px}',
  /* —— 六、本版新卡同口径：宽表卡内横滚、按钮够大 —— */
  '#sheetBody [id$="376Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere}',
  '#sheetBody [id$="376Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="376Box"] td,#sheetBody [id$="376Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="376Box"] button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="376Box"] input,#sheetBody [id$="376Box"] select,' +
    '#sheetBody [id$="376Box"] textarea{max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id$="376Box"] img,#sheetBody [id$="376Box"] svg{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  /* —— 壳层与弹层四边钳制复核（接 v3.75，不回退） —— */
  'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;' +
    'box-sizing:border-box}',
  '#twin>*{min-width:0;min-height:0;box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100dvw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  '#toast,#popBox{max-width:calc(100dvw - 32px);' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '[role="dialog"]{max-width:calc(100dvw - 32px);' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  /* —— 七、三档逐档复核：列可收窄、面板不出界 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;' +
    'box-sizing:border-box}' +
    '#sheet{max-width:calc(100dvw - 24px);' +
    'max-height:calc(100dvh - 24px)}' +
    '#toast,#popBox{max-width:calc(100dvw - 24px)}}',
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;' +
    'box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 40px));' +
    'max-height:calc(100dvh - 40px)}}',
  '@media (min-width:1441px) and (max-width:1920px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;' +
    'box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 48px));' +
    'max-height:calc(100dvh - 48px)}' +
    '#toast{max-width:min(560px,calc(100dvw - 48px))}}',
  '@media (min-width:1921px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#sheet{max-width:min(1200px,calc(100dvw - 64px));' +
    'max-height:calc(100dvh - 64px)}' +
    '#toast{max-width:min(560px,calc(100dvw - 64px))}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#toast{transition:none!important}' +
    '#sheetBody,#cityPanel{scroll-behavior:auto}}',
].join('\n');
function v376Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('v376-style');
    if (el && el.textContent === V376_CSS) return false;
    return v376Install();
  } catch (e) { return false; }
}
var _v376Watching = false;
function v376Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('v376-style');
    if (old) { old.textContent = V376_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v376-style';
      el.textContent = V376_CSS;
      document.head.appendChild(el);
    }
    if (!_v376Watching && typeof setInterval === 'function') {
      _v376Watching = true;
      setInterval(v376Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui376Mount() { return v376Install(); }
v376Install();
/* ================= 零重叠旧残留横向溢出加固结束 v3.76 ================= */
