import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("H3").values = [["输出顺序：A D J E H F G I B C"]];
detail.getRange("J3").values = [["正确通过"]];
detail.getRange("L3").values = [[""]];
detail.getRange("M3").values = [["输出顺序正确"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!C2:M3",
  include: "values,formulas",
  tableMaxRows: 2,
  tableMaxCols: 11,
  maxChars: 3000,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
