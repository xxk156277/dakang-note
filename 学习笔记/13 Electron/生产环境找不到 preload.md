结论：这一段实际讲了两个独立问题：

1. 为什么 preload 必须输出为 CommonJS 的 `preload.cjs`。
2. 打包后 `app.asar` 与外置 `preload.cjs` 分别位于哪里。

字幕范围约为 [57:17～1:02:35 (line 8654)](/Users/xuxiaokang/Downloads/kiss-subtitles-fP-371MN0Ck_1790262261006.vtt:8654)。

## 整理后的中文翻译

### 57:17～59:28：

> 开发模式中一切正常，但执行 `npm run dist:mac` 打包后，页面什么都没有渲染。
> 
> 打开开发者工具，可以看到 `window.electron` 是 `undefined`，并提示无法加载 preload 脚本。这是因为我们没有告诉 electron-builder 把这个文件作为独立资源复制进应用。
> 
> 我们有意把源文件命名为 `preload.cts`，编译后会生成 `preload.cjs`。它需要作为一个单独文件，通过 `BrowserWindow` 的 `preload` 路径加载。
> 
> 因此进入 `electron-builder.json`，配置 `extraResources`：
> 
> `dist-electron/preload.cjs`
> 
> `dist-electron` 是 Electron TypeScript 编译结果所在目录。`preload.cts` 会被编译为 `preload.cjs`，随后 electron-builder 会把它复制到生产应用的资源目录。
> 
> 再次打包后，应用恢复正常。`window.electron` 中也出现了我们通过 `contextBridge` 暴露的两个函数。

课程的真实配置是：

```js
{
  // 进入 app.asar 的应用代码
  "files": ["dist-electron", "dist-react"],

  // 额外复制到 app.asar 外部的独立资源
  "extraResources": [
    "dist-electron/preload.cjs",
    "src/assets/**"
  ]
}
```

参见课程的 [electron-builder.json](https://raw.githubusercontent.com/N-Ziermann-YouTube/electron-course/main/electron-builder.json)。

### 59:30～1:02:28：打包目录层级

> 为了理解开发环境和生产环境的路径为什么不同，我们进入 macOS 构建目录。
> 
> `mac-arm64` 中有一个 `.app` 应用包。进入其中的 `Contents`，可以看到 `MacOS` 和 `Resources`。
> 
> `MacOS` 中是实际可执行程序；`Resources` 中包含 `app.asar` 和我们通过 `extraResources` 复制进来的文件。
> 
> `app.asar` 包含应用的大部分代码。外部的 `dist-electron/preload.cjs` 则保持项目中的目录结构，直接位于 `Resources` 下。
> 
> 生产环境中，应用代码逻辑上位于 `app.asar` 内。为了访问外部的 preload，需要先通过 `..` 离开 `app.asar`，回到 `Resources`，再进入 `dist-electron/preload.cjs`。

对应目录可以简化为：

```
dist/
├── Electron-Course.dmg            # 最终分发的磁盘镜像
└── mac-arm64/                     # electron-builder 的未压缩构建目录
    └── Electron Course.app/       # 真正的 macOS 应用包
        └── Contents/
            ├── MacOS/
            │   └── Electron Course # 应用可执行文件
            └── Resources/
                ├── app.asar        # 主进程代码和 React 构建产物
                ├── dist-electron/
                │   └── preload.cjs # extraResources 复制的 preload
                └── src/assets/     # 其他外置资源
```

严格来说，视频查看的是 `.app` 内部结构，不是把 `.dmg` 当成目录。DMG 只是用来分发 `.app` 的磁盘镜像。

## 为什么必须使用 preload

核心链路是：

```
React 渲染进程
    ↓ window.electron.getStaticData()
preload + contextBridge
    ↓ ipcRenderer.invoke()
Electron 主进程
    ↓ 访问系统能力
文件系统、CPU、内存等
```

React 页面不应该直接获得完整的 Node.js/Electron 权限。preload 只暴露几个受控方法：

```
// 只暴露明确允许调用的业务能力
contextBridge.exposeInMainWorld('electron', {
  getStaticData: () => ipcRenderer.invoke('getStaticData'),
})
```

如果把整个 `ipcRenderer` 或 Electron API 暴露给页面，页面中的恶意代码就可能发送任意 IPC 请求。Electron 官方也建议为每个允许的功能包装独立方法。[Preload 官方说明](https://www.electronjs.org/docs/latest/tutorial/tutorial-preload)、[Context Isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation)。

## 为什么是 `.cjs`

课程项目的 `package.json` 使用：

```
{
  // 普通 .js 文件默认被当作 ESM
  "type": "module"
}
```

但该 preload 在默认沙箱环境中不能使用 ESM import，需要：

```
// 沙箱 preload 使用受限的 CommonJS require
const electron = require('electron')
```

因此源文件写成：

```
preload.cts  → TypeScript 编译 → preload.cjs
```

- `.cts`：明确告诉 TypeScript，这是 CommonJS TypeScript。
- `.cjs`：明确告诉 Electron/Node，这是 CommonJS JavaScript。
- `preload`：只是文件角色名称。

Electron 官方也说明：沙箱 preload 不支持 ESM import，应通过 CommonJS `require('electron')` 加载 Electron API。[Electron ESM 说明](https://www.electronjs.org/docs/latest/tutorial/esm)。

最后需要纠正视频的一点：`.cjs` 与“必须放在 `app.asar` 外面”不是同一件事。`.cjs` 解决模块格式问题；`extraResources` 解决课程这套路由设计中的文件位置问题。课程通过 `../dist-electron/preload.cjs` 主动访问外置文件，这是它选择的打包方案，并非所有 Electron 项目的强制要求。