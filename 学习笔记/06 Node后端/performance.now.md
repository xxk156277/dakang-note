这一行是**从 Node 内置模块导入 `performance` 高性能计时 API**。

## 拆解

- `node:perf_hooks`：Node.js 内置的"性能钩子"模块，`node:` 前缀表示原生内置模块（不来自 node_modules）。
- `performance`：模块导出的计时对象，核心方法是 **`performance.now()`**——返回从进程启动到当前的**高精度单调时间**（毫秒，带小数，微秒级分辨率）。

## 为什么用它而不是 `Date.now()`

| | `performance.now()` | `Date.now()` |
|---|---|---|
| 精度 | 毫秒+小数（高精度） | 整数毫秒 |
| 时钟 | **单调递增**，不受系统改时间影响 | 依赖系统时钟，可能跳变 |
| 语义 | 进程启动以来经过的时间，**适合测耗时** | 绝对时间点，适合打时间戳 |

## 在本文件的用法

```ts
const startedAt = performance.now();   // 摄入开始时刻
...
durationMs: Math.round(performance.now() - startedAt),  // 结束时刻相减 = 总耗时
```

即用 `performance.now()` 记录摄入的开始时间，结束时再取一次相减，得到整次摄入的**总耗时（毫秒）**，写进 `IngestReport.durationMs`。全程是相对测量，所以用单调高精度的 `performance.now()` 最合适。

（注：Node 全局其实也有 `performance`，但显式 `import { performance } from "node:perf_hooks"` 更规范、可读性更好。）
