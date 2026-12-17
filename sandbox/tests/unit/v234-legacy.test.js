/* twin v2.34 · 遗留收尾：内控/法务/质安状态读档强制覆盖防串档。
 * 同会话先动过（live 已有键）再读旧档，必须以存档为准；旧档无键则清 live 残留。
 * 日界自动推进由 sim.js _onDayBoundary 挂 ictrlTick/lawTick/qaTick（浏览器实测覆盖），
 * 这里验 tick 本身到期结算且重复调用不重复入账。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8').split('/* v2.5：以下启动尾行')[0];

function freshGame() {
  const g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  return g;
}
function memStorage() {
  const m = {};
  return { _map: m, getItem(k) { return k in m ? m[k] : null; }, setItem(k, v) { m[k] = String(v); }, removeItem(k) { delete m[k]; } };
}

test('读档强制覆盖：live 已有 ictrl/law/qa 时以存档为准，不串档', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.state.cross.ictrl = { v: 1, seq: 7, fixes: {}, projects: [], separations: {}, cases: [], handledClues: ['存档里的'] };
    GAME.state.cross.law = { v: 1, marker: '存档法务' };
    GAME.state.cross.qa = { v: 1, marker: '存档质安' };
    twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];
  expect(raw).toBeTruthy();

  const b = freshGame();
  const st2 = memStorage();
  st2.setItem('twin_save_v1', raw);
  put(b, '__st', st2);
  ev(b, `twinSaveBoot(__st);
    globalThis.__payload = twinSaveParse(__st.getItem('twin_save_v1')).payload;
    GAME.state.cross.ictrl = { v: 1, seq: 99, fixes: {}, projects: [], separations: {}, cases: [], handledClues: ['live残留'] };
    GAME.state.cross.law = { v: 1, marker: 'live法务' };
    GAME.state.cross.qa = { v: 1, marker: 'live质安' };
    globalThis.__r = twinSaveRestorePayload(__payload);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, 'GAME.state.cross.ictrl.seq')).toBe(7);
  expect(ev(b, 'GAME.state.cross.ictrl.handledClues[0]')).toBe('存档里的');
  expect(ev(b, 'GAME.state.cross.law.marker')).toBe('存档法务');
  expect(ev(b, 'GAME.state.cross.qa.marker')).toBe('存档质安');
});

test('旧档无 ictrl/law/qa 键：读档清掉 live 残留', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st); twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];

  const b = freshGame();
  const st2 = memStorage();
  st2.setItem('twin_save_v1', raw);
  put(b, '__st', st2);
  ev(b, `twinSaveBoot(__st);
    globalThis.__payload = twinSaveParse(__st.getItem('twin_save_v1')).payload;
    GAME.state.cross.ictrl = { v: 1, seq: 5 };
    GAME.state.cross.law = { v: 1 };
    GAME.state.cross.qa = { v: 1 };
    twinSaveRestorePayload(__payload);`);
  expect(ev(b, 'GAME.state.cross.ictrl')).toBeUndefined();
  expect(ev(b, 'GAME.state.cross.law')).toBeUndefined();
  expect(ev(b, 'GAME.state.cross.qa')).toBeUndefined();
});

test('ictrlTick 到期结算且重复调用不重复降风险（日界挂载的结算本体）', () => {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross(); GAME.state.money.cash = 500000;');
  const started = JSON.parse(ev(g, `JSON.stringify(ictrlStartFix('purchase'))`));
  expect(started.ok).toBe(true);
  ev(g, `GAME.state.time.day += 60; gDay = GAME.state.time.day;`);
  const s1 = JSON.parse(ev(g, 'JSON.stringify(ictrlTick())'));
  const s2 = JSON.parse(ev(g, 'JSON.stringify(ictrlTick())'));
  expect(s1.fixes.length).toBe(1);
  expect(s2.fixes.length).toBe(0);
});
