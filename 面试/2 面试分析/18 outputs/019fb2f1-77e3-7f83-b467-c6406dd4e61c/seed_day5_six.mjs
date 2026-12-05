import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A46:Q56",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A35:Q56", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day5出题前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

const questions = [
  [46, "请求与缓存竞速：Promise.race、微任务与定时器输出（顺延）", "字节高频", "中等"],
  [49, "链式累加变式：add(1)(2, 3).sumOf()", "个人字节原题", "基础"],
  [50, "函数组合 compose：从右向左执行", "字节高频", "中等"],
  [52, "反转链表 II 变式：一次扫描原地反转指定区间", "字节中确认度", "中等"],
  [53, "买卖股票的最佳时机", "字节中确认度", "基础"],
  [54, "有效的括号", "字节中确认度", "基础"],
];

for (const [row, title, source, difficulty] of questions) {
  detail.getRange(`E${row}:G${row}`).values = [[title, source, difficulty]];
}

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A46:G56",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 7,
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

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A35:Q56", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day5出题后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
