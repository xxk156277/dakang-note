
# Electron整体架构

Electron 是 由 chromium、nodejs、桌面API组成的桌面应用运行时框架，Electron 采用多进程架构，有三个部分组成：

1. **main - 主线程**
	是总管，负责Electron生命周期、系统API、窗口、菜单、文件等
	
2. **renderer - 渲染线程**
	渲染页面，负责前端，React、DOM、用户交互等；一般来说，一个窗口就是一个renderer
	
3. **preload - 预加载脚本**
	经过安全检查的桥，页面加载前执行，向renderer暴露指定的nodejs能力或者桌面api

```text
操作系统读取Electron

-> 读取 package.json 
-> main 属性 
-> 找到打包后的 Electron main入口

-> 新建 browserWindow
-> 预加载 preload -> preload 方法挂载到 window 上
-> browserWindow 加载 React 代码

-> renderer 执行 window 上的方法
-> preload 通过 ipc 请求 main
-> main 执行对应逻辑
-> 执行结果通过 ipc 返回 renderer

```


## 主线程 main

#### 窗口管理

通过BrowerWindow创建和管理窗口，每个BrowerWindow会在一个Renderer进程中创建一个页面
### App模块

负责控制Electron应用的生命周期
### 原生API

支持原生API，包括托盘图标、对话框、菜单等


## 渲染器进程 renderer

ELectron应用会为每一个BrowerWindow生成一个Renderer进程，负责页面渲染：
1. 以一个Html作为渲染入口
2. 通过CSS添加UI样式
3. 支持通过script引入JS脚本
4. 无权访问其他Require、NodeJS API


## Preload 脚本

是一些运行在Renderer环境中，但是能访问NodeJS API的方法逻辑

特点：
1. 在页面渲染之前加载
2. 可以访问NodeJS API

如何设置：webPreferences

```js
const mainWindow = new BrowserWindow({
	webPreferences:{
		preload:'...path'
	}
})
```

原理：preload和浏览器共享同一个全局的Window接口，并且可以访问Nodejs；但是由于上下文隔离（contextIsolation）开启，不能在 preload 中附加任何变量给 Window；所以需要通过 contextBridge


# 上下文隔离

上下文隔离将 webContent 网页 和 preload&electron的内部逻辑 的运行环境相互独立，并提供了contextBridge进行暴露


进程间通信 (IPC)：

1. `ipcMain` 模块
2. `ipcRenderer` 模块
   开发者可以通过这两个模块，自定义通道进行通信；通道是任意且双向的

> 注意：不允许将`ipcMain` 模块 和 `ipcRenderer` 模块直接通过 contextbridge 暴露出去，这将使得你的渲染器能够直接向主进程发送任意的 IPC 信息，会使得其成为恶意代码最强有力的攻击媒介

# 通信方式

|数据方向|API|适用场景|
|---|---|---|
|Renderer → Main|`send` → `on`|单向通知，例如修改窗口标题|
|Renderer → Main → Renderer|`invoke` → `handle`|一次请求、一次结果，例如选择文件|
|Main → Renderer|`webContents.send` → `ipcRenderer.on`|持续推送，例如下载进度|

### 第一种：renderer -> main （单向）

```
ipcMain.on
ipcRenderer.send
```

1. 在 main 线程中监听通道

```ts
// 定义回调函数A
function A_callback(){
	//...
}

// 在主线程，在「事件A」通道上设置一个IPC监听器，回到函数是 A_callback
app.whenReady().then(()=>{
	ipcMain.on('事件A',A_callback)
	//...
})
```

2. 在 preload 中，定义通道派发

```ts
contextBridge.exposeInMainWorld('electronAPI',{
	'A_send':(params)=>ipcRenderer.send('事件A',params)
})
```

3. 在 UI 文件中调用

```js
window.electronAPI.A_send(params);
```

### 第二种：renderer <-> main （双向）

常见应用：从渲染器进程代码调用主进程模块并等待结果

```
ipcMain.handle
ipcRenderer.invoke
```

1. 在 main 线程中监听通道 readFile，并创建返回 Promise 的回调函数

```ts
// 定义返回Promise的回调函数
function openFilePromise(){
	//...
	return Promise
}

// 在主线程，在「dialog:openFile」通道上设置一个IPC监听器，回到函数是 openFilePromise
app.whenReady().then(()=>{
	ipcMain.handle('dialog:openFile',openFilePromise)
	//...
})
```

2. 在 preload 中，定义通道派发

```ts
contextBridge.exposeInMainWorld('electronAPI',{
	openFile: () => ipcRenderer.invoke('dialog:openFile')
})
```

3. 在 UI 文件中调用

```js
async function open(){
	const data = await window.electronAPI.openFile()
	//...
}
```

### 第三种：main -> renderer （单向）

```
mainWindow.webContents.send
ipcRenderer.on
```


### 第四种 renderer A -> renderer B

您有两种选择：

- 将主进程作为渲染器之间的消息代理。 这需要将消息从一个渲染器发送到主进程，然后主进程将消息转发到另一个渲染器。
- 在主进程中把一个 [MessagePort](https://www.electronjs.org/zh/docs/latest/tutorial/message-ports) 传递给两个渲染器。 这将允许在初始设置后渲染器之间直接进行通信。


## 面试问题

### 为什么 `invoke/handle` 不适合持续发送下载进度，而 `webContents.send/on` 更合适？

`invoke/handle` 适合一次请求对应一次最终结果，因为 `invoke` 返回的 Promise 只能完成一次。下载进度会连续产生多条数据，因此 Main 应使用 `webContents.send` 多次发送，Renderer 通过 `ipcRenderer.on` 持续监听。下载完成时，可以再发送完成事件，或者让最初的 `invoke` 返回最终结果。

```
开始下载：invoke → handle
进度变化：webContents.send → ipcRenderer.on
最终完成：Promise 返回结果或发送完成事件
```



# 安全边界

最容易混淆的三个配置：

```
nodeIntegration
contextIsolation
sandbox
```

先用办公楼类比：

| 配置                       | 类比                 | 作用                                       |                                               |
| ------------------------ | ------------------ | ---------------------------------------- | --------------------------------------------- |
| `nodeIntegration: false` | 不给访客机房钥匙           | Renderer 不能直接使用 `require`、`fs` 等 Node 能力 | 不允许整个 Renderer 页面中的 JavaScript 使用 Node API。   |
| `contextIsolation: true` | Preload 与网页之间安装玻璃墙 | 页面不能修改或窃取 Preload 所处环境                   | 页面脚本与 Preload 共享同一个 JavaScript 上下文和 `window`。 |
| `sandbox: true`          | 限制访客所在房间的系统权限      | Renderer 进程受到 Chromium/操作系统级限制           |                                               |
| `contextBridge`          | 受控服务窗口             | 只向页面提供指定业务能力                             |                                               |

### 1. `nodeIntegration`

如果开启：

```
new BrowserWindow({
  webPreferences: {
    // 危险：页面可以直接使用 Node.js。
    nodeIntegration: true,
  },
});
```

页面中的脚本可能直接执行：

```
// 如果页面发生 XSS，攻击代码可能读取本地文件。
const fs = require('node:fs');
```

所以通常保持 `false`。

### 2. `contextIsolation`

即使关闭了 `nodeIntegration`，也仍然需要上下文隔离。

```
开启前：
Preload 和页面共享同一个 window

开启后：
Preload 的隔离世界 window
        ≠
React 页面主世界 window
```

如果共享环境，页面脚本可能修改全局对象、覆盖 Preload 使用的方法，影响高权限代码。

`contextBridge` 的作用就是在隔离状态下开一扇受控窗口：

```
// Preload：只暴露一个固定的业务能力。
contextBridge.exposeInMainWorld('fileAPI', {
  readConfig: () => ipcRenderer.invoke('config:read'),
});
```

Renderer 只能使用：

```
// Renderer：不知道底层 Channel，也接触不到 ipcRenderer。
const config = await window.fileAPI.readConfig();
```

### 3. `sandbox`

Sandbox 限制整个 Renderer 进程能够接触的系统资源。

三者关系：

```
nodeIntegration：限制网页能否直接使用 Node
contextIsolation：隔离网页与 Preload 的 JS 环境
sandbox：限制 Renderer 进程的系统权限
```

它们不是互相替代，而是层层防御。

推荐阅读：

- [Context Isolation 官方文档](https://www.electronjs.org/docs/latest/tutorial/context-isolation)
- [Process Sandboxing 官方文档](https://www.electronjs.org/docs/latest/tutorial/sandbox)
- [Electron 安全清单](https://www.electronjs.org/docs/latest/tutorial/security)

现在已经补齐前置知识，再做一个简单判断：

```
new BrowserWindow({
  webPreferences: {
    nodeIntegration: true,
    contextIsolation: false,
  },
});
```

#### **如果这个窗口加载的页面出现 XSS，为什么后果可能比普通网页严重？**

`nodeIntegration: true` 会让页面脚本获得 Node 权限；`contextIsolation: false` 会让页面与 Preload 共享上下文。页面一旦出现 XSS，攻击代码可能从普通网页脚本升级为本地文件访问甚至系统命令执行。

#### **如果设置 `nodeIntegration: false`，但 `contextIsolation: false`，是否就安全了？**

`nodeIntegration: false` 只关闭 Renderer 的直接 Node 权限，不能隔离页面与 Preload。还要开启 `contextIsolation`，防止页面篡改或滥用 Preload 的高权限环境；两者解决的是不同层面的安全问题。


## 安全责任怎么分配？

|层级|责任|
|---|---|
|Renderer|发起业务请求、展示结果|
|Preload|固定 Channel、限制参数、隐藏 Electron API|
|Main|不信任输入、校验来源和参数、执行系统操作|
|TypeScript|约束调用代码，但不能代替运行时校验|

#### **为什么不能设计成 `readFile(path)`，让 Renderer 任意传入一个本地路径给 Main 读取**

不能让 Renderer 任意传入文件路径。因为 Renderer 可能被 XSS 控制，攻击者可以传入 `../../`、SSH 密钥或应用配置等敏感路径，借助 Main 的 Node 文件权限读取本地文件。更安全的做法是暴露 `readConfig()` 这类业务 API，由 Main 自己决定固定目录和文件名；如果必须传参数，也只能传受限标识，并在 Main 中做白名单校验。


## 为什么 TypeScript 类型不够安全？

假设 Renderer API 是：

```
readConfig(type: 'theme' | 'shortcut')
```

这个联合类型只能约束正常开发时的代码。TypeScript 编译后类型会消失；XSS 可以直接在运行时构造任意参数：

```
window.configAPI.readConfig('../../.ssh/id_rsa')
```

所以 Main 仍然必须做两类运行时校验：

1. **校验调用来源**：是不是自己的可信页面。
2. **校验参数**：是不是白名单中的业务值。

# Main 要校验两件事

1. **参数是否合法**

例如只允许读取 `theme`、`shortcut`，拒绝任意路径。

2. **调用者是否可信**

即使参数合法，也要确认 IPC 是不是来自自己的应用页面，而不是被加载的恶意网页、WebView 或被劫持的窗口。

可以类比银行：

- 参数校验：你申请的业务是否合法。
- 来源校验：来办理业务的人是不是合法客户。
- 两项都通过，才执行系统操作。

# IPC 传递的是数据副本

Main 和 Renderer 属于不同进程，不能直接共享 JS 对象。Electron 使用 **Structured Clone** 序列化数据：

- 可以传：字符串、数字、普通对象、数组等。
- 不能传：函数、Promise、DOM 节点、`BrowserWindow`、`WebContents` 等。
- 对象原型链也不会被保留。

因此 IPC 最好传纯数据 DTO，例如：

```
// 只传进程之间真正需要的普通数据。
{ id: 'user-1', name: '小康' }
```


#### **Renderer 执行 `invoke('save', document.body)`，Main 能收到这个 DOM 节点吗？为什么？**

Electron IPC 使用 **Structured Clone Algorithm（结构化克隆算法）**复制数据，而不是在进程间共享对象引用。DOM 节点无法被 Main 解码，所以传递时会报错。


# 避免同步通信

`ipcRenderer.sendSync()` 会一直阻塞 Renderer，直到 Main 返回结果。在此期间：

- 页面不能响应点击；
- 动画和渲染暂停；
- Main 处理稍慢，窗口就像卡死。

因此通常使用：

```
// 异步等待 Main 返回，不阻塞 Renderer 的事件循环。
const config = await ipcRenderer.invoke('config:read')
```

但需要注意：`invoke` 只保证 Renderer 不同步等待。假如 Main 内部使用同步文件读取或进行大量 CPU 计算，仍可能堵塞 Main，影响全部窗口。

官方也建议同步 IPC 只作为最后手段：[ipcRenderer.sendSync](https://www.electronjs.org/docs/latest/api/ipc-renderer#ipcrenderersendsyncchannel-args)

#### **为什么把 `sendSync` 改成 `invoke`，仍不能保证 Electron 应用完全不卡顿？**

Main 进程也有自己的事件循环和 UI 线程。`invoke` 只是把 Renderer 的等待方式改成异步，并没有自动创建新线程。如果 Main 的处理函数执行大量同步计算，仍会阻塞 Main，进而影响窗口管理、IPC 和整个应用的响应。

#### 为什么把 `compressSync()` 放进一个 `async` 函数，仍然不能解决 Main 卡顿？

`async` 不等于“异步发起任务”，它只是保证函数返回 Promise。函数体仍会在当前线程执行，只有等待未完成的异步操作时才可能让出执行权。同步计算不会自动进入新线程。





# 应用与窗口生命周期

先记住：**关闭窗口不一定等于退出应用。**

```js
app.whenReady().then(() => {
  // Electron 初始化完成后才能安全创建窗口。
  createWindow()

  app.on('activate', () => {
    // macOS 点击 Dock 图标且没有窗口时，重新创建窗口。
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // Windows、Linux 关闭所有窗口后通常退出。
  // macOS 通常继续保留应用和菜单栏。
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
```

核心事件：

- `ready/whenReady`：Electron 初始化完成。
- `window-all-closed`：所有窗口都已关闭。
- `activate`：macOS 中点击 Dock 图标等操作激活应用。

[Electron 官方应用生命周期](https://www.electronjs.org/docs/latest/api/app)

# `close` 和 `closed`

这两个事件名字很像，但时机不同：

- `close`：窗口**准备关闭**，此时可以 `preventDefault()` 阻止关闭。
- `closed`：窗口**已经销毁**，不能阻止，应该清理引用和资源。

```js
let mainWindow: BrowserWindow | null = null

mainWindow.on('close', (event) => {
  if (hasUnsavedData) {
    // 有未保存内容时，暂时阻止窗口关闭。
    event.preventDefault()
  }
})

mainWindow.on('closed', () => {
  // 窗口已经销毁，释放保存的引用。
  mainWindow = null
})
```

窗口销毁后，对应的 `webContents` 也不能继续使用。因此异步任务结束后准备发送消息时，应确认窗口仍然存在：

```js
if (mainWindow && !mainWindow.isDestroyed()) {
  // 只向仍然存活的窗口发送消息。
  mainWindow.webContents.send('task:completed')
}
```

官方资料：[BrowserWindow 事件](https://www.electronjs.org/docs/latest/api/browser-window#instance-events)

# 托盘应用：关闭窗口不等于退出

很多桌面应用点击关闭按钮后只是隐藏到托盘：

```js
let isQuitting = false

mainWindow.on('close', (event) => {
  if (!isQuitting) {
    // 普通关闭只隐藏到托盘，不销毁窗口。
    event.preventDefault()
    mainWindow?.hide()
  }
})

// 点击托盘退出
app.on('before-quit', () => {
  // 用户真正选择退出时，允许窗口关闭。
  isQuitting = true
})
```

这里必须有 `isQuitting`：

- 点击窗口关闭按钮：阻止关闭，改为 `hide()`。
- 点击托盘“退出”：`app.quit()` 触发 `before-quit`，将标志设为 `true`。
- 随后的窗口 `close` 不再被阻止，应用才能真正退出。

如果每次 `close` 都无条件执行 `preventDefault()`，那么 `app.quit()` 尝试关闭窗口时也会被拦截，应用可能永远退不掉。

另外，`hide()` 只是隐藏窗口：

- 不会触发 `closed`；
- `BrowserWindow` 和 Renderer 仍然存在；
- IPC 监听器和内存也仍然保留。

# 多窗口 IPC

每个 `BrowserWindow` 通常对应独立的 Renderer，并拥有自己的 `webContents`。因此 Renderer 请求“最小化当前窗口”时，不应该固定操作 `mainWindow`。

```js
ipcMain.on('window:minimize', (event) => {
  // 安全校验仍然不能省略。
  if (!validateSender(event.senderFrame)) return

  // 根据消息发送者找到它所属的窗口。
  const senderWindow = BrowserWindow.fromWebContents(event.sender)

  senderWindow?.minimize()
})
```

这里要区分：

- `event.senderFrame`：用于校验具体发送 Frame 的来源。
- `event.sender`：发送消息的 `WebContents`。
- `BrowserWindow.fromWebContents()`：找到该页面所属的窗口。

例如设置窗口发送最小化请求，就应该最小化设置窗口，而不是主窗口。[Electron IPC 官方示例](https://www.electronjs.org/docs/latest/tutorial/ipc#2-listen-for-messages-with-ipcmainon)


# 限制 Renderer 创建新窗口

Renderer 中这些行为都可能请求创建新的 `webContents`：

- `window.open(url)`
- `<a target="_blank">`
- `<form target="_blank">`

如果业务不需要新窗口，Main 应默认拒绝：

```js
mainWindow.webContents.setWindowOpenHandler(({ url }) => {
  const target = new URL(url)

  if (
    target.protocol === 'https:' &&
    target.origin === 'https://docs.example.com'
  ) {
    // 仅允许经过白名单校验的 HTTPS 地址交给系统浏览器。
    void shell.openExternal(url)
  }

  // 无论是否打开外部浏览器，都不创建新的 Electron 窗口。
  return { action: 'deny' }
})
```

原因是创建新的 `webContents` 会扩大攻击面。安全原则是：

- 默认拒绝；
- 对协议和来源做精确白名单；
- 内部业务窗口最好由 Main 使用固定配置创建；
- 不要把未经校验的 URL 直接交给 `shell.openExternal()`。

[Electron 安全建议：限制新窗口](https://www.electronjs.org/docs/latest/tutorial/security#14-disable-or-limit-creation-of-new-windows)

#### **用 `shell.openExternal()` 打开了系统浏览器，为什么还要返回 `{ action: 'deny' }`？**

调用 `shell.openExternal()` 只负责让系统浏览器打开链接，并不会自动取消原来的 `window.open()` 请求。如果不返回 `{ action: 'deny' }`，Electron 仍可能再创建一个新窗口，造成重复打开并扩大攻击面。

不是所有 Electron 新窗口都不建议创建；**已知的内部业务窗口可以创建，但应由 Main 使用固定安全配置控制。**

#### 为什么用 `startsWith('https://app.example.com')` 校验导航地址不安全？

攻击者也可能让当前窗口跳转到恶意网站，建议使用 `new URL().origin` 进行精确比较来校验


# CSP 防线

CSP（内容安全策略）用于限制页面可以从哪里加载和执行脚本，是降低 XSS 风险的一层防线。

本地 HTML 可以配置：

```
<!-- 默认只允许加载当前应用自身的资源。 -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self'"
/>
```

它表示：

- 默认只加载自身资源；
- JavaScript 只能来自自身；
- 默认不允许内联脚本和任意远程脚本。

应尽量避免：

- `'unsafe-inline'`
- `'unsafe-eval'`
- `script-src *`

需要区分两种安全措施：

- CSP：尽量阻止恶意脚本执行。
- `contextIsolation`：即使发生 XSS，也限制恶意脚本接触高权限环境。

因此 CSP 不能替代 `contextIsolation`、输入过滤和 IPC 校验，它们是不同层级的防线。[Electron CSP 官方说明](https://www.electronjs.org/docs/latest/tutorial/security#7-define-a-content-security-policy)


# Renderer Sandbox

需要区分三个概念：

- `nodeIntegration: false`：页面不能直接使用 Node API。
- `contextIsolation: true`：页面与 Preload 不共享同一个 JS 世界。
- `sandbox: true`：从操作系统进程权限层面限制 Renderer。

```
const win = new BrowserWindow({
  webPreferences: {
    // Renderer 页面不能直接调用 Node.js。
    nodeIntegration: false,

    // Renderer 与 Preload 使用隔离的 JavaScript 世界。
    contextIsolation: true,

    // 使用 Chromium 的进程沙箱限制系统资源访问。
    sandbox: true,

    // Preload 只暴露必要的业务能力。
    preload: preloadPath,
  },
})
```

即使攻击者利用 Chromium 漏洞突破页面 JS 限制，沙箱仍能继续限制 Renderer 直接访问文件、进程等系统资源。需要系统能力时，只能通过受控 IPC 请求 Main。

当前 Electron 中，Renderer 默认启用沙箱；但设置 `nodeIntegration: true` 会自动关闭该 Renderer 的沙箱。[Electron Sandbox 官方说明](https://www.electronjs.org/docs/latest/tutorial/sandbox)

#### `contextIsolation` 已经隔离了页面与 Preload，`sandbox` 额外解决的是什么问题？

沙箱会从 OS 进程权限层面**显著限制** Renderer 对文件、进程等系统资源的直接访问，即使页面或 Chromium 被攻破，也能限制攻击影响。但沙箱不是绝对安全，仍要配合 CSP、隔离和 IPC 校验，防范沙箱逃逸等漏洞。


# 设备权限默认拒绝

摄像头、麦克风、定位、通知等权限也要由 Main 控制，不能只相信网页请求。

```js
session.defaultSession.setPermissionRequestHandler(
  (_webContents, permission, callback, details) => {
    try {
      // 检查真正发起请求的页面，包括 iframe。
      const origin = new URL(details.requestingUrl).origin

      const allowed =
        origin === 'https://meet.example.com' &&
        permission === 'media'

      // 只有可信来源的摄像头或麦克风请求才允许。
      callback(allowed)
    } catch {
      // 无法识别来源时默认拒绝。
      callback(false)
    }
  },
)
```

核心原则：

- 默认拒绝；
- 同时校验权限类型和请求来源；
- iframe 场景检查 `details.requestingUrl`，不能只看顶层 `webContents.getURL()`；
- 完整权限处理还需配合 `setPermissionCheckHandler()`。

[Electron Session 权限文档](https://www.electronjs.org/docs/latest/api/session#sessetpermissionrequesthandlerhandler)

#### 为什么不能只判断 `permission === 'media'` 就允许摄像头和麦克风权限？

`permission === 'media'` 通常是 Chromium 提供的合法权限类型。真正风险不是伪造字符串，而是恶意网页或 iframe 也可以合法调用 `getUserMedia()`，请求摄像头和麦克风。因此必须同时验证请求来源。


# Session 隔离

Electron 的 `Session` 管理：

- Cookie；
- 缓存；
- 代理；
- 网络请求；
- 权限状态。

默认情况下，多个窗口可能共用 `defaultSession`。也可以使用 `partition` 隔离：

```js
const remoteWindow = new BrowserWindow({
  webPreferences: {
    // 没有 persist: 前缀，应用退出后数据被清除。
    partition: 'untrusted-content',

    nodeIntegration: false,
    contextIsolation: true,
    sandbox: true,
  },
})
```

规则：

- 相同 `partition`：共享同一个 Session。
- `persist:main-app`：数据持久化到磁盘。
- `temporary-content`：仅保存在内存中。
- 不可信远程内容应与主应用登录态使用不同 Session。

这样即使远程页面被攻击，也不能直接共享主应用的 Cookie、缓存和权限状态。[Electron Session 官方文档](https://www.electronjs.org/docs/latest/api/session)

#### 为什么不建议让不可信远程页面和主应用窗口共用 `defaultSession`？

不可信远程页面不应与主应用共用 `defaultSession`。否则它们会共享 Cookie、缓存、代理配置和权限状态。一旦远程页面被攻破，可能读取共享登录态、污染缓存或滥用已授权权限。应使用独立 `partition` 隔离影响范围。


# 用自定义协议替代 `file://`

传统 Electron 应用经常这样加载页面：

```
// 直接加载本地文件。
mainWindow.loadFile('index.html')
```

底层使用 `file://`。它对本地文件拥有较特殊的访问能力，一旦页面发生 XSS，攻击者可能尝试加载其他本地文件。

更安全的思路是注册受控协议：

```
app://bundle/index.html
```

Main 通过 `protocol.handle('app', ...)` 决定：

- 哪些路径允许访问；
- 只能读取应用资源目录；
- 拒绝 `../` 路径穿越；
- 返回什么 CSP 和响应类型。

安全边界由：

```
file:// 可访问本地文件
```

收紧为：

```
app:// 只能访问 Main 明确允许的应用资源
```

注意：自定义协议不是换个名字就安全；处理器仍必须规范化路径并确认最终真实路径没有逃出资源目录。如果窗口使用自定义 `partition`，协议也要注册到对应 Session。

官方资料：

- [Electron 安全建议：避免 file://](https://www.electronjs.org/docs/latest/tutorial/security#18-avoid-usage-of-the-file-protocol-and-prefer-usage-of-custom-protocols)
- [protocol.handle API](https://www.electronjs.org/docs/latest/api/protocol#protocolhandlescheme-handler)

#### 自定义协议相较于 `file://`，核心安全收益是什么？


> 自定义协议的核心收益是把本地资源访问从 `file://` 的宽泛文件权限，收紧为由 Main 控制的资源白名单。Main 可以限制资源根目录、阻止路径穿越、设置 CSP，只返回应用明确允许的文件，从而降低 XSS 读取任意本地文件的风险。



# 安全选择本地文件

推荐调用链：

```
Renderer → Preload → invoke → Main → 原生文件对话框
```

```
// Renderer：只表达“选择文本文件”的业务意图。
const result = await window.fileAPI.selectTextFile()
```

```
// Preload：固定 IPC 通道，不允许 Renderer 指定任意通道。
contextBridge.exposeInMainWorld('fileAPI', {
  selectTextFile: () => ipcRenderer.invoke('file:select-text'),
})
```

```
// Main：真正调用系统文件对话框。
ipcMain.handle('file:select-text', async (event) => {
  // 先校验 IPC 来源。
  if (!validateSender(event.senderFrame)) {
    throw new Error('非法调用来源')
  }

  const ownerWindow = BrowserWindow.fromWebContents(event.sender)

  const result = await dialog.showOpenDialog(ownerWindow!, {
    properties: ['openFile'],
    filters: [
      // 只显示业务允许的文件类型。
      { name: '文本文件', extensions: ['txt', 'md'] },
    ],
  })

  if (result.canceled) {
    return { canceled: true }
  }

  return {
    canceled: false,
    filePath: result.filePaths[0],
  }
})
```

安全重点：

- Renderer 不传入任意本地路径；
- 用户通过系统对话框主动授权选择；
- Main 校验发送者并限制文件类型；
- 如果业务只需要文件内容，可由 Main 读取后返回内容，不必暴露通用文件系统 API。

#### **为什么应该让 Main 打开文件选择框，而不是暴露 `readFile(path)` 让 Renderer 自己传路径？**

标准答案：

> Renderer 是不可信边界。如果暴露 `readFile(path)`，XSS 可以传入 SSH 密钥、配置文件或 `../` 路径，借 Main 权限读取任意本地文件。由 Main 打开系统文件选择框，可以确保路径由用户主动选择，同时限制文件类型、校验 IPC 来源，并只执行固定业务操作。

# 应用快捷键与全局快捷键

两者作用范围不同：

- `Menu` 的 `accelerator`：通常用于应用内快捷键。
- `globalShortcut`：应用失去焦点后依然生效，属于系统级快捷键。

```
app.whenReady().then(() => {
  const registered = globalShortcut.register(
    'CommandOrControl+Shift+Space',
    () => {
      // 全局快捷键触发后显示并聚焦主窗口。
      mainWindow?.show()
      mainWindow?.focus()
    },
  )

  if (!registered) {
    // 快捷键可能已被其他应用占用。
    console.warn('全局快捷键注册失败')
  }
})

app.on('will-quit', () => {
  // 应用退出前释放所有系统级快捷键。
  globalShortcut.unregisterAll()
})
```

关键点：

- 必须在 `app.whenReady()` 后注册；
- 注册可能因为系统占用而失败；
- 退出时必须注销；
- 普通保存、复制等应用内操作不要滥用全局快捷键；
- 全局回调运行在 Main，需要更新页面时再通过目标窗口的 `webContents.send()` 通知 Renderer。

官方资料：[globalShortcut](https://www.electronjs.org/docs/latest/api/global-shortcut)

下一题：

**应用中的 `Ctrl/Cmd + S` 保存功能，通常应该使用全局快捷键吗？为什么？**