import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A13:Q23",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({
  sheetName: "答题明细",
  range: "A1:Q23",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-Day2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

const questions = [
  [13, "异步请求降级：async/await、finally 与事件循环输出", "字节高频", "中等"],
  [16, "useDidUpdate：只在依赖更新时执行 effect", "个人字节原题", "中等"],
  [17, "Scheduler：最多同时执行 2 个异步任务", "字节高频", "中等"],
  [19, "字符串形式大数相加", "字节高频", "基础"],
  [20, "LRU 缓存：get/put 均为 O(1)", "字节高频", "中等"],
  [21, "合并两个有序数组：原地从后向前", "字节中确认度", "基础"],
];

for (const [row, title, source, difficulty] of questions) {
  detail.getRange(`E${row}:G${row}`).values = [[title, source, difficulty]];
}

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A13:G23",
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

const afterPreview = await workbook.render({
  sheetName: "答题明细",
  range: "A1:Q23",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-Day2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
