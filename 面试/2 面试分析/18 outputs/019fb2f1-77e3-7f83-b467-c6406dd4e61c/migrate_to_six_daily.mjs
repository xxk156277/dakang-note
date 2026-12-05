import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const daily = workbook.worksheets.getItem("每日汇总");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "每日汇总",
  range: "A1:L5",
  include: "values,formulas",
  tableMaxRows: 5,
  tableMaxCols: 12,
  maxChars: 5000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({
  sheetName: "每日汇总",
  range: "A1:L31",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/每日汇总-六题制更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// Day 1 已完成 3 道输出题和 2 道前端手撕，到点即停；此后每天固定 6 题。
daily.getRange("C2").values = [[5]];
daily.getRange("C3:C31").values = Array.from({ length: 29 }, () => [6]);
daily.getRange("L2").values = [["题量调整日：已完成5题，到点即停；未答题不计为未完成"]];
daily.getRange("L3").values = [["启用六题制：1场景输出 + 2前端手撕 + 3算法；优先承接Day 1未答题"]];

const check = await workbook.inspect({
  kind: "table",
  range: "每日汇总!A1:L5",
  include: "values,formulas",
  tableMaxRows: 5,
  tableMaxCols: 12,
  maxChars: 5000,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({
  sheetName: "每日汇总",
  range: "A1:L31",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/每日汇总-六题制更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
