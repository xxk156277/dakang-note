# Electron 学习笔记（下）

> 更新时间：2026-09-30  
> 文档口径：Electron 44.4.5。具体 API 仍以项目锁定的 Electron 版本为准。  
> 前置笔记：[[01 Electron]]、[[02 electron-vite]]

这一篇承接上篇的安全、IPC 和窗口生命周期，补齐剩余面试主线：

```text
系统能力 → 后台任务 → 性能与恢复 → 打包发布 → 测试 → 技术选型
```

---

## 1. 应用内快捷键与全局快捷键

应用内保存、复制、刷新等操作，通常使用菜单 `accelerator` 或 Renderer 的键盘事件。只有“应用失去焦点后仍必须响应”的能力，才考虑 `globalShortcut`。

全局快捷键需要注意：

- 在 `app.whenReady()` 之后注册；
- 注册可能因为被其他应用占用而失败；
- 应用退出前调用 `unregister()` 或 `unregisterAll()`；
- Main 收到回调后，通过目标窗口的 `webContents.send()` 更新页面；
- 全局快捷键是稀缺的系统资源，不要为普通页面操作滥用。

### 检查题

应用中的 `Ctrl/Cmd + S` 保存功能，通常应该使用全局快捷键吗？为什么？

### 标准回答

> 通常不应该。保存只需要在应用获得焦点时生效，用菜单 `accelerator` 或页面键盘事件即可。全局快捷键在应用失焦后仍会占用系统组合键，容易与其他软件冲突，还需要处理注册失败和退出清理。只有全局唤起窗口、全局录音等跨应用场景才适合使用 `globalShortcut`。

官方资料：[globalShortcut](https://www.electronjs.org/docs/latest/api/global-shortcut)

---

## 2. 原生菜单与右键菜单

菜单由 Main 创建，因为它属于操作系统 UI。优先使用 Electron 提供的 `role`，例如 `copy`、`paste`、`quit`，而不是自己重复实现系统行为。

```ts
const template: Electron.MenuItemConstructorOptions[] = [
  {
    label: '文件',
    submenu: [
      {
        label: '保存',
        accelerator: 'CommandOrControl+S',
        click: () => {
          // 菜单事件发生在 Main，再通知目标 Renderer 保存。
          mainWindow?.webContents.send('document:save-requested')
        },
      },
      { type: 'separator' },
      {
        // 使用系统角色可以自动适配平台行为和文案。
        role: 'quit',
      },
    ],
  },
]

const menu = Menu.buildFromTemplate(template)
Menu.setApplicationMenu(menu)
```

右键菜单通常监听 `webContents` 的 `context-menu` 事件，再使用 `menu.popup()`。菜单点击后的数据依然要通过明确的业务事件传给 Renderer，不能暴露通用执行能力。

### 检查题

为什么复制、粘贴、退出等菜单项优先使用 `role`，而不是手写 `click`？

### 标准回答

> `role` 会复用操作系统的标准行为、快捷键、可用状态和平台差异。例如 macOS 的应用菜单结构与 Windows 不同，使用 `role` 更符合原生体验，也减少自己实现剪贴板或退出逻辑时的错误。只有业务特有行为才需要自定义 `click`。

官方资料：[Menu](https://www.electronjs.org/docs/latest/api/menu)

---

## 3. Tray 托盘

Tray 适合后台常驻应用。它必须在 `app.whenReady()` 后创建，并保留强引用，否则对象被垃圾回收后，托盘图标可能消失。

```ts
let tray: Tray | null = null

app.whenReady().then(() => {
  // 保留全局引用，避免 Tray 被垃圾回收。
  tray = new Tray(trayIconPath)

  const menu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    {
      label: '退出',
      click: () => app.quit(),
    },
  ])

  tray.setContextMenu(menu)
})

app.on('will-quit', () => {
  // 主动释放系统托盘资源。
  tray?.destroy()
  tray = null
})
```

Tray 与上篇的窗口关闭逻辑必须配合：普通 `close` 可以隐藏窗口，托盘“退出”则必须允许真正销毁窗口和退出进程。

### 检查题

为什么 `const tray = new Tray(...)` 只写在局部函数中可能有问题？

### 标准回答

> 局部函数结束后没有持续引用 `Tray` 对象，它可能被垃圾回收，导致托盘图标消失或事件失效。通常在 Main 模块级保存 `Tray` 引用，并在应用退出时主动销毁。

官方资料：[Tray](https://www.electronjs.org/docs/latest/api/tray)

---

## 4. 系统通知

原生通知由 Main 统一创建更容易控制来源、点击行为和窗口恢复。创建前先判断平台是否支持。

```ts
function showTaskCompletedNotification(): void {
  if (!Notification.isSupported()) return

  const notification = new Notification({
    title: '任务完成',
    body: '图片压缩已经完成。',
  })

  notification.on('click', () => {
    // 通知点击发生在 Main，需要显式定位并恢复窗口。
    mainWindow?.show()
    mainWindow?.focus()
    mainWindow?.webContents.send('task:open-result')
  })

  notification.show()
}
```

不要把通知正文、跳转地址等敏感参数直接交给不可信 Renderer；Main 应根据固定业务事件构造通知，并对跳转目标做白名单校验。

### 检查题

用户点击系统通知后，为什么不能直接在回调中调用 React 的 `setState`？

### 标准回答

> 系统通知对象和点击回调运行在 Main，而 React 状态属于某个 Renderer。Main 应先找到目标窗口，再通过 `webContents.send()` 发送固定业务事件；Preload 过滤事件参数后，Renderer 才更新 React 状态。

官方资料：[Notification](https://www.electronjs.org/docs/latest/api/notification)

---

## 5. 使用 `safeStorage` 保存敏感数据

Token、刷新凭证等敏感信息不应以明文写入 `localStorage`、JSON 配置或日志。可以由 Main 使用 `safeStorage` 加密，再把密文写入磁盘。

```ts
async function saveToken(token: string): Promise<void> {
  // 只在 Main 中接触明文 Token。
  const available = await safeStorage.isAsyncEncryptionAvailable()
  if (!available) {
    throw new Error('当前系统加密能力不可用')
  }

  const encrypted = await safeStorage.encryptStringAsync(token)

  // 磁盘中只保存密文 Buffer。
  await fs.writeFile(tokenFilePath, encrypted)
}
```

边界：

- macOS 使用 Keychain，Windows 使用 DPAPI；
- Linux 的安全强度取决于桌面环境的密钥存储；
- Linux 若后端为 `basic_text`，不能把它当成强加密；
- `safeStorage` 不是远程密钥管理系统，也不能防住已经控制当前系统用户的恶意进程；
- Renderer 不应获得解密后的长期凭证。

### 检查题

为什么用了 `safeStorage`，仍然不能把解密后的 Token 返回给 Renderer 保存？

### 标准回答

> `safeStorage` 只解决静态存储时的保护。Token 一旦返回 Renderer，就会重新暴露给页面脚本和 XSS。正确做法是让 Main 持有和使用凭证，Renderer 只调用固定业务 API，不接触长期明文密钥。

官方资料：[safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage)

---

## 6. 单实例与 Deep Link

桌面应用通常只允许一个主实例。第二次启动时，应把参数交给已有实例并聚焦窗口，而不是启动两个互相竞争数据库、端口或托盘的 Main。

```ts
const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  // 已有主实例时，当前实例立即退出。
  app.quit()
} else {
  app.on('second-instance', (_event, commandLine) => {
    // Windows/Linux 的 Deep Link 常从启动参数中传入。
    const deepLink = commandLine.find((value) => value.startsWith('myapp://'))
    if (deepLink) handleDeepLink(deepLink)

    mainWindow?.show()
    mainWindow?.focus()
  })
}
```

macOS 的 `open-url` 监听需要尽早注册，不能等所有异步初始化完成后再注册，否则可能错过冷启动 URL。

Deep Link 仍然属于不可信输入。必须使用 `new URL()` 解析，并对白名单动作、资源 ID 和参数长度做校验，不能把参数直接拼接为文件路径、Shell 命令或网页地址。

### 检查题

Deep Link 已经注册成应用专属协议，为什么仍然必须校验参数？

### 标准回答

> 专属协议只决定由哪个应用接收 URL，不证明 URL 内容可信。浏览器、其他应用或攻击者都可以构造 `myapp://...`。Main 必须校验 action、来源语义和参数，再映射成固定业务操作，不能直接执行 URL 中携带的路径或命令。

官方资料：[Deep Links](https://www.electronjs.org/docs/latest/tutorial/launch-app-from-url-in-another-app)、[单实例锁](https://www.electronjs.org/docs/latest/api/app#apprequestsingleinstancelockadditionaldata)

---

## 7. 后台任务放在哪里

先按任务类型选择位置：

| 任务 | 推荐位置 | 原因 |
| --- | --- | --- |
| 普通异步文件/网络 I/O | Main 的异步 API | 不阻塞事件循环即可 |
| Renderer 数据计算 | Web Worker | 不阻塞页面交互 |
| Main 的 CPU 密集计算 | `worker_threads` | 与 Main 共享 Node 生态，但计算在线程中执行 |
| 长时间、可独立崩溃的 Node 任务 | `utilityProcess` | 独立进程、消息通信、便于隔离生命周期 |
| 外部可执行程序 | `child_process` | 调用 FFmpeg、Git 等真实系统程序 |

`utilityProcess.fork()` 类似 `child_process.fork()`，但由 Electron/Chromium 的服务进程体系启动。它能隔离 CPU 占用和崩溃，但不等于自动获得最小权限沙箱；仍要限制输入、环境变量和可访问路径。

```ts
const worker = utilityProcess.fork(workerEntryPath)

worker.on('message', (message) => {
  // Main 收到子进程结果后，再转发给仍存活的窗口。
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('task:result', message)
  }
})

worker.on('exit', (code) => {
  // 记录退出码，并把任务转换成成功、失败或取消状态。
  console.log('后台进程退出', code)
})
```

### 检查题

为什么把图片压缩函数声明为 `async`，仍然可能阻塞 Main？应该怎么处理？

### 标准回答

> `async` 只让函数返回 Promise，不会创建线程。同步压缩仍在 Main 的事件循环线程执行，会阻塞窗口、IPC 和应用生命周期。CPU 密集任务应放到 `worker_threads` 或 `utilityProcess`；外部工具则使用 `child_process`，Main 只负责调度和状态管理。

官方资料：[Performance](https://www.electronjs.org/docs/latest/tutorial/performance)、[utilityProcess](https://www.electronjs.org/docs/latest/api/utility-process)

---

## 8. 长任务的进度、取消与状态机

长任务不能只设计成“调用一个 Promise，等几分钟返回”。更稳定的协议是：

```text
Renderer 发起任务
  → Main 返回 jobId
  → Main/Worker 持续推送进度
  → Renderer 可以请求取消
  → Main 返回 completed / failed / canceled
```

建议状态：

```ts
type JobStatus =
  | 'idle'
  | 'running'
  | 'completed'
  | 'failed'
  | 'canceled'
```

核心要求：

- Main 保存 `jobId → worker/AbortController/ownerWindow`；
- 进度事件包含 `jobId`，避免多任务串线；
- Renderer 卸载时只清理监听器，不要误删其他页面的监听；
- 取消要落到真实任务：`abort()`、终止 Worker 或向子进程发送取消消息；
- 窗口关闭后停止向已销毁的 `webContents` 发送消息；
- 进程异常退出必须落为 `failed`，不能把“无结果”当成功。

### 检查题

为什么长时间任务不适合只用一次 `invoke/handle` 一直等到最终结果？

### 标准回答

> `invoke/handle` 适合一次请求对应一次结果，但长任务还需要进度、取消、多任务区分、窗口关闭处理和异常恢复。更好的方式是 `invoke` 启动任务并返回 `jobId`，Main 通过固定事件推送进度，另设取消命令，最终以明确终态结束。

---

## 9. 性能诊断与优化顺序

Electron 性能问题要先区分进程，不能只说“页面卡”：

1. Main 是否被同步 I/O、同步 IPC 或 CPU 任务阻塞；
2. Renderer 是否有长任务、频繁重渲染、超大 DOM；
3. 是否创建了过多 `BrowserWindow`；
4. 隐藏窗口是否一直占用 Renderer 内存；
5. 启动阶段是否同步加载大量依赖和配置；
6. 后台 Worker/UtilityProcess 是否泄漏。

诊断工具：

- Renderer：Chrome DevTools Performance、Memory、Network；
- Main：`--inspect`、Node CPU/Heap Profile；
- 多进程：Chrome Tracing、`app.getAppMetrics()`；
- 业务层：启动耗时、窗口首显、任务耗时、崩溃率、内存基线。

常见优化：

- Main 使用异步 I/O；
- 重模块延迟加载；
- 首屏只加载必要数据；
- `show: false`，在适当时机再显示窗口；
- 列表虚拟化，避免隐藏窗口保留不必要的大量状态；
- 设置明确性能预算，而不是凭感觉优化。

### 检查题

窗口执行 `hide()` 后为什么内存通常不会明显下降？

### 标准回答

> `hide()` 只改变可见性，`BrowserWindow`、Renderer、DOM、JS 堆和 IPC 监听仍然存在。若窗口需要快速恢复可以保留；若长期不用且内存重要，应保存必要状态后销毁窗口，并在下次使用时重建。

官方资料：[Performance](https://www.electronjs.org/docs/latest/tutorial/performance)、[调试 Main](https://www.electronjs.org/docs/latest/tutorial/debugging-main-process)

---

## 10. 卡死、崩溃与恢复

关键事件：

- `webContents.on('unresponsive')`：页面长时间无响应；
- `webContents.on('responsive')`：页面恢复；
- `webContents.on('render-process-gone')`：Renderer 已退出；
- `app.on('child-process-gone')`：GPU、Utility 等子进程退出；
- `webContents.on('did-fail-load')`：页面加载失败。

```ts
mainWindow.webContents.on('render-process-gone', (_event, details) => {
  // 记录退出原因和退出码，便于区分崩溃、OOM 和正常终止。
  logger.error('Renderer 已退出', details)

  // 采用有次数上限的恢复策略，避免无限重载崩溃循环。
  scheduleBoundedWindowRecovery()
})
```

恢复原则：

1. 先记录版本、平台、内存、页面、任务状态和退出原因；
2. 区分 Renderer 崩溃、Main 崩溃、UtilityProcess 失败；
3. 只做有限次数重试；
4. 业务状态定期持久化，不能等崩溃时才保存；
5. 崩溃报告要遵循隐私要求，不上传 Token、文件内容等敏感数据。

### 检查题

监听到 `render-process-gone` 后，为什么不应该无条件无限 `reload()`？

### 标准回答

> 如果崩溃来自确定性代码错误、资源损坏或 OOM，无限重载会形成崩溃循环并持续消耗资源。应该记录原因、限制重试次数、恢复必要业务状态；超过阈值后展示降级页面或引导重启，并保留可诊断日志。

官方资料：[webContents 进程事件](https://www.electronjs.org/docs/latest/api/web-contents)、[crashReporter](https://www.electronjs.org/docs/latest/api/crash-reporter)

---

## 11. 休眠、恢复与系统退出

桌面应用会经历系统休眠、网络中断、锁屏和强制关机。可以使用 `powerMonitor` 监听 `suspend`、`resume`、`lock-screen` 等事件。

```ts
powerMonitor.on('suspend', () => {
  // 暂停轮询和非必要后台任务。
  pauseBackgroundTasks()
})

powerMonitor.on('resume', () => {
  // 系统时间和网络可能已经变化，需要重新校验连接与任务状态。
  void reconnectAndRefreshState()
})
```

不要只在 `before-quit` 时保存关键状态，因为进程崩溃、断电或部分系统退出路径可能没有完整清理机会。关键状态应该增量持久化，并保证重复恢复是幂等的。

### 检查题

为什么不能只依赖 `before-quit` 保存用户正在编辑的数据？

### 标准回答

> `before-quit` 只覆盖正常退出，无法保证在崩溃、断电、强制结束进程等场景执行。应在编辑过程中做节流或事务式增量保存，退出事件只负责最后一次尽力刷新，而不是唯一的数据保护机制。

官方资料：[powerMonitor](https://www.electronjs.org/docs/latest/api/power-monitor)

---

## 12. 从源码到安装包的完整链路

需要明确 `electron-vite` 和打包工具的边界：

```text
TypeScript / React 源码
  → electron-vite build
  → out/main + out/preload + out/renderer
  → electron-builder / Electron Forge
  → app.asar + resources + Electron Runtime
  → dmg / exe / AppImage 等安装产物
```

重点配置：

- `package.json.main` 必须指向构建后的 Main 入口；
- `files` 决定哪些应用文件进入安装包；
- `extraResources` 放模型、二进制、模板等外部资源；
- `asarUnpack` 放必须拥有真实文件路径的原生模块或可执行文件；
- 生产环境不能依赖开发服务器地址；
- 资源路径以 `process.resourcesPath`、`app.getAppPath()` 等运行时位置计算；
- 必须实际安装并启动打包产物，不能只验证 `electron-vite dev`。

### 检查题

为什么开发环境正常，打包后却经常出现“找不到模块或资源文件”？

### 标准回答

> 开发环境直接访问源码、完整 `node_modules` 和项目路径；安装包只包含打包配置选中的文件，路径也变成 `app.asar` 与 `resources`。常见原因包括 external 依赖未随包发布、资源漏配 `files/extraResources`、原生模块未重建、代码假设了源码目录或依赖开发环境变量。

相关笔记：[[02 electron-vite]]  
官方/工具资料：[Application Packaging](https://www.electronjs.org/docs/latest/tutorial/application-distribution)、[electron-builder 配置](https://www.electron.build/configuration.html)

---

## 13. ASAR、外部资源与用户数据

ASAR 是 Electron 的应用资源归档格式，主要作用是整理文件、减少零散文件数量，并不是加密方案。

边界：

- ASAR 内容通常按只读虚拟目录访问；
- `.node` 原生模块、需要真实路径的动态库和外部可执行文件可能需要 `asarUnpack`；
- 大模型、FFmpeg、数据库模板等常放 `extraResources`；
- 用户配置、缓存、数据库应写入 `app.getPath('userData')`；
- 更新时应用目录可能被整体替换，不能把用户数据写在安装目录；
- 需要防篡改时考虑代码签名、ASAR Integrity 和 Fuses，而不是把 ASAR 当密码箱。

```ts
const userConfigPath = path.join(
  // 用户可写且升级时保留的应用数据目录。
  app.getPath('userData'),
  'config.json',
)

const bundledBinaryPath = path.join(
  // 安装包随附资源所在目录。
  process.resourcesPath,
  'bin',
  binaryName,
)
```

### 检查题

为什么不能把用户配置写入 `app.asar` 或安装目录旁边？

### 标准回答

> ASAR 是只读归档，安装目录也可能没有写权限，并且应用更新时可能被替换。用户数据应写入 `app.getPath('userData')` 等系统约定目录，应用资源则保持只读，二者生命周期必须分离。

官方资料：[ASAR Archives](https://www.electronjs.org/docs/latest/tutorial/asar-archives)

---

## 14. 代码签名与 macOS 公证

打包生成安装文件不等于可安全发布。

- macOS：通常先代码签名，再上传 Apple notarization（公证）；
- Windows：对应用和安装器进行代码签名，减少 SmartScreen 警告并证明发布者身份；
- 签名身份需要稳定，否则 macOS Keychain、自动更新等能力可能无法把两个版本识别为同一应用；
- 签名证书和密码放在 CI Secret/系统密钥服务中，不能提交到仓库；
- 安装器、应用本体、辅助进程和随附二进制都要检查签名结果。

代码签名证明“产物由谁发布、签名后是否被篡改”，不会隐藏 JavaScript，也不能替代应用自身的安全设计。

### 检查题

代码签名和 ASAR 分别解决什么问题？

### 标准回答

> ASAR 主要是应用资源归档，并不证明发布者，也不是加密。代码签名把发布者身份和产物完整性绑定起来，操作系统可以检测签名后的文件是否被修改；macOS 公证则由 Apple 对提交产物进一步扫描和登记。它们不能替代 CSP、沙箱和 IPC 权限控制。

官方资料：[Code Signing](https://www.electronjs.org/docs/latest/tutorial/code-signing)

---

## 15. 自动更新

Electron 44.4.5 的内置 `autoUpdater` 支持 macOS 和 Windows；Linux 通常交给发行版包管理器或其他发布方案。

典型状态：

```text
idle
  → checking
  → update-available / update-not-available
  → downloading
  → update-downloaded
  → 用户确认
  → quitAndInstall
```

关键规则：

- 更新源必须可信并使用 HTTPS；
- 更新包需要正确签名；
- `quitAndInstall()` 只能在 `update-downloaded` 后调用；
- 用户存在未保存工作时不要强制重启；
- 同一时间只允许一次检查/下载，避免重复请求；
- 安装后做健康检查，失败回滚需要产品自己设计，不能假设 updater 自动完成；
- 更新日志、版本、下载失败和安装失败都要可观测。

### 检查题

为什么不能检测到新版本后立刻调用 `quitAndInstall()`？

### 标准回答

> 新版本可能尚未下载完成，而且立即退出会丢失用户未保存的数据。应该等待 `update-downloaded`，确认当前任务可安全中断，再提示用户立即重启或稍后安装。更新流程还需要错误处理、签名验证、单任务控制和安装后健康检查。

官方资料：[autoUpdater](https://www.electronjs.org/docs/latest/api/auto-updater)

---

## 16. 发布前安全加固：Fuses 与 ASAR Integrity

Fuses 是构建时开关，可以关闭应用不需要的 Electron 能力，例如：

- 禁止 `ELECTRON_RUN_AS_NODE`；
- 禁止通过 `NODE_OPTIONS` 改变运行行为；
- 禁止 Node CLI 调试参数；
- 只从 ASAR 加载应用代码；
- 开启嵌入式 ASAR 完整性校验。

ASAR Integrity 会在运行时验证 ASAR 头部哈希，不匹配时终止应用。它用于防篡改，不会加密源码。

这些开关必须在打包阶段设置并验证，不能在开发环境随意全关。关闭某项能力前要确认自动更新、原生模块、调试和运维流程不依赖它。

### 检查题

已经开启 `contextIsolation` 和 `sandbox`，为什么发布时还需要考虑 Fuses？

### 标准回答

> `contextIsolation` 和沙箱主要限制 Renderer。Fuses 控制的是 Electron 可执行文件级别的启动能力，例如是否允许作为 Node 运行、读取 `NODE_OPTIONS` 或从非 ASAR 位置加载代码。关闭不需要的能力可以减少发布产物的攻击面，属于另一层纵深防御。

官方资料：[Electron Fuses](https://www.electronjs.org/docs/latest/tutorial/fuses)、[ASAR Integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)

---

## 17. 测试策略

Electron 测试不能只有 React 组件测试。建议分层：

1. **纯函数单元测试**：路径白名单、URL 校验、任务状态机；
2. **Main 测试**：IPC handler、窗口管理、任务调度；
3. **Preload 契约测试**：只暴露允许的 API，通道固定；
4. **Renderer 测试**：React 状态、订阅清理、错误页面；
5. **E2E 测试**：真实启动 Electron，验证窗口、IPC 和系统交互；
6. **打包冒烟测试**：安装并运行最终产物，验证资源、签名和更新配置。

Playwright 可以通过 `_electron.launch()` 启动 Electron，但官方仍将这部分标为实验性能力；也可以使用 WebdriverIO 的 Electron 集成。选择哪个工具不如覆盖真实进程边界重要。

### 检查题

为什么普通浏览器里的 React E2E 测试不能证明 Electron 应用可发布？

### 标准回答

> 浏览器测试只能覆盖 Renderer 页面，无法证明 Main 入口、Preload、IPC、原生窗口、系统对话框、ASAR 路径、原生依赖和安装包资源正确。至少还需要真实 Electron E2E 和最终打包产物冒烟测试。

官方资料：[Automated Testing](https://www.electronjs.org/docs/latest/tutorial/automated-testing)

---

## 18. 跨平台差异

不能把“在 macOS 开发机能运行”当成跨平台完成。

| 领域 | 常见差异 |
| --- | --- |
| 生命周期 | macOS 关闭最后窗口通常不退出 |
| 菜单 | macOS 有应用菜单，Windows/Linux 结构不同 |
| Tray | 图标尺寸、点击事件、菜单行为不同 |
| 快捷键 | `CommandOrControl`、占用冲突、Wayland 门户 |
| 路径 | 分隔符、权限、安装目录、大小写规则不同 |
| 通知 | 权限、展示样式、历史行为不同 |
| 签名 | macOS 签名+公证，Windows 代码签名 |
| 更新 | 内置 autoUpdater 不支持 Linux |
| 原生模块 | 必须按目标 OS、CPU 架构重新构建 |

发布矩阵至少要考虑 macOS Intel/Apple Silicon、Windows x64/ARM64，以及目标 Linux 发行版和桌面环境。

### 检查题

为什么原生 Node 模块不能只在 macOS 构建一次，然后复制到 Windows 安装包？

### 标准回答

> 原生模块包含针对操作系统、CPU 架构、Node/Electron ABI 编译的二进制代码。macOS 产物不能在 Windows 运行，不同 Electron 版本也可能 ABI 不兼容。需要针对每个目标平台和架构重新构建，并在真实打包产物中验证加载。

---

## 19. Electron 与 Tauri 如何选

| 维度 | Electron | Tauri 2 |
| --- | --- | --- |
| UI Runtime | 自带 Chromium，跨平台一致性更强 | 使用系统 WebView，体积更小但平台差异更明显 |
| 后端能力 | Node.js/Main，前端团队上手快 | Rust Core，学习和招聘成本更高 |
| 包体/内存 | 通常更大 | 通常更小 |
| 生态 | Node 和 Electron 桌面生态成熟 | Rust、插件和 Capability 权限体系 |
| 安全边界 | Preload、IPC、沙箱、Fuses | Command、Capability、Scope、Rust Core |
| 适合场景 | 复杂 Web UI、Node 依赖、快速交付 | 体积敏感、Rust 团队、能力边界较明确 |

不能简单说“Tauri 一定更安全”。Tauri 仍然运行 WebView，也需要 CSP、输入校验和最小权限 Capability；Electron 配置错误会危险，但正确的沙箱、隔离和窄 IPC 同样可以形成清晰边界。

### 检查题

一个团队大量依赖 Node 原生模块、需要复杂 Chromium 能力并追求快速交付，为什么 Electron 可能比 Tauri 更合适？

### 标准回答

> Electron 直接提供一致的 Chromium 和 Node 运行时，能复用现有 Node 依赖与前端工程能力，跨平台页面行为也更可控。Tauri 虽然包体更小，但需要 Rust Core、系统 WebView 适配和插件能力评估。选型应比较运行时一致性、依赖生态、团队能力、包体和安全边界，而不是只看安装包大小。

官方资料：[Electron Process Model](https://www.electronjs.org/docs/latest/tutorial/process-model)、[Tauri Architecture](https://v2.tauri.app/concept/architecture/)、[Tauri Process Model](https://v2.tauri.app/concept/process-model/)

---

## 20. 综合面试题：设计一个安全的图片压缩桌面应用

### 检查题

用户选择多张图片，应用在后台压缩，持续展示进度，允许取消，完成后通知用户。你会如何设计？

### 标准回答

> 1. Renderer 只负责页面和状态展示，通过 `window.imageAPI.selectAndCompress()` 发起固定业务操作。  
> 2. Preload 用 `contextBridge` 暴露窄 API，不暴露原始 `ipcRenderer`。  
> 3. Main 校验 `senderFrame`，调用原生文件对话框，让用户主动选择图片，并限制扩展名。  
> 4. Main 创建 `jobId`，把 CPU 密集压缩交给 Worker、UtilityProcess 或受控外部程序，避免阻塞 Main。  
> 5. 后台任务通过 `jobId` 推送进度；Renderer 注册监听并在组件卸载时取消订阅。  
> 6. 取消命令映射到 `AbortController`、Worker 终止或子进程取消，最终进入 `canceled`，不能假装成功。  
> 7. Main 发送消息前检查窗口是否销毁；子进程异常退出进入 `failed` 并记录退出码。  
> 8. 完成后由 Main 创建系统通知，点击通知时恢复目标窗口。  
> 9. 临时文件写入系统临时目录，用户配置写入 `userData`，随包二进制放 `extraResources/asarUnpack`。  
> 10. 发布时验证签名、资源路径、打包产物冒烟测试，并对错误日志做敏感信息脱敏。

这道题可以同时覆盖进程模型、IPC、安全、生命周期、性能、系统 API 和发布工程，是很典型的 Electron 综合题。

---

## 21. 最终速查清单

面试前至少能不看资料讲清楚：

- `Main / Renderer / Preload` 的职责；
- `send/on`、`invoke/handle`、`webContents.send/on`；
- `nodeIntegration / contextIsolation / sandbox / CSP`；
- 为什么 Main 校验参数和 `senderFrame.origin`；
- 多窗口如何从 `event.sender` 定位正确窗口；
- 窗口关闭、隐藏、托盘和真正退出的区别；
- 长任务如何拆分、推送进度、取消和失败；
- `worker_threads / utilityProcess / child_process` 的边界；
- `electron-vite / electron-builder / ASAR` 的边界；
- 代码签名、公证、自动更新和最终产物测试；
- Electron 与 Tauri 的真实取舍。

### 检查题

Electron 项目最容易犯的根本性错误是什么？

### 标准回答

> 把 Renderer 当成可信 Node 程序，或者把 Electron 当成普通网页。正确设计应始终坚持：Renderer 是不可信 UI，Preload 是窄桥梁，Main 是授权与系统能力边界；所有跨进程输入都要校验，所有长任务都要有生命周期，最终还要在真实安装包和目标平台上验证。

---

## 相关笔记

- [[01 Electron]]
- [[02 electron-vite]]
