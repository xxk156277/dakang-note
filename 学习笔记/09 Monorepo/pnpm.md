结论：这是一次“npm 参数语义被错误迁移到 pnpm”导致的脚本递归，不是 `web-tap` 本身的问题。

## 如何导致

原来的 npm 命令是：

```
npm run observe -w @dkagent/web-tap
```

在 npm 中：

```
-w @dkagent/web-tap
= 选择 @dkagent/web-tap Workspace
```

迁移时只把 `npm` 替换为 `pnpm`：

```
pnpm run observe -w @dkagent/web-tap
```

但 pnpm 中：

```
-w
= --workspace-root
= 在根项目执行
```

于是实际执行链变成：

```
运行根 observe
  → 根 observe 脚本再次运行根 observe
    → 再次运行根 observe
      → 无限递归
```

因此终端不断出现：

```
pnpm run observe -w @dkagent/web-tap
pnpm run observe -w @dkagent/web-tap -w @dkagent/web-tap
...
```

每次递归都会把参数继续向下一层传递，所以参数越来越长。

## 原理如何理解

Workspace 执行可以拆成三步：

```
1. 找到 Workspace
2. 选择目标 Package
3. 执行目标 Package 的 script
```

npm 用 `-w` 选择 Package：

```
npm run observe -w @dkagent/web-tap
```

pnpm 用 `--filter` 选择 Package：

```
pnpm --filter @dkagent/web-tap observe
```

而 pnpm 的 `-w` 选择的是根项目：

```
pnpm -w observe
```

所以错误的本质是：本来想选择 `web-tap`，实际却反复选择了根项目。

## 解决方案

根 `package.json` 应写：

```
{
  "scripts": {
    "observe": "pnpm --filter @dkagent/web-tap observe"
  }
}
```

执行：

```
pnpm run observe
```

也可以直接执行：

```
pnpm --filter @dkagent/web-tap observe
```

简写是：

```
pnpm -F @dkagent/web-tap observe
```

## 迁移经验

不要机械替换：

```
npm → pnpm
```

还要同步转换命令语义：

```
npm -w package
→ pnpm --filter package

npm --workspaces
→ pnpm -r

npm package-lock.json
→ pnpm pnpm-lock.yaml
```

判断是否正确的关键问题是：**当前命令到底选择了根项目，还是目标子包？**