import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "M30:Q30",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 5,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-A1即时修正前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("M30").values = [["节点值已修正；仍需为空树提前返回，并将 res 初始化为 []，避免根节点在初始化和第一轮循环中重复记录"]];
detail.getRange("N30").values = [[new Date("2026-08-03T00:00:00+08:00")]];
detail.getRange("O30").values = [["第三次即时修正：改为 root.val；但 res=[[root.val]] 仍与第一轮循环重复记录根节点，且缺少空树处理"]];
detail.getRange("P30").values = [["有思路但是有错"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!J30:Q30",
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
await fs.writeFile(`${outputDir}/答题明细-Day3-A1即时修正后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
