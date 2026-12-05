import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputPath = "/Users/xuxiaokang/Documents/面试分析/outputs/019fb2f1-77e3-7f83-b467-c6406dd4e61c/字节手撕训练记录.xlsx";
const input = await FileBlob.load(outputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const detail = workbook.worksheets.getItem("答题明细");

detail.getRange("E2:G12").values = [
  ["Promise 链式调用与内部 Promise 入队", "个人薄弱项/字节级", "中等"],
  ["async/await、catch 与定时器综合输出", "个人薄弱项/字节级", "字节综合"],
  ["this、new 与显式返回对象输出", "字节高频", "中等"],
  ["手写 Promise.all", "字节高频", "中等"],
  ["链式累加 add().sumOf()", "个人字节原题", "基础"],
  ["useDidUpdate：用 Hook 模拟 componentDidUpdate", "个人字节原题", "中等"],
  ["大数相加", "字节高频", "中等"],
  ["LRU 缓存 O(1)", "字节高频", "字节综合"],
  ["合并两个有序数组", "字节中确认度", "中等"],
  ["二叉树之字形层序遍历", "字节中确认度", "中等"],
  ["反转链表 II", "字节中确认度", "中等"],
];

const check = await workbook.inspect({
  kind: "table",
  range: "答题明细!A1:G12",
  include: "values,formulas",
  tableMaxRows: 12,
  tableMaxCols: 7,
  maxChars: 5000,
});
console.log(check.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(`UPDATED ${outputPath}`);
