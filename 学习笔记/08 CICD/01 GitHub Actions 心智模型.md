### 目标：

了解什么是GitHub Actions、动作类型以及在哪里可以找到它们

在 GitHub Actions 工作流文件中确定所需的组件

通过GitHub Actions工作流规划你的软件开发生命周期自动化

创建一个容器动作，并让它在由推送事件触发到你的 GitHub 仓库的工作流程中运行


先记住五个概念：
- **Event**：触发原因，例如 `push`、`pull_request`。
- **Workflow**：一个 YAML 自动化流程，放在 `.github/workflows/`。
- **Job**：Workflow 中的一组任务；不同 Job 默认可并行。
- **Runner**：真正执行 Job 的机器。
- **Step**：Job 内的单个步骤，可以执行命令或复用 Action。

例如：

```js
name: CI

on:
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm run build
```

### GitHub Actions

github Actions 是一个打包的脚本，通过配置GitHub Actions组织复杂工作流程；支持开发者定时或手动，触发一个可靠、稳定、可持续的自动化流程