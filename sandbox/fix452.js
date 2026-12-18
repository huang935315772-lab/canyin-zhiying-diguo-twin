/* ================= 合理性清假数（sandbox/fix452.js）v4.52 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.51 已清供应链/品牌
 * 营销/质量安全/运营管理/拓展建设/法务合规/CEO 办
 * 公室/战略数据/财务管理/信息技术/审计风控/客户服
 * 务/配送管理/预算/城市分布/证照/会员/储值/部门档
 * 案三行店数/工作报告/组织架构岗位在岗/任务管理/会
 * 议管理/部门设置协作与任免名单/岗位管理职级/招聘
 * 配置在招岗位表与推进面试回话/会议发起回话/部门副
 * 职姓名/资产表数量/部门设置三行，这回避开已清的，
 * 只补配送中心首页还写死的一摊）：
 *   delivery-center.js dlvCenterHome「本部门项目」卡
 *   照 hq.js DEPTS 里配送管理中心 proj 两行写死摆进
 *   度：「骑手排班优化 · 42%」「配送范围全市覆盖 ·
 *   63%」，进度条也照这个数画（grep 核过：d.proj 的
 *   百分比只在这一处摆出来，其余部门的项目页早已明
 *   说进度暂缺、不摆写死百分比；没有哪本项目账记着
 *   这两摊推进到哪，也没被 fix430–fix451 碰过）。摆
 *   在卡面上像是真推进到了四成、六成，其实谁也没记
 *   过、干了多少都不动。改明说暂缺：认得出是这两行
 *   写死进度的，进度那格换「暂缺」；项目名照摆。哪
 *   天真有了项目账、进度不再是这两个写死数，本文件
 *   原样放过不盖。
 * 只改卡面话，不动一笔经营数值、不落存档键、不改原
 * 行（返回新行）；部门对不上、形状不对时原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 delivery-center.js 之后即可
 *     （不读任何账，在前也不报错）；拼版清单加本
 *     文件一块，并同步 twin 仓库 sandbox/ 镜像再
 *     拼版；
 *   - delivery-center.js 调用点：dlvCenterHome 里
 *     「本部门项目」卡那行（delivery-center.js:613）
 *       (d.proj || []).map(function (p) { return
 *         '<div ...>' + p[0] + ' · ' + p[1] + '%</div>' +
 *         '<div class="bar2 blue"><i style="width:' +
 *         p[1] + '%"></i></div>'; })
 *     改成先过一遍本文件、暂缺时不画进度条：
 *       (typeof fix452ProjLive === 'function'
 *         ? fix452ProjLive(d, d.proj || [])
 *         : (d.proj || [])).map(function (p) {
 *           return '<div style="font-size:12px;' +
 *             'font-weight:700;color:var(--mut);' +
 *             'margin-top:8px">' + p[0] + ' · ' +
 *             (p[1] === '暂缺' ? '进度暂缺' : p[1] + '%') +
 *             '</div>' + (p[1] === '暂缺' ? '' :
 *             '<div class="bar2 blue"><i style="width:' +
 *             p[1] + '%"></i></div>'); })
 *     其余摆法不动（待审批卡、模块钮都不在本文件
 *     范围）。
 * 函数名查重：fix452 / _f452 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 写死的开局项目进度：项目名对上、进度还是这个数才
 * 换暂缺，进度变了（真项目账接上了）原样放过。 */
var _F452_OLD = {
  '骑手排班优化': 42,
  '配送范围全市覆盖': 63,
};
/* 配送中心项目卡里写死的两行进度明说暂缺，其余原
 * 样；返回新行，不改原行。 */
function fix452ProjLive(d, proj) {
  if (!d || typeof d !== 'object' || d.id !== 'dlv' ||
      !Array.isArray(proj)) {
    return proj;
  }
  return proj.map(function (row) {
    if (!Array.isArray(row) || _F452_OLD[row[0]] == null ||
        row[1] !== _F452_OLD[row[0]]) {
      return row;
    }
    var out = row.slice();
    out[1] = '暂缺';
    return out;
  });
}
/* ================= 合理性清假数结束 v4.52 ================= */
