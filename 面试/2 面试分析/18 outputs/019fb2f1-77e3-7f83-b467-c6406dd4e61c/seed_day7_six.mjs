import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A68:Q78",
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A57:Q78", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day7出题前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

const questions = [
  [68, "请求与缓存竞速：Promise.race、微任务与定时器输出（顺延）", "字节高频", "中等"],
  [71, "Scheduler 变式：同步异常后仍保持并发与 FIFO（到期复测）", "个人字节原题", "中等"],
  [72, "链式累加变式：add(1)(2, 3).sumOf()（到期复测）", "个人字节原题", "基础"],
  [74, "每日温度变式：重复温度与连续下降（到期复测）", "Hot 100（个人面试原题）", "中等"],
  [75, "反转链表 II 变式：一次扫描原地反转指定区间（到期复测）", "字节中确认度", "中等"],
  [76, "二叉树之字形层序遍历变式：空树与单双节点层（到期复测）", "字节中确认度", "中等"],
];

for (const [row, title, source, difficulty] of questions) {
  detail.getRange(`E${row}:G${row}`).values = [[title, source, difficulty]];
}

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A68:G78",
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

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A57:Q78", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day7出题后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
