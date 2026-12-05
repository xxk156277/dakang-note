import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "A100:Q100",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 17,
  maxChars: 6000,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9-A5更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 首次现场代码主体成立，但二分区间的三个边界条件有误。
detail.getRange("E100:M100").values = [[
  "搜索旋转排序数组",
  "Hot 100",
  "中等",
  "LeetCode 33：有思路并写出二分；边界有误，查看答案后整理出正确版本",
  null,
  "有思路但是有错",
  2,
  "while 缺少等号；左半段判断缺少等号；左右有序区间缺少 target 边界限制",
  "修正为 left<=right、nums[0]<=nums[mid]，并完整判断 target 是否落在有序区间；4 天后变式复测",
]];
detail.getRange("Q100").values = [[2]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A100:Q100",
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
await fs.writeFile(`${outputDir}/答题明细-Day9-A5更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
