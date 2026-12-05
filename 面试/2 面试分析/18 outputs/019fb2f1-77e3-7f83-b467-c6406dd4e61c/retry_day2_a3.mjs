import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "M21:Q21",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 5,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-A3即时修正前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("M21").values = [["写指针、数组来源、循环边界和 nums2 剩余元素处理均已修正；样例与空数组边界通过"]];
detail.getRange("N21").values = [[new Date("2026-08-02T00:00:00+08:00")]];
detail.getRange("O21").values = [["最终修正：else 写 nums2[p2]；while 使用 >=0；仅补齐 nums2 剩余元素"]];
detail.getRange("P21").values = [["正确通过"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!J21:Q21",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 8,
  maxChars: 4000,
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
await fs.writeFile(`${outputDir}/答题明细-Day2-A3即时修正后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
