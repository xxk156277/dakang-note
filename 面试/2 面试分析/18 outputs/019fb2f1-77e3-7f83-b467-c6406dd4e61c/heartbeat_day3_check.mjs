import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const workbookPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(workbookPath));

const detail = await workbook.inspect({
  kind: "table",
  range: "答题明细!A112:Q133",
  include: "values,formulas",
  tableMaxRows: 22,
  tableMaxCols: 17,
  maxChars: 24000,
});
console.log(detail.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "heartbeat formula error scan",
});
console.log(errors.ndjson);
