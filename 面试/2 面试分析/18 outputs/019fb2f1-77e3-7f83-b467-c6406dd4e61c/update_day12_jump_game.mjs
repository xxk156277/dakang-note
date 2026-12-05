import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A129:Q129",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A123:Q133", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day12-A1更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("E129:M129").values = [[
  "跳跃游戏",
  "Hot 100",
  "中等",
  "LeetCode 55：有思路且普通用例通过，但输入 [0] 返回错误",
  null,
  "有思路但是有错",
  2,
  "未处理单元素数组：起点已经是终点，[0] 应返回 true",
  "修正初始化或提前返回条件；4 天后复测单元素、起点为 0 和中途不可达边界",
]];
detail.getRange("Q129").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A129:Q129",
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

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A123:Q133", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day12-A1更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
