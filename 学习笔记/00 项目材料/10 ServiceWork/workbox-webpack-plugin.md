### **在项目中的具体配置**

```js
const { InjectManifest } = require('workbox-webpack-plugin')

//packages/works/configs/config.base.js
new InjectManifest({
  swSrc: './src/sw.js', // 自定义 Service Worker 模板文件
  swDest: 'service-worker.js', // 输出的 Service Worker 文件名
  include: [/vendors-\w+\.\w+\.chunk\.js$/]
})
```

## 🎯 **InjectManifest 插件详解**

### **插件选择原因**

`workbox-webpack-plugin` 提供了两个主要插件：

1. **GenerateSW** - 自动生成 Service Worker
2. **InjectManifest** - 注入清单到自定义 Service Worker ⭐ (项目使用)

项目选择 `InjectManifest` 是因为需要**自定义缓存策略**，而不是使用默认配置。

### **配置参数详解**

| 参数 | 值 | 作用 |
|------|-----|------|
| `swSrc` | `'./src/sw.js'` | Service Worker 源文件路径 |
| `swDest` | `'service-worker.js'` | 输出的 Service Worker 文件名 |
| `include` | `/vendors-\w+\.\w+\.chunk\.js$/` | 要包含在清单中的文件模式 |

## 🔄 **工作流程详解**

### **构建时发生的事情**

```mermaid
graph TD
    A[Webpack 构建开始] --> B[生成构建产物]
    B --> C[InjectManifest 插件运行]
    C --> D[扫描匹配的文件]
    D --> E[生成文件清单]
    E --> F[注入到 sw.js 模板]
    F --> G[输出 service-worker.js]
    G --> H[构建完成]
```

### **1. 文件扫描阶段**

插件会根据 `include` 规则扫描构建产物：

```javascript
include: [/vendors-\w+\.\w+\.chunk\.js$/]
// 匹配文件如：
// - vendors-abc123.def456.chunk.js
// - vendors-xyz789.uvw012.chunk.js
```

### **2. 清单生成阶段**

生成类似这样的文件清单：

```javascript
// 注入到 Service Worker 中的 __WB_MANIFEST
self.__WB_MANIFEST = [
  {
    "url": "./static/js/vendors-35f4670c.4d653e78.chunk.js",
    "revision": "4d653e78abc123"
  },
  {
    "url": "./static/js/vendors-42a8901b.7f234def.chunk.js", 
    "revision": "7f234defghi456"
  }
  // ... 更多文件
];
```

### **3. 模板注入阶段**

将清单注入到源 Service Worker 文件中：

| 模块                           | 项目中使用 | 作用                 |
| ---------------------------- | ----- | ------------------ |
| `workbox-precaching`         | ✅     | 预缓存静态资源            |
| `workbox-routing`            | ✅     | 路由匹配和处理            |
| `workbox-strategies`         | ✅     | 缓存策略 (CacheFirst等) |
| `workbox-cacheable-response` | ✅     | 响应过滤插件             |
| `workbox-webpack-plugin`     | ✅     | Webpack 集成插件       |

```js
//packages/works/src/sw.js
import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'

// // 自动注入 vendor 包到预缓存列表
// precacheAndRoute(self.__WB_MANIFEST || [], {
//   cleanURLs: true
// })
```

项目中虽然注释了 `precacheAndRoute`，但在代码中使用了 `__WB_MANIFEST`：

```js 34:36:packages/works/src/sw.js
const MANIFEST_URLS = (self.__WB_MANIFEST || []).map((i) => {
  return i.url.slice(2)
})
```


### **缓存策略类型**

项目使用的策略：

```js 20:32:packages/works/src/sw.js
registerRoute(
  ({ request }) => PRECACHE_URLS.includes(request.url),
  new CacheFirst({
    cacheName: 'sw-precache-externals-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }) // 仅缓存200响应
    ],
    fetchOptions: {
      mode: 'cors', // 强制CORS模式
      credentials: 'omit' // 不携带Cookie
    }
  })
)
```

## **完整配置选项**

### **InjectManifest 所有可用选项**

```javascript
new InjectManifest({
  // 必需选项
  swSrc: './src/sw.js',           // Service Worker 源文件
  
  // 输出选项
  swDest: 'service-worker.js',    // 输出文件名
  
  // 文件包含/排除
  include: [/\.js$/, /\.css$/],   // 包含的文件模式
  exclude: [/\.map$/, /^manifest.*\.js$/], // 排除的文件模式
  
  // 缓存选项  
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 最大缓存文件大小
  
  // 清单选项
  dontCacheBustURLsMatching: /\.\w{8}\./,  // 不需要缓存破坏的URL模式
  manifestTransforms: [],          // 清单转换函数
  
  // 其他选项
  compileSrc: true,               // 是否编译源文件
  mode: 'production'              // 构建模式
})
```

## **项目中的实际效果**

### **构建产物示例**

```js
dist/
├── service-worker.js           # 最终生成的 Service Worker
├── static/js/
│   ├── runtime-[hash].js       
│   ├── vendors-[hash].chunk.js # 会被包含在清单中
│   └── main-[hash].js
└── ...
```

### **生成的 service-worker.js 内容**

```javascript
// 自动注入的清单
self.__WB_MANIFEST = [
  {"url": "./static/js/vendors-35f4670c.4d653e78.chunk.js", "revision": null},
  // ... 更多文件
];

// 原始 sw.js 的内容
import { precacheAndRoute } from 'workbox-precaching'
// ... 其他代码
```

## **为什么使用 workbox-webpack-plugin？**

### **优势**
1. **简化配置**: 只需几行配置就能生成功能完整的 Service Worker
2. **自动管理**: 构建产物自动加入缓存清单，无需手动维护
3. **自定义策略**: 结合自定义 sw.js 实现复杂的缓存逻辑
4. **生产优化**: 自动处理版本控制和缓存更新机制
