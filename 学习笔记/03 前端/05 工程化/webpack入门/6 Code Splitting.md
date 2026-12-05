### 问答
#### 动态 import 和 splitChunks 的区别是什么？

动态 import 创建异步加载边界，让某个模块及其依赖单独生成异步 chunk。
splitChunks 则根据配置从已有 chunk 中抽取公共模块或第三方依赖，减少重复打包并提升缓存利用率。
#### 什么是按需引入？
你的源码中，只主动import的需要的东西


### 1、Code Splitting 是什么？

Code Splitting 是代码分割。

它解决的是：

> 不要把所有代码都塞进首屏 bundle，而是拆成多个 chunk，按需加载。

比如后台系统：

```text
登录页 首页 用户管理 权限管理 图表分析 编辑器页面
```

用户打开首页时，不需要马上下载“图表分析”和“编辑器页面”的代码。

所以可以把它们拆开：

```js
main.js;
user - page.chunk.js;
chart - page.chunk.js;
editor - page.chunk.js;
```

进入对应页面时再加载对应 chunk。

### 2、动态 import 实现代码分割

```js
document.getElementById("load").addEventListener("click", () => {
	import("./heavy").then((module) => {
		module.runHeavyTask();
	});
});
```

webpack 看到：

```text
import('./heavy')
```

会把  heavy.js  单独拆成一个异步 chunk。
构建产物可能是：

```
dist/
├─ main.xxxx.js
└─ src_heavy_js.xxxx.chunk.js
```

运行时：
页面初始加载 main.js 点击按钮 main.js 发起请求加载 heavy chunk 加载完成后执行 runHeavyTask`

### 3、React 路由懒加载示例

```jsx
import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
const Home = lazy(() => import("./pages/Home"));
const Settings = lazy(() => import("./pages/Settings"));

const router = createBrowserRouter([
	{ path: "/", element: <Home /> },
	{ path: "/settings", element: <Settings /> },
]);

export default function App() {
	return (
		<Suspense fallback={<div>Loading</div>}>
			{" "}
			<RouterProvider router={router} />{" "}
		</Suspense>
	);
}
```

这里每个 lazy 页面都可以成为独立 chunk。

### 4、给 chunk 命名

默认 chunk 名可能比较丑：

```js
src_pages_Settings_tsx.8e1a.js
```

可以用 webpack magic comment：

```js
const Settings = lazy(() =>
	import(/* webpackChunkName: "settings" */ "./pages/Settings")
);
```

输出可能变成：

```js
settings.xxxxx.chunk.js;
```

注意：现在很多团队也接受默认命名，因为构建工具能稳定处理，不一定必须手动命名。

### 5、SplitChunks 抽公共依赖

动态 import 解决的是“异步模块拆分”。

splitChunks  解决的是：

> 多个 chunk 共享的依赖，不要重复打包。

配置：

```js
optimization: { splitChunks: { chunks: 'all', }, }
```

假设：

```text
Home 页面用 lodash Settings 页面也用 lodash
```

如果不抽公共依赖：

```js
home.chunk.js 包含 lodash settings.chunk.js 包含 lodash
```

重复了。

开启 splitChunks 后可能变成：

```js
vendors.xxxx.js;
home.xxxx.chunk.js;
settings.xxxx.chunk.js;
```

这样 lodash 只在 vendors 里出现一次。

### 6、常见 splitChunks 配置

入门可以先用：

```js
optimization: { splitChunks: { chunks: 'all', }, }
```

稍微细一点：

```json
optimization: {
	"splitChunks": {
		"chunks": "all",
		"cacheGroups": {
			"vendors": {
				"test": /[\\/]node_modules[\\/]/,
				"name": "vendors",
				"priority": -10
			},
			"common": {
				"minChunks": 2,
				"name": "common",
				"priority": -20,
				"reuseExistingChunk": true
			}
		}
	}
}
```

解释：

```bash
vendors：把 node_modules 中的依赖抽出来 
common：被至少 2 个地方引用的模块抽出来 
reuseExistingChunk：如果已有 chunk 可复用，就复用
```

但别一上来就复杂配置。

很多项目：

```js
splitChunks: { chunks: 'all', }
```

已经够用了。
