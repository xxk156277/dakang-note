import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

const before = await workbook.inspect({
  kind: "table,computedStyle",
  sheetId: "答题明细",
  range: "H16:M17",
  include: "values,formulas",
  tableMaxRows: 2,
  tableMaxCols: 6,
  maxChars: 3500,
});
console.log(before.ndjson);

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A1:Q23", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day2-F1F2更新前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

detail.getRange("H16").values = [["useRef 标记首次 effect；首次跳过，依赖更新时 return effect()，由 React 接管清理函数"]];
detail.getRange("J16").values = [["正确通过"]];
detail.getRange("L16").values = [[""]];
detail.getRange("M16").values = [["标准实现正确；isUpdate 建议使用 const；开发环境 StrictMode 的额外 effect 周期可作为进阶讨论"]];

detail.getRange("H17").values = [["计数运行任务，满载时 FIFO 入队；任务 settled 后 finally 释放名额并启动下一项"]];
detail.getRange("J17").values = [["有思路但是有错"]];
detail.getRange("L17").values = [["task() 同步抛错时不会进入 Promise 链的 finally，isRunning 保持增加，队列可能永久阻塞"]];
detail.getRange("M17").values = [["调用 task() 时增加 try/catch 并统一执行收尾，或先用 Promise.resolve().then(task) 将同步异常转为 rejected Promise"]];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!H16:M17",
  include: "values,formulas",
  tableMaxRows: 2,
  tableMaxCols: 6,
  maxChars: 4500,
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
await fs.writeFile(`${outputDir}/答题明细-Day2-F1F2更新后.png`, new Uint8Array(await afterPreview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
