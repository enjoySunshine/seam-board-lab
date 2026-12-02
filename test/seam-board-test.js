import assert from "node:assert";
import {it} from "vitest";
import {SPEC, runChecks, buildSVG} from "../scripts/seam-board.mjs";

// 缝板布局任务的回归校验：坐标严格来自任务书，恒等式全部成立，
// 且生成的 SVG 包含三块、两条缝与全部规定标注。

it("任务书中的 25 项面积与闭合恒等式全部成立", () => {
  const checks = runChecks();
  assert.strictEqual(checks.length, 25);
  const failed = checks.filter((c) => !c.pass);
  assert.deepStrictEqual(failed, [], `失败的校验：${failed.map((c) => c.name).join("；")}`);
});

it("三块与两条缝的 rect 坐标/尺寸与任务书逐字一致", () => {
  const svg = buildSVG();
  for (const b of SPEC.blocks) {
    const needle = `data-block="${b.id}" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"`;
    assert.ok(svg.includes(needle), `缺少块 ${b.id} 的精确矩形：${needle}`);
  }
  for (const s of SPEC.seams) {
    const needle = `data-seam="${s.id}" x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}"`;
    assert.ok(svg.includes(needle), `缺少缝 ${s.name} 的精确矩形：${needle}`);
  }
  assert.ok(svg.includes('<rect data-frame="outer" x="0" y="0" width="90" height="60"'));
});

it("SVG 包含任务要求的全部标注字符串", () => {
  const svg = buildSVG();
  for (const label of [
    "4.0000",      // 横缝标高、竖缝标宽
    "38.6667",    // 第一块下边
    "42.6667",    // 第二块上边
    "66.5000",    // 左边两块右缘
    "70.5000",    // 第三块起笔横坐标
    "17.3333",
    "19.5000",
    "2571.3333",
    "1152.6667",
    "1170.0000",
    "横缝",
    "竖缝",
    "第一块",
    "第二块",
    "第三块",
  ]) {
    assert.ok(svg.includes(label), `SVG 缺少标注「${label}」`);
  }
  // 4.0000 至少出现在横缝注记、竖缝注记与两条尺寸链中。
  assert.ok((svg.match(/4\.0000/g) || []).length >= 6);
});

it("几何闭合关系：纵向 38.6667+4+17.3333=60，横向 66.5+4+19.5=90", () => {
  const num = (s) => Number(s);
  assert.ok(Math.abs(num(SPEC.blocks[0].height) + num(SPEC.seams[0].height) + num(SPEC.blocks[1].height) - 60) < 1e-9);
  assert.ok(Math.abs(num(SPEC.blocks[0].width) + num(SPEC.seams[1].width) + num(SPEC.blocks[2].width) - 90) < 1e-9);
  // 缝面积与三块面积之和等于展板 5400。
  const blockArea = SPEC.blocks.reduce((sum, b) => sum + num(b.area), 0);
  const seamArea = SPEC.seams.reduce((sum, s) => sum + num(s.area), 0);
  assert.ok(Math.abs(blockArea - 4894) < 1e-3);
  assert.strictEqual(seamArea, 506);
  assert.ok(Math.abs(blockArea + seamArea - 5400) < 1e-3);
});
