/* ================= 界面精修 v3.58（sandbox/ui-deep-v358.js） =================
 * 承 v3.57 明亮体系（暖白/浅绿/品牌金），精修剩余三处：
 * 行情终端保留专业深色但提亮分层、3D 场景外框明亮玻璃、
 * 启动界面暖光仪式感。第二轮全页面配色再校准（文件后部第四节）：
 * 用户看 v3.57 原话「不是太暗沉，就是太白」，改暖象牙奶油底+
 * 深墨绿骨架+黄铜金，卡片三档明度，白面积明显收敛。
 * 只动样式，不改逻辑数值存档，不新增文案。
 * 选择器依据（grep 核对）：
 *  行情：capital/capital.js 的 #capSectorBar327/#capKlineBox327，
 *    kline-terminal-ui.js 的 #kltCanvas/#kltReadout/[data-kltperiod]
 *    与内联色 #0b1626/#f0433a/#2ebd85/#8fa3bf，sector-index-ops.js
 *    的 .sectorIndexBar；
 *  3D：storeops/decor3d.js 的 #decor3dRoot/.d3-* 与
 *    #hqDecorRoot/.hq3-*，founder/home3d.js 的 #homeDecorRoot/.hd3-*；
 *  启动：startscreen.js 的 #twin-start-screen/.ss-* 与
 *    #twin-start-cover/.ss-cover-*。 */
var UI358_3D = [['#decor3dRoot', 'd3'], ['#hqDecorRoot', 'hq3'],
  ['#homeDecorRoot', 'hd3']];
function _ui3583d(suffix) {
  return UI358_3D.map(function (r) {
    return 'body ' + r[0] + ' .' + r[1] + suffix;
  }).join(',');
}
var UI358_CSS = [
  /* ========== 一、行情终端：深色专业、高级不暗沉 ========== */
  /* 外框：深海蓝绿渐变+金色描边+顶部柔光，与明亮页形成对照层次 */
  '#capKlineBox327>div{background:radial-gradient(900px 420px at 85% -10%,rgba(255,196,86,.20),transparent 55%),' +
    'radial-gradient(760px 520px at 0% 110%,rgba(46,189,133,.16),transparent 55%),' +
    'linear-gradient(165deg,#10263F,#0A1B30 55%,#0C2233)!important;' +
    'border:1px solid rgba(240,190,110,.45)!important;border-radius:18px!important;' +
    'box-shadow:0 22px 48px rgba(23,50,74,.35),inset 0 1px 0 rgba(255,244,214,.28)}',
  /* 先把整屏字色收回终端浅色（压过明亮页的深字），再逐色还原涨跌 */
  '#capKlineBox327,#capKlineBox327 *,#sheet #capKlineBox327,#sheet #capKlineBox327 *{color:#EAF2FB!important}',
  '#capKlineBox327 [style*="color:#f0433a"],#sheet #capKlineBox327 [style*="color:#f0433a"]{color:#FF6B5E!important}',
  '#capKlineBox327 [style*="color:#2ebd85"],#sheet #capKlineBox327 [style*="color:#2ebd85"]{color:#35D99A!important}',
  '#capKlineBox327 [style*="color:#8fa3bf"],#sheet #capKlineBox327 [style*="color:#8fa3bf"]{color:#A9BCD4!important}',
  '#capKlineBox327 [style*="color:#f5c542"],#sheet #capKlineBox327 [style*="color:#f5c542"]{color:#FFC94D!important}',
  '#capKlineBox327 [style*="color:#e05fd0"],#sheet #capKlineBox327 [style*="color:#e05fd0"]{color:#F08AE0!important}',
  '#capKlineBox327 [style*="color:#fff"],#sheet #capKlineBox327 [style*="color:#fff"]{color:#FFFFFF!important}',
  /* 面板分层：上亮下深、细金边、内高光，指数条/盘口/三栏同语言 */
  '#capKlineBox327 [style*="background:#0b1626"]{background:linear-gradient(170deg,rgba(38,74,110,.85),rgba(16,38,63,.92) 55%,rgba(12,34,51,.95))!important;' +
    'border:1px solid rgba(240,190,110,.28)!important;border-radius:14px!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,244,214,.18),0 10px 26px rgba(3,12,24,.35)}',
  /* 数字对齐：等宽数字贯穿指数、最新价、盘口与三栏 */
  '#capKlineBox327{font-variant-numeric:tabular-nums lining-nums}',
  '#capKlineBox327 [style*="font-size:20px"]{font-size:22px!important;letter-spacing:.5px;' +
    'font-variant-numeric:tabular-nums lining-nums;text-shadow:0 2px 12px rgba(0,0,0,.35)}',
  '#capKlineBox327 [style*="font-size:34px"]{font-size:38px!important;letter-spacing:.5px;' +
    'font-variant-numeric:tabular-nums lining-nums;text-shadow:0 3px 16px rgba(0,0,0,.4)}',
  /* 五档盘口与行情键值行：细分隔、悬停亮起、量价右对齐不跳动 */
  '#capKlineBox327 [style*="line-height:1.9"],#capKlineBox327 [style*="line-height:2"]{' +
    'font-variant-numeric:tabular-nums lining-nums;padding:1px 6px;border-radius:6px;' +
    'border-bottom:1px solid rgba(169,188,212,.10);transition:background .15s ease}',
  '#capKlineBox327 [style*="line-height:1.9"]:hover,#capKlineBox327 [style*="line-height:2"]:hover{' +
    'background:rgba(255,196,86,.10)}',
  '#capKlineBox327 [style*="line-height:1.75"]{border-bottom-color:rgba(169,188,212,.14)!important}',
  /* 左导航选中项：墨绿渐变+金脊，字仍白 */
  '#capKlineBox327 [style*="linear-gradient(180deg,#1d4e89"]{' +
    'background:linear-gradient(180deg,#14707E,#0E4A5E)!important;' +
    'box-shadow:inset 3px 0 0 #F0BE6E,inset 0 1px 0 rgba(255,244,214,.25)}',
  /* 周期切换：药丸钮，选中品牌金、未选描边玻璃，够得着 */
  '#capKlineBox327 [data-kltperiod]{min-height:40px;padding:6px 16px!important;border-radius:999px!important;' +
    'border:1px solid rgba(169,188,212,.35)!important;background:rgba(255,255,255,.06)!important;' +
    'color:#C9D8EA!important;transition:transform .15s ease,box-shadow .15s ease,background .15s ease}',
  '#capKlineBox327 [data-kltperiod]:hover{transform:translateY(-1px);border-color:rgba(240,190,110,.7)!important}',
  '#capKlineBox327 [data-kltperiod][aria-pressed="true"]{' +
    'background:linear-gradient(160deg,#FFC456,#F09A1F)!important;color:#3A2703!important;' +
    'border-color:#FFD98A!important;font-weight:900;box-shadow:0 8px 20px rgba(240,154,31,.35)}',
  '#capKlineBox327 [data-kltperiod]:focus-visible{outline:2px solid #FFC94D;outline-offset:2px}',
  /* 图面与读数条：金边圆角，蜡烛提亮一档，读数成条 */
  '#kltCanvas{border:1px solid rgba(240,190,110,.30);border-radius:12px;' +
    'box-shadow:inset 0 0 0 1px rgba(255,244,214,.08),0 12px 28px rgba(3,12,24,.4);' +
    'filter:saturate(1.16) brightness(1.07)}',
  '#kltReadout{font-variant-numeric:tabular-nums lining-nums;color:#D8E6F5!important;' +
    'background:rgba(255,196,86,.10);border-left:3px solid #F0BE6E;border-radius:8px;' +
    'padding:5px 10px;min-height:30px!important;box-sizing:border-box}',
  /* 终端上方七行业指数条：同款深色条，红涨绿跌带箭头不只靠色 */
  '#capSectorBar327 .sectorIndexBar{background:linear-gradient(90deg,#10263F,#0C2233)!important;' +
    'border:1px solid rgba(240,190,110,.40);border-radius:14px;padding:10px 14px!important;' +
    'margin-bottom:10px;box-shadow:inset 0 1px 0 rgba(255,244,214,.20),0 12px 28px rgba(23,50,74,.28);' +
    'font-variant-numeric:tabular-nums lining-nums}',
  '#capSectorBar327 .sectorIndexBar,#capSectorBar327 .sectorIndexBar *,' +
    '#sheet #capSectorBar327 .sectorIndexBar,#sheet #capSectorBar327 .sectorIndexBar *{color:#EAF2FB!important}',
  '#capSectorBar327 [style*="color:var(--mut)"],#sheet #capSectorBar327 [style*="color:var(--mut)"]{color:#A9BCD4!important}',
  '#capSectorBar327 [style*="color:#d33"],#sheet #capSectorBar327 [style*="color:#d33"]{color:#FF6B5E!important}',
  '#capSectorBar327 [style*="color:#1a9e54"],#sheet #capSectorBar327 [style*="color:#1a9e54"]{color:#35D99A!important}',

  /* ========== 二、3D 场景外框：明亮玻璃+品牌金绿 ========== */
  'body #decor3dRoot,body #hqDecorRoot,body #homeDecorRoot{color:#17324A!important;' +
    'background:radial-gradient(1100px 640px at 80% -10%,rgba(255,214,150,.8),transparent 60%),' +
    'radial-gradient(900px 620px at 0% 110%,rgba(150,225,205,.7),transparent 55%),' +
    'linear-gradient(160deg,#FDF6E9,#EFF7F2 55%,#E8F1F7)!important}',
  _ui3583d('-top') + ',' + _ui3583d('-bottom') + '{background:linear-gradient(165deg,rgba(255,253,248,.94),rgba(242,248,243,.90))!important;' +
    'backdrop-filter:blur(14px) saturate(1.25);-webkit-backdrop-filter:blur(14px) saturate(1.25);' +
    'box-shadow:0 10px 28px rgba(80,110,90,.18),inset 0 1px 0 rgba(255,255,255,.9)}',
  _ui3583d('-top') + '{border-bottom:2px solid rgba(240,154,31,.45)!important}',
  _ui3583d('-bottom') + '{border-top:2px solid rgba(240,154,31,.40)!important}',
  _ui3583d('-title') + '{color:#8A5A10!important;letter-spacing:1.5px;font-weight:900;' +
    'text-shadow:0 2px 12px rgba(240,154,31,.30)}',
  _ui3583d('-store') + '{color:#0E5A66!important;background:linear-gradient(160deg,rgba(150,225,205,.45),rgba(255,255,255,.9));' +
    'border:1px solid rgba(14,124,134,.35)!important;border-radius:999px!important;font-weight:700}',
  /* 工具条按钮三档：常态白玻璃、悬停浮起、选中品牌金 */
  _ui3583d('-btn') + '{background:rgba(255,255,255,.88)!important;color:#33506A!important;' +
    'border:1px solid rgba(232,137,12,.38)!important;border-radius:11px!important;' +
    'min-height:40px;padding:7px 14px!important;font-weight:700;' +
    'box-shadow:0 4px 12px rgba(80,110,90,.14),inset 0 1px 0 rgba(255,255,255,.9);' +
    'transition:transform .15s ease,box-shadow .15s ease,background .15s ease}',
  _ui3583d('-btn:hover') + '{transform:translateY(-1px);border-color:rgba(232,137,12,.75)!important;' +
    'box-shadow:0 8px 20px rgba(240,154,31,.25)}',
  _ui3583d('-btn.on') + '{background:linear-gradient(160deg,#FFC456,#F09A1F)!important;color:#3A2703!important;' +
    'border-color:#FFD98A!important;font-weight:900;box-shadow:0 8px 20px rgba(240,154,31,.35)}',
  _ui3583d('-btn:focus-visible') + '{outline:2px solid #E8890C;outline-offset:2px}',
  _ui3583d('-btn:disabled') + '{opacity:1!important;color:#5B7186!important;border-style:dashed!important;cursor:not-allowed}',
  /* 舞台外框：场景照常，框线金绿、内阴影收边 */
  _ui3583d('-stage') + '{background:radial-gradient(120% 100% at 50% 0%,#F7ECD2 0%,#DCEFE6 62%,#CFE4EE 100%)!important;' +
    'box-shadow:inset 0 0 0 1px rgba(240,190,110,.35),inset 0 18px 36px rgba(255,214,150,.25),inset 0 -22px 44px rgba(23,90,80,.18)}',
  _ui3583d('-loading') + '{color:#5B7186!important;font-weight:700;letter-spacing:1px}',
  /* 浮层（提示/选中条/回执）：明亮玻璃浮在场景上 */
  _ui3583d('-hint') + ',' + _ui3583d('-selbar') + ',' + _ui3583d('-toast') +
    '{background:linear-gradient(165deg,rgba(255,253,248,.95),rgba(242,248,243,.92))!important;' +
    'color:#17324A!important;border:1px solid rgba(232,137,12,.45)!important;border-radius:14px!important;' +
    'backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);' +
    'box-shadow:0 16px 36px rgba(80,110,90,.28),inset 0 1px 0 rgba(255,255,255,.9)}',
  /* 侧栏详情面板：暖白玻璃、标题金、说明墨绿灰 */
  _ui3583d('-side') + '{background:linear-gradient(170deg,rgba(255,253,248,.96),rgba(240,248,243,.94))!important;' +
    'border-left:2px solid rgba(240,154,31,.40)!important;color:#17324A!important;' +
    'box-shadow:-14px 0 34px rgba(80,110,90,.16)}',
  'body #decor3dRoot .d3-side h3,body #hqDecorRoot .hq3-side h3,body #homeDecorRoot .hd3-side h3' +
    '{color:#8A5A10!important;letter-spacing:1.5px}',
  _ui3583d('-plan') + '{background:linear-gradient(160deg,rgba(255,196,86,.28),rgba(255,255,255,.92))!important;' +
    'border:1px solid rgba(232,137,12,.35)!important;border-radius:12px!important;color:#41586C!important}',
  _ui3583d('-plan b') + '{color:#A86A12!important}',
  _ui3583d('-tab') + '{color:#5B7186!important;border-radius:10px 10px 0 0;min-height:40px;' +
    'transition:color .15s ease,background .15s ease}',
  _ui3583d('-tab:hover') + '{color:#8A5A10!important;background:rgba(255,196,86,.18)}',
  _ui3583d('-tab.on') + '{color:#7A4D08!important;border-bottom:3px solid #F09A1F!important;font-weight:900}',
  _ui3583d('-card') + '{background:linear-gradient(165deg,rgba(255,255,255,.96),rgba(246,250,246,.92))!important;' +
    'border:1px solid rgba(23,90,80,.16)!important;border-radius:14px!important;color:#17324A!important;' +
    'box-shadow:0 6px 16px rgba(80,110,90,.12);transition:transform .16s ease,box-shadow .16s ease}',
  _ui3583d('-card:hover') + '{transform:translateY(-2px);border-color:rgba(232,137,12,.6)!important;' +
    'box-shadow:0 14px 30px rgba(80,110,90,.22)}',
  _ui3583d('-card.on') + '{background:linear-gradient(165deg,rgba(255,214,150,.55),rgba(255,253,248,.96))!important;' +
    'border-color:#E8890C!important;box-shadow:0 0 0 2px rgba(240,154,31,.45),0 14px 30px rgba(240,154,31,.22)!important}',
  _ui3583d('-card .nm') + '{color:#17324A!important}',
  _ui3583d('-card .ds') + '{color:#5B7186!important}',
  _ui3583d('-card .pr') + '{color:#A86A12!important;font-weight:800}',
  _ui3583d('-tpl') + '{border-top:1px solid rgba(232,137,12,.30)!important}',
  'body #decor3dRoot .d3-tpl h4,body #hqDecorRoot .hq3-tpl h4,body #homeDecorRoot .hd3-tpl h4{color:#8A5A10!important}',
  _ui3583d('-tplrow') + '{background:rgba(255,255,255,.88)!important;border:1px solid rgba(23,90,80,.16)!important;' +
    'border-radius:12px!important;color:#33506A!important}',
  /* 底栏数字与主动作：数字等宽、应用金、保存墨绿 */
  _ui3583d('-stats') + '{color:#5B7186!important;font-variant-numeric:tabular-nums lining-nums}',
  _ui3583d('-stats b') + '{color:#17324A!important}',
  _ui3583d('-stats .gold') + '{color:#A86A12!important}',
  _ui3583d('-apply') + '{background:linear-gradient(160deg,#FFC456,#F09A1F)!important;color:#3A2703!important;' +
    'border-radius:11px!important;min-height:44px;padding:9px 20px!important;font-weight:900;' +
    'box-shadow:0 10px 24px rgba(240,154,31,.38),inset 0 1px 0 rgba(255,248,226,.8);' +
    'transition:transform .15s ease,box-shadow .15s ease}',
  _ui3583d('-apply:hover') + '{transform:translateY(-1px);box-shadow:0 14px 30px rgba(240,154,31,.45)}',
  _ui3583d('-save') + '{background:linear-gradient(160deg,#15917B,#0E6D5C)!important;color:#FFFFFF!important;' +
    'border:1px solid rgba(21,145,123,.6)!important;border-radius:11px!important;min-height:44px;' +
    'padding:9px 16px!important;font-weight:800;box-shadow:0 8px 20px rgba(14,109,92,.30);' +
    'transition:transform .15s ease,box-shadow .15s ease}',
  _ui3583d('-save:hover') + '{transform:translateY(-1px)}',
  _ui3583d('-apply:focus-visible') + ',' + _ui3583d('-save:focus-visible') +
    '{outline:2px solid #E8890C;outline-offset:2px}',
  /* 门店高峰卡 / 总部部门与楼层 / 房产时段签：同款明亮玻璃 */
  'body #decor3dRoot .d3-peakcard{background:linear-gradient(165deg,rgba(255,253,248,.96),rgba(240,248,243,.94))!important;' +
    'border:1px solid rgba(232,137,12,.45)!important;color:#17324A!important;' +
    'box-shadow:0 18px 40px rgba(80,110,90,.30)}',
  'body #decor3dRoot .d3-peakcard h4{color:#8A5A10!important}',
  'body #decor3dRoot .d3-peakcall{color:#0E7C5B!important;font-variant-numeric:tabular-nums}',
  'body #decor3dRoot .d3-peakrow{color:#41586C!important;font-variant-numeric:tabular-nums}',
  'body #decor3dRoot .d3-peakrow b{color:#17324A!important}',
  'body #decor3dRoot .d3-peakwhy{color:#7A4D08!important;border-top-color:rgba(232,137,12,.35)!important}',
  'body #decor3dRoot .d3-moodlabel,body #hqDecorRoot .hq3-shiftlabel,body #homeDecorRoot .hd3-timelabel' +
    '{color:#0E5A66!important;font-weight:700}',
  'body #hqDecorRoot .hq3-floorinfo,body #hqDecorRoot .hq3-depts' +
    '{background:linear-gradient(160deg,rgba(255,196,86,.24),rgba(255,255,255,.92))!important;' +
    'border:1px solid rgba(232,137,12,.38)!important;border-radius:12px!important;color:#41586C!important}',
  'body #hqDecorRoot .hq3-floorinfo h4,body #hqDecorRoot .hq3-depts h4{color:#8A5A10!important}',
  'body #hqDecorRoot .hq3-dept{background:rgba(255,255,255,.88)!important;' +
    'border:1px solid rgba(23,90,80,.16)!important;border-left:3px solid #F09A1F!important;color:#41586C!important}',
  'body #hqDecorRoot .hq3-dept .nm{color:#17324A!important}',
  'body #hqDecorRoot .hq3-dept .sub{color:#5B7186!important}',
  'body #hqDecorRoot .hq3-ops{background:linear-gradient(165deg,rgba(255,253,248,.94),rgba(242,248,243,.90))!important;' +
    'border-top:1px solid rgba(240,154,31,.40)!important;color:#5B7186!important;' +
    'font-variant-numeric:tabular-nums lining-nums}',
  'body #hqDecorRoot .hq3-ops b{color:#8A5A10!important}',

  /* ========== 三、启动界面：暖光仪式感，与明亮体系统一 ========== */
  /* 街景提亮、暗角收轻，昼夜氛围保留但不暗沉 */
  'body #twin-start-screen canvas.ss-night{filter:brightness(1.13) saturate(1.16) contrast(1.02)}',
  'body #twin-start-screen .ss-veil{background:radial-gradient(900px 560px at 82% 0%,rgba(255,214,150,.34),transparent 58%),' +
    'linear-gradient(90deg,rgba(16,38,58,.46) 0%,rgba(16,38,58,.22) 32%,rgba(16,38,58,0) 54%),' +
    'linear-gradient(180deg,rgba(255,214,150,.14) 0%,rgba(16,38,58,0) 26%,rgba(16,38,58,0) 68%,rgba(16,38,58,.34) 100%)}',
  'body #twin-start-screen[data-phase="day"] .ss-veil,body #twin-start-screen[data-phase="dawn"] .ss-veil{' +
    'background:radial-gradient(900px 560px at 82% 0%,rgba(255,214,150,.42),transparent 58%),' +
    'linear-gradient(90deg,rgba(253,246,233,.58) 0%,rgba(253,246,233,.24) 34%,rgba(253,246,233,0) 56%),' +
    'linear-gradient(180deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,0) 26%,rgba(16,38,58,0) 70%,rgba(16,38,58,.26) 100%)}',
  /* 品牌金字更亮、公司名与开场白暖白带光 */
  'body #twin-start-screen .ss-company{color:#FFF3D6;text-shadow:0 2px 16px rgba(16,38,58,.75),0 0 22px rgba(255,196,86,.35)}',
  'body #twin-start-screen .ss-line{color:#FFF8E8;text-shadow:0 2px 16px rgba(16,38,58,.8),0 0 18px rgba(255,196,86,.28)}',
  'body #twin-start-screen .ss-eyebrow{color:#FFD98A;text-shadow:0 2px 14px rgba(16,38,58,.8)}',
  'body #twin-start-screen .ss-rule{height:2px;border-radius:2px;' +
    'background:linear-gradient(90deg,#FFC456,#35D0A5 58%,transparent);box-shadow:0 2px 12px rgba(255,196,86,.45)}',
  /* 时刻签、账本、提示、确认：明亮玻璃卡，深字读得清 */
  'body #twin-start-screen .ss-moment{background:linear-gradient(160deg,rgba(255,253,248,.92),rgba(255,243,214,.88));' +
    'border:1px solid rgba(232,137,12,.5);border-radius:999px;color:#7A4D08;text-shadow:none;' +
    'box-shadow:0 8px 22px rgba(80,60,20,.25);backdrop-filter:blur(10px) saturate(1.2)}',
  'body #twin-start-screen .ss-ledger{background-image:repeating-linear-gradient(93deg,rgba(168,106,18,.05) 0 1px,rgba(168,106,18,0) 1px 5px),' +
    'linear-gradient(165deg,rgba(255,253,248,.96),rgba(240,248,243,.94));' +
    'border:1px solid rgba(232,137,12,.45);border-left:4px solid #15917B;border-radius:14px;' +
    'box-shadow:0 20px 44px rgba(80,60,20,.30),inset 0 1px 0 rgba(255,255,255,.95);' +
    'backdrop-filter:blur(12px) saturate(1.2)}',
  'body #twin-start-screen .ss-ledger-head{color:#8A5A10}',
  'body #twin-start-screen .ss-saveinfo{color:#17324A}',
  'body #twin-start-screen .ss-saveinfo b{color:#A86A12}',
  'body #twin-start-screen .ss-saveinfo .ss-savedat{color:#5B7186}',
  'body #twin-start-screen .ss-glance{color:#41586C;border-top-color:rgba(232,137,12,.35)}',
  'body #twin-start-screen .ss-notice{background:linear-gradient(165deg,rgba(255,253,248,.94),rgba(255,243,214,.90));' +
    'border:1px dashed rgba(232,137,12,.6);border-radius:14px;color:#7A4D08;' +
    'box-shadow:0 14px 32px rgba(80,60,20,.24);backdrop-filter:blur(10px) saturate(1.2)}',
  'body #twin-start-screen .ss-confirm{background:linear-gradient(165deg,rgba(255,253,248,.97),rgba(240,248,243,.95));' +
    'border:1px solid rgba(232,137,12,.5);border-left:4px solid #C24534;border-radius:14px;' +
    'box-shadow:0 24px 52px rgba(80,60,20,.34);backdrop-filter:blur(12px) saturate(1.2)}',
  'body #twin-start-screen .ss-confirm p{color:#17324A}',
  /* 菜单按钮：主钮品牌金、次钮明亮玻璃，悬停探出带光 */
  'body #twin-start-screen button.ss-btn{border-radius:14px}',
  'body #twin-start-screen button.ss-primary{background:linear-gradient(160deg,#FFD98A,#FFC456 52%,#F09A1F);' +
    'border:1px solid #FFE9BC;color:#3A2703;' +
    'box-shadow:inset 4px 0 0 #A86A12,inset 0 1px 0 rgba(255,248,226,.9),0 18px 42px rgba(240,154,31,.45)}',
  'body #twin-start-screen button.ss-primary:hover{filter:brightness(1.05);' +
    'box-shadow:inset 4px 0 0 #A86A12,inset 0 1px 0 rgba(255,248,226,.95),0 22px 50px rgba(240,154,31,.55)}',
  'body #twin-start-screen button.ss-ghost{background:linear-gradient(165deg,rgba(255,253,248,.94),rgba(240,248,243,.90));' +
    'border:1px solid rgba(232,137,12,.5);color:#17324A;' +
    'box-shadow:inset 4px 0 0 rgba(21,145,123,.65),0 14px 34px rgba(80,60,20,.26);' +
    'backdrop-filter:blur(12px) saturate(1.2)}',
  'body #twin-start-screen button.ss-ghost .ss-btn-sub{color:#5B7186}',
  'body #twin-start-screen button.ss-ghost:hover{background:linear-gradient(165deg,rgba(255,243,214,.97),rgba(255,253,248,.94));' +
    'box-shadow:inset 4px 0 0 #F09A1F,0 18px 40px rgba(240,154,31,.35)}',
  'body #twin-start-screen button.ss-btn:focus-visible{outline:2px solid #FFC456;outline-offset:3px;' +
    'box-shadow:0 0 0 6px rgba(255,196,86,.35),0 18px 42px rgba(80,60,20,.35)}',
  'body #twin-start-screen .ss-skip{color:#FFF3D6;text-shadow:0 1px 10px rgba(16,38,58,.8)}',
  'body #twin-start-screen .ss-foot{color:#E8EEF7;text-shadow:0 1px 10px rgba(16,38,58,.8)}',
  'body #twin-start-screen .ss-foot .ss-ver{color:#FFD98A}',
  /* 街景时段牌：明亮玻璃，选中金底粗字 */
  'body #twin-start-screen .ss-phase-dock{background:linear-gradient(165deg,rgba(255,253,248,.94),rgba(240,248,243,.90));' +
    'border:1px solid rgba(232,137,12,.5);border-radius:14px;' +
    'box-shadow:0 16px 36px rgba(80,60,20,.28);backdrop-filter:blur(12px) saturate(1.2)}',
  'body #twin-start-screen .ss-phase-label{color:#8A5A10}',
  'body #twin-start-screen button.ss-phase-btn{color:#33506A;border-radius:10px}',
  'body #twin-start-screen button.ss-phase-btn:hover{background:rgba(255,196,86,.28)}',
  'body #twin-start-screen button.ss-phase-btn[aria-pressed="true"]{color:#3A2703;font-weight:900;' +
    'background:linear-gradient(160deg,#FFC456,#F09A1F);border-color:#FFD98A;' +
    'box-shadow:inset 0 -3px 0 #A86A12,0 8px 20px rgba(240,154,31,.38)}',
  'body #twin-start-screen button.ss-phase-btn:focus-visible{outline:2px solid #E8890C;outline-offset:2px}',
  /* 首帧遮罩：暖光晕更盛，金字与灯点更亮 */
  'body #twin-start-cover .ss-cover-halo{background:radial-gradient(circle,rgba(255,214,150,.38) 0%,rgba(255,196,86,.16) 38%,rgba(255,196,86,0) 68%)}',
  'body #twin-start-cover .ss-cover-company{color:#FFF3D6;text-shadow:0 2px 16px rgba(16,38,58,.75)}',
  'body #twin-start-cover .ss-cover-line{color:#FFF8E8;text-shadow:0 2px 16px rgba(16,38,58,.8)}',
  'body #twin-start-cover .ss-cover-dots i{background:#FFC456;box-shadow:0 0 18px rgba(255,196,86,.95)}',
  /* ========== 四、全页面配色再校准：暖象牙奶油+墨绿骨架+黄铜金 ==========
   * 用户看 v3.57 原话「不是太暗沉，就是太白」：本层排在最后，
   * 覆盖 v3.57 的 #FFFDF8/#FFFFFF 大面积白与本文件前部的近白玻璃，
   * 找中间高级感——底有色温、卡分三档、顶栏左导航墨绿锚点。 */
  ':root{--ink:#1E332A;--mut:#5C6E5E;--line:rgba(30,77,62,.30);--gold:#C99A3C;--gold2:#8A5A10;--cyan:#3E7A5E}',
  'body{color:#1E332A!important}',
  /* 底：暖象牙/奶油渐变带鼠尾草尾色，非纯白有色温 */
  'body{background:radial-gradient(1200px 700px at 75% -10%,rgba(201,154,60,.34),transparent 60%),' +
    'radial-gradient(900px 650px at 5% 110%,rgba(168,191,165,.55),transparent 55%),' +
    'linear-gradient(160deg,#F3EAD8,#EFE6D2 52%,#E3E2C6)!important}',
  /* 地图：色彩更浓郁有城市气息，暖色罩收边 */
  '#center canvas{filter:saturate(1.38) contrast(1.08) brightness(1.02) sepia(.12)}',
  '#center{background:transparent;box-shadow:inset 0 0 110px rgba(201,154,60,.30),inset 0 0 0 1px rgba(201,154,60,.35)}',
  /* 玻璃：奶油鼠尾草分层，收敛近白 */
  '.glass{background:linear-gradient(165deg,rgba(247,238,219,.93),rgba(240,233,210,.90) 60%,rgba(220,229,208,.90))!important;color:#1E332A;' +
    'border:1px solid rgba(201,154,60,.45)!important;' +
    'box-shadow:0 14px 34px rgba(90,74,40,.24),inset 0 1px 0 rgba(252,242,216,.85)}',
  /* 顶栏：深墨绿品牌锚点，黄铜金字边，不沉闷 */
  '#top{background:linear-gradient(160deg,#1E4D3E,#173F33 55%,#12352B)!important;color:#F3EAD8;' +
    'border-bottom:2px solid rgba(201,154,60,.65)!important;' +
    'box-shadow:0 12px 30px rgba(18,53,43,.38),inset 0 1px 0 rgba(233,196,106,.28)}',
  '#top .brand .bt{color:#E9C46A;text-shadow:0 2px 14px rgba(201,154,60,.55)}',
  '#top .tstat{background:linear-gradient(160deg,rgba(243,234,216,.16),rgba(168,191,165,.10));' +
    'border:1px solid rgba(201,154,60,.45);box-shadow:inset 0 1px 0 rgba(252,242,216,.22)}',
  '#top .tstat .v{color:#FCF2D8}',
  '#top .tchip,#top .tchip *{color:#C9D6BE!important}',
  '.tbtn,.tkBtn,.spd button{background:linear-gradient(160deg,#F3EAD8,#E7E0C4)!important;color:#1E4D3E!important;' +
    'border:1px solid rgba(201,154,60,.50)!important}',
  '#top .tbtn{background:linear-gradient(160deg,rgba(243,234,216,.18),rgba(168,191,165,.12))!important;' +
    'color:#F3EAD8!important;border:1px solid rgba(201,154,60,.55)!important}',
  '#top .tbtn:hover{box-shadow:0 6px 16px rgba(201,154,60,.40)}',
  '.spd button.on{background:linear-gradient(160deg,#E3B95C,#C99A3C)!important;color:#2E2003!important}',
  /* 左导航：同款墨绿骨架，选中黄铜金脊 */
  '#rail{background:linear-gradient(175deg,#1E4D3E,#173F33 55%,#12352B)!important;' +
    'border:1px solid rgba(201,154,60,.45)!important;' +
    'box-shadow:0 16px 36px rgba(18,53,43,.36),inset 0 1px 0 rgba(233,196,106,.24)}',
  '#rail button{color:#DCE5D0}',
  '#rail button:hover{background:rgba(168,191,165,.20);color:#FCF2D8}',
  '#rail button.on{background:linear-gradient(90deg,rgba(201,154,60,.42),rgba(168,191,165,.18))!important;' +
    'color:#FFE9BC!important;box-shadow:inset 3px 0 0 #E9C46A,0 6px 18px rgba(18,53,43,.40)}',
  /* 底栏行情条：墨绿收尾，与顶栏呼应 */
  '#ticker{background:linear-gradient(90deg,#173F33,#1E4D3E 55%,#173F33)!important;color:#EFE6D2;' +
    'border-top:1px solid rgba(201,154,60,.55)}',
  /* 抽屉页（总部/财务/组织/营销/供应链/私人生活等）：奶油底、墨绿页眉 */
  '#sheet{background:linear-gradient(170deg,#F1E7D0,#E7E0C4)!important;color:#1E332A;' +
    'border-left:2px solid rgba(201,154,60,.60);box-shadow:-18px 0 42px rgba(90,74,40,.28)}',
  '#sheet .sh{background:linear-gradient(120deg,#1E4D3E,#173F33 60%,#2A5A47)!important;' +
    'border-bottom:2px solid rgba(201,154,60,.65)}',
  '#sheet .sh .st{color:#E9C46A!important}',
  '#sheet .sh .ss{color:#DCE5D0!important}',
  '#sheetTabs button{background:linear-gradient(160deg,#E7E0C4,#DCE5D0);color:#33503F;' +
    'border:1px solid rgba(30,77,62,.28)}',
  '#sheetTabs button:hover{color:#8A5A10;border-color:rgba(201,154,60,.65)}',
  '#sheetTabs button.on{background:linear-gradient(160deg,#1E4D3E,#173F33);color:#FFE9BC;' +
    'box-shadow:inset 0 2px 0 #E9C46A}',
  /* 卡片三档明度：底 #EFE6D2 < 卡 #F9F1DE < 重点卡 #FCF2D8，金绿细边不发飘 */
  '.miniCard,.revCard,.kpiS,.kpi3,.bcard,.dept,.camp,.kbCard,' +
    '.personal355-card,.supply356-card,.romance356-card{' +
    'background:linear-gradient(165deg,#F9F1DE,#F0E5CC)!important;color:#1E332A;' +
    'border:1px solid rgba(138,90,16,.30)!important;' +
    'box-shadow:0 8px 20px rgba(90,74,40,.18),inset 0 1px 0 rgba(252,242,216,.80)}',
  '.miniCard:hover,.revCard:hover,.dept:hover,.camp:hover,.kbCard:hover{' +
    'box-shadow:0 16px 34px rgba(90,74,40,.26),0 0 0 1px rgba(201,154,60,.50)}',
  '.kpiRow .kpiS:first-child{background:linear-gradient(160deg,#FCF2D8,#F2DFAE)!important;' +
    'border:1px solid rgba(201,154,60,.70)!important;' +
    'box-shadow:0 12px 28px rgba(201,154,60,.32),inset 0 1px 0 rgba(252,242,216,.90)}',
  '.miniCard h4{color:#8A5A10;border-bottom:1px solid rgba(201,154,60,.45)}',
  '.kpiS .v,.kpi3 .v{color:#1E332A;text-shadow:0 2px 10px rgba(201,154,60,.35)}',
  '#cityPanel,#evPanel{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(231,224,196,.93))!important;' +
    'color:#1E332A;border:1px solid rgba(201,154,60,.50)!important;' +
    'box-shadow:0 16px 38px rgba(90,74,40,.28)}',
  '#evPanel .ev:hover{background:rgba(201,154,60,.14)}',
  /* 数据区对比：深墨绿字、鼠尾草表头、金色悬停 */
  '#cityPanel,#cityPanel *,#sheet,#sheet *,.bcard,.bcard *{color:#2E4238!important}',
  '#cityPanel h3,#sheet h2,#sheet h3,.bcard h3,#cityPanel .cn{color:#7A5510!important}',
  '#cityPanel .v,.bcard .v,#sheet .v{color:#1E332A!important}',
  '#sheet .sh .st{color:#E9C46A!important}#sheet .sh .ss{color:#DCE5D0!important}',
  '.kvR{color:#33503F;border-bottom-color:rgba(30,77,62,.20)}',
  'table.tbl th{color:#173F33;background:linear-gradient(160deg,#DCE5D0,#C9D6BE);' +
    'border-bottom:2px solid rgba(201,154,60,.60)}',
  'table.tbl td{color:#2E4238}',
  'table.tbl tr:nth-child(even) td{background:rgba(168,191,165,.20)}',
  'table.tbl tr:hover td{background:rgba(201,154,60,.16)}',
  '.pill{background:linear-gradient(160deg,#DCE5D0,#C9D6BE);color:#173F33;' +
    'border:1px solid rgba(30,77,62,.32)}',
  '.todoRow:hover{background:rgba(201,154,60,.16)}',
  /* 按钮：奶油鼠尾草分层，不再白底 */
  '.actBtn,#sheet .actBtn{color:#6E4A08!important;' +
    'background:linear-gradient(160deg,#F2DFAE,#EFE6D2)!important;' +
    'border:1px solid rgba(201,154,60,.60)!important;' +
    'box-shadow:0 4px 12px rgba(90,74,40,.18)}',
  '.actBtn.blue,#sheet .actBtn.blue{color:#173F33!important;' +
    'background:linear-gradient(160deg,#C9D6BE,#EFE6D2)!important;border-color:rgba(30,77,62,.40)!important}',
  '.actBtn.red,#sheet .actBtn.red{color:#8A2A18!important;' +
    'background:linear-gradient(160deg,#EFC4A8,#EFE6D2)!important;border-color:rgba(160,70,40,.45)!important}',
  '.actBtn:hover{box-shadow:0 8px 20px rgba(201,154,60,.36)}',
  '.wbNav button{background:linear-gradient(160deg,#F3EAD8,#E7E0C4);color:#33503F;' +
    'border:1px solid rgba(30,77,62,.26)}',
  '.wbNav button:hover{background:rgba(168,191,165,.35);color:#173F33}',
  '.wbNav button.on{background:linear-gradient(90deg,#1E4D3E,#2A5A47);color:#FFE9BC;' +
    'box-shadow:inset 3px 0 0 #E9C46A}',
  /* 地图控件：奶油钮、墨绿选中 */
  '#districts button,#mapTools button{background:linear-gradient(160deg,#F7EEDB,#EFE6D2)!important;' +
    'color:#1E4D3E!important;border:1px solid rgba(201,154,60,.55)!important;' +
    'box-shadow:0 6px 16px rgba(90,74,40,.22)}',
  '#districts button:hover,#mapTools button:hover{border-color:#C99A3C;color:#8A5A10!important}',
  '#districts button.on,#mapTools button.on{background:linear-gradient(160deg,#1E4D3E,#173F33)!important;' +
    'color:#FFE9BC!important;border-color:rgba(201,154,60,.70)!important}',
  '#mapTools{background:linear-gradient(165deg,rgba(247,238,219,.93),rgba(220,229,208,.90))!important;' +
    'border:1px solid rgba(201,154,60,.45)}',
  '#toast{background:linear-gradient(160deg,#1E4D3E,#173F33)!important;color:#F3EAD8;' +
    'border:1px solid rgba(201,154,60,.65)}',
  '::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(201,154,60,.75),rgba(62,122,94,.65));border-radius:99px}',
  '::-webkit-scrollbar-track{background:#E7E0C4}',
  /* 行情终端：深色保留，与墨绿金统一（覆盖前部深海蓝） */
  '#capKlineBox327>div{background:radial-gradient(900px 420px at 85% -10%,rgba(233,196,106,.22),transparent 55%),' +
    'radial-gradient(760px 520px at 0% 110%,rgba(62,122,94,.30),transparent 55%),' +
    'linear-gradient(165deg,#1E4D3E,#14342B 55%,#12352B)!important;' +
    'border:1px solid rgba(201,154,60,.60)!important;' +
    'box-shadow:0 22px 48px rgba(18,53,43,.42),inset 0 1px 0 rgba(252,242,216,.26)}',
  '#capKlineBox327 [style*="background:#0b1626"]{' +
    'background:linear-gradient(170deg,rgba(42,90,71,.88),rgba(23,63,51,.93) 55%,rgba(18,53,43,.96))!important;' +
    'border:1px solid rgba(201,154,60,.38)!important}',
  '#capSectorBar327 .sectorIndexBar{background:linear-gradient(90deg,#1E4D3E,#14342B)!important;' +
    'border:1px solid rgba(201,154,60,.55)}',
  /* 3D 外框跟上：奶油鼠尾草底、墨绿顶栏、奶油卡 */
  'body #decor3dRoot,body #hqDecorRoot,body #homeDecorRoot{color:#1E332A!important;' +
    'background:radial-gradient(1100px 640px at 80% -10%,rgba(201,154,60,.38),transparent 60%),' +
    'radial-gradient(900px 620px at 0% 110%,rgba(168,191,165,.60),transparent 55%),' +
    'linear-gradient(160deg,#F3EAD8,#EFE6D2 55%,#E3E2C6)!important}',
  _ui3583d('-top') + '{background:linear-gradient(160deg,#1E4D3E,#173F33 60%,#12352B)!important;' +
    'border-bottom:2px solid rgba(201,154,60,.65)!important;' +
    'box-shadow:0 10px 28px rgba(18,53,43,.36),inset 0 1px 0 rgba(233,196,106,.26)}',
  'body #decor3dRoot .d3-top *,body #hqDecorRoot .hq3-top *,body #homeDecorRoot .hd3-top *{color:#F3EAD8!important}',
  _ui3583d('-title') + '{color:#E9C46A!important;text-shadow:0 2px 12px rgba(201,154,60,.55)}',
  _ui3583d('-store') + '{color:#DCE5D0!important;background:linear-gradient(160deg,rgba(168,191,165,.30),rgba(243,234,216,.14));' +
    'border:1px solid rgba(201,154,60,.55)!important}',
  _ui3583d('-bottom') + '{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(231,224,196,.93))!important;' +
    'border-top:2px solid rgba(201,154,60,.55)!important;' +
    'box-shadow:0 -10px 28px rgba(90,74,40,.22),inset 0 1px 0 rgba(252,242,216,.85)}',
  _ui3583d('-btn') + '{background:linear-gradient(160deg,#F7EEDB,#EFE6D2)!important;color:#1E4D3E!important;' +
    'border:1px solid rgba(201,154,60,.55)!important;' +
    'box-shadow:0 4px 12px rgba(90,74,40,.18),inset 0 1px 0 rgba(252,242,216,.85)}',
  _ui3583d('-btn.on') + '{background:linear-gradient(160deg,#E3B95C,#C99A3C)!important;color:#2E2003!important;' +
    'border-color:#E9C46A!important;box-shadow:0 8px 20px rgba(201,154,60,.42)}',
  _ui3583d('-stage') + '{background:radial-gradient(120% 100% at 50% 0%,#F3EAD8 0%,#DCE5D0 62%,#C9D6BE 100%)!important;' +
    'box-shadow:inset 0 0 0 1px rgba(201,154,60,.45),inset 0 18px 36px rgba(201,154,60,.28),inset 0 -22px 44px rgba(23,63,51,.22)}',
  _ui3583d('-hint') + ',' + _ui3583d('-selbar') + ',' + _ui3583d('-toast') +
    '{background:linear-gradient(165deg,rgba(247,238,219,.96),rgba(231,224,196,.94))!important;' +
    'color:#1E332A!important;border:1px solid rgba(201,154,60,.55)!important;' +
    'box-shadow:0 16px 36px rgba(90,74,40,.30),inset 0 1px 0 rgba(252,242,216,.85)}',
  _ui3583d('-side') + '{background:linear-gradient(170deg,#F1E7D0,#E7E0C4)!important;' +
    'border-left:2px solid rgba(201,154,60,.55)!important;color:#1E332A!important;' +
    'box-shadow:-14px 0 34px rgba(90,74,40,.22)}',
  _ui3583d('-plan') + '{background:linear-gradient(160deg,rgba(201,154,60,.30),#F3EAD8)!important;' +
    'border:1px solid rgba(201,154,60,.50)!important;color:#33503F!important}',
  _ui3583d('-card') + '{background:linear-gradient(165deg,#F9F1DE,#F0E5CC)!important;' +
    'border:1px solid rgba(138,90,16,.30)!important;color:#1E332A!important;' +
    'box-shadow:0 6px 16px rgba(90,74,40,.18)}',
  _ui3583d('-card.on') + '{background:linear-gradient(165deg,#FCF2D8,#F2DFAE)!important;' +
    'border-color:#C99A3C!important;box-shadow:0 0 0 2px rgba(201,154,60,.50),0 14px 30px rgba(201,154,60,.28)!important}',
  _ui3583d('-card .nm') + '{color:#1E332A!important}',
  _ui3583d('-card .ds') + '{color:#5C6E5E!important}',
  _ui3583d('-tplrow') + '{background:linear-gradient(160deg,#F7EEDB,#EFE6D2)!important;' +
    'border:1px solid rgba(138,90,16,.30)!important;color:#33503F!important}',
  _ui3583d('-stats') + '{color:#5C6E5E!important}',
  _ui3583d('-stats b') + '{color:#1E332A!important}',
  _ui3583d('-apply') + '{background:linear-gradient(160deg,#E3B95C,#C99A3C)!important;color:#2E2003!important;' +
    'box-shadow:0 10px 24px rgba(201,154,60,.45),inset 0 1px 0 rgba(252,242,216,.85)}',
  _ui3583d('-save') + '{background:linear-gradient(160deg,#2A5A47,#173F33)!important;color:#F3EAD8!important;' +
    'border:1px solid rgba(201,154,60,.55)!important;box-shadow:0 8px 20px rgba(18,53,43,.36)}',
  'body #decor3dRoot .d3-peakcard{background:linear-gradient(165deg,#F9F1DE,#F0E5CC)!important;' +
    'border:1px solid rgba(201,154,60,.55)!important;color:#1E332A!important;' +
    'box-shadow:0 18px 40px rgba(90,74,40,.32)}',
  'body #hqDecorRoot .hq3-floorinfo,body #hqDecorRoot .hq3-depts' +
    '{background:linear-gradient(160deg,rgba(201,154,60,.28),#F3EAD8)!important;' +
    'border:1px solid rgba(201,154,60,.50)!important;color:#33503F!important}',
  'body #hqDecorRoot .hq3-dept{background:linear-gradient(160deg,#F7EEDB,#EFE6D2)!important;' +
    'border:1px solid rgba(138,90,16,.30)!important;border-left:3px solid #C99A3C!important;color:#33503F!important}',
  'body #hqDecorRoot .hq3-ops{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(231,224,196,.93))!important;' +
    'border-top:1px solid rgba(201,154,60,.55)!important;color:#5C6E5E!important}',
  /* 启动界面：奶油墨绿金，玻璃卡收敛近白 */
  'body #twin-start-screen .ss-veil{background:radial-gradient(900px 560px at 82% 0%,rgba(233,196,106,.36),transparent 58%),' +
    'linear-gradient(90deg,rgba(18,53,43,.52) 0%,rgba(18,53,43,.26) 32%,rgba(18,53,43,0) 54%),' +
    'linear-gradient(180deg,rgba(233,196,106,.16) 0%,rgba(18,53,43,0) 26%,rgba(18,53,43,0) 68%,rgba(18,53,43,.38) 100%)}',
  'body #twin-start-screen[data-phase="day"] .ss-veil,body #twin-start-screen[data-phase="dawn"] .ss-veil{' +
    'background:radial-gradient(900px 560px at 82% 0%,rgba(233,196,106,.44),transparent 58%),' +
    'linear-gradient(90deg,rgba(243,234,216,.62) 0%,rgba(243,234,216,.28) 34%,rgba(243,234,216,0) 56%),' +
    'linear-gradient(180deg,rgba(252,242,216,.22) 0%,rgba(252,242,216,0) 26%,rgba(18,53,43,0) 70%,rgba(18,53,43,.30) 100%)}',
  'body #twin-start-screen .ss-rule{background:linear-gradient(90deg,#E3B95C,#A8BFA5 58%,transparent);' +
    'box-shadow:0 2px 12px rgba(201,154,60,.50)}',
  'body #twin-start-screen .ss-moment{background:linear-gradient(160deg,rgba(247,238,219,.94),rgba(242,223,174,.90));' +
    'border:1px solid rgba(201,154,60,.65);color:#6E4A08;box-shadow:0 8px 22px rgba(90,74,40,.30)}',
  'body #twin-start-screen .ss-ledger{background-image:repeating-linear-gradient(93deg,rgba(138,90,16,.06) 0 1px,rgba(138,90,16,0) 1px 5px),' +
    'linear-gradient(165deg,rgba(249,241,222,.97),rgba(231,224,196,.95));' +
    'border:1px solid rgba(201,154,60,.60);border-left:4px solid #1E4D3E;' +
    'box-shadow:0 20px 44px rgba(90,74,40,.34),inset 0 1px 0 rgba(252,242,216,.90)}',
  'body #twin-start-screen .ss-saveinfo{color:#1E332A}',
  'body #twin-start-screen .ss-glance{color:#33503F;border-top-color:rgba(201,154,60,.50)}',
  'body #twin-start-screen .ss-notice{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(242,223,174,.92));' +
    'border:1px dashed rgba(201,154,60,.70);color:#6E4A08;box-shadow:0 14px 32px rgba(90,74,40,.28)}',
  'body #twin-start-screen .ss-confirm{background:linear-gradient(165deg,rgba(249,241,222,.97),rgba(231,224,196,.95));' +
    'border:1px solid rgba(201,154,60,.60);box-shadow:0 24px 52px rgba(90,74,40,.36)}',
  'body #twin-start-screen .ss-confirm p{color:#1E332A}',
  'body #twin-start-screen button.ss-primary{background:linear-gradient(160deg,#E9C46A,#E3B95C 52%,#C99A3C);' +
    'border:1px solid #F2DFAE;color:#2E2003;' +
    'box-shadow:inset 4px 0 0 #8A5A10,inset 0 1px 0 rgba(252,242,216,.90),0 18px 42px rgba(201,154,60,.48)}',
  'body #twin-start-screen button.ss-ghost{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(220,229,208,.92));' +
    'border:1px solid rgba(201,154,60,.60);color:#1E332A;' +
    'box-shadow:inset 4px 0 0 rgba(30,77,62,.70),0 14px 34px rgba(90,74,40,.30)}',
  'body #twin-start-screen button.ss-ghost .ss-btn-sub{color:#5C6E5E}',
  'body #twin-start-screen button.ss-ghost:hover{background:linear-gradient(165deg,rgba(242,223,174,.97),rgba(247,238,219,.95));' +
    'box-shadow:inset 4px 0 0 #C99A3C,0 18px 40px rgba(201,154,60,.38)}',
  'body #twin-start-screen .ss-phase-dock{background:linear-gradient(165deg,rgba(247,238,219,.95),rgba(220,229,208,.92));' +
    'border:1px solid rgba(201,154,60,.60);box-shadow:0 16px 36px rgba(90,74,40,.30)}',
  'body #twin-start-screen button.ss-phase-btn{color:#33503F}',
  'body #twin-start-screen button.ss-phase-btn:hover{background:rgba(201,154,60,.30)}',
  'body #twin-start-screen button.ss-phase-btn[aria-pressed="true"]{color:#2E2003;' +
    'background:linear-gradient(160deg,#E3B95C,#C99A3C);border-color:#E9C46A;' +
    'box-shadow:inset 0 -3px 0 #8A5A10,0 8px 20px rgba(201,154,60,.42)}',
  '@media (prefers-reduced-motion: reduce){#capKlineBox327 [data-kltperiod],' +
    '#decor3dRoot .d3-btn,#hqDecorRoot .hq3-btn,#homeDecorRoot .hd3-btn,' +
    '#decor3dRoot .d3-card,#hqDecorRoot .hq3-card,#homeDecorRoot .hd3-card,' +
    '#twin-start-screen button.ss-btn,#twin-start-screen button.ss-phase-btn' +
    '{transition:none!important;transform:none!important}}',
].join('\n');
function ui358Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    if (document.getElementById && document.getElementById('ui358-style')) return true;
    var el = document.createElement('style');
    el.id = 'ui358-style';
    el.textContent = UI358_CSS;
    document.head.appendChild(el);
    return true;
  } catch (e) { return false; }
}
ui358Install();
/* ================= 界面精修结束 v3.58 ================= */
