#!/usr/bin/env python3
"""把配送核心系统拼进原型 twin.html（只改原型，不动 twin-repo/游戏仓库）。
用法：python3 splice-delivery.py
规则：全部编辑在内存里做完、断言计数后一次写盘；中途失败不写盘。
同步校验：拼入的 store.js/sim.js/save.js 片段必须与 sandbox 源码逐字一致。
"""
import io, sys

PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype/twin.html'
SANDBOX = '/home/hatch/workspace/game-dev/sandbox'

def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()

def must_replace_once(s, old, new, label):
    n = s.count(old)
    assert n == 1, f'{label}: 期望 1 处，实际 {n} 处'
    return s.replace(old, new, 1)

def must_contain(src, text, label):
    assert text in src, f'{label}: sandbox 源码里找不到该片段（漂移了？）'

html = read(PROTO)
store_src = read(f'{SANDBOX}/store.js')
sim_src = read(f'{SANDBOX}/sim.js')
save_src = read(f'{SANDBOX}/save.js')
delivery_src = read(f'{SANDBOX}/delivery.js')
ui_src = read(f'{SANDBOX}/delivery-ui.js')
orig_len = len(html)

assert 'delivState' not in html, '已拼过配送？先检查'
assert 'DELIV_READY' not in html, '已拼过配送？先检查'

# ---------- 1. store.js state：delivery: null ----------
state_add = """    /* 配送域：sandbox/delivery.js 懒种子（orders/riders/providers/zones/ledger/stats）；
     * 存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②b。 */
    delivery: null,
"""
must_contain(store_src, state_add, 'store state delivery')
html = must_replace_once(html,
    "    eco: { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 },\n  };",
    "    eco: { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 },\n" + state_add + "  };",
    'store state')

# ---------- 2. store.js sel：deliv* 薄代理（接在 cityPanelValues 后） ----------
sel_start = store_src.index("    /* 配送（sandbox/delivery.js）")
sel_end = store_src.index("  };", sel_start)
sel_add = store_src[sel_start:sel_end]
assert 'delivToday' in sel_add and 'delivRepurchase' in sel_add, 'sel 提取失败'
html = must_replace_once(html,
    "    cityPanelValues: function () { if (typeof cityPanelValues === 'function') return cityPanelValues(sel.day(), sel.min()); return null; },\n",
    "    cityPanelValues: function () { if (typeof cityPanelValues === 'function') return cityPanelValues(sel.day(), sel.min()); return null; },\n" + sel_add,
    'sel.deliv*')

# ---------- 3. store.js mut.delivery：薄委托（接在 inventory 后） ----------
mut_start = store_src.index("    /* 配送：实现在 sandbox/delivery.js")
mut_end = store_src.index("  };", mut_start)
mut_add = store_src[mut_start:mut_end]
assert 'placeOrder' in mut_add and 'anomalyHandle' in mut_add, 'mut 提取失败'
html = must_replace_once(html,
    "        bump(); emit('inventory', { type: 'candidate', stage: stage });\n        return item;\n      },\n    },\n  };",
    "        bump(); emit('inventory', { type: 'candidate', stage: stage });\n        return item;\n      },\n    },\n" + mut_add + "  };",
    'mut.delivery')

# ---------- 4. sim.js：6 处（旧片段在 twin，新片段须与 sandbox sim.js 一致） ----------
def sim_pair(old, label):
    # new 片段：取 sandbox sim.js 里 old 对应的新文本，由调用方以 (old, new) 传入
    return old

pairs = []
# 4a. 日边界：配送今日计数清零
pairs.append(("""  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  // 2) """,
"""  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  // 1b) 配送今日计数清零（delivery.js 在场时；订单表按天裁剪，复购率保留）
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { delivDayReset(day); } catch (e) {} }
  // 2) """, 'sim 日边界'))
# 4b. _advance 末尾：配送推进
pairs.append(("""      if (h1 !== h0) SIM._onHourBoundary(h1 % 24);
    }
  }
  SIM.runDue();
};""",
"""      if (h1 !== h0) SIM._onHourBoundary(h1 % 24);
    }
  }
  /* 配送推进：个体订单的状态机在这里走（SIM.tick 暂停时不进这里）。 */
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { deliveryTick(m); } catch (err) { SIM.log('错误', '配送推进失败：' + (err && err.message)); } }
  SIM.runDue();
};""", 'sim _advance'))
# 4c. settleDay：配送食材成本
pairs.append(("  const foodC = Math.round(revC * 38 / 100); // 38/100 = FOOD_COST_RATE 的整数比，不用 0.38 浮点",
"  const foodC = Math.round(revC * 38 / 100) + Math.round(((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivTakeFoodCost(store.id) : 0) * 100); // 38/100 = FOOD_COST_RATE 的整数比，不用 0.38 浮点；另加当日配送菜品的食材成本（签收时已记累计，菜品收入在签收时已进现金，这里只扣食材，不重算收入）", 'sim settleDay'))
# 4d. _flowStep 配送分流：个体订单唯一来源
pairs.append(("""  /* 配送分流 30%：用小数进位累加（accDelivFrac），不直接 floor(m*0.3)——
   * 每步 m 只有 1–3 单时 floor 恒为 0，聚合门店永远 0 外卖，与设计 30% 不符 */
  f.accDelivFrac = (f.accDelivFrac || 0) + m * 0.3; const d = Math.floor(f.accDelivFrac); f.accDelivFrac -= d; f.delivering += d; f.served += (m - d);""",
"""  /* 配送分流：个体订单是唯一来源（delivery.js 在场时）。需求率 0.3 × 复购因子
   * （复购降则以后外卖单量跟着降）；delivery.js 未加载（旧测试沙箱）时
   * 走旧聚合计数，不改旧行为。用小数进位累加（accDelivFrac），不直接
   * floor(m*0.3)——每步 m 只有 1–3 单时 floor 恒为 0，聚合门店永远 0 外卖 */
  var _delivF = (typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivDemandFactor() : 1;
  f.accDelivFrac = (f.accDelivFrac || 0) + m * 0.3 * _delivF; const d = Math.floor(f.accDelivFrac); f.accDelivFrac -= d;
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { delivFromFlow(store, d); f.served += (m - d); }
  else { f.delivering += d; f.served += (m - d); }""", 'sim _flowStep 分流'))
# 4e. _flowStep 配送结账：只在 delivery.js 未加载时走聚合
pairs.append(("""  // 配送完成结账：平均 20 分钟
  f.accDeliver += f.delivering * (minutes / 20);
  let paidStep = 0, paidDeliv = 0;
  m = Math.min(f.delivering, Math.floor(f.accDeliver)); f.accDeliver -= m; f.delivering -= m; f.paid += m; paidStep += m; paidDeliv += m;""",
"""  // 配送完成结账：平均 20 分钟（只在 delivery.js 未加载时走聚合计数；
  // 个体订单在场时，配送顾客在出餐时已变成个体订单，这里不再结账、不重复计）
  let paidStep = 0, paidDeliv = 0;
  if (!(typeof DELIV_READY !== 'undefined' && DELIV_READY)) {
    f.accDeliver += f.delivering * (minutes / 20);
    m = Math.min(f.delivering, Math.floor(f.accDeliver)); f.accDeliver -= m; f.delivering -= m; f.paid += m; paidStep += m; paidDeliv += m;
  }""", 'sim _flowStep 结账'))
# 4f. 旗舰店外卖比例：复购因子
pairs.append(("    c.id = ++SIM.seq; c.delivery = rng() < 0.3;",
"    c.id = ++SIM.seq; c.delivery = rng() < 0.3 * ((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivDemandFactor() : 1);", 'sim 旗舰店外卖比例'))
# 4g. 旗舰店结账：外卖顾客变个体订单再结算
pairs.append(("""          rem -= need; move(c, 'left');
          f.paid++; f.todayPaid++; f.todayRev += c.ticket;
          if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }
          SIM.today.orders++; SIM.today.rev += c.ticket;""",
"""          rem -= need; move(c, 'left');
          f.paid++;
          if (c.delivery && typeof DELIV_READY !== 'undefined' && DELIV_READY) { delivSignFromFlow(store, c.ticket); } // 外卖顾客：变成个体订单再结算（现金与 SIM.today 只在那里动一次）
          else {
            f.todayPaid++; f.todayRev += c.ticket;
            if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }
            SIM.today.orders++; SIM.today.rev += c.ticket;
          }""", 'sim 旗舰店结账'))
for old, new, label in pairs:
    must_contain(sim_src, new, label + '（sandbox 新片段）')
    html = must_replace_once(html, old, new, label)

# ---------- 5. save.js：配送域恢复（②b） ----------
save_old = """    if (g.inventory) _saveApplyScalar(GAME.state.inventory, g.inventory);
  }"""
save_new = """    if (g.inventory) _saveApplyScalar(GAME.state.inventory, g.inventory);
  }
  /* ②b 配送域：game 克隆整体恢复（订单 / 台账 / 统计）；骑手实时位置
   * 不存，恢复后由 delivRestore() 重建为待命，进行中的订单重新挂回骑手。
   * 旧档没有 delivery 时保持懒种子值，不凭空造订单。 */
  if (g && g.delivery) {
    try { GAME.state.delivery = _saveClone(g.delivery); if (typeof delivRestore === 'function') delivRestore(); } catch (e) {}
  }"""
must_contain(save_src, save_new, 'save ②b（sandbox 新片段）')
html = must_replace_once(html, save_old, save_new, 'save ②b')

# ---------- 6. delivery.js 全文：拼在 SIM.bind() 之后、启动补跑 SIM.tick 之前 ----------
# 位置是硬性要求：补跑会调 _flowStep → delivDemandFactor；若拼在补跑之后，
# var 初始化还没执行到，DELIV_READY 虽能挡住不抛错，但补跑那段客流仍会走
# 旧聚合计数，与个体订单双算。锚点：SIM.bind(); + 补跑行（全文件唯一）。
boot_anchor = "SIM.bind();\nif (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); } /* 7:00 开市 → 当前时间，今日数字从真实客流累计起 */"
html = must_replace_once(html, boot_anchor,
    "SIM.bind();\n"
    "/* ================= 配送核心系统 · 个体订单（sandbox/delivery.js 拼入，务必与源文件同步改） ================= */\n"
    "/* 注意位置：必须在启动补跑 SIM.tick 之前执行完——补跑会调 _flowStep → delivDemandFactor；\n * 若拼在补跑之后，var 初始化还没执行到，守卫（DELIV_READY）虽能挡住不抛错，\n * 但补跑那段客流仍会走旧聚合计数，与个体订单双算。 */\n"
    + delivery_src.rstrip('\n') + "\n\n"
    "if (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); } /* 7:00 开市 → 当前时间，今日数字从真实客流累计起 */",
    'delivery.js 插入点')

# ---------- 7. delivery-ui.js：拼在 secHR 之前 ----------
html = must_replace_once(html, "function secHR(B, tab) {",
    "/* ================= 配送界面（sandbox/delivery-ui.js 拼入，务必与源文件同步改） ================= */\n"
    + ui_src.rstrip('\n') + "\n\nfunction secHR(B, tab) {",
    'delivery-ui.js 插入点')

# ---------- 8. 导航 / DEF / 分发 / 刷新 ----------
html = must_replace_once(html,
    "  ['hq', 'building', '总部管理', ''], ['supply', 'truck', '供应链', ''], ['hr', 'users', '人才管理', ''],",
    "  ['hq', 'building', '总部管理', ''], ['supply', 'truck', '供应链', ''], ['delivery', 'truck', '配送', ''], ['hr', 'users', '人才管理', ''],",
    'NAV 配送入口')
html = must_replace_once(html,
    "const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', hr: '人才总览', market: '进行中活动', develop: '全国版图', city: '广州市场', settings: '' };",
    "const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', delivery: '今日订单', hr: '人才总览', market: '进行中活动', develop: '全国版图', city: '广州市场', settings: '' };",
    'openSheet DEF')
html = must_replace_once(html,
    "  if (k === 'supply') return secSupply(B, tab);",
    "  if (k === 'supply') return secSupply(B, tab);\n  if (k === 'delivery') return secDelivery(B, tab);",
    'renderSection 分发')
html = must_replace_once(html,
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); }, 2000);",
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); if (curSection === 'delivery' && typeof renderSection === 'function') renderSection('delivery', curTab || '今日订单'); }, 2000);",
    '2 秒刷新间隔')

# ---------- 写盘（一次） ----------
with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: {orig_len} -> {len(html)} 字节 (+{len(html) - orig_len})')
print('检查：grep -c "delivState\\|secDelivery\\|delivSignFromFlow" 应均 >0')
