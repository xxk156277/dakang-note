import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H19:M19",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-A1更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H19").values = [["从末位双指针相加，使用 temp 保存进位，循环后补最高位进位"]];
detail.getRange("J19").values = [["有思路但是有错"]];
detail.getRange("L19").values = [["未移除结果前导零：00012 + 008 返回 00020；反复向字符串头部拼接在长输入下可能达到 O(n²)"]];
detail.getRange("M19").values = [["将每一位 push 到数组后 reverse/join，最后用正则或扫描移除前导零，并保证全零结果返回 0"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H19:M19",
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
await fs.writeFile(`${outputDir}/答题明细-Day2-A1更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
