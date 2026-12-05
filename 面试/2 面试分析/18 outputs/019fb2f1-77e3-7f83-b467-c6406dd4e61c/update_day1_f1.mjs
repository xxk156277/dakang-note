import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("H5").values = [["Array.from 输入；空数组直接完成；Promise.resolve 统一值与 Promise；按 index 收集；计数完成；失败 reject"]];
detail.getRange("J5").values = [["有思路但是有错"]];
detail.getRange("L5").values = [["成功值写入 arr[index]，但最终 resolve(resList)；resList 从未写入，非空输入最终仍返回 []"]];
detail.getRange("M5").values = [["将 resList 初始化为 new Array(arr.length)，成功时写 resList[index] = value；建议显式使用 Promise<Awaited<T>[]>"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!C5:M5",
  include: "values,formulas",
  tableMaxRows: 1,
  tableMaxCols: 11,
  maxChars: 3000,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
