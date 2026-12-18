#!/usr/bin/env node
/**
 * 将与 twin.html 区块边界完全一致的 sandbox/*.js 源码自动同步拼入 twin.html。
 * 用法：node scripts/build-twin.mjs [--check]
 * 标题版本：拼版时从 sandbox/save.js 的 TWIN_GAME_VERSION 自动回写
 * twin.html <title> 里的版本号（v3.96 曾滞留 v3.89 靠人工补）；
 * --check 时标题版本与常量不一致同样报 out-of-sync 并 exit 1。
 * （save-cloud.js 首尾注释与启动尾行已对齐边界、v3.77 纳入自动同步，拼版后线上含 v3.17 云存档修复；store.js / delivery.js / expand.js / map-tabs.js 已于 v2.4 纳入；
 *  twinsave.js 紧贴 save.js 之前纳入，见下方区块注释，首次拼版须先在 twin.html 插入其起始标记）
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const twinPath = path.join(root, 'twin.html');
const checkOnly = process.argv.includes('--check');

const BLOCKS = [
  { file: 'sandbox/store.js', start: '/* ================= 中央数据仓 GAME · 统一数据架构 =================', end: '/* ================= /中央数据仓 GAME ================= */' },
  { file: 'sandbox/databoard.js', start: '/* ================= 经营总览 · 数据深化（sandbox/databoard.js）v2.47 =================', end: '/* ================= 门店换新设备 · 账目汇聚 · 选址参谋（sandbox/digital.js）v2.49 =================' },
  { file: 'sandbox/digital.js', start: '/* ================= 门店换新设备 · 账目汇聚 · 选址参谋（sandbox/digital.js）v2.49 =================', end: '/* ================= 年度经营大会（sandbox/annual.js）v2.50 =================' },
  { file: 'sandbox/annual.js', start: '/* ================= 年度经营大会（sandbox/annual.js）v2.50 =================', end: '/* ================= 董事会 · 监事会（sandbox/governance.js）v2.50 =================' },
  { file: 'sandbox/governance.js', start: '/* ================= 董事会 · 监事会（sandbox/governance.js）v2.50 =================', end: '/* ================= 透明厨房 · 员工关怀基金 · 社区共建 · 绿色门店（sandbox/csr.js）v2.50 =================' },
  { file: 'sandbox/csr.js', start: '/* ================= 透明厨房 · 员工关怀基金 · 社区共建 · 绿色门店（sandbox/csr.js）v2.50 =================', end: '/* ================= 新手引导 · 阶段目标 · 成就墙（sandbox/guide.js）v2.52 =================' },
  { file: 'sandbox/guide.js', start: '/* ================= 新手引导 · 阶段目标 · 成就墙（sandbox/guide.js）v2.52 =================', end: '/* ================= 难度与节奏（sandbox/pace.js）v2.52 =================' },
  { file: 'sandbox/pace.js', start: '/* ================= 难度与节奏（sandbox/pace.js）v2.52 =================', end: '/* ================= 月度经营分析（sandbox/monthreport.js）v2.52 =================' },
  { file: 'sandbox/monthreport.js', start: '/* ================= 月度经营分析（sandbox/monthreport.js）v2.52 =================', end: '/* ================= 区域扩张（sandbox/region.js）v2.54 =================' },
  { file: 'sandbox/region.js', start: '/* ================= 区域扩张（sandbox/region.js）v2.54 =================', end: '/* ================= 供应链金融深化（sandbox/scfinance.js）v2.54 =================' },
  { file: 'sandbox/scfinance.js', start: '/* ================= 供应链金融深化（sandbox/scfinance.js）v2.54 =================', end: '/* ================= 品牌出海（sandbox/overseas.js）v2.55 =================' },
  { file: 'sandbox/overseas.js', start: '/* ================= 品牌出海（sandbox/overseas.js）v2.55 =================', end: '/* ================= 资本运作深化（sandbox/capops.js）v2.55 =================' },
  { file: 'sandbox/capops.js', start: '/* ================= 资本运作深化（sandbox/capops.js）v2.55 =================', end: '/* ================= 风险管理深化（sandbox/riskmgmt.js）v2.55 =================' },
  { file: 'sandbox/riskmgmt.js', start: '/* ================= 风险管理深化（sandbox/riskmgmt.js）v2.55 =================', end: '/* ================= 集团财务深化（sandbox/groupfin.js）v2.57 =================' },
  { file: 'sandbox/groupfin.js', start: '/* ================= 集团财务深化（sandbox/groupfin.js）v2.57 =================', end: '/* ================= 税务申报深化（sandbox/taxfile.js）v2.59 =================' },
  { file: 'sandbox/taxfile.js', start: '/* ================= 税务申报深化（sandbox/taxfile.js）v2.59 =================', end: '/* ================= 集团战略峰会（sandbox/summit.js）v2.60 =================' },
  { file: 'sandbox/summit.js', start: '/* ================= 集团战略峰会（sandbox/summit.js）v2.60 =================', end: '/* ================= twin command center shell ================= */' },
  { file: 'sandbox/life.js', start: '/* ================= 员工自主生活与企业生态 · 三层架构 =================', end: '/* ================= SIM V2 阶段 0 · 资金总账（sandbox/ledger.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/ledger.js', start: '/* ================= SIM V2 阶段 0 · 资金总账（sandbox/ledger.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 实时模拟引擎 SIM · 已并入 twin（集成见 SIM-DESIGN.md §8） ================= */' },
  { file: 'sandbox/sim.js', start: '/* ================= 实时模拟引擎 SIM · 已并入 twin（集成见 SIM-DESIGN.md §8） ================= */', end: '/* ================= 回看 · 投影层（sandbox/replay/replay.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/replay/replay.js', start: '/* ================= 回看 · 投影层（sandbox/replay/replay.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 回看 · 界面层（sandbox/replay/replay-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/replay/replay-ui.js', start: '/* ================= 回看 · 界面层（sandbox/replay/replay-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 配送核心系统 · 个体订单（sandbox/delivery.js 拼入，务必与源文件同步改） ================= */' },
  // delivery.js 的 end 是其后开市补跑行（其后的 v1.1 注释与营销活动段不在块内，须保留）
  { file: 'sandbox/delivery.js', start: '/* ================= 配送核心系统 · 个体订单（sandbox/delivery.js） =================', end: 'if (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); } /* 7:00 开市 → 当前时间，今日数字从真实客流累计起 */' },
  { file: 'sandbox/portraits.js', start: '/* ================= 人物头像 · v1.4（sandbox/portraits.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 沉浸感 15 项 · 逻辑层（sandbox/immersion.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/immersion.js', start: '/* ================= 沉浸感 15 项 · 逻辑层（sandbox/immersion.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 沉浸感 15 项 · 界面层（sandbox/immersion-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/immersion-ui.js', start: '/* ================= 沉浸感 15 项 · 界面层（sandbox/immersion-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 配送界面（sandbox/delivery-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/delivery-ui.js', start: '/* ================= 配送界面（sandbox/delivery-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 总部配送管理中心（sandbox/delivery-center.js 拼入' },
  { file: 'sandbox/delivery-center.js', start: '/* ================= 总部配送管理中心（sandbox/delivery-center.js 拼入，务必与源文件同步改） ================= */', end: '\nfunction secHR(B, tab) {' },
  { file: 'sandbox/wb.js', start: '/* ================= 部门工作台（sandbox/wb.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 财务真实化（SIM V2 阶段 4）：报表只读真实账目 =================' },
  { file: 'sandbox/map-tabs.js', start: '/* ================= 地图顶部区县 tabs · 按当前城市渲染（sandbox/map-tabs.js 拼入） =================', end: '/* ================= 地图建筑入口（sandbox/scene3d-entry-ops.js）v3.46 =================' },
  { file: 'sandbox/scene3d-entry-ops.js', start: '/* ================= 地图建筑入口（sandbox/scene3d-entry-ops.js）v3.46 =================', end: '/* ================= 走进店里看看（sandbox/dualview430.js）v4.30 =================' },
  { file: 'sandbox/dualview430.js', start: '/* ================= 走进店里看看（sandbox/dualview430.js）v4.30 =================', end: '/* ---- ranking + dynamic todos + shell quick actions ---- */' },
  { file: 'sandbox/citypanel-render.js', start: '/* ================= 城市总览 · 动态渲染（sandbox/citypanel-render.js 拼入） =================', end: '/* ---- dynamic events ---- */' },
  { file: 'sandbox/citystats.js', start: '/* ================= 城市数据 · 广州真实数据 + 游戏动态联动（sandbox/citystats.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 动态城市 · v2.35（sandbox/dyncity.js 拼入，务必与源文件同步改） =================' },
  { file: 'sandbox/dyncity.js', start: '/* ================= 动态城市 · v2.35（sandbox/dyncity.js 拼入，务必与源文件同步改） =================', end: '/* ================= PC 启动界面（sandbox/startscreen.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/startscreen.js', start: '/* ================= PC 启动界面（sandbox/startscreen.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= V24 存档接线 · G.twin（C 线） =================' },
  // twinsave.js 必须紧贴 save.js 之前：save.js 尾行启动即调 twinSaveBoot，
  // 其内 twinSaveSync/twinSaveRestore/twinSaveCompact 全在 twinsave.js 定义；
  // 此前未纳入拼版，生产靠 typeof 守卫静默跳过、payload.twin 恒 null。
  // 区块顺序（twin.html 内同序）：startscreen → twinsave → save → save-cloud。
  // 首次拼版前集成组须在 twin.html 的 save 标记前插入 twinsave 起始标记行
  // （即下方 start 原文一行），否则本脚本按缺标记拒绝拼版（fail-closed）。
  { file: 'sandbox/twinsave.js', start: '/* ================= V24 存档接线 · G.twin（C 线） =================', end: '/* ================= twin 独立存档系统 · 本地存档 v1.0 =================' },
  { file: 'sandbox/save.js', start: '/* ================= twin 独立存档系统 · 本地存档 v1.0 =================', end: '/* ================= twin 云存档 v1.0 · Supabase 同步（sandbox/save-cloud.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/save-cloud.js', start: '/* ================= twin 云存档 v1.0 · Supabase 同步（sandbox/save-cloud.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · credit/credit.js（sandbox/credit/credit.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/delivery-map.js', start: '/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · brands/brands.js（sandbox/brands/brands.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/brands/brands.js', start: '/* ================= 七系统 · brands/brands.js（sandbox/brands/brands.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · platform/platforms.js（sandbox/platform/platforms.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/platform/platforms.js', start: '/* ================= 七系统 · platform/platforms.js（sandbox/platform/platforms.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · storeops/storeops.js（sandbox/storeops/storeops.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/storeops/storeops.js', start: '/* ================= 七系统 · storeops/storeops.js（sandbox/storeops/storeops.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 3D门店装修 · 家具建模（sandbox/storeops/decor3d-models.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/storeops/decor3d-models.js', start: '/* ================= 3D门店装修 · 家具建模（sandbox/storeops/decor3d-models.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 3D门店装修与动线布局（sandbox/storeops/decor3d.js 拼入，务必与源文件同步改） =================' },
  { file: 'sandbox/storeops/decor3d.js', start: '/* ================= 3D门店装修与动线布局（sandbox/storeops/decor3d.js 拼入，务必与源文件同步改） =================', end: '/* ================= 装修图册（sandbox/assetlib348.js）v3.48 =================' },
  { file: 'sandbox/assetlib348.js', start: '/* ================= 装修图册（sandbox/assetlib348.js）v3.48 =================', end: '/* ================= 商业地产与物业（sandbox/storeops/property.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/storeops/property.js', start: '/* ================= 商业地产与物业（sandbox/storeops/property.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · marketing/abtest.js（sandbox/marketing/abtest.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/marketing/abtest.js', start: '/* ================= 七系统 · marketing/abtest.js（sandbox/marketing/abtest.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 营销活动账（sandbox/marketing-ledger-ops.js）v3.30 =================' },
  { file: 'sandbox/marketing-ledger-ops.js', start: '/* ================= 营销活动账（sandbox/marketing-ledger-ops.js）v3.30 =================', end: '/* ================= 区域与门店营销预算（sandbox/mkt-region-ops.js）v3.40 =================' },
  { file: 'sandbox/mkt-region-ops.js', start: '/* ================= 区域与门店营销预算（sandbox/mkt-region-ops.js）v3.40 =================', end: '/* ================= 市场研究与市场对增长的看法（sandbox/mkt-expect-ops.js）v3.43 =================' },
  { file: 'sandbox/mkt-expect-ops.js', start: '/* ================= 市场研究与市场对增长的看法（sandbox/mkt-expect-ops.js）v3.43 =================', end: '/* ================= 品牌声量与口碑（sandbox/brand-ops.js）v3.44 =================' },
  { file: 'sandbox/brand-ops.js', start: '/* ================= 品牌声量与口碑（sandbox/brand-ops.js）v3.44 =================', end: '/* ================= 活动招客四步与定向主攻（sandbox/mkt-funnel-ops.js）v3.32 =================' },
  { file: 'sandbox/mkt-funnel-ops.js', start: '/* ================= 活动招客四步与定向主攻（sandbox/mkt-funnel-ops.js）v3.32 =================', end: '/* ================= 优惠券中心（sandbox/coupon-ops.js）v3.34 =================' },
  { file: 'sandbox/coupon-ops.js', start: '/* ================= 优惠券中心（sandbox/coupon-ops.js）v3.34 =================', end: '/* ================= 会员经营深化（sandbox/member-deep-ops.js）v3.36 =================' },
  { file: 'sandbox/member-deep-ops.js', start: '/* ================= 会员经营深化（sandbox/member-deep-ops.js）v3.36 =================', end: '/* ---- map boot: the city IS the main interface ---- */' },
  { file: 'sandbox/credit/credit.js', start: '/* ================= 七系统 · credit/credit.js（sandbox/credit/credit.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · bank/bank.js（sandbox/bank/bank.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/bank/bank.js', start: '/* ================= 七系统 · bank/bank.js（sandbox/bank/bank.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · competition/rivals.js（sandbox/competition/rivals.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/competition/rivals.js', start: '/* ================= 七系统 · competition/rivals.js（sandbox/competition/rivals.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/customer/cust2-ui.js', start: '/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · customer/customers.js（sandbox/customer/customers.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/customer/customers.js', start: '/* ================= 七系统 · customer/customers.js（sandbox/customer/customers.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · member/member.js（sandbox/member/member.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/member/member.js', start: '/* ================= 七系统 · member/member.js（sandbox/member/member.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 客户服务中心 · 客诉与服务校准（sandbox/cs-ops.js）v3.20 =================' },
  { file: 'sandbox/cs-ops.js', start: '/* ================= 客户服务中心 · 客诉与服务校准（sandbox/cs-ops.js）v3.20 =================', end: '/* ================= 七系统 · dish/dishes.js（sandbox/dish/dishes.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/dish/dishes.js', start: '/* ================= 七系统 · dish/dishes.js（sandbox/dish/dishes.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 菜品研发 · 操作入口（sandbox/dish/dish-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/dish/dish-ui.js', start: '/* ================= 菜品研发 · 操作入口（sandbox/dish/dish-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/customer/cust2.js', start: '/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/employee/emp3.js', start: '/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 员工到店 · 界面层（sandbox/employee/emp3-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/employee/emp3-ui.js', start: '/* ================= 员工到店 · 界面层（sandbox/employee/emp3-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/acquire/acquire.js', start: '/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · franchise/franchise.js（sandbox/franchise/franchise.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/franchise/franchise.js', start: '/* ================= 七系统 · franchise/franchise.js（sandbox/franchise/franchise.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · capital/capital.js（sandbox/capital/capital.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/capital/capital.js', start: '/* ================= 七系统 · capital/capital.js（sandbox/capital/capital.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 上市后引擎（sandbox/capital/listed.js）v2.91 =================' },
  { file: 'sandbox/capital/listed.js', start: '/* ================= 上市后引擎（sandbox/capital/listed.js）v2.91 =================', end: '/* ================= 上市公司行情与创始人私人银行界面（sandbox/capital/listed-ui.js，v2.91 界面组+美术组） =================' },
  { file: 'sandbox/capital/listed-ui.js', start: '/* ================= 上市公司行情与创始人私人银行界面（sandbox/capital/listed-ui.js，v2.91 界面组+美术组） =================', end: '/* ================= 创始人一屏总览（sandbox/founder-view-ops.js）v3.39 =================' },
  { file: 'sandbox/founder-view-ops.js', start: '/* ================= 创始人一屏总览（sandbox/founder-view-ops.js）v3.39 =================', end: '/* ================= 集团钱账一屏（sandbox/fin-ledger-ops.js）v3.42 C组 =================' },
  { file: 'sandbox/fin-ledger-ops.js', start: '/* ================= 集团钱账一屏（sandbox/fin-ledger-ops.js）v3.42 C组 =================', end: '/* ================= 集团组织 · 部门协调与人才梯队（sandbox/org-people-ops.js）v3.43 =================' },
  { file: 'sandbox/org-people-ops.js', start: '/* ================= 集团组织 · 部门协调与人才梯队（sandbox/org-people-ops.js）v3.43 =================', end: '/* ================= 集团组织 · 汇报协作与跨中心晨会（sandbox/org-report-ops.js）v3.46 =================' },
  { file: 'sandbox/org-report-ops.js', start: '/* ================= 集团组织 · 汇报协作与跨中心晨会（sandbox/org-report-ops.js）v3.46 =================', end: '/* ================= 七行业指数与同业公司（sandbox/sector-index-ops.js）v3.27 B组 =================' },
  { file: 'sandbox/sector-index-ops.js', start: '/* ================= 七行业指数与同业公司（sandbox/sector-index-ops.js）v3.27 B组 =================', end: '/* ================= 上市公司行情终端（sandbox/kline-terminal-ui.js，v3.27 C组） =================' },
  { file: 'sandbox/kline-terminal-ui.js', start: '/* ================= 上市公司行情终端（sandbox/kline-terminal-ui.js，v3.27 C组） =================', end: '/* ================= 创始人财富 · 逻辑层（sandbox/founder/founder.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/founder/founder.js', start: '/* ================= 创始人财富 · 逻辑层（sandbox/founder/founder.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 创始人财富 · 生活团队传承（sandbox/founder/founder2.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/founder/founder2.js', start: '/* ================= 创始人财富 · 生活团队传承（sandbox/founder/founder2.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 企业档案 · 决策历史与历史档案（sandbox/history/history.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/history/history.js', start: '/* ================= 企业档案 · 决策历史与历史档案（sandbox/history/history.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 创始人财富 · 界面层（sandbox/founder/founder-ui.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/founder/founder-ui.js', start: '/* ================= 创始人财富 · 界面层（sandbox/founder/founder-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 创始人房产 3D 装修（sandbox/founder/home3d.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/founder/home3d.js', start: '/* ================= 创始人房产 3D 装修（sandbox/founder/home3d.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 房产外观与楼层（sandbox/property3d348.js）v3.48 B路 =================' },
  { file: 'sandbox/property3d348.js', start: '/* ================= 房产外观与楼层（sandbox/property3d348.js）v3.48 B路 =================', end: '/* ================= 名下房产 · 出租与买卖（sandbox/property-ops348.js）v3.48 =================' },
  { file: 'sandbox/property-ops348.js', start: '/* ================= 名下房产 · 出租与买卖（sandbox/property-ops348.js）v3.48 =================', end: '/* ================= 城里的动静 · 动态世界事件（sandbox/world/events.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/world/events.js', start: '/* ================= 城里的动静 · 动态世界事件（sandbox/world/events.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/accounting.js（sandbox/finance/accounting.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/accounting.js', start: '/* ================= 七系统 · finance/accounting.js（sandbox/finance/accounting.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/ledger.js（sandbox/finance/ledger.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/ledger.js', start: '/* ================= 七系统 · finance/ledger.js（sandbox/finance/ledger.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/statements.js（sandbox/finance/statements.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/statements.js', start: '/* ================= 七系统 · finance/statements.js（sandbox/finance/statements.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/adjustments.js（sandbox/finance/adjustments.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/adjustments.js', start: '/* ================= 七系统 · finance/adjustments.js（sandbox/finance/adjustments.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/forecast.js（sandbox/finance/forecast.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/forecast.js', start: '/* ================= 七系统 · finance/forecast.js（sandbox/finance/forecast.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/wacc.js（sandbox/finance/wacc.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/wacc.js', start: '/* ================= 七系统 · finance/wacc.js（sandbox/finance/wacc.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/dcf.js（sandbox/finance/dcf.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/dcf.js', start: '/* ================= 七系统 · finance/dcf.js（sandbox/finance/dcf.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/multiples.js（sandbox/finance/multiples.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/multiples.js', start: '/* ================= 七系统 · finance/multiples.js（sandbox/finance/multiples.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/valuation.js（sandbox/finance/valuation.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/valuation.js', start: '/* ================= 七系统 · finance/valuation.js（sandbox/finance/valuation.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · finance/valuation-report.js（sandbox/finance/valuation-report.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/finance/valuation-report.js', start: '/* ================= 七系统 · finance/valuation-report.js（sandbox/finance/valuation-report.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · crisis/crisis.js（sandbox/crisis/crisis.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/crisis/crisis.js', start: '/* ================= 七系统 · crisis/crisis.js（sandbox/crisis/crisis.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · kitchen/kitchen.js（sandbox/kitchen/kitchen.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/kitchen/kitchen.js', start: '/* ================= 七系统 · kitchen/kitchen.js（sandbox/kitchen/kitchen.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */' },
  { file: 'sandbox/geobase.js', start: '/* ================= 地理校准表（sandbox/geobase.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 扩张计划 · 跨部门协作流程（与经营系统真实联动） ================= */' },
  { file: 'sandbox/expand.js', start: '/* ================= 扩张计划 · 跨部门协作流程（与经营系统真实联动） ================= */', end: '/* ================= 总部 · 8 大跨部门管理系统 ================= */' },
  { file: 'sandbox/cross.js', start: '/* ================= 总部 · 8 大跨部门管理系统 ================= */', end: '/* ================= 信息技术中心 · 门店系统运维校准（sandbox/it-ops.js）v3.16 =================' },
  { file: 'sandbox/it-ops.js', start: '/* ================= 信息技术中心 · 门店系统运维校准（sandbox/it-ops.js）v3.16 =================', end: '/* ================= 审计风控中心 · 专项审计校准（sandbox/audit-ops.js）v3.20 =================' },
  { file: 'sandbox/audit-ops.js', start: '/* ================= 审计风控中心 · 专项审计校准（sandbox/audit-ops.js）v3.20 =================', end: '/* ================= 商业地产阶梯租金与销售额提成谈判 · v3.22（sandbox/rent-ops.js） =================' },
  { file: 'sandbox/rent-ops.js', start: '/* ================= 商业地产阶梯租金与销售额提成谈判 · v3.22（sandbox/rent-ops.js） =================', end: '/* ================= 人力资源中心 · 雇主责任险与工伤理赔（sandbox/insure-ops.js）v3.22 =================' },
  { file: 'sandbox/insure-ops.js', start: '/* ================= 人力资源中心 · 雇主责任险与工伤理赔（sandbox/insure-ops.js）v3.22 =================', end: '/* ================= 私域团长与社群团购（sandbox/groupbuy-ops.js）v3.22 =================' },
  { file: 'sandbox/groupbuy-ops.js', start: '/* ================= 私域团长与社群团购（sandbox/groupbuy-ops.js）v3.22 =================', end: '/* ================= 临期食材合规去化与报损 · v3.23（sandbox/expiry-ops.js） =================' },
  { file: 'sandbox/expiry-ops.js', start: '/* ================= 临期食材合规去化与报损 · v3.23（sandbox/expiry-ops.js） =================', end: '/* ================= 运营管理中心 · 高峰跨店支援队（sandbox/peak-ops.js）v3.23 =================' },
  { file: 'sandbox/peak-ops.js', start: '/* ================= 运营管理中心 · 高峰跨店支援队（sandbox/peak-ops.js）v3.23 =================', end: '/* ================= 老板今日三件事 · 晨间简报卡 v3.23（sandbox/morning-brief.js） =================' },
  { file: 'sandbox/morning-brief.js', start: '/* ================= 老板今日三件事 · 晨间简报卡 v3.23（sandbox/morning-brief.js） =================', end: '/* ================= 门店设备维保与能耗账 · v3.24（sandbox/equip-ops.js） =================' },
  { file: 'sandbox/equip-ops.js', start: '/* ================= 门店设备维保与能耗账 · v3.24（sandbox/equip-ops.js） =================', end: '/* ================= 运营管理中心 · 宴会团餐预订（sandbox/banquet-ops.js）v3.24 =================' },
  { file: 'sandbox/banquet-ops.js', start: '/* ================= 运营管理中心 · 宴会团餐预订（sandbox/banquet-ops.js）v3.24 =================', end: '/* ================= 未来30天现金日历 · v3.24（sandbox/cashcal-ui.js） =================' },
  { file: 'sandbox/cashcal-ui.js', start: '/* ================= 未来30天现金日历 · v3.24（sandbox/cashcal-ui.js） =================', end: '/* ================= 等位安抚（sandbox/queue-care-ops.js）v3.25 =================' },
  { file: 'sandbox/queue-care-ops.js', start: '/* ================= 等位安抚（sandbox/queue-care-ops.js）v3.25 =================', end: '/* ================= 周边居民（sandbox/pop-ops.js）v3.26 =================' },
  { file: 'sandbox/pop-ops.js', start: '/* ================= 周边居民（sandbox/pop-ops.js）v3.26 =================', end: '/* ================= 街坊环境反应深化（sandbox/pop-env-ops.js）v3.27 B组 =================' },
  { file: 'sandbox/pop-env-ops.js', start: '/* ================= 街坊环境反应深化（sandbox/pop-env-ops.js）v3.27 B组 =================', end: '/* ================= 结伴下馆子（sandbox/pop-social-ops.js）v3.30 =================' },
  { file: 'sandbox/pop-social-ops.js', start: '/* ================= 结伴下馆子（sandbox/pop-social-ops.js）v3.30 =================', end: '/* ================= 周边人流（sandbox/pop-flow-ops.js）v3.32 A组 =================' },
  { file: 'sandbox/pop-flow-ops.js', start: '/* ================= 周边人流（sandbox/pop-flow-ops.js）v3.32 A组 =================', end: '/* ================= 店门口的街坊（sandbox/pop-near-ops.js）v3.35 B组 =================' },
  { file: 'sandbox/pop-near-ops.js', start: '/* ================= 店门口的街坊（sandbox/pop-near-ops.js）v3.35 B组 =================', end: '/* ================= 街坊出行路线（sandbox/pop-route-ops.js）v3.42 B组 =================' },
  { file: 'sandbox/pop-route-ops.js', start: '/* ================= 街坊出行路线（sandbox/pop-route-ops.js）v3.42 B组 =================', end: '/* ================= 街坊生活圈（sandbox/pop-life-ops.js）v3.44 A组 =================' },
  { file: 'sandbox/pop-life-ops.js', start: '/* ================= 街坊生活圈（sandbox/pop-life-ops.js）v3.44 A组 =================', end: '/* ================= 认识身边的人（sandbox/social350.js）v3.50 =================' },
  { file: 'sandbox/social350.js', start: '/* ================= 认识身边的人（sandbox/social350.js）v3.50 =================', end: '/* ================= 去城里走走（sandbox/social351.js）v3.51 =================' },
  { file: 'sandbox/social351.js', start: '/* ================= 去城里走走（sandbox/social351.js）v3.51 =================', end: '/* ================= 政府监管（sandbox/gov352.js）v3.52 =================' },
  { file: 'sandbox/gov352.js', start: '/* ================= 政府监管（sandbox/gov352.js）v3.52 =================', end: '/* ================= 机构摆上地图（sandbox/govmap352.js）v3.52 =================' },
  { file: 'sandbox/govmap352.js', start: '/* ================= 机构摆上地图（sandbox/govmap352.js）v3.52 =================', end: '/* ================= 门店公共事业账单（sandbox/utility354.js）v3.54 =================' },
  { file: 'sandbox/utility354.js', start: '/* ================= 门店公共事业账单（sandbox/utility354.js）v3.54 =================', end: '/* ================= 门店公共事业账单卡 · v3.54 B组（sandbox/utility-ui354.js） =================' },
  { file: 'sandbox/utility-ui354.js', start: '/* ================= 门店公共事业账单卡 · v3.54 B组（sandbox/utility-ui354.js） =================', end: '/* ================= 门店成本结构卡 · v3.54 C组（sandbox/cost354.js） =================' },
  { file: 'sandbox/cost354.js', start: '/* ================= 门店成本结构卡 · v3.54 C组（sandbox/cost354.js） =================', end: '/* ================= 单位经济八指标（sandbox/unitecon355.js）v3.55 =================' },
  { file: 'sandbox/unitecon355.js', start: '/* ================= 单位经济八指标（sandbox/unitecon355.js）v3.55 =================', end: '/* ================= 个人月度账单（sandbox/personal355.js）v3.55 =================' },
  { file: 'sandbox/personal355.js', start: '/* ================= 个人月度账单（sandbox/personal355.js）v3.55 =================', end: '/* ================= 门店采购单（sandbox/supply356.js）v3.56 =================' },
  { file: 'sandbox/supply356.js', start: '/* ================= 门店采购单（sandbox/supply356.js）v3.56 =================', end: '/* ================= 心里有个人（sandbox/romance356.js）v3.56 =================' },
  { file: 'sandbox/romance356.js', start: '/* ================= 心里有个人（sandbox/romance356.js）v3.56 =================', end: '/* ================= 门店库存与损耗（sandbox/inv358.js）v3.58 =================' },
  { file: 'sandbox/inv358.js', start: '/* ================= 门店库存与损耗（sandbox/inv358.js）v3.58 =================', end: '/* ================= 门店设备资产（sandbox/equip359.js）v3.59 =================' },
  { file: 'sandbox/equip359.js', start: '/* ================= 门店设备资产（sandbox/equip359.js）v3.59 =================', end: '/* ================= 我的房子和车（sandbox/personal359.js）v3.59 =================' },
  { file: 'sandbox/personal359.js', start: '/* ================= 我的房子和车（sandbox/personal359.js）v3.59 =================', end: '/* ================= 门店合规与风险（sandbox/compliance360.js）v3.60 =================' },
  { file: 'sandbox/compliance360.js', start: '/* ================= 门店合规与风险（sandbox/compliance360.js）v3.60 =================', end: '/* ================= 这件事怎么传到店里（sandbox/causal360.js）v3.60 =================' },
  { file: 'sandbox/causal360.js', start: '/* ================= 这件事怎么传到店里（sandbox/causal360.js）v3.60 =================', end: '/* ================= 门店员工运营（sandbox/employee362.js）v3.62 =================' },
  { file: 'sandbox/employee362.js', start: '/* ================= 门店员工运营（sandbox/employee362.js）v3.62 =================', end: '/* ================= 这场天气怎么传到店里（sandbox/causal362.js）v3.62 =================' },
  { file: 'sandbox/causal362.js', start: '/* ================= 这场天气怎么传到店里（sandbox/causal362.js）v3.62 =================', end: '/* ================= 门店资金结算（sandbox/funds363.js）v3.63 =================' },
  { file: 'sandbox/funds363.js', start: '/* ================= 门店资金结算（sandbox/funds363.js）v3.63 =================', end: '/* ================= 集团税务台账（sandbox/tax363.js）v3.63 =================' },
  { file: 'sandbox/tax363.js', start: '/* ================= 集团税务台账（sandbox/tax363.js）v3.63 =================', end: '/* ================= 申报对账台账（sandbox/tax367.js）v3.67 =================' },
  { file: 'sandbox/tax367.js', start: '/* ================= 申报对账台账（sandbox/tax367.js）v3.67 =================', end: '/* ================= 街坊的钱怎么传到店里（sandbox/causal363.js）v3.63 =================' },
  { file: 'sandbox/causal363.js', start: '/* ================= 街坊的钱怎么传到店里（sandbox/causal363.js）v3.63 =================', end: '/* ================= 合规与食品安全中心（sandbox/reg364.js）v3.64 =================' },
  { file: 'sandbox/reg364.js', start: '/* ================= 合规与食品安全中心（sandbox/reg364.js）v3.64 =================', end: '/* ================= 市场监管自主巡查（sandbox/reg366.js）v3.66 =================' },
  { file: 'sandbox/reg366.js', start: '/* ================= 市场监管自主巡查（sandbox/reg366.js）v3.66 =================', end: '/* ================= 扩张怎么传回店里（sandbox/causal364.js）v3.64 =================' },
  { file: 'sandbox/causal364.js', start: '/* ================= 扩张怎么传回店里（sandbox/causal364.js）v3.64 =================', end: '/* ================= 建设怎么传到店里（sandbox/causal366.js）v3.66 =================' },
  { file: 'sandbox/causal366.js', start: '/* ================= 建设怎么传到店里（sandbox/causal366.js）v3.66 =================', end: '/* ================= 食安这件事怎么传到账上（sandbox/causal367.js）v3.67 =================' },
  { file: 'sandbox/causal367.js', start: '/* ================= 食安这件事怎么传到账上（sandbox/causal367.js）v3.67 =================', end: '/* ================= 成家这一步（sandbox/marry364.js）v3.64 =================' },
  { file: 'sandbox/marry364.js', start: '/* ================= 成家这一步（sandbox/marry364.js）v3.64 =================', end: '/* ================= 一起过日子（sandbox/family367.js）v3.67 =================' },
  { file: 'sandbox/family367.js', start: '/* ================= 一起过日子（sandbox/family367.js）v3.67 =================', end: '/* ================= 街坊一周的日子（sandbox/residents368.js）v3.68 =================' },
  { file: 'sandbox/residents368.js', start: '/* ================= 街坊一周的日子（sandbox/residents368.js）v3.68 =================', end: '/* ================= 这回活动值不值（sandbox/marketing368.js）v3.68 =================' },
  { file: 'sandbox/marketing368.js', start: '/* ================= 这回活动值不值（sandbox/marketing368.js）v3.68 =================', end: '/* ================= 个人与财富中心（sandbox/wealth368.js）v3.68 =================' },
  { file: 'sandbox/wealth368.js', start: '/* ================= 个人与财富中心（sandbox/wealth368.js）v3.68 =================', end: '/* ================= 部门办事进度（sandbox/org370.js）v3.70 =================' },
  { file: 'sandbox/org370.js', start: '/* ================= 部门办事进度（sandbox/org370.js）v3.70 =================', end: '/* ================= 总部分组查看（sandbox/hqsplit370.js）v3.70 =================' },
  { file: 'sandbox/hqsplit370.js', start: '/* ================= 总部分组查看（sandbox/hqsplit370.js）v3.70 =================', end: '/* ================= 钱够不够周转（sandbox/fin371.js）v3.71 =================' },
  { file: 'sandbox/fin371.js', start: '/* ================= 钱够不够周转（sandbox/fin371.js）v3.71 =================', end: '/* ================= 哪家店最忙不过来（sandbox/store371.js）v3.71 =================' },
  { file: 'sandbox/store371.js', start: '/* ================= 哪家店最忙不过来（sandbox/store371.js）v3.71 =================', end: '/* ================= 街坊的口味变没变（sandbox/res372.js）v3.72 =================' },
  { file: 'sandbox/res372.js', start: '/* ================= 街坊的口味变没变（sandbox/res372.js）v3.72 =================', end: '/* ================= 个人钱往哪放（sandbox/wealth372.js）v3.72 =================' },
  { file: 'sandbox/wealth372.js', start: '/* ================= 个人钱往哪放（sandbox/wealth372.js）v3.72 =================', end: '/* ================= 哪样食材最容易断供（sandbox/supply374.js）v3.74 =================' },
  { file: 'sandbox/supply374.js', start: '/* ================= 哪样食材最容易断供（sandbox/supply374.js）v3.74 =================', end: '/* ================= 场景清单导出（sandbox/render-seam375.js）v3.75 =================' },
  { file: 'sandbox/render-seam375.js', start: '/* ================= 场景清单导出（sandbox/render-seam375.js）v3.75 =================', end: '/* ================= 老客回没回来（sandbox/member375.js）v3.75 =================' },
  { file: 'sandbox/member375.js', start: '/* ================= 老客回没回来（sandbox/member375.js）v3.75 =================', end: '/* ================= 接班人够不够（sandbox/org375.js）v3.75 =================' },
  { file: 'sandbox/org375.js', start: '/* ================= 接班人够不够（sandbox/org375.js）v3.75 =================', end: '/* ================= 哪单最容易迟到（sandbox/delivery376.js）v3.76 =================' },
  { file: 'sandbox/delivery376.js', start: '/* ================= 哪单最容易迟到（sandbox/delivery376.js）v3.76 =================', end: '/* ================= 哪道菜最不挣钱（sandbox/dish376.js）v3.76 =================' },
  { file: 'sandbox/dish376.js', start: '/* ================= 哪道菜最不挣钱（sandbox/dish376.js）v3.76 =================', end: '/* ================= 人手不够怎么传到账上（sandbox/people378.js）v3.78 =================' },
  { file: 'sandbox/people378.js', start: '/* ================= 人手不够怎么传到账上（sandbox/people378.js）v3.78 =================', end: '/* ================= 信用怎么传到钱袋子（sandbox/credit378.js）v3.78 =================' },
  { file: 'sandbox/credit378.js', start: '/* ================= 信用怎么传到钱袋子（sandbox/credit378.js）v3.78 =================', end: '/* ================= 房租到期怎么传到账上（sandbox/rent379.js）v3.79 =================' },
  { file: 'sandbox/rent379.js', start: '/* ================= 房租到期怎么传到账上（sandbox/rent379.js）v3.79 =================', end: '/* ================= 新店开业怎么分走老店的客（sandbox/cannibal379.js）v3.79 =================' },
  { file: 'sandbox/cannibal379.js', start: '/* ================= 新店开业怎么分走老店的客（sandbox/cannibal379.js）v3.79 =================', end: '/* ================= 菜品涨价怎么传到账上（sandbox/price380.js）v3.80 =================' },
  { file: 'sandbox/price380.js', start: '/* ================= 菜品涨价怎么传到账上（sandbox/price380.js）v3.80 =================', end: '/* ================= 外卖抽佣怎么传到账上（sandbox/delivery380.js）v3.80 =================' },
  { file: 'sandbox/delivery380.js', start: '/* ================= 外卖抽佣怎么传到账上（sandbox/delivery380.js）v3.80 =================', end: '/* ================= 门店食材档案（sandbox/ingredient380.js）v3.80 =================' },
  { file: 'sandbox/ingredient380.js', start: '/* ================= 门店食材档案（sandbox/ingredient380.js）v3.80 =================', end: '/* ================= 供应商账期怎么传到账上（sandbox/supplier382.js）v3.82 =================' },
  { file: 'sandbox/supplier382.js', start: '/* ================= 供应商账期怎么传到账上（sandbox/supplier382.js）v3.82 =================', end: '/* ================= 老客回来怎么传到账上（sandbox/member382.js）v3.82 =================' },
  { file: 'sandbox/member382.js', start: '/* ================= 老客回来怎么传到账上（sandbox/member382.js）v3.82 =================', end: '/* ================= 集团食材主库（sandbox/ingredient382.js）v3.82 =================' },
  { file: 'sandbox/ingredient382.js', start: '/* ================= 集团食材主库（sandbox/ingredient382.js）v3.82 =================', end: '/* ================= 设备坏了怎么传到账上（sandbox/chain383a.js）v3.83 =================' },
  { file: 'sandbox/chain383a.js', start: '/* ================= 设备坏了怎么传到账上（sandbox/chain383a.js）v3.83 =================', end: '/* ================= 商圈热闹怎么传到账上（sandbox/chain383b.js）v3.83 =================' },
  { file: 'sandbox/chain383b.js', start: '/* ================= 商圈热闹怎么传到账上（sandbox/chain383b.js）v3.83 =================', end: '/* ================= 物件总册（sandbox/asset383.js）v3.83 =================' },
  { file: 'sandbox/asset383.js', start: '/* ================= 物件总册（sandbox/asset383.js）v3.83 =================', end: '/* ================= 人走了怎么传到账上（sandbox/chain384a.js）v3.84 =================' },
  { file: 'sandbox/chain384a.js', start: '/* ================= 人走了怎么传到账上（sandbox/chain384a.js）v3.84 =================', end: '/* ================= 抽检怎么传到账上（sandbox/chain384b.js）v3.84 =================' },
  { file: 'sandbox/chain384b.js', start: '/* ================= 抽检怎么传到账上（sandbox/chain384b.js）v3.84 =================', end: '/* ================= 物件总册第二步（sandbox/asset384.js）v3.84 =================' },
  { file: 'sandbox/asset384.js', start: '/* ================= 物件总册第二步（sandbox/asset384.js）v3.84 =================', end: '/* ================= 新菜上架怎么传到账上（sandbox/chain386a.js）v3.86 =================' },
  { file: 'sandbox/chain386a.js', start: '/* ================= 新菜上架怎么传到账上（sandbox/chain386a.js）v3.86 =================', end: '/* ================= 加盟店口碑怎么传到账上（sandbox/chain386b.js）v3.86 =================' },
  { file: 'sandbox/chain386b.js', start: '/* ================= 加盟店口碑怎么传到账上（sandbox/chain386b.js）v3.86 =================', end: '/* ================= 物件总册第三步（sandbox/asset386.js）v3.86 =================' },
  { file: 'sandbox/asset386.js', start: '/* ================= 物件总册第三步（sandbox/asset386.js）v3.86 =================', end: '/* ================= 装修停业怎么传到账上（sandbox/chain387a.js）v3.87 =================' },
  { file: 'sandbox/chain387a.js', start: '/* ================= 装修停业怎么传到账上（sandbox/chain387a.js）v3.87 =================', end: '/* ================= 团餐大单怎么传到账上（sandbox/chain387b.js）v3.87 =================' },
  { file: 'sandbox/chain387b.js', start: '/* ================= 团餐大单怎么传到账上（sandbox/chain387b.js）v3.87 =================', end: '/* ================= 物件总册第四步（sandbox/asset387.js）v3.87 =================' },
  { file: 'sandbox/asset387.js', start: '/* ================= 物件总册第四步（sandbox/asset387.js）v3.87 =================', end: '/* ================= 夜市人流怎么传到账上（sandbox/chain388a.js）v3.88 =================' },
  { file: 'sandbox/chain388a.js', start: '/* ================= 夜市人流怎么传到账上（sandbox/chain388a.js）v3.88 =================', end: '/* ================= 水电账单怎么传到账上（sandbox/chain388b.js）v3.88 =================' },
  { file: 'sandbox/chain388b.js', start: '/* ================= 水电账单怎么传到账上（sandbox/chain388b.js）v3.88 =================', end: '/* ================= 物件总册第五步（sandbox/asset388.js）v3.88 =================' },
  { file: 'sandbox/asset388.js', start: '/* ================= 物件总册第五步（sandbox/asset388.js）v3.88 =================', end: '/* ================= 外卖差评怎么传到账上（sandbox/chain390a.js）v3.90 =================' },
  { file: 'sandbox/chain390a.js', start: '/* ================= 外卖差评怎么传到账上（sandbox/chain390a.js）v3.90 =================', end: '/* ================= 中央厨房送货延误怎么传到账上（sandbox/chain390b.js）v3.90 =================' },
  { file: 'sandbox/chain390b.js', start: '/* ================= 中央厨房送货延误怎么传到账上（sandbox/chain390b.js）v3.90 =================', end: '/* ================= 物件总册第六步（sandbox/asset390.js）v3.90 =================' },
  { file: 'sandbox/asset390.js', start: '/* ================= 物件总册第六步（sandbox/asset390.js）v3.90 =================', end: '/* ================= 道路施工封路怎么传到账上（sandbox/chain391a.js）v3.91 =================' },
  { file: 'sandbox/chain391a.js', start: '/* ================= 道路施工封路怎么传到账上（sandbox/chain391a.js）v3.91 =================', end: '/* ================= 品牌联名活动怎么传到账上（sandbox/chain391b.js）v3.91 =================' },
  { file: 'sandbox/chain391b.js', start: '/* ================= 品牌联名活动怎么传到账上（sandbox/chain391b.js）v3.91 =================', end: '/* ================= 物件总册第七步（sandbox/asset391.js）v3.91 =================' },
  { file: 'sandbox/asset391.js', start: '/* ================= 物件总册第七步（sandbox/asset391.js）v3.91 =================', end: '/* ================= 停水停电怎么传到账上（sandbox/chain392a.js）v3.92 =================' },
  { file: 'sandbox/chain392a.js', start: '/* ================= 停水停电怎么传到账上（sandbox/chain392a.js）v3.92 =================', end: '/* ================= 员工宿舍怎么传到账上（sandbox/chain392b.js）v3.92 =================' },
  { file: 'sandbox/chain392b.js', start: '/* ================= 员工宿舍怎么传到账上（sandbox/chain392b.js）v3.92 =================', end: '/* ================= 物件总册第八步（sandbox/asset392.js）v3.92 =================' },
  { file: 'sandbox/asset392.js', start: '/* ================= 物件总册第八步（sandbox/asset392.js）v3.92 =================', end: '/* ================= 节假日用工怎么传到账上（sandbox/chain394a.js）v3.94 =================' },
  { file: 'sandbox/chain394a.js', start: '/* ================= 节假日用工怎么传到账上（sandbox/chain394a.js）v3.94 =================', end: '/* ================= 商场扣点怎么传到账上（sandbox/chain394b.js）v3.94 =================' },
  { file: 'sandbox/chain394b.js', start: '/* ================= 商场扣点怎么传到账上（sandbox/chain394b.js）v3.94 =================', end: '/* ================= 物件总册第九步（sandbox/asset394.js）v3.94 =================' },
  { file: 'sandbox/asset394.js', start: '/* ================= 物件总册第九步（sandbox/asset394.js）v3.94 =================', end: '/* ================= 团购核销怎么传到账上（sandbox/chain395a.js）v3.95 =================' },
  { file: 'sandbox/chain395a.js', start: '/* ================= 团购核销怎么传到账上（sandbox/chain395a.js）v3.95 =================', end: '/* ================= 预制菜半成品怎么传到账上（sandbox/chain395b.js）v3.95 =================' },
  { file: 'sandbox/chain395b.js', start: '/* ================= 预制菜半成品怎么传到账上（sandbox/chain395b.js）v3.95 =================', end: '/* ================= 物件总册第十步（sandbox/asset395.js）v3.95 =================' },
  { file: 'sandbox/asset395.js', start: '/* ================= 物件总册第十步（sandbox/asset395.js）v3.95 =================', end: '/* ================= 物件总册第十一步（sandbox/asset396.js）v3.96 =================' },
  { file: 'sandbox/asset396.js', start: '/* ================= 物件总册第十一步（sandbox/asset396.js）v3.96 =================', end: '/* ================= 夜宵时段怎么传到账上（sandbox/chain396a.js）v3.96 =================' },
  { file: 'sandbox/chain396a.js', start: '/* ================= 夜宵时段怎么传到账上（sandbox/chain396a.js）v3.96 =================', end: '/* ================= 写字楼午市怎么传到账上（sandbox/chain396b.js）v3.96 =================' },
  { file: 'sandbox/chain396b.js', start: '/* ================= 写字楼午市怎么传到账上（sandbox/chain396b.js）v3.96 =================', end: '/* ================= 储值卡怎么传到账上（sandbox/chain398a.js）v3.98 =================' },
  { file: 'sandbox/chain398a.js', start: '/* ================= 储值卡怎么传到账上（sandbox/chain398a.js）v3.98 =================', end: '/* ================= 员工餐怎么传到账上（sandbox/chain398b.js）v3.98 =================' },
  { file: 'sandbox/chain398b.js', start: '/* ================= 员工餐怎么传到账上（sandbox/chain398b.js）v3.98 =================', end: '/* ================= 物件总册第十二步（sandbox/asset398.js）v3.98 =================' },
  { file: 'sandbox/asset398.js', start: '/* ================= 物件总册第十二步（sandbox/asset398.js）v3.98 =================', end: '/* ================= 退菜重做怎么传到账上（sandbox/chain399a.js）v3.99 =================' },
  { file: 'sandbox/chain399a.js', start: '/* ================= 退菜重做怎么传到账上（sandbox/chain399a.js）v3.99 =================', end: '/* ================= 餐具洗消怎么传到账上（sandbox/chain399b.js）v3.99 =================' },
  { file: 'sandbox/chain399b.js', start: '/* ================= 餐具洗消怎么传到账上（sandbox/chain399b.js）v3.99 =================', end: '/* ================= 物件总册第十三步（sandbox/asset399.js）v3.99 =================' },
  { file: 'sandbox/asset399.js', start: '/* ================= 物件总册第十三步（sandbox/asset399.js）v3.99 =================', end: '/* ================= 客人排队等位怎么传到账上（sandbox/chain400a.js）v4.00 =================' },
  { file: 'sandbox/chain400a.js', start: '/* ================= 客人排队等位怎么传到账上（sandbox/chain400a.js）v4.00 =================', end: '/* ================= 骑手等餐怎么传到账上（sandbox/chain400b.js）v4.00 =================' },
  { file: 'sandbox/chain400b.js', start: '/* ================= 骑手等餐怎么传到账上（sandbox/chain400b.js）v4.00 =================', end: '/* ================= 物件总册第十四步（sandbox/asset400.js）v4.00 =================' },
  { file: 'sandbox/asset400.js', start: '/* ================= 物件总册第十四步（sandbox/asset400.js）v4.00 =================', end: '/* ================= 打包耗材怎么传到账上（sandbox/chain402a.js）v4.02 =================' },
  { file: 'sandbox/chain402a.js', start: '/* ================= 打包耗材怎么传到账上（sandbox/chain402a.js）v4.02 =================', end: '/* ================= 团餐预订怎么传到账上（sandbox/chain402b.js）v4.02 =================' },
  { file: 'sandbox/chain402b.js', start: '/* ================= 团餐预订怎么传到账上（sandbox/chain402b.js）v4.02 =================', end: '/* ================= 物件总册第十五步（sandbox/asset402.js）v4.02 =================' },
  { file: 'sandbox/asset402.js', start: '/* ================= 物件总册第十五步（sandbox/asset402.js）v4.02 =================', end: '/* ================= 停车券补贴怎么传到账上（sandbox/chain403a.js）v4.03 =================' },
  { file: 'sandbox/chain403a.js', start: '/* ================= 停车券补贴怎么传到账上（sandbox/chain403a.js）v4.03 =================', end: '/* ================= 招牌灯箱维护怎么传到账上（sandbox/chain403b.js）v4.03 =================' },
  { file: 'sandbox/chain403b.js', start: '/* ================= 招牌灯箱维护怎么传到账上（sandbox/chain403b.js）v4.03 =================', end: '/* ================= 物件总册第十六步（sandbox/asset403.js）v4.03 =================' },
  { file: 'sandbox/asset403.js', start: '/* ================= 物件总册第十六步（sandbox/asset403.js）v4.03 =================', end: '/* ================= 儿童餐赠品怎么传到账上（sandbox/chain404a.js）v4.04 =================' },
  { file: 'sandbox/chain404a.js', start: '/* ================= 儿童餐赠品怎么传到账上（sandbox/chain404a.js）v4.04 =================', end: '/* ================= 门店保洁外包怎么传到账上（sandbox/chain404b.js）v4.04 =================' },
  { file: 'sandbox/chain404b.js', start: '/* ================= 门店保洁外包怎么传到账上（sandbox/chain404b.js）v4.04 =================', end: '/* ================= 物件总册第十七步（sandbox/asset404.js）v4.04 =================' },
  { file: 'sandbox/asset404.js', start: '/* ================= 物件总册第十七步（sandbox/asset404.js）v4.04 =================', end: '/* ================= 外卖保温箱损耗怎么传到账上（sandbox/chain406a.js）v4.06 =================' },
  { file: 'sandbox/chain406a.js', start: '/* ================= 外卖保温箱损耗怎么传到账上（sandbox/chain406a.js）v4.06 =================', end: '/* ================= 门店绿植养护怎么传到账上（sandbox/chain406b.js）v4.06 =================' },
  { file: 'sandbox/chain406b.js', start: '/* ================= 门店绿植养护怎么传到账上（sandbox/chain406b.js）v4.06 =================', end: '/* ================= 物件总册第十八步（sandbox/asset406.js）v4.06 =================' },
  { file: 'sandbox/asset406.js', start: '/* ================= 物件总册第十八步（sandbox/asset406.js）v4.06 =================', end: '/* ================= 消防器材维保怎么传到账上（sandbox/chain407a.js）v4.07 =================' },
  { file: 'sandbox/chain407a.js', start: '/* ================= 消防器材维保怎么传到账上（sandbox/chain407a.js）v4.07 =================', end: '/* ================= 员工工服洗涤怎么传到账上（sandbox/chain407b.js）v4.07 =================' },
  { file: 'sandbox/chain407b.js', start: '/* ================= 员工工服洗涤怎么传到账上（sandbox/chain407b.js）v4.07 =================', end: '/* ================= 物件总册第十九步（sandbox/asset407.js）v4.07 =================' },
  { file: 'sandbox/asset407.js', start: '/* ================= 物件总册第十九步（sandbox/asset407.js）v4.07 =================', end: '/* ================= 油烟净化维保怎么传到账上（sandbox/chain408a.js）v4.08 =================' },
  { file: 'sandbox/chain408a.js', start: '/* ================= 油烟净化维保怎么传到账上（sandbox/chain408a.js）v4.08 =================', end: '/* ================= 餐具破损更换怎么传到账上（sandbox/chain408b.js）v4.08 =================' },
  { file: 'sandbox/chain408b.js', start: '/* ================= 餐具破损更换怎么传到账上（sandbox/chain408b.js）v4.08 =================', end: '/* ================= 物件总册第二十步（sandbox/asset408.js）v4.08 =================' },
  { file: 'sandbox/asset408.js', start: '/* ================= 物件总册第二十步（sandbox/asset408.js）v4.08 =================', end: '/* ================= 门店空调维保怎么传到账上（sandbox/chain410a.js）v4.10 =================' },
  { file: 'sandbox/chain410a.js', start: '/* ================= 门店空调维保怎么传到账上（sandbox/chain410a.js）v4.10 =================', end: '/* ================= 后厨刀具磨刀更换怎么传到账上（sandbox/chain410b.js）v4.10 =================' },
  { file: 'sandbox/chain410b.js', start: '/* ================= 后厨刀具磨刀更换怎么传到账上（sandbox/chain410b.js）v4.10 =================', end: '/* ================= 门店净水滤芯更换怎么传到账上（sandbox/chain411a.js）v4.11 =================' },
  { file: 'sandbox/chain411a.js', start: '/* ================= 门店净水滤芯更换怎么传到账上（sandbox/chain411a.js）v4.11 =================', end: '/* ================= 后厨灭蝇灯维保怎么传到账上（sandbox/chain411b.js）v4.11 =================' },
  { file: 'sandbox/chain411b.js', start: '/* ================= 后厨灭蝇灯维保怎么传到账上（sandbox/chain411b.js）v4.11 =================', end: '/* ================= 门店制冰机维保怎么传到账上（sandbox/chain412a.js）v4.12 =================' },
  { file: 'sandbox/chain412a.js', start: '/* ================= 门店制冰机维保怎么传到账上（sandbox/chain412a.js）v4.12 =================', end: '/* ================= 后厨热水器维保怎么传到账上（sandbox/chain412b.js）v4.12 =================' },
  { file: 'sandbox/chain412b.js', start: '/* ================= 后厨热水器维保怎么传到账上（sandbox/chain412b.js）v4.12 =================', end: '/* ================= 门店收银机维保怎么传到账上（sandbox/chain414a.js）v4.14 =================' },
  { file: 'sandbox/chain414a.js', start: '/* ================= 门店收银机维保怎么传到账上（sandbox/chain414a.js）v4.14 =================', end: '/* ================= 后厨蒸箱维保怎么传到账上（sandbox/chain414b.js）v4.14 =================' },
  { file: 'sandbox/chain414b.js', start: '/* ================= 后厨蒸箱维保怎么传到账上（sandbox/chain414b.js）v4.14 =================', end: '/* ================= 门店点餐屏维保怎么传到账上（sandbox/chain415a.js）v4.15 =================' },
  { file: 'sandbox/chain415a.js', start: '/* ================= 门店点餐屏维保怎么传到账上（sandbox/chain415a.js）v4.15 =================', end: '/* ================= 后厨烤箱维保怎么传到账上（sandbox/chain415b.js）v4.15 =================' },
  { file: 'sandbox/chain415b.js', start: '/* ================= 后厨烤箱维保怎么传到账上（sandbox/chain415b.js）v4.15 =================', end: '/* ================= 门店叫号屏维保怎么传到账上（sandbox/chain416a.js）v4.16 =================' },
  { file: 'sandbox/chain416a.js', start: '/* ================= 门店叫号屏维保怎么传到账上（sandbox/chain416a.js）v4.16 =================', end: '/* ================= 后厨洗碗机维保怎么传到账上（sandbox/chain416b.js）v4.16 =================' },
  { file: 'sandbox/chain416b.js', start: '/* ================= 后厨洗碗机维保怎么传到账上（sandbox/chain416b.js）v4.16 =================', end: '/* ================= 门店音响维保怎么传到账上（sandbox/chain418a.js）v4.18 =================' },
  { file: 'sandbox/chain418a.js', start: '/* ================= 门店音响维保怎么传到账上（sandbox/chain418a.js）v4.18 =================', end: '/* ================= 后厨排烟风机维保怎么传到账上（sandbox/chain418b.js）v4.18 =================' },
  { file: 'sandbox/chain418b.js', start: '/* ================= 后厨排烟风机维保怎么传到账上（sandbox/chain418b.js）v4.18 =================', end: '/* ================= 门店监控摄像头维保怎么传到账上（sandbox/chain419a.js）v4.19 =================' },
  { file: 'sandbox/chain419a.js', start: '/* ================= 门店监控摄像头维保怎么传到账上（sandbox/chain419a.js）v4.19 =================', end: '/* ================= 后厨冰柜维保怎么传到账上（sandbox/chain419b.js）v4.19 =================' },
  { file: 'sandbox/chain419b.js', start: '/* ================= 后厨冰柜维保怎么传到账上（sandbox/chain419b.js）v4.19 =================', end: '/* ================= 门店门禁系统维保怎么传到账上（sandbox/chain420a.js）v4.20 =================' },
  { file: 'sandbox/chain420a.js', start: '/* ================= 门店门禁系统维保怎么传到账上（sandbox/chain420a.js）v4.20 =================', end: '/* ================= 后厨切片机维保怎么传到账上（sandbox/chain420b.js）v4.20 =================' },
  { file: 'sandbox/chain420b.js', start: '/* ================= 后厨切片机维保怎么传到账上（sandbox/chain420b.js）v4.20 =================', end: '/* ================= 门店小票打印机维保怎么传到账上（sandbox/chain422a.js）v4.22 =================' },
  { file: 'sandbox/chain422a.js', start: '/* ================= 门店小票打印机维保怎么传到账上（sandbox/chain422a.js）v4.22 =================', end: '/* ================= 后厨燃气灶维保怎么传到账上（sandbox/chain422b.js）v4.22 =================' },
  { file: 'sandbox/chain422b.js', start: '/* ================= 后厨燃气灶维保怎么传到账上（sandbox/chain422b.js）v4.22 =================', end: '/* ================= 门店取餐柜维保怎么传到账上（sandbox/chain423a.js）v4.23 =================' },
  { file: 'sandbox/chain423a.js', start: '/* ================= 门店取餐柜维保怎么传到账上（sandbox/chain423a.js）v4.23 =================', end: '/* ================= 后厨蒸饭柜维保怎么传到账上（sandbox/chain423b.js）v4.23 =================' },
  { file: 'sandbox/chain423b.js', start: '/* ================= 后厨蒸饭柜维保怎么传到账上（sandbox/chain423b.js）v4.23 =================', end: '/* ================= 门店自助结账机维保怎么传到账上（sandbox/chain424a.js）v4.24 =================' },
  { file: 'sandbox/chain424a.js', start: '/* ================= 门店自助结账机维保怎么传到账上（sandbox/chain424a.js）v4.24 =================', end: '/* ================= 后厨电炸炉维保怎么传到账上（sandbox/chain424b.js）v4.24 =================' },
  { file: 'sandbox/chain424b.js', start: '/* ================= 后厨电炸炉维保怎么传到账上（sandbox/chain424b.js）v4.24 =================', end: '/* ================= 产业链怎么传到门店账上（sandbox/supply426.js）v4.26 =================' },
  { file: 'sandbox/supply426.js', start: '/* ================= 产业链怎么传到门店账上（sandbox/supply426.js）v4.26 =================', end: '/* ================= 门店咖啡机维保怎么传到账上（sandbox/chain426.js）v4.26 =================' },
  { file: 'sandbox/chain426.js', start: '/* ================= 门店咖啡机维保怎么传到账上（sandbox/chain426.js）v4.26 =================', end: '/* ================= 物件总册第三十三步（sandbox/asset426.js）v4.26 =================' },
  { file: 'sandbox/asset426.js', start: '/* ================= 物件总册第三十三步（sandbox/asset426.js）v4.26 =================', end: '/* ================= 对手自己怎么做生意（sandbox/rival427.js）v4.27 =================' },
  { file: 'sandbox/rival427.js', start: '/* ================= 对手自己怎么做生意（sandbox/rival427.js）v4.27 =================', end: '/* ================= 门店和面机维保怎么传到账上（sandbox/chain427.js）v4.27 =================' },
  { file: 'sandbox/chain427.js', start: '/* ================= 门店和面机维保怎么传到账上（sandbox/chain427.js）v4.27 =================', end: '/* ================= 物件总册第三十四步（sandbox/asset427.js）v4.27 =================' },
  { file: 'sandbox/asset427.js', start: '/* ================= 物件总册第三十四步（sandbox/asset427.js）v4.27 =================', end: '/* ================= 境外上市先看清三条路（sandbox/offshore428.js）v4.28 =================' },
  { file: 'sandbox/offshore428.js', start: '/* ================= 境外上市先看清三条路（sandbox/offshore428.js）v4.28 =================', end: '/* ================= 门店压面机维保怎么传到账上（sandbox/chain428.js）v4.28 =================' },
  { file: 'sandbox/chain428.js', start: '/* ================= 门店压面机维保怎么传到账上（sandbox/chain428.js）v4.28 =================', end: '/* ================= 门店冷藏展示柜维保怎么传到账上（sandbox/chain430.js）v4.30 =================' },
  { file: 'sandbox/chain430.js', start: '/* ================= 门店冷藏展示柜维保怎么传到账上（sandbox/chain430.js）v4.30 =================', end: '/* ================= 后厨工位哪一环最吃紧（sandbox/kitchen431.js）v4.31 =================' },
  { file: 'sandbox/kitchen431.js', start: '/* ================= 后厨工位哪一环最吃紧（sandbox/kitchen431.js）v4.31 =================', end: '/* ================= 后厨绞肉机维保怎么传到账上（sandbox/chain431.js）v4.31 =================' },
  { file: 'sandbox/chain431.js', start: '/* ================= 后厨绞肉机维保怎么传到账上（sandbox/chain431.js）v4.31 =================', end: '/* ================= 物件总册第三十五步（sandbox/asset428.js）v4.28 =================' },
  { file: 'sandbox/asset428.js', start: '/* ================= 物件总册第三十五步（sandbox/asset428.js）v4.28 =================', end: '/* ================= 物件总册第三十六步（sandbox/asset430.js）v4.30 =================' },
  { file: 'sandbox/asset430.js', start: '/* ================= 物件总册第三十六步（sandbox/asset430.js）v4.30 =================', end: '/* ================= 物件总册第三十七步（sandbox/asset431.js）v4.31 =================' },
  { file: 'sandbox/asset431.js', start: '/* ================= 物件总册第三十七步（sandbox/asset431.js）v4.31 =================', end: '/* ================= 合理性清假数（sandbox/fix430.js）v4.30 =================' },
  { file: 'sandbox/fix430.js', start: '/* ================= 合理性清假数（sandbox/fix430.js）v4.30 =================', end: '/* ================= 合理性清假数（sandbox/fix431.js）v4.31 =================' },
  { file: 'sandbox/fix431.js', start: '/* ================= 合理性清假数（sandbox/fix431.js）v4.31 =================', end: '/* ================= 物件总册第三十二步（sandbox/asset424.js）v4.24 =================' },
  { file: 'sandbox/asset424.js', start: '/* ================= 物件总册第三十二步（sandbox/asset424.js）v4.24 =================', end: '/* ================= 物件总册第三十一步（sandbox/asset423.js）v4.23 =================' },
  { file: 'sandbox/asset423.js', start: '/* ================= 物件总册第三十一步（sandbox/asset423.js）v4.23 =================', end: '/* ================= 物件总册第三十步（sandbox/asset422.js）v4.22 =================' },
  { file: 'sandbox/asset422.js', start: '/* ================= 物件总册第三十步（sandbox/asset422.js）v4.22 =================', end: '/* ================= 物件总册第二十九步（sandbox/asset420.js）v4.20 =================' },
  { file: 'sandbox/asset420.js', start: '/* ================= 物件总册第二十九步（sandbox/asset420.js）v4.20 =================', end: '/* ================= 物件总册第二十八步（sandbox/asset419.js）v4.19 =================' },
  { file: 'sandbox/asset419.js', start: '/* ================= 物件总册第二十八步（sandbox/asset419.js）v4.19 =================', end: '/* ================= 物件总册第二十一步（sandbox/asset410.js）v4.10 =================' },
  { file: 'sandbox/asset410.js', start: '/* ================= 物件总册第二十一步（sandbox/asset410.js）v4.10 =================', end: '/* ================= 物件总册第二十二步（sandbox/asset411.js）v4.11 =================' },
  { file: 'sandbox/asset411.js', start: '/* ================= 物件总册第二十二步（sandbox/asset411.js）v4.11 =================', end: '/* ================= 物件总册第二十三步（sandbox/asset412.js）v4.12 =================' },
  { file: 'sandbox/asset412.js', start: '/* ================= 物件总册第二十三步（sandbox/asset412.js）v4.12 =================', end: '/* ================= 物件总册第二十四步（sandbox/asset414.js）v4.14 =================' },
  { file: 'sandbox/asset414.js', start: '/* ================= 物件总册第二十四步（sandbox/asset414.js）v4.14 =================', end: '/* ================= 物件总册第二十五步（sandbox/asset415.js）v4.15 =================' },
  { file: 'sandbox/asset415.js', start: '/* ================= 物件总册第二十五步（sandbox/asset415.js）v4.15 =================', end: '/* ================= 物件总册第二十六步（sandbox/asset416.js）v4.16 =================' },
  { file: 'sandbox/asset416.js', start: '/* ================= 物件总册第二十六步（sandbox/asset416.js）v4.16 =================', end: '/* ================= 物件总册第二十七步（sandbox/asset418.js）v4.18 =================' },
  { file: 'sandbox/asset418.js', start: '/* ================= 物件总册第二十七步（sandbox/asset418.js）v4.18 =================', end: '/* ================= 创始人巡店（sandbox/patrol-ops.js）v3.26 =================' },
  { file: 'sandbox/patrol-ops.js', start: '/* ================= 创始人巡店（sandbox/patrol-ops.js）v3.26 =================', end: '/* ================= 街坊灯火（sandbox/pop-ui.js）v3.26 ================= */' },
  { file: 'sandbox/pop-ui.js', start: '/* ================= 街坊灯火（sandbox/pop-ui.js）v3.26 ================= */', end: '/* ================= 宏观形势（sandbox/macro-ops.js）v3.27 =================' },
  { file: 'sandbox/macro-ops.js', start: '/* ================= 宏观形势（sandbox/macro-ops.js）v3.27 =================', end: '/* ================= 银行家底与放款松紧（sandbox/bank-bs-ops.js）v3.28 =================' },
  { file: 'sandbox/bank-bs-ops.js', start: '/* ================= 银行家底与放款松紧（sandbox/bank-bs-ops.js）v3.28 =================', end: '/* ================= 集团组织 · 中心归位（sandbox/org-align-ops.js）v3.28 =================' },
  { file: 'sandbox/org-align-ops.js', start: '/* ================= 集团组织 · 中心归位（sandbox/org-align-ops.js）v3.28 =================', end: '/* ================= 集团组织 · 高管团队（sandbox/org-exec-ops.js）v3.30 =================' },
  { file: 'sandbox/org-exec-ops.js', start: '/* ================= 集团组织 · 高管团队（sandbox/org-exec-ops.js）v3.30 =================', end: '/* ================= 集团组织 · 区域事业部三级（sandbox/org-region-ops.js）v3.32 =================' },
  { file: 'sandbox/org-region-ops.js', start: '/* ================= 集团组织 · 区域事业部三级（sandbox/org-region-ops.js）v3.32 =================', end: '/* ================= 集团组织 · 总部编制与组织成本（sandbox/org-staff-ops.js）v3.35 =================' },
  { file: 'sandbox/org-staff-ops.js', start: '/* ================= 集团组织 · 总部编制与组织成本（sandbox/org-staff-ops.js）v3.35 =================', end: '/* ================= 门店订单流（sandbox/store-order-ops.js）v3.28 =================' },
  { file: 'sandbox/store-order-ops.js', start: '/* ================= 门店订单流（sandbox/store-order-ops.js）v3.28 =================', end: '/* ================= 企业三表与融资菜单（sandbox/fin3-ops.js）v3.31 =================' },
  { file: 'sandbox/fin3-ops.js', start: '/* ================= 企业三表与融资菜单（sandbox/fin3-ops.js）v3.31 =================', end: '/* ================= 门店厨房队列（sandbox/kitchen-queue-ops.js）v3.31 =================' },
  { file: 'sandbox/kitchen-queue-ops.js', start: '/* ================= 门店厨房队列（sandbox/kitchen-queue-ops.js）v3.31 =================', end: '/* ================= 门店逐单备料账（sandbox/order-inv-ops.js）v3.34 =================' },
  { file: 'sandbox/order-inv-ops.js', start: '/* ================= 门店逐单备料账（sandbox/order-inv-ops.js）v3.34 =================', end: '/* ================= 门店逐单评价（sandbox/order-review-ops.js）v3.36 =================' },
  { file: 'sandbox/order-review-ops.js', start: '/* ================= 门店逐单评价（sandbox/order-review-ops.js）v3.36 =================', end: '/* ================= 门店设备与食安（sandbox/store-equipsafe-ops.js）v3.39 =================' },
  { file: 'sandbox/store-equipsafe-ops.js', start: '/* ================= 门店设备与食安（sandbox/store-equipsafe-ops.js）v3.39 =================', end: '/* ================= 门店配送时效（sandbox/store-delivery-ops.js）v3.42 =================' },
  { file: 'sandbox/store-delivery-ops.js', start: '/* ================= 门店配送时效（sandbox/store-delivery-ops.js）v3.42 =================', end: '/* ================= 门店收银结算（sandbox/store-checkout-ops.js）v3.43 =================' },
  { file: 'sandbox/store-checkout-ops.js', start: '/* ================= 门店收银结算（sandbox/store-checkout-ops.js）v3.43 =================', end: '/* ================= 门店班组岗位（sandbox/store-crew-ops.js）v3.44 =================' },
  { file: 'sandbox/store-crew-ops.js', start: '/* ================= 门店班组岗位（sandbox/store-crew-ops.js）v3.44 =================', end: '/* ================= 委托经营 · 分工管店（sandbox/delegate-ops.js）v3.47 =================' },
  { file: 'sandbox/delegate-ops.js', start: '/* ================= 委托经营 · 分工管店（sandbox/delegate-ops.js）v3.47 =================', end: '/* ================= 同业公司可投资（sandbox/sector-invest-ops.js）v3.31 C组 =================' },
  { file: 'sandbox/sector-invest-ops.js', start: '/* ================= 同业公司可投资（sandbox/sector-invest-ops.js）v3.31 C组 =================', end: '/* ================= 同业股盘口挂单（sandbox/orderbook-ops.js）v3.34 A组 =================' },
  { file: 'sandbox/orderbook-ops.js', start: '/* ================= 同业股盘口挂单（sandbox/orderbook-ops.js）v3.34 A组 =================', end: '/* ================= 基金机构（sandbox/fund-ops.js）v3.35 A组 =================' },
  { file: 'sandbox/fund-ops.js', start: '/* ================= 基金机构（sandbox/fund-ops.js）v3.35 A组 =================', end: '/* ================= 证券举牌收购（sandbox/takeover-ops.js）v3.36 A组 =================' },
  { file: 'sandbox/takeover-ops.js', start: '/* ================= 证券举牌收购（sandbox/takeover-ops.js）v3.36 A组 =================', end: '/* ================= 并购整合与商誉（sandbox/ma-integrate-ops.js）v3.40 B组 =================' },
  { file: 'sandbox/ma-integrate-ops.js', start: '/* ================= 并购整合与商誉（sandbox/ma-integrate-ops.js）v3.40 B组 =================', end: '/* ================= 集团组织 · 集团组织管理页（sandbox/org-page-ops.js）v3.38 =================' },
  { file: 'sandbox/org-page-ops.js', start: '/* ================= 集团组织 · 集团组织管理页（sandbox/org-page-ops.js）v3.38 =================', end: '/* ================= 集团组织 · 组织动态调整（sandbox/org-dynamic-ops.js）v3.39 =================' },
  { file: 'sandbox/org-dynamic-ops.js', start: '/* ================= 集团组织 · 组织动态调整（sandbox/org-dynamic-ops.js）v3.39 =================', end: '/* ================= 集团组织 · 组织玩法闭环（sandbox/org-loop-ops.js）v3.40 =================' },
  { file: 'sandbox/org-loop-ops.js', start: '/* ================= 集团组织 · 组织玩法闭环（sandbox/org-loop-ops.js）v3.40 =================', end: '/* ================= 融资融券与监管（sandbox/margin-ops.js）v3.38 B组 =================' },
  { file: 'sandbox/margin-ops.js', start: '/* ================= 融资融券与监管（sandbox/margin-ops.js）v3.38 B组 =================', end: '/* ================= 竞品动向与舆情（sandbox/rival-sentiment-ops.js）v3.38 =================' },
  { file: 'sandbox/rival-sentiment-ops.js', start: '/* ================= 竞品动向与舆情（sandbox/rival-sentiment-ops.js）v3.38 =================', end: '/* ================= 界面深优 v3.29（sandbox/ui-deep-v329.js） =================' },
  { file: 'sandbox/ui-deep-v329.js', start: '/* ================= 界面深优 v3.29（sandbox/ui-deep-v329.js） =================', end: '/* ================= 界面深优 v3.33（sandbox/ui-deep-v333.js） =================' },
  { file: 'sandbox/ui-deep-v333.js', start: '/* ================= 界面深优 v3.33（sandbox/ui-deep-v333.js） =================', end: '/* ================= 界面深优 v3.37（sandbox/ui-deep-v337.js） ================= */' },
  { file: 'sandbox/ui-deep-v337.js', start: '/* ================= 界面深优 v3.37（sandbox/ui-deep-v337.js） ================= */', end: '/* ================= 界面深优 v3.41（sandbox/ui-deep-v341.js） ================= */' },
  { file: 'sandbox/ui-deep-v341.js', start: '/* ================= 界面深优 v3.41（sandbox/ui-deep-v341.js） ================= */', end: '/* ================= 界面深优 v3.45（sandbox/ui-deep-v345.js） ================= */' },
  { file: 'sandbox/ui-deep-v345.js', start: '/* ================= 界面深优 v3.45（sandbox/ui-deep-v345.js） ================= */', end: '/* ================= 界面深优 v3.49（sandbox/ui-deep-v349.js） ================= */' },
  { file: 'sandbox/ui-deep-v349.js', start: '/* ================= 界面深优 v3.49（sandbox/ui-deep-v349.js） ================= */', end: '/* ================= 界面深优 v3.53（sandbox/ui-deep-v353.js） ================= */' },
  { file: 'sandbox/ui-deep-v353.js', start: '/* ================= 界面深优 v3.53（sandbox/ui-deep-v353.js） ================= */', end: '/* ================= 界面深优 v3.57（sandbox/ui-deep-v357.js） ================= */' },
  { file: 'sandbox/ui-deep-v357.js', start: '/* ================= 界面深优 v3.57（sandbox/ui-deep-v357.js） ================= */', end: '/* ================= 界面精修 v3.58（sandbox/ui-deep-v358.js） ================= */' },
  { file: 'sandbox/ui-deep-v358.js', start: '/* ================= 界面精修 v3.58（sandbox/ui-deep-v358.js） ================= */', end: '/* ================= 界面精修 v3.59（sandbox/ui-deep-v359.js） ================= */' },
  { file: 'sandbox/ui-deep-v359.js', start: '/* ================= 界面精修 v3.59（sandbox/ui-deep-v359.js） ================= */', end: '/* ================= 地图纵深第二步 v3.60（sandbox/ui-deep-v360.js） =================' },
  { file: 'sandbox/ui-deep-v360.js', start: '/* ================= 地图纵深第二步 v3.60（sandbox/ui-deep-v360.js） =================', end: '/* ================= 界面逐页深优与地图材质 v3.61（sandbox/ui-deep-v361.js） =================' },
  { file: 'sandbox/ui-deep-v361.js', start: '/* ================= 界面逐页深优与地图材质 v3.61（sandbox/ui-deep-v361.js） =================', end: '/* ================= 地图纵深与顶栏防重叠 v3.62（sandbox/ui-deep-v362.js） =================' },
  { file: 'sandbox/ui-deep-v362.js', start: '/* ================= 地图纵深与顶栏防重叠 v3.62（sandbox/ui-deep-v362.js） =================', end: '/* ================= 地图光影纵深与零重叠加固 v3.63（sandbox/ui-deep-v363.js） =================' },
  { file: 'sandbox/ui-deep-v363.js', start: '/* ================= 地图光影纵深与零重叠加固 v3.63（sandbox/ui-deep-v363.js） =================', end: '/* ================= 地图纵深与零重叠加固 v3.64（sandbox/ui-deep-v364.js） =================' },
  { file: 'sandbox/ui-deep-v364.js', start: '/* ================= 地图纵深与零重叠加固 v3.64（sandbox/ui-deep-v364.js） =================', end: '/* ================= 界面深查修复与零重叠 v3.65（sandbox/ui-deep-v365.js） =================' },
  { file: 'sandbox/ui-deep-v365.js', start: '/* ================= 界面深查修复与零重叠 v3.65（sandbox/ui-deep-v365.js） =================', end: '/* ================= 地图纵深与内部层零重叠 v3.66（sandbox/ui-deep-v366.js） =================' },
  { file: 'sandbox/ui-deep-v366.js', start: '/* ================= 地图纵深与内部层零重叠 v3.66（sandbox/ui-deep-v366.js） =================', end: '/* ================= 地图纵深与弹层零重叠 v3.67（sandbox/ui-deep-v367.js） =================' },
  { file: 'sandbox/ui-deep-v367.js', start: '/* ================= 地图纵深与弹层零重叠 v3.67（sandbox/ui-deep-v367.js） =================', end: '/* ================= 地图纵深与表格表单零重叠 v3.68（sandbox/ui-deep-v368.js） =================' },
  { file: 'sandbox/ui-deep-v368.js', start: '/* ================= 地图纵深与表格表单零重叠 v3.68（sandbox/ui-deep-v368.js） =================', end: '/* ================= 界面深查修复与零重叠 v3.69（sandbox/ui-deep-v369.js） =================' },
  { file: 'sandbox/ui-deep-v369.js', start: '/* ================= 界面深查修复与零重叠 v3.69（sandbox/ui-deep-v369.js） =================', end: '/* ================= 地图纵深与总部分组零重叠 v3.70（sandbox/ui-deep-v370.js） =================' },
  { file: 'sandbox/ui-deep-v370.js', start: '/* ================= 地图纵深与总部分组零重叠 v3.70（sandbox/ui-deep-v370.js） =================', end: '/* ================= 地图纵深与总部拆分零重叠 v3.71（sandbox/ui-deep-v371.js） =================' },
  { file: 'sandbox/ui-deep-v371.js', start: '/* ================= 地图纵深与总部拆分零重叠 v3.71（sandbox/ui-deep-v371.js） =================', end: '/* ================= 地图纵深与总部分组第三步零重叠 v3.72（sandbox/ui-deep-v372.js） =================' },
  { file: 'sandbox/ui-deep-v372.js', start: '/* ================= 地图纵深与总部分组第三步零重叠 v3.72（sandbox/ui-deep-v372.js） =================', end: '/* ================= 全面深查UI深优零重叠 v3.73（sandbox/ui-deep-v373.js） =================' },
  { file: 'sandbox/ui-deep-v373.js', start: '/* ================= 全面深查UI深优零重叠 v3.73（sandbox/ui-deep-v373.js） =================', end: '/* ================= 总部分组查看第四步（sandbox/hqsplit375.js）v3.75 =================' },
  { file: 'sandbox/hqsplit375.js', start: '/* ================= 总部分组查看第四步（sandbox/hqsplit375.js）v3.75 =================', end: '/* ================= 总部分组查看第五步（sandbox/hqsplit376.js）v3.76 =================' },
  { file: 'sandbox/hqsplit376.js', start: '/* ================= 总部分组查看第五步（sandbox/hqsplit376.js）v3.76 =================', end: '/* ================= 总部分组查看第六步（sandbox/hqsplit378.js）v3.78 =================' },
  { file: 'sandbox/hqsplit378.js', start: '/* ================= 总部分组查看第六步（sandbox/hqsplit378.js）v3.78 =================', end: '/* ================= 总部分组查看第七步（sandbox/hqsplit379.js）v3.79 =================' },
  { file: 'sandbox/hqsplit379.js', start: '/* ================= 总部分组查看第七步（sandbox/hqsplit379.js）v3.79 =================', end: '/* ================= 总部分组查看第八步（sandbox/hqsplit380.js）v3.80 =================' },
  { file: 'sandbox/hqsplit380.js', start: '/* ================= 总部分组查看第八步（sandbox/hqsplit380.js）v3.80 =================', end: '/* ================= 横向溢出与拉伸防护加固 v3.75（sandbox/ui-deep-v375.js） =================' },
  { file: 'sandbox/ui-deep-v375.js', start: '/* ================= 横向溢出与拉伸防护加固 v3.75（sandbox/ui-deep-v375.js） =================', end: '/* ================= 零重叠旧残留横向溢出加固 v3.76（sandbox/ui-deep-v376.js） =================' },
  { file: 'sandbox/ui-deep-v376.js', start: '/* ================= 零重叠旧残留横向溢出加固 v3.76（sandbox/ui-deep-v376.js） =================', end: '/* ================= 深查修复与零重叠 v3.77（sandbox/ui-deep-v377.js） =================' },
  { file: 'sandbox/ui-deep-v377.js', start: '/* ================= 深查修复与零重叠 v3.77（sandbox/ui-deep-v377.js） =================', end: '/* ================= 零重叠加固 v3.78（sandbox/ui-deep-v378.js） =================' },
  { file: 'sandbox/ui-deep-v378.js', start: '/* ================= 零重叠加固 v3.78（sandbox/ui-deep-v378.js） =================', end: '/* ================= 零重叠加固 v3.79（sandbox/ui-deep-v379.js） =================' },
  { file: 'sandbox/ui-deep-v379.js', start: '/* ================= 零重叠加固 v3.79（sandbox/ui-deep-v379.js） =================', end: '/* ================= 零重叠加固 v3.80（sandbox/ui-deep-v380.js） =================' },
  { file: 'sandbox/ui-deep-v380.js', start: '/* ================= 零重叠加固 v3.80（sandbox/ui-deep-v380.js） =================', end: '/* ================= 深查修复与零重叠 v3.81（sandbox/ui-deep-v381.js） =================' },
  { file: 'sandbox/ui-deep-v381.js', start: '/* ================= 深查修复与零重叠 v3.81（sandbox/ui-deep-v381.js） =================', end: '/* ================= 总部粘性条瘦身与零重叠 v3.82（sandbox/ui382.js） =================' },
  { file: 'sandbox/ui382.js', start: '/* ================= 总部粘性条瘦身与零重叠 v3.82（sandbox/ui382.js） =================', end: '/* ================= 全站半切行清零 v3.83（sandbox/ui383.js） =================' },
  { file: 'sandbox/ui383.js', start: '/* ================= 全站半切行清零 v3.83（sandbox/ui383.js） =================', end: '/* ================= 回到顶部与摊位定位浮钮 v3.84（sandbox/ui384.js） =================' },
  { file: 'sandbox/ui384.js', start: '/* ================= 回到顶部与摊位定位浮钮 v3.84（sandbox/ui384.js） =================', end: '/* ================= 深查遮挡清零 v3.85（sandbox/ui385.js） =================' },
  { file: 'sandbox/ui385.js', start: '/* ================= 深查遮挡清零 v3.85（sandbox/ui385.js） =================', end: '/* ================= 长卡收起与遮挡加固 v3.86（sandbox/ui386.js） =================' },
  { file: 'sandbox/ui386.js', start: '/* ================= 长卡收起与遮挡加固 v3.86（sandbox/ui386.js） =================', end: '/* ================= 总部界面改进（sandbox/ui387.js）v3.87 =================' },
  { file: 'sandbox/ui387.js', start: '/* ================= 总部界面改进（sandbox/ui387.js）v3.87 =================', end: '/* ================= 总部界面改进（sandbox/ui388.js）v3.88 =================' },
  { file: 'sandbox/ui388.js', start: '/* ================= 总部界面改进（sandbox/ui388.js）v3.88 =================', end: '/* ================= 深查遮挡清零 v3.89（sandbox/ui389.js） =================' },
  { file: 'sandbox/ui389.js', start: '/* ================= 深查遮挡清零 v3.89（sandbox/ui389.js） =================', end: '/* ================= 总部界面改进（sandbox/ui390.js）v3.90 ================= */' },
  { file: 'sandbox/ui390.js', start: '/* ================= 总部界面改进（sandbox/ui390.js）v3.90 ================= */', end: '/* ================= 总部界面改进（sandbox/ui391.js）v3.91 =================' },
  { file: 'sandbox/ui391.js', start: '/* ================= 总部界面改进（sandbox/ui391.js）v3.91 =================', end: '/* ================= 总部界面改进（sandbox/ui392.js）v3.92 =================' },
  { file: 'sandbox/ui392.js', start: '/* ================= 总部界面改进（sandbox/ui392.js）v3.92 =================', end: '/* ================= 总部界面深优（sandbox/ui393.js）v3.93 =================' },
  { file: 'sandbox/ui393.js', start: '/* ================= 总部界面深优（sandbox/ui393.js）v3.93 =================', end: '/* ================= 总部界面改进（sandbox/ui394.js）v3.94 =================' },
  { file: 'sandbox/ui394.js', start: '/* ================= 总部界面改进（sandbox/ui394.js）v3.94 =================', end: '/* ================= 总部界面改进（sandbox/ui395.js）v3.95 =================' },
  { file: 'sandbox/ui395.js', start: '/* ================= 总部界面改进（sandbox/ui395.js）v3.95 =================', end: '/* ================= 总部界面改进（sandbox/ui396.js）v3.96 =================' },
  { file: 'sandbox/ui396.js', start: '/* ================= 总部界面改进（sandbox/ui396.js）v3.96 =================', end: '/* ================= 总部界面改进（sandbox/ui398.js）v3.98 =================' },
  { file: 'sandbox/ui398.js', start: '/* ================= 总部界面改进（sandbox/ui398.js）v3.98 =================', end: '/* ================= 总部界面改进（sandbox/ui399.js）v3.99 =================' },
  { file: 'sandbox/ui399.js', start: '/* ================= 总部界面改进（sandbox/ui399.js）v3.99 =================', end: '/* ================= 总部界面改进（sandbox/ui400.js）v4.00 =================' },
  { file: 'sandbox/ui400.js', start: '/* ================= 总部界面改进（sandbox/ui400.js）v4.00 =================', end: '/* ================= 总部界面改进（sandbox/ui401.js）v4.01 =================' },
  { file: 'sandbox/ui401.js', start: '/* ================= 总部界面改进（sandbox/ui401.js）v4.01 =================', end: '/* ================= 总部界面改进（sandbox/ui402.js）v4.02 =================' },
  { file: 'sandbox/ui402.js', start: '/* ================= 总部界面改进（sandbox/ui402.js）v4.02 =================', end: '/* ================= 总部界面改进（sandbox/ui403.js）v4.03 =================' },
  { file: 'sandbox/ui403.js', start: '/* ================= 总部界面改进（sandbox/ui403.js）v4.03 =================', end: '/* ================= 总部界面改进（sandbox/ui404.js）v4.04 =================' },
  { file: 'sandbox/ui404.js', start: '/* ================= 总部界面改进（sandbox/ui404.js）v4.04 =================', end: '/* ================= 总部界面改进（sandbox/ui406.js）v4.06 =================' },
  { file: 'sandbox/ui406.js', start: '/* ================= 总部界面改进（sandbox/ui406.js）v4.06 =================', end: '/* ================= 总部界面改进（sandbox/ui407.js）v4.07 =================' },
  { file: 'sandbox/ui407.js', start: '/* ================= 总部界面改进（sandbox/ui407.js）v4.07 =================', end: '/* ================= 总部界面改进（sandbox/ui408.js）v4.08 =================' },
  { file: 'sandbox/ui408.js', start: '/* ================= 总部界面改进（sandbox/ui408.js）v4.08 =================', end: '/* ================= 总部界面改进（sandbox/ui410.js）v4.10 =================' },
  { file: 'sandbox/ui410.js', start: '/* ================= 总部界面改进（sandbox/ui410.js）v4.10 =================', end: '/* ================= 总部界面改进（sandbox/ui411.js）v4.11 =================' },
  { file: 'sandbox/ui411.js', start: '/* ================= 总部界面改进（sandbox/ui411.js）v4.11 =================', end: '/* ================= 总部界面改进（sandbox/ui412.js）v4.12 =================' },
  { file: 'sandbox/ui412.js', start: '/* ================= 总部界面改进（sandbox/ui412.js）v4.12 =================', end: '/* ================= 总部界面改进（sandbox/ui414.js）v4.14 =================' },
  { file: 'sandbox/ui414.js', start: '/* ================= 总部界面改进（sandbox/ui414.js）v4.14 =================', end: '/* ================= 总部界面改进（sandbox/ui415.js）v4.15 =================' },
  { file: 'sandbox/ui415.js', start: '/* ================= 总部界面改进（sandbox/ui415.js）v4.15 =================', end: '/* ================= 总部界面改进（sandbox/ui416.js）v4.16 =================' },
  { file: 'sandbox/ui416.js', start: '/* ================= 总部界面改进（sandbox/ui416.js）v4.16 =================', end: '/* ================= 总部界面改进（sandbox/ui418.js）v4.18 =================' },
  { file: 'sandbox/ui418.js', start: '/* ================= 总部界面改进（sandbox/ui418.js）v4.18 =================', end: '/* ================= 总部界面改进（sandbox/ui419.js）v4.19 =================' },
  { file: 'sandbox/ui419.js', start: '/* ================= 总部界面改进（sandbox/ui419.js）v4.19 =================', end: '/* ================= 总部界面改进（sandbox/ui420.js）v4.20 =================' },
  { file: 'sandbox/ui420.js', start: '/* ================= 总部界面改进（sandbox/ui420.js）v4.20 =================', end: '/* ================= 总部界面改进（sandbox/ui422.js）v4.22 =================' },
  { file: 'sandbox/ui422.js', start: '/* ================= 总部界面改进（sandbox/ui422.js）v4.22 =================', end: '/* ================= 总部界面改进（sandbox/ui423.js）v4.23 =================' },
  { file: 'sandbox/ui423.js', start: '/* ================= 总部界面改进（sandbox/ui423.js）v4.23 =================', end: '/* ================= 总部界面改进（sandbox/ui424.js）v4.24 =================' },
  { file: 'sandbox/ui424.js', start: '/* ================= 总部界面改进（sandbox/ui424.js）v4.24 =================', end: '/* ================= 总部界面改进（sandbox/ui425.js）v4.25 =================' },
  { file: 'sandbox/ui425.js', start: '/* ================= 总部界面改进（sandbox/ui425.js）v4.25 =================', end: '/* ================= 总部界面改进（sandbox/ui426.js）v4.26 =================' },
  { file: 'sandbox/ui426.js', start: '/* ================= 总部界面改进（sandbox/ui426.js）v4.26 =================', end: '/* ================= 总部界面改进（sandbox/ui427.js）v4.27 =================' },
  { file: 'sandbox/ui427.js', start: '/* ================= 总部界面改进（sandbox/ui427.js）v4.27 =================', end: '/* ================= 总部界面改进（sandbox/ui428.js）v4.28 =================' },
  { file: 'sandbox/ui428.js', start: '/* ================= 总部界面改进（sandbox/ui428.js）v4.28 =================', end: '/* ================= 总部界面改进（sandbox/ui430.js）v4.30 =================' },
  { file: 'sandbox/ui430.js', start: '/* ================= 总部界面改进（sandbox/ui430.js）v4.30 =================', end: '/* ================= 总部界面改进（sandbox/ui431.js）v4.31 =================' },
  { file: 'sandbox/ui431.js', start: '/* ================= 总部界面改进（sandbox/ui431.js）v4.31 =================', end: '/* ================= 企业项目管理系统 v2 · 立项—任务—甘特—费用—变更—验收—结项 ================= */' },
  { file: 'sandbox/proj.js', start: '/* ================= 企业项目管理系统 v2 · 立项—任务—甘特—费用—变更—验收—结项 ================= */', end: '/* ================= 法务合规中心 · 证照台账校准（sandbox/legal-center.js）v3.15 =================' },
  { file: 'sandbox/legal-center.js', start: '/* ================= 法务合规中心 · 证照台账校准（sandbox/legal-center.js）v3.15 =================', end: '/* ================= 审批引擎 · 申请—多级审批—预算占用—执行/付款 ================= */' },
  { file: 'sandbox/appr.js', start: '/* ================= 审批引擎 · 申请—多级审批—预算占用—执行/付款 ================= */', end: '/* ================= 城市数据 · 广州真实数据 + 游戏动态联动（sandbox/citystats.js 拼入，务必与源文件同步改） ================= */' },
];

let html = fs.readFileSync(twinPath, 'utf8');
let changed = 0;

/* 标题版本以 sandbox/save.js 的 TWIN_GAME_VERSION 为唯一事实源：
 * 常量读不到、标题里没有可识别的版本号，一律拒绝拼版（fail-closed），
 * 不静默留着旧版本号上线。 */
const saveSrc = fs.readFileSync(path.join(root, 'sandbox/save.js'), 'utf8');
const verMatch = saveSrc.match(/var TWIN_GAME_VERSION = '(v\d+\.\d+)';/);
if (!verMatch) {
  console.error('[fail] sandbox/save.js 里找不到 TWIN_GAME_VERSION 常量，拒绝拼版');
  process.exit(1);
}
const gameVersion = verMatch[1];
const titleRe = /(<title>[^<]*?（)(v\d+\.\d+)(）<\/title>)/;
const titleMatch = html.match(titleRe);
if (!titleMatch) {
  console.error('[fail] twin.html 标题里找不到版本号（形如 <title>…（vX.XX）</title>），拒绝拼版');
  process.exit(1);
}
const titleVersion = titleMatch[2];
let titleChanged = false;
if (titleVersion !== gameVersion) {
  titleChanged = true;
  if (!checkOnly) {
    html = html.replace(titleRe, `$1${gameVersion}$3`);
  }
}

for (const b of BLOCKS) {
  const i0 = html.indexOf(b.start);
  const i1 = html.indexOf(b.end, i0 + b.start.length);
  if (i0 < 0 || i1 < 0) {
    console.error(`[fail] marker not found for ${b.file}，该块已脱离同步，拒绝拼版`);
    process.exit(1);
  }
  const srcRaw = fs.readFileSync(path.join(root, b.file), 'utf8').trim();
  // 若源文件首行就是 start 标记本身（citypanel-render.js），比对/回写时去掉该标记行，
  // 只去掉行后一个换行、保留正文首行缩进，避免在 twin.html 里重复插入标记行。
  const src = srcRaw.startsWith(b.start) ? srcRaw.slice(b.start.length).replace(/^\r?\n/, '') : srcRaw;
  const prev = html.slice(i0 + b.start.length, i1).trim();
  if (prev !== src.trim()) {
    changed++;
    if (!checkOnly) {
      html = html.slice(0, i0 + b.start.length) + '\n' + src + '\n' + html.slice(i1);
    }
  }
}

if (checkOnly) {
  if (titleChanged) {
    console.log(`[out-of-sync] twin.html 标题版本 ${titleVersion} != TWIN_GAME_VERSION ${gameVersion}`);
  }
  console.log(changed ? `[out-of-sync] ${changed} block(s) differ from sandbox/*.js` : '[ok] twin.html blocks in sync');
  process.exit(changed || titleChanged ? 1 : 0);
}
if (changed || titleChanged) {
  fs.writeFileSync(twinPath, html, 'utf8');
  console.log(`[synced] updated ${changed} block(s) in twin.html` +
    (titleChanged ? `，标题版本 ${titleVersion} -> ${gameVersion}` : ''));
} else {
  console.log('[ok] twin.html already up to date');
}

// 发布流程补充（v2.12 路线 B）：hq.js / talent.js 不在上方 BLOCKS 内、无自动同步，
// 本脚本管不到它们；拼版/发版前须另跑防漂移校验（只读比对，失败 exit 1）：
//   node scripts/check-hq-talent.mjs
// 故意不把该调用硬塞进本脚本：本脚本的 --check 已有自己的退出码语义（out-of-sync 即 1），
// 两道门混在一起会让“构建不同步”和“hq/talent 漂移”两种失败无法区分；且校验脚本
// 读 ~/workspace/game-dev/sandbox 事实源，并非所有检出环境都有该路径。
// test-all.sh（game-dev/sandbox）已在 Vitest 之后接跑一次该脚本作为独立步骤。
