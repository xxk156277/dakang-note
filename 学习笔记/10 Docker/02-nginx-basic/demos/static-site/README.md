# Static Site｜Nginx 静态站点 Demo

这个 Demo 不在本机安装 Nginx，而是用 Compose 启动官方镜像，并把 HTML 和配置只读挂载进去。

## 先预测

1. 修改 `index.html` 后需要重新构建镜像吗？
2. 删除 `ports` 后，容器里的 Nginx 是否仍然运行？
3. 请求不存在的 `/missing.js` 会返回什么状态码？

## 一次跑通

在本目录执行：

```bash
# 后台启动 Nginx 服务
docker compose up -d

# 查看首页响应头
curl -I http://127.0.0.1:18080

# 请求首页并查看 HTML
curl http://127.0.0.1:18080

# 查看 Nginx 访问日志
docker compose logs web

# 停止并删除容器和默认网络
docker compose down
```

预期：响应状态为 `200`，响应头包含 `Server: nginx`。

## 故意失败一次

```bash
# 请求不存在的文件，预期得到 404
curl -i http://127.0.0.1:18080/missing.js
```

然后查看日志：

```bash
# 从访问日志确认请求路径和状态码
docker compose logs web
```

## 和生产方式的区别

这里使用挂载是为了方便观察。生产镜像通常使用 Dockerfile 把 `dist` 和 `nginx.conf` 复制进镜像，避免依赖服务器上的具体目录。下一章会完成这种部署。
