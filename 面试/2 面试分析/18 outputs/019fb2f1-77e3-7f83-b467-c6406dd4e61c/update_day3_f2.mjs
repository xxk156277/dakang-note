import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H28:M28",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-F2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H28").values = [["Map 按事件保存监听数组；on 注册、off 过滤、emit 依次调用；once 包装监听并尝试触发后移除"]];
detail.getRange("J28").values = [["有思路但是有错"]];
detail.getRange("L28").values = [["emit 使用 fn(args) 导致参数数组作为单参数；once 未透传参数；普通函数中的 this 为 undefined，this.off 报错"]];
detail.getRange("M28").values = [["emit 改为 fn(...args)；once 使用箭头函数捕获实例并接收 ...args，先 off 再 listener(...args)，避免递归 emit 重复触发"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H28:M28",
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
await fs.writeFile(`${outputDir}/答题明细-Day3-F2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
