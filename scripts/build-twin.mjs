#!/usr/bin/env node
/**
 * 将与 twin.html 区块边界完全一致的 sandbox/*.js 源码自动同步拼入 twin.html。
 * 用法：node scripts/build-twin.mjs [--check]
 * （store.js / delivery.js / save-cloud.js 因首尾注释行与 twin.html 略有差异，可对齐边界后取消注释纳入自动同步）
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const twinPath = path.join(root, 'twin.html');
const checkOnly = process.argv.includes('--check');

const BLOCKS = [
  { file: 'sandbox/delivery-ui.js', start: '/* ================= 配送界面（sandbox/delivery-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 总部配送管理中心（sandbox/delivery-center.js 拼入' },
  { file: 'sandbox/citystats.js', start: '/* ================= 城市数据 · 广州真实数据 + 游戏动态联动（sandbox/citystats.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= twin 本地存档 v1.0' },
  { file: 'sandbox/delivery-map.js', start: '/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */', end: '/* ---- map boot: the city IS the main interface ---- */' },
];

let html = fs.readFileSync(twinPath, 'utf8');
let changed = 0;

for (const b of BLOCKS) {
  const i0 = html.indexOf(b.start);
  const i1 = html.indexOf(b.end, i0 + b.start.length);
  if (i0 < 0 || i1 < 0) {
    console.warn(`[skip] marker not found for ${b.file}`);
    continue;
  }
  const src = fs.readFileSync(path.join(root, b.file), 'utf8').trim();
  const prev = html.slice(i0 + b.start.length, i1).trim();
  if (prev !== src) {
    changed++;
    if (!checkOnly) {
      html = html.slice(0, i0 + b.start.length) + '\n' + src + '\n' + html.slice(i1);
    }
  }
}

if (checkOnly) {
  console.log(changed ? `[out-of-sync] ${changed} block(s) differ from sandbox/*.js` : '[ok] twin.html is in sync');
  process.exit(changed ? 1 : 0);
}
if (changed) {
  fs.writeFileSync(twinPath, html, 'utf8');
  console.log(`[synced] updated ${changed} block(s) in twin.html`);
} else {
  console.log('[ok] twin.html already up to date');
}
