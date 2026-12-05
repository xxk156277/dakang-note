import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A123:Q133",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 9000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A123:Q133", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day12剩余题更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

const questions = [
  [123, "async/await、catch、finally 与微任务输出（顺延复测）", "字节高频", "中等"],
  [126, "Scheduler 变式：同步异常后仍保持并发与 FIFO（顺延复测）", "个人字节原题", "中等"],
  [127, "链式累加变式：独立调用链与空参数（顺延复测）", "个人字节原题", "基础"],
  [131, "字符串解码变式：多位次数与相邻编码（顺延复测）", "字节中确认度", "中等"],
];

for (const [row, title, source, difficulty] of questions) {
  detail.getRange(`E${row}:G${row}`).values = [[title, source, difficulty]];
}

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A123:G133",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 7,
  maxChars: 8000,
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
await fs.writeFile(`${outputDir}/答题明细-Day12剩余题更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
