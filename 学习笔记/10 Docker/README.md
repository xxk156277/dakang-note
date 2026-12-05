# Docker 与 Nginx：前端工程师的上线教程

这套教程只围绕一件事：**前端源码怎样变成用户能访问的网站**。

你不需要先成为运维。学完后，应当能看懂常见配置、把前端项目装进容器、用 Nginx 提供访问，并能排查最常见的 404、502 和端口问题。

## 全局主线

```text
React / Vue / Vite 源码
  → Node.js 执行 npm run build
  → 生成 dist 静态制品
  → Nginx 接收浏览器请求并返回文件
  → Docker 把 Nginx、配置和 dist 封装成镜像
  → 服务器启动容器，对外暴露端口
```

先看：[[学习笔记/10 Docker/全局地图|全局地图]]。

## 章节

| 章节 | 解决的问题 | Demo |
|---|---|---|
| [[01-docker-basic/README|01 Docker 基础]] | 为什么“我电脑能跑”还不够 | Node 容器服务 |
| [[02-nginx-basic/README|02 Nginx 基础]] | `dist` 怎样通过 HTTP 提供给浏览器 | 静态站点 |
| [[03-frontend-deploy/README|03 前端完整部署]] | 怎样把构建和运行封装成一个镜像 | Vite + Nginx |
| [[04-troubleshoot/README|04 故障排查]] | 404、502、端口不通从哪里查 | 故障实验 |
| [[05-review/README|05 复盘]] | 怎样用两分钟讲清完整链路 | 自测与面试题 |

## 建议顺序

1. 先看全局地图，建立 Docker 和 Nginx 的职责边界。
2. 每章先读原理，再运行 Demo。
3. 运行前先预测结果；运行后对照日志解释原因。
4. 最后脱离笔记完成两分钟口述。

## 完成标志

- [ ] 能解释镜像、容器和 Dockerfile 的关系。
- [ ] 能解释 `EXPOSE` 与 `-p` 为什么不是一回事。
- [ ] 能说明 Nginx 在前端部署中的三种常见职责。
- [ ] 能解释 SPA 刷新为什么可能出现 404。
- [ ] 能独立构建并启动 Vite + Nginx Demo。
- [ ] 能按“浏览器 → 端口 → 容器 → Nginx → 文件/上游”排查问题。

## 暂不展开

- Docker 内核、namespace 和 cgroup 实现细节。
- 复杂容器网络、镜像仓库治理和生产集群。
- Nginx 极限性能调优、Lua/OpenResty。
- Kubernetes、服务网格和自动扩缩容。

这些内容不是没用，而是不是前端第一次建立交付心智模型的主线。
