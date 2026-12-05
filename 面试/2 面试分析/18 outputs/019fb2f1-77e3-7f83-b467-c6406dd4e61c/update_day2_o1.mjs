import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H13:M13",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-O1更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H13").values = [["start request end data catch p1 qm callback p2；不确定 return 'fallback' 的处理"]];
detail.getRange("J13").values = [["有思路但是有错"]];
detail.getRange("L13").values = [["漏掉同步执行的 finally 和其创建的 finally-micro；未明确异步函数以 fallback 兑现并触发外层 then"]];
detail.getRange("M13").values = [["catch 的 return 先经过 finally；finally 不覆盖完成值时，async 函数以 fallback fulfilled，随后外层 then 输出 fallback"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H13:M13",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3500,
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
await fs.writeFile(`${outputDir}/答题明细-Day2-O1更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
