/* ================= 界面精修 v3.59（sandbox/ui-deep-v359.js） =================
 * 按用户 2026-12-17 参考图（reference/ui-city-style-2026-12-17.jpg，
 * 图只是风格参考、功能按钮不照搬、不贴图冒充）重定全页设计语言：
 * 明亮 3D 城市全屏作底，UI 为深色半透明玻璃面板浮在城市之上，
 * 金色+蓝色点缀、圆角细边、顶部高光与柔和光晕。与「不要暗沉、
 * 不要太白」统一：城市提亮、面板深玻璃但带蓝金光泽不沉闷，
 * 白色大面积收敛（推翻 v3.58 暖象牙奶油面板+墨绿骨架）。
 * 覆盖：顶栏 #top（品牌/日期天气/现金营收门店）、左竖导航 #rail、
 * 商圈签 #districts、地图工具条 #mapTools、商圈卡 #tradeCard、
 * 右侧城市面板 #cityPanel、底部经营卡 #bottom .bcard/#oppCard、
 * 动态条 #ticker、事件流 #evPanel、提示 #toast、全页抽屉
 * #sheetWrap/#sheet/#sheetTabs/#sheetBody 及卡片/表格/按钮/输入框，
 * 并同语言带到行情终端、3D 场景外框与启动界面玻璃卡。
 * 选择器均 grep twin.html 核对（无 #leftNav，左导航是 #rail）。
 * 只动样式注入，不改模块按钮文案与逻辑数值存档，不新增文案。
 * 按钮最小 44px、焦点金圈、减少动态尊重、数字等宽。 */
var UI359_3D = [['#decor3dRoot', 'd3'], ['#hqDecorRoot', 'hq3'],
  ['#homeDecorRoot', 'hd3']];
function _ui3593d(suffix) {
  return UI359_3D.map(function (r) {
    return 'body ' + r[0] + ' .' + r[1] + suffix;
  }).join(',');
}
/* 深玻璃三档：主面板 / 内层卡 / 悬浮小件，蓝金双光泽 */
var _ui359Glass = 'radial-gradient(720px 300px at 88% -20%,rgba(245,200,107,.16),transparent 55%),' +
  'radial-gradient(640px 420px at -10% 115%,rgba(83,183,245,.18),transparent 55%),' +
  'linear-gradient(165deg,rgba(18,36,60,.88),rgba(10,22,40,.86) 55%,rgba(8,17,32,.90))';
var _ui359Card = 'linear-gradient(165deg,rgba(30,54,86,.72),rgba(16,32,54,.78) 60%,rgba(12,26,46,.82))';
var _ui359Shadow = '0 18px 44px rgba(2,8,18,.48),0 0 0 1px rgba(125,195,255,.10),' +
  'inset 0 1px 0 rgba(255,255,255,.16),inset 0 0 28px rgba(83,183,245,.07)';
var UI359_CSS = [
  /* ========== 一、全局：明亮城市底 + 深玻璃变量 ========== */
  ':root{--ink:#EDF4FC;--mut:#A9BCD4;--line:rgba(125,195,255,.30);' +
    '--gold:#F5C86B;--gold2:#FFD98A;--cyan:#53B7F5;' +
    '--glass:linear-gradient(165deg,rgba(18,36,60,.88),rgba(8,17,32,.90))}',
  'body{color:#EDF4FC!important;' +
    'background:radial-gradient(1200px 700px at 75% -10%,rgba(255,214,150,.55),transparent 60%),' +
    'linear-gradient(180deg,#A8D4F0 0%,#CDE7F5 45%,#E8E4CE 100%)!important}',
  /* 城市本身提亮：饱和+亮度，撤掉 v3.58 的暖黄滤镜 */
  '#center canvas{filter:saturate(1.28) contrast(1.04) brightness(1.09)}',
  '#center{background:transparent;box-shadow:inset 0 0 110px rgba(30,80,130,.16)}',
  '.glass{background:' + _ui359Glass + '!important;color:#EDF4FC;' +
    'border:1px solid rgba(125,195,255,.34)!important;border-radius:16px!important;' +
    'backdrop-filter:blur(16px) saturate(1.35);-webkit-backdrop-filter:blur(16px) saturate(1.35);' +
    'box-shadow:' + _ui359Shadow + '}',
  /* 桌面网格：动态条加高容纳 44px 按钮，底卡略收 */
  '@media (min-width:961px){#twin{grid-template-rows:60px 1fr 172px 50px}}',

  /* ========== 二、顶栏：品牌 + 日期天气 + 现金/营收/门店 ========== */
  '#top{background:radial-gradient(760px 220px at 85% -60%,rgba(245,200,107,.22),transparent 55%),' +
    'radial-gradient(620px 260px at 0% 130%,rgba(83,183,245,.24),transparent 55%),' +
    'linear-gradient(180deg,rgba(16,34,58,.90),rgba(9,19,36,.88))!important;color:#EDF4FC;' +
    'border-bottom:1px solid rgba(245,200,107,.45)!important;border-radius:0!important;' +
    'box-shadow:0 14px 34px rgba(2,8,18,.42),inset 0 1px 0 rgba(255,255,255,.16)}',
  '#top .brand{border-right:1px solid rgba(245,200,107,.32)}',
  '#top .brand .bt{color:#FFD98A!important;letter-spacing:3px;' +
    'text-shadow:0 2px 16px rgba(245,200,107,.55)}',
  '#top .brand .bm{color:#DCE9F7!important}',
  '#top .brand .bs{color:#7DC3FF!important;letter-spacing:2px}',
  '#top .tchip{background:rgba(125,195,255,.10);border:1px solid rgba(125,195,255,.30);' +
    'border-radius:999px;padding:7px 14px;min-height:36px;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}',
  '#top .tchip,#top .tchip *{color:#DCE9F7!important}',
  '#top .tchip b{color:#FFF3D6!important}',
  '#top .tstat{background:linear-gradient(160deg,rgba(245,200,107,.18),rgba(125,195,255,.08));' +
    'border:1px solid rgba(245,200,107,.48);border-radius:13px;padding:5px 14px;min-height:48px;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 20px rgba(2,8,18,.35);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
  '#top .tstat.blue{background:linear-gradient(160deg,rgba(83,183,245,.22),rgba(125,195,255,.07));' +
    'border-color:rgba(125,195,255,.50)}',
  '#top .tstat:hover{transform:translateY(-1px);border-color:rgba(255,217,138,.85);' +
    'box-shadow:0 12px 26px rgba(245,200,107,.28),inset 0 1px 0 rgba(255,255,255,.22)}',
  '#top .tstat .v{color:#FFFFFF!important;font-weight:900;letter-spacing:.4px;' +
    'text-shadow:0 2px 12px rgba(83,183,245,.45);font-variant-numeric:tabular-nums lining-nums}',
  '#top .tstat .l{color:#A9BCD4!important}',
  '#top .tstat .l b{color:#35D99A!important}',
  '#top .tbtn{min-width:44px;min-height:44px;border-radius:12px;' +
    'background:linear-gradient(160deg,rgba(125,195,255,.16),rgba(125,195,255,.05))!important;' +
    'color:#DCE9F7!important;border:1px solid rgba(125,195,255,.38)!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.16);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
  '#top .tbtn:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.75)!important;box-shadow:0 10px 22px rgba(245,200,107,.30)}',

  /* ========== 三、左竖导航：图标列，选中蓝底金脊 ========== */
  '#rail{background:' + _ui359Glass + '!important;' +
    'border:1px solid rgba(125,195,255,.34)!important;border-radius:16px!important;' +
    'box-shadow:' + _ui359Shadow + '}',
  '#rail button{color:#B9CFE6;min-height:44px;border-radius:12px;' +
    'transition:background .16s ease,color .16s ease,transform .16s ease,box-shadow .16s ease}',
  '#rail button .ic{color:#7DC3FF}',
  '#rail button .sub{color:#8FA8C4}',
  '#rail button:hover{background:rgba(83,183,245,.16);color:#FFFFFF;transform:translateX(2px)}',
  '#rail button:hover .ic{color:#FFD98A}',
  '#rail button.on{background:linear-gradient(160deg,rgba(83,183,245,.42),rgba(38,110,190,.30))!important;' +
    'border:1px solid rgba(125,195,255,.70)!important;color:#FFFFFF!important;' +
    'box-shadow:inset 3px 0 0 #F5C86B,0 8px 22px rgba(38,110,190,.45),' +
    'inset 0 1px 0 rgba(255,255,255,.25)}',
  '#rail button.on .ic{color:#FFD98A}',
  '#rail button.on .sub{color:#BFE0F7}',

  /* ========== 四、地图上浮件：商圈签 / 工具条 / 商圈卡 ========== */
  '#districts button{min-height:44px;padding:8px 18px;border-radius:999px;' +
    'background:linear-gradient(165deg,rgba(18,36,60,.84),rgba(9,19,36,.86))!important;' +
    'color:#DCE9F7!important;border:1px solid rgba(125,195,255,.38)!important;' +
    'backdrop-filter:blur(12px) saturate(1.3);-webkit-backdrop-filter:blur(12px) saturate(1.3);' +
    'box-shadow:0 10px 24px rgba(2,8,18,.40),inset 0 1px 0 rgba(255,255,255,.16);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
  '#districts button:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.75)!important}',
  '#districts button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;border-color:#FFE9BC!important;font-weight:900;' +
    'box-shadow:0 10px 26px rgba(245,168,61,.45),inset 0 1px 0 rgba(255,248,226,.85)}',
  '#mapTools{background:linear-gradient(165deg,rgba(18,36,60,.84),rgba(9,19,36,.86))!important;' +
    'border:1px solid rgba(125,195,255,.34)!important;border-radius:14px!important;padding:7px 9px;' +
    'backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);' +
    'box-shadow:0 14px 32px rgba(2,8,18,.44),inset 0 1px 0 rgba(255,255,255,.15)}',
  '#mapTools button{min-height:44px;padding:8px 14px;border-radius:10px;' +
    'background:rgba(125,195,255,.10)!important;color:#C9DDF2!important;' +
    'border:1px solid rgba(125,195,255,.32)!important;' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease,color .16s ease}',
  '#mapTools button:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.70)!important}',
  '#mapTools button.on{background:linear-gradient(160deg,rgba(83,183,245,.45),rgba(38,110,190,.32))!important;' +
    'color:#FFFFFF!important;border-color:rgba(125,195,255,.75)!important;font-weight:900;' +
    'box-shadow:inset 0 -2px 0 #F5C86B,0 8px 20px rgba(38,110,190,.40)}',
  '#tradeCard{background:' + _ui359Glass + '!important;color:#EDF4FC;' +
    'border:1px solid rgba(245,200,107,.45)!important;border-radius:15px!important;' +
    'box-shadow:' + _ui359Shadow + '}',
  '#tradeCard::after{background:rgba(10,22,40,.95);border-color:rgba(245,200,107,.55)}',
  '#tradeCard .tn{color:#FFD98A!important}',
  '#tradeCard .tr{color:#A9BCD4!important;border-bottom:1px solid rgba(125,195,255,.14)}',
  '#tradeCard .tr b{color:#FFFFFF!important}',
  '#tradeCard .tr b.hot{color:#FF9D8A!important}',

  /* ========== 五、右侧城市面板 ========== */
  '#cityPanel{background:' + _ui359Glass + '!important;color:#EDF4FC;' +
    'border:1px solid rgba(125,195,255,.36)!important;border-radius:16px!important;' +
    'box-shadow:' + _ui359Shadow + ';scrollbar-color:rgba(125,195,255,.45) transparent}',
  '#cityPanel::-webkit-scrollbar-thumb{background:rgba(125,195,255,.40);border-radius:99px}',
  '#cityPanel::-webkit-scrollbar-thumb:hover{background:rgba(245,200,107,.70)}',
  '#cityPanel::-webkit-scrollbar-track{background:transparent}',
  '#cityPanel h3,.bcard h3{color:#FFF3D6!important;letter-spacing:1px}',
  '#cityPanel h3::before,.bcard h3::before{background:linear-gradient(160deg,#FFD98A,#F5A83D);' +
    'box-shadow:0 0 10px rgba(245,200,107,.85)}',
  '#cityPanel h3 .more,.bcard h3 .more{color:#7DC3FF!important;min-height:44px;' +
    'display:inline-flex;align-items:center;padding:0 4px}',
  '#cityPanel h3 .more:hover,.bcard h3 .more:hover{color:#FFD98A!important}',
  '#cityPanel .cityHead img{border-radius:12px;border:1px solid rgba(125,195,255,.40);' +
    'box-shadow:0 12px 28px rgba(2,8,18,.45)}',
  '#cityPanel .cn{color:#FFFFFF!important}',
  '#cityPanel .ct,#cityPanel .cpSrc,#cityPanel .cpCap{color:#8FA8C4!important}',
  '#cityPanel .cs,#cityPanel .cpRow{color:#A9BCD4!important;' +
    'border-bottom:1px solid rgba(125,195,255,.10)}',
  '#cityPanel .cs b,#cityPanel .cpRow b{color:#FFFFFF!important;' +
    'font-variant-numeric:tabular-nums lining-nums}',
  '#cityPanel .cpSec{border-top:1px solid rgba(125,195,255,.18)}',
  '#cityPanel .cpT{color:#FFD98A!important;letter-spacing:1px}',
  '#cityPanel .ring .rv{color:#FFFFFF!important;text-shadow:0 2px 12px rgba(83,183,245,.55);' +
    'font-variant-numeric:tabular-nums lining-nums}',
  '#cityPanel .ring .rl{color:#A9BCD4!important}',
  '#cityPanel .ring .rd{color:#35D99A!important}',
  '#cityPanel .heatLg{color:#A9BCD4!important}',
  '#cityPanel .cpX{min-width:44px;min-height:44px;border-radius:12px;' +
    'background:rgba(125,195,255,.12)!important;color:#DCE9F7!important;' +
    'border:1px solid rgba(125,195,255,.38)!important}',
  '#cityPanel .cpX:hover{color:#FFD98A!important;border-color:rgba(245,200,107,.75)!important}',

  /* ========== 六、底部经营卡：总览 / 排名 / 待办 / 新机会 ========== */
  '#bottom .bcard{background:' + _ui359Glass + '!important;color:#EDF4FC;' +
    'border:1px solid rgba(125,195,255,.34)!important;border-radius:16px!important;' +
    'box-shadow:' + _ui359Shadow + '}',
  '.bcard h3{border-bottom:1px solid rgba(125,195,255,.16)}',
  '.bcard .kpi3{background:' + _ui359Card + '!important;' +
    'border:1px solid rgba(125,195,255,.24)!important;border-radius:13px!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}',
  '.bcard .kpi3 .l{color:#A9BCD4!important}',
  '.bcard .kpi3 .v{color:#FFFFFF!important;text-shadow:0 2px 14px rgba(245,200,107,.40);' +
    'font-variant-numeric:tabular-nums lining-nums}',
  '.bcard .kpi3 .d{color:#35D99A!important;font-weight:800}',
  '.bcard .rankRow{color:#DCE9F7!important;border-bottom:1px solid rgba(125,195,255,.10);' +
    'font-variant-numeric:tabular-nums lining-nums}',
  '.bcard .rankRow .rk{color:#FFD98A!important;text-shadow:0 0 10px rgba(245,200,107,.55)}',
  '.bcard .rankRow .rv2{color:#FFFFFF!important;font-weight:800}',
  '.bcard .rankRow .rd2{color:#35D99A!important;font-weight:800}',
  '.bcard .todoRow{color:#DCE9F7!important;border-bottom:1px solid rgba(125,195,255,.10)}',
  '.bcard .todoRow:hover{background:rgba(245,200,107,.12)}',
  '.badge{background:linear-gradient(160deg,#FF6B5E,#E5484D)!important;color:#FFFFFF!important;' +
    'box-shadow:0 0 12px rgba(229,72,77,.65)}',
  '#oppCard{border:1px solid rgba(245,200,107,.50)!important;border-radius:16px!important;' +
    'box-shadow:0 18px 44px rgba(2,8,18,.50),0 0 24px rgba(245,200,107,.16)}',
  '#oppCard .ov{background:linear-gradient(195deg,rgba(9,19,36,.18),rgba(9,19,36,.93) 74%)!important}',
  '#oppCard .ot{color:#FFD98A!important;text-shadow:0 2px 14px rgba(0,0,0,.6)}',
  '#oppCard .od{color:#DCE9F7!important}',
  '#oppCard .od b{color:#35D99A!important}',
  '#oppCard .ob{min-height:44px;padding:9px 20px;border-radius:999px;border:1px solid #FFE9BC!important;' +
    'background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;color:#3A2703!important;font-weight:900;' +
    'box-shadow:0 10px 26px rgba(245,168,61,.48),inset 0 1px 0 rgba(255,248,226,.85);' +
    'transition:transform .16s ease,box-shadow .16s ease}',
  '#oppCard .ob:hover{transform:translateY(-1px);box-shadow:0 14px 32px rgba(245,168,61,.58)}',

  /* ========== 七、底部动态条 ========== */
  '#ticker{background:radial-gradient(680px 200px at 12% 160%,rgba(83,183,245,.26),transparent 55%),' +
    'linear-gradient(0deg,rgba(9,19,36,.92),rgba(14,30,52,.90))!important;color:#EDF4FC;' +
    'border-top:1px solid rgba(125,195,255,.36)!important;border-radius:0!important;' +
    'box-shadow:0 -14px 34px rgba(2,8,18,.42),inset 0 1px 0 rgba(255,255,255,.14)}',
  '#ticker .lb{color:#7DC3FF!important}',
  '#tickTxt{color:#DCE9F7!important}',
  '.tkBtn,.spd button{min-height:44px;border-radius:11px;' +
    'background:linear-gradient(160deg,rgba(125,195,255,.16),rgba(125,195,255,.05))!important;' +
    'color:#DCE9F7!important;border:1px solid rgba(125,195,255,.38)!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.14);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease,color .16s ease}',
  '.tkBtn{padding:8px 16px}',
  '.spd button{min-width:44px;padding:8px 10px}',
  '.tkBtn:hover,.spd button:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.75)!important;box-shadow:0 10px 22px rgba(245,200,107,.28)}',
  '.spd button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;border-color:#FFE9BC!important;font-weight:900;' +
    'box-shadow:0 8px 22px rgba(245,168,61,.45)}',
  '#ticker .spd{color:#8FA8C4}',
  '#tickTxt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* 窄屏顶栏收紧防溢出；圆环标签不重叠 */
  '@media (max-width:1500px){#top{gap:6px;padding:0 8px}' +
    '#top .tchip{padding:6px 8px}#top .tstat{padding:4px 8px}' +
    '#top .brand{padding-right:6px}#top .brand .bs{display:none}}',
  '#top #dmCtl{flex:none;gap:5px}',
  '#top #dmCtl .tbtn{flex:none;padding:0 9px;white-space:nowrap}',
  '#cityPanel .ring{min-width:0}',
  '#cityPanel .ring .rl{font-size:11px;line-height:1.4;text-align:center;white-space:normal}',

  /* ========== 八、事件流 / 提示 / 弹窗 ========== */
  '#evPanel{background:' + _ui359Glass + '!important;color:#EDF4FC;' +
    'border:1px solid rgba(245,200,107,.45)!important;border-radius:16px!important;' +
    'box-shadow:' + _ui359Shadow + '}',
  '#evPanel h3{color:#FFD98A!important}',
  '#evPanel .ev{border-bottom:1px dashed rgba(125,195,255,.18)}',
  '#evPanel .ev:hover{background:rgba(83,183,245,.10)}',
  '#evPanel .ev .et{color:#EDF4FC!important}',
  '#evPanel .ev .em{color:#8FA8C4!important}',
  '#toast{background:linear-gradient(160deg,rgba(24,48,80,.94),rgba(11,24,44,.94))!important;' +
    'color:#EDF4FC;border:1px solid rgba(245,200,107,.55)!important;' +
    'box-shadow:0 20px 48px rgba(2,8,18,.55),0 0 24px rgba(245,200,107,.18)}',
  '#toast .tt{color:#FFF3D6!important}',
  '#toast .ts{color:#A9BCD4!important}',
  '#toast button{min-height:44px;padding:9px 20px;border-radius:999px;' +
    'background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;color:#3A2703!important;' +
    'border:1px solid #FFE9BC!important;font-weight:900}',
  '.imm-dialog{background:' + _ui359Glass + '!important;color:#EDF4FC!important;' +
    'border:1px solid rgba(245,200,107,.50)!important;border-radius:16px!important;' +
    'backdrop-filter:blur(16px) saturate(1.35);-webkit-backdrop-filter:blur(16px) saturate(1.35);' +
    'box-shadow:0 26px 64px rgba(2,8,18,.60),inset 0 1px 0 rgba(255,255,255,.16)}',
  '.imm-dialog button{min-height:44px}',

  /* ========== 九、全页抽屉：深玻璃同语言 ========== */
  '#sheetWrap{background:rgba(5,12,24,.46);' +
    'backdrop-filter:blur(5px) saturate(1.15);-webkit-backdrop-filter:blur(5px) saturate(1.15)}',
  '#sheet{background:radial-gradient(980px 460px at 88% -12%,rgba(245,200,107,.15),transparent 55%),' +
    'radial-gradient(820px 560px at -8% 112%,rgba(83,183,245,.17),transparent 55%),' +
    'linear-gradient(168deg,rgba(17,35,59,.95),rgba(10,22,40,.95) 55%,rgba(8,17,32,.96))!important;' +
    'color:#EDF4FC;border:1px solid rgba(125,195,255,.38)!important;border-radius:18px!important;' +
    'backdrop-filter:blur(18px) saturate(1.35);-webkit-backdrop-filter:blur(18px) saturate(1.35);' +
    'box-shadow:0 30px 76px rgba(2,8,18,.62),0 0 0 1px rgba(245,200,107,.14),' +
    'inset 0 1px 0 rgba(255,255,255,.16)}',
  '#sheet .sh{background:linear-gradient(100deg,rgba(83,183,245,.20),rgba(245,200,107,.10) 55%,rgba(125,195,255,.06))!important;' +
    'border-bottom:1px solid rgba(245,200,107,.42)}',
  '#sheet .sh .st{color:#FFD98A!important;letter-spacing:1px;' +
    'text-shadow:0 2px 14px rgba(245,200,107,.45)}',
  '#sheet .sh .ss{color:#A9BCD4!important}',
  '#sheet .sh .crumb{color:#7DC3FF!important}',
  '#sheet .sh .x{min-width:44px;min-height:44px;border-radius:12px;' +
    'background:rgba(125,195,255,.12)!important;color:#DCE9F7!important;' +
    'border:1px solid rgba(125,195,255,.38)!important;' +
    'transition:transform .16s ease,border-color .16s ease,color .16s ease}',
  '#sheet .sh .x:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.75)!important}',
  '#sheetTabs{gap:7px}',
  '#sheetTabs button{min-height:44px;padding:9px 18px;border-radius:11px;' +
    'background:rgba(125,195,255,.09)!important;color:#B9CFE6!important;' +
    'border:1px solid rgba(125,195,255,.30)!important;' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease,color .16s ease}',
  '#sheetTabs button:hover{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.70)!important}',
  '#sheetTabs button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;border-color:#FFE9BC!important;font-weight:900;' +
    'box-shadow:0 10px 24px rgba(245,168,61,.42),inset 0 1px 0 rgba(255,248,226,.85)}',
  '#sheetBody{background:radial-gradient(900px 420px at 16% -8%,rgba(83,183,245,.13),transparent 60%),' +
    'radial-gradient(760px 420px at 96% 0%,rgba(245,200,107,.09),transparent 55%);' +
    'scrollbar-color:rgba(125,195,255,.45) transparent;font-variant-numeric:tabular-nums lining-nums}',
  '#sheetBody::-webkit-scrollbar-thumb{background:rgba(125,195,255,.40);border-radius:99px}',
  '#sheetBody::-webkit-scrollbar-thumb:hover{background:rgba(245,200,107,.70)}',
  '#sheetBody::-webkit-scrollbar-track{background:transparent}',
  /* 抽屉内文字：先收回浅色（压 v3.58 深字），再还原语义色 */
  '#sheet,#sheet *,#cityPanel *,#bottom .bcard *,#evPanel *,#tradeCard *{color:#DCE9F7!important}',
  '#sheet h2,#sheet h3{color:#FFD98A!important;letter-spacing:1px}',
  '#sheet h4,.miniCard h4{color:#FFD98A!important}',
  '#sheet .v,#sheet b{color:#FFF3D6!important}',
  '#sheet a{color:#7DC3FF!important}',
  '#sheet .badge{color:#FFFFFF!important}',
  '#sheetTabs button.on{color:#3A2703!important}',
  /* 内联语义色还原（红跌/绿涨/金/青），含带空格写法 */
  '#sheet [style*="color:#FF9D9D"],#sheet [style*="color: #FF9D9D"]{color:#FF9D9D!important}',
  '#sheet [style*="color:#7BC98F"],#sheet [style*="color: #7BC98F"]{color:#4ADE9E!important}',
  '#sheet [style*="color:#F5C86B"],#sheet [style*="color: #F5C86B"],' +
    '#sheet [style*="color:#FFD98A"],#sheet [style*="color: #FFD98A"]{color:#FFD98A!important}',
  '#sheet [style*="color:#35c4e8"],#sheet [style*="color: #35c4e8"]{color:#53D8F5!important}',
  '#sheet [style*="color:#d33"],#sheet [style*="color:#f0433a"]{color:#FF7A6B!important}',
  '#sheet [style*="color:#1a9e54"],#sheet [style*="color:#2ebd85"]{color:#35D99A!important}',
  '#sheet [style*="color:#f5c542"],#sheet [style*="color:#f2c14e"]{color:#FFC94D!important}',
  '#sheet [style*="color:#e05fd0"]{color:#F08AE0!important}',
  '#sheet [style*="color:#8fa3bf"],#sheet [style*="color:var(--mut)"],' +
    '#sheet [style*="color:#5B7186"],#sheet [style*="color:#9fc6dd"]{color:#A9BCD4!important}',
  '#sheet [style*="color:#1E332A"],#sheet [style*="color:#17324A"],' +
    '#sheet [style*="color:#33503F"],#sheet [style*="color:#33506A"]{color:#EDF4FC!important}',
  '#sheet [style*="color:#8A5A10"]{color:#FFD98A!important}',
  /* 内联奶油/近白底收回深玻璃层 */
  '#sheet [style*="background:#F7EEDB"],#sheet [style*="background:#F9F1DE"],' +
    '#sheet [style*="background:#FCF2D8"],#sheet [style*="background:#FFFDF8"],' +
    '#sheet [style*="background:#F3EAD8"],#sheet [style*="background:#EFE6D2"],' +
    '#sheet [style*="background:#FFFBF0"],#sheet [style*="background:#fffdf7"],' +
    '#sheet [style*="background:#fff"],#sheet [style*="background: #fff"]{' +
    'background:' + _ui359Card + '!important}',
  /* 卡片层：内层深玻璃、细蓝边、标题金脊、悬停浮起带光 */
  '.miniCard,.revCard,.kpiS,.dept,.camp,.kbCard,' +
    '.personal355-card,.supply356-card,.romance356-card,' +
    '#equip359Box .equip359-card,#personal359Box .personal359-card{' +
    'background:' + _ui359Card + '!important;color:#EDF4FC!important;' +
    'border:1px solid rgba(125,195,255,.28)!important;border-radius:15px!important;' +
    'box-shadow:0 12px 30px rgba(2,8,18,.40),inset 0 1px 0 rgba(255,255,255,.13);' +
    'font-variant-numeric:tabular-nums lining-nums;' +
    'transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}',
  '.miniCard:hover,.revCard:hover,.dept:hover,.camp:hover,.kbCard:hover{' +
    'transform:translateY(-2px);border-color:rgba(245,200,107,.55)!important;' +
    'box-shadow:0 18px 40px rgba(2,8,18,.50),0 0 0 1px rgba(245,200,107,.30),' +
    '0 0 24px rgba(83,183,245,.14)}',
  '.miniCard h4{border-left:3px solid #F5C86B;padding-left:8px;' +
    'border-bottom:1px solid rgba(125,195,255,.18)}',
  '.kpiRow .kpiS:first-child{background:linear-gradient(160deg,rgba(245,200,107,.30),rgba(30,54,86,.78))!important;' +
    'border:1px solid rgba(245,200,107,.60)!important;' +
    'box-shadow:0 14px 34px rgba(245,168,61,.26),inset 0 1px 0 rgba(255,255,255,.18)}',
  '.kpiS .v{color:#FFFFFF!important;text-shadow:0 2px 14px rgba(245,200,107,.42)}',
  '.kvR{color:#B9CFE6!important;border-bottom:1px solid rgba(125,195,255,.14)}',
  /* 表格：深蓝表头金字、斑马蓝晕、悬停金晕 */
  'table.tbl th{color:#FFD98A!important;background:linear-gradient(160deg,rgba(38,74,118,.85),rgba(20,42,72,.90));' +
    'border-bottom:2px solid rgba(245,200,107,.55);letter-spacing:.5px}',
  'table.tbl td{color:#DCE9F7!important;border-bottom:1px solid rgba(125,195,255,.12)}',
  'table.tbl tr:nth-child(even) td{background:rgba(83,183,245,.07)}',
  'table.tbl tr:hover td{background:rgba(245,200,107,.12)}',
  '.pill{background:rgba(83,183,245,.16)!important;color:#BFE0F7!important;' +
    'border:1px solid rgba(125,195,255,.42)!important;border-radius:999px}',
  '.pill.warn{background:rgba(229,72,77,.18)!important;color:#FFB3A8!important;' +
    'border-color:rgba(255,122,107,.55)!important}',
  '.pill.mid{background:rgba(245,200,107,.18)!important;color:#FFE3A6!important;' +
    'border-color:rgba(245,200,107,.55)!important}',
  '.todoRow:hover{background:rgba(245,200,107,.12)}',
  /* 按钮：金晕主钮 / 蓝晕次钮 / 红晕危险钮，全部够得着 */
  '#sheet button{min-height:44px}',
  '.actBtn,#sheet .actBtn{color:#FFE3A6!important;border-radius:11px!important;font-weight:800;' +
    'background:linear-gradient(160deg,rgba(245,200,107,.30),rgba(245,168,61,.14))!important;' +
    'border:1px solid rgba(245,200,107,.62)!important;' +
    'box-shadow:0 8px 20px rgba(2,8,18,.36),inset 0 1px 0 rgba(255,255,255,.16);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
  '.actBtn.blue,#sheet .actBtn.blue{color:#BFE0F7!important;' +
    'background:linear-gradient(160deg,rgba(83,183,245,.34),rgba(38,110,190,.18))!important;' +
    'border-color:rgba(125,195,255,.62)!important}',
  '.actBtn.red,#sheet .actBtn.red{color:#FFB3A8!important;' +
    'background:linear-gradient(160deg,rgba(229,72,77,.32),rgba(160,50,45,.16))!important;' +
    'border-color:rgba(255,122,107,.60)!important}',
  '.actBtn:hover{transform:translateY(-1px);' +
    'box-shadow:0 14px 30px rgba(245,168,61,.34),inset 0 1px 0 rgba(255,255,255,.20)}',
  '.actBtn:active{transform:translateY(0) scale(.98)}',
  '.actBtn:disabled,#sheet button:disabled{opacity:1!important;color:#8FA8C4!important;' +
    'border-style:dashed!important;cursor:not-allowed;transform:none!important}',
  '#equip359Box button,#personal359Box button{border-radius:999px}',
  /* 部门工作台左导航 */
  '.wbNav{border-right:1px solid rgba(125,195,255,.20)}',
  '.wbNav button{min-height:44px;border-radius:11px;background:rgba(125,195,255,.08);' +
    'color:#B9CFE6;border:1px solid rgba(125,195,255,.24);' +
    'transition:background .16s ease,color .16s ease,transform .16s ease}',
  '.wbNav button:hover{background:rgba(83,183,245,.18);color:#FFFFFF;transform:translateX(2px)}',
  '.wbNav button.on{background:linear-gradient(90deg,rgba(83,183,245,.42),rgba(245,200,107,.16));' +
    'color:#FFFFFF;box-shadow:inset 3px 0 0 #F5C86B,0 8px 20px rgba(38,110,190,.38)}',
  /* 输入框：深玻璃、浅字、金焦点 */
  '#sheet input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),' +
    '#sheet select,#sheet textarea{min-height:44px;border-radius:11px;' +
    'background:rgba(8,18,34,.72)!important;color:#EDF4FC!important;' +
    'border:1px solid rgba(125,195,255,.38)!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.10)}',
  '#sheet input::placeholder,#sheet textarea::placeholder{color:#8FA8C4}',
  '#sheet select option{background:#10243E;color:#EDF4FC}',

  /* ========== 十、行情终端：深蓝专业，与深玻璃统一（撤墨绿） ========== */
  '#capKlineBox327>div{background:radial-gradient(900px 420px at 85% -10%,rgba(245,200,107,.20),transparent 55%),' +
    'radial-gradient(760px 520px at 0% 110%,rgba(83,183,245,.20),transparent 55%),' +
    'linear-gradient(165deg,#122A4A,#0A1B30 55%,#0C2238)!important;' +
    'border:1px solid rgba(245,200,107,.48)!important;border-radius:18px!important;' +
    'box-shadow:0 24px 54px rgba(2,8,18,.55),inset 0 1px 0 rgba(255,255,255,.16)}',
  '#capKlineBox327 [style*="background:#0b1626"]{' +
    'background:linear-gradient(170deg,rgba(38,74,118,.85),rgba(16,38,66,.92) 55%,rgba(12,30,54,.95))!important;' +
    'border:1px solid rgba(125,195,255,.32)!important;border-radius:14px!important}',
  '#capSectorBar327 .sectorIndexBar{background:linear-gradient(90deg,#122A4A,#0C2238)!important;' +
    'border:1px solid rgba(245,200,107,.48)!important;border-radius:14px!important}',
  '#capKlineBox327 [data-kltperiod]{min-height:44px}',

  /* ========== 十一、3D 场景外框：深玻璃浮在场景上 ========== */
  'body #decor3dRoot,body #hqDecorRoot,body #homeDecorRoot{color:#EDF4FC!important;' +
    'background:radial-gradient(1100px 640px at 80% -10%,rgba(245,200,107,.28),transparent 60%),' +
    'radial-gradient(900px 620px at 0% 110%,rgba(83,183,245,.30),transparent 55%),' +
    'linear-gradient(160deg,#16304F,#0E2238 55%,#0A1B30)!important}',
  _ui3593d('-top') + ',' + _ui3593d('-bottom') +
    '{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88))!important;' +
    'backdrop-filter:blur(16px) saturate(1.35);-webkit-backdrop-filter:blur(16px) saturate(1.35);' +
    'box-shadow:0 14px 34px rgba(2,8,18,.48),inset 0 1px 0 rgba(255,255,255,.15)}',
  _ui3593d('-top') + '{border-bottom:1px solid rgba(245,200,107,.50)!important}',
  _ui3593d('-bottom') + '{border-top:1px solid rgba(245,200,107,.45)!important}',
  'body #decor3dRoot .d3-top *,body #hqDecorRoot .hq3-top *,body #homeDecorRoot .hd3-top *' +
    '{color:#EDF4FC!important}',
  _ui3593d('-title') + '{color:#FFD98A!important;letter-spacing:1.5px;font-weight:900;' +
    'text-shadow:0 2px 14px rgba(245,200,107,.55)}',
  _ui3593d('-store') + '{color:#BFE0F7!important;' +
    'background:linear-gradient(160deg,rgba(83,183,245,.28),rgba(125,195,255,.10));' +
    'border:1px solid rgba(125,195,255,.50)!important;border-radius:999px!important;font-weight:700}',
  _ui3593d('-btn') + '{background:rgba(125,195,255,.12)!important;color:#DCE9F7!important;' +
    'border:1px solid rgba(125,195,255,.40)!important;border-radius:11px!important;' +
    'min-height:44px;padding:8px 14px!important;font-weight:700;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.14);' +
    'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
  _ui3593d('-btn:hover') + '{transform:translateY(-1px);color:#FFD98A!important;' +
    'border-color:rgba(245,200,107,.75)!important;box-shadow:0 10px 24px rgba(245,200,107,.30)}',
  _ui3593d('-btn.on') + '{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;border-color:#FFE9BC!important;font-weight:900;' +
    'box-shadow:0 10px 26px rgba(245,168,61,.45)}',
  _ui3593d('-btn:disabled') + '{opacity:1!important;color:#8FA8C4!important;' +
    'border-style:dashed!important;cursor:not-allowed}',
  _ui3593d('-stage') + '{background:radial-gradient(120% 100% at 50% 0%,#2A4A72 0%,#16304F 62%,#0E2238 100%)!important;' +
    'box-shadow:inset 0 0 0 1px rgba(125,195,255,.35),inset 0 18px 36px rgba(245,200,107,.16),' +
    'inset 0 -22px 44px rgba(2,8,18,.40)}',
  _ui3593d('-loading') + '{color:#A9BCD4!important;font-weight:700;letter-spacing:1px}',
  _ui3593d('-hint') + ',' + _ui3593d('-selbar') + ',' + _ui3593d('-toast') +
    '{background:linear-gradient(165deg,rgba(18,36,60,.92),rgba(9,19,36,.90))!important;' +
    'color:#EDF4FC!important;border:1px solid rgba(245,200,107,.48)!important;border-radius:14px!important;' +
    'backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);' +
    'box-shadow:0 18px 42px rgba(2,8,18,.52),inset 0 1px 0 rgba(255,255,255,.15)}',
  _ui3593d('-side') + '{background:linear-gradient(170deg,rgba(16,34,58,.96),rgba(9,19,36,.95))!important;' +
    'border-left:1px solid rgba(245,200,107,.48)!important;color:#EDF4FC!important;' +
    'box-shadow:-16px 0 40px rgba(2,8,18,.48)}',
  'body #decor3dRoot .d3-side *,body #hqDecorRoot .hq3-side *,body #homeDecorRoot .hd3-side *' +
    '{color:#DCE9F7!important}',
  'body #decor3dRoot .d3-side h3,body #hqDecorRoot .hq3-side h3,body #homeDecorRoot .hd3-side h3' +
    '{color:#FFD98A!important;letter-spacing:1.5px}',
  _ui3593d('-plan') + '{background:linear-gradient(160deg,rgba(245,200,107,.22),rgba(30,54,86,.78))!important;' +
    'border:1px solid rgba(245,200,107,.45)!important;border-radius:12px!important;color:#DCE9F7!important}',
  _ui3593d('-plan b') + '{color:#FFD98A!important}',
  _ui3593d('-tab') + '{color:#A9BCD4!important;border-radius:10px 10px 0 0;min-height:44px;' +
    'transition:color .16s ease,background .16s ease}',
  _ui3593d('-tab:hover') + '{color:#FFD98A!important;background:rgba(245,200,107,.14)}',
  _ui3593d('-tab.on') + '{color:#FFE3A6!important;border-bottom:3px solid #F5A83D!important;font-weight:900}',
  _ui3593d('-card') + '{background:' + _ui359Card + '!important;' +
    'border:1px solid rgba(125,195,255,.30)!important;border-radius:14px!important;color:#EDF4FC!important;' +
    'box-shadow:0 10px 26px rgba(2,8,18,.40);transition:transform .16s ease,box-shadow .16s ease}',
  _ui3593d('-card:hover') + '{transform:translateY(-2px);border-color:rgba(245,200,107,.60)!important;' +
    'box-shadow:0 16px 36px rgba(2,8,18,.52),0 0 22px rgba(83,183,245,.16)}',
  _ui3593d('-card.on') + '{background:linear-gradient(165deg,rgba(245,200,107,.34),rgba(30,54,86,.85))!important;' +
    'border-color:#F5C86B!important;box-shadow:0 0 0 2px rgba(245,200,107,.50),0 16px 36px rgba(245,168,61,.30)!important}',
  _ui3593d('-card .nm') + '{color:#EDF4FC!important}',
  _ui3593d('-card .ds') + '{color:#A9BCD4!important}',
  _ui3593d('-card .pr') + '{color:#FFD98A!important;font-weight:800}',
  _ui3593d('-tpl') + '{border-top:1px solid rgba(125,195,255,.24)!important}',
  'body #decor3dRoot .d3-tpl h4,body #hqDecorRoot .hq3-tpl h4,body #homeDecorRoot .hd3-tpl h4' +
    '{color:#FFD98A!important}',
  _ui3593d('-tplrow') + '{background:rgba(125,195,255,.10)!important;' +
    'border:1px solid rgba(125,195,255,.30)!important;border-radius:12px!important;color:#DCE9F7!important}',
  _ui3593d('-stats') + '{color:#A9BCD4!important;font-variant-numeric:tabular-nums lining-nums}',
  _ui3593d('-stats b') + '{color:#FFFFFF!important}',
  _ui3593d('-stats .gold') + '{color:#FFD98A!important}',
  _ui3593d('-apply') + '{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;border-radius:11px!important;min-height:44px;padding:9px 20px!important;' +
    'font-weight:900;box-shadow:0 12px 28px rgba(245,168,61,.45),inset 0 1px 0 rgba(255,248,226,.85);' +
    'transition:transform .16s ease,box-shadow .16s ease}',
  _ui3593d('-apply:hover') + '{transform:translateY(-1px);box-shadow:0 16px 34px rgba(245,168,61,.55)}',
  _ui3593d('-save') + '{background:linear-gradient(160deg,rgba(83,183,245,.50),rgba(38,110,190,.38))!important;' +
    'color:#FFFFFF!important;border:1px solid rgba(125,195,255,.65)!important;border-radius:11px!important;' +
    'min-height:44px;padding:9px 16px!important;font-weight:800;' +
    'box-shadow:0 10px 24px rgba(38,110,190,.42);transition:transform .16s ease,box-shadow .16s ease}',
  _ui3593d('-save:hover') + '{transform:translateY(-1px)}',
  'body #decor3dRoot .d3-peakcard{background:linear-gradient(165deg,rgba(18,36,60,.94),rgba(9,19,36,.92))!important;' +
    'border:1px solid rgba(245,200,107,.50)!important;color:#EDF4FC!important;' +
    'box-shadow:0 20px 46px rgba(2,8,18,.55)}',
  'body #decor3dRoot .d3-peakcard h4{color:#FFD98A!important}',
  'body #decor3dRoot .d3-peakcall{color:#35D99A!important;font-variant-numeric:tabular-nums}',
  'body #decor3dRoot .d3-peakrow{color:#B9CFE6!important;font-variant-numeric:tabular-nums}',
  'body #decor3dRoot .d3-peakrow b{color:#FFFFFF!important}',
  'body #decor3dRoot .d3-peakwhy{color:#FFE3A6!important;border-top-color:rgba(245,200,107,.40)!important}',
  'body #decor3dRoot .d3-moodlabel,body #hqDecorRoot .hq3-shiftlabel,body #homeDecorRoot .hd3-timelabel' +
    '{color:#7DC3FF!important;font-weight:700}',
  'body #hqDecorRoot .hq3-floorinfo,body #hqDecorRoot .hq3-depts' +
    '{background:linear-gradient(160deg,rgba(245,200,107,.20),rgba(30,54,86,.80))!important;' +
    'border:1px solid rgba(245,200,107,.45)!important;border-radius:12px!important;color:#DCE9F7!important}',
  'body #hqDecorRoot .hq3-floorinfo h4,body #hqDecorRoot .hq3-depts h4{color:#FFD98A!important}',
  'body #hqDecorRoot .hq3-dept{background:rgba(125,195,255,.10)!important;' +
    'border:1px solid rgba(125,195,255,.30)!important;border-left:3px solid #F5C86B!important;color:#DCE9F7!important}',
  'body #hqDecorRoot .hq3-dept .nm{color:#EDF4FC!important}',
  'body #hqDecorRoot .hq3-dept .sub{color:#A9BCD4!important}',
  'body #hqDecorRoot .hq3-ops{background:linear-gradient(165deg,rgba(18,36,60,.92),rgba(9,19,36,.90))!important;' +
    'border-top:1px solid rgba(245,200,107,.45)!important;color:#A9BCD4!important;' +
    'font-variant-numeric:tabular-nums lining-nums}',
  'body #hqDecorRoot .hq3-ops b{color:#FFD98A!important}',

  /* ========== 十二、启动界面：明亮街景 + 深玻璃卡 ========== */
  'body #twin-start-screen canvas.ss-night{filter:brightness(1.16) saturate(1.22) contrast(1.03)}',
  'body #twin-start-screen .ss-veil{background:radial-gradient(900px 560px at 82% 0%,rgba(255,214,150,.30),transparent 58%),' +
    'linear-gradient(90deg,rgba(8,18,34,.58) 0%,rgba(8,18,34,.30) 34%,rgba(8,18,34,0) 56%),' +
    'linear-gradient(180deg,rgba(255,214,150,.12) 0%,rgba(8,18,34,0) 26%,rgba(8,18,34,0) 68%,rgba(8,18,34,.42) 100%)}',
  'body #twin-start-screen[data-phase="day"] .ss-veil,body #twin-start-screen[data-phase="dawn"] .ss-veil{' +
    'background:radial-gradient(900px 560px at 82% 0%,rgba(255,214,150,.36),transparent 58%),' +
    'linear-gradient(90deg,rgba(8,18,34,.46) 0%,rgba(8,18,34,.20) 34%,rgba(8,18,34,0) 56%),' +
    'linear-gradient(180deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 26%,rgba(8,18,34,0) 70%,rgba(8,18,34,.36) 100%)}',
  'body #twin-start-screen .ss-company{color:#FFF3D6;text-shadow:0 2px 16px rgba(8,18,34,.80),0 0 24px rgba(245,200,107,.40)}',
  'body #twin-start-screen .ss-line{color:#FFF8E8;text-shadow:0 2px 16px rgba(8,18,34,.85),0 0 18px rgba(245,200,107,.30)}',
  'body #twin-start-screen .ss-eyebrow{color:#FFD98A;text-shadow:0 2px 14px rgba(8,18,34,.85)}',
  'body #twin-start-screen .ss-rule{height:2px;border-radius:2px;' +
    'background:linear-gradient(90deg,#F5C86B,#53B7F5 58%,transparent);' +
    'box-shadow:0 2px 12px rgba(245,200,107,.50)}',
  'body #twin-start-screen .ss-moment{background:linear-gradient(160deg,rgba(18,36,60,.88),rgba(9,19,36,.86));' +
    'border:1px solid rgba(245,200,107,.60);border-radius:999px;color:#FFE3A6;text-shadow:none;' +
    'box-shadow:0 10px 26px rgba(2,8,18,.45);backdrop-filter:blur(12px) saturate(1.3)}',
  'body #twin-start-screen .ss-ledger{background-image:repeating-linear-gradient(93deg,rgba(255,255,255,.04) 0 1px,rgba(255,255,255,0) 1px 5px),' +
    'linear-gradient(165deg,rgba(18,36,60,.92),rgba(9,19,36,.90));' +
    'border:1px solid rgba(245,200,107,.55);border-left:4px solid #53B7F5;border-radius:15px;' +
    'box-shadow:0 24px 54px rgba(2,8,18,.55),inset 0 1px 0 rgba(255,255,255,.15);' +
    'backdrop-filter:blur(14px) saturate(1.3)}',
  'body #twin-start-screen .ss-ledger-head{color:#FFD98A}',
  'body #twin-start-screen .ss-saveinfo{color:#EDF4FC}',
  'body #twin-start-screen .ss-saveinfo b{color:#FFD98A}',
  'body #twin-start-screen .ss-saveinfo .ss-savedat{color:#8FA8C4}',
  'body #twin-start-screen .ss-glance{color:#B9CFE6;border-top-color:rgba(245,200,107,.40)}',
  'body #twin-start-screen .ss-notice{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88));' +
    'border:1px dashed rgba(245,200,107,.65);border-radius:15px;color:#FFE3A6;' +
    'box-shadow:0 16px 38px rgba(2,8,18,.48);backdrop-filter:blur(12px) saturate(1.3)}',
  'body #twin-start-screen .ss-confirm{background:linear-gradient(165deg,rgba(18,36,60,.94),rgba(9,19,36,.92));' +
    'border:1px solid rgba(245,200,107,.55);border-left:4px solid #FF7A6B;border-radius:15px;' +
    'box-shadow:0 28px 62px rgba(2,8,18,.60);backdrop-filter:blur(14px) saturate(1.3)}',
  'body #twin-start-screen .ss-confirm p{color:#EDF4FC}',
  'body #twin-start-screen button.ss-btn{border-radius:14px;min-height:44px}',
  'body #twin-start-screen button.ss-primary{background:linear-gradient(160deg,#FFD98A,#F5C86B 52%,#F5A83D);' +
    'border:1px solid #FFE9BC;color:#3A2703;' +
    'box-shadow:inset 4px 0 0 #A86A12,inset 0 1px 0 rgba(255,248,226,.90),0 20px 46px rgba(245,168,61,.48)}',
  'body #twin-start-screen button.ss-primary:hover{filter:brightness(1.05);' +
    'box-shadow:inset 4px 0 0 #A86A12,inset 0 1px 0 rgba(255,248,226,.95),0 24px 54px rgba(245,168,61,.58)}',
  'body #twin-start-screen button.ss-ghost{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88));' +
    'border:1px solid rgba(125,195,255,.50);color:#EDF4FC;' +
    'box-shadow:inset 4px 0 0 rgba(83,183,245,.75),0 16px 38px rgba(2,8,18,.48);' +
    'backdrop-filter:blur(14px) saturate(1.3)}',
  'body #twin-start-screen button.ss-ghost .ss-btn-sub{color:#8FA8C4}',
  'body #twin-start-screen button.ss-ghost:hover{background:linear-gradient(165deg,rgba(30,54,86,.94),rgba(14,30,52,.92));' +
    'box-shadow:inset 4px 0 0 #F5C86B,0 20px 44px rgba(245,168,61,.36)}',
  'body #twin-start-screen .ss-skip{color:#FFF3D6;text-shadow:0 1px 10px rgba(8,18,34,.85)}',
  'body #twin-start-screen .ss-foot{color:#DCE9F7;text-shadow:0 1px 10px rgba(8,18,34,.85)}',
  'body #twin-start-screen .ss-foot .ss-ver{color:#FFD98A}',
  'body #twin-start-screen .ss-phase-dock{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88));' +
    'border:1px solid rgba(245,200,107,.55);border-radius:15px;' +
    'box-shadow:0 18px 42px rgba(2,8,18,.50);backdrop-filter:blur(14px) saturate(1.3)}',
  'body #twin-start-screen .ss-phase-label{color:#FFD98A}',
  'body #twin-start-screen button.ss-phase-btn{color:#B9CFE6;border-radius:10px;min-height:44px}',
  'body #twin-start-screen button.ss-phase-btn:hover{background:rgba(83,183,245,.22)}',
  'body #twin-start-screen button.ss-phase-btn[aria-pressed="true"]{color:#3A2703;font-weight:900;' +
    'background:linear-gradient(160deg,#FFD98A,#F5A83D);border-color:#FFE9BC;' +
    'box-shadow:inset 0 -3px 0 #A86A12,0 10px 24px rgba(245,168,61,.42)}',
  'body #twin-start-cover .ss-cover-halo{background:radial-gradient(circle,rgba(255,214,150,.40) 0%,rgba(245,200,107,.18) 38%,rgba(245,200,107,0) 68%)}',
  'body #twin-start-cover .ss-cover-company{color:#FFF3D6;text-shadow:0 2px 16px rgba(8,18,34,.80)}',
  'body #twin-start-cover .ss-cover-line{color:#FFF8E8;text-shadow:0 2px 16px rgba(8,18,34,.85)}',
  'body #twin-start-cover .ss-cover-dots i{background:#F5C86B;box-shadow:0 0 18px rgba(245,200,107,.95)}',

  /* ========== 十三、焦点金圈 / 滚动条 / 减少动态 ========== */
  'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,' +
    'textarea:focus-visible,[tabindex]:focus-visible{outline:2px solid #F5C86B!important;' +
    'outline-offset:2px;box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(245,200,107,.75),rgba(83,183,245,.65));border-radius:99px}',
  '::-webkit-scrollbar-track{background:rgba(9,19,36,.55)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#top .tstat,#top .tbtn,#rail button,#districts button,#mapTools button,' +
    '#sheetTabs button,#sheet .sh .x,.actBtn,.wbNav button,.tkBtn,.spd button,' +
    '#oppCard .ob,.miniCard,.revCard,.dept,.camp,.kbCard,' +
    '#equip359Box button,#personal359Box button,' +
    '#decor3dRoot .d3-btn,#hqDecorRoot .hq3-btn,#homeDecorRoot .hd3-btn,' +
    '#decor3dRoot .d3-card,#hqDecorRoot .hq3-card,#homeDecorRoot .hd3-card,' +
    '#twin-start-screen button.ss-btn,#twin-start-screen button.ss-phase-btn' +
    '{transition:none!important;transform:none!important}}',
].join('\n');
function ui359Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('ui359-style');
    if (old) { old.textContent = UI359_CSS; return true; }
    var el = document.createElement('style');
    el.id = 'ui359-style';
    el.textContent = UI359_CSS;
    document.head.appendChild(el);
    return true;
  } catch (e) { return false; }
}
ui359Install();
/* ================= 界面精修结束 v3.59 ================= */
