import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A91:Q91",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A6更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 使用当日备用行记录第六道额外算法题。
detail.getRange("C91:D91").values = [["A6", "算法"]];
detail.getRange("E91:M91").values = [[
  "在排序数组中查找元素的第一个和最后一个位置",
  "Hot 100",
  "中等",
  "LeetCode 34：有思路并写出代码，但二分循环边界有误",
  null,
  "有思路但是有错",
  2,
  "while 条件缺少等号，可能漏掉最后一个候选位置",
  "统一明确闭区间不变量并使用 left<=right；4 天后复测空数组、单元素和重复元素边界",
]];
detail.getRange("Q91").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A91:Q91",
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
await fs.writeFile(`${outputDir}/答题明细-Day9-A6更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
