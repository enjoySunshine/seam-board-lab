#!/usr/bin/env node
/**
 * verify-seam-board.mjs — 独立校验生成的 seam-board.svg：
 *   1. 三个块、两条缝的 rect 坐标/尺寸与任务书逐字一致；
 *   2. 任务书要求出现的标注字符串都在 SVG 中；
 *   3. 重新运行全部算术恒等式。
 * 退出码非 0 表示校验失败。
 * 运行：node scripts/verify-seam-board.mjs
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { SPEC, runChecks } from "./seam-board.mjs";

// 本脚本位于 <ROOT>/scripts/ 下。
const ROOT = join(dirname(process.argv[1] || ""), "..");
const svg = readFileSync(join(ROOT, "seam-board.svg"), "utf8");

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  else console.log(`  ✓ ${msg}`);
};

console.log("— 几何矩形 —");
for (const b of SPEC.blocks) {
  const re = new RegExp(
    `<rect data-block="${b.id}"[^>]*?x="${b.x}"\\s+y="${b.y}"\\s+width="${b.width}"\\s+height="${b.height}"`
  );
  ok(re.test(svg), `块${b.id} rect 坐标 ${b.x},${b.y} ${b.width}×${b.height} 与规范一致`);
}
for (const s of SPEC.seams) {
  const re = new RegExp(
    `<rect data-seam="${s.id}" x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}"`
  );
  ok(re.test(svg), `缝「${s.name}」rect 坐标 ${s.x},${s.y} ${s.width}×${s.height} 与规范一致`);
}
ok(/<rect data-frame="outer" x="0" y="0" width="90" height="60"/.test(svg), "外框 90.0000 × 60.0000 存在");

console.log("— 必需标注文本 —");
const requiredStrings = [
  "4.0000",   // 横缝标高 / 竖缝标宽
  "38.6667",  // 第一块下边
  "42.6667",  // 第二块上边
  "66.5000",  // 左边两块右缘
  "70.5000",  // 第三块起笔横坐标
  "17.3333",
  "19.5000",
  "2571.3333",
  "1152.6667",
  "1170.0000",
  "266.0000",
  "240.0000",
  "5400.0000",
  "横缝",
  "竖缝",
  "第一块",
  "第二块",
  "第三块",
];
for (const s of requiredStrings) {
  ok(svg.includes(s), `SVG 含标注「${s}」（出现 ${svg.split(s).length - 1} 次）`);
}
ok((svg.match(/4\.0000/g) || []).length >= 4, "「4.0000」在横缝/竖缝标注与尺寸链中多处出现");

console.log("— 算术恒等式 —");
const checks = runChecks();
for (const c of checks) {
  ok(c.pass, `${c.name} → ${c.actual}${c.pass ? "" : `（期望 ${c.expected}）`}`);
}

console.log("");
if (failures.length) {
  console.error(`✗ 校验失败 ${failures.length} 项：`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✓ 全部通过：SVG 几何、${requiredStrings.length} 类标注、${checks.length} 项恒等式。`);
