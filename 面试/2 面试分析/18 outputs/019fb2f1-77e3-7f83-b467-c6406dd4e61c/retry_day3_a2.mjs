import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "M31:Q31",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 5,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-A2即时进展前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("M31").values = [["已形成定位、截断、反转、重连方案；需补 head 参数、index++、dummy 边界、正确保存 right.next 并返回新头"]];
detail.getRange("N31").values = [[new Date("2026-08-03T00:00:00+08:00")]];
detail.getRange("O31").values = [["第二次即时进展：reverse 返回新头和旧头；尝试定位区间后截断重连，但 node 未定义、index 未递增、右边界截断/连接错误"]];
detail.getRange("P31").values = [["有思路但是有错"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!J31:Q31",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 8,
  maxChars: 4600,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-A2即时进展后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
