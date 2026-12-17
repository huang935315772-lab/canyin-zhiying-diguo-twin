/* ================= 全面深查UI深优零重叠 v3.73（sandbox/ui-deep-v373.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v372 之后；同步 twin
 * 仓库 sandbox/ 镜像再拼版。本文件自执行挂载（文件末尾
 * v373Install()，与 v3.72 同法），集成组也可显式调
 * ui373Mount()，重复调不会摆出第二份。
 * 一、推送避让：面板开着时，城里来的推送不再盖在面板正中
 *     的卡上，改停到面板下方的空处，老板照样看得见、点得
 *     到「查看」；窗口矮到下方没空处时，推送先退到面板后
 *     面，绝不遮正在看的内容。面板一关，推送回原位。
 * 二、总部去处条右端黑块清除：那条横滚的去处名牌原先被
 *     宽度钳住、右端空出一截深色块盖住名牌；现在整条铺满
 *     面板宽度，名牌横滚到底也完整露字。
 * 三、空页签带清除：资本、城里的动静、设置这几页没有页签
 *     时，页眉下不再留一条深色空带，内容直接衔接页眉；
 *     有页签的页照旧。
 * 四、全国版图图例完整可见：版图高度收一档，图例（已布局
 *     /扩张中/候选/未开发）整行摆在面板里，不被底边裁掉。
 * 五、左导航一屏放下：十五颗按钮压缩间距，900 高的窗口里
 *     疏密、快捷键也露在眼前，不用滚、不藏折叠区；更矮的
 *     窗口再紧一档，实在放不下时留一条细滚动条作提示。
 * 六、卡片标题下虚线残影清除：标题下那截断断续续的金色
 *     虚线换成一根干净的细线，渐隐收尾。
 * 七、总部张数对齐：分组条「全部 · N 张」与小目录「一共
 *     N 张」说同一个数（去处条本身不算一张卡，源头已在
 *     ui-deep-v372 修正；本层再巡检对齐显示，防旧数残留）。
 * 八、横向拉长与信息溢出（老板反馈，最高优先）：旧空带清
 *     掉后界面被横向拉长、功能信息溢出屏幕。实测根容器
 *     本身没被拉伸（与窗口同宽、无缩放），真正溢出的是
 *     内容层：底卡排名店名、待办事项、右面板商圈来客行
 *     被单行省略号裁掉，底卡下沿内容贴底被切，选址卡
 *     文字在窄宽下挤成碎行。本层把这些改成完整换行露出，
 *     底卡行高让一点给内容，壳层四边再钳一遍，1280 /
 *     1440 / 1920 三档信息完整、不裁、不变形。
 * 纯视觉/查看层：不改经营数值、不落存档键。 */
var V373_CSS = [
  /* —— 一、推送避让：面板开着时停到面板下方空处，不盖卡 —— */
  '@media (min-height:760px){body:has(#sheetWrap.on) #toast{' +
    'top:auto!important;bottom:12px!important;z-index:700}}',
  /* 窗口矮、下方没空处：推送退到面板后面（面板层 650），不遮内容 */
  '@media (max-height:759px){body:has(#sheetWrap.on) #toast{z-index:640}}',
  /* —— 二、去处条铺满：负边距本为贴齐面板内壁，宽度须补回
     两侧内边距，否则右端空出深色块盖住名牌 —— */
  '#v365Dir{width:calc(100% + 36px)!important;max-width:none!important;box-sizing:border-box;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-width:none;' +
    'scroll-padding-right:12px}',
  '#v365Dir::-webkit-scrollbar{display:none}',
  '#v365Dir button{flex:0 0 auto;white-space:nowrap}',
  /* —— 三、空页签行不占高：没页签就不摆那条带 —— */
  '#sheetTabs:empty{display:none!important;padding:0!important;' +
    'min-height:0!important;border:0!important}',
  '#sheetTabs:not(:has(> button)){display:none!important;' +
    'padding:0!important;min-height:0!important;border:0!important}',
  /* —— 四、全国版图：图收一档高，图例整行进面板 —— */
  '#sheetBody #cnMap{display:block;width:100%;height:min(40dvh,360px)!important;' +
    'max-width:100%;box-sizing:border-box}',
  '#sheetBody #cnMap + div{flex-wrap:wrap;row-gap:4px;max-width:100%;' +
    'box-sizing:border-box}',
  /* —— 五、左导航一屏放下：十五颗全露，疏密/快捷键不藏 —— */
  '@media (min-width:961px){#rail{gap:1px!important;' +
    'padding:6px!important;overflow-y:auto;overflow-x:hidden;' +
    'scrollbar-width:thin;mask-image:none!important;' +
    '-webkit-mask-image:none!important}' +
    '#rail button{flex:0 0 auto!important;min-height:36px!important;' +
    'height:36px!important;padding:2px 1px!important;gap:0!important;' +
    'font-size:11.5px!important;line-height:1.15!important;' +
    'white-space:nowrap!important;overflow:visible!important}' +
    '#rail button .ic{font-size:13px!important;line-height:1.1!important;' +
    'height:auto!important}#rail button .sub{display:none!important}}',
  '@media (min-width:961px) and (max-height:860px){' +
    '#rail{gap:1px!important;padding:6px!important}' +
    '#rail button{min-height:34px!important;height:34px!important;' +
    'font-size:11px!important;padding:1px!important}' +
    '#rail button .ic{font-size:12px!important}}',
  /* —— 六、标题下虚线残影换干净细线：金线渐隐收尾 —— */
  '.miniCard h4{background-image:linear-gradient(90deg,' +
    'rgba(245,200,107,.85),rgba(245,200,107,0))!important;' +
    'background-repeat:no-repeat;background-size:64px 2px;' +
    'background-position:0 100%}',
  '.bcard h3,#cityPanel h3{background-image:linear-gradient(90deg,' +
    'rgba(245,200,107,.85),rgba(245,200,107,0))!important;' +
    'background-repeat:no-repeat;background-size:72px 2px;' +
    'background-position:0 100%}',
  /* —— 八、横向拉长与信息溢出：壳层钳死视口，内容完整露出 —— */
  'html,body{max-width:100dvw;overflow-x:hidden}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;box-sizing:border-box}',
  '#top,#bottom,#ticker{max-width:100%;box-sizing:border-box;min-width:0}',
  '#cityPanel{max-width:100%;box-sizing:border-box;min-width:0;overflow-x:hidden}',
  '#center{max-width:100%;min-width:0;overflow:hidden}',
  /* 底卡行高让 8px 给内容，下沿不再贴底被切（地图区让出） */
  '@media (min-width:961px){#twin{grid-template-rows:58px minmax(0,1fr) 184px 38px}}',
  /* 排名店名完整露出：换行不省略，数值与涨跌不挤走店名 */
  '#bottom .rankRow{flex-wrap:wrap;row-gap:2px}',
  '#bottom .rankRow .rn{white-space:normal!important;overflow:visible!important;' +
    'text-overflow:clip!important;overflow-wrap:anywhere;line-height:1.35;flex:1 1 96px}',
  /* 待办事项完整露出：整行换行，不再截断成半句 */
  '#bottom .todoRow{flex-wrap:wrap;row-gap:2px;height:auto!important;' +
    'overflow:visible!important}',
  '#bottom .todoRow *{white-space:normal!important;overflow:visible!important;' +
    'text-overflow:clip!important;overflow-wrap:anywhere}',
  /* 右面板商圈来客行与表格完整换行，不被单行裁掉 */
  '#cityPanel table{max-width:100%;box-sizing:border-box}',
  '#cityPanel td,#cityPanel th{white-space:normal!important;' +
    'overflow-wrap:anywhere;word-break:break-word}',
  '#cityPanel td div{white-space:normal!important;overflow:visible!important;' +
    'text-overflow:clip!important;overflow-wrap:anywhere}',
  '#cityPanel .cs,#cityPanel .cpRow{flex-wrap:wrap;row-gap:2px}',
  /* 选址卡窄宽不碎行：标题与说明字号收一档、完整换行 */
  '#oppCard .ot,#oppCard .od{overflow-wrap:anywhere;max-width:100%}',
  '@media (max-width:1440px){#oppCard .ot{font-size:15px}' +
    '#oppCard .od{font-size:12px;line-height:1.45}}',
  /* 底卡数字小卡不贴底切：内边距收一档，走势线完整 */
  '#bottom .kpi3{box-sizing:border-box;min-width:0}',
  '#bottom .bcard{overflow-x:hidden}',
  /* —— 本版新卡挂载区防溢出：宽表卡内横滚、长词断行 —— */
  '#sheetBody [id$="373Box"]{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden;overflow-wrap:anywhere}',
  '#sheetBody [id$="373Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="373Box"] td,#sheetBody [id$="373Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="373Box"] button{max-width:100%;min-height:44px;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="373Box"] input,#sheetBody [id$="373Box"] select{' +
    'max-width:100%;box-sizing:border-box;min-width:0}',
  '#sheetBody [id$="373Box"] img,#sheetBody [id$="373Box"] svg{' +
    'max-width:100%;height:auto}',
  /* —— 抽屉与弹层四边钳制复核 —— */
  '#sheetWrap{padding:16px;box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100vw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box}',
  '#sheetBody{max-width:100%;min-width:0;box-sizing:border-box;overflow-x:hidden}',
  '#toast{max-width:calc(100vw - 32px);box-sizing:border-box;overflow-wrap:anywhere}',
  /* —— 1280 / 1440 / 1920 三档钳制复核 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px)}' +
    '#sheetWrap{padding:12px}}',
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100vw - 40px));' +
    'max-height:calc(100dvh - 40px)}}',
  '@media (min-width:1441px) and (max-width:1920px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100vw - 48px));' +
    'max-height:calc(100dvh - 48px)}' +
    '#toast{max-width:min(560px,calc(100vw - 48px))}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#toast{transition:none!important}' +
    '#v365Dir,#rail,#sheetBody{scroll-behavior:auto}}',
].join('\n');
/* 总部张数对齐：分组条「全部」按钮上的张数是准数，小目录
 * 徽标「一共 N 张」与它不一致时改成同一个数；认不出任何
 * 一边就什么都不做。只改显示的话，不动卡、不动账。 */
function v373CountSync() {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.querySelector) return false;
    var badge = document.getElementById('v372HqBadge');
    var bar = document.getElementById('hqsplit370Bar');
    if (!badge || !bar || !bar.querySelector) return false;
    var allBtn = bar.querySelector('[data-hqsplit370-group="all"]');
    if (!allBtn) return false;
    var mBtn = String(allBtn.textContent || '').match(/(\d+)\s*张/);
    var txt = String(badge.textContent || '');
    var mBadge = txt.match(/一共\s*(\d+)\s*张/);
    if (!mBtn || !mBadge) return false;
    if (mBtn[1] === mBadge[1]) return true;
    badge.textContent = txt.replace(/一共\s*\d+\s*张/,
      '一共 ' + mBtn[1] + ' 张');
    return true;
  } catch (e) { return false; }
}
function v373Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById && document.getElementById('v373-style');
    var cssOk = el && el.textContent === V373_CSS;
    v373CountSync();
    if (cssOk) return false;
    return v373Install();
  } catch (e) { return false; }
}
var _v373Watching = false;
function v373Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v373-style');
    if (old) { old.textContent = V373_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v373-style';
      el.textContent = V373_CSS;
      document.head.appendChild(el);
    }
    v373CountSync();
    if (!_v373Watching && typeof setInterval === 'function') {
      _v373Watching = true;
      setInterval(v373Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui373Mount() { return v373Install(); }
v373Install();
/* ================= 全面深查UI深优零重叠结束 v3.73 ================= */
