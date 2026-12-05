import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H31:M31",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-A2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H31").values = [["不会，未给出切入思路或代码"]];
detail.getRange("J31").values = [["完全不会没思路"]];
detail.getRange("L31").values = [["未建立虚拟头节点、区间前驱定位和区间反转的操作模型"]];
detail.getRange("M31").values = [["先掌握 dummy + pre + 头插法；重点能画出 curr、next 三次指针修改；2天后安排变式复测"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H31:M31",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 4200,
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
await fs.writeFile(`${outputDir}/答题明细-Day3-A2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
