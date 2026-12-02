/* 测试沙箱：把游戏逻辑源码（sandbox/*.js）原样加载进 node:vm 上下文，
 * 用桩（stub）提供浏览器全局量（gDay、gMin、BIZ、$、document、window 等），
 * 不改源码结构即可直接调用 deptEffLive / stageFactor / apprLevels 等函数。
 * 每次 createGame() 都是一个全新的、互不干扰的游戏状态。 */
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOAD_ORDER = ['store.js', 'hq.js', 'wb.js', 'talent.js', 'expand.js', 'appr.js', 'cross.js', 'proj.js', 'life.js'];

function dummyEl() {
  return {
    textContent: '', innerHTML: '', value: '',
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    style: {}, dataset: {},
    addEventListener() {}, removeEventListener() {},
    querySelector: () => dummyEl(), querySelectorAll: () => [],
    appendChild() {}, setAttribute() {}, getAttribute: () => null, click() {},
  };
}

export function createGame() {
  const ctx = {
    console,
    gDay: 214, gMin: 630,
    toastTimer: null, hideToast: () => {}, toastMsg: () => {},
    fmt: n => '¥' + Math.round(n).toLocaleString(),
    $: () => dummyEl(),
    document: {
      getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
      addEventListener: () => {}, removeEventListener: () => {}, createElement: () => dummyEl(),
    },
    window: { MOCK: { stores: [] } },
    BIZ: {
      storesX: [{ id: 1, name: '天河城店', city: '广州', health: 80, revenue: 5200 }],
      pos: [], cand: { '投递': [], '面试': [], '录用': [], '入职': [] },
    },
    // 定时器桩：firePlanToast 会 setTimeout(…, 7000)，测试里不需要它真的触发
    setTimeout: () => 0, clearTimeout: () => {},
    DICON: {}, ic: () => '',
    renderClock: () => {}, renderPlanList: () => {}, renderSection: () => {},
  };
  createContext(ctx);
  for (const f of LOAD_ORDER) {
    runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

/** 在沙箱里求值并返回结果（可读写沙箱内的全局量，如 GAME_CASH、EMP、LIFE）。 */
export function ev(ctx, code) { return runInContext(code, ctx); }

/** 往沙箱全局量上放一个 Node 侧构造的对象（如测试用的经理、门店）。 */
export function put(ctx, name, value) { ctx[name] = value; }
