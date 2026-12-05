import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A24:Q34",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A13:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

const questions = [
  [24, "请求与缓存竞速：Promise.race、微任务与定时器输出", "字节高频", "中等"],
  [27, "数组扁平化：支持指定深度", "字节高频", "中等"],
  [28, "EventEmitter：on/off/once/emit", "字节高频", "中等"],
  [30, "二叉树之字形层序遍历", "字节中确认度", "中等"],
  [31, "反转链表 II：反转指定区间", "字节中确认度", "中等"],
  [32, "三数之和", "字节中确认度", "中等"],
];

for (const [row, title, source, difficulty] of questions) {
  detail.getRange(`E${row}:G${row}`).values = [[title, source, difficulty]];
}

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A24:G34",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 7,
  maxChars: 5000,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A13:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
