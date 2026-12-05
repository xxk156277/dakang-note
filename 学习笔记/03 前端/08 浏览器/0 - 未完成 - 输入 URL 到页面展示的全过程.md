### **整体流程**
从输入 URL 到页面展示，大体可以拆成这些阶段：
1. URL 解析
2. 浏览器缓存检查
3. DNS 解析
4. 建立网络连接
5. TLS 握手，如果是 HTTPS
6. 发送 HTTP 请求
7. 服务端处理并返回响应
8. 浏览器接收 HTML
9. HTML 解析，构建 DOM
10. CSS 解析，构建 CSSOM
11. JS 下载、解析、执行
12. 构建渲染树
13. Layout 布局
14. Paint 绘制
15. Composite 合成
16. 页面可交互，后续资源继续加载

## 面试回答版本

 >用户输入 URL 后，浏览器首先会解析 URL，判断协议、域名、端口、路径等信息，也会处理 HSTS、搜索词识别、hash 跳转等场景。然后浏览器会检查缓存，如果强缓存命中，就直接从内存或磁盘读取；如果强缓存失效，可能通过 ETag 或 Last-Modified 走协商缓存。
>
> 如果需要发网络请求，浏览器会先做 DNS 解析，把域名解析成 IP。拿到 IP 后，如果是 HTTP/1.1 或 HTTP/2，会建立 TCP 连接，也就是三次握手；如果是 HTTPS，还会进行 TLS 握手，包括证书校验、加密套件协商和密钥生成。如果是 HTTP/3，则底层是 QUIC over UDP。
>
> 连接建立后，浏览器发送 HTTP 请求，服务端可能经过 CDN、负载均衡、网关、应用服务、数据库等链路，最终返回 HTML 响应。浏览器收到 HTML 后会边下载边解析，构建 DOM 树，同时预加载扫描器会提前发现 CSS、JS、图片等资源并发起请求。
>
> CSS 会被解析成 CSSOM，DOM 和 CSSOM 结合生成渲染树。JS 会影响解析过程，普通 script 会阻塞 HTML 解析，async 下载完立即执行，defer 会等 HTML 解析完成后按顺序执行。
>
> 有了渲染树后，浏览器会进行 layout，计算元素的位置和尺寸；然后 paint，生成绘制指令；最后 composite，把不同图层合成到屏幕上。对于 React 这类 SPA，还要等 JS bundle 下载执行、应用初始化、接口请求和组件渲染后，用户才能看到完整内容并交互。
>
> 从性能角度看，DNS/TCP/TLS 和服务端处理会影响 TTFB，HTML/CSS/首屏内容影响 FCP，首屏最大元素影响 LCP，布局抖动影响 CLS，JS 长任务会影响 TBT 和 INP。


## 详细解释

### 1. 用户输入 URL

用户在浏览器地址栏输入：

```text
https://www.example.com/path?a=1#section
```

浏览器首先会做 URL 解析，拆出这些部分：

```text
协议: https
域名: www.example.com
端口: 443，HTTPS 默认端口
路径: /path
查询参数: a=1
hash: #section
```

如果用户只输入了：

```text
example.com
```

浏览器会补全协议，比如优先尝试 `https://example.com`。

如果输入的是一串非 URL 文本，浏览器会判断它是不是搜索关键词，然后交给默认搜索引擎。

另外浏览器还可能检查 HSTS。比如某个域名以前声明过只能使用 HTTPS，那么即使用户输入 `http://`，浏览器也会直接升级成 `https://`。

---

### 2. 浏览器进程准备导航

现代浏览器是多进程架构，比如 Chrome 里常见有：

```text
Browser Process：浏览器主进程
Renderer Process：渲染进程
Network Service：网络服务
GPU Process：GPU 进程
```

当用户敲下回车后，浏览器主进程会开始一次导航。

它会判断：

```text
是否是同一个页面内的 hash 跳转
是否需要新建渲染进程
是否可以复用已有连接
是否命中缓存
是否需要发网络请求
```

如果只是：

```text
https://example.com/page#section
```

当前页面已经在 `/page`，只是 hash 变化，那么通常不会重新请求 HTML，只会触发锚点滚动和 `hashchange`。

如果是新地址，就进入真正的导航流程。

---

### 3. 浏览器缓存检查

在发起网络请求前，浏览器会先看缓存。

缓存大体分几类：

```text
Memory Cache：内存缓存，速度最快，页面关闭后可能消失
Disk Cache：磁盘缓存，持久化存储
Service Worker Cache：由 Service Worker 控制的缓存
HTTP Cache：根据 HTTP 缓存头控制
```

浏览器会先判断强缓存。

常见强缓存响应头：

```http
Cache-Control: max-age=31536000
Expires: Wed, 21 Oct 2026 07:28:00 GMT
```

如果资源还在有效期内，浏览器可以直接从缓存读取，不发请求。

比如 JS、CSS、图片这些静态资源，经常会用：

```http
Cache-Control: public, max-age=31536000, immutable
```

然后文件名里带 hash：

```text
app.8fd23a.js
```

这样内容变了，文件名也变，缓存就不会错。

如果强缓存失效，浏览器会走协商缓存，请求服务器确认资源是否变化。

常见协商缓存头：

```http
If-None-Match: "abc123"
If-Modified-Since: Wed, 21 Oct 2025 07:28:00 GMT
```

服务器如果判断资源没变，会返回：

```http
304 Not Modified
```

浏览器继续使用本地缓存。

如果资源变了，服务器返回新的 `200` 和资源内容。

---

### 4. DNS 解析

如果缓存没命中，需要真正请求网络，浏览器要先把域名解析成 IP。

例如：

```text
www.example.com -> 93.184.216.34
```

DNS 查询一般会按这个顺序找：

```text
浏览器 DNS 缓存
操作系统 DNS 缓存
hosts 文件
本地 DNS 服务器
根域名服务器
顶级域名服务器，比如 .com
权威 DNS 服务器
```

实际过程通常不是每次都递归完整查询，因为中间很多层都有缓存。

如果页面使用了 DNS 预解析，比如：

```html
<link rel="dns-prefetch" href="//static.example.com" />
```

浏览器可能提前解析静态资源域名，减少后续等待时间。

---

### 5. 建立 TCP 连接

拿到 IP 后，如果是 HTTP/1.1 或 HTTP/2，底层通常基于 TCP。

浏览器要和服务器建立 TCP 连接，也就是三次握手：

```text
客户端 -> 服务端：SYN
服务端 -> 客户端：SYN + ACK
客户端 -> 服务端：ACK
```

三次握手的目的，是确认双方收发能力正常，并初始化序列号。

如果浏览器之前已经和这个域名建立过连接，并且连接还可复用，那么可能不需要重新握手。

这就是 HTTP keep-alive 的价值。

---

### 6. TLS 握手

如果是 HTTPS，还需要 TLS 握手。

TLS 做几件事：

```text
协商 TLS 版本
协商加密套件
服务器返回证书
浏览器验证证书是否合法
双方生成会话密钥
后续通信使用对称加密
```

浏览器验证证书时，会检查：

```text
证书是否过期
域名是否匹配
证书链是否可信
证书是否被吊销
```

TLS 1.3 相比 TLS 1.2 减少了握手往返次数。

如果之前访问过同一个站点，还可能通过会话复用减少 TLS 成本。

如果是 HTTP/3，则底层不是 TCP，而是 QUIC over UDP。QUIC 把传输层连接和 TLS 加密结合得更紧，握手延迟更低，也能改善 TCP 队头阻塞问题。

---

### 7. 发送 HTTP 请求

连接建立后，浏览器发送 HTTP 请求。

一个请求大概长这样：

```http
GET /path?a=1 HTTP/1.1
Host: www.example.com
User-Agent: Chrome/...
Accept: text/html
Accept-Encoding: gzip, br, zstd
Cookie: token=xxx
```

请求里可能包含：

```text
请求方法：GET、POST 等
请求路径
请求头
Cookie
请求体，GET 通常没有，POST 可能有
```

浏览器还会带上很多上下文信息，比如：

```text
Accept-Language
Referer
Origin
Sec-Fetch-Site
Sec-Fetch-Mode
```

如果请求跨域，后续还可能涉及 CORS 判断。

---

### 8. 服务端处理请求

请求到达服务器之前，可能会经过：

```text
CDN
负载均衡
网关
反向代理，比如 Nginx
应用服务器
数据库或缓存服务
```

如果命中 CDN 缓存，CDN 可以直接返回资源，不一定打到源站。

如果没有命中 CDN，源站应用会处理请求。比如：

```text
读取路由
鉴权
查询缓存 Redis
查询数据库
服务端渲染 SSR
组装 HTML
返回响应
```

服务端返回响应：

```http
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: no-cache
Content-Encoding: br
Set-Cookie: xxx

<!DOCTYPE html>
<html>...</html>
```

常见状态码：

```text
200：成功
301/302：重定向
304：协商缓存命中
400：请求错误
401/403：未登录或无权限
404：资源不存在
500：服务端错误
```

如果返回的是重定向，比如：

```http
301 Moved Permanently
Location: https://www.example.com/new-path
```

浏览器会重新对新地址发起请求。

---

### 9. 浏览器接收 HTML

浏览器收到 HTML 后，不会等整个 HTML 全部下载完才开始解析，而是边下载边解析。

这很重要，因为浏览器可以尽早发现：

```text
CSS 文件
JS 文件
图片
字体
preload 资源
```

HTML 解析生成 DOM 树。

例如：

```html
<html>
	<body>
		<h1>Hello</h1>
	</body>
</html>
```

会变成类似：

```text
Document
 └─ html
    └─ body
       └─ h1
          └─ "Hello"
```

---

### 10. 预加载扫描器

浏览器在主 HTML 解析之外，还有一个 preload scanner，预加载扫描器。

它会提前扫描 HTML 中可能用到的资源：

```html
<link rel="stylesheet" href="/style.css" />
<script src="/app.js"></script>
<img src="/hero.png" />
```

然后提前发起请求，避免等 DOM 解析到对应节点才加载。

所以合理使用：

```html
<link rel="preload" href="/hero.webp" as="image" />
<link rel="preconnect" href="https://cdn.example.com" />
```

可以优化关键资源加载。

---

### 11. CSS 解析与 CSSOM

浏览器遇到 CSS，会下载并解析成 CSSOM。

例如：

```css
h1 {
  color: red;
  font-size: 24px;
}
```

会生成 CSS 规则树。

CSS 本身不会阻塞 HTML 解析，但 CSS 会阻塞渲染。

因为浏览器必须知道元素最终样式，才能正确绘制页面。

CSS 还会影响 JS 执行。比如 JS 可能读取样式：

```js
getComputedStyle(element).width;
```

所以在某些情况下，JS 执行前也要等 CSS 加载完成。

---

### 12. JavaScript 的影响

HTML 解析过程中如果遇到普通脚本：

```html
<script src="/app.js"></script>
```

浏览器通常会暂停 HTML 解析，下载并执行 JS。

原因是 JS 可能修改 DOM：

```js
document.write("<div>xxx</div>");
document.querySelector("#app").remove();
```

所以浏览器不能随便继续往下解析。

如果使用 `async`：

```html
<script async src="/analytics.js"></script>
```

脚本异步下载，下载完成后立即执行，执行时会暂停 HTML 解析。多个 async 脚本不保证执行顺序。

如果使用 `defer`：

```html
<script defer src="/app.js"></script>
```

脚本异步下载，等 HTML 解析完成后、`DOMContentLoaded` 之前执行。多个 defer 脚本按 HTML 顺序执行。

现代前端项目里，主业务脚本通常适合用 `defer`。

---

### 13. DOMContentLoaded 和 load

这里有两个常被问的事件。

`DOMContentLoaded` 表示 HTML 解析完成，DOM 树构建完成，并且 defer 脚本执行完成。

它不等待图片、视频等资源全部加载完。

`load` 表示页面依赖的资源基本都加载完成，包括图片、CSS、iframe 等。

顺序大概是：

```text
HTML 解析完成
defer 脚本执行
DOMContentLoaded
图片等资源加载完成
load
```

---

### 14. 构建 Render Tree

浏览器有了 DOM 和 CSSOM 后，会合成 Render Tree，渲染树。

Render Tree 只包含需要显示的节点。

比如：

```css
.hidden {
  display: none;
}
```

`display: none` 的节点不会进入渲染树。

但：

```css
.visibility-hidden {
  visibility: hidden;
}
```

`visibility: hidden` 的元素仍然占布局空间，所以会参与布局，只是不可见。

---

### 15. Layout 布局

Layout，也叫 Reflow，布局阶段会计算每个可见元素的几何信息：

```text
宽度
高度
位置
盒模型
行内布局
滚动区域
```

比如浏览器要知道：

```text
这个 div 在视口的 x/y 坐标是多少
宽高是多少
子元素怎么排列
文本怎么换行
```

会触发布局的操作包括：

```text
修改元素尺寸
修改 DOM 结构
修改字体
读取 offsetWidth 后又修改样式
窗口 resize
```

布局成本通常比较高，尤其是复杂页面里。

---

### 16. Paint 绘制

布局完成后进入 Paint。

Paint 会把元素的视觉效果绘制出来：

```text
文字
颜色
背景
边框
阴影
图片
渐变
```

浏览器会生成绘制指令，而不是简单地一股脑画到屏幕上。

比如：

```text
在某个位置画一块白色背景
画一段黑色文字
画一张图片
画一个边框
```

某些属性变化会触发 Paint，比如：

```text
color
background
box-shadow
border-radius
```

---

### 17. Composite 合成

现代浏览器会把页面分成多个图层。

一些元素可能被提升为独立合成层，比如：

```css
transform
opacity
position: fixed
will-change
video
canvas
```

合成阶段会把不同图层交给 GPU 合成，最终显示到屏幕。

如果只修改：

```css
transform: translateX(100px);
opacity: 0.5;
```

通常可以只触发 Composite，不触发布局和绘制，所以动画性能更好。

这也是为什么做动画时更推荐用 `transform` 和 `opacity`，而不是频繁修改 `top`、`left`、`width`、`height`。

---

### 18. React/Vue 应用里的额外流程

如果是现代前端 SPA，比如 React 应用，HTML 返回后通常只有一个根节点：

```html
<div id="root"></div>
<script defer src="/main.js"></script>
```

页面真正内容要等 JS 加载、解析、执行后才生成。

过程一般是：

```text
加载 HTML
加载 CSS/JS
执行 React 运行时代码
初始化应用
创建组件树
请求首屏接口
更新状态
渲染组件
提交 DOM
浏览器布局绘制
```

所以 SPA 的性能瓶颈经常在：

```text
JS bundle 太大
主线程执行时间长
首屏接口慢
组件渲染成本高
首屏图片加载慢
```

如果是 SSR，则服务端会直接返回带内容的 HTML，用户更早看到内容，然后前端 JS 再执行 hydration，把静态 HTML 绑定成可交互应用。

SSR 优点是 FCP/LCP 可能更好，缺点是服务端复杂度和 hydration 成本更高。

---

### 19. 页面展示和性能指标的对应关系

这条链路和性能指标是对应的。

`DNS`、`TCP`、`TLS`、服务端处理会影响：

```text
TTFB，Time To First Byte
```

HTML 第一次渲染出内容，会影响：

```text
FCP，First Contentful Paint
```

首屏最大内容元素渲染完成，会影响：

```text
LCP，Largest Contentful Paint
```

加载过程中元素发生意外位移，会影响：

```text
CLS，Cumulative Layout Shift
```

主线程被 JS 长任务阻塞，会影响：

```text
TBT，Total Blocking Time
INP，Interaction to Next Paint
```

所以如果面试官问“怎么优化页面加载”，你不能只说压缩图片，而要能定位是哪一段慢。



