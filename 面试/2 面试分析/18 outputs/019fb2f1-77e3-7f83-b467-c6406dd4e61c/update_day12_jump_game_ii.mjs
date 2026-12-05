import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A130:Q130",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A123:Q133", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day12-A2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("E130:M130").values = [[
  "跳跃游戏 II",
  "Hot 100",
  "中等",
  "LeetCode 45：主体思路已写出，但空数组和遍历终点边界处理错误",
  null,
  "有思路但是有错",
  2,
  "未提前处理空输入；循环遍历到最后一个位置，可能在已经到达终点后多计一次跳跃",
  "处理空输入，并将循环限制为 i<nums.length-1；4 天后复测单元素和短数组边界",
]];
detail.getRange("Q130").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A130:Q130",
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
await fs.writeFile(`${outputDir}/答题明细-Day12-A2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
