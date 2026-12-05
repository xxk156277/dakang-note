import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A92:Q92",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A7更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 使用当日备用行记录第七道额外算法题。
detail.getRange("C92:D92").values = [["A7", "算法"]];
detail.getRange("E92:M92").values = [[
  "搜索二维矩阵",
  "Hot 100",
  "中等",
  "LeetCode 74：二分方案已写出，但一维下标到二维坐标的映射有误",
  null,
  "有思路但是有错",
  2,
  "row 使用 mid/m，误把行数作为除数；应按每行列数 n 进行映射",
  "修正为 row=Math.floor(mid/n)、col=mid%n；4 天后复测非方阵、单行和单列边界",
]];
detail.getRange("Q92").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A92:Q92",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 7000,
});
console.log(check.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const afterPreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A7更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
