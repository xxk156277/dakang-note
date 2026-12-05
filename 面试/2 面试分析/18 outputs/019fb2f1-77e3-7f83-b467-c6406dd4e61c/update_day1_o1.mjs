import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("H2").values = [["输出顺序：1 8 2 5 7 3 6 4"]];
detail.getRange("J2").values = [["正确通过"]];
detail.getRange("L2").values = [[""]];
detail.getRange("M2").values = [["输出顺序正确"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!C1:M2",
  include: "values,formulas",
  tableMaxRows: 2,
  tableMaxCols: 11,
  maxChars: 3000,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
