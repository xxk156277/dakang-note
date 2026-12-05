### 一、今日学习目标

**1. Vite 为什么快？**

Vite 开发时利用浏览器原生 ESM，不需要启动时完整打包源码，而是按需转换浏览器请求的模块。同时第三方依赖使用 esbuild 预构建，因此启动和热更新都很快。

**2. Vite 开发和生产构建有什么区别？**

开发环境主要基于原生 ESM 和 dev server 按需转换模块，追求启动和更新速度。
生产环境使用 Rollup 打包，进行 Tree Shaking、代码分割、压缩和 hash 资源输出，
追求加载性能和缓存稳定性。

**3. 依赖预构建解决什么问题？**

依赖预构建用 esbuild 把第三方依赖转换成浏览器可用的 ESM，并合并零散模块，减少请求数量。同时预构建结果会缓存起来，提高后续启动速度。

**4.为什么生成环境仍然要打包**
Vite 开发环境使用原生 ESM 是为了提升开发效率，但生产环境更关注加载性能。
直接发布大量 ESM 会带来较多请求和嵌套依赖的网络瀑布，因此仍需打包。同时，生产构建还会进行代码压缩、Tree Shaking、代码分割、资源优化，并通过 content hash 实现长期缓存。



### 二、先对比 webpack dev 和 Vite dev

webpack 开发模式大致是：

```text
启动 dev server
↓
从 entry 开始分析依赖图
↓
处理 JS / TS / CSS / 图片
↓
生成内存中的 bundle
↓
浏览器加载 bundle
```

所以项目越大，启动越容易变慢。

Vite 开发模式大致是：

```text
启动 dev server
↓
浏览器请求 index.html
↓
浏览器请求 /src/main.tsx
↓
遇到 import，继续请求对应模块
↓
Vite 按需转换被请求的文件
```

重点是：

> Vite 开发时不急着把整个项目打包，而是让浏览器基于原生 ESM 按需请求模块。

### 三、浏览器原生 ESM

现代浏览器支持：

```html
<script type="module" src="/src/main.js"></script>
```

`main.js` 里可以写：

```js
import App from "./App.js";
import { add } from "./utils.js";
```

浏览器会继续请求：

```text
/src/App.js
/src/utils.js
```

这就是 Vite dev server 的基础。

Vite 做的事情是：

```text
浏览器请求源码模块
↓
Vite 拦截请求
↓
转换 TS / JSX / Vue / CSS
↓
返回浏览器能运行的 ESM
```

### 四、为什么 Vite 启动快？

因为 webpack 一启动就要处理整个项目依赖图。

Vite 启动时主要做：

```text
启动服务器
读取配置
预构建依赖
等待浏览器按需请求源码
```

源码部分不是一开始全量构建，而是访问到哪个模块，处理哪个模块。

所以：

```text
webpack dev：先构建，再启动页面
Vite dev：先启动服务，再按需转换
```

这就是 Vite 开发体验快的核心。

### 五、依赖预构建是什么？

Vite 虽然开发时不整体打包源码，但它会提前处理第三方依赖。

比如：

```js
import React from "react";
import { debounce } from "lodash-es";
```

第三方依赖有几个问题：

- 模块格式兼容  
     浏览器原生 ESM 不能直接运行 CommonJS/UMD，Vite 会把它们转换成 ESM。
- 减少请求数量  
     有些 ESM 包内部包含数百个小模块。如果不预构建，浏览器可能发出大量请求。Vite 会把它们合并成较少的模块。
- 利用稳定性进行缓存  
     `node_modules` 相比业务源码变化较少，因此预构建结果可以强缓存。依赖或锁文件变化时再失效。

所以 Vite 会用 esbuild 做依赖预构建。

结果一般放在：

```text
node_modules/.vite
```

预构建主要做两件事：

```text
CommonJS → ESM
多个零散模块 → 合并成较少模块
```

### 六、esbuild 在 Vite 里负责什么？

esbuild 是 Go 写的构建工具，速度非常快。
在 Vite 中，它主要负责：

```text
1. 依赖预构建
2. TypeScript 转换
3. JSX 转换
4. 部分语法转换
```

但注意：
> esbuild 很快，但它不是 Vite 生产打包的主打包器。

Vite 生产构建默认使用 Rollup。

### 七、为什么生产环境还要打包？

开发时不打包，是为了快。
生产时仍然要考虑：

```text
请求数量
代码压缩
Tree Shaking
Code Splitting
缓存 hash
资源优化
兼容性
```

如果生产环境也让浏览器请求几百上千个模块，性能不一定好。
所以 Vite 生产构建流程是：

```text
源码
↓
Rollup 打包
↓
生成 dist
↓
浏览器加载优化后的产物
```

一句话：

```text
Vite 开发时靠原生 ESM 提速，生产时靠 Rollup 打包优化。
```
### 八、Vite 基础项目结构

```text
vite-react-demo/
├─ index.html
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ style.css
│  └─ assets/
│     └─ logo.svg
├─ vite.config.ts
├─ tsconfig.json
└─ package.json
```

注意：

> Vite 的 `index.html` 是入口的一部分，不像 webpack 里通常靠 `HtmlWebpackPlugin` 生成。
### 九、Vite 配置示例

```
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
	plugins: [react()],

	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
		},
	},

	server: {
		port: 3000,
		open: true,
		proxy: {
			"/api": {
				target: "http://localhost:4000",
				changeOrigin: true,
			},
		},
	},

	build: {
		outDir: "dist",
		sourcemap: true,
	},
});
```

对应 webpack 能力：

```text
@vitejs/plugin-react：处理 React / JSX / Fast Refresh
resolve.alias：路径别名
server.port：开发服务器端口
server.proxy：开发代理
build.outDir：构建输出目录
build.sourcemap：生产 sourcemap
```

### 十、环境变量

Vite 环境变量必须以 `VITE_` 开头才会暴露给客户端。

`.env`：

```text
VITE_API_URL=http://localhost:4000
```

使用：

```ts
console.log(import.meta.env.VITE_API_URL)
console.log(import.meta.env.MODE)
console.log(import.meta.env.DEV)
console.log(import.meta.env.PROD)
```

和 webpack 常见差异：

```text
webpack：process.env.xxx
Vite：import.meta.env.xxx
```

### 十一、静态资源处理

Vite 支持：

```ts
import logoUrl from './assets/logo.svg'
```

也支持 public：

```text
public/favicon.svg
```

使用时：

```html
<img src="/favicon.svg" />
```

规则：

```text
src/assets：参与构建，会带 hash
public：原样复制，不经过构建处理
```

### 十二、Vite 插件

Vite 插件基于 Rollup 插件体系扩展，同时增加了 Vite 自己的开发服务器钩子。

常见插件：

```ts
import react from '@vitejs/plugin-react'

export default defineConfig({
plugins: [react()],
})
```

插件可以处理：

```text
React Fast Refresh
Vue SFC
Markdown
SVG as React Component
Mock server
Legacy 浏览器兼容
压缩分析
```

### 十三、课堂练习

创建一个 Vite React 项目：

```bash
npm create vite@latest vite-react-demo -- --template react-ts
cd vite-react-demo
npm install
npm run dev
```

观察：

1. 启动速度。
2. Network 面板里是否有很多 `/src/...` 请求。
3. 修改组件后 HMR 是否很快。
4. `node_modules/.vite` 是否存在。
5. `npm run build` 后 `dist` 结构是什么样。

### 十四、今日面试题

```