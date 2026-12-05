# 03｜Vite + Nginx 完整部署

> 目标：把前两章串成一条真正可交付的前端生产链路。

## 本章内容

| 序号 | 内容 | 掌握标准 |
|---|---|---|
| 1 | [[01-Vite项目如何上线|Vite 项目如何上线]] | 区分开发服务器和生产静态文件 |
| 2 | [[02-多阶段构建|多阶段构建]] | 能解释为什么最终镜像不需要 Node |
| 3 | [[03-Docker-Compose|Docker Compose]] | 能读懂单服务 Compose 文件 |
| 4 | [[04-完整请求链路|完整请求链路]] | 能从浏览器讲到容器里的文件 |

完整 Demo：[[学习笔记/10 Docker/03-frontend-deploy/demos/vite-nginx/README|vite-nginx]]。

## 完成标志

- [ ] 能解释 `npm run build` 产出了什么。
- [ ] 能解释 Dockerfile 两个 `FROM` 各自负责什么。
- [ ] 能说明为什么运行镜像中没有 `node_modules`。
- [ ] 能用一条 Compose 命令构建并启动网站。
- [ ] 首页和 `/about` 刷新都返回 `200`。
