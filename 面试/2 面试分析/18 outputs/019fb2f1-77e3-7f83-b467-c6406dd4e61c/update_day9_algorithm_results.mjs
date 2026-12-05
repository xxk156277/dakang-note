import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c";
const outputPath = `${outputDir}/字节手撕训练记录.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const detail = workbook.worksheets.getItem("答题明细");

for (const range of ["A41:Q41", "A90:Q100"]) {
  const before = await workbook.inspect({
    kind: "table,computedStyle",
    sheetId: "答题明细",
    range,
    include: "values,formulas",
    tableMaxRows: 11,
    tableMaxCols: 17,
    maxChars: 7000,
  });
  console.log(before.ndjson);
}

const beforePreview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9算法记录前.png`, new Uint8Array(await beforePreview.arrayBuffer()));

// 每日温度属于 Day 4 原题的复测：只更新复测列，保留首次 1 分。
detail.getRange("N41:Q41").values = [[
  new Date("2026-08-09T00:00:00+08:00"),
  "LeetCode 739：用户自报一次提交通过",
  "正确通过",
  3,
]];

// Day 9 的三道算法题。
const records = [
  [96, "有效的括号", "字节中确认度", "基础", "LeetCode 20：用户自报一次提交通过", "正确通过", 3, null, "一次通过；后续按 7–10 天抽检", 3],
  [97, "最小栈", "Hot 100", "中等", "LeetCode 155：用户自报一次提交通过", "正确通过", 3, null, "一次通过；后续按 7–10 天抽检", 3],
  [98, "字符串解码", "字节中确认度", "中等", "LeetCode 394：有思路，但未写出代码", "有想法没具体思路", 1, "未将想法落实为完整的数据结构、状态变化和可执行代码", "2–3 天后安排变式复测", 1],
];

for (const [row, title, source, difficulty, answer, rating, score, error, correction, best] of records) {
  detail.getRange(`E${row}:H${row}`).values = [[title, source, difficulty, answer]];
  detail.getRange(`J${row}:M${row}`).values = [[rating, score, error, correction]];
  detail.getRange(`Q${row}`).values = [[best]];
}

for (const range of ["J41:Q41", "A96:Q98"]) {
  const check = await workbook.inspect({
    kind: "table",
    range: `答题明细!${range}`,
    include: "values,formulas",
    tableMaxRows: 3,
    tableMaxCols: 17,
    maxChars: 8000,
  });
  console.log(check.ndjson);
}

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const day4Preview = await workbook.render({ sheetName: "答题明细", range: "A35:Q45", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day4每日温度复测后.png`, new Uint8Array(await day4Preview.arrayBuffer()));

const day9Preview = await workbook.render({ sheetName: "答题明细", range: "A90:Q100", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/答题明细-Day9算法记录后.png`, new Uint8Array(await day9Preview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
