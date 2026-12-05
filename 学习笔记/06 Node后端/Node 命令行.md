"**入口 → 取参 → 解析 → 输入输出 → 退出**"的顺序。
## 1. 入口：`process.argv`（你已经用到的）

Node 启动时把命令行参数放进 `process.argv` 数组：

```typescript
// 运行：node src/index.ts a.txt b.txt
process.argv[0]  // node 可执行文件路径
process.argv[1]  // 脚本路径 src/index.ts
process.argv[2]  // 'a.txt'（第一个自定义参数）
process.argv[3]  // 'b.txt'
```

⚠️ **`process.argv.slice(2)`** 是取"所有自定义参数"的惯用写法。

## 2. 取参数的三种层次

### 层次一：手动读（你现在的方式）

```typescript
const [inputPath] = process.argv.slice(2);
```

优点：零依赖；缺点：复杂参数（flag、可选值）要自己解析。

### 层次二：内置 `node:util` 的 `parseArgs`（Node 18.3+，推荐）

官方内置，**不用装包**，支持 flag 和校验：

```typescript
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
    options: {
        model:    { type: "string", short: "m", default: "gpt-4o" },
        verbose:  { type: "boolean", short: "v", default: false },
        steps:    { type: "string", short: "s" },
    },
    allowPositionals: true,  // 允许裸参数（非 flag）
});

// 运行：node src/index.ts 面试稿.txt --model deepseek-chat -v
values.model       // 'deepseek-chat'
values.verbose     // true
positionals[0]     // '面试稿.txt'
```

### 层次三：第三方库（`commander` / `yargs`）

适合复杂 CLI（子命令、帮助、自动文档）：

```typescript
import { Command } from "commander";
const program = new Command();
program
    .argument("<file>", "面试稿路径")
    .option("-m, --model <name>", "模型名", "gpt-4o")
    .action((file, opts) => { /* ... */ });
program.parse();
```

## 3. 标准输入 / 输出 / 错误

| 流       | 用途            | 写法                             |
| -------- | --------------- | -------------------------------- |
| `stdout` | 正常输出        | `process.stdout.write(...)`      |
| `stderr` | 错误/日志       | `console.error(...)` → 走 stderr |
| `stdin`  | 读用户输入/管道 | `process.stdin`                  |

你代码里已经用了 `process.stdout.write(text)`（流式逐字输出）。补充常用姿势：

```typescript
// 读整段 stdin（配合管道：cat a.txt | node app.js）
const input = await new Promise<string>((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
});

// 判断是否为 TTY（终端直跑 vs 管道输入）
if (process.stdin.isTTY) { /* 交互式终端 */ } else { /* 管道 */ }
```

## 4. 退出码（Exit Code）

```typescript
process.exitCode = 1;  // ✅ 推荐：正常跑完逻辑，设置状态码
process.exit(1);       // ⚠️ 立刻终止，可能截断未写完的输出，慎用
```

约定：`0`=成功，`1`=一般错误，`2`=用法错误，`126/127`=shell 相关。你 index.ts 里 `process.exitCode = 1` 就是标准做法。

## 5. 交互式输入（readline）

```typescript
import { createInterface } from "node:readline/promises";
const rl = createInterface({ input: process.stdin, output: process.stdout });
const name = await rl.question("你的名字？");
rl.close();
```

## 6. 环境变量（你已用 dotenv）

```typescript
process.env.OPENAI_API_KEY   // 读取
process.env.PORT ?? "3000"   // 带默认值
```

`import "dotenv/config"` 负责把 .env 读进 `process.env`（前面讲过，Node 24 也可用 `--env-file`）。

## 7. 路径与目录（CLI 常踩坑）

```typescript
process.cwd()      // 运行命令时所在的目录（不是脚本目录！）
```

⚠️ 这是最常见的坑：你用 `resolve(process.cwd(), inputPath)` 是基于**用户在哪运行**来解析路径，所以"在项目根目录运行"才正确。若想让相对路径相对**脚本自身**，用：

```typescript
import { fileURLToPath } from "node:url";
const __dirname = fileURLToPath(new URL(".", import.meta.url)); // ESM 版 __dirname
```

## 8. 生命周期 / 信号处理

```typescript
process.on("SIGINT", () => {   // Ctrl+C
    console.log("收到中断，清理退出");
    process.exit(0);
});
process.on("unhandledRejection", (err) => console.error("未处理Promise拒绝", err));
```

## 9. 与 npm scripts 结合（你的 `--`）

```jsonc
// package.json
"scripts": {
  "agent": "tsx src/index.ts"
}
```

```bash
npm run agent -- ./面试稿.txt   # -- 之后原样传给脚本
```

不加 `--`，参数会被 npm 自己吞掉。另外给脚本本身传参数：

```bash
npm run agent -- --model deepseek-chat ./面试稿.txt
```

---

## 一张图串起来（你的 index.ts 流程）

```mermaid
flowchart LR
    A[用户运行<br/>npm run agent -- 面试稿.txt] --> B[process.argv[2]<br/>取出文件路径]
    B --> C[readFile 读取文字稿]
    C --> D[loadConfig 读 .env 配置]
    D --> E[构建 QueryEngine + 工具]
    E --> F[runAgent 执行<br/>stdout 流式输出]
    F --> G[process.exitCode<br/>0 成功 / 1 失败]
```

---

**给你项目的落地建议**：现在 index.ts 只支持"位置参数"（`argv[2]`），如果后续要加 `--model`、`--steps`、`--verbose` 这类 flag，**直接升级成 `node:util` 的 `parseArgs`** 最合适——零依赖、官方维护，能覆盖你 90% 的需求。
