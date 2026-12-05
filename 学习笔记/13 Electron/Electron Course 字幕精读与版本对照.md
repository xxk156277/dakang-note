
> 视频：Electron Course - Code Desktop Applications (inc. React and Typescript)  
> 作者：Niklas Ziermann / freeCodeCamp.org  
> 视频发布时间：2024-10-07  
> 笔记校对日期：2026-09-25  
> 字幕来源：`/Users/xuxiaokang/Downloads/kiss-subtitles-fP-371MN0Ck_1790262261006.vtt`

## 阅读说明

这不是逐句字幕翻译，而是按时间从前往后提取值得学习的知识讲解。每个重点尽量包含：

1. 纠正自动字幕中的技术术语；
2. 整理后的中文翻译与总结；
3. 执行链路和我的讲解；
4. 与 2026-09-25 当前版本或官方推荐的差异。

过于细小、只影响一次操作的知识点只保留一句话。

### 版本参照

视频仓库主要版本：Electron 32、React 18、Vite 5、TypeScript 5.6、electron-builder 25、Vitest 2、Playwright 1.47。

2026-09-25 从 npm registry 查询到的当前版本：Electron 44.4.5、React 19.3.0、Vite 8.3.1、TypeScript 7.0.2、electron-builder 26.15.3、Vitest 5.0.1、Playwright 1.63.0。

版本号只用于提醒 API、默认值和工具链可能发生变化；本文会优先引用当前官方文档，而不是为了“追新”改写所有仍然有效的代码。

---

## 第一章：Electron 是怎样工作的（00:00～08:31）

### 1. Electron 的定位与代价（01:00～03:38）

#### 翻译与总结

Electron 允许开发者用 JavaScript、HTML、CSS，或者 React 等 Web 技术构建 Windows、macOS 和 Linux 桌面应用。每个 Electron 应用都会携带一套 Chromium，用它创建和渲染 `BrowserWindow`；同时还会启动一个具有 Node.js 能力的主进程，用于管理应用生命周期、窗口和操作系统能力。

因为应用自带 Chromium 和 Electron 运行时，安装包通常比原生应用大，但换来的是跨平台和复用 Web 技术栈。

#### 我的讲解

可以把 Electron 理解成：

```text
Electron 应用
├── 主进程                         # Node.js 环境，管理窗口和系统能力
├── 渲染进程                       # Chromium 环境，运行 React 页面
├── GPU / Utility 等辅助进程       # Chromium/Electron 内部进程
└── Electron + Chromium 运行时      # 随应用一起分发
```

“前端页面”和“桌面后端”虽然在同一个产品里，却运行在不同进程中，不能直接共享变量或调用函数。这是后面学习 IPC 和 preload 的根本原因。

#### 当前版本对照

视频把 Electron 简化为“一个主进程加一个窗口进程”，适合入门，但真实情况更接近 Chromium 的多进程模型：每个 `BrowserWindow` 通常拥有自己的渲染进程，另外还可能存在 GPU、Utility 等进程。详见 [Electron Process Model](https://www.electronjs.org/docs/latest/tutorial/process-model)。

### 2. IPC 不是“第三个进程”（03:38～05:00）

#### 翻译与总结

主进程和渲染进程彼此隔离，因此需要通过 IPC 按频道名发送消息。例如页面请求删除编号 42 的对象，主进程完成操作后，再通知相关窗口更新 UI。

#### 我的讲解

视频称 IPC 是“第三个很小的进程”，这个说法不准确。IPC 是 **Inter-Process Communication，进程间通信机制**，不是一个独立业务进程。

Electron 常见的通信方向是：

```text
渲染进程
  └── ipcRenderer.invoke/send()
          ↓ IPC 通道
      ipcMain.handle/on()
  ┌── 主进程
```

- `invoke/handle`：请求—响应，适合“读取配置”“打开文件”等操作；
- `send/on`：单向事件，适合通知；
- 主进程通过 `webContents.send()` 主动向窗口推送数据。

当前官方 IPC 指南：[Inter-Process Communication](https://www.electronjs.org/docs/latest/tutorial/ipc)。

### 3. 两条构建链与一个打包阶段（05:00～07:25）

#### 翻译与总结

项目会同时使用 TypeScript、React、Vite、Electron 和 electron-builder：React 代码先由 Vite 构建为 HTML/CSS/JavaScript；Electron 主进程代码由 TypeScript 编译为 JavaScript；最后 electron-builder 把两套产物和 Electron 运行时封装成对应平台的应用。

#### 我的讲解

不要把 `Vite build` 和 `electron-builder` 都理解成同一种“打包”：

```text
src/ui/*.tsx
    ↓ Vite
dist-react/                         # 页面产物

src/electron/*.ts
    ↓ TypeScript
dist-electron/                      # 主进程产物

dist-react + dist-electron + Electron runtime
    ↓ electron-builder
.app/.dmg、.exe/.msi、AppImage      # 可分发桌面应用
```

Vite 解决 Web 前端构建；TypeScript 解决类型检查和语法擦除；electron-builder 解决桌面应用封装、签名配置和安装介质生成。

### 4. 代码签名不是可有可无的“警告美化”（07:25～08:31）

#### 翻译与总结

没有代码签名时，操作系统会提示应用来自未知开发者。课程为了不引入付费证书，没有演示签名流程；实际发布时应根据目标操作系统配置签名。

#### 当前版本对照

本地学习可以暂时不签名，但面向真实用户发布时，签名和 macOS notarization 属于交付链的一部分，而不只是让警告消失。它们帮助系统验证发布者身份和文件是否被篡改。不同平台流程不同，应以 [Electron Code Signing](https://www.electronjs.org/docs/latest/tutorial/code-signing) 和 electron-builder 当前文档为准。

---

## 第二章：建立 React/Vite 渲染层（08:31～11:45）

### 5. 把 UI 与 Electron 主进程分目录（08:31～10:10）

#### 翻译与总结

课程用 Vite 创建 React + TypeScript 项目，然后把原来的 `src` 内容移动到 `src/ui`，为后续的 `src/electron` 主进程代码留出清晰边界。移动后需要同步修改 `index.html` 的入口路径。

#### 我的讲解

这不是 Electron 的强制结构，只是一种清晰的单仓库布局：

```text
src/
├── ui/          # Chromium 渲染进程代码
└── electron/    # Electron 主进程和 preload 代码
```

重要的不是文件夹名称，而是始终知道一段代码将在哪个运行环境执行。

#### 当前版本对照

当前 Vite 仍可使用 React TypeScript 模板创建项目。实际执行时应使用当前脚手架命令，并检查 Vite 8 对 Node.js 版本的要求，而不是照抄 2024 年的 lockfile。

### 6. `base: './'` 为什么能修复打包后的白屏（10:10～11:45、16:00～17:24）

#### 翻译与总结

Vite 默认将构建资源写成以 `/assets/...` 开头的绝对路径。Electron 生产环境通过 `file://` 加载本地 `index.html`，这时 `/assets/...` 会被解释为文件系统根目录下的 `assets`，所以找不到资源。把 Vite 的 `base` 配成 `./` 后，资源路径变为相对于 `index.html` 的 `./assets/...`。

```ts
// vite.config.ts
export default defineConfig({
  // 让构建后的资源使用相对路径，适配 file:// 加载
  base: './',
  build: {
    // 避免与 electron-builder 默认输出目录混淆
    outDir: 'dist-react',
  },
})
```

#### 我的讲解

白屏的真正链路是：

```text
index.html 能加载
→ JS/CSS 地址写成 /assets/...
→ file:// 将它解释为磁盘根路径
→ 资源 404
→ React 没有启动
→ Electron 窗口白屏
```

这个配置在当前 Vite 中仍然有效。长期来看，Electron 官方更推荐注册自定义协议而不是依赖 `file://`，但对于这个入门项目，`base: './'` 是简单且足够的方案。

---

## 第三章：建立 Electron 主进程（11:45～17:41）

### 7. `app`、`BrowserWindow` 与应用入口（12:30～15:45）

#### 翻译与总结

Electron 启动时会读取 `package.json` 的 `main` 字段执行主进程入口。主进程等待应用 ready，然后创建 `BrowserWindow`，并加载 Vite 生成的 `index.html`。

#### 我的讲解

三个概念不要混在一起：

- `package.json.main`：Electron 主进程从哪个 JavaScript 文件启动；
- `BrowserWindow`：由主进程创建的桌面窗口；
- `loadFile/loadURL`：窗口中的 Chromium 要加载哪个页面。

当前更常见的生命周期写法是：

```ts
// 等待 Electron 完成初始化后再创建窗口
app.whenReady().then(() => {
  const mainWindow = new BrowserWindow({
    webPreferences: {
      // 显式保留安全边界，避免渲染层直接获得 Node.js 权限
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  // 生产环境加载本地构建页面
  mainWindow.loadFile(getUIPath())
})
```

课程使用 `app.on('ready')` 仍可工作，但当前官方教程更多使用 `app.whenReady()`，同时还会处理 macOS 的 `activate` 和非 macOS 的 `window-all-closed` 生命周期。

### 8. 路径必须由运行时计算（13:35～15:10）

#### 翻译与总结

用户可以把应用安装到任意目录，不能把开发机器路径写死。课程通过 `app.getAppPath()` 获得应用根路径，再用 Node.js `path.join()` 拼接 `dist-react/index.html`，从而兼容 Windows 与 POSIX 路径格式。

#### 我的讲解

路径相关 API 各自有不同语义：

- `app.getAppPath()`：应用代码路径；打包后常指向 `app.asar`；
- `process.resourcesPath`：打包应用的资源目录；适合访问 `extraResources`；
- `app.getPath('userData')`：用户可写配置和数据目录；
- `path.join()`：按当前操作系统规则拼接路径。

不要把配置、数据库等可写数据放进 `app.asar` 或安装目录。

---

## 第四章：为主进程加入 TypeScript（17:41～22:47）

### 9. 为什么 UI 和主进程使用不同的 tsconfig（17:41～19:10）

#### 翻译与总结

Vite 的 TypeScript 配置主要面向浏览器、DOM 和 React，而 Electron 主进程运行在 Node.js 环境。课程从根 `tsconfig.json` 排除 `src/electron`，再在该目录建立独立配置，将主进程 TypeScript 编译到 `dist-electron`。

#### 我的讲解

拆配置不是因为 TypeScript 不能同时编译，而是两个运行环境的类型和构建目标不同：

```text
UI：DOM + React + Vite，通常 noEmit
主进程：Node.js + Electron，需要输出可运行 JS
```

课程配置见 [`src/electron/tsconfig.json`](https://github.com/N-Ziermann-YouTube/electron-course/blob/main/src/electron/tsconfig.json)。

### 10. `target`、`module`、`outDir`、`skipLibCheck`（19:10～21:30）

#### 翻译与总结

- `strict: true`：启用严格类型检查；
- `target: ESNext`：控制输出 JavaScript 的语法级别；
- `module: NodeNext`：按 Node.js 的 ESM/CommonJS 规则解析和生成模块；
- `outDir`：指定 JavaScript 输出目录；
- `skipLibCheck`：跳过 `.d.ts` 声明文件内部检查，提高速度并避免依赖声明冲突。

#### 重要纠正

视频把 `target: ESNext` 解释成“生成 ES Module”，不够准确：

- `target` 主要决定语法降级到什么版本；
- `module/moduleResolution` 才决定模块格式和解析规则；
- `skipLibCheck` 不是“忽略依赖是否使用 strict”，而是跳过声明文件的类型检查；项目自身代码依然会检查。

当前 Node/Electron ESM 项目优先使用匹配的 `NodeNext` 模块解析语义，而不是只看到 `ESNext` 就认为配置完成。

### 11. Electron 仍然运行 JavaScript，不直接运行 TypeScript（21:30～22:47）

#### 翻译与总结

课程增加 `transpile:electron` 脚本，通过专用 tsconfig 把 `main.ts` 编译为 `dist-electron/main.js`，再把 `package.json.main` 改为生成后的 JavaScript 文件。

```jsonc
{
  // Electron 实际执行编译产物，而不是 main.ts
  "main": "dist-electron/main.js",
  "scripts": {
    // 使用主进程专用配置执行 TypeScript 编译
    "transpile:electron": "tsc --project src/electron/tsconfig.json"
  }
}
```

核心链路：

```text
main.ts → tsc → dist-electron/main.js → Electron
```

`dist-electron` 是可重复生成的产物，应加入 `.gitignore`。

---

## 第五章：electron-builder 打包（22:47～29:07）

### 12. `files`、平台 target 与产物含义（22:47～27:30）

#### 翻译与总结

electron-builder 配置 `appId`、需要包含的应用文件、图标以及不同平台的目标格式：macOS 生成 DMG，Linux 生成 AppImage，Windows 生成 portable EXE 和 MSI。

#### 我的讲解

- `.app`：macOS 应用包；
- `.dmg`：装载后用于分发 `.app` 的磁盘镜像，不严格等于安装程序；
- AppImage：Linux 单文件便携应用；
- portable EXE：Windows 便携可执行文件；
- MSI：Windows Installer 安装包。

`files` 决定哪些应用文件进入最终包。electron-builder 默认会启用 ASAR，把应用代码收纳到 `app.asar`。当前文件布局规则见 [electron-builder Application Contents](https://www.electron.build/docs/contents/)。

### 13. 尽量在目标系统上构建和验证（26:00～27:00）

跨平台构建并非完全不可能，但签名、原生模块、安装器工具和系统权限经常依赖目标平台。可靠的发布流程通常为每个平台使用对应的 CI runner，并在真实目标系统上安装和启动验证。

### 14. Electron 包为什么很大（27:00～29:07）

课程生成的简单应用约 240MB，主要不是业务代码造成的，而是应用携带 Electron/Chromium 运行时。是否接受这个代价，需要根据团队技术栈、跨平台需求、内存与安装体积要求权衡。

---

## 第六章：开发体验改进（29:07～35:16）

### 15. 开发环境加载 Vite，生产环境加载静态文件（29:07～32:30）

#### 翻译与总结

开发模式不再反复构建 React，而是让 Electron 窗口加载 Vite dev server，从而获得 HMR；生产模式仍然加载 `dist-react/index.html`。

```ts
// 开发环境加载 Vite 服务，获得 React HMR
if (isDev()) {
  mainWindow.loadURL('http://localhost:5123')
} else {
  // 生产环境加载打包后的本地页面
  mainWindow.loadFile(getUIPath())
}
```

`strictPort: true` 很重要：如果指定端口被占用，Vite 应直接失败，而不是换一个端口，让 Electron 继续访问错误地址。

### 16. `NODE_ENV`、`cross-env` 与并行脚本（29:20～35:16）

#### 翻译与总结

Windows 和 macOS/Linux 设置环境变量的 shell 语法不同，课程使用 `cross-env` 统一设置 `NODE_ENV=development`；再使用 `npm-run-all --parallel` 同时启动 Vite 和 Electron。

#### 当前版本对照

这个方案仍可用，但它只解决了“同时启动”：

- Electron 启动前只编译一次主进程；修改主进程后仍需重新编译和重启；
- 没有等待 Vite 端口准备完成，存在 Electron 先打开而短暂白屏的竞态；
- 大型项目通常会加入 `tsc --watch`、进程重启和 `wait-on`，或者使用 electron-vite / Electron Forge 的 Vite 集成统一管理开发与构建。

对入门项目而言，先理解“开发加载 URL、生产加载文件”比立即引入更重的脚手架更重要。

---

## 第七章：读取系统资源（35:16～46:25）

### 17. 轮询适合连续指标，但要防止任务重叠（35:16～36:15）

#### 翻译与总结

课程每隔 500ms 读取一次 CPU、内存和磁盘数据，再把最新结果推送给 UI。这是一种简单的轮询模型。

#### 我的讲解

`setInterval(async () => ...)` 不会等待上一次异步任务结束。如果某次采集超过 500ms，就可能出现并发重叠。真实项目应使用“完成一次再安排下一次”、运行中标记，或者接受丢帧；窗口关闭、应用退出时也要清理定时器。

500ms 适合做演示动画，但系统监控本身会消耗资源，应根据产品需要降低采样频率或只在页面可见时采样。

### 18. 运行依赖与类型依赖（36:15～37:20）

#### 翻译与总结

`os-utils` 在应用运行时会被调用，因此属于 `dependencies`；`@types/os-utils` 只在 TypeScript 开发和编译期间提供声明，因此属于 `devDependencies`。

#### 当前版本对照

是否属于运行依赖，不取决于代码里有没有 `import`，而取决于打包后的应用是否仍需要该包。若使用 bundler 将依赖打进产物，边界还会不同。课程没有打包主进程依赖，因此运行时包必须随应用分发。

### 19. 把 callback API 包装为 Promise（37:20～39:30）

#### 翻译与总结

`os-utils.cpuUsage()` 通过 callback 返回结果。课程用 `new Promise` 包装 callback，使调用方可以用 `await getCpuUsage()`，让连续采集逻辑更容易阅读。

```ts
// 把 callback 风格转换成 Promise 风格
function getCpuUsage(): Promise<number> {
  return new Promise((resolve) => {
    osUtils.cpuUsage(resolve)
  })
}
```

这只是 API 风格转换，不会让 CPU 计算本身变成同步操作。

### 20. `fs.statfsSync()` 的块模型（40:30～43:50）

#### 翻译与总结

`statfsSync(path)` 返回该路径所在文件系统的块信息。总容量约为 `blocks × bsize`，空闲容量约为“空闲块数 × 块大小”。Windows 示例查询 `C:\`，macOS/Linux 查询 `/`。

```ts
// Windows 查询 C 盘，macOS/Linux 查询根文件系统
const diskInfo = fs.statfsSync(
  process.platform === 'win32' ? 'C:\\' : '/',
)

// 文件系统总字节数
const totalBytes = diskInfo.blocks * diskInfo.bsize

// 普通用户实际可用字节数
const availableBytes = diskInfo.bavail * diskInfo.bsize
```

#### 当前版本对照

视频使用 `bfree` 计算“剩余空间”。面向普通用户展示时，`bavail` 更准确，因为它排除了非特权用户不能使用的保留块。字段定义见 [Node.js fs.StatFs](https://nodejs.org/api/fs.html#class-fsstatfs)。

另外，这段代码只查询系统盘/根挂载点，不代表所有物理磁盘；`GB` 是十进制 `10^9`，`GiB` 是二进制 `1024^3`，UI 文案不要混用。

### 21. 动态数据与静态数据分开（43:50～46:25）

CPU 使用率、内存使用率属于动态数据，需要持续采样；CPU 型号、总内存、总磁盘容量通常只需初始化时读取一次。把它们拆成“订阅流”和“一次请求”，会直接影响后续 IPC API 的设计。

---

## 第八章：通过 preload 与 IPC 连接 UI（46:25～1:09:34）

### 22. 为什么不能在 React 中直接 `require('electron')`（46:25～49:55）

#### 翻译与总结

渲染进程中的 React 页面默认没有 Node.js/Electron 权限。虽然开启 `nodeIntegration` 或关闭 `contextIsolation` 后可以直接访问 Electron，但一旦页面发生 XSS，攻击代码也可能获得文件系统和系统 API 权限。

因此课程增加 preload：preload 在页面加载前运行，通过 `contextBridge` 只向 `window` 暴露经过包装的少量业务能力。

#### 我的讲解

preload 是权限适配层，不只是“方便调用 IPC”的工具：

```text
React 页面（低权限）
    ↓ window.electron.getStaticData()
preload（白名单 API + 参数转换）
    ↓ ipcRenderer.invoke('getStaticData')
主进程（高权限）
    ↓ 读取系统资源
```

不要暴露整个 `ipcRenderer`，而应暴露 `getStaticData()`、`sendFrameAction()` 这样的业务方法。Electron 29 起也不再允许把完整 `ipcRenderer` 经 `contextBridge` 传递。参见 [contextBridge](https://www.electronjs.org/docs/latest/api/context-bridge)。

### 23. `contextIsolation` 与 sandbox（49:55～50:50）

`contextIsolation` 让 preload 的全局环境与网页的 `window` 隔离，再由 `contextBridge.exposeInMainWorld()` 安全地复制允许的数据和函数；sandbox 则进一步限制 preload 可使用的 Node.js 能力。

当前 Electron 中 `contextIsolation` 和 renderer sandbox 都已有安全默认值，但仍建议在窗口配置中显式写出，便于审查并防止未来维护者误改。不要通过关闭它们解决开发中的导入问题。

### 24. 为什么课程使用 `preload.cts → preload.cjs`（50:50～53:25）

课程项目整体设置了 `"type": "module"`，主进程使用 ESM；但默认 sandboxed preload 不支持 ESM import，需要通过受限的 CommonJS `require('electron')` 获取 `contextBridge` 和 `ipcRenderer`。

```text
preload.cts                  # TypeScript CommonJS 源文件
    ↓ tsc
preload.cjs                  # CommonJS JavaScript 产物
```

`.cts/.cjs` 解决的是 **模块格式**，并不表示所有 preload 都必须放在 ASAR 外。Electron 官方说明 sandboxed preload 不能使用 ESM imports；非 sandbox 的 ESM preload 则必须显式使用 `.mjs`。参见 [Electron ESM](https://www.electronjs.org/docs/latest/tutorial/esm)。

### 25. 开发路径、生产路径与 `extraResources`（51:00～1:02:28）

#### 翻译与总结

开发时，preload 位于项目根目录的 `dist-electron/preload.cjs`。课程打包时通过 `extraResources` 把它复制到 macOS 应用的 `Contents/Resources/dist-electron/preload.cjs`，而应用主体位于 `Contents/Resources/app.asar`。生产路径从 `app.asar` 向上一层回到 `Resources`，再找到外置 preload。

```text
Electron Course.app/
└── Contents/
    ├── MacOS/
    │   └── Electron Course             # 应用可执行文件
    └── Resources/
        ├── app.asar                     # files 指定的应用代码
        └── dist-electron/
            └── preload.cjs              # extraResources 外置文件
```

#### 当前版本对照

课程通过 `app.getAppPath()` 加 `..` 离开 `app.asar`，虽然可以工作，但语义比较绕。当前读取 `extraResources` 更直接的写法是：

```ts
// 生产环境直接从 Electron 的资源目录定位外置文件
const preloadPath = path.join(
  process.resourcesPath,
  'dist-electron',
  'preload.cjs',
)
```

`process.resourcesPath` 就表示应用资源目录。electron-builder 的 `extraResources` 在 macOS 会复制到 `MyApp.app/Contents/Resources`，在 Windows/Linux 会复制到 `resources`。参见 [Electron process.resourcesPath](https://www.electronjs.org/docs/latest/api/process#processresourcespath-readonly) 和 [electron-builder Application Contents](https://www.electron.build/docs/contents/)。

视频把 `app.asar` 称为“假目录”，可以作为直觉理解，但它实际是 Electron 的应用归档格式；Electron 对部分 Node `fs` 操作做了透明适配。不是所有 ASAR 内文件都无法读取，真正需要外置的通常是可执行文件、原生模块或需要真实文件路径的资源。课程把 preload 外置，是这套路径设计的选择，不是 Electron 的普遍硬性要求。

### 26. 主进程推送：`webContents.send → ipcRenderer.on`（1:02:28～1:06:30）

#### 翻译与总结

主进程每 500ms 通过 `mainWindow.webContents.send('statistics', data)` 推送统计数据。preload 用 `ipcRenderer.on('statistics', ...)` 接收，再调用 React 提供的 callback。

这适合不要求回应的持续通知，但视频称其为“UDP 风格”只是类比：Electron IPC 并不是 UDP 网络协议。

#### 当前版本对照

preload 不应把原始 `IpcRendererEvent` 交给网页 callback，因为 event 包含 `sender` 等底层对象。只传业务 payload：

```ts
// preload 只把经过筛选的业务数据交给渲染进程
ipcRenderer.on('statistics', (_event, stats) => {
  callback(stats)
})
```

### 27. 请求—响应：`ipcRenderer.invoke → ipcMain.handle`（1:06:30～1:09:34）

#### 翻译与总结

React 需要静态数据时调用 `window.electron.getStaticData()`；preload 内部执行 `ipcRenderer.invoke('getStaticData')`；主进程通过 `ipcMain.handle()` 返回结果。调用方得到 Promise，因此可以 `await`。

```text
Renderer 调用方法
→ preload.invoke(channel)
→ ipcMain.handle(channel)
→ return 数据或 Promise
→ Renderer 得到结果
```

当前官方仍推荐用异步 `invoke/handle` 实现请求—响应，避免 `sendSync` 阻塞渲染进程。主进程还应验证 IPC 的 `event.senderFrame` 来源并校验参数；详见 [Electron IPC](https://www.electronjs.org/docs/latest/tutorial/ipc) 和 [安全清单](https://www.electronjs.org/docs/latest/tutorial/security#17-validate-the-sender-of-all-ipc-messages)。

### 28. React StrictMode 的“双执行”是在找副作用错误（57:00、1:05:00）

课程看到开发环境日志出现两次，将原因归于 React StrictMode。更准确地说，StrictMode 会在开发环境额外执行组件纯函数，并让 Effect 多经历一次 setup + cleanup，用来暴露不纯渲染和缺失清理的问题；生产环境不会因此固定执行两次。

因此正确做法不是忽略重复，而是让订阅返回 unsubscribe，并在 `useEffect` cleanup 中调用。React 官方说明：[StrictMode](https://react.dev/reference/react/StrictMode)。课程会在后续“Unsubscribing from Events”章节补上这一点。

---

## 第九章：让 IPC 具备类型安全（1:09:34～1:32:10）

### 29. 扩展全局 `Window` 类型（1:09:34～1:16:55）

#### 翻译与总结

preload 在运行时向 `window` 添加了 `electron`，但 React 的 TypeScript 默认不知道这个属性。课程建立 `types.d.ts`，定义统计数据、静态数据和 `Window.electron` 的 API，再让 UI 与 Electron 两套 tsconfig 都加载这份声明。

```ts
// 描述 preload 暴露给渲染进程的公开 API
interface Window {
  electron: {
    subscribeStatistics(
      callback: (statistics: Statistics) => void,
    ): UnsubscribeFunction

    getStaticData(): Promise<StaticData>
  }
}
```

这份声明只是类型契约，不会在运行时创建 `window.electron`；真正创建它的仍然是 `contextBridge.exposeInMainWorld()`。

#### 当前版本对照

小项目使用全局 `.d.ts` 很方便，但业务类型增多后，更推荐把 `Statistics`、IPC channel 等写成可显式导入的共享类型模块，只把 `Window` augmentation 保留为全局声明。这样能减少全局命名冲突，也更容易测试和拆包。

`compilerOptions.types` 主要用于控制自动加入的类型包。普通项目也可以通过 `include/files` 纳入本地 `.d.ts`，或者直接让它位于 tsconfig 已包含的源码范围内，避免依赖容易混淆的相对 `types` 配置。

### 30. `satisfies` 是校验，不是强制断言（1:15:30～1:17:25）

#### 翻译与总结

课程让 preload 暴露的对象 `satisfies Window['electron']`。如果漏方法、参数或返回值错误，TypeScript 会报错，同时对象本身仍保留更具体的推断类型。

```ts
// 校验对象符合公开 API，同时保留对象自身的精确类型
const electronApi = {
  getStaticData: () => ipcInvoke('getStaticData'),
} satisfies Window['electron']
```

相比之下，`as Window['electron']` 是告诉编译器“相信我”，可能把真实错误遮住。这里使用 `satisfies` 是正确且仍然推荐的写法。

### 31. 用事件映射约束 channel 与 payload（1:17:25～1:31:55）

#### 翻译与总结

Electron 原生 IPC 的 channel 是字符串、payload 接近无约束数据。课程建立 `EventPayloadMapping`：key 是 channel，value 是该 channel 对应的数据类型；然后只允许业务代码调用类型安全的 wrapper。

```ts
// 统一声明 channel 与数据类型之间的关系
type EventPayloadMapping = {
  statistics: Statistics
  getStaticData: StaticData
}

// key 决定 payload 类型
function ipcWebContentsSend<Key extends keyof EventPayloadMapping>(
  key: Key,
  payload: EventPayloadMapping[Key],
) {
  // 只有这一层接触 Electron 的弱类型边界
  webContents.send(key, payload)
}
```

这属于“类型安全适配器”模式：把不可避免的弱类型限制在边界层，业务代码全部通过受控接口访问。

#### 边界与改进

课程用一个 mapping 同时描述推送 payload 和 invoke 返回值，只适合当前简单场景。复杂应用应分别建模：

- renderer → main 的请求参数；
- invoke 的返回值；
- renderer → main 的单向事件；
- main → renderer 的推送事件。

否则当一个 invoke 同时具有请求参数和响应类型时，一个 value 类型不够表达完整协议。

### 32. TypeScript 类型安全不等于运行时安全（1:31:55～1:32:10）

TypeScript 编译后类型会消失。被篡改的页面、第三方 frame 或旧版本客户端仍然可以发送错误 payload。因此 IPC 边界还需要两种运行时校验：

1. 消息来自允许的 frame/origin；
2. payload 的真实结构符合协议。

类型 wrapper 主要防开发阶段写错；运行时 schema 或手写 guard 才能拒绝恶意/畸形数据。

---

## 第十章：IPC 来源校验（1:32:10～1:39:55）

### 33. 集中校验 `senderFrame`（1:32:10～1:39:55）

#### 翻译与总结

课程从 IPC event 取得 `senderFrame.url`：开发模式只允许 Vite 的 `localhost:5123`，生产模式只允许打包后的 `dist-react/index.html`。校验放进 `ipcMain.handle` wrapper 后，所有请求都会自动执行同一套检查。

集中校验比每个 handler 手写一次更可靠：安全规则成为不可绕过的边界，而不是依赖业务开发者记住。

#### 当前版本对照

课程只比较 URL，属于最小演示。Electron 当前安全清单明确要求验证所有 IPC 的 sender，并建议按 allowlist 校验 `senderFrame.origin`；同时提醒 `about:blank`、`blob:` 和 sandbox 文档的 URL 不能可靠表示控制者。[Electron Security：Validate the sender](https://www.electronjs.org/docs/latest/tutorial/security#17-validate-the-sender-of-all-ipc-messages)。

进一步建议：

- 开发环境比较完整 origin，例如 `http://localhost:5123`，不要只比较 host；
- 生产环境优先注册自定义协议，避免 `file://` 的 opaque origin；
- 对每个高权限 channel 做参数 schema 校验；
- 不要因为 sender 合法，就默认 payload 也可信。

课程的当前 wrapper 可见 [`src/electron/util.ts`](https://github.com/N-Ziermann-YouTube/electron-course/blob/main/src/electron/util.ts)。

---

## 第十一章：取消 IPC 订阅（1:39:55～1:43:55）

### 34. `on` 和 `off` 必须使用同一个函数引用

#### 翻译与总结

组件卸载后如果 IPC listener 仍存在，后续事件会继续调用已经失效的 callback；组件再次挂载还会增加新 listener，最终造成重复执行、内存增长和难以定位的 UI 问题。

课程让订阅函数返回 cleanup：

```ts
// preload：保存同一个 listener 引用，才能正确取消
function subscribeStatistics(callback: (value: Statistics) => void) {
  const listener = (_event: Electron.IpcRendererEvent, value: Statistics) => {
    callback(value)
  }

  ipcRenderer.on('statistics', listener)

  // 返回给 React 的取消订阅函数
  return () => ipcRenderer.off('statistics', listener)
}
```

React 中直接把它作为 Effect cleanup：

```ts
useEffect(() => {
  // React 会在组件卸载或 Effect 重新执行前调用返回函数
  return window.electron.subscribeStatistics((statistics) => {
    setStatistics(statistics)
  })
}, [])
```

这也解释了 StrictMode 为什么在开发环境执行额外的 setup + cleanup：正确实现清理后，重复检查不会留下两个 listener。

---

## 第十二章：数据可视化（1:43:55～2:00:24）

### 35. Recharts 的数据驱动结构（1:43:55～1:48:40）

#### 翻译与总结

课程用 Recharts 的 `AreaChart` 显示资源占用率：`data` 是对象数组，`dataKey="value"` 指定读取哪个字段，`YAxis domain={[0, 100]}` 固定百分比范围，`CartesianGrid`、`Area`、`XAxis/YAxis` 分别负责网格、曲线/填充和坐标轴。

`ResponsiveContainer` 的百分比尺寸来自父元素，因此父容器必须具有可计算的宽高，否则图表可能渲染为零尺寸或出现异常。这个约束在当前 Recharts 中仍然存在，参见 [Recharts Chart Size](https://recharts.github.io/en-US/guide/sizes/)。

### 36. 用自定义 Hook 管理时间序列订阅（1:48:40～1:53:00）

#### 翻译与总结

课程把 IPC 订阅、React state 和历史数据窗口封装成 `useStatistics(dataPointCount)`。每次收到新数据就追加到数组；超过最大点数时删除最旧的数据，形成固定长度的滑动窗口。

```ts
// 追加最新采样，并只保留最后 dataPointCount 个点
setStatistics((previous) => {
  return [...previous, nextStatistics].slice(-dataPointCount)
})
```

固定窗口的意义是控制内存和图表渲染成本。如果无限追加，即使页面只显示最近几十个点，数组和 DOM/绘图计算也会不断增长。

数据量很大时可以使用环形缓冲区；本课程几十个数据点，用数组已经足够，没必要过度抽象。

### 37. 把领域数据适配为图表数据（1:53:00～1:56:40）

`Statistics[]` 是业务数据，Recharts 需要 `{ value: number }[]`。课程用中间 `Chart` 组件完成适配，并把 `0～1` 的比例乘以 100 变成 `0～100` 百分比。

这里体现了一个有用边界：采集层统一保存归一化比例，展示层决定显示百分数、文本还是图表，避免 UI 格式污染系统数据模型。

### 38. 初始数据不足时补空点（1:56:40～1:59:15）

应用刚启动时只有一两个采样点，图表会随着数组增长不断改变横向分布。课程补齐 `undefined` 数据点，让数组从一开始就保持固定长度，曲线再逐步填满，从而稳定视觉布局。

需要注意：空点放在数组末尾还是开头决定曲线从左向右填充，属于产品表现选择；不要用 `0` 代替未知值，否则会制造“占用率为零”的虚假数据。

### 39. 不要把所有派生数据都套上 `useMemo`（1:54:00～1:56:00）

视频称“只要操作 state 得到新值，就应该使用 `useMemo`”，这个结论过度泛化。`map` 十几个点的成本非常小，直接计算通常更清晰：

```ts
// 数据量很小时直接派生即可，先保证代码清楚
const cpuUsage = statistics.map((item) => item.cpuUsage)
```

`useMemo` 只应作为性能优化：计算确实昂贵、依赖变化较少，或为了给 `memo` 子组件提供稳定引用时再使用。它不是语义保证，React 也可能丢弃缓存；启用 React Compiler 后，许多手工 memo 还会由编译器自动处理。参见 [React useMemo](https://react.dev/reference/react/useMemo)。

## 第十三章：Content Security Policy（2:00:24～2:06:53）

### 40. CSP 是渲染进程的“资源加载白名单”

#### 翻译与总结

控制台出现 Electron 安全警告，是因为页面没有设置安全的 Content Security Policy（CSP）。CSP 用来限制脚本、样式、图片、网络请求等资源可以从哪里加载；即使页面发生 XSS，攻击代码能做的事情也会受到限制。

课程在 `index.html` 中加入类似策略：默认只允许同源资源，脚本只允许自身，样式额外允许内联样式。`'self'` 不是“只允许本文件”，而是“只允许与当前页面同源的资源”。

```html
<!-- 默认只允许同源资源；脚本不允许任意内联执行 -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'"
/>
```

#### 我的讲解与当前版本对照

CSP 是纵深防御，不会代替 `contextIsolation`、sandbox、IPC sender/payload 校验。Electron 当前安全清单仍明确要求设置限制性 CSP，例如 `script-src 'self'`。[Electron Security：Define a CSP](https://www.electronjs.org/docs/latest/tutorial/security#7-define-a-content-security-policy)。

课程提到可以先用 “report-only” 观察违规再正式拦截，这个思路正确，但有一个重要边界：`Content-Security-Policy-Report-Only` **不能通过 `<meta>` 设置**，必须作为响应头发送；本地 Electron 页面可在 `session.webRequest.onHeadersReceived` 中注入响应头。[MDN：CSP Report-Only](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy-Report-Only)。

`style-src 'unsafe-inline'` 会削弱样式注入防护。课程的图表/React 内联 `style` 可能需要它，但当前更稳妥的做法是尽量使用外部 CSS、nonce/hash，或单独约束 `style-src-attr`，不要顺手把 `'unsafe-inline'` 加到 `script-src`。

---

## 第十四章：系统托盘（2:06:53～2:14:40）

### 41. 托盘图标是跨平台资源，不是普通网页图片

#### 翻译与总结

课程创建 `Tray`，再用 `Menu.buildFromTemplate` 添加 Show/Quit 菜单。图标需要进入安装包的 `resources`，开发和生产环境也要解析到不同路径。

macOS 的模板图应由黑色与透明通道构成，文件名以 `Template` 结尾；Retina 图使用相同基础名加 `@2x`。推荐尺寸是 16×16 与 32×32@2x，系统才能自动适配浅色/深色菜单栏。Windows 当前仍推荐 `.ico`，以获得更好的缩放效果。[Electron Tray](https://www.electronjs.org/docs/latest/api/tray)。

#### 我的讲解

托盘图、preload 和二进制一样，都是“运行时依赖”，不能因为源码目录存在就假设打包后仍在同一路径。课程用 `extraResources` 复制 assets 的方向正确；生产路径建议统一从 `process.resourcesPath` 开始解析，而不是依赖 `app.getAppPath() + '..'` 的目录巧合。

### 42. 必须保留 `Tray` 的长生命周期引用（小知识点）

将 `Tray` 保存为主进程模块级变量或应用状态的一部分，避免对象被垃圾回收后托盘图标意外消失；应用退出时再显式 `destroy()`。

---

## 第十五章：关闭窗口时隐藏到托盘（2:14:40～2:27:31）

### 43. “关闭窗口”与“退出应用”是两种意图

#### 翻译与总结

课程监听窗口 `close` 事件，默认 `preventDefault()` 并调用 `hide()`；macOS 同时调用 `app.dock.hide()`。只有应用真正要退出时才允许窗口关闭，因此用 `willClose` 标志区分两条路径：

- 用户点窗口关闭：`close` 先发生，拦截并隐藏；
- 调用 `app.quit()`：`before-quit` 先发生，把标志设为 `true`，随后 `close` 不再拦截。

托盘的 Show 菜单调用 `window.show()`；macOS 还要恢复 Dock 图标。Quit 菜单调用 `app.quit()`，从而走真正退出路径。

#### 我的讲解与重要修正

这个状态机对普通 `app.quit()` 成立，但**不能完整覆盖自动更新**。Electron 当前文档明确说明：`autoUpdater.quitAndInstall()` 会先关闭所有窗口，之后才触发 `before-quit`；此时课程的 `close` handler 可能提前拦截。需要同时监听 `autoUpdater` 的 `before-quit-for-update`，提前设置退出标志。[Electron app 生命周期](https://www.electronjs.org/docs/latest/api/app#event-before-quit)、[autoUpdater](https://www.electronjs.org/docs/latest/api/auto-updater#event-before-quit-for-update)。

另外，Windows 系统关机/注销时不保证触发 `before-quit`。退出标志只用于协调 UI 生命周期，关键数据仍应及时持久化，不能押在退出事件上。

“点关闭即隐藏”也属于产品策略：后台常驻应用适合这样做；普通工具最好提供设置并首次提示，否则用户会误以为进程已经退出。

---

## 第十六章：应用菜单与视图切换（2:27:31～2:40:03）

### 44. 应用菜单是整个平台级菜单树

#### 翻译与总结

`Menu.setApplicationMenu(Menu.buildFromTemplate(template))` 设置整个应用的菜单。顶层每一项都必须是 submenu；macOS 把应用菜单显示在屏幕顶部，Windows/Linux 通常显示在窗口顶部。macOS 的第一个 submenu 会固定显示应用名，所以课程不推荐插入隐藏占位项去“绕过”系统约定。

当前 Electron 仍采用这套模型。标准行为优先使用 `role`：例如 `{ role: 'quit' }`、`{ role: 'toggleDevTools' }`、`{ role: 'editMenu' }`，它会自动获得平台对应的文案、快捷键和原生行为，比手写 `click: () => app.quit()` 更稳。[Electron Application Menu](https://www.electronjs.org/docs/latest/tutorial/application-menu)。

### 45. 生产环境隐藏 DevTools 菜单不是安全边界

课程只在开发模式显示“打开 DevTools”，这是合理的产品配置；但它只是减少普通用户入口，不能阻止能修改本地应用的人调试。真正的安全边界仍然是渲染进程隔离、最小 preload API、IPC 校验和 CSP。

### 46. 原生菜单驱动 React：仍然通过受控 IPC

课程为 `CPU | RAM | storage` 定义联合类型，菜单点击后由主进程向 renderer 推送 `changeView`，preload 暴露订阅函数，React Effect 订阅并在 cleanup 中取消，最后用 state 选择图表数据。

这条链路是：

`原生菜单 → main → webContents.send → preload → renderer state → UI`

它说明原生菜单不应直接“摸”React 内部状态，而应像外部设备一样发送领域事件。这里仅从三个小数组中选一个，不需要 `useMemo`；普通条件表达式或对象映射更清楚。

---

## 第十七章：自定义窗口标题栏（2:40:03～2:51:01）

### 47. `frame: false` 会把系统标题栏职责全部交给应用

#### 翻译与总结

课程用 `frame: false` 移除系统边框，然后在 React 中重建关闭、最小化、最大化按钮。好处是完全控制外观；代价是拖动区域、窗口控制、键盘与辅助功能、不同平台习惯都要自行恢复。

#### 当前版本对照

`frame: false` 现在仍可用，但如果目的只是把网页内容延伸到标题栏，当前 Electron 更推荐优先考虑 `titleBarStyle: 'hidden'`；Windows/Linux 可配合 `titleBarOverlay` 保留系统窗口控制，macOS 也可以保留 traffic lights。只有确实需要完全自绘控制按钮时再走纯 frameless 方案。[Electron Window Customization](https://www.electronjs.org/docs/latest/tutorial/window-customization)、[BaseWindow options](https://www.electronjs.org/docs/latest/api/structures/base-window-options)。

### 48. 当前写法是 `app-region: drag/no-drag`

课程使用 `-webkit-app-region: drag` 标记可拖动标题栏，并给按钮设置 `no-drag`。Electron 当前文档写法已经是未加前缀的 `app-region`：

```css
/* 标题栏空白区域用于拖动窗口 */
.titlebar {
  user-select: none;
  app-region: drag;
}

/* 交互元素必须恢复指针事件 */
.titlebar button {
  app-region: no-drag;
}
```

拖动区域会忽略 pointer events，所以按钮、输入框和菜单必须放在 `no-drag` 区域。开发时还可用 `ELECTRON_DEBUG_DRAGGABLE_REGIONS` 检查真实命中区域。[Electron Custom Window Interactions](https://www.electronjs.org/docs/latest/tutorial/custom-window-interactions)。

### 49. 窗口按钮使用 renderer → main 的单向 IPC

关闭/最小化/最大化不需要响应值，所以课程使用 `ipcRenderer.send` / `ipcMain.on`，而不是 `invoke/handle`。main 收到 `'close' | 'minimize' | 'maximize'` 后调用对应 `BrowserWindow` 方法，并继续执行 sender 校验。

还应补两点：

- payload 必须运行时校验为允许的联合值，不能只依赖 TypeScript；
- “最大化”按钮通常应在 `maximize()` 与 `unmaximize()` 之间切换，并根据窗口状态更新可访问名称；自绘按钮要提供 `aria-label` 和键盘焦点样式。

## 第十八章：Electron 测试策略（2:51:01～2:53:26）

### 50. 按边界选择测试，而不是争论哪种测试“最好”

#### 翻译与总结

课程把测试分为：

- E2E：启动真实 Electron，验证 UI、preload、IPC、主进程组合后的行为；
- 组件测试：只渲染复杂 React 组件；
- 单元测试：隔离主进程逻辑，并 mock 无法直接操作的原生能力。

课程选择 Playwright 做整体流程、Vitest 做 Tray 单元测试，因为 UI 很简单，没有展开组件测试。

#### 我的讲解

这个选择适合教学项目，但不要推导出“Electron 项目主要写 E2E”。更稳的结构是：纯函数和协议大量单测，renderer 复杂交互做组件测试，少量关键用户路径做 E2E，打包产物再做 smoke test。E2E 最接近真实环境，但速度慢、跨平台不稳定，不能替代低层测试。

---

## 第十九章：Playwright E2E（2:53:26～3:06:27）

### 51. Playwright 可以同时进入 renderer 与 main

#### 翻译与总结

课程通过 `_electron.launch()` 启动应用，`firstWindow()` 得到可按普通网页操作的 `Page`；点击 renderer 中的最小化按钮后，再用 `electronApp.evaluate()` 进入主进程，读取 `BrowserWindow.isMinimized()` 验证结果。

这正是 Electron E2E 的价值：一次测试跨过 `UI → preload → IPC → main → 原生窗口` 整条链路。`page.evaluate()` 运行在 renderer；`electronApp.evaluate()` 运行在 main，返回值必须可以跨进程序列化，不能把 `BrowserWindow` 或函数本身直接带出来。

#### 当前版本对照

Playwright 1.63 仍把 Electron 支持标记为 **experimental**，入口仍是 `_electron`，并支持 `firstWindow()`、`windows()`、`browserWindow(page)` 与 main-process `evaluate()`。[Playwright Electron](https://playwright.dev/docs/api/class-electron)、[ElectronApplication](https://playwright.dev/docs/api/class-electronapplication)。

课程通过初始化向导安装 Chromium并保留一个 browser project；对纯 Electron E2E 来说，这不是必需条件。`_electron.launch()` 启动的是项目中的 Electron 可执行文件，不依赖 Playwright 下载的 Chromium。只有同时运行普通网页测试时才需要浏览器 binary/project。

### 52. 测试开发服务器，不等于测试发布包

课程让 Playwright `webServer` 启动 Vite，再以 development 环境启动 Electron，优点是无需每次打包、执行快；但它没有覆盖：

- `file://` 或自定义协议下的生产加载路径；
- `resources`、preload 与图片是否真正进入安装包；
- CSP、asar、权限、签名和自动更新；
- Windows/macOS/Linux 的原生差异。

因此建议保留两层：日常 E2E 测开发模式；CI/发布前至少用 `electron-builder --dir` 或最终安装产物跑一条生产 smoke test，并在目标 OS 矩阵验证原生功能。

### 53. 等待“业务就绪信号”，不要手写无期限轮询

课程发现 `firstWindow()` 后菜单/preload 偶尔还未准备好，于是每 100ms 检查一次 `window.electron`。发现竞态的方向正确，但手写 `setInterval + Promise` 没有超时，失败时会永久挂起。

当前写法优先使用 Playwright 自带等待：`page.waitForFunction()`、locator 的 `waitFor()`，或渲染稳定的 `data-testid="app-ready"` 后用 auto-retrying assertion。主进程状态也可用 `expect.poll()` 重试。[Playwright Assertions](https://playwright.dev/docs/test-assertions)。

另一个重要点：每个并发 worker 应使用独立的临时 `userData` 路径，或明确串行运行，否则多个 Electron 实例可能共享配置、缓存或单实例锁，制造随机失败。

### 54. 定位元素优先使用角色与可访问名称（小知识点）

课程用 `#minimize` 点击按钮能工作；当前 Playwright 更推荐 `getByRole('button', { name: '最小化' })`，它同时验证可访问性语义，也比 CSS 结构选择器更抗重构。

---

## 第二十章：Vitest 单元测试（3:06:27～3:19:19）

### 55. Mock 的目标是隔离边界，不是复制整个 Electron

#### 翻译与总结

课程测试 `createTray()` 时，不启动真实应用，而是 mock `Tray`、`Menu.buildFromTemplate`、`app.getAppPath()`、`app.dock.show()` 和 `app.quit()`。随后取出传给 `buildFromTemplate` 的菜单模板，手动调用 Show/Quit 的 `click`，断言窗口显示与退出函数被调用。

这能快速验证“菜单项与动作的连接关系”，但它只证明自己的 JavaScript 逻辑，不能证明真实托盘能在某个 Linux 桌面、Windows 缩放或 macOS 菜单栏中正常工作。

### 56. `as any as BrowserWindow` 暴露了依赖过宽

课程为了只 mock `show()`，把一个小对象强转成完整 `BrowserWindow`。这能让演示通过，但类型系统已经无法保护测试。更好的设计是让函数只依赖实际需要的能力：

```ts
// 只声明创建托盘真正需要的窗口能力
type TrayWindow = Pick<Electron.BrowserWindow, 'show'>

// 参数越窄，生产代码和测试替身都越容易维护
function createTray(mainWindow: TrayWindow) {
  // 创建托盘菜单
}
```

还可以把 `buildTrayTemplate(dependencies)` 提取成纯函数，单测模板与 click 行为；再用一个很薄的集成层把模板交给 Electron。这样测试不必读取 `mock.calls[0][0]` 的内部结构，也无需大量强制断言。

### 57. 当前 Vitest 推荐类型安全的模块 mock

课程写 `vi.mock('electron', factory)`，当前仍可用；Vitest 5 更推荐传动态 import，使 factory 返回值获得类型检查与重构支持：

```ts
vi.mock(import('electron'), () => ({
  // 只替换本测试会触达的 Electron 边界
  Tray: vi.fn(),
  Menu: { buildFromTemplate: vi.fn() },
}))
```

`vi.mock` 会被提升到 imports 之前，因此 factory 里不能随意引用之后声明的变量；需要共享状态时使用 `vi.hoisted()`，并在每个测试前清理 mock，避免调用次数互相污染。[Vitest Mocking Modules](https://vitest.dev/guide/mocking/modules)。

---

## 第二十一章：最终 UI 整理（3:19:19～3:33:03）

### 58. 可点击项目应保留真实 `<button>` 语义

课程把 CPU/RAM/Storage 选择项做成 `<button>`，这是正确方向：天然支持键盘、焦点和可访问树。使用 `all: unset` 清除默认样式后，必须补回清晰的 `:focus-visible`，否则键盘用户看不到焦点位置。

### 59. 异步静态数据 Hook 需要 loading/error/取消语义

课程用 `useEffect` 调用 `window.electron.getStaticData()`，将结果保存到 state；未加载时用空字符串。这是最小可运行写法，但真实应用至少应区分 loading 与 error，并防止组件卸载后继续更新状态。静态数据只需读取一次，也可在应用级缓存，不必让多个组件各发一次 IPC。

### 60. 配置映射比重复分支更适合三个视图

CPU/RAM/Storage 的标题、单位、颜色和数据源可以放进一个 `Record<View, ViewConfig>`，由 `activeView` 统一索引。颜色查表是常数级操作，无需 `useMemo`；视频再次为一个极小计算添加 memo，收益几乎为零。

本章其余内容主要是 CSS Grid、间距、颜色与组件拆分，属于普通 React/CSS 实现，没有新增 Electron 核心知识，因此不再逐行展开。

---

## 全课主线总结

这门课真正值得保留的主线是：

`main 掌握系统权限 → preload 暴露最小 API → renderer 只做 UI → IPC 建模并运行时校验 → builder 明确资源边界 → E2E 验证主链路`

需要重点更新的地方有五个：

1. 当前 Electron 默认已有 renderer sandbox，但仍要显式理解并保持隔离；
2. 生产资源从 `process.resourcesPath` 解析更直接；
3. CSP report-only 不能写在 `<meta>`；
4. 自定义标题栏优先评估 `titleBarStyle/titleBarOverlay`，CSS 使用 `app-region`；
5. Playwright Electron 仍是实验能力，开发模式 E2E 不能代替真实打包产物和跨平台验证。

## 参考资料

- [课程源码仓库](https://github.com/N-Ziermann-YouTube/electron-course)
- [Electron 官方文档](https://www.electronjs.org/docs/latest/)
- [Electron 安全清单](https://www.electronjs.org/docs/latest/tutorial/security)
- [electron-builder 文档](https://www.electron.build/)
- [Playwright Electron 文档](https://playwright.dev/docs/api/class-electron)
- [Vitest 文档](https://vitest.dev/)
- [Vite 官方文档](https://vite.dev/)
