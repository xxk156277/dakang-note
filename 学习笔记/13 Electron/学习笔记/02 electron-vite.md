`electron-vite` 是 Electron 专用的构建协调器。它同时管理三套不同运行环境的 Vite 构建：

```
Main     → Node/Electron 环境 → out/main
Preload  → Electron 受限环境  → out/preload
Renderer → Chromium/React     → out/renderer
```

它解决“怎么开发和构建”，不负责生成 `.dmg/.exe`；最终安装包通常交给 electron-builder。

## 1. 为什么不能只用普通 Vite

普通 Vite 主要面向浏览器，但 Electron 有三类代码：

| 部分     | 能力                                 | 构建目标             |
| -------- | ------------------------------------ | -------------------- |
| Main     | Node、Electron、文件、子进程         | Node                 |
| Preload  | 部分 Node/Electron，连接 Main 与页面 | Node/CommonJS 或 ESM |
| Renderer | React、DOM、CSS                      | Chromium             |

electron-vite 会分别构建它们，并在开发时：

1. 编译 Main。
2. 编译 Preload。
3. 启动 Renderer 的 Vite 开发服务器。
4. 启动 Electron。
5. 把开发服务器地址放入 `ELECTRON_RENDERER_URL`。

这是 `electron-vite dev` 的完整作用。[官方 CLI](https://electron-vite.org/guide/cli)

常用命令：

```
# 开发：编译 Main/Preload，启动 Renderer 开发服务器和 Electron。
electron-vite dev

# 只构建三部分，不启动应用。
electron-vite build

# 构建后启动 Electron，模拟生产产物。
electron-vite preview

# Main 或 Preload 改动后自动重建、重启 Electron。
electron-vite dev --watch
```

Renderer 支持真正的 HMR；Main/Preload 通常是重新构建并重启或刷新。[官方热更新说明](https://electron-vite.org/guide/hmr-and-hot-reloading)

## 2. 配置的顶层结构

```
import { defineConfig } from "electron-vite";

export default defineConfig({
  main: {
    // Main 的 Vite 配置。
  },
  preload: {
    // Preload 的 Vite 配置。
  },
  renderer: {
    // Renderer 的 Vite 配置。
  },
});
```

这三个对象基本都接受 Vite 配置，但 electron-vite 会为它们补充不同默认值。[官方配置文档](https://electron-vite.org/config/)

## 3. 你当前项目的配置

### Main

```
main: {
  build: {
    rollupOptions: {
      input: {
        index: "src/electron/main.ts",
      },
    },
  },
},
```

含义：

- `input`：Main 的源码入口。
- `index`：入口名称，影响产物文件名。
- 默认 `outDir`：`out/main`。
- 因此产物是 `out/main/index.js`。
- `package.json.main` 必须指向这个文件。

你的配置正好是：

```
{
  "main": "./out/main/index.js"
}
```

### Preload

```
preload: {
  build: {
    rollupOptions: {
      input: {
        index: "src/electron/preload.ts",
      },
      output: {
        format: "cjs",
        entryFileNames: "[name].cjs",
      },
    },
  },
},
```

含义：

- 默认输出目录：`out/preload`。
- `input` 的 key 是 `index`。
- `format: "cjs"`：生成 CommonJS。
- `entryFileNames: "[name].cjs"`：生成 `index.cjs`。

最终得到：

```
out/preload/index.cjs
```

源文件用 `.ts` 和 ESM `import`，最终模块格式由 Rollup 的 `output.format` 决定。

### Renderer

```
renderer: {
  root: ".",
  plugins: [react()],
},
```

含义：

- `root`：Renderer 的项目根目录。
- 因为你的 `index.html` 在仓库根目录，所以使用 `"."`。
- `react()`：处理 JSX、React Refresh 和开发时 HMR。
- 默认输出目录是 `out/renderer`。

官方默认目录其实是 `src/renderer`；自定义目录时需要调整 `root` 或 `input`。[官方目录说明](https://electron-vite.org/guide/dev)

## 4. 最常用配置

```
build: {
  // 修改输出目录。
  outDir: "out/main",

  rollupOptions: {
    // 指定入口。
    input: {
      index: "src/electron/main.ts",
    },

    output: {
      // 输出 CommonJS 或 ESM。
      format: "cjs",

      // 控制入口文件名。
      entryFileNames: "[name].cjs",
    },

    // 不把指定依赖打进产物。
    external: ["some-native-package"],
  },
},
```

常见配置可以这样记：

| 配置                  | 作用                |
| --------------------- | ------------------- |
| `root`                | 当前构建的工作目录  |
| `plugins`             | React、Vue 等插件   |
| `build.outDir`        | 输出目录            |
| `rollupOptions.input` | 构建入口            |
| `output.format`       | `cjs` 或 `es`       |
| `entryFileNames`      | 产物文件名          |
| `external`            | 哪些依赖不打包      |
| `resolve.alias`       | 路径别名            |
| `envPrefix`           | 环境变量前缀        |
| `server`              | Renderer 开发服务器 |
| `publicDir`           | 静态资源目录        |

`build.target` 通常不用手写；electron-vite 会根据 Electron 版本自动选择兼容的 Node 和 Chromium target。

## 5. 依赖是否打包

Main/Preload 和 Renderer 的策略不同：

- Main、Preload：`electron`、Node 内置模块以及生产依赖通常保持 external。
- Renderer：依赖通常会被打进浏览器产物。
- external 的依赖必须在最终安装包中真实存在。

electron-vite 5 已内置依赖 external 处理，因此你当前的：

```
plugins: [externalizeDepsPlugin()]
```

属于旧式配置，通常可以不写；需要定制时优先使用 `build.externalizeDeps`。具体行为见[官方依赖处理](https://electron-vite.org/guide/dependency-handling)。

这对 Pi 很重要：如果 Pi npm 包被 external，electron-vite 不会把它揉进 Main 的一个 JS 文件里，后续 electron-builder 必须把它和相关运行文件一起带进安装包。

## 6. electron-vite 和 electron-builder 的边界

```
TypeScript/React 源码
        ↓
electron-vite build
        ↓
out/main + out/preload + out/renderer
        ↓
electron-builder
        ↓
.app / .dmg / .exe
```

- electron-vite：编译、打包源码、开发服务器、HMR。
- electron-builder：应用图标、签名、ASAR、安装包、平台产物。
- `package.json.main`：告诉 Electron 从哪个构建产物启动。

官方默认输出结构也是 `out/main`、`out/preload`、`out/renderer`。[官方生产构建说明](https://electron-vite.org/guide/build)

现阶段你最需要掌握的只有五个：`main/preload/renderer`、`input`、`outDir`、`output.format`、`root`。其他配置遇到实际需求再学习。
