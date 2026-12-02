#!/usr/bin/env node
/**
 * seam-board.mjs — 生成「缝板」布局图。
 *
 * 展板 90.0000 × 60.0000，权重 6 : 3 : 3，块间缝宽 4.0000，外框贴边。
 * 所有几何坐标严格采用任务书给定的四位小数数值；本脚本同时复核任务书中的
 * 全部面积 / 加减恒等式，并写出：
 *   - seam-board.svg          独立矢量图（rect 坐标即展板坐标）
 *   - seam-board.html         自包含浏览页（内嵌 SVG + 核对表）
 *   - seam-board.geometry.json 规范化几何与校验结果
 *
 * 运行：node scripts/seam-board.mjs
 */

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// 本脚本始终位于 <ROOT>/scripts/ 下；用入口路径定位仓库根目录，
// 这样被 verify-seam-board.mjs 导入时也能解析到同一个 ROOT。
const ROOT = join(dirname(process.argv[1] || ""), "..");

/* ------------------------------------------------------------------ */
/* 1. 规范数据（坐标与标签均按任务书的四位小数原样保留）                 */
/* ------------------------------------------------------------------ */

export const SPEC = {
  board: { width: "90.0000", height: "60.0000", area: "5400.0000" },
  gap: "4.0000",
  weights: [6, 3, 3],
  blocks: [
    {
      id: 1,
      name: "第一块",
      weight: 6,
      x: "0.0000",
      y: "0.0000",
      width: "66.5000",
      height: "38.6667",
      area: "2571.3333",
      fill: ["#3b82f6", "#1d4ed8"],
      stroke: "#0b2a7a",
      text: "#ffffff",
      textSub: "#dce8ff",
      center: { x: 33.25, y: 19.33335 },
    },
    {
      id: 2,
      name: "第二块",
      weight: 3,
      x: "0.0000",
      y: "42.6667",
      width: "66.5000",
      height: "17.3333",
      area: "1152.6667",
      fill: ["#e3efff", "#8fc0f8"],
      stroke: "#1e3a8a",
      text: "#0b2148",
      textSub: "#16336b",
      center: { x: 33.25, y: 51.33335 },
    },
    {
      id: 3,
      name: "第三块",
      weight: 3,
      x: "70.5000",
      y: "0.0000",
      width: "19.5000",
      height: "60.0000",
      area: "1170.0000",
      fill: ["#2dd4bf", "#0f766e"],
      stroke: "#134e4a",
      text: "#ffffff",
      textSub: "#ccfbf1",
      center: { x: 80.25, y: 30 },
    },
  ],
  seams: [
    {
      id: "horizontal",
      name: "横缝",
      x: "0.0000",
      y: "38.6667",
      width: "66.5000",
      height: "4.0000",
      area: "266.0000",
      note: "横缝标高 4.0000，铺到 x=66.5000 为止，不伸进竖缝",
    },
    {
      id: "vertical",
      name: "竖缝",
      x: "66.5000",
      y: "0.0000",
      width: "4.0000",
      height: "60.0000",
      area: "240.0000",
      note: "竖缝标宽 4.0000，自顶边贯穿到底边",
    },
  ],
  baseline: {
    note: "无缝时的加权铺满布局（对照）",
    blocks: [
      { id: 1, x: 0, y: 0, width: 67.5, height: 40, area: 2700 },
      { id: 2, x: 0, y: 40, width: 67.5, height: 20, area: 1350 },
      { id: 3, x: 67.5, y: 0, width: 22.5, height: 60, area: 1350 },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* 2. 四位小数定点运算 + 任务书恒等式复核                               */
/* ------------------------------------------------------------------ */

const SCALE = 10000;
const q = (v) => Math.round(Number(v) * SCALE); // 字符串/数字 -> 万分之一整数
const fromQ = (i) => (i / SCALE).toFixed(4);
const mid = (a, b) => Math.round(((Number(a) + Number(b)) / 2) * 10000) / 10000;

function check(name, actual, expected, { tol = 0 } = {}) {
  const pass = tol === 0 ? q(actual) === q(expected) : Math.abs(Number(actual) - Number(expected)) <= tol;
  // 展示用数值：整数保持整数，浮点统一四位小数，避免 1.33330000000000013 这类噪声。
  const display = typeof actual === "number"
    ? (Number.isInteger(actual) ? String(actual) : actual.toFixed(4))
    : String(actual);
  return { name, actual: display, expected: String(expected), pass };
}

export function runChecks() {
  const c = [];
  c.push(check("纵向闭合：38.6667 + 4.0000 + 17.3333 = 60.0000",
    fromQ(q("38.6667") + q("4.0000") + q("17.3333")), "60.0000"));
  c.push(check("横向闭合：66.5000 + 4.0000 + 19.5000 = 90.0000",
    fromQ(q("66.5000") + q("4.0000") + q("19.5000")), "90.0000"));
  c.push(check("横缝面积：66.5000 × 4.0000 = 266.0000", 66.5 * 4, "266.0000"));
  c.push(check("竖缝面积：4.0000 × 60.0000 = 240.0000", 4 * 60, "240.0000"));
  c.push(check("两条缝面积之和 = 506.0000", 266 + 240, "506.0000"));
  c.push(check("三块面积之和 = 4894.0000",
    fromQ(q("2571.3333") + q("1152.6667") + q("1170.0000")), "4894.0000"));
  c.push(check("三块 + 两条缝 = 展板面积 5400.0000", 4894 + 506, "5400.0000"));
  c.push(check("第三块面积：19.5000 × 60.0000 = 1170.0000", 19.5 * 60, "1170.0000"));
  c.push(check("无缝对照块一：67.5000 × 40.0000 = 2700.0000", 67.5 * 40, "2700.0000"));
  c.push(check("无缝对照块二：67.5000 × 20.0000 = 1350.0000", 67.5 * 20, "1350.0000"));
  c.push(check("无缝对照块三：22.5000 × 60.0000 = 1350.0000", 22.5 * 60, "1350.0000"));
  c.push(check("无缝三块合计 = 5400.0000", 2700 + 1350 + 1350, "5400.0000"));
  c.push(check("高度退让：40.0000 − 38.6667 = 1.3333", 40 - 38.6667, "1.3333"));
  c.push(check("高度退让：20.0000 − 17.3333 = 2.6667", 20 - 17.3333, "2.6667"));
  c.push(check("高度退让合计 = 缝高 4.0000", 1.3333 + 2.6667, "4.0000"));
  c.push(check("宽度退让：67.5000 − 66.5000 = 1.0000", 67.5 - 66.5, "1.0000"));
  c.push(check("宽度退让：22.5000 − 19.5000 = 3.0000", 22.5 - 19.5, "3.0000"));
  c.push(check("宽度退让合计 = 竖缝宽 4.0000", 1 + 3, "4.0000"));
  c.push(check("面积减少：块一 2700 − 2571.3333 = 128.6667", 2700 - 2571.3333, "128.6667"));
  c.push(check("面积减少：块二 1350 − 1152.6667 = 197.3333", 1350 - 1152.6667, "197.3333"));
  c.push(check("面积减少：块三 1350 − 1170 = 180.0000", 1350 - 1170, "180.0000"));
  c.push(check("三笔面积减少合计 = 506.0000", 128.6667 + 197.3333 + 180, "506.0000"));
  c.push(check("留缝后块三比块二多：1170 − 1152.6667 = 17.3333", 1170 - 1152.6667, "17.3333"));
  c.push(check("无缝高度比 40 : 20 = 权重 6 : 3", 40 / 20, "2", { tol: 1e-9 }));
  c.push(check("留缝后高度比 38.6667 / 17.3333 ≈ 2.2308", 38.6667 / 17.3333, "2.2308", { tol: 0.00005 }));
  return c;
}

/* ------------------------------------------------------------------ */
/* 3. SVG 构造                                                         */
/* ------------------------------------------------------------------ */

const FONT_SANS =
  "'Noto Sans SC','Noto Sans CJK SC','Source Han Sans SC','Microsoft YaHei','PingFang SC','WenQuanYi Zen Hei',sans-serif";
const FONT_MONO =
  "'DejaVu Sans Mono','Noto Sans Mono CJK SC','SFMono-Regular',Consolas,'Liberation Mono',monospace";

/** 外指箭头三角形：tip=箭头尖端，angle=指向方向（弧度，SVG 坐标系 y 向下） */
function arrow(tipXIn, tipYIn, angle, color, { len = 0.95, half = 0.46 } = {}) {
  const tipX = Number(tipXIn);
  const tipY = Number(tipYIn);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const bx = tipX - len * dx;
  const by = tipY - len * dy;
  const px = -dy;
  const py = dx;
  const p1 = `${tipX.toFixed(4)},${tipY.toFixed(4)}`;
  const p2 = `${(bx + half * px).toFixed(4)},${(by + half * py).toFixed(4)}`;
  const p3 = `${(bx - half * px).toFixed(4)},${(by - half * py).toFixed(4)}`;
  return `<polygon points="${p1} ${p2} ${p3}" fill="${color}"/>`;
}

function text(x, y, str, {
  size = 1.6, fill = "#111827", weight = 400, anchor = "middle",
  mono = false, rotate = null, halo = null, haloWidth = 0.3, opacity = 1,
  dominant = "central", extra = "",
} = {}) {
  const transform = rotate === null
    ? `x="${x}" y="${y}"`
    : `x="${x}" y="${y}" transform="rotate(${rotate} ${x} ${y})"`;
  const haloAttrs = halo
    ? ` stroke="${halo}" stroke-width="${haloWidth}" stroke-linejoin="round" paint-order="stroke"`
    : "";
  return `<text ${transform} text-anchor="${anchor}" dominant-baseline="${dominant}" `
    + `font-family="${mono ? FONT_MONO : FONT_SANS}" font-size="${size}" font-weight="${weight}" `
    + `fill="${fill}" opacity="${opacity}"${haloAttrs}${extra}>${str}</text>`;
}

/** 竖直尺寸链：xDim 为尺寸线 x，boundaries 为各分界 y，segments 描述每段 */
function vChain(xDim, boundaries, segments) {
  const out = [];
  // 延伸线（从板边 x=0 向左越过尺寸线）
  for (const y of boundaries) {
    out.push(`<line x1="0" y1="${y}" x2="${(xDim - 0.55).toFixed(2)}" y2="${y}" stroke="#9aa3b2" stroke-width="0.12"/>`);
  }
  for (const s of segments) {
    const { y0, y1, label, color, size = 1.75, labelX = xDim - 1.7 } = s;
    out.push(`<line x1="${xDim}" y1="${y0}" x2="${xDim}" y2="${y1}" stroke="${color}" stroke-width="0.16"/>`);
    out.push(arrow(xDim, y0, -Math.PI / 2, color)); // 上端箭头向外（上）
    out.push(arrow(xDim, y1, Math.PI / 2, color));   // 下端箭头向外（下）
    out.push(text(labelX, mid(y0, y1), label, {
      size, fill: color, weight: 700, mono: true, rotate: -90,
      halo: "#ffffff", haloWidth: 0.34,
    }));
  }
  return out.join("\n  ");
}

/** 水平尺寸链：yDim 为尺寸线 y，boundaries 为各分界 x */
function hChain(yDim, boundaries, segments) {
  const out = [];
  for (const x of boundaries) {
    out.push(`<line x1="${x}" y1="60" x2="${x}" y2="${(yDim + 0.7).toFixed(2)}" stroke="#9aa3b2" stroke-width="0.12"/>`);
  }
  for (const s of segments) {
    const { x0, x1, label, color, size = 1.75, labelY = yDim } = s;
    const lx = mid(x0, x1);
    out.push(`<line x1="${x0}" y1="${yDim}" x2="${x1}" y2="${yDim}" stroke="${color}" stroke-width="0.16"/>`);
    out.push(arrow(x0, yDim, Math.PI, color));             // 左端箭头向外（左）
    out.push(arrow(x1, yDim, 0, color));                   // 右端箭头向外（右）
    // 白色标签底衬，避免尺寸线穿过数字
    const tw = label.length * size * 0.62;
    const cw = tw + 1.15;
    const ch = size * 1.55;
    out.push(`<rect x="${(lx - cw / 2).toFixed(2)}" y="${(labelY - ch / 2).toFixed(2)}" `
      + `width="${cw.toFixed(2)}" height="${ch.toFixed(2)}" rx="0.3" fill="#ffffff" fill-opacity="0.96" `
      + `stroke="${color}" stroke-opacity="0.22" stroke-width="0.1"/>`);
    out.push(text(lx, labelY, label, {
      size, fill: color, weight: 700, mono: true,
    }));
  }
  return out.join("\n  ");
}

export function buildSVG() {
  const b1 = SPEC.blocks[0];
  const b2 = SPEC.blocks[1];
  const b3 = SPEC.blocks[2];

  const defs = `
  <defs>
    <linearGradient id="gradB1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${b1.fill[0]}"/>
      <stop offset="1" stop-color="${b1.fill[1]}"/>
    </linearGradient>
    <linearGradient id="gradB2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${b2.fill[0]}"/>
      <stop offset="1" stop-color="${b2.fill[1]}"/>
    </linearGradient>
    <linearGradient id="gradB3" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${b3.fill[0]}"/>
      <stop offset="1" stop-color="${b3.fill[1]}"/>
    </linearGradient>
    <pattern id="seamHatch" patternUnits="userSpaceOnUse" width="2.3" height="2.3" patternTransform="rotate(45)">
      <rect width="2.3" height="2.3" fill="#fdeecd"/>
      <line x1="0" y1="0" x2="0" y2="2.3" stroke="#e2a64a" stroke-width="0.3"/>
    </pattern>
  </defs>`;

  const seamRects = SPEC.seams.map((s) =>
    `  <rect data-seam="${s.id}" x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" fill="url(#seamHatch)">`
    + `<title>${s.name}：${s.note}</title></rect>`).join("\n");

  const blockRects = SPEC.blocks.map((b) =>
    `  <rect data-block="${b.id}" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" `
    + `fill="url(#gradB${b.id})" stroke="${b.stroke}" stroke-width="0.16">`
    + `<title>${b.name}（权重 ${b.weight}）：${b.x},${b.y} → ${Number(b.x) + Number(b.width)},${Number(b.y) + Number(b.height)}，面积 ${b.area}</title></rect>`
  ).join("\n");

  /* 块内文字 */
  const blockLabels = `
  <!-- 第一块：66.5000 × 38.6667，权重 6 -->
  ${text(33.25, 14.6, "第一块", { size: 3.0, fill: b1.text, weight: 800 })}
  ${text(33.25, 19.7, "权重 6", { size: 1.75, fill: b1.textSub, weight: 600 })}
  ${text(33.25, 23.7, `面积 ${b1.area}`, { size: 1.45, fill: b1.textSub })}
  ${text(33.25, 27.7, "66.5000 × 38.6667", { size: 1.35, fill: "#cfe0ff", mono: true, opacity: 0.95 })}

  <!-- 第二块：66.5000 × 17.3333，权重 3 -->
  ${text(33.25, 49.5, "第二块", { size: 2.5, fill: b2.text, weight: 800 })}
  ${text(33.25, 53.3, `权重 3 · 面积 ${b2.area}`, { size: 1.45, fill: b2.textSub, weight: 600 })}
  ${text(33.25, 56.1, "66.5000 × 17.3333", { size: 1.25, fill: "#1e3a8a", mono: true, opacity: 0.85 })}

  <!-- 第三块：19.5000 × 60.0000，权重 3 -->
  ${text(80.25, 22.2, "第三块", { size: 3.0, fill: b3.text, weight: 800 })}
  ${text(80.25, 27.4, "权重 3", { size: 1.8, fill: b3.textSub, weight: 600 })}
  ${text(80.25, 31.5, `面积 ${b3.area}`, { size: 1.55, fill: "#e6fffb", weight: 600 })}
  ${text(80.25, 35.5, "19.5000 × 60.0000", { size: 1.35, fill: "#99f6e4", mono: true })}`;

  /* 缝内标注 */
  const seamLabels = `
  <!-- 横缝带内的三行坐标注记 -->
  ${text(1.4, 40.6667, "第一块下边 38.6667", { size: 1.5, fill: "#92400e", weight: 700, anchor: "start", halo: "#fff8ec", haloWidth: 0.3 })}
  ${text(33.25, 40.6667, "横缝 · 高 4.0000", { size: 1.85, fill: "#9a3412", weight: 800, halo: "#fff8ec", haloWidth: 0.34 })}
  ${text(65.1, 40.6667, "第二块上边 42.6667", { size: 1.5, fill: "#92400e", weight: 700, anchor: "end", halo: "#fff8ec", haloWidth: 0.3 })}
  <!-- 竖缝带内的旋转注记 -->
  ${text(68.5, 30, "竖缝 · 宽 4.0000", { size: 1.9, fill: "#9a3412", weight: 800, rotate: -90, halo: "#fff8ec", haloWidth: 0.34 })}
  <!-- 两缝相遇角 (66.5000, 38.6667) -->
  <circle cx="66.5" cy="38.6667" r="0.5" fill="#b45309" stroke="#ffffff" stroke-width="0.18"/>`;

  /* 左侧纵向尺寸链：0 —38.6667— 42.6667 —60 */
  const leftChain = vChain(-4.2, [0, "38.6667", "42.6667", 60], [
    { y0: 0, y1: "38.6667", label: "38.6667", color: "#1d4ed8", size: 1.85, labelX: -6.0 },
    { y0: "38.6667", y1: "42.6667", label: "4.0000", color: "#b45309", size: 1.7, labelX: -6.0 },
    { y0: "42.6667", y1: 60, label: "17.3333", color: "#2563eb", size: 1.7, labelX: -6.0 },
  ]);

  /* 底部横向尺寸链：0 —66.5— 70.5 —90 */
  const bottomChain = hChain(63.5, [0, "66.5000", "70.5000", 90], [
    { x0: 0, x1: "66.5000", label: "66.5000", color: "#1d4ed8", size: 1.85 },
    { x0: "66.5000", x1: "70.5000", label: "4.0000", color: "#b45309", size: 1.5, labelY: 61.55 },
    { x0: "70.5000", x1: 90, label: "19.5000", color: "#0f766e", size: 1.8 },
  ]);

  /* 底部横坐标刻度值（显式标出 66.5000 / 70.5000；相邻两值向两侧让开） */
  const xTicks = [
    { x: 0, tx: 0, label: "0.0000", anchor: "middle" },
    { x: 66.5, tx: 65.85, label: "66.5000", anchor: "end" },
    { x: 70.5, tx: 71.15, label: "70.5000", anchor: "start" },
    { x: 90, tx: 90, label: "90.0000", anchor: "middle" },
  ].map((t) => text(t.tx, 67.7, t.label, {
    size: 1.5, fill: "#5b6472", weight: 600, mono: true, anchor: t.anchor,
  })).join("\n  ");

  const axisCaptions = `
  ${text(45, 67.7, "横坐标 x（单位）", { size: 1.3, fill: "#9aa3b2", anchor: "middle" })}
  ${text(-11.9, 30, "纵坐标 y（单位）", { size: 1.3, fill: "#9aa3b2", rotate: -90 })}`;

  const titles = `
  ${text(40, -7.7, "展板三块与两条 4.0000 缝位布局图", { size: 3.1, fill: "#111827", weight: 800 })}
  ${text(40, -4.4, "展板 90.0000 × 60.0000 ＝ 5400.0000 ｜ 权重 6 : 3 : 3 ｜ 缝只出现在块与块相接处，外框边仍然贴框", {
    size: 1.5, fill: "#4b5563", weight: 500,
  })}
  ${text(45, 72.9, "面积核对：2571.3333 + 1152.6667 + 1170.0000 = 4894.0000；横缝 266.0000 + 竖缝 240.0000 = 506.0000；4894.0000 + 506.0000 = 5400.0000", {
    size: 1.32, fill: "#6b7280",
  })}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="1020" viewBox="0 0 1300 1020"
  style="display:block;max-width:100%;height:auto" role="img"
  aria-label="90 乘 60 展板上三块（权重 6、3、3）与两条宽 4.0000 的缝的精确布局">
  <rect width="1300" height="1020" fill="#ffffff"/>
  <g transform="translate(170 120) scale(12)" font-family="${FONT_SANS}">
  ${defs}
  <!-- 展板底 -->
  <rect data-board="90x60" x="0" y="0" width="90" height="60" fill="#fcfbf6"/>
  <!-- 两条缝（先画，块压在其上） -->
  ${seamRects}
  <!-- 三个块 -->
  ${blockRects}
  <!-- 外框 -->
  <rect data-frame="outer" x="0" y="0" width="90" height="60" fill="none" stroke="#111827" stroke-width="0.34"/>
  ${blockLabels}
  ${seamLabels}
  <!-- 尺寸标注 -->
  ${leftChain}
  ${bottomChain}
  ${xTicks}
  ${axisCaptions}
  ${titles}
  </g>
</svg>
`;
}

/* ------------------------------------------------------------------ */
/* 4. HTML 页面                                                        */
/* ------------------------------------------------------------------ */

export function buildHTML(svg, checks) {
  const rows = SPEC.blocks.map((b) => `
      <tr>
        <td class="name"><span class="dot" style="background:linear-gradient(${b.fill[0]},${b.fill[1]})"></span>${b.name}（权重 ${b.weight}）</td>
        <td class="num range">(${b.x}, ${b.y}) → (${Number(b.x) + Number(b.width)}, ${Number(b.y) + Number(b.height)})</td>
        <td class="num">${b.width} × ${b.height}</td>
        <td class="num">${b.area}</td>
      </tr>`).join("");
  const seamRows = SPEC.seams.map((s) => `
      <tr>
        <td class="name"><span class="dot seam"></span>${s.name}</td>
        <td class="num range">(${s.x}, ${s.y}) → (${Number(s.x) + Number(s.width)}, ${Number(s.y) + Number(s.height)})</td>
        <td class="num">${s.width} × ${s.height}</td>
        <td class="num">${s.area}</td>
      </tr>`).join("");
  const checkItems = checks.map((c) => `
        <li class="${c.pass ? "ok" : "bad"}"><span class="mark">${c.pass ? "✓" : "✗"}</span>
          <span>${c.name} <code>= ${c.actual}</code>${c.pass ? "" : `（期望 ${c.expected}）`}</span></li>`).join("\n");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>缝板布局图 · 90.0000 × 60.0000 · 权重 6:3:3 · 缝 4.0000</title>
<style>
  :root { --ink:#111827; --muted:#5b6472; --line:#e5e7eb; --bg:#f3f4f6; --card:#ffffff; --accent:#1d4ed8; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink);
    font-family:"Noto Sans SC","Source Han Sans SC","Microsoft YaHei","PingFang SC","WenQuanYi Zen Hei",system-ui,sans-serif;
    line-height:1.65; }
  main { max-width:1180px; margin:0 auto; padding:32px 24px 56px; }
  header h1 { font-size:28px; margin:0 0 8px; letter-spacing:.5px; }
  header p { margin:0 0 20px; color:var(--muted); font-size:15px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px;
    box-shadow:0 10px 30px rgba(17,24,39,.08); padding:18px; margin-bottom:24px; }
  .figure { overflow-x:auto; }
  .figure svg { width:100%; min-width:760px; height:auto; }
  .grid { display:grid; grid-template-columns:1.15fr 1fr; gap:24px; align-items:start; }
  @media (max-width:1080px){ .grid { grid-template-columns:1fr; } }
  h2 { font-size:19px; margin:4px 0 12px; }
  .table-wrap { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:14px; }
  th,td { text-align:left; padding:9px 10px; border-bottom:1px solid var(--line); vertical-align:middle; }
  th { font-size:13px; color:var(--muted); font-weight:600; white-space:nowrap; }
  td.name { white-space:nowrap; font-weight:600; }
  td.num, th.num { font-family:"DejaVu Sans Mono",Consolas,monospace; font-size:13px; white-space:nowrap; }
  td.range { white-space:normal; word-break:break-word; }
  .dot { display:inline-block; width:14px; height:14px; border-radius:4px; margin-right:8px; vertical-align:-2px; }
  .dot.seam { background:repeating-linear-gradient(45deg,#fdeecd 0 4px,#e2a64a 4px 7px); border:1px solid #c98a2b; }
  ul.checks { list-style:none; margin:0; padding:0; font-size:14px; }
  ul.checks li { display:flex; gap:9px; padding:7px 0; border-bottom:1px dashed var(--line); }
  ul.checks li:last-child { border-bottom:none; }
  .mark { flex:none; width:20px; height:20px; border-radius:50%; color:#fff; font-size:12px;
    display:inline-flex; align-items:center; justify-content:center; margin-top:3px; }
  .ok .mark { background:#15803d; }
  .bad .mark { background:#b91c1c; }
  code { font-family:"DejaVu Sans Mono",Consolas,monospace; background:#f1f5f9; padding:1px 6px; border-radius:5px; font-size:12.5px; }
  .note { font-size:13px; color:var(--muted); margin-top:12px; }
  footer { color:var(--muted); font-size:13px; text-align:center; margin-top:8px; }
  .tag { display:inline-block; background:#eef2ff; color:#3730a3; border-radius:999px; padding:2px 12px; font-size:12.5px; margin-right:6px; }
</style>
</head>
<body>
<main>
  <header>
    <h1>缝板布局图 · 三块与两条缝</h1>
    <p>
      <span class="tag">展板 90.0000 × 60.0000 = 5400.0000</span>
      <span class="tag">权重 6 : 3 : 3</span>
      <span class="tag">缝宽 4.0000</span>
      <span class="tag">外框贴边 · 缝只在块间</span>
    </p>
  </header>

  <section class="card figure" aria-label="缝板布局矢量图">
${svg}
  </section>

  <div class="grid">
    <section class="card">
      <h2>几何明细（坐标原点在左上角，y 向下）</h2>
      <div class="table-wrap">
      <table>
        <thead><tr><th>对象</th><th>范围 (x, y) → (x₂, y₂)</th><th>宽 × 高</th><th>面积</th></tr></thead>
        <tbody>
${rows}
${seamRows}
        </tbody>
      </table>
      </div>
      <p class="note">
        横缝 266.0000 + 竖缝 240.0000 = 506.0000；三块面积合计 4894.0000；4894.0000 + 506.0000 = 5400.0000。
        两条缝在 (66.5000, 38.6667) 一带相接，横缝止于 x=66.5000，竖缝自 y=0 贯穿至 y=60.0000，面积互不重叠。
      </p>
    </section>

    <section class="card">
      <h2>任务书恒等式复核（${checks.filter((c) => c.pass).length}/${checks.length} 通过）</h2>
      <ul class="checks">
${checkItems}
      </ul>
    </section>
  </div>

  <footer>
    由 <code>node scripts/seam-board.mjs</code> 依据给定坐标生成；<code>node scripts/verify-seam-board.mjs</code> 可独立校验 SVG 中的坐标与标注。
  </footer>
</main>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* 5. 主流程                                                           */
/* ------------------------------------------------------------------ */

function main() {
  const checks = runChecks();
  const failed = checks.filter((c) => !c.pass);
  if (failed.length) {
    console.error("几何校验失败：");
    for (const c of failed) console.error(`  ✗ ${c.name}（实际 ${c.actual}，期望 ${c.expected}）`);
    process.exit(1);
  }

  const svg = buildSVG();
  const html = buildHTML(svg, checks);
  const manifest = {
    generatedAt: new Date().toISOString(),
    spec: SPEC,
    checks,
    artifacts: ["seam-board.svg", "seam-board.html", "seam-board.geometry.json"],
  };

  writeFileSync(join(ROOT, "seam-board.svg"), svg, "utf8");
  writeFileSync(join(ROOT, "seam-board.html"), html, "utf8");
  writeFileSync(join(ROOT, "index.html"), html, "utf8");
  writeFileSync(join(ROOT, "seam-board.geometry.json"), JSON.stringify(manifest, null, 2), "utf8");

  console.log(`✓ ${checks.length} 项恒等式全部通过`);
  console.log("✓ 写出 seam-board.svg");
  console.log("✓ 写出 seam-board.html / index.html");
  console.log("✓ 写出 seam-board.geometry.json");
}

// 仅在直接运行本脚本时生成产物；被 verify-seam-board.mjs 导入时不执行。
if (process.argv[1] && /(^|\/)seam-board\.mjs$/.test(process.argv[1])) main();
