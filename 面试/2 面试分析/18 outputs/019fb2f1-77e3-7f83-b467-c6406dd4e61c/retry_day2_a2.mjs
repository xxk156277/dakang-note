import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "M20:Q20",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 5,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-A2修正前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("M20").values = [["Map 与双向链表状态同步已修正；标准淘汰、更新已有键和容量为1的边界均通过"]];
detail.getRange("N20").values = [[new Date("2026-08-02T00:00:00+08:00")]];
detail.getRange("O20").values = [["统一 addHead；新增节点正确写入 Map；仅 size>capacity 时淘汰；更新和访问后移到头部"]];
detail.getRange("P20").values = [["正确通过"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!J20:Q20",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 8,
  maxChars: 4500,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-A2修正后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
