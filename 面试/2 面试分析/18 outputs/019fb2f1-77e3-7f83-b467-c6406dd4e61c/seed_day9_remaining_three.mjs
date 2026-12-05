import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A90:Q100",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 12000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9剩余题更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 当日算法配额已由用户自主练习完成，这里只补齐剩余三题。
detail.getRange("E90:G90").values = [[
  "async/await、catch、finally 与微任务输出（顺延复测）",
  "字节高频",
  "中等",
]];

detail.getRange("C94:G94").values = [[
  "F1",
  "前端手撕",
  "Scheduler 变式：同步异常后仍保持并发与 FIFO（顺延复测）",
  "个人字节原题",
  "中等",
]];

detail.getRange("C95:G95").values = [[
  "F2",
  "前端手撕",
  "链式累加变式：add(1)(2, 3).sumOf()（顺延复测）",
  "个人字节原题",
  "基础",
]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A90:G100",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 7,
  maxChars: 9000,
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
await fs.writeFile(`${outputDir}/答题明细-Day9剩余题更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
