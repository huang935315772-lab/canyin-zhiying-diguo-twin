/* ================= 横向溢出与拉伸防护加固 v3.75（sandbox/ui-deep-v375.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v373 之后、hqsplit375
 * 之后（v3.74 无 ui-deep 文件，本层直接接 v3.73）；同步
 * twin 仓库 sandbox/ 镜像再拼版。本文件自执行挂载（文件
 * 末尾 v375Install()，与 v3.73 同法），集成组也可显式调
 * ui375Mount()，重复调不会摆出第二份。
 * 老板原话（2026-12-17）：旧 UI 清掉后整个界面横向拉长、
 * 很多功能信息溢出屏幕。v3.73 已把壳层钳回视口、被省略号
 * 裁掉的话改成完整换行；这一层再往根上加固，防的是同一
 * 类事换个地方再冒出来：
 * 一、横排与竖排的格子不许被内容撑宽：顶栏、底卡、面板、
 *     抽屉里的每一格都留一句「可以收窄」，长店名、长数字
 *     再宽也只在自己格里换行，不把整行顶出屏幕。
 * 二、长话长词完整断行：没有空格的一长串（单号、店名、
 *     一串数字）在卡里、表里、底卡里都断得开，不横着溢
 *     出去，也不靠省略号把话藏掉。
 * 三、宽表在自己的框里横滚：表再宽也只在卡内滚，页面本
 *     身不横滚；表头与格子里的长话照样换行。本版新卡
 *     （374/375 结尾的挂载区）同此口径。
 * 四、按钮、输入框、下拉框、图片不超自己的容器，按钮不
 *     小于 44px；下拉框里的话太长时在框内收尾，不撑宽。
 * 五、面板与弹层四边钳视口：抽屉、推送、地图弹层、对话
 *     框都留边，1920 以上的大屏抽屉也不再被拉满整屏，
 *     内容不横向拉长变形。
 * 六、1280 / 1440 / 1920 三档逐档复核：每一档底卡四列都
 *     是「可以收窄」的列，右面板、抽屉、顶栏、底栏不出
 *     界；三档都要逐页目检内容完整，不只看有没有横滚。
 * 纯视觉/查看层：不改经营数值、不落存档键。 */
var V375_CSS = [
  /* —— 一、壳层与格子：可以收窄，内容撑不宽整行 —— */
  'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip;' +
    '-webkit-text-size-adjust:100%;text-size-adjust:100%}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;' +
    'box-sizing:border-box}',
  '#twin>*{min-width:0;min-height:0;box-sizing:border-box}',
  '#top,#bottom,#ticker{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden}',
  '#top>*,#ticker>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#bottom>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#center{max-width:100%;min-width:0;overflow:hidden}',
  '#cityPanel{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}',
  '#cityPanel>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#sheetBody{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden;scrollbar-gutter:stable}',
  '#sheetBody>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '.miniCard,.bcard{min-width:0;max-width:100%;box-sizing:border-box;' +
    'overflow-x:hidden}',
  '.miniCard>*,.bcard>*{min-width:0;max-width:100%;box-sizing:border-box}',
  /* —— 二、长话长词完整断行，不溢出、不藏话 —— */
  '#sheetBody h3,#sheetBody h4,#sheetBody p,#sheetBody li,' +
    '#sheetBody label,#cityPanel h3,#cityPanel p,#cityPanel li,' +
    '#bottom h3,#bottom p,#bottom li{overflow-wrap:anywhere;' +
    'word-break:break-word;max-width:100%}',
  '#sheetBody pre,#sheetBody code{white-space:pre-wrap;' +
    'overflow-wrap:anywhere;max-width:100%;box-sizing:border-box}',
  '#bottom .kpi3,#bottom .rankRow,#bottom .todoRow{min-width:0;' +
    'max-width:100%;box-sizing:border-box}',
  '#bottom .kpi3 *{min-width:0;overflow-wrap:anywhere}',
  /* —— 三、宽表卡内横滚，页面不横滚 —— */
  '#sheetBody .tblWrap,#cityPanel .tblWrap{max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:auto;' +
    'overflow-y:hidden;scrollbar-gutter:stable}',
  '#sheetBody table,#cityPanel table{max-width:100%;' +
    'box-sizing:border-box;font-variant-numeric:tabular-nums}',
  '#sheetBody td,#sheetBody th,#cityPanel td,#cityPanel th{' +
    'overflow-wrap:anywhere;word-break:break-word;min-width:0}',
  '#sheetBody [id$="374Box"],#sheetBody [id$="375Box"]{' +
    'max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden;overflow-wrap:anywhere}',
  '#sheetBody [id$="374Box"] table,#sheetBody [id$="375Box"] table{' +
    'display:block;max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'box-sizing:border-box;scrollbar-gutter:stable;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="374Box"] td,#sheetBody [id$="374Box"] th,' +
    '#sheetBody [id$="375Box"] td,#sheetBody [id$="375Box"] th{' +
    'overflow-wrap:anywhere}',
  /* —— 四、按钮与输入不超容器，按钮不小于 44px —— */
  '#sheetBody button,#cityPanel button,#bottom button{' +
    'max-width:100%;box-sizing:border-box;white-space:normal;' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="374Box"] button,#sheetBody [id$="375Box"] button{' +
    'min-height:44px}',
  '#sheetBody input,#sheetBody select,#sheetBody textarea,' +
    '#cityPanel input,#cityPanel select,#bottom input,' +
    '#bottom select{max-width:100%;min-width:0;box-sizing:border-box}',
  '#sheetBody select,#cityPanel select{text-overflow:ellipsis}',
  '#sheetBody img,#sheetBody svg,#sheetBody video,' +
    '#cityPanel img,#cityPanel svg,#bottom img,#bottom svg{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  /* 总部找卡行（hqsplit375）同口径：输入框可收窄、整行换行 */
  '#hqsplit375Tools{max-width:100%;min-width:0;box-sizing:border-box;' +
    'flex-wrap:wrap}',
  '#hqsplit375Q{flex:1 1 180px;min-width:0;max-width:100%;' +
    'min-height:44px;box-sizing:border-box}',
  '.hqsplit375Btn{min-height:44px;max-width:100%;box-sizing:border-box;' +
    'white-space:normal;overflow-wrap:anywhere}',
  '#hqsplit375Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '#hqsplit370Bar{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}',
  '#hqsplit370Bar button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  /* —— 五、面板与弹层四边钳视口 —— */
  '#sheetWrap{padding:16px;box-sizing:border-box;max-width:100dvw}',
  '#sheet{max-width:min(1120px,calc(100dvw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  '#toast{max-width:calc(100dvw - 32px);box-sizing:border-box;' +
    'overflow-wrap:anywhere}',
  '#popBox{max-width:calc(100dvw - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-wrap:anywhere}',
  '#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable}',
  '[role="dialog"]{max-width:calc(100dvw - 32px);' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  /* —— 六、三档逐档复核：列可收窄、面板不出界 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#top,#ticker{max-width:100%;min-width:0;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;' +
    'box-sizing:border-box}' +
    '#sheet{max-width:calc(100dvw - 24px);' +
    'max-height:calc(100dvh - 24px)}' +
    '#sheetWrap{padding:12px}' +
    '#toast,#popBox{max-width:calc(100dvw - 24px)}}',
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#twin{max-width:100dvw;box-sizing:border-box}' +
    '#top,#ticker{max-width:100%;min-width:0;box-sizing:border-box}' +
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
    '#top,#ticker{max-width:100%;min-width:0;box-sizing:border-box}' +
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
  /* 1920 以上大屏：抽屉封顶不拉满，内容不横向拉长变形 */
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
function v375Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('v375-style');
    if (el && el.textContent === V375_CSS) return false;
    return v375Install();
  } catch (e) { return false; }
}
var _v375Watching = false;
function v375Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('v375-style');
    if (old) { old.textContent = V375_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v375-style';
      el.textContent = V375_CSS;
      document.head.appendChild(el);
    }
    if (!_v375Watching && typeof setInterval === 'function') {
      _v375Watching = true;
      setInterval(v375Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui375Mount() { return v375Install(); }
v375Install();
/* ================= 横向溢出与拉伸防护加固结束 v3.75 ================= */
