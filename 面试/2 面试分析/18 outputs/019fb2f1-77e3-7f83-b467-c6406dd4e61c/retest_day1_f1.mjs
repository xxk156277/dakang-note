import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("N5").values = [[new Date("2026-08-01T00:00:00+08:00")]];
detail.getRange("O5").values = [["已改为 resList[index] = value；计数归零后 resolve(resList)"]];
detail.getRange("P5").values = [["正确通过"]];
detail.getRange("M5").values = [["关键结果数组错误已修正；建议继续补强 resList 和 Promise 构造器的显式泛型"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!J5:Q5",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 8,
  maxChars: 2500,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
