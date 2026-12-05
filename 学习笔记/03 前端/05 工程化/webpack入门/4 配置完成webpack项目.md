---
tags:
  - webpack
  - 工程化
---
### 目标

学完今天，你要能做到：

1. 从零搭建一个 React + TypeScript + webpack 项目。
2. 理解 `common/dev/prod` 配置为什么要拆分。
3. 配置 JS/TS/JSX 转换、CSS、图片资源、HTML 模板。
4. 配置 dev server、source map、路径别名。
5. 配置生产环境的 hash、清理 dist、CSS 抽离。
6. 能解释每一段配置解决什么问题。

### 面试问题

#### 1. 为什么 webpack 配置通常要拆成 common/dev/prod？

参考回答：

> 因为开发环境和生产环境目标不同。开发环境关注启动速度、HMR、调试体验，所以常用 style-loader 和较快的 source map。生产环境关注文件体积、缓存、加载性能和产物稳定性，所以会抽离 CSS、压缩资源、使用 contenthash、做代码分割。公共部分如 entry、resolve、基础 loader、HTML 模板可以放在 common 中复用。

#### 2. `style-loader` 和 `MiniCssExtractPlugin.loader` 有什么区别？

参考回答：

> `style-loader` 会把 CSS 通过 JS 动态插入页面 style 标签，适合开发环境，更新快，利于 HMR。`MiniCssExtractPlugin.loader` 会把 CSS 抽离成独立 CSS 文件，适合生产环境，有利于浏览器并行加载和缓存。

#### 3. `hash`、`chunkhash`、`contenthash` 有什么区别？

参考回答：

> `hash` 通常和整个构建相关，一次构建里文件可能共享同一个 hash。`chunkhash` 和 chunk 内容相关，chunk 变化时 hash 变化。`contenthash` 和文件内容相关，文件内容不变 hash 不变，更适合 CSS、JS 等生产资源的长期缓存。

#### 4. 为什么 Babel + TypeScript 还需要 `tsc --noEmit`？

参考回答：

> `babel-loader` 配合 `@babel/preset-typescript` 主要负责移除 TypeScript 类型并转换语法，不负责完整类型检查。为了保证类型安全，需要额外运行 `tsc --noEmit` 做类型检查。

### 学习笔记

| 问题 | 配置 |
|------|------|
| 从哪里开始构建 | `entry` |
| 输出到哪里 | `output` |
| 怎么解析路径 | `resolve` |
| 怎么处理 TS/JSX | `babel-loader` |
| 怎么处理 CSS | `style-loader`/`css-loader` 或 `MiniCssExtractPlugin` |
| 怎么处理图片 | `asset modules` |
| 怎么生成 HTML | `HtmlWebpackPlugin` |
| 怎么启动开发服务器 | `devServer` |
| 怎么调试源码 | `devtool` |
| 怎么拆包 | `optimization.splitChunks` |
| 怎么做缓存 | `contenthash` |
| 怎么清理旧产物 | `output.clean` |

```
dist/
├── index.html
├── js/
│   ├── main.xxxxx.js
│   ├── runtime.xxxxx.js
│   └── vendors.xxxxx.js
├── css/
│   └── main.xxxxx.css
└── assets/
    └── logo.xxxxx.svg
```
