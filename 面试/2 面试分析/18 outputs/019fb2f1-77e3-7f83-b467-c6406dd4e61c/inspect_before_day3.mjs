import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const path = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));

const recent = await workbook.inspect({
  kind: "table",
  range: "答题明细!A2:Q34",
  include: "values,formulas",
  tableMaxRows: 33,
  tableMaxCols: 17,
  tableMaxCellChars: 120,
  maxChars: 14000,
});
console.log(recent.ndjson);

const daily = await workbook.inspect({
  kind: "table",
  range: "每日汇总!A2:L4",
  include: "values,formulas",
  tableMaxRows: 3,
  tableMaxCols: 12,
  maxChars: 4000,
});
console.log(daily.ndjson);
