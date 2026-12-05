# 为什么前端部署常使用 Nginx

Vite 构建后的 `dist` 只是一组文件。浏览器不能凭空读取服务器磁盘，它需要一个 HTTP 服务接收请求并返回这些文件。

Nginx 在前端部署中最常承担三种职责：

1. **静态资源服务器**：返回 HTML、CSS、JavaScript、图片。
2. **反向代理入口**：把 `/api` 请求转发给后端服务。
3. **流量处理层**：统一处理 HTTPS、压缩、缓存和访问日志。

```text
                  ┌─ /assets/app.js → 读取静态文件
浏览器 → Nginx ───┤
                  └─ /api/users → 转发给后端
```

## 为什么不用 Vite 开发服务器

`npm run dev` 关注开发体验：热更新、源码调试、错误覆盖层。Nginx 关注稳定地服务已构建文件，并处理真实流量。

```text
开发：源码 → Vite Dev Server → 浏览器
生产：源码 → npm run build → dist → Nginx → 浏览器
```

## Nginx 不是什么

- 它不是前端构建工具，不会把 JSX 编译成 JavaScript。
- 它不是 Docker；可以直接安装在服务器，也可以运行在容器里。
- 反向代理不等于前端路由；两者恰好都可能处理“路径”，但发生位置不同。
