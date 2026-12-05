import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const path = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));

const daily = await workbook.inspect({
  kind: "table",
  range: "每日汇总!A2:L3",
  include: "values,formulas",
  tableMaxRows: 2,
  tableMaxCols: 12,
  maxChars: 4000,
});
console.log(daily.ndjson);

const detail = await workbook.inspect({
  kind: "table",
  range: "答题明细!A13:Q21",
  include: "values,formulas",
  tableMaxRows: 9,
  tableMaxCols: 17,
  maxChars: 8500,
});
console.log(detail.ndjson);
