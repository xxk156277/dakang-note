import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A99:Q99",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A4更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// O(n) 版本正确，但未完成题目要求的 O(log n) 二分实现。
detail.getRange("E99:M99").values = [[
  "寻找旋转排序数组中的最小值",
  "个人自主练习",
  "中等",
  "LeetCode 153：O(n) 一次通过；O(log n) 有思路但未写出",
  null,
  "有思路但是有错",
  2,
  "线性扫描结果正确，但未达到题目要求的 O(log n) 时间复杂度",
  "4 天后复测，要求独立完成二分实现并验证未旋转、最小值在两端等边界",
]];
detail.getRange("Q99").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A99:Q99",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 7000,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A4更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
