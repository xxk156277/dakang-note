import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H30:M30",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 3000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A24:Q34", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day3-A1更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H30").values = [["使用数组做分层 BFS，按当前层长度处理节点，并根据层数对下一层顺序反转"]];
detail.getRange("J30").values = [["有思路但是有错"]];
detail.getRange("L30").values = [["arr.unshift() 不会出队而是返回数组长度；p 永不更新导致死循环；结果保存节点对象而非 node.val；空树返回错误"]];
detail.getRange("M30").values = [["空树先返回[]；循环仅判断 queue.length；使用 shift() 取节点；每层单独收集 node.val，再按方向 unshift/push"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H30:M30",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 6,
  maxChars: 4300,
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
await fs.writeFile(`${outputDir}/答题明细-Day3-A1更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
