### 一、今日学习目标

**1. webpack 和 Vite 的本质区别是什么？**

webpack 是完整的模块打包器，开发和生产都围绕打包构建展开。Vite 开发时利用浏览器原生 ESM 按需转换源码，提高启动和 HMR 速度；生产时使用 Rollup 打包优化产物。

**2. 为什么 Vite 不需要 HtmlWebpackPlugin？**

因为 Vite 把 index.html 作为应用入口的一部分，HTML 中的 script type="module" 会直接指向源码入口。Vite dev server 和 build 阶段都会处理这个 HTML，不需要额外通过 HtmlWebpackPlugin 生成。

**3. 从 webpack 迁移到 Vite，最常见要改什么？**

通常需要调整 index.html 入口、替换环境变量 process.env 为 import.meta.env、迁移 resolve.alias 和 devServer.proxy、检查静态资源处理方式、移除 webpack loader/plugin，并处理少数 CommonJS 或 Node polyfill 兼容问题。

**4. Vite 是否完全替代 webpack？**

不完全。Vite 更适合现代前端应用，开发体验很好。webpack 生态成熟、定制能力强，在复杂历史项目、特殊构建链路、Module Federation 或深度工程定制场景下仍然有价值。

### 二、webpack 和 Vite 核心对比

| 维度       | webpack                    | Vite                        |
| ---------- | -------------------------- | --------------------------- |
| 开发模式   | 通常先打包再服务           | 原生 ESM 按需服务           |
| 生产构建   | webpack 自己打包           | Rollup 打包                 |
| 启动速度   | 项目大后可能变慢           | 通常很快                    |
| HMR        | 基于 bundle / module graph | 基于 ESM 模块边界           |
| 资源处理   | loader / asset modules     | 内置能力 + plugin           |
| 插件体系   | webpack hooks              | Vite plugin + Rollup plugin |
| 复杂定制   | 很强                       | 大多数现代应用够用          |
| 老项目兼容 | 更强                       | 迁移时可能遇到兼容成本      |

一句话：

```text
webpack 是高度可定制的完整打包系统。
Vite 是围绕现代浏览器 ESM 优化开发体验的构建工具。
```

### 三、配置能力映射

| webpack                   | Vite                                       |
| ------------------------- | ------------------------------------------ |
| `entry`                   | `index.html` 中的 `<script type="module">` |
| `output.path`             | `build.outDir`                             |
| `resolve.alias`           | `resolve.alias`                            |
| `devServer.port`          | `server.port`                              |
| `devServer.proxy`         | `server.proxy`                             |
| `HtmlWebpackPlugin`       | Vite 原生 HTML 入口                        |
| `DefinePlugin`            | `define` 或 `import.meta.env`              |
| `style-loader/css-loader` | Vite 内置 CSS 支持                         |
| `asset modules`           | Vite 内置静态资源处理                      |
| `splitChunks`             | Rollup `manualChunks`                      |
| `contenthash`             | Vite 生产构建默认 hash 文件名              |
|                           |                                            |

### 四、迁移前的 webpack 项目

假设原项目是：

```text
webpack-react-demo/
├─ public/
│  └─ index.html
├─ src/
│  ├─ index.tsx
│  ├─ App.tsx
│  ├─ style.css
│  └─ assets/logo.svg
├─ webpack.common.js
├─ webpack.dev.js
├─ webpack.prod.js
└─ package.json
```

入口：

```ts
// src/index.tsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)
```

### 五、迁移步骤

#### 1. 安装 Vite

```bash
npm install vite @vitejs/plugin-react --save-dev
```

如果原来已经有 React / TypeScript，可以保留：

```bash
react
react-dom
typescript
@types/react
@types/react-dom
```

#### 2. 新建 `vite.config.ts`

```js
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

#### 3. 调整 `index.html`

webpack 里通常是：

```text
public/index.html
```

Vite 推荐放在项目根目录：

```text
index.html
```

内容：

```html
<!DOCTYPE html>
<html lang="zh-CN">
	<head>
		<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<title>Vite React Demo</title>
	</head>
	<body>
		<div id="root"></div>
		<script type="module" src="/src/index.tsx"></script>
	</body>
</html>
```

关键是这句：

```html
<script type="module" src="/src/index.tsx"></script>
```

Vite 直接把 HTML 当入口。

#### 4. 修改 package scripts

原 webpack：

```json
{
	"scripts": {
		"dev": "webpack serve --config webpack.dev.js",
		"build": "webpack --config webpack.prod.js",
		"typecheck": "tsc --noEmit"
	}
}
```

改成：

```json
{
	"scripts": {
		"dev": "vite",
		"build": "tsc --noEmit && vite build",
		"preview": "vite preview",
		"typecheck": "tsc --noEmit"
	}
}
```

#### 5. 迁移环境变量

webpack 常见：

```ts
process.env.APP_TITLE
```

Vite 改成：

`.env`：

```text
VITE_APP_TITLE=Vite React Demo
```

代码：

```ts
const title = import.meta.env.VITE_APP_TITLE
```

类型声明可以加：

```ts
/// <reference types="vite/client" />
```

或者在 `src/vite-env.d.ts`：

```ts
/// <reference types="vite/client" />
```

#### 6. 迁移路径别名

webpack：

```js
resolve: {
	alias: {
		'@': path.resolve(__dirname, 'src'),
	},
}
```

Vite：

```js
resolve: {
	alias: {
		'@': path.resolve(__dirname, 'src'),
	},
}
```

TypeScript 也要同步：

```json
{
	"compilerOptions": {
		"baseUrl": ".",
		"paths": {
			"@/*": ["src/*"]
		}
	}
}
```

#### 7. 迁移 CSS

webpack 需要：

```text
style-loader
css-loader
mini-css-extract-plugin
```

Vite 普通 CSS 直接支持：

```ts
import './style.css'
```

Sass 需要安装：

```bash
npm install sass --save-dev
```

然后直接：

```ts
import './style.scss'
```

#### 8. 迁移静态资源

两边都支持：

```ts
import logoUrl from './assets/logo.svg'
```

Vite 中：

```text
src/assets：参与构建，生成 hash 文件
public：原样复制，通过 /xxx 访问
```

#### 9. 迁移动态导入

webpack：

```ts
const Settings = lazy(() => import('./pages/Settings'))
```

Vite 同样支持：

```ts
const Settings = lazy(() => import('./pages/Settings'))
```

但是 webpack magic comment 不再生效：

```ts
import(
/* webpackChunkName: "settings" */
'./pages/Settings'
)
```

Vite/Rollup 如果要手动控制分包，可以用：

```js
build: {
	rollupOptions: {
		output: {
			manualChunks: {
				react: ['react', 'react-dom'],
			},
		},
	},
}
```

### 六、迁移后删除 webpack 依赖

可以删除：

```bash
npm uninstall webpack webpack-cli webpack-dev-server webpack-merge
npm uninstall html-webpack-plugin mini-css-extract-plugin css-loader style-loader babel-loader
npm uninstall css-minimizer-webpack-plugin terser-webpack-plugin
```

是否删除 Babel 相关依赖要看项目是否还单独使用 Babel。

普通 Vite React 项目通常不需要：

```bash
@babel/core
@babel/preset-env
@babel/preset-react
@babel/preset-typescript
```

### 七、迁移检查清单

```text
1. 页面能正常启动
2. React/Vue 组件能正常渲染
3. TypeScript 类型检查通过
4. 路径别名可用
5. CSS/Sass 正常加载
6. 图片、字体资源正常加载
7. 环境变量全部迁移到 import.meta.env
8. API 代理正常
9. 动态导入正常生成异步 chunk
10. 生产构建能通过
11. dist 部署后能访问
```

### 八、常见坑

**1. `process.env` 报错**

Vite 客户端没有 Node 的 `process.env`。

改成：

```ts
import.meta.env.VITE_XXX
```

**2. 环境变量没生效**

必须以 `VITE_` 开头：

```text
VITE_API_URL=xxx
```

不以 `VITE_` 开头不会暴露给客户端。

**3. webpack loader 不能直接迁移**

比如：

```js
raw - loader;
file - loader;
url - loader;
```

Vite 通常有自己的资源处理方式。

例如文本可以：

```ts
import text from './a.txt?raw'
```

URL 可以：

```ts
import url from './a.svg?url'
```

**4. CommonJS 依赖异常**

有些老依赖可能在 Vite 下表现不一致。

可以尝试：

```ts
optimizeDeps: {
include: ['some-package'],
}
```

或者在构建时配置：

```ts
build: {
commonjsOptions: {
transformMixedEsModules: true,
},
}
```

**5. 部署路径问题**

如果项目部署在子路径，比如：

```text
https://example.com/app/
```

需要配置：

```ts
export default defineConfig({
base: '/app/',
})
```

### 九、最终作业

把第 4 天的 webpack React 项目迁移到 Vite，并写一份迁移报告。

报告模板：

```md
# webpack 到 Vite 迁移报告

## 一、原 webpack 能力

- React + TypeScript
- CSS
- 图片资源
- 路径别名
- dev server
- proxy
- production build
- contenthash
- code splitting

## 二、Vite 对应实现

| webpack 能力  | Vite 实现                      |
| ------------- | ------------------------------ |
| entry         | index.html                     |
| devServer     | server                         |
| resolve.alias | resolve.alias                  |
| asset modules | Vite 静态资源                  |
| env           | import.meta.env                |
| splitChunks   | Rollup manualChunks / 默认分包 |

## 三、迁移步骤

## 四、遇到的问题

## 五、启动速度对比

## 六、构建产物对比

## 七、总结
```
