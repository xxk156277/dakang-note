# Vite 项目如何上线

## 开发时发生了什么

执行 `npm run dev` 后，Vite 启动开发服务器：

- 按需转换源码。
- 提供热更新。
- 显示便于调试的错误。
- 主要服务开发者，不是生产静态服务器。

## 构建时发生了什么

执行 `npm run build` 后，Vite 会把源码转换成浏览器可直接加载的文件：

```text
src/main.js + CSS + 依赖
          ↓ Vite build
dist/index.html
dist/assets/index.[hash].js
dist/assets/index.[hash].css
```

`dist` 是**制品**：它可以被 Nginx、CDN、对象存储等静态服务发布。

## 运行时还需要 Node 吗

对于纯 SPA：通常不需要。Node/Vite 已经在构建阶段完成工作，浏览器最终执行的是 JavaScript 文件。

```text
构建环境：Node + npm + Vite + 源码
运行环境：Nginx + dist
```

SSR 应用例外。Next.js/Nuxt 的服务端渲染逻辑可能在请求到达时执行，因此运行时仍需 Node 或其他服务端运行时。

## 前端环境变量提醒

Vite 的 `VITE_*` 通常在**构建时**被替换进产物。容器启动后再修改环境变量，不一定会改变已经生成的 JS。

如果希望一个镜像适配多个环境，需要明确采用：

- 每个环境分别构建；或
- 启动时生成运行时配置文件，例如 `config.js`。

本文 Demo 只讲第一种，不扩展运行时注入方案。
