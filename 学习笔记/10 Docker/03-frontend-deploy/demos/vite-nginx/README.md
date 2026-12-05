# Vite + Nginx｜完整前端部署 Demo

这是整套教程的核心 Demo：同一个 Dockerfile 先用 Node/Vite 生成 `dist`，再把 `dist` 复制进干净的 Nginx 镜像。

## 构建图

```text
阶段一 builder                     阶段二 runtime
Node + npm + Vite + src
        ↓ npm run build
      /app/dist ─────────复制────> Nginx + dist + nginx.conf
                                      ↓
                                最终运行镜像
```

## 先预测

1. 最终镜像中还能找到 `/app/node_modules` 吗？
2. 直接访问 `/about`，Nginx 会查到一个 `about` 文件吗？
3. 如果删除 `try_files` 回退，刷新 `/about` 会发生什么？

## 一次跑通

在本目录执行：

```bash
# 构建镜像并在后台启动网站
docker compose up -d --build

# 验证首页
curl -I http://127.0.0.1:18081/

# 验证 SPA 深层路由刷新
curl -I http://127.0.0.1:18081/about

# 查看最终镜像中的静态文件
docker compose exec web find /usr/share/nginx/html -maxdepth 2 -type f

# 验证构建阶段的 node_modules 没有进入最终镜像
docker compose exec web sh -c 'test ! -d /app/node_modules'

# 查看 Nginx 访问日志
docker compose logs web

# 停止并删除容器和默认网络
docker compose down
```

预期：首页和 `/about` 都返回 `200`，最终容器中只有 Nginx 运行所需文件。

## 故意失败一次：SPA 刷新 404

把 `nginx.conf` 中：

```nginx
try_files $uri $uri/ /index.html;
```

临时改成：

```nginx
# 故意只查找真实文件，不进行 SPA 回退。
try_files $uri $uri/ =404;
```

重新执行 `docker compose up -d --build`，再请求 `/about`，预期返回 `404`。实验后恢复原配置。

## 你最终应能口述

> “Vite 项目先在 Node 构建阶段生成 dist，再通过多阶段 Dockerfile 只把 dist 复制进 Nginx 镜像。容器启动后由 Nginx 提供静态资源；对于 History 路由，找不到真实文件时回退 index.html，再由前端路由接管。”
