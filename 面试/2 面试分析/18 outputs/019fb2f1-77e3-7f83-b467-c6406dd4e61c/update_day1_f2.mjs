import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "C6:M6",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 11,
  maxChars: 3500,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({
  sheetName: "答题明细",
  range: "A1:Q12",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-F2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H6").values = [["使用闭包累计参数，并给返回函数挂载 sumOf；但调用函数未 return 自身，无法继续链式调用"]];
detail.getRange("J6").values = [["有思路但是有错"]];
detail.getRange("L6").values = [["fun 调用后返回 undefined，add(1)(2)(3) 会在第二次链式调用后中断"]];
detail.getRange("M6").values = [["在 fun 内 push 后 return fun；TypeScript 可用调用签名与 sumOf 方法的交叉类型描述"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!C6:M6",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 11,
  maxChars: 3500,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 50 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({
  sheetName: "答题明细",
  range: "A1:Q12",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/答题明细-F2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
