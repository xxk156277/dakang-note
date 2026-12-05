import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A53:Q53",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A46:Q56", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day5股票更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 补写此前已出题但尚未作答的首次结果。
detail.getRange("H53:M53").values = [[
  "LeetCode 121：用户于 2026-08-12 自报一次提交通过",
  null,
  "正确通过",
  3,
  null,
  "一次通过；后续按 7–10 天抽检",
]];
detail.getRange("Q53").values = [[3]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A53:Q53",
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

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A46:Q56", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day5股票更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
