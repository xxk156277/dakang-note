import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;

await fs.mkdir(outputDir, { recursive: true });

const workbook = Workbook.create();
const dashboard = workbook.worksheets.add("总览");
const daily = workbook.worksheets.add("每日汇总");
const detail = workbook.worksheets.add("答题明细");
const rules = workbook.worksheets.add("评级规则");
const pool = workbook.worksheets.add("题库计划");

const navy = "#16324F";
const blue = "#2F75B5";
const lightBlue = "#DCEAF7";
const pale = "#F4F7FA";
const green = "#D9EAD3";
const yellow = "#FFF2CC";
const orange = "#FCE5CD";
const red = "#F4CCCC";
const gray = "#667085";

for (const sheet of [dashboard, daily, detail, rules, pool]) {
  sheet.showGridLines = false;
}

// 评级规则
rules.getRange("A1:D5").values = [
  ["评级", "分值", "判定标准", "建议动作"],
  ["完全不会没思路", 0, "无法给出有效切入点或核心模型", "2天后变式复测"],
  ["有想法没具体思路", 1, "能识别方向，但无法形成步骤、数据结构或伪代码", "2–3天后变式复测"],
  ["有思路但是有错", 2, "主体方案成立，但代码、边界、复杂度或输出存在错误", "4天后复测"],
  ["正确通过", 3, "主体正确，关键边界可解释，能完成最小测试和复杂度分析", "7–10天后抽检"],
];
rules.getRange("A1:D1").format = { fill: navy, font: { bold: true, color: "#FFFFFF" } };
rules.getRange("A2:D5").format = { wrapText: true, verticalAlignment: "center" };
rules.getRange("A1:D5").format.borders = { preset: "inside", style: "thin", color: "#D0D5DD" };
rules.getRange("A2:A2").format.fill = red;
rules.getRange("A3:A3").format.fill = orange;
rules.getRange("A4:A4").format.fill = yellow;
rules.getRange("A5:A5").format.fill = green;
rules.getRange("A1:A5").format.columnWidth = 22;
rules.getRange("B1:B5").format.columnWidth = 9;
rules.getRange("C1:C5").format.columnWidth = 48;
rules.getRange("D1:D5").format.columnWidth = 24;
rules.freezePanes.freezeRows(1);
rules.tables.add("A1:D5", true, "RatingRulesTable");

// 题库计划
pool.getRange("A1:D18").values = [
  ["类别", "题目池", "来源等级", "训练要求"],
  ["输出题", "Promise 链式调用", "个人薄弱项/高频", "写同步输出、初始队列、动态入队"],
  ["输出题", "async/await + catch/finally", "个人薄弱项/高频", "标记每次 async continuation"],
  ["输出题", "setTimeout + Promise + queueMicrotask", "前端高频", "每个宏任务后清空微任务"],
  ["输出题", "this / 原型链 / new", "字节高确认度", "先判断调用位置与返回对象"],
  ["前端手撕", "Promise 并发调度器", "个人亲历字节原题", "补同步抛错、非 Promise 返回"],
  ["前端手撕", "链式累加 add().sumOf()", "个人亲历字节原题", "10分钟内完成并测试"],
  ["前端手撕", "useDidUpdate", "个人亲历字节原题", "说明首次跳过和依赖变化"],
  ["前端手撕", "Promise.all", "字节高确认度", "保持顺序、空数组、快速失败"],
  ["前端手撕", "LRU", "字节高确认度", "get/put O(1)"],
  ["前端手撕", "数组扁平化 / 指定深度", "字节高确认度", "递归与迭代至少一种"],
  ["前端手撕", "函数组合 compose", "字节高确认度", "处理空函数与参数方向"],
  ["前端手撕", "发布订阅", "字节高确认度", "on/off/emit/once"],
  ["算法", "大数相加", "字节高确认度", "字符串逐位计算"],
  ["算法", "合并两个有序数组", "字节中确认度", "原地从后向前"],
  ["算法", "二叉树之字形层序遍历", "字节中确认度", "队列 + 层方向"],
  ["算法", "反转链表 / 区间反转", "字节中确认度", "206 → 92 → K组"],
  ["算法", "三数之和 / 最大子数组 / 字符串解码", "多公司高频", "模型识别、边界与复杂度"],
];
pool.getRange("A1:D1").format = { fill: navy, font: { bold: true, color: "#FFFFFF" } };
pool.getRange("A2:D18").format = { wrapText: true, verticalAlignment: "center" };
pool.getRange("A1:D18").format.borders = { preset: "inside", style: "thin", color: "#E4E7EC" };
pool.getRange("A1:A18").format.columnWidth = 16;
pool.getRange("B1:B18").format.columnWidth = 36;
pool.getRange("C1:C18").format.columnWidth = 24;
pool.getRange("D1:D18").format.columnWidth = 38;
pool.freezePanes.freezeRows(1);
pool.tables.add("A1:D18", true, "QuestionPoolTable");

// 答题明细预留 30 天 x 11 题
const detailHeaders = [
  "日期", "Day", "当日题号", "类别", "题目", "来源/确认度", "难度", "用户答案摘要",
  "用时(分钟)", "首次评级", "首次得分", "主要错误", "修正要点", "复测日期", "复测答案摘要", "复测评级", "最佳得分",
];
const startDate = new Date("2026-08-01T00:00:00+08:00");
const slots = [
  ["O1", "输出题"], ["O2", "输出题"], ["O3", "输出题"],
  ["F1", "前端手撕"], ["F2", "前端手撕"], ["F3", "前端手撕"],
  ["A1", "算法"], ["A2", "算法"], ["A3", "算法"], ["A4", "算法"], ["A5", "算法"],
];
const detailRows = [];
for (let day = 1; day <= 30; day += 1) {
  const date = new Date(startDate.getTime() + (day - 1) * 86400000);
  for (const [slot, category] of slots) {
    detailRows.push([date, `Day ${day}`, slot, category, "", "", "", "", null, "", null, "", "", null, "", "", null]);
  }
}
detail.getRange("A1:Q1").values = [detailHeaders];
detail.getRange("A2:Q331").values = detailRows;
detail.getRange("K2").formulas = [["=IF(J2=\"\",\"\",VLOOKUP(J2,'评级规则'!$A$2:$B$5,2,FALSE))"]];
detail.getRange("K2:K331").fillDown();
detail.getRange("Q2").formulas = [["=IF(AND(K2=\"\",P2=\"\"),\"\",MAX(IF(K2=\"\",0,K2),IF(P2=\"\",0,VLOOKUP(P2,'评级规则'!$A$2:$B$5,2,FALSE))))"]];
detail.getRange("Q2:Q331").fillDown();
detail.getRange("A1:Q1").format = { fill: navy, font: { bold: true, color: "#FFFFFF" }, wrapText: true };
detail.getRange("A2:Q331").format.verticalAlignment = "center";
detail.getRange("A2:A331").format.numberFormat = "yyyy-mm-dd";
detail.getRange("N2:N331").format.numberFormat = "yyyy-mm-dd";
detail.getRange("E2:H331").format.wrapText = true;
detail.getRange("L2:O331").format.wrapText = true;
detail.getRange("A1:Q331").format.borders = { preset: "inside", style: "thin", color: "#EAECF0" };
detail.getRange("A1:A331").format.columnWidth = 13;
detail.getRange("B1:B331").format.columnWidth = 10;
detail.getRange("C1:D331").format.columnWidth = 12;
detail.getRange("E1:E331").format.columnWidth = 42;
detail.getRange("F1:G331").format.columnWidth = 18;
detail.getRange("H1:H331").format.columnWidth = 42;
detail.getRange("I1:K331").format.columnWidth = 14;
detail.getRange("L1:M331").format.columnWidth = 32;
detail.getRange("N1:N331").format.columnWidth = 13;
detail.getRange("O1:O331").format.columnWidth = 36;
detail.getRange("P1:Q331").format.columnWidth = 16;
detail.getRange("J2:J331").dataValidation = { rule: { type: "list", formula1: "'评级规则'!$A$2:$A$5" } };
detail.getRange("P2:P331").dataValidation = { rule: { type: "list", formula1: "'评级规则'!$A$2:$A$5" } };
detail.getRange("G2:G331").dataValidation = { rule: { type: "list", values: ["基础", "中等", "字节综合"] } };
detail.getRange("I2:I331").dataValidation = { rule: { type: "whole", operator: "between", formula1: 0, formula2: 180 } };
for (const [text, fill] of [
  ["完全不会没思路", red],
  ["有想法没具体思路", orange],
  ["有思路但是有错", yellow],
  ["正确通过", green],
]) {
  detail.getRange("J2:J331").conditionalFormats.add("containsText", { text, format: { fill } });
  detail.getRange("P2:P331").conditionalFormats.add("containsText", { text, format: { fill } });
}
detail.freezePanes.freezeRows(1);
detail.freezePanes.freezeColumns(4);
detail.tables.add("A1:Q331", true, "AnswerDetailTable");

// 每日汇总
const dailyHeaders = ["日期", "Day", "计划题数", "已答题", "完成率", "总得分", "正确通过数", "正确率", "完全不会", "有想法", "有思路有错", "当日备注"];
const dailyRows = [];
for (let day = 1; day <= 30; day += 1) {
  const date = new Date(startDate.getTime() + (day - 1) * 86400000);
  dailyRows.push([date, `Day ${day}`, 11, null, null, null, null, null, null, null, null, ""]);
}
daily.getRange("A1:L1").values = [dailyHeaders];
daily.getRange("A2:L31").values = dailyRows;
daily.getRange("D2").formulas = [["=COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"完全不会没思路\")+COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"有想法没具体思路\")+COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"有思路但是有错\")+COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"正确通过\")"]];
daily.getRange("D2:D31").fillDown();
daily.getRange("E2").formulas = [["=IFERROR(D2/C2,0)"]];
daily.getRange("E2:E31").fillDown();
daily.getRange("F2").formulas = [["=SUMIFS('答题明细'!$K$2:$K$331,'答题明细'!$A$2:$A$331,A2)"]];
daily.getRange("F2:F31").fillDown();
daily.getRange("G2").formulas = [["=COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"正确通过\")"]];
daily.getRange("G2:G31").fillDown();
daily.getRange("H2").formulas = [["=IFERROR(G2/D2,0)"]];
daily.getRange("H2:H31").fillDown();
daily.getRange("I2").formulas = [["=COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"完全不会没思路\")"]];
daily.getRange("I2:I31").fillDown();
daily.getRange("J2").formulas = [["=COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"有想法没具体思路\")"]];
daily.getRange("J2:J31").fillDown();
daily.getRange("K2").formulas = [["=COUNTIFS('答题明细'!$A$2:$A$331,A2,'答题明细'!$J$2:$J$331,\"有思路但是有错\")"]];
daily.getRange("K2:K31").fillDown();
daily.getRange("A1:L1").format = { fill: navy, font: { bold: true, color: "#FFFFFF" } };
daily.getRange("A2:A31").format.numberFormat = "yyyy-mm-dd";
daily.getRange("E2:E31").format.numberFormat = "0%";
daily.getRange("H2:H31").format.numberFormat = "0%";
daily.getRange("A1:L31").format.borders = { preset: "inside", style: "thin", color: "#E4E7EC" };
daily.getRange("A1:B31").format.columnWidth = 13;
daily.getRange("C1:K31").format.columnWidth = 13;
daily.getRange("L1:L31").format.columnWidth = 34;
daily.getRange("L2:L31").format.wrapText = true;
daily.getRange("E2:E31").conditionalFormats.add("colorScale", { colors: [red, yellow, green], thresholds: ["min", "50%", "max"] });
daily.getRange("H2:H31").conditionalFormats.add("colorScale", { colors: [red, yellow, green], thresholds: ["min", "50%", "max"] });
daily.freezePanes.freezeRows(1);
daily.tables.add("A1:L31", true, "DailySummaryTable");

// 总览
dashboard.mergeCells("A1:H1");
dashboard.getRange("A1").values = [["字节前端手撕｜30 天个人能力记录"]];
dashboard.getRange("A1:H1").format = { fill: navy, font: { bold: true, color: "#FFFFFF", size: 18 }, horizontalAlignment: "center", verticalAlignment: "center" };
dashboard.getRange("A1:H1").format.rowHeight = 34;
dashboard.getRange("A3:H3").values = [["已答题", null, "正确通过", null, "首次正确率", null, "完成天数", null]];
dashboard.getRange("A5:H5").values = [["平均得分率", null, "完全不会", null, "有思路有错", null, "复测通过", null]];
dashboard.getRange("B3").formulas = [["=SUM('每日汇总'!D2:D31)"]];
dashboard.getRange("D3").formulas = [["=SUM('每日汇总'!G2:G31)"]];
dashboard.getRange("F3").formulas = [["=IF(B3=0,0,D3/B3)"]];
dashboard.getRange("H3").formulas = [["=COUNTIF('每日汇总'!E2:E31,1)"]];
dashboard.getRange("B5").formulas = [["=IF(B3=0,0,SUM('每日汇总'!F2:F31)/(B3*3))"]];
dashboard.getRange("D5").formulas = [["=COUNTIF('答题明细'!J2:J331,\"完全不会没思路\")"]];
dashboard.getRange("F5").formulas = [["=COUNTIF('答题明细'!J2:J331,\"有思路但是有错\")"]];
dashboard.getRange("H5").formulas = [["=COUNTIF('答题明细'!P2:P331,\"正确通过\")"]];
dashboard.getRange("A3:H5").format.borders = { preset: "all", style: "thin", color: "#D0D5DD" };
for (const cell of ["A3", "C3", "E3", "G3", "A5", "C5", "E5", "G5"]) {
  dashboard.getRange(cell).format = { fill: lightBlue, font: { bold: true, color: navy }, horizontalAlignment: "center" };
}
for (const cell of ["B3", "D3", "F3", "H3", "B5", "D5", "F5", "H5"]) {
  dashboard.getRange(cell).format = { fill: "#FFFFFF", font: { bold: true, color: blue, size: 14 }, horizontalAlignment: "center" };
}
dashboard.getRange("F3").format.numberFormat = "0%";
dashboard.getRange("B5").format.numberFormat = "0%";
dashboard.mergeCells("A7:H7");
dashboard.getRange("A7").values = [["每日首次正确率趋势"]];
dashboard.getRange("A7:H7").format = { fill: pale, font: { bold: true, color: navy }, horizontalAlignment: "left" };
dashboard.getRange("J1:K1").values = [["日期", "首次正确率"]];
const helperRows = [];
for (let i = 0; i < 30; i += 1) {
  const date = new Date(startDate.getTime() + i * 86400000);
  helperRows.push([`${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`, null]);
}
dashboard.getRange("J2:K31").values = helperRows;
dashboard.getRange("K2").formulas = [["='每日汇总'!H2"]];
dashboard.getRange("K2:K31").fillDown();
dashboard.getRange("K2:K31").format.numberFormat = "0%";
const chart = dashboard.charts.add("line", { chartType: "line", title: "30 天首次正确率", hasLegend: false });
const series = chart.series.add("首次正确率");
series.categoryFormula = "'总览'!$J$2:$J$31";
series.formula = "'总览'!$K$2:$K$31";
series.fill = blue;
chart.setPosition("A8", "H24");
chart.title = "30 天首次正确率";
chart.hasLegend = false;
chart.xAxis = { axisType: "textAxis", textStyle: { fontSize: 9 } };
chart.yAxis = { numberFormatCode: "0%", min: 0, max: 1 };
dashboard.getRange("A26:H28").merge();
dashboard.getRange("A26").values = [["评级不是对答案的熟悉度，而是现场独立手撕能力。首次评级保留真实基线，复测评级记录训练后的提升。"]];
dashboard.getRange("A26:H28").format = { fill: pale, font: { color: gray }, wrapText: true, verticalAlignment: "center" };
dashboard.getRange("A1:H28").format.columnWidth = 14;
dashboard.getRange("J1:K31").format.columnWidth = 13;

const inspect = await workbook.inspect({
  kind: "table",
  range: "总览!A1:K31",
  include: "values,formulas",
  tableMaxRows: 31,
  tableMaxCols: 11,
  maxChars: 8000,
});
console.log(inspect.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const preview = await workbook.render({ sheetName: "总览", range: "A1:K31", scale: 1.3, format: "png" });
await fs.writeFile(`${outputDir}/字节手撕训练记录-总览预览.png`, new Uint8Array(await preview.arrayBuffer()));
const detailPreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q15", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/字节手撕训练记录-明细预览.png`, new Uint8Array(await detailPreview.arrayBuffer()));
const dailyPreview = await workbook.render({ sheetName: "每日汇总", range: "A1:L31", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/字节手撕训练记录-每日汇总预览.png`, new Uint8Array(await dailyPreview.arrayBuffer()));
const rulesPreview = await workbook.render({ sheetName: "评级规则", range: "A1:D5", scale: 1.2, format: "png" });
await fs.writeFile(`${outputDir}/字节手撕训练记录-评级规则预览.png`, new Uint8Array(await rulesPreview.arrayBuffer()));
const poolPreview = await workbook.render({ sheetName: "题库计划", range: "A1:D18", scale: 1.1, format: "png" });
await fs.writeFile(`${outputDir}/字节手撕训练记录-题库计划预览.png`, new Uint8Array(await poolPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(`SAVED ${outputPath}`);
