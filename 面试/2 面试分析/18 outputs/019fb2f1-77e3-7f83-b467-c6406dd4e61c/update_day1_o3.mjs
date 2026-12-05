import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("H4").values = [["第一行：2 undefined false；第二行：4 6 true"]];
detail.getRange("J4").values = [["正确通过"]];
detail.getRange("L4").values = [[""]];
detail.getRange("M4").values = [["显式返回对象与普通值的 new 规则判断正确"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!C4:M4",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 11,
  maxChars: 2500,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
