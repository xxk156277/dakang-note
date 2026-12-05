import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A41:Q41",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 5000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({
  sheetName: "答题明细",
  range: "A35:Q45",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-Day4每日温度更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("E41:M41").values = [[
  "每日温度",
  "个人面试原题",
  "中等",
  "现场有想法，但未能形成可执行代码",
  null,
  "有想法没具体思路",
  1,
  "未将想法落成明确的数据结构、处理规则和完整代码",
  "复测时独立写出完整实现，并验证无更高温度、连续下降和重复温度边界",
]];
detail.getRange("Q41").values = [[1]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A41:Q41",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({
  sheetName: "答题明细",
  range: "A35:Q45",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-Day4每日温度更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
